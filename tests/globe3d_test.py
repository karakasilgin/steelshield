import subprocess,time,json,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
srv=subprocess.Popen(["python3","-m","http.server","8783"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[]
def ok(n,c): res.append((n,bool(c)))
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
def route(rt):
    r=rt.request
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "/auth/v1/token" in r.url: return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"access_token":"a.b.c","refresh_token":"r","expires_in":3600,"user":{"email":"u@x.com"}}))
    return rt.fulfill(status=200,content_type="application/json",headers=H,body="[]")
ARGS=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
def var(pg,sel):
    box=pg.locator(sel).bounding_box();png=pg.screenshot(clip=box)
    return sum(ImageStat.Stat(Image.open(io.BytesIO(png)).convert("L")).stddev)
def until(pg,expr,timeout=15):
    t=time.time()
    while time.time()-t<timeout:
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        time.sleep(0.15)
    raise Exception("timeout: "+expr)
def login(pg):
    pg.fill("#e","u@x.com");pg.fill("#p","secret-pass-1");pg.click("#go")
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    def page(init="",**kw):
        c=b.new_context(viewport={"width":1280,"height":800},service_workers="block",**kw);pg=c.new_page()
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
        pg.add_init_script("localStorage.setItem('ss2_lang','\"tr\"');"+init);return c,pg
    # 1) automated browsers skip the 3D scene
    c,pg=page();pg.goto("http://localhost:8783/login.html");pg.wait_for_timeout(900)
    ok("webdriver: 3D skipped, form works",pg.locator("#g3.on").count()==0 and pg.locator("#go:visible").count()==1);c.close()
    # 2) full flow with 3D
    c,pg=page("window.__SS_3D=true;")
    pg.goto("http://localhost:8783/login.html");pg.wait_for_selector("#g3.on",timeout=20000);pg.wait_for_timeout(800)
    ok("login: globe canvas visible and drawn",pg.locator("#g3.on").count()==1 and var(pg,"#g3")>6)
    ok("login: form and pitch text present",pg.locator(".pitch h2:visible").count()==1 and pg.locator("#e:visible").count()==1)
    login(pg);until(pg,"document.body.classList.contains('diving')",8)
    ok("login: dive starts after sign-in",pg.evaluate("sessionStorage.getItem('ss2_intro')")=="1")
    until(pg,"location.pathname.indexOf('login')<0",15)
    until(pg,"!document.documentElement.classList.contains('intro')",15)
    ok("site: intro finished and flag cleared",pg.evaluate("sessionStorage.getItem('ss2_intro')") in (None,""))
    pg.wait_for_selector("#g3h.on",timeout=15000);pg.wait_for_timeout(1500)
    ok("hub: hero globe drawn",pg.locator("#v-hub.on").count()==1 and var(pg,"#hubHero")>8)
    ok("hub: sector cards present",pg.locator(".hubc").count()==3)
    pg.click("[data-pick=steel]");pg.wait_for_timeout(700)
    ok("leaving the hub pauses nothing visible (hero hidden)",pg.locator("#v-hub.on").count()==0)
    c.close()
    # 3) reduced motion: no dive, no intro
    c,pg=page("window.__SS_3D=true;",reduced_motion="reduce")
    pg.goto("http://localhost:8783/login.html");pg.wait_for_selector("#g3.on",timeout=20000)
    t0=time.time();login(pg);until(pg,"location.pathname.indexOf('login')<0",8)
    ok("reduced motion: straight in, no dive",time.time()-t0<4)
    ok("reduced motion: no intro overlay",pg.evaluate("document.documentElement.classList.contains('intro')")==False)
    c.close()
    # 4) no WebGL: graceful
    c,pg=page("window.__SS_3D=true;(function(){var g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){return /webgl/.test(t)?null:g.apply(this,arguments)}})();")
    pg.goto("http://localhost:8783/login.html");pg.wait_for_timeout(1500)
    ok("no WebGL: canvas stays off, sign-in still works",pg.locator("#g3.on").count()==0)
    login(pg);until(pg,"location.pathname.indexOf('login')<0",8)
    ok("no WebGL: site opens without intro",pg.evaluate("document.documentElement.classList.contains('intro')")==False and pg.locator("#hub .hubc").count()==3)
    c.close()
    b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
print("ok",len(res)-len(bad),"bad",len(bad),errs)
