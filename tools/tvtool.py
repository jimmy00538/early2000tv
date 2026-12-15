#!/usr/bin/env python3
"""
懷舊電視台的加節目小工具。需要先安裝：pip install yt-dlp

  搜尋 YouTube：
    python tools/tvtool.py search "流星花園 第1集"
    python tools/tvtool.py search "流星花園" -n 40          # 多列一點結果

  列出播放清單／頻道裡的影片（含片長）：
    python tools/tvtool.py list "https://www.youtube.com/playlist?list=XXXX"

  檢查影片能不能嵌入別的網站播放（不能嵌入的影片在電視上會黑畫面）：
    python tools/tvtool.py check dQw4w9WgXcQ 9bZkp7q19f8

  把一整個播放清單加成新節目，排進某台某個時段：
    python tools/tvtool.py add --key mtg --title "流星花園" \\
        "https://www.youtube.com/playlist?list=XXXX" \\
        --channel 28 --at 20:00 --until 21:00 --days 1-5

    --days 用 0～6 代表週日到週六，可寫 1-5（週一到週五）、0,6（週末）、0-6（每天，預設）
    --until 會在結束時間把原本的節目接回來；不寫就一直播到下一個時段
    --new-channel "頻道名稱"  直接開一個新頻道（號碼用 --channel），整天都播這個節目
    --min 600                只收 600 秒以上的影片（過濾掉預告、片段）
    --dry-run                只顯示會改什麼，不寫入 tv.json

  改完記得跑：node tools/check.js
"""
import argparse
import json
import os
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TVJSON = os.path.join(ROOT, "tv.json")
DOW = "日一二三四五六"


def need_ytdlp():
    try:
        import yt_dlp  # noqa: F401
        return yt_dlp
    except ImportError:
        sys.exit("需要先安裝 yt-dlp：pip install yt-dlp")


def flat(url):
    """不下載影片，只抓清單資訊（影片 ID、標題、片長、上傳頻道）"""
    yt_dlp = need_ytdlp()
    opts = dict(quiet=True, extract_flat=True, ignoreerrors=True, no_warnings=True)
    with yt_dlp.YoutubeDL(opts) as y:
        info = y.extract_info(url, download=False) or {}
    entries = info.get("entries")
    if entries is None:  # 單支影片
        entries = [info]
    out = []
    for e in entries:
        if not e or not e.get("id"):
            continue
        out.append(dict(id=e["id"], title=e.get("title") or "", sec=int(e.get("duration") or 0),
                        up=e.get("channel") or e.get("uploader") or info.get("channel") or info.get("uploader") or ""))
    return out


def to_url(s):
    s = s.strip()
    if re.fullmatch(r"[\w-]{11}", s):
        return "https://www.youtube.com/watch?v=" + s
    return s


# ---------- 嵌入檢查 ----------
class BotCheck(Exception):
    pass


def embed_status(vid, origin="https://example.com"):
    """回傳 (狀態, 原因)。狀態 OK 才能在網站上播。"""
    req = urllib.request.Request(
        f"https://www.youtube.com/embed/{vid}?origin={origin}",
        headers={"Accept-Language": "zh-TW", "Referer": origin + "/", "User-Agent": "Mozilla/5.0"})
    try:
        h = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore").replace('\\"', '"')
    except Exception as e:
        if "429" in str(e) or "403" in str(e):
            raise BotCheck(str(e))
        return "?", str(e)[:80]
    j = h.find("previewPlayabilityStatus")
    if j < 0:
        return "?", "看不到播放狀態"
    s = h[j:j + 1500]
    st = re.search(r'"status":"(\w+)"', s)
    st = st and st[1]
    if st == "LOGIN_REQUIRED" and ("機器人" in s or "bot" in s):
        raise BotCheck("YouTube 要求驗證不是機器人")
    why = re.search(r'"reason":"(.*?)"', s)
    return st or "?", "" if st == "OK" else (why[1] if why else "")


def check_many(ids, workers=3):
    res = {}

    def one(i):
        try:
            res[i] = embed_status(i)
        except BotCheck as e:
            res[i] = ("STOP", str(e))
    with ThreadPoolExecutor(workers) as p:
        list(p.map(one, ids))
    if any(v[0] == "STOP" for v in res.values()):
        print("YouTube 開始擋這台電腦的大量查詢，先停下來，過一陣子再試。", file=sys.stderr)
    return res


