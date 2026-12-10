import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8768"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
STUB="""
(()=>{window.__say=[];window.__ops=[];let cur=null;
 class U{constructor(t){this.text=t;this.lang='';this.rate=1;this.voice=null}}
 window.SpeechSynthesisUtterance=U;
 const fake={speaking:false,speak(u){window.__say.push({t:u.text,lang:u.lang,rate:u.rate,voice:u.voice&&u.voice.lang});cur=u;setTimeout(()=>{if(cur===u&&!window.__paused){cur=null;u.onend&&u.onend({})}},450)},
  cancel(){window.__ops.push('cancel');if(cur){const u=cur;cur=null;u.onerror&&u.onerror({error:'canceled'})}},
  pause(){window.__paused=true;window.__ops.push('pause')},resume(){window.__paused=false;window.__ops.push('resume')},
  getVoices(){return[{lang:'tr-TR',name:'Yelda'},{lang:'en-US',name:'Sam'}]},addEventListener(){}};
 Object.defineProperty(window,'speechSynthesis',{value:fake,configurable:true});})();
"""
res=[];errs=[]
def ok(n,c,i=""): res.append((n,bool(c),i))
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={"width":1280,"height":900});pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("window.__SS_NOGATE=true");pg.add_init_script(STUB)
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",lambda r:r.abort())
    pg.goto("http://localhost:8768/#news");pg.wait_for_timeout(2000)
    ok("toolbar visible",pg.locator("#nTts").is_visible() and "Listen" in pg.inner_text("#ttsPlay"))
    ok("speaker button on every card",pg.locator(".nspk").count()>=5)
    ok("speaker is not nested inside a link",pg.evaluate("[...document.querySelectorAll('.nspk')].every(b=>!b.closest('a'))"))
    # all list
    pg.click("#ttsPlay");pg.wait_for_timeout(400)
    say=pg.evaluate("window.__say")
    ok("reading started with source + headline",len(say)>=1 and ". " in say[0]["t"],say[:1])
    first=pg.evaluate("NEWS.items.filter(x=>true)[0].t") if False else None
    ok("language follows item (tr→tr-TR, en→en-US) and a voice is picked",all((s["lang"]=="tr-TR")==(s["voice"]=="tr-TR") and s["voice"] for s in say),say[:4])
    ok("Stop button shown while reading",pg.locator("#ttsStop").is_visible() and "Pause" in pg.inner_text("#ttsPlay"))
    ok("current card highlighted",pg.locator("a.speaking").count()==1)
    pg.wait_for_timeout(1500)
    ok("queue advances through several headlines",len(pg.evaluate("window.__say"))>=3)
    # pause / resume
    pg.click("#ttsPlay");ok("pause calls speechSynthesis.pause",pg.evaluate("window.__ops").count("pause")==1 and "Resume" in pg.inner_text("#ttsPlay"))
    pg.click("#ttsPlay");ok("resume calls speechSynthesis.resume",pg.evaluate("window.__ops").count("resume")==1)
    # stop
    pg.click("#ttsStop");n=len(pg.evaluate("window.__say"));pg.wait_for_timeout(500)
    ok("stop halts the queue",len(pg.evaluate("window.__say"))==n and pg.locator("a.speaking").count()==0 and pg.locator("#ttsStop").is_hidden())
    # per-card start
    pg.evaluate("window.__say.length=0")
    third=pg.locator(".nspk").nth(3);third.click();pg.wait_for_timeout(300)
    expect=pg.evaluate("(()=>{const a=document.querySelectorAll('#newsBody a.nlead,#newsBody a.ncard')[3];return a.querySelector('h3,h4').textContent})()")
    ok("per-card button starts from that headline",expect in pg.evaluate("window.__say")[0]["t"],(expect,pg.evaluate("window.__say")[:1]))
    ok("clicking speaker does not open the article",len(pg.context.pages)==1)
    # filter change stops
    pg.click("#nLang button[data-l=tr]");pg.wait_for_timeout(300)
    ok("changing filter stops reading",pg.locator("#ttsStop").is_hidden())
    # only TR items read when filtered
    pg.evaluate("window.__say.length=0");pg.click("#ttsPlay");pg.wait_for_timeout(600)
    ok("filtered list is respected (TR only)",all(s["lang"]=="tr-TR" for s in pg.evaluate("window.__say")) and len(pg.evaluate("window.__say"))>0)
    # leaving the view stops
    pg.evaluate("location.hash='#home'");pg.wait_for_timeout(300)
    ok("leaving news stops reading",pg.locator("#ttsStop").is_hidden() and pg.evaluate("window.__ops").count("cancel")>=1)
    # rate change applied
    pg.evaluate("location.hash='#news'");pg.wait_for_timeout(300);pg.select_option("#ttsRate","1.5");pg.evaluate("window.__say.length=0");pg.click(".nspk >> nth=0");pg.wait_for_timeout(300)
    ok("speed applied",pg.evaluate("window.__say")[0]["rate"]==1.5)
    pg.click("#ttsStop")
    pg.screenshot(path="/tmp/news_tts.png")
    ok("no page errors",not errs,errs)
    # unsupported browser: toolbar hidden, no errors
    pg2=b.new_page();pg2.add_init_script("window.__SS_NOGATE=true");e2=[];pg2.on("pageerror",lambda e:e2.append(str(e)));pg2.add_init_script("delete window.SpeechSynthesisUtterance;try{Object.defineProperty(window,'speechSynthesis',{value:undefined})}catch(e){}")
    pg2.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",lambda r:r.abort());pg2.goto("http://localhost:8768/#news");pg2.wait_for_timeout(1500)
    ok("unsupported browser: toolbar hidden, page works",pg2.locator("#nTts").is_hidden() and not e2 and pg2.locator("#newsBody a").count()>3,e2)
finally: srv.terminate()
bad=[r for r in res if not r[1]]
for n,c,i in res: print("PASS" if c else "FAIL",n,"" if c else i)
print(len(res)-len(bad),"/",len(res))
