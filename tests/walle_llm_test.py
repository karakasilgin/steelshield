import subprocess,time,json,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8781"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[];edge=[]
def ok(n,c): res.append((n,bool(c)))
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
STUB="""
let calls=0;
export async function hasModelInCache(){return false}
export async function CreateMLCEngine(id,o){
  window.__model=id;
  for(const p of [0.2,0.6,1]){o.initProgressCallback({progress:p,text:'load'});await new Promise(r=>setTimeout(r,40))}
  return {unload(){window.__unloaded=(window.__unloaded||0)+1},interruptGenerate(){},chat:{completions:{async create(req){
    window.__req=req;calls++;
    const last=req.messages[req.messages.length-1].content;
    const text=/777/.test(last)?'Kota 777.777 ton olarak görünüyor [#XS1].':/pizza/.test(last)?'Pizza harika bir fikir, afiyet olsun! Ben yiyemem ama sen keyfini çıkar.':'Bunu kayıtlarda bulamadım, kaynaklı bir cevabım yok.';
    return (async function*(){for(const w of text.split(' ')) yield {choices:[{delta:{content:w+' '}}]}})()
  }}}}
}
"""
def route(rt):
    r=rt.request
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "/functions/v1/wall-e" in r.url:
        m=json.loads(r.post_data)["messages"][-1]["content"];edge.append(m)
        return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"reply":"Kayıt bulunamadı.","kind":"none","suggestions":[]}))
    return rt.fulfill(status=200,content_type="application/json",headers=H,body="[]")
def ask(pg,t,w=900):
    pg.fill("#wIn",t);pg.keyboard.press("Enter");pg.wait_for_timeout(w)
    return pg.locator("#wLog .wm.a").last.inner_text()
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    # 1) no WebGPU: the card explains and the buttons are disabled
    c0=b.new_context(viewport={"width":1280,"height":900},service_workers="block");pg=c0.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true;try{localStorage.setItem('ss2_lang','tr')}catch(e){};Object.defineProperty(navigator,'gpu',{value:undefined,configurable:true})")
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.goto("http://localhost:8781/?view=home");pg.wait_for_timeout(1000);pg.select_option('#lang','tr');pg.click("#wFab");pg.click("#wLlm");pg.wait_for_timeout(200)
    ok("card opens",pg.locator("#wLlmCard:visible").count()==1)
    ok("no WebGPU: explained and buttons disabled","WebGPU" in pg.inner_text("#wlM") and pg.is_disabled("#wlFull") and pg.is_disabled("#wlLite"))
    c0.close()
    # 2) with WebGPU and a stub model
    c=b.new_context(viewport={"width":1280,"height":900},service_workers="block");pg=c.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true;try{localStorage.setItem('ss2_lang','tr')}catch(e){};Object.defineProperty(navigator,'gpu',{value:{},configurable:true})")
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.route("https://cdn.jsdelivr.net/**",lambda rt:rt.fulfill(status=200,content_type="application/javascript",headers=H,body=STUB))
    pg.goto("http://localhost:8781/?view=home");pg.wait_for_timeout(1000);pg.select_option('#lang','tr');pg.click("#wFab")
    r=ask(pg,"bugün canım pizza çekiyor",500)
    ok("before turning it on: honest fallback, no model",("güvenilir" in r or "net bir cevap" in r or "anlayamadım" in r) and "Gelişmiş mod" not in r)
    pg.click("#wLlm");pg.click("#wlLite");pg.wait_for_timeout(900)
    ok("lite model loaded",pg.evaluate("window.__model")=="Qwen2.5-0.5B-Instruct-q4f16_1-MLC" and pg.locator("#wlOff:visible").count()==1)
    ok("header button pressed",pg.get_attribute("#wLlm","aria-pressed")=="true")
    ok("preference saved",pg.evaluate("localStorage.getItem('ss2_llm')")=="lite")
    pg.click("#wlClose")
    r=ask(pg,"bugün canım pizza çekiyor",1200)
    ok("free chat answered by the local model with a label","afiyet" in r and "Gelişmiş mod" in r)
    sysmsg=pg.evaluate("window.__req.messages[0].content")
    ok("system prompt carries the grounding rules","RECORDS" in sysmsg and "never invent" in sysmsg)
    ok("small talk still handled by rules (no model call)",(ask(pg,"merhaba",400) and pg.evaluate("window.__req.messages[window.__req.messages.length-1].content")!="merhaba"))
    r=ask(pg,"Türkiye HRC kotası kaç ton",700)
    ok("record answers stay deterministic (no label)","Gelişmiş mod" not in r and "642,295" in r)
    n=len(edge);r=ask(pg,"çelik 777 kobalt kotası kaç",1400)
    ok("engine miss -> model answers",len(edge)==n+1 and "777.777" in r and "Gelişmiş mod" in r)
    ok("numbers not in records are flagged","Kayıtlarda bulunmayan sayılar" in r and "777.777" in r.split("Kayıtlarda bulunmayan sayılar")[1])
    pg.click("#wlOff") if pg.locator("#wlOff:visible").count() else (pg.click("#wLlm"),pg.click("#wlOff"))
    pg.wait_for_timeout(200)
    ok("turning off unloads and clears the preference",pg.evaluate("window.__unloaded")>=1 and pg.evaluate("localStorage.getItem('ss2_llm')") is None)
    c.close();b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
print("ok",len(res)-len(bad),"bad",len(bad),errs)