# ---------- tv.json ----------
def load():
    with open(TVJSON, encoding="utf-8") as f:
        return json.load(f)


def save(D):
    with open(TVJSON, "w", encoding="utf-8") as f:
        json.dump(D, f, ensure_ascii=False, separators=(",", ":"))


def minute(hhmm):
    """電視的一天從 06:00 算起：06:00 = 0，20:00 = 840，凌晨 02:00 = 1200"""
    m = re.fullmatch(r"(\d{1,2}):(\d\d)", hhmm)
    if not m:
        sys.exit(f"時間格式要像 20:00，收到 {hhmm}")
    return (int(m[1]) * 60 + int(m[2]) - 360) % 1440


def parse_days(s):
    out = set()
    for part in s.split(","):
        if "-" in part:
            a, b = map(int, part.split("-"))
            out.update(range(a, b + 1))
        else:
            out.add(int(part))
    if not out or min(out) < 0 or max(out) > 6:
        sys.exit("--days 只能用 0～6（0 是週日）")
    return sorted(out)


def covering(day, m):
    """原本在 m 這個分鐘播的是哪個節目"""
    k = None
    for s in day:
        if s[0] <= m:
            k = s
    return k


def put_slot(day, m, key, until=None):
    keep = covering(day, until) if until is not None else None
    day[:] = [s for s in day if s[0] != m and not (until is not None and _between(m, s[0], until))]
    day.append([m, key, 0])
    if until is not None and until != m and keep is not None and not any(s[0] == until for s in day):
        day.append([until, keep[1], keep[2]] + keep[3:])
    day.sort(key=lambda s: s[0])


def _between(a, x, b):
    """x 在 a 到 b 之間（不含 a、b；跨過凌晨 06:00 不處理）"""
    return a < x < b


# ---------- 指令 ----------
def cmd_search(a):
    yt_dlp = need_ytdlp()
    with yt_dlp.YoutubeDL(dict(quiet=True, extract_flat=True, ignoreerrors=True, no_warnings=True)) as y:
        e = (y.extract_info(f"ytsearch{a.n}:{a.query}", download=False) or {}).get("entries") or []
    for x in e:
        if x:
            d = int(x.get("duration") or 0)
            print(f"{x['id']}  {d // 60:>3}:{d % 60:02d}  {(x.get('channel') or '')[:16]:<16}  {x.get('title')}")


def cmd_list(a):
    for x in flat(to_url(a.url)):
        print(f"{x['id']}  {x['sec'] // 60:>3}:{x['sec'] % 60:02d}  {x['title']}")


def cmd_check(a):
    ids = list(a.ids)
    if a.file:
        ids += re.findall(r"[\w-]{11}", open(a.file, encoding="utf-8").read())
    res = check_many(list(dict.fromkeys(ids)))
    for i in ids:
        st, why = res.get(i, ("?", ""))
        print(f"{i}  {'可以播' if st == 'OK' else '不能播'}  {st} {why}")


