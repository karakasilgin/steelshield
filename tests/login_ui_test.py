import json,subprocess,time,base64
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8768"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
b64=lambda d:base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
def jwt(am): return b64({"alg":"HS256"})+"."+b64({"email":"new@example.com","sub":"u9","app_metadata":am})+".sig"
res=[];errs=[];st={"reg":None,"tok":[],"prof":None,"taken":False,"bad":False}
def ok(n,c,i=""): res.append((n,bool(c),i))
def route(rt):
    r=rt.request;u=r.url;m=r.method
    H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
    if m=="OPTIONS": return rt.fulfill(status=204,headers=H)
    J=lambda b,s=200: rt.fulfill(status=s,content_type="application/json",headers=H,body=json.dumps(b))
    if "/functions/v1/register" in u:
        st["reg"]=json.loads(r.post_data)
        if st["taken"]: return J({"error":"email_taken"},409)
        return J({"ok":True})
    if "grant_type=password" in u:
        b=json.loads(r.post_data);st["tok"].append(b)
        if st["bad"] or b["password"]=="wrongpass1": return J({"error_code":"invalid_credentials"},400)
        return J({"access_token":jwt({"signup":"password"}),"refresh_token":"r","expires_in":3600,"user":{"email":b["email"]}})
    if "/rest/v1/profiles" in u and m=="GET": return J([{"display_name":"Ada","company":"Acme Steel"}])
    if "/rest/v1/profiles" in u and m=="PATCH": st["prof"]=(u,json.loads(r.post_data));return rt.fulfill(status=204,headers=H)
    if "/rest/v1/watches" in u and m=="GET": return J([])
    if "/rest/v1/" in u and m=="GET" and ("prefs" in u or "notifications" in u): return J([])
    return rt.fulfill(status=503,headers=H,body="x")
try:
  with sync_playwright() as p:
    br=p.chromium.launch();_c=br.new_context();_c.add_init_script("window.__SS_NOGATE=true");pg=_c.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.goto("http://localhost:8768/#alerts");pg.wait_for_timeout(1500)
    ok("sign-in form has password field and mode tabs",pg.locator("#acP").count()==1 and pg.locator("#acModeUp").count()==1 and pg.locator("#acN").count()==0)
    pg.click("#acModeUp");ok("create-account mode shows name/company",pg.locator("#acN").count()==1 and pg.locator("#acC").count()==1)
    pg.fill("#acE","bad");pg.fill("#acP","abcdefgh1");pg.click("#acGo");ok("bad email rejected locally","valid email" in pg.inner_text("#acMsg") and st["reg"] is None)
    pg.fill("#acE","new@example.com");pg.fill("#acP","");pg.click("#acGo");ok("empty password rejected locally",st["reg"] is None)
    pg.fill("#acN","Ada");pg.fill("#acC","Acme Steel");pg.fill("#acP","abcdefgh1");pg.click("#acGo");pg.wait_for_timeout(1200)
    ok("register called with fields",st["reg"] and st["reg"]["email"]=="new@example.com" and st["reg"]["name"]=="Ada" and st["reg"]["company"]=="Acme Steel",st["reg"])
    ok("auto sign-in after register",len(st["tok"])==1 and pg.evaluate("!!localStorage.getItem('ss2_auth')"))
    t=pg.inner_text("#acct");ok("signed-in shows email + profile values","new@example.com" in t and pg.input_value("#acN")=="Ada" and pg.input_value("#acC")=="Acme Steel")
    ok("unverified-email notice shown","verified" in t)
    pg.fill("#acN","Ada L");pg.click("#acSave");pg.wait_for_timeout(500)
    ok("profile patched for own user id",st["prof"] and "user_id=eq.u9" in st["prof"][0] and st["prof"][1]["display_name"]=="Ada L",st["prof"])
    pg.click("#acOut");ok("sign out returns to sign-in form",pg.locator("#acGo").count()==1 and not pg.evaluate("localStorage.getItem('ss2_auth')"))
    pg.fill("#acE","new@example.com");pg.fill("#acP","wrongpass1");pg.click("#acGo");pg.wait_for_timeout(600)
    ok("wrong password message, not signed in","Wrong email or password" in pg.inner_text("#acMsg") and not pg.evaluate("localStorage.getItem('ss2_auth')"))
    pg.fill("#acP","rightpass1");pg.press("#acP","Enter");pg.wait_for_timeout(800)
    ok("Enter key submits sign-in",pg.evaluate("!!localStorage.getItem('ss2_auth')"))
    pg.click("#acOut");pg.click("#acModeUp");st["taken"]=True;pg.fill("#acE","dup@example.com");pg.fill("#acP","abcdefgh1");pg.click("#acGo");pg.wait_for_timeout(600)
    ok("email_taken shown","already exists" in pg.inner_text("#acMsg"))
    ok("password never leaves via URL/localStorage",not pg.evaluate("JSON.stringify(localStorage).includes('abcdefgh1')") )
    ok("no page errors",not errs,errs)
finally: srv.terminate()
bad=0
for n,c,i in res:
    print("PASS" if c else "FAIL",n,"" if c else i);bad+=not c
print(len(res)-bad,"/",len(res));raise SystemExit(1 if bad else 0)
