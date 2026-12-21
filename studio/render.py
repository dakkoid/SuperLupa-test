"""Render a local preview without overwriting the published film."""
import base64
import json
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import subprocess
import sys
from playwright.sync_api import sync_playwright

studio = Path(__file__).resolve().parent
ffmpeg = sys.argv[1] if len(sys.argv)>1 else "ffmpeg"

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):
        super().__init__(*args,directory=str(studio.parent),**kw)

server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome",args=["--enable-unsafe-swiftshader"])
    page=browser.new_page()
    for name in ["studio.html","film.json","old.jpg"]:
        page.route("**/"+name, lambda route: route.fulfill(path=studio/route.request.url.split("/")[-1]))
    page.goto(f"http://127.0.0.1:{server.server_port}/studio.html")
    page.wait_for_function('typeof window.frame==="function"')
    count=round(sum(v[0] for v in json.loads((studio/"film.json").read_text()))*30)
    command=[ffmpeg,"-y","-v","error","-f","image2pipe","-r","30","-vcodec","mjpeg","-i","-",
             "-i",str(studio/"sound.m4a"),"-c:v","libx264","-threads","8","-preset","fast","-crf","17",
             "-pix_fmt","yuv420p","-c:a","copy","-movflags","+faststart",str(studio/"preview.mp4")]
    with subprocess.Popen(command,stdin=subprocess.PIPE) as proc:
        for n in range(count):
            data=base64.b64decode(page.evaluate("n=>window.frame(n)",n))
            proc.stdin.write(data)
            if n==25:(studio/"preview.jpg").write_bytes(data)
        proc.stdin.close()
        if proc.wait():raise RuntimeError("Ошибка FFmpeg")
    browser.close()
server.shutdown()