def cmd_add(a):
    D = load()
    vids = []
    for src in a.sources:
        got = flat(to_url(src))
        print(f"從 {src} 讀到 {len(got)} 支影片")
        vids += got
    seen = set()
    vids = [v for v in vids if not (v["id"] in seen or seen.add(v["id"]))]
    short = [v for v in vids if v["sec"] < max(1, a.min)]
    vids = [v for v in vids if v["sec"] >= max(1, a.min)]
    if short:
        print(f"略過 {len(short)} 支太短或看不到片長的影片")
    if not a.no_embed_check and vids:
        print(f"檢查 {len(vids)} 支影片能不能嵌入播放…")
        res = check_many([v["id"] for v in vids])
        blocked = [v for v in vids if res.get(v["id"], ("?",))[0] != "OK"]
        for v in blocked:
            print(f"  不能播，略過：{v['id']} {v['title']}  ({res.get(v['id'], ('?', ''))[1]})")
        vids = [v for v in vids if res.get(v["id"], ("?",))[0] == "OK"]
    if not vids:
        sys.exit("沒有可以用的影片，tv.json 沒有變動。")

    g = D["g"].get(a.key)
    if g and not a.append:
        sys.exit(f"節目代號 {a.key} 已經有人用了（{g['t']}）。換一個 --key，或加 --append 把影片加進去。")
    if not g:
        g = D["g"][a.key] = {"t": a.title or a.key, "v": []}
    have = {v[0] for v in g["v"]}
    new = [v for v in vids if v["id"] not in have]
    g["v"] += [[v["id"], v["sec"]] for v in new]
    for v in new:
        if v["up"]:
            if v["up"] not in D["up"]:
                D["up"].append(v["up"])
            D["ux"][v["id"]] = D["up"].index(v["up"])
    print(f"節目「{g['t']}」（代號 {a.key}）現在有 {len(g['v'])} 支影片")

    if a.channel is not None:
        ch = next((c for c in D["ch"] if c["n"] == a.channel), None)
        if a.new_channel:
            if ch:
                sys.exit(f"{a.channel} 台已經存在（{ch['name']}），不能再開一次。")
            ch = {"n": a.channel, "name": a.new_channel, "ads": a.ads, "ad": [], "th": "on", "rt": {},
                  "idn": [], "brk": [], "op": [], "days": [[[h * 60, a.key, 0] for h in range(24)] for _ in range(7)]}
            pos = next((i for i, c in enumerate(D["ch"]) if c["n"] > a.channel), len(D["ch"]))
            D["ch"].insert(pos, ch)
            print(f"開了新頻道 {a.channel} {a.new_channel}，每天整天播「{g['t']}」（每小時一個時段）")
        elif not ch:
            sys.exit(f"沒有 {a.channel} 台。要開新頻道請加 --new-channel \"頻道名稱\"")
        if a.at:
            days = parse_days(a.days)
            until = minute(a.until) if a.until else None
            for at in a.at:
                for d in days:
                    put_slot(ch["days"][d], minute(at), a.key, until)
            print(f"排進 {ch['n']} {ch['name']}：週{'、'.join(DOW[d] for d in days)} {', '.join(a.at)}"
                  + (f"～{a.until}" if a.until else ""))

    if a.dry_run:
        print("（--dry-run：沒有寫入 tv.json）")
    else:
        save(D)
        print("已寫入 tv.json。接著跑 node tools/check.js 檢查，再用 node tools/preview.js 預覽。")


def main():
    p = argparse.ArgumentParser(description="懷舊電視台加節目工具", formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search", help="搜尋 YouTube")
    s.add_argument("query")
    s.add_argument("-n", type=int, default=20)
    s.set_defaults(f=cmd_search)
    s = sub.add_parser("list", help="列出播放清單／頻道的影片")
    s.add_argument("url")
    s.set_defaults(f=cmd_list)
    s = sub.add_parser("check", help="檢查影片能不能嵌入播放")
    s.add_argument("ids", nargs="*")
    s.add_argument("--file", help="從檔案讀影片 ID")
    s.set_defaults(f=cmd_check)
    s = sub.add_parser("add", help="加節目並排進頻道")
    s.add_argument("sources", nargs="+", help="播放清單網址、影片網址或影片 ID")
    s.add_argument("--key", required=True, help="節目代號，英數字，例如 mtg")
    s.add_argument("--title", help="節目名稱，會顯示在節目表")
    s.add_argument("--append", action="store_true", help="代號已存在時，把影片加進去")
    s.add_argument("--min", type=int, default=0, help="只收這個秒數以上的影片")
    s.add_argument("--channel", type=int, help="排進幾台")
    s.add_argument("--new-channel", help="開新頻道，填頻道名稱")
    s.add_argument("--ads", default="yes", choices=["yes", "no", "psa"], help="新頻道要不要插廣告")
    s.add_argument("--at", nargs="*", default=[], help="開始時間，可寫多個，例如 20:00 23:00")
    s.add_argument("--until", help="結束時間，結束後接回原本的節目")
    s.add_argument("--days", default="0-6", help="0～6 代表週日到週六，例如 1-5 或 0,6")
    s.add_argument("--no-embed-check", action="store_true", help="不檢查能不能嵌入（比較快）")
    s.add_argument("--dry-run", action="store_true")
    s.set_defaults(f=cmd_add)
    a = p.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
