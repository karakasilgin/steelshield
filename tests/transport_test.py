import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8777"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[];edge=[]
def ok(n,c): res.append((n,bool(c)))
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
NEWS={"updated":"2026-12-22T10:00:00Z","items":[
 {"t":"CRRC loses Lisbon metro rolling stock work","u":"https://www.railwaygazette.com/a","s":"Railway Gazette","d":"2026-12-20T10:00:00Z","l":"en","f":"x","c":"rail|trade"},
 {"t":"IMO delays net-zero framework","u":"https://splash247.com/b","s":"Splash247","d":"2026-12-19T10:00:00Z","l":"en","f":"x","c":"maritime|rules"},
 {"t":"Airbus deliveries rise","u":"https://www.flightglobal.com/c","s":"FlightGlobal","d":"2026-12-18T10:00:00Z","l":"en","f":"x","c":"aviation|market"}]}
def route(rt):
    r=rt.request
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "/functions/v1/wall-e" in r.url: edge.append(1); return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"reply":"x","kind":"none"}))
    if r.method=="POST": return rt.fulfill(status=201,headers=H,body="")
    return rt.fulfill(status=200,content_type="application/json",headers=H,body="[]")
def ask(pg,t):
    pg.fill("#wIn",t);pg.keyboard.press("Enter");pg.wait_for_timeout(400);return pg.locator("#wLog .wm.a").last.inner_text()
