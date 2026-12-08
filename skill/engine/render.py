"""Render a song timeline to an MP4 (video only), 1920x1080 30fps, resumable in chunks."""
import sys, os, json, subprocess, time, http.server, threading, functools
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, "web")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def main(tl_rel, out, fps=30, chunk_s=10):
    T = json.load(open(os.path.join(WEB, tl_rel))); n = int(T["total"] * fps)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=WEB)); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    work = out + ".parts"; os.makedirs(work, exist_ok=True)
    per = chunk_s * fps; chunks = [(i, min(n, i + per)) for i in range(0, n, per)]
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        V = T.get("vertical"); pg = b.new_page(viewport={"width": 1080, "height": 1920} if V else {"width": 1920, "height": 1080})
        pg.on("pageerror", lambda e: print("pageerror:", e, flush=True))
        pg.goto(f"http://127.0.0.1:{port}/scene.html?t={tl_rel}" + ("&v=1" if V else "")); pg.wait_for_function("window.READY===true", timeout=120000)
        t0 = time.time()
        for ci, (a, z) in enumerate(chunks):
            f = os.path.join(work, f"c{ci:04d}.mp4")
            if os.path.exists(f): continue
            tmp = f + ".tmp.mp4"
            ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(fps), "-c:v", "mjpeg", "-i", "-",
                                   "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", str(fps), tmp], stdin=subprocess.PIPE)
            for i in range(a, z):
                pg.evaluate(f"renderFrame({i / fps})"); ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
            ff.stdin.close()
            if ff.wait() == 0: os.replace(tmp, f)
            print(f"chunk {ci+1}/{len(chunks)} frames {z}/{n} {time.time()-t0:.0f}s", flush=True)
        b.close()
    lst = os.path.join(work, "list.txt")
    open(lst, "w").write("".join(f"file '{os.path.join(work, f'c{i:04d}.mp4')}'\n" for i in range(len(chunks))))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out + ".tmp.mp4"], check=True)
    os.replace(out + ".tmp.mp4", out); print("video ok", out)
if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
