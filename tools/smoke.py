#!/usr/bin/env python3
"""
在電腦上用無頭瀏覽器實際打開網站，確認頁面能載入、沒有 JavaScript 錯誤、
手機直拿、手機橫拿、電腦三種畫面大小都正常。

需要先安裝：
  pip install playwright
  python -m playwright install chromium

用法：python tools/smoke.py
（如果想用電腦上已經裝好的 Chrome，可以設定環境變數 CHROME=/path/to/chrome）
"""
import asyncio
import functools
import http.server
import os
import socketserver
import sys
import threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8099
SIZES = [("手機直拿", 390, 780), ("手機橫拿", 844, 390), ("電腦", 1280, 720)]


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    s = socketserver.TCPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


async def run():
    from playwright.async_api import async_playwright
    ok = True
    async with async_playwright() as p:
        kw = {"args": ["--autoplay-policy=no-user-gesture-required"]}
        if os.environ.get("CHROME"):
            kw["executable_path"] = os.environ["CHROME"]
        b = await p.chromium.launch(**kw)
        for name, w, h in SIZES:
            pg = await b.new_page(viewport={"width": w, "height": h})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            # 只測網站本身，不連 YouTube
            await pg.route("**/*youtube*/**", lambda r: r.abort())
            await pg.goto(f"http://127.0.0.1:{PORT}/")
            try:
                await pg.wait_for_function("window.__tv && window.__tv.D && window.__tv.D.ch", timeout=15000)
                n = await pg.evaluate("window.__tv.D.ch.length")
            except Exception as e:
                n = 0
                errs.append("網站沒有載入節目表：" + str(e)[:100])
            print(f"{name} {w}x{h}：{n} 個頻道，" + ("沒有錯誤" if not errs else "錯誤：" + "；".join(errs)))
            ok = ok and not errs and n > 0
            await pg.close()
        await b.close()
    return ok


if __name__ == "__main__":
    srv = serve()
    good = asyncio.run(run())
    srv.shutdown()
    print("全部通過" if good else "有問題，請看上面的錯誤")
    sys.exit(0 if good else 1)
