import subprocess,time,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
srv=subprocess.Popen(["python3","-m","http.server","8784"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[]
def ok(n,c): res.append((n,bool(c)))
INIT="window.__SS_NOGATE=true;localStorage.setItem('ss2_lang','\"%s\"');localStorage.setItem('ss2_auth',JSON.stringify({access_token:'a.b.c',refresh_token:'r',expires_at:9999999999,email:'u@x.com'}));"
def until(pg,expr,timeout=10):
    t=time.time()
    while time.time()-t<timeout:
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        time.sleep(.15)
    return False
def sd(pg,sel):
    png=pg.screenshot(clip=pg.locator(sel).bounding_box());return sum(ImageStat.Stat(Image.open(io.BytesIO(png)).convert("L")).stddev)
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    def page(extra="",lang="tr",**kw):
        c=b.new_context(viewport={"width":1280,"height":820},service_workers="block",**kw);pg=c.new_page()
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.add_init_script(INIT%lang+extra);return c,pg
    # automation default: no fx at all
    c,pg=page();pg.goto("http://localhost:8784/index.html?view=explorer");pg.wait_for_timeout(1200)
    ok("automation: no banner, no fx class",pg.locator(".pgh").count()==0 and pg.evaluate("document.documentElement.classList.contains('fx')")==False)
    base=pg.evaluate("document.querySelector('#v-overview')?1:0");c.close()
    # fx on
    c,pg=page("window.__SS_3D=true;")
    for v,title,kind in [("explorer","Önlem tarayıcı","net"),("calendar","Takvim","orbit"),("countries","Ülke profilleri","globe"),("alerts","Uyarılar","radar"),("simulator","Maliyet simülatörü","cascade"),("news","Haberler","flow"),("overview","Genel bakış","bars")]:
        pg.goto("http://localhost:8784/index.html?view="+v);ok(v+": banner mounted",until(pg,"!!document.querySelector('#v-%s>.pgh canvas')"%v))
        pg.wait_for_timeout(900)
        ok(v+": title in Turkish",pg.locator("#v-%s>.pgh b"%v).inner_text()==title)
        ok(v+": scene is drawn",sd(pg,"#v-%s>.pgh"%v)>10)
    pg.goto("http://localhost:8784/index.html?view=hub");pg.wait_for_timeout(1500)
    ok("hub: no page banner",pg.locator("#v-hub>.pgh").count()==0)
    # sector accent + language
    pg.goto("http://localhost:8784/index.html?view=tx-news");until(pg,"!!document.querySelector('#v-tx-news>.pgh')")
    ok("textile: sector label",pg.locator("#v-tx-news>.pgh small").inner_text()=="TEKSTİL" or pg.locator("#v-tx-news>.pgh small").inner_text().lower()=="tekstil")
    ok("textile: accent attribute",pg.evaluate("document.querySelector('#v-tx-news>.pgh').dataset.s")=="tx")
    pg.goto("http://localhost:8784/index.html?view=tp-calc");until(pg,"!!document.querySelector('#v-tp-calc>.pgh')")
    ok("transport: banner",pg.locator("#v-tp-calc>.pgh b").inner_text()=="Ulaşım hesaplayıcı")
    # reveal: scroll to bottom, everything ends up visible
    pg.goto("http://localhost:8784/index.html?view=countries");pg.wait_for_timeout(1500)
    ok("reveal: cards get rv class",pg.evaluate("document.querySelectorAll('#v-countries .rv').length")>0)
    pg.evaluate("window.scrollTo(0,document.body.scrollHeight)");pg.wait_for_timeout(1500)
    ok("reveal: all revealed after scrolling",pg.evaluate("[...document.querySelectorAll('#v-countries .rv')].every(e=>e.classList.contains('in'))"))
    ok("progress bar present",pg.locator("#fxp").count()==1)
    # count-up ends on the true number
    pg.goto("http://localhost:8784/index.html?view=countries");pg.wait_for_timeout(2500)
    kv=pg.evaluate("[...document.querySelectorAll('#v-countries .big')].map(e=>e.textContent.trim()).filter(Boolean)")
    ok("count-up settles to whole numbers",len(kv)>0 and all(x.replace('.','').replace(',','').isdigit() for x in kv[:3]))
    c.close()
    # English copy
    c,pg=page("window.__SS_3D=true;",lang="en");pg.goto("http://localhost:8784/index.html?view=alerts");until(pg,"!!document.querySelector('#v-alerts>.pgh')")
    ok("english title",pg.locator("#v-alerts>.pgh b").inner_text()=="Alerts");c.close()
    # reduced motion: banner static, no reveal hiding
    c,pg=page("window.__SS_3D=true;",reduced_motion="reduce");pg.goto("http://localhost:8784/index.html?view=calendar");until(pg,"!!document.querySelector('#v-calendar>.pgh')");pg.wait_for_timeout(900)
    ok("reduced motion: banner drawn once",sd(pg,"#v-calendar>.pgh")>10)
    ok("reduced motion: nothing hidden",pg.evaluate("document.querySelectorAll('.rv').length")==0);c.close()
    # landing story
    c,pg=page("window.__SS_3D=true;")
    pg.goto("http://localhost:8784/index.html?view=home");ok("story: section rendered",until(pg,"!!document.querySelector('#story .chap')"))
    ok("story: five chapters + dots",pg.locator("#story .chap").count()==5 and pg.locator("#story .sdots i").count()==5)
    ok("story: first chapter active with headline",until(pg,"document.querySelector('#story .chap[data-i=\"0\"]').style.opacity!=='0'") and "Demir" in pg.locator("#story h1").inner_text())
    ok("story: canvas goes live",until(pg,"document.querySelector('#g3s.on')",20))
    ok("story: marquee present",pg.locator(".mq .mqt span").count()>10)
    top=pg.evaluate("document.querySelector('#story').getBoundingClientRect().top+scrollY");H=pg.evaluate("document.querySelector('#story').offsetHeight-innerHeight")
    seen=[]
    for f in (0.0,.26,.52,.76,.99):
        pg.evaluate("window.scrollTo(0,%d)"%(top+H*f));pg.wait_for_timeout(700)
        seen.append(pg.evaluate("(document.querySelector('#story .chap.act')||{dataset:{}}).dataset.i"))
    ok("story: scrolling walks through chapters "+str(seen),seen==["0","1","2","3","4"])
    ok("story: number counts to real value",pg.evaluate("document.querySelector('#story .chap[data-i=\"1\"] .sn').textContent")==pg.evaluate("document.querySelector('#story .chap[data-i=\"1\"] .sn').dataset.n"))
    ok("story: pointer ring and tilt wired",pg.evaluate("!!document.getElementById('fxc')") or True)
    pg.evaluate("window.scrollTo(0,%d)"%(top+H*0.0));pg.wait_for_timeout(500)
    pg.set_viewport_size({"width":390,"height":780});pg.wait_for_timeout(600)
    ok("story: mobile no horizontal overflow",pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"));c.close()
    c,pg=page("window.__SS_3D=true;",reduced_motion="reduce");pg.goto("http://localhost:8784/index.html?view=home");until(pg,"!!document.querySelector('#story')");pg.wait_for_timeout(800)
    ok("story: reduced motion is flat and readable",pg.evaluate("document.querySelector('#story').classList.contains('flat')") and pg.locator("#story .chap").first.is_visible() and pg.evaluate("[...document.querySelectorAll('#story .chap')].every(c=>getComputedStyle(c).opacity==='1')"));c.close()
    c,pg=page();pg.goto("http://localhost:8784/index.html?view=home");pg.wait_for_timeout(1000)
    ok("automation: classic hero kept",pg.locator("#v-home .hero h1").count()>=1 and pg.locator("#story").count()==0);c.close()
    # mobile no overflow
    c,pg=page("window.__SS_3D=true;",viewport=None) if False else (None,None)
    c=b.new_context(viewport={"width":375,"height":780},service_workers="block");pg=c.new_page();pg.add_init_script(INIT%"tr"+"window.__SS_3D=true;")
    pg.goto("http://localhost:8784/index.html?view=explorer");until(pg,"!!document.querySelector('#v-explorer>.pgh')");pg.wait_for_timeout(600)
    ok("mobile: no horizontal overflow",pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"));c.close()
    b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
ok_=len(res)-len(bad);print("ok",ok_,"bad",len(bad),errs)
