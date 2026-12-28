import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8786"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[]
def ok(n,c): res.append((n,bool(c)))
AUTH="if(location.pathname.indexOf('login')<0)localStorage.setItem('ss2_auth',JSON.stringify({access_token:'a.b.c',refresh_token:'r',expires_at:9999999999,email:'u@x.com'}));"
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    for lang,label in (("tr","Çıkış yap"),("en","Sign out")):
        c=b.new_context(viewport={"width":1280,"height":800},service_workers="block");pg=c.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
        calls=[];pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",lambda r:(calls.append(r.request.url),r.fulfill(status=204,body="",headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"})))
        pg.add_init_script("window.__SS_NOGATE=true;localStorage.setItem('ss2_lang','\"%s\"');"%lang+AUTH)
        pg.goto("http://localhost:8786/index.html?view=explorer");pg.wait_for_selector("#logout")
        ok(lang+": button visible with label",pg.locator("#logout").is_visible() and pg.locator("#logout").get_attribute("title")==label)
        pg.click("#logout");pg.wait_for_url("**/login.html*",timeout=8000)
        ok(lang+": lands on login page",True)
        ok(lang+": session cleared",pg.evaluate("localStorage.getItem('ss2_auth')")is None)
        ok(lang+": server logout requested",any("/auth/v1/logout" in u for u in calls))
        c.close()
    # mobile: still reachable
    c=b.new_context(viewport={"width":390,"height":780},service_workers="block");pg=c.new_page()
    pg.add_init_script("window.__SS_NOGATE=true;"+AUTH);pg.goto("http://localhost:8786/index.html?view=explorer");pg.wait_for_selector("#logout")
    ok("mobile: button visible",pg.locator("#logout").is_visible());c.close();b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
print("ok",len(res)-len(bad),"bad",len(bad),errs)
