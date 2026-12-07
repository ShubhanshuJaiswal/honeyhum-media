"""Thumbnail 1280x720: a clean 3D frame (no lyrics) from a song + bold outlined title text + brand badge.
Usage: python3 thumb.py SONG_ID TIME "LINE1\\nLINE2" out.jpg"""
import sys, os, json, io, http.server, threading, functools
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, "web")
FONT = os.path.join(HERE, "fonts", "Fredoka.ttf")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def frame(sid, t, dy=.32):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=WEB)); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = b.new_page(viewport={"width": 1920, "height": 1080})
        pg.goto(f"http://127.0.0.1:{port}/scene.html?t=data/{sid}.json"); pg.wait_for_function("window.READY===true", timeout=120000)
        pg.evaluate("for (const id of ['lyr','ball','brand','title','outro']) document.getElementById(id).style.display='none'")
        pg.evaluate(f"renderThumb({t}, {dy})")
        png = pg.screenshot(type="png"); b.close()
    return Image.open(io.BytesIO(png)).convert("RGB")

def font(sz):
    f = ImageFont.truetype(FONT, sz); f.set_variation_by_name("Bold"); return f

def main(sid, t, text, out):
    cfg = json.load(open(os.path.join(WEB, "config.json")))
    img = frame(sid, float(t)).resize((1280, 720), Image.LANCZOS)
    d = ImageDraw.Draw(img)
    lines = text.replace("\\n", "\n").split("\n")[:2]
    cols = [(255, 90, 54), (47, 124, 246), (61, 187, 74), (255, 176, 31)]
    sz = 118 if max(len(l) for l in lines) <= 12 else 96
    f = font(sz); y = 40
    for i, l in enumerate(lines):
        w = d.textlength(l, font=f); x = 640 - w / 2
        sh = Image.new("RGBA", img.size, (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
        ds.text((x + 6, y + 10), l, font=f, fill=(43, 45, 110, 140), stroke_width=14, stroke_fill=(43, 45, 110, 140))
        img.paste(sh.filter(ImageFilter.GaussianBlur(3)), (0, 0), sh.filter(ImageFilter.GaussianBlur(3)))
        d.text((x, y), l, font=f, fill=cols[i % len(cols)], stroke_width=12, stroke_fill=(255, 255, 255))
        y += int(sz * 1.05)
    # brand badge bottom-left
    bf = font(40); bw = d.textlength(cfg["brand"], font=bf)
    d.rounded_rectangle((24, 640, 24 + bw + 44, 700), radius=30, fill=tuple(cfg.get("badge", [255, 90, 138])))
    d.text((46, 646), cfg["brand"], font=bf, fill=(255, 255, 255))
    img.save(out, quality=92); print("thumb ok", out)

if __name__ == "__main__":
    main(*sys.argv[1:5])
