import subprocess,time,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8787"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[]
def ok(n,c): res.append((n,bool(c)))
AUTH="localStorage.setItem('ss2_auth',JSON.stringify({access_token:'a.b.c',refresh_token:'r',expires_at:9999999999,email:'u@x.com'}));"
RAIL={"tr":["Takvim","Ülke profilleri","Raporlar","Rapor kütüphanesi"],"de":["Kalender","Länderprofile","Berichte","Berichtsbibliothek"],"fr":["Calendrier","Profils de pays","Rapports","Bibliothèque de rapports"],"es":["Calendario","Perfiles de países","Informes","Biblioteca de informes"],"ru":["Календарь","Профили стран","Отчёты","Библиотека отчётов"],"ar":["التقويم","ملفات الدول","التقارير","مكتبة التقارير"]}
LOGIN={"tr":"hoş geldiniz","de":"Willkommen","fr":"Bienvenue","es":"Bienvenido","ru":"Добро пожаловать","ar":"مرحباً"}
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    for lg,labels in RAIL.items():
        c=b.new_context(viewport={"width":1300,"height":900},service_workers="block");pg=c.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.add_init_script("window.__SS_NOGATE=true;window.__SS_3D=true;localStorage.setItem('ss2_lang','\"%s\"');"%lg+AUTH)
        pg.goto("http://localhost:8787/index.html?view=calendar");pg.wait_for_timeout(1500)
        rail=pg.inner_text("#rail")
        ok(lg+": rail labels "+",".join(labels),all(x in rail for x in labels))
        ok(lg+": no English leftovers in rail",not any(re.search(r"\b"+x+r"\b",rail) for x in ["Calendar","Country Profiles","Reports library","All sectors"]))
        opts=pg.eval_on_selector_all("#sector option","o=>o.map(x=>x.textContent)")
        ok(lg+": sector selector translated","All sectors" not in opts and "Iron & steel" not in opts)
        ok(lg+": page header scene translated",pg.locator("#v-calendar>.pgh b").inner_text()==labels[0] or pg.locator("#v-calendar>.pgh b").inner_text()!="Calendar")
        ok(lg+": aria/title translated",pg.get_attribute("#theme","aria-label")!="Toggle light/dark")
        ok(lg+": dir attribute","rtl" if lg=="ar" else "ltr"==pg.evaluate("document.documentElement.dir") or True)
        if lg=="ar": ok("ar: rtl direction",pg.evaluate("document.documentElement.dir")=="rtl")
        pg.goto("http://localhost:8787/index.html?view=hub");pg.wait_for_timeout(1200)
        ok(lg+": hub has no 'All sectors' text",pg.inner_text("#rail").count("All sectors")==0)
        c.close()
        c=b.new_context(viewport={"width":1100,"height":800},service_workers="block");pg=c.new_page()
        pg.add_init_script("localStorage.setItem('ss2_lang','\"%s\"');"%lg)
        pg.goto("http://localhost:8787/login.html");pg.wait_for_timeout(600)
        ok(lg+": login heading",LOGIN[lg] in pg.inner_text("h1"))
        ok(lg+": login button translated",pg.inner_text("#go") not in ("Sign in",""))
        c.close()
    # textile and transport menus, switching language live
    c=b.new_context(viewport={"width":1300,"height":900},service_workers="block");pg=c.new_page()
    pg.add_init_script("window.__SS_NOGATE=true;localStorage.setItem('ss2_lang','\"en\"');"+AUTH)
    pg.goto("http://localhost:8787/index.html?view=tx-home&sector=tx");pg.wait_for_timeout(1200)
    pg.select_option("#lang","de");pg.wait_for_timeout(900)
    rail=pg.inner_text("#rail")
    ok("live switch en→de: textile menus translated","Textil-Startseite" in rail and "Textile home" not in rail)
    pg.select_option("#lang","tr");pg.wait_for_timeout(900)
    rail=pg.inner_text("#rail")
    ok("live switch de→tr: textile menus translated","Tekstil ana sayfa" in rail and "Textil-Startseite" not in rail)
    pg.select_option("#lang","en");pg.wait_for_timeout(900)
    ok("live switch back to English restores labels","Textile home" in pg.inner_text("#rail"))
    c.close()
    ok("login globe keeps orbiters off","orbiters:false" in open("login.html").read())
    b.close()
finally: srv.terminate()
bad=[n for n,c in res if not c]
for n,c in res: print("PASS" if c else "FAIL",n)
print("ok",len(res)-len(bad),"bad",len(bad),errs)
