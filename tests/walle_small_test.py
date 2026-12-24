import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8773"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[];edge=[]
def ok(n,c): res.append((n,bool(c)))
H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
def route(rt):
    r=rt.request
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "/functions/v1/wall-e" in r.url:
        edge.append(json.loads(r.post_data)["messages"][-1]["content"]); return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"reply":"engine answer","kind":"measures","suggestions":[]}))
    return rt.fulfill(status=200,content_type="application/json",headers=H,body="[]")
def ask(pg,t):
    pg.fill("#wIn",t);pg.keyboard.press("Enter");pg.wait_for_timeout(350)
    return pg.locator("#wLog .wm.a").last.inner_text()
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={"width":1280,"height":900});pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true;try{localStorage.setItem('ss2_lang','tr')}catch(e){}")
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.goto("http://localhost:8773/?view=home");pg.wait_for_timeout(1200);pg.select_option('#lang','tr');pg.wait_for_timeout(300);pg.click("#wFab")
    cases={"Merhaba":"Merhaba|Selam|Hey","Günaydın":"Günaydın","nasılsın?":"iyiyim|İyiyim|yolunda","İyiyim sen nasılsın":"Sevindim","teşekkürler":"Rica|Ne demek|Estağfurullah","görüşürüz":"Görüşürüz|Görüşmek|Hoşça","kimsin sen":"Wall-E","ne yapabilirsin":"(?i)önlem kayıtlarını","robot musun":"dil modeli de değilim","öğrenebiliyor musun":"öğret","şaka yap":"Espri|espri","tamam":"Tamam|Anlaşıldı|Başka","bravo":"Teşekkür|Sağ ol","yorgunum":"Geçmiş olsun|yorucu|uzun","hava nasıl":"göremiyorum","merhaba nasılsın":"Merhaba|Selam"}
    import re
    for q,pat in cases.items():
        r=ask(pg,q);ok(f"small talk: {q}",re.search(pat,r) is not None)
    r=ask(pg,"benim adım Ilgın");ok("remembers a name",re.search("Ilgın",r) is not None)
    r=ask(pg,"saat kaç");ok("tells the time from the device clock",re.search(r"\d\d:\d\d",r) is not None)
    ok("no small-talk message reached the engine",len(edge)==0)
    ok("follow-up chips offered after small talk",pg.locator(".wchip").count()==3)
    for q in ["Çelik fiyatları nasıl","merhaba çelik damping nedir","Türkiye HRC önlemleri","nasıl bir damping marjı uygulanır"]:
        ask(pg,q)
    ok("steel questions still go to the engine",len(edge)==4)
    b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
print("ok",len(res)-len(bad),"bad",len(bad),errs)
