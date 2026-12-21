import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8767"],cwd="/home/claude/ss-repo",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
ok=bad=0
def chk(c,m):
    global ok,bad
    if c: ok+=1
    else: bad+=1;print("FAIL",m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={"width":1280,"height":900});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true")
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",lambda r:r.fulfill(status=200,content_type="application/json",body="[]"))
    pg.goto("http://localhost:8767/#overview");pg.wait_for_timeout(800)
    pg.click(".nav[data-v=overview]");pg.wait_for_timeout(400)
    chk(pg.locator("#v-overview.on").count()==1,"overview visible")
    chk(pg.locator("#qlinks .qlink").count()==6,"6 shortcuts")
    chk(pg.locator("#kpis .kpi").count()==4,"kpis")
    chk(pg.locator("#feed .fi").count()<=10,"feed<=10")
    chk(pg.locator("#moreOv").get_attribute("open") is None,"more closed")
    h_closed=pg.evaluate("document.querySelector('#v-overview').scrollHeight")
    pg.click("#moreOv summary");pg.wait_for_timeout(300)
    h_open=pg.evaluate("document.querySelector('#v-overview').scrollHeight")
    chk(h_open>h_closed+300,"expands %d -> %d"%(h_closed,h_open))
    chk(pg.locator("#wtoCard").inner_text().strip()!="","wto card rendered")
    pg.click("#moreOv summary")
    for v in ["explorer","simulator","alerts","news","pipeline"]:
        pg.click(".nav[data-v=overview]");pg.click(f"#qlinks .qlink[data-v={v}]");pg.wait_for_timeout(300)
        chk(pg.locator(f"#v-{v}.on").count()==1,"shortcut "+v)
    pg.click(".nav[data-v=overview]");pg.click("#qlinks .qlink[data-act=walle]");pg.wait_for_timeout(300)
    chk(pg.locator("#wPanel").is_visible(),"wall-e opens")
    pg.keyboard.press("Escape")
    pg.goto("http://localhost:8767/#explorer");pg.wait_for_timeout(500);pg.click(".nav[data-v=explorer]")
    chk(pg.locator("#pdfBtn").count()==1,"pdf btn")
    pg.emulate_media(media="print");chk(not pg.locator(".rail").is_visible() and pg.locator("#tbl").is_visible(),"print layout")
    chk(not errs,str(errs))
    b.close()
finally: srv.terminate()
print("ok",ok,"bad",bad)
