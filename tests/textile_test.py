import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8774"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[];edge=[]
def ok(n,c): res.append((n,bool(c)))
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
NEWS={"updated":"2026-12-21T10:00:00Z","items":[{"t":"Turkish yarn exporters see orders recover","u":"https://www.fibre2fashion.com/news/a","s":"Fibre2Fashion","d":"2026-12-20T10:00:00Z","l":"en","f":"x","c":"market"},{"t":"Türkiye iplik ithalatında damping önlemi sürüyor","u":"https://www.dunya.com/b","s":"Dünya","d":"2026-12-19T10:00:00Z","l":"tr","f":"x","c":"trade"}]}
TAUGHT=[{"id":1,"question":"Ne (İngiliz pamuk numarası) tex'e nasıl çevrilir?","answer":"Tex = 590,54 / Ne.","source_url":"https://coats.com/en/?p=12992","lang":"tr"}]
def route(rt):
    r=rt.request
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "walle_taught" in r.url and r.method=="GET": return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps(TAUGHT))
    if "walle_unanswered" in r.url and r.method=="POST": return rt.fulfill(status=201,headers=H,body="")
    if "/functions/v1/wall-e" in r.url: edge.append(1); return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"reply":"x","kind":"none"}))
    return rt.fulfill(status=200,content_type="application/json",headers=H,body="[]")
def ask(pg,t):
    pg.fill("#wIn",t);pg.keyboard.press("Enter");pg.wait_for_timeout(400);return pg.locator("#wLog .wm.a").last.inner_text()
def setv(pg,card,k,v): pg.fill(f"[data-calc={card}] [data-k={k}]",v)
def outs(pg,card): return pg.locator(f"[data-calc={card}] .out").inner_text()
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(viewport={"width":1280,"height":900},service_workers="block").new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true;try{localStorage.setItem('ss2_auth',JSON.stringify({access_token:'a.b.c',refresh_token:'r',expires_at:4102444800,email:'t@x.com'}))}catch(e){}")
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.route("**/news-textile.json*",lambda r:r.fulfill(status=200,content_type="application/json",body=json.dumps(NEWS)))
    pg.goto("http://localhost:8774/?view=home");pg.wait_for_timeout(1000)
    ok("steel is the default sector",pg.locator(".nav[data-v=explorer]").is_visible() and not pg.locator(".nav[data-v=tx-calc]").is_visible())
    pg.select_option("#sector","tx");pg.wait_for_timeout(500)
    ok("textile home shown",pg.locator("#v-tx-home.on").count()==1 and "Türkiye textile" in pg.locator("#txHome").inner_text())
    ok("steel nav hidden, textile nav shown",not pg.locator(".nav[data-v=explorer]").is_visible() and pg.locator(".nav[data-v=tx-calc]").is_visible())
    ok("home shows textile headlines",pg.locator("#txHome a[href^='https://www.fibre2fashion.com']").count()==1)
    pg.reload();pg.wait_for_timeout(900)
    ok("sector survives reload",pg.locator("#v-tx-home.on").count()==1 and pg.input_value("#sector")=="tx")
    # news
    pg.click(".nav[data-v=tx-news]");pg.wait_for_selector("#txnBody .txn",timeout=5000)
    ok("news lists 2 items",pg.locator("#txnBody .txn").count()==2)
    pg.click("#txnCat button[data-c=trade]");ok("news category filter",pg.locator("#txnBody .txn").count()==1)
    pg.fill("#txnQ","zzzz");ok("news search empty",pg.locator("#txnBody .txn").count()==0)
    # measures
    pg.click(".nav[data-v=tx-measures]");pg.wait_for_timeout(300)
    ok("4 measures with sources",pg.locator("#txMeas .txm").count()==4 and pg.locator("#txMeas .txm a[href^='https://']").count()>=5)
    ok("unverified notice shown","not verified" in pg.locator("#txMeas").inner_text())
    # calculators
    pg.click(".nav[data-v=tx-calc]");pg.wait_for_timeout(300)
    setv(pg,"yarn","v","20");ok("Ne 20 = 29.527 tex",pg.locator("[data-calc=yarn] .out").inner_text().replace("\n"," ").find("29.527")>=0)
    pg.select_option("[data-calc=yarn] [data-k=sys]","tex");setv(pg,"yarn","v","50");ok("tex 50 -> Nm 20",("Nm\n20" in outs(pg,"yarn")))
    setv(pg,"fabric","gsm","180");setv(pg,"fabric","w","150");ok("fabric 180 gsm x 150 cm = 0.27 kg/m","0.27" in outs(pg,"fabric") and "3.7" in outs(pg,"fabric"))
    for k,v in {"cif":"10000","cd":"10","acd":"5","ad":"20","vat":"20"}.items(): setv(pg,"landed",k,v)
    o=outs(pg,"landed");ok("landed cost total 16,200",("16,200" in o) and ("2,700" in o) and ("2,000" in o))
    for k,v in {"cons":"1.6","price":"100","waste":"5","mk":"25","qty":"100"}.items(): setv(pg,"cost",k,v)
    o=outs(pg,"cost");ok("unit cost 168 -> price 210, order 21,000","168" in o and "210" in o and "21,000" in o)
    # wall-e textile
    pg.click("#wFab");pg.wait_for_timeout(200)
    ok("textile greeting and chips",pg.locator(".wchip").count()==4 and "textile" in pg.locator("#wLog").inner_text().lower())
    r=ask(pg,"Which anti-dumping measures does Türkiye apply to yarn?");ok("measures answer cites records",("T1" in r) and ("resmi gazete" in r.lower() or "doğrulayın" in r))
    pg.click("#wNew");r=ask(pg,"Ne (İngiliz pamuk numarası) tex'e nasıl çevrilir?");ok("taught answer used",("590,54" in r))
    r=ask(pg,"Latest textile news");ok("news answer links",pg.locator("#wLog a[href^='https://www.fibre2fashion.com']").count()>=1)
    r=ask(pg,"pamuk hasadı ne zaman");ok("unknown textile question -> honest no answer + teach chip",any(k in r for k in ("sourced answer","kaynaklı","reliable","güvenilir","solid answer","net bir cevap","anlayamadım","quite get")) and pg.locator(".wchip >> nth=0").inner_text() in ("Teach Wall-E this","Bunu Wall-E'ye öğret"))
    ok("steel engine never called in textile mode",len(edge)==0)
    # reset
    n_before=pg.locator("#wLog .wm").count()
    pg.click("#wReset");ok("reset asks for confirmation",pg.locator("#wConf:visible").count()==1)
    pg.click("#wcNo");ok("cancel keeps chat",pg.locator("#wConf:visible").count()==0 and pg.locator("#wLog .wm").count()==n_before)
    pg.click("#wReset");pg.click("#wcYes");pg.wait_for_timeout(200)
    ok("reset clears chat",pg.locator("#wLog .wm").count()==1 and pg.evaluate("sessionStorage.getItem('ss2_wchat')===null||sessionStorage.getItem('ss2_wchat')==='[]'"))
    ok("reset restores starter chips",pg.locator(".wchip").count()==4)
    # back to steel
    pg.select_option("#sector","steel");pg.wait_for_timeout(400)
    ok("switch back to steel",pg.locator("#v-home.on").count()==1 and pg.locator(".nav[data-v=explorer]").is_visible() and not pg.locator(".nav[data-v=tx-calc]").is_visible())
    ok("no page errors",not errs)
    b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
print("ok",len(res)-len(bad),"bad",len(bad),errs)
