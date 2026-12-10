"""Run: python3 tests/site_test.py  (needs playwright). Serves the repo under /steelshield/ like GitHub Pages."""
import os,subprocess,sys,tempfile,time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tmp=tempfile.mkdtemp();os.symlink(ROOT,os.path.join(tmp,'steelshield'))
srv=subprocess.Popen([sys.executable,'-m','http.server','8765','-d',tmp],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
B='http://localhost:8765/steelshield/';res=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context();ctx.add_init_script("window.__SS_NOGATE=true");pg=ctx.new_page();reqs=[];errs=[]
    pg.on('request',lambda r:reqs.append(r.url));pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B);pg.wait_for_timeout(2500)
    ext=[u for u in reqs if not u.startswith('http://localhost:8765') and not u.startswith('data:') and not u.startswith('https://czxfvpoatuvqmxboqdtp.supabase.co/')]
    res+= [('no external requests',ext==[],ext),('no page errors',errs==[],errs),('home view',pg.locator('.view.on').count()>=1,''),('news nav',pg.locator('.nav[data-v=news]').count()==1,'')]
    res.append(('sw active',pg.evaluate("navigator.serviceWorker.ready.then(r=>!!r.active)"),''))
    for v in ['news','overview','explorer','simulator','alerts','pipeline','home']:
      pg.click(f'.nav[data-v={v}]');pg.wait_for_timeout(250);res.append(('view '+v,pg.locator(f'#v-{v}.on').count()==1,''))
    pg.reload();pg.wait_for_timeout(1500);ctx.set_offline(True);pg.reload();pg.wait_for_timeout(2500)
    res.append(('offline loads',pg.locator('.view.on').count()>=1,''));ctx.set_offline(False)
    pg.select_option('#lang','tr');pg.wait_for_timeout(600);pg.reload();pg.wait_for_timeout(1200)
    res.append(('lang persists',pg.eval_on_selector('#lang','e=>e.value')=='tr',''))
    for f in ['news.json','data.js','wto.js','i18n.js','manifest.webmanifest','legal.html','404.html','sitemap.xml','robots.txt','icons/icon-512.png','theme.css','fonts/manrope-latin.woff2','exports/steelshield-measures.xlsx','exports/steelshield-news.xlsx','vendor/xlsx.full.min.js']:
      r=pg.request.get(B+f);res.append((f,r.ok,r.status))
    l=ctx.new_page();l.goto(B+'legal.html#privacy');l.wait_for_timeout(600);res.append(('legal opens',l.locator('.lang.on').count()==1,''))
    b.close()
finally: srv.terminate()
bad=0
for n,ok,d in res:
  print('PASS' if ok else 'FAIL',n,'' if ok else d);bad+= 0 if ok else 1
sys.exit(bad)
