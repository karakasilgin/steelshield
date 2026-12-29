import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8772"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[];fb=[];miss=[]
def ok(n,c,i=""): res.append((n,bool(c),i))
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
EXT="An electric arc furnace heats charged material by means of an electric arc. Arc furnaces range in size from small units to large units used for secondary steelmaking."
def sb(rt):
    r=rt.request
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "/functions/v1/wall-e" in r.url: return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"reply":"none","kind":"none","suggestions":[]}))
    if "/rest/v1/walle_feedback" in r.url: fb.append(json.loads(r.post_data)); return rt.fulfill(status=201,headers=H,body="")
    if "/rest/v1/walle_unanswered" in r.url: miss.append(json.loads(r.post_data)); return rt.fulfill(status=201,headers=H,body="")
    if "/rest/v1/walle_taught" in r.url: return rt.fulfill(status=200,content_type="application/json",headers=H,body="[]")
    return rt.fulfill(status=200,content_type="application/json",headers=H,body="[]")
def wiki(rt):
    u=rt.request.url
    if "/w/api.php" in u: return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"query":{"search":[{"title":"Electric arc furnace"}]}}))
    return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"type":"standard","title":"Electric arc furnace","extract":EXT,"content_urls":{"desktop":{"page":"https://en.wikipedia.org/wiki/Electric_arc_furnace"}}}))
try:
  with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={"width":1280,"height":900},service_workers="block");pg=c.new_page()
    pg.add_init_script("window.__SS_NOGATE=true;localStorage.setItem('ss2_lang','\"en\"');localStorage.setItem('ss2_auth',JSON.stringify({access_token:'a.b.c',refresh_token:'r',expires_at:9999999999,email:'u@x.com'}))")
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",sb); pg.route("https://*.wikipedia.org/**",wiki)
    pg.goto("http://localhost:8772/?view=home");pg.wait_for_timeout(1200);pg.click("#wFab")
    pg.fill("#wIn","What is an electric arc furnace?");pg.keyboard.press("Enter");pg.wait_for_timeout(1500)
    last=pg.locator("#wLog .wm.a").last
    t=last.inner_text()
    ok("unanswerable question gets a web answer",("electric arc" in t.lower()) and "Electric arc furnace" in t, t[:120])
    ok("source link points to wikipedia",pg.locator("#wLog .wm.a a[href^='https://en.wikipedia.org/wiki/Electric_arc_furnace']").count()==1)
    ok("marked as general knowledge, not official","not an official source" in t)
    ok("miss is still logged for the daily learner",len(miss)==1 and miss[0]["kind"]=="none")
    ok("feedback buttons shown on the answer",pg.locator("#wLog .wm.a .wfb button").count()>=2)
    pg.locator("#wLog .wm.a .wfb button[data-v='-1']").last.click();pg.wait_for_timeout(500)
    ok("thumbs-down sent to walle_feedback",len(fb)==1 and fb[0]["vote"]==-1 and fb[0]["question"].startswith("What is an electric") and "Electric arc furnace" in fb[0]["answer"],fb)
    ok("buttons locked after voting",pg.locator("#wLog .wm.a .wfb button:disabled").count()>=2 and pg.locator("#wLog .wm.a .wfb button.on").count()==1)
    pg.locator("#wLog .wm.a .wfb button").first.click(force=True);pg.wait_for_timeout(300)
    ok("cannot vote twice",len(fb)==1)
    pg.fill("#wIn","What is the meaning of qqzzxx nonsense?");pg.keyboard.press("Enter");pg.wait_for_timeout(1200)
    ok("no ghost web answer when nothing matches the question",pg.locator("#wLog .wm.a a[href*='wikipedia']").count()==1)
    b.close()
finally: srv.terminate()
ok("no page errors",not errs,errs)
bad=[r for r in res if not r[1]]
for n,c,i in res: print("PASS" if c else "FAIL",n,i if not c else "")
print("ok",len(res)-len(bad),"bad",len(bad))