def setv(pg,card,k,v): pg.fill(f"[data-calc={card}] [data-k={k}]",v)
def outs(pg,card): return pg.locator(f"[data-calc={card}] .out").inner_text().replace("\n"," ")
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(viewport={"width":1280,"height":900},service_workers="block").new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true")
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.route("**/news-transport.json*",lambda r:r.fulfill(status=200,content_type="application/json",body=json.dumps(NEWS)))
    pg.goto("http://localhost:8777/?view=home");pg.wait_for_timeout(900)
    ok("hub plus three sectors in selector",pg.locator("#sector option").count()==4)
    pg.select_option("#sector","tp");pg.wait_for_timeout(500)
    ok("transport home shown",pg.locator("#v-tp-home.on").count()==1 and "rail, maritime and aviation" in pg.locator("#tpHome").inner_text())
    ok("brand shows sector",pg.locator(".brand .t").inner_text()=="TradeShield · Transport" and "Transport" in pg.title())
    ok("only transport nav visible",pg.locator(".nav[data-v=tp-calc]").is_visible() and not pg.locator(".nav[data-v=explorer]").is_visible() and not pg.locator(".nav[data-v=tx-calc]").is_visible())
    ok("home headlines linked",pg.locator("#tpHome a[href^='https://splash247.com']").count()==1)
    pg.click(".brand");pg.wait_for_timeout(200);ok("brand click goes to sector home",pg.locator("#v-tp-home.on").count()==1)
    pg.reload();pg.wait_for_timeout(900);ok("sector survives reload",pg.locator("#v-tp-home.on").count()==1 and pg.input_value("#sector")=="tp")
    pg.click(".nav[data-v=tp-measures]");pg.wait_for_timeout(300)
    ok("10 records, each with a source link",pg.locator("#tpMeas .txm").count()==10 and pg.locator("#tpMeas .txm").evaluate_all("els=>els.every(e=>e.querySelector('a[href^=\"https://\"]'))"))
    ok("official/press badge shown","Official source read" in pg.locator("#tpMeas").inner_text() and "Press or secondary" in pg.locator("#tpMeas").inner_text())
    pg.click("#tpmMode button[data-c=rail]");ok("rail filter = 2",pg.locator("#tpMeas .txm").count()==2)
    pg.click("#tpmMode button[data-c=aviation]");ok("aviation filter = 2",pg.locator("#tpMeas .txm").count()==2)
    pg.click("#tpmMode button[data-c=maritime]");ok("maritime filter = 6",pg.locator("#tpMeas .txm").count()==6)
    pg.click(".nav[data-v=tp-news]");pg.wait_for_selector("#tpnBody .txn",timeout=5000)
    ok("news lists 3",pg.locator("#tpnBody .txn").count()==3)
    pg.click("#tpnCat button[data-c=rail]");ok("news mode filter",pg.locator("#tpnBody .txn").count()==1)
    pg.click(".nav[data-v=tp-calc]");pg.wait_for_timeout(300)
    for k,v in {"fuel":"500","eua":"80"}.items(): setv(pg,"ets",k,v)
    o=outs(pg,"ets");ok("ETS HFO 500 t: CO2 1,557, cost 124,560","1,557" in o and "124,560" in o)
    pg.select_option("[data-calc=ets] [data-k=phase]","70");ok("ETS 70% phase: 1,089.9 allowances","1,089.9" in outs(pg,"ets"))
    pg.select_option("[data-calc=ets] [data-k=scope]","50");ok("ETS 50% scope halves it","544.95" in outs(pg,"ets") or "545" in outs(pg,"ets"))
    for k,v in {"sd":"10","sc":"30","pd":"2","pc":"5","bp":"600","hire":"10000"}.items(): setv(pg,"voyage",k,v)
    o=outs(pg,"voyage");ok("voyage: 310 t, 186,000 fuel, 306,000 total, 25,500/day","310" in o and "186,000" in o and "306,000" in o and "25,500" in o)
    for k,v in {"ek":"20","km":"100","ep":"0.1","rg":"10","dl":"3","dp":"1"}.items(): setv(pg,"rail",k,v)
    o=outs(pg,"rail");ok("rail: 1,800 kWh, 180 elec, 300 diesel, -120",("1,800" in o) and ("180" in o) and ("300" in o) and ("-120" in o))
    for k,v in {"fb":"10","jp":"800","sp":"2000","saf":"10","sup":"1000"}.items(): setv(pg,"air",k,v)
    pg.select_option("[data-calc=air] [data-k=yr]","2030");o=outs(pg,"air");ok("air: cost 9,200, 6%, 60 t","9,200" in o and "6 %" in o and "60" in o)
    for k,v in {"cif":"10000","cd":"10","vat":"20"}.items(): setv(pg,"landed",k,v)
    ok("landed cost 13,200",("13,200" in outs(pg,"landed")))
    # wall-e
    pg.click("#wFab");pg.wait_for_timeout(200)
    ok("transport greeting + 4 chips",pg.locator(".wchip").count()==4 and "transport" in pg.locator("#wLog").inner_text().lower())
    r=ask(pg,"What is the status of the IMO Net-Zero Framework?");ok("IMO answer cites M4 + source","M4" in r and "MEPC" in r)
    r=ask(pg,"Which ships does the EU ETS cover?");ok("ETS answer cites M1",("M1" in r) and ("5,000" in r))
    r=ask(pg,"Are the US port fees on Chinese-linked ships in force now?");ok("301 answer says suspended",("M5" in r) and ("Suspended" in r))
    r=ask(pg,"Latest transport news");ok("news answer links",pg.locator("#wLog a[href^='https://splash247.com']").count()>=1)
    r=ask(pg,"how tall is everest");ok("unknown -> honest, teach chip",any(k in r for k in ("sourced answer","reliable","solid answer","quite get")) and pg.locator(".wchip >> nth=0").inner_text() in ("Teach Wall-E this","Bunu Wall-E'ye öğret"))
    ok("steel engine never called in transport mode",len(edge)==0)
    pg.select_option("#sector","tx");pg.wait_for_timeout(300);ok("switch to textile",pg.locator("#v-tx-home.on").count()==1 and not pg.locator(".nav[data-v=tp-calc]").is_visible())
    pg.select_option("#sector","steel");pg.wait_for_timeout(300);ok("switch to steel",pg.locator("#v-home.on").count()==1 and pg.locator(".nav[data-v=explorer]").is_visible())
    ok("steel home pill renamed","TradeShield · Iron & steel" in pg.locator("#home .pill").inner_text())
    ok("no page errors",not errs)
    b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
print("ok",len(res)-len(bad),"bad",len(bad),errs)
