import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8768"],cwd="/home/claude/ss-repo",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
ok=bad=0
def chk(c,m):
    global ok,bad
    if c: ok+=1
    else: bad+=1;print("FAIL",m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={"width":1280,"height":900},accept_downloads=True);errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true")
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",lambda r:r.fulfill(status=200,content_type="application/json",body="[]"))
    pg.goto("http://localhost:8768/#overview");pg.wait_for_timeout(800)
    # calendar
    pg.click(".nav[data-v=calendar]");pg.wait_for_timeout(300)
    chk(pg.locator("#v-calendar.on").count()==1,"calendar visible")
    chk(pg.locator("#calBody .brow").count()>0,"upcoming rows")
    pg.click("#calWhen button[data-w=past]");pg.wait_for_timeout(200)
    chk(pg.locator("#calBody .brow").count()>0,"recent rows")
    pg.click("#calWhen button[data-w=all]");pg.wait_for_timeout(200)
    n_all=pg.locator("#calBody .brow").count();chk(n_all>20,"all rows %d"%n_all)
    pg.select_option("#calType","ANTI_DUMPING");pg.wait_for_timeout(200)
    chk(0<pg.locator("#calBody .brow").count()<=n_all,"type filter")
    pg.select_option("#calType","");pg.click("#calWhen button[data-w=up]")
    with pg.expect_download() as d: pg.click("#calIcs")
    path=d.value.path();txt=open(path,encoding="utf8").read()
    chk(txt.startswith("BEGIN:VCALENDAR") and "END:VCALENDAR" in txt and txt.count("BEGIN:VEVENT")==txt.count("END:VEVENT"),"ics valid")
    chk(txt.count("BEGIN:VEVENT")>0,"ics has events")
    pg.click("#calBody .brow");pg.wait_for_timeout(300)
    chk(pg.locator("#drawer.o").count()==1,"calendar row opens case drawer")
    pg.keyboard.press("Escape");pg.click("#scrim") if pg.locator("#scrim.o").count() else None
    # countries
    pg.click(".nav[data-v=countries]");pg.wait_for_timeout(300)
    chk(pg.locator("#v-countries.on").count()==1,"countries visible")
    chk(pg.locator("#cpSel option").count()>10,"country options")
    chk(pg.locator("#cpBody .kpis .card").count()==3,"3 kpi cards")
    pg.select_option("#cpSel","US");pg.wait_for_timeout(300)
    chk("United States" in pg.locator("#cpBody").inner_text() or pg.locator("#cpBody .card").count()>=4,"US profile")
    chk(pg.locator("#cpBody .brow").count()>0,"US rows")
    pg.select_option("#cpSel","EU");pg.wait_for_timeout(300);chk(pg.locator("#cpBody .brow").count()>0,"EU rows")
    # reports
    pg.click(".nav[data-v=reports]");pg.wait_for_timeout(600)
    chk(pg.locator("#v-reports.on").count()==1,"reports visible")
    chk(pg.locator("#repSel option").count()>=1,"brief options")
    chk("Weekly brief" in pg.locator("#repBrief").inner_text(),"brief rendered")
    chk(pg.locator("#repPub").inner_text().strip()!="","publications card")
    chk(pg.locator("#repLatest .brow").count()>0,"latest changes")
    chk(pg.locator("a[href='exports/tradeshield-weekly-brief.pdf']").count()==1,"pdf link")
    chk(pg.locator("#repBrief a[href^='http']").count()>0,"news links")
    chk(pg.locator("#repBrief a[href^='javascript']").count()==0,"no js links")
    # quick links from overview
    for v in ["calendar","countries","reports"]:
        pg.click(".nav[data-v=overview]");pg.click(f"#qlinks .qlink[data-v={v}]");pg.wait_for_timeout(250)
        chk(pg.locator(f"#v-{v}.on").count()==1,"qlink "+v)
    # country drawer -> profile
    pg.click(".nav[data-v=overview]");pg.wait_for_timeout(200)
    # mobile
    pg.set_viewport_size({"width":390,"height":800});pg.click(".tabbar [data-v=overview]") if pg.locator(".tabbar [data-v=overview]").count() else None
    pg.evaluate("go('calendar')");pg.wait_for_timeout(300)
    chk(pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+2"),"no horizontal overflow (calendar, mobile)")
    pg.evaluate("go('reports')");pg.wait_for_timeout(300)
    chk(pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+2"),"no horizontal overflow (reports, mobile)")
    pg.evaluate("go('countries')");pg.wait_for_timeout(300)
    chk(pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+2"),"no horizontal overflow (countries, mobile)")
    chk(not errs,"page errors: %s"%errs)
    b.close()
finally: srv.terminate()
print("OK",ok,"BAD",bad)
