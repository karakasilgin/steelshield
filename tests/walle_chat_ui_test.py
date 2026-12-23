import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8771"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[];reqs=[]
def ok(n,c,i=""): res.append((n,bool(c),i))
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
SUG=["#14 detaylarını göster","Damping marjı nedir?","<b>x</b> Son çelik haberleri",""]
def route(rt):
    r=rt.request
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "/functions/v1/wall-e" in r.url:
        reqs.append(json.loads(r.post_data))
        return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"reply":"**[#14] A → B**","suggestions":SUG}))
    return rt.abort()
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={"width":1280,"height":900});pg.add_init_script("window.__SS_NOGATE=true");pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.goto("http://localhost:8771/?view=home");pg.wait_for_timeout(1200);pg.click("#wFab")
    ok("starter chips before first message",pg.locator(".wchip").count()==4 and not pg.evaluate("document.getElementById('wChips').classList.contains('fu')"))
    pg.fill("#wIn","Çin HRC");pg.keyboard.press("Enter");pg.wait_for_timeout(500)
    ok("follow-up chips replace starters (empty dropped)",pg.locator(".wchip").count()==3)
    ok("follow-up label shown",pg.evaluate("document.getElementById('wChips').classList.contains('fu')") and pg.evaluate("document.getElementById('wChips').dataset.l")=="Suggested questions")
    ok("chip text is escaped, not HTML",pg.locator(".wchip >> nth=2").inner_text().startswith("<b>x</b>") and pg.locator("#wChips b").count()==0)
    pg.click(".wchip >> nth=0");pg.wait_for_timeout(500)
    ok("clicking a chip sends it as the next user message",len(reqs)==2 and reqs[1]["messages"][-1]["content"]=="#14 detaylarını göster" and len(reqs[1]["messages"])==3)
    pg.reload();pg.wait_for_timeout(1000);pg.click("#wFab")
    ok("suggestions survive a reload",pg.locator(".wchip").count()==3)
    pg.click("#wNew");pg.wait_for_timeout(200)
    ok("new chat resets to starter chips",pg.locator(".wchip").count()==4)
    b.close()
finally: srv.terminate()
ok("no page errors",not errs,errs)
bad=[r for r in res if not r[1]]
for n,c,i in res: print("PASS" if c else "FAIL",n,i if not c else "")
print("ok",len(res)-len(bad),"bad",len(bad))
