import json,subprocess,time,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8765"],cwd="/home/claude/ss-repo",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
calls=[];ok=0;bad=0
def chk(c,m):
    global ok,bad
    if c: ok+=1
    else: bad+=1;print("FAIL",m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page()
    errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    def route(r):
        u=r.request.url;calls.append((u,r.request.post_data))
        if "token?grant_type=password" in u:
            d=json.loads(r.request.post_data)
            if d["password"]=="wrongpass1": return r.fulfill(status=400,content_type="application/json",body='{"error_code":"invalid_credentials"}')
            return r.fulfill(status=200,content_type="application/json",body=json.dumps({"access_token":"a.b.c","refresh_token":"r","expires_in":3600,"user":{"email":d["email"]}}))
        if "/functions/v1/register" in u:
            d=json.loads(r.request.post_data)
            if d["email"]=="dup@x.com": return r.fulfill(status=409,content_type="application/json",body='{"error":"email_taken"}')
            return r.fulfill(status=200,content_type="application/json",body='{"ok":true}')
        r.continue_()
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.goto("http://localhost:8765/login.html")
    chk(pg.inner_text("#go")=="Sign in","default sign in button")
    pg.click("[data-l=tr]");chk(pg.inner_text("#go")=="Giriş yap","tr button");chk("hoş geldiniz" in pg.inner_text("h1"),"tr h1")
    pg.click("[data-l=en]")
    pg.fill("#e","bad");pg.fill("#p","x");pg.click("#go");chk("valid email" in pg.inner_text("#msg"),"email validation")
    pg.fill("#e","a@b.com");pg.fill("#p","wrongpass1");pg.click("#go");pg.wait_for_timeout(300);chk("Wrong email" in pg.inner_text("#msg"),"wrong pw msg");chk(pg.is_enabled("#go"),"button re-enabled")
    pg.click("#tUp");chk(pg.is_visible("#n"),"name field visible on signup");chk(pg.inner_text("#go")=="Create account","signup button")
    pg.fill("#e","dup@x.com");pg.fill("#p","Password123");pg.click("#go");pg.wait_for_timeout(300);chk("already exists" in pg.inner_text("#msg"),"dup msg")
    pg.fill("#n","Ada");pg.fill("#c","Acme");pg.fill("#e","new@x.com");pg.click("#go");pg.wait_for_timeout(1200)
    reg=[c for c in calls if "register" in c[0]][-1];d=json.loads(reg[1]);chk(d["name"]=="Ada" and d["company"]=="Acme","register body")
    a=json.loads(pg.evaluate("localStorage.getItem('ss2_auth')") or "null");chk(a and a["email"]=="new@x.com" and a["access_token"],"session saved")
    chk("login.html" not in pg.url,"redirected "+pg.url)
    pg.evaluate("localStorage.removeItem('ss2_auth')");pg.goto("http://localhost:8765/login.html?mode=up&next=//evil.com");chk(pg.is_visible("#n"),"mode=up")
    pg.fill("#e","z@x.com");pg.fill("#p","Password123");pg.click("#go");pg.wait_for_timeout(1200);chk("evil.com" not in pg.url,"open redirect blocked "+pg.url)
    chk(not errs,"page errors "+str(errs))
    b.close()
finally: srv.terminate()
print("ok",ok,"bad",bad)
