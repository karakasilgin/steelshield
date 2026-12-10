import json,subprocess,time,base64
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8767"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
b64=lambda d:base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
JWT=b64({"alg":"HS256"})+"."+b64({"email":"tester@example.com","sub":"u1"})+".sig"
log=[];res=[];errs=[]
def ok(name,c,info=""): res.append((name,bool(c),info))
state={"watches_posted":None,"prefs":None,"patched":False,"deleted":False,"refresh":0,"expire_next":False}
def route(rt):
    r=rt.request;u=r.url;m=r.method;log.append((m,u.split("supabase.co")[1]))
    H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
    if m=="OPTIONS": return rt.fulfill(status=204,headers=H)
    def J(b,s=200): rt.fulfill(status=s,content_type="application/json",headers=H,body=json.dumps(b))
    if "/auth/v1/otp" in u: state["otp"]=(u,json.loads(r.post_data)); return J({})
    if "/auth/v1/token" in u: state["refresh"]+=1; return J({"access_token":JWT,"refresh_token":"r2","expires_in":3600,"user":{"email":"tester@example.com"}})
    if "/rest/v1/" in u and m=="GET" and "/prefs" in u: return J([])
    if "/rest/v1/notifications" in u and m=="GET": return J([{"id":7,"title":"Raised to 50% — Steel","url":"https://www.whitehouse.gov/x","created":"2026-12-08T10:00:00Z","read":False},{"id":8,"title":"XSS <img src=x onerror=alert(1)>","url":"javascript:alert(1)","created":"2026-12-07T10:00:00Z","read":True}])
    if "/rest/v1/notifications" in u and m=="PATCH": state["patched"]=r.post_data; return rt.fulfill(status=204,headers=H)
    if "/rest/v1/prefs" in u and m=="POST": state["prefs"]=json.loads(r.post_data); return rt.fulfill(status=201,headers=H)
    if "/rest/v1/watches" in u and m=="DELETE": state["deleted"]=True; return rt.fulfill(status=204,headers=H)
    if "/rest/v1/watches" in u and m=="POST": state["watches_posted"]=json.loads(r.post_data); return rt.fulfill(status=201,headers=H)
    if "/rest/v1/watches" in u and m=="GET": return J([{"name":"Cloud rule","o":"CN","i":None,"p":None,"h":"72","t":"AD","active":True}])
    # public data: let app fall back to files
    return rt.fulfill(status=503,headers=H,body="x")
try:
  with sync_playwright() as p:
    br=p.chromium.launch();ctx=br.new_context();ctx.add_init_script("window.__SS_NOGATE=true");pg=ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.on("dialog",lambda d:(errs.append("DIALOG "+d.message),d.dismiss()))
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    # 1 signed out + send link
    pg.goto("http://localhost:8767/#alerts");pg.wait_for_timeout(1500)
    ok("signed-out card shows email form",pg.locator("#acIn").count()==1)
    pg.fill("#acE","not-an-email");pg.click("#acIn");ok("invalid email rejected locally","valid email" in pg.inner_text("#acMsg") and "otp" not in str(log))
    pg.fill("#acE","tester@example.com");pg.click("#acIn");pg.wait_for_timeout(500)
    ok("otp request sent with redirect_to + create_user","otp" in state and "redirect_to=" in state["otp"][0] and state["otp"][1]["email"]=="tester@example.com",state.get("otp"))
    ok("confirmation message shown","link sent" in pg.inner_text("#acMsg").lower())
    # 2 magic-link return
    pg.goto("http://localhost:8767/#access_token=%s&refresh_token=r1&expires_in=3600&token_type=bearer"%JWT);pg.wait_for_timeout(2000)
    auth=pg.evaluate("JSON.parse(localStorage.getItem('ss2_auth')||'null')")
    ok("token captured from hash",auth and auth["email"]=="tester@example.com" and auth["refresh_token"]=="r1")
    ok("hash cleaned to #alerts",pg.evaluate("location.hash")=="#alerts")
    ok("signed-in card shows email",pg.locator("#acOut").count()==1 and "tester@example.com" in pg.inner_text("#acct"))
    ok("server notifications rendered",pg.locator("#acct .notif").count()>=3)
    html=pg.inner_html("#acct")
    ok("XSS title escaped, javascript: url not linked","<img src=x" not in html and 'href="javascript:' not in html)
    ok("official https link rendered with rel noopener",'href="https://www.whitehouse.gov/x"' in html and "noopener" in html)
    # 3 save rules
    pg.click("#acUp");pg.wait_for_timeout(600)
    ok("rules replaced on server (delete then insert)",state["deleted"] and isinstance(state["watches_posted"],list) and state["watches_posted"][0].keys()>={"name","o","i","p","h","t","active"},state["watches_posted"])
    ok("empty fields sent as null",state["watches_posted"][0]["i"] is None and state["watches_posted"][0]["o"]=="TR")
    # 4 load rules
    pg.click("#acDown");pg.wait_for_timeout(600)
    ok("rules loaded from account into local list","Cloud rule" in pg.inner_text("#rules"))
    # 5 email toggle
    pg.click("#acMail");pg.wait_for_timeout(500)
    ok("email pref saved false",state["prefs"] and state["prefs"][0]["email_alerts"] is False)
    # 6 mark read
    pg.click("[data-nread='7']");pg.wait_for_timeout(500)
    ok("mark read patched read=true",state["patched"] and json.loads(state["patched"])=={"read":True})
    # 7 expired token -> refresh
    pg.evaluate("(()=>{const a=JSON.parse(localStorage.getItem('ss2_auth'));a.expires_at=1;localStorage.setItem('ss2_auth',JSON.stringify(a))})()")
    pg.reload();pg.wait_for_timeout(2000)
    ok("expired session refreshed automatically",state["refresh"]>=1 and pg.locator("#acOut").count()==1)
    # 8 sign out
    pg.click("#acOut");pg.wait_for_timeout(300)
    ok("sign out clears token and shows form",pg.evaluate("localStorage.getItem('ss2_auth')")is None and pg.locator("#acIn").count()==1)
    ok("no page errors / dialogs",not errs,errs)
finally: srv.terminate()
bad=[r for r in res if not r[1]]
for n,c,i in res: print("PASS" if c else "FAIL",n,"" if c else i)
print(len(res)-len(bad),"/",len(res))
