# 那年的電視

台灣 2000 年代初期的電視台模擬網站。節目和廣告都是 YouTube 上的舊影片，依節目表在各頻道播出，可以轉台、看節目表，節目中間會穿插當年的廣告和台呼。

純靜態網站（HTML + JavaScript + 一個 JSON 資料檔），不需要後端。

---

## 1. 執行

### 1-1 本機

```bash
git clone https://github.com/jimmy00538/early2000tv.git
cd early2000tv
python3 -m http.server 8000
```

開啟 http://localhost:8000

需要透過本機伺服器開啟；直接用瀏覽器打開 `index.html` 會讀不到 `tv.json`。

### 1-2 GitHub Pages

1. Fork 這個 repo。
2. Settings → Pages → Source 選 **Deploy from a branch**，Branch 選 **main**、資料夾 **/ (root)**。
3. 幾分鐘後網站會出現在 `https://<帳號>.github.io/<repo 名稱>/`。

---

## 2. 專案結構

| 檔案 | 說明 |
|---|---|
| `index.html` | 頁面 |
| `tv.css` | 樣式與各台配色 |
| `tv.js` | 排節目、插廣告、轉台、播放器控制 |
| `tv.json` | 頻道、節目、廣告資料 |
| `tools/tvtool.py` | 搜尋 YouTube、列出播放清單、檢查嵌入、新增節目 |
| `tools/check.js` | 驗證 `tv.json`，並模擬一整週所有頻道的排程 |
| `tools/preview.js` | 列出某頻道某天的實際排程 |
| `tools/smoke.py` | 以無頭瀏覽器開啟網站，檢查三種螢幕尺寸是否有錯誤 |
| `tools/engine.js` | 供 `check.js`、`preview.js` 使用，直接載入 `tv.js` 的排程程式 |

---

## 3. 新增節目

### 3-1 環境

- Python 3：`pip install -r requirements.txt`
- Node.js：執行 `check.js`、`preview.js`

### 3-2 用 tvtool.py

```bash
# 搜尋影片
python tools/tvtool.py search "雲彩飛揚 大愛劇場"

# 列出播放清單（影片 ID、片長、標題）
python tools/tvtool.py list "https://www.youtube.com/playlist?list=PLc8M1wVJOpHwOxNr3JnwpQWT3t-5Jz4nl"

# 把播放清單新增為節目，排在 28 台週一到週五 20:00–21:00
python tools/tvtool.py add --key ycfy --title "雲彩飛揚" \
  "https://www.youtube.com/playlist?list=PLc8M1wVJOpHwOxNr3JnwpQWT3t-5Jz4nl" \
  --min 1200 --channel 28 --at 20:00 --until 21:00 --days 1-5

# 驗證與預覽
node tools/check.js
node tools/preview.js 28 2026-12-21
```

`add` 會讀取片長、略過無法嵌入的影片、記錄上傳頻道，並寫入 `tv.json`。

| 參數 | 說明 |
|---|---|
| `--key` | 節目代號（不可與現有重複） |
| `--title` | 節目名稱 |
| `--channel` | 頻道號碼 |
| `--at` | 開始時間，可多個，例如 `--at 12:00 20:00` |
| `--until` | 結束時間，之後接回原本該時段的節目；省略則播到下一個時段 |
| `--days` | 0–6 代表週日到週六，例如 `1-5`、`0,6`；預設每天 |
| `--min` | 只收此秒數以上的影片 |
| `--new-channel "名稱"` | 新增頻道（號碼用 `--channel`），整天播此節目 |
| `--ads` | 新頻道的廣告：`yes`、`no`、`psa` |
| `--append` | 代號已存在時，把影片加入該節目 |
| `--no-embed-check` | 不檢查嵌入 |
| `--dry-run` | 只顯示變更，不寫入 |

來源也可以是單支影片網址或影片 ID：

```bash
python tools/tvtool.py add --key abc --title "節目名稱" dQw4w9WgXcQ 9bZkp7q19f8 --channel 34 --at 21:00
```

檢查影片是否允許嵌入：

```bash
python tools/tvtool.py check <影片ID> <影片ID>
python tools/tvtool.py check --file ids.txt
```

### 3-3 更新版本號

`index.html` 載入 `tv.js?v=36`，`tv.js` 載入 `tv.json?v=36`。修改後把兩處一起改成新數字，避免瀏覽器使用快取的舊版。

---

## 4. tv.json 格式

### 4-1 頂層

