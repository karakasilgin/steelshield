import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8766"],cwd="/home/claude/ss-repo",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
ok=bad=0
def chk(c,m):
    global ok,bad
    if c: ok+=1
    else: bad+=1;print("FAIL",m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    def mk():
        c=b.new_context();pg=c.new_page();pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",lambda r:r.fulfill(status=200,content_type="application/json",body="[]"));return c,pg
    c,pg=mk();pg.goto("http://localhost:8766/");pg.wait_for_timeout(500)
    chk("login.html" in pg.url and "next=" in pg.url,"anon -> login "+pg.url)
    pg.goto("http://localhost:8766/?view=home");pg.wait_for_timeout(400);chk("login.html" in pg.url,"anon with query -> login")
    pg.evaluate("localStorage.setItem('ss2_auth',JSON.stringify({access_token:'a.b.c',refresh_token:'r',expires_at:9999999999,email:'u@x.com'}))")
    pg.goto("http://localhost:8766/login.html");pg.wait_for_timeout(500);chk("login.html" not in pg.url,"signed-in login -> app "+pg.url)
    chk(pg.locator(".top").count()>0,"app rendered")
    pg.goto("http://localhost:8766/#access_token=x.y.z&refresh_token=r&expires_in=3600");pg.wait_for_timeout(500);chk("login.html" not in pg.url,"magic link hash not gated")
    pg.evaluate("localStorage.removeItem('ss2_auth')");pg.goto("http://localhost:8766/legal.html");chk("login.html" not in pg.url,"legal public")
    b.close()
finally: srv.terminate()
print("ok",ok,"bad",bad)
