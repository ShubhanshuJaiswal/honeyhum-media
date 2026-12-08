import sys, json, http.server, threading, functools, os
from playwright.sync_api import sync_playwright
web=os.path.join(os.path.dirname(os.path.abspath(__file__)),'web')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=web)); port=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
page,out=sys.argv[1],sys.argv[2]; cmds=sys.argv[3:]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    V="v=1" in page; pg=b.new_page(viewport={"width":1080,"height":1920} if V else {"width":1920,"height":1080})
    pg.on("pageerror",lambda e:print("pageerror:",e))
    pg.on("console",lambda m:print("console:",m.text) if m.type=="error" else None)
    pg.goto(f"http://127.0.0.1:{port}/{page}"); pg.wait_for_function("window.READY===true",timeout=90000)
    for i,c in enumerate(cmds or ["0"]):
        if c!="0": pg.evaluate(c)
        pg.screenshot(path=out.replace(".jpg",f"_{i}.jpg"),type="jpeg",quality=90)
    b.close()