```json
{
  "ch":    [ 頻道, ... ],
  "g":     { "節目代號": { "t": "節目名稱", "v": [ ["影片ID", 秒數], ... ] } },
  "clips": { "影片ID": 秒數 },
  "up":    [ "上傳頻道名稱", ... ],
  "ux":    { "影片ID": up 索引 },
  "ug":    { "節目代號": up 索引 },
  "fl":    { "節目代號": [ "補位節目代號" ] },
  "fb":    { "節目代號": "備援節目代號" },
  "rate":  { "節目代號": 分級 },
  "rk":    { "節目代號": 次數 },
  "cls":   { "影片ID": "p" | "s" | "l" }
}
```

| 欄位 | 說明 |
|---|---|
| `ch` | 頻道清單，順序即轉台順序 |
| `g` | 節目群組；`g.ad` 是共用廣告庫，每筆為 `["影片ID", 秒數, "廣告名稱"]` |
| `clips` | 台呼、片頭、宣傳短片的秒數 |
| `up` / `ux` / `ug` | 遙控列顯示的影片來源：`ux` 指定單支影片，`ug` 指定整個節目 |
| `fl` | 節目播完仍有空檔時，用來補位的節目 |
| `fb` | 節目影片都無法播放時改播的節目 |
| `rate` | 節目分級，搭配頻道的 `rt` |
| `rk` | 播放失敗幾次後改播備援（預設 3） |
| `cls` | 個別影片的畫面比例修正，對應 `tv.css` 的 `.clip.p` / `.clip.s` / `.clip.l` |

### 4-2 頻道

```json
{
  "n": 28, "name": "八大綜合台", "ads": "yes", "ad": [], "th": "gtv",
  "rt": {}, "idn": ["影片ID"], "brk": [], "op": [],
  "days": [ 週日, 週一, 週二, 週三, 週四, 週五, 週六 ]
}
```

| 欄位 | 說明 |
|---|---|
| `n` / `name` | 頻道號碼／名稱 |
| `ads` | `yes` 節目中插廣告；`no` 不插；`psa` 只播 `ad` 與 `adg` 的廣告；`end` 節目結束後播一次 |
| `ad` | `psa` 頻道可用的廣告在 `g.ad.v` 的索引 |
| `adg` | 選填，此頻道專屬的廣告群組 |
| `th` | 配色，對應 `tv.css` 的 `.th-<名稱>`；預設 `on` |
| `idn` | 台呼，節目前隨機播一支（秒數寫在 `clips`） |
| `brk` | 廣告時段開頭的宣傳短片 |
| `op` | 特定節目的片頭：`[["節目名稱正規表示式", ["影片ID"]]]` |
| `rt` | 分級畫面：`{"分級": "影片ID"}` |
| `days` | 7 天的時段表，索引 0 為週日 |

### 4-3 時段

```json
[開始分鐘, "節目代號", 0]
```

- 分鐘從 06:00 起算：`(時 × 60 + 分 − 360)`，負數加 1440。例：06:00 = 0、20:00 = 840、00:00 = 1080、02:00 = 1200。
- 每天第一個時段必須是 `0`，時段依時間排序；每個時段播到下一個時段開始。
- 第三個值：`0` 各時段起始集數錯開；`1` 依日期逐日往下一集。
- 可加第四個值，作為該時段在節目表上顯示的名稱。
- 節目代號 `"off"` 表示收播。

### 4-4 節目群組

```json
"ycfy": { "t": "雲彩飛揚", "v": [ ["cki5_7w5xw8", 2801], ["WBWikOs3t1A", 2816] ] }
```

影片依集數排序。影片長於時段會被截斷；時段未排滿時接下一集或補廣告。電影類節目可在影片後加第三個值作為片名。

---

## 5. 設定

`tv.js` 開頭的 `CONTACT_EMAIL` 是「關於本站與版權聲明」中顯示的聯絡信箱，空字串則不顯示。聲明內文同樣在 `tv.js`。

---

## 6. 測試

```bash
node tools/check.js          # 資料驗證 + 一週排程模擬
pip install playwright && python -m playwright install chromium
python tools/smoke.py        # 瀏覽器載入測試
```

---

## 7. 說明

- 影片透過 YouTube 官方嵌入播放器播放，本專案不儲存、不下載任何影片；影片權利屬於各權利人。
- 上傳者刪除影片或關閉嵌入後即無法播放，可用 `tvtool.py check` 定期檢查。
- 頻道號碼、節目表與廣告穿插為情境模擬，不是當年的實際播出紀錄。
