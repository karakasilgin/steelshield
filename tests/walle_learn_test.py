import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8772"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[];edge=[];posts=[];logs=[]
def ok(n,c): res.append((n,bool(c)))
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
TAUGHT=[{"id":1,"question":"Galvaniz çelikte çinko kaplama kalınlığı nasıl ölçülür?","answer":"Manyetik veya X-ray kaplama kalınlığı ölçerlerle ölçülür.","source_url":"https://www.iso.org/standard/1.html","lang":"tr"}]
def route(rt):
    r=rt.request
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "walle_taught" in r.url and r.method=="GET": return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps(TAUGHT))
    if "walle_taught" in r.url and r.method=="POST": posts.append(json.loads(r.post_data)); return rt.fulfill(status=201,headers=H,body="")
    if "walle_unanswered" in r.url and r.method=="POST": logs.append(json.loads(r.post_data)); return rt.fulfill(status=201,headers=H,body="")
    if "/functions/v1/wall-e" in r.url:
        edge.append(1); return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"reply":"Bunu bilmiyorum.","kind":"none","suggestions":["Son çelik haberleri"]}))
    return rt.fulfill(status=200,content_type="application/json",headers=H,body="[]")
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={"width":1280,"height":900});pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true;try{localStorage.setItem('ss2_auth',JSON.stringify({access_token:'a.b.c',refresh_token:'r',expires_at:4102444800,email:'t@x.com'}))}catch(e){}")
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.goto("http://localhost:8772/?view=home");pg.wait_for_timeout(1200);pg.click("#wFab")
    pg.fill("#wIn","Galvanizli çelikte çinko kaplama kalınlığı nasıl ölçülür");pg.keyboard.press("Enter");pg.wait_for_timeout(700)
    ok("taught answer is used without calling the engine",len(edge)==0 and "ölçerlerle" in pg.locator("#wLog").inner_text())
    ok("taught answer shows source link and review note",pg.locator("#wLog a[href='https://www.iso.org/standard/1.html']").count()==1 and ("incelendikten sonra" in pg.locator("#wLog").inner_text() or "added after review" in pg.locator("#wLog").inner_text()))
    pg.click("#wNew");pg.fill("#wIn","Kobalt madenleri hakkında ne düşünüyorsun");pg.keyboard.press("Enter");pg.wait_for_timeout(700)
    ok("unrelated question goes to the engine",len(edge)==1)
    ok("unanswered question is logged",len(logs)==1 and logs[0]["kind"]=="none")
    ok("teach chip offered first",pg.locator(".wchip >> nth=0").inner_text()=="Bunu Wall-E'ye öğret" or pg.locator(".wchip >> nth=0").inner_text()=="Teach Wall-E this")
    pg.click(".wchip >> nth=0");pg.wait_for_timeout(200)
    ok("teach form opens prefilled",pg.locator("#wTeach:visible").count()==1 and "Kobalt" in pg.input_value("#wtQ"))
    pg.fill("#wtA","kısa");pg.click("#wtSend");pg.wait_for_timeout(200)
    ok("short answer rejected",len(posts)==0)
    pg.fill("#wtA","Kobalt, bazı alaşımlı çeliklerde alaşım elementi olarak kullanılır.");pg.fill("#wtU","http://bad");pg.click("#wtSend");pg.wait_for_timeout(200)
    ok("non-https source rejected",len(posts)==0)
    pg.fill("#wtU","https://example.org/kobalt");pg.click("#wtSend");pg.wait_for_timeout(500)
    ok("submission posted as pending (server forces status)",len(posts)==1 and posts[0]["source_url"]=="https://example.org/kobalt" and "status" not in posts[0])
    pg.wait_for_timeout(1800)
    ok("form closes after sending",pg.locator("#wTeach:visible").count()==0)
    ok("no page errors",not errs)
    b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
print("ok",len(res)-len(bad),"bad",len(bad),errs)
