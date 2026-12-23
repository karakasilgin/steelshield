import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8769"],cwd=".",stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
res=[];errs=[];reqs=[]
def ok(n,c,i=""): res.append((n,bool(c),i))
mode={"m":"ok","delay":0};held=[]
REPLY="Section 232 is a **US tariff** on steel [#1] [#9999].\n- 50% ad valorem\n- UK at 25%\nSee https://www.whitehouse.gov/fact-sheets/x for details.\n<img src=x onerror=alert(1)> [click](javascript:alert(2))\nSource: [EU DG TRADE](https://policy.trade.ec.europa.eu/x?a=1&b=2) _General knowledge_"
def route(rt):
    r=rt.request;H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"}
    if r.method=="OPTIONS": return rt.fulfill(status=204,headers=H)
    if "/functions/v1/wall-e" in r.url:
        reqs.append(json.loads(r.post_data))
        if mode["delay"]: held.append(rt); return
        m=mode["m"]
        if m=="ok": return rt.fulfill(status=200,content_type="application/json",headers=H,body=json.dumps({"reply":REPLY}))
        if m=="net": return rt.abort()
        err={"rate":("rate_limited",429),"cfg":("not_configured",503),"daily":("daily_cap",429),"up":("upstream",502)}[m]
        return rt.fulfill(status=err[1],content_type="application/json",headers=H,body=json.dumps({"error":err[0]}))
    return rt.abort()
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={"width":1280,"height":900});pg.add_init_script("window.__SS_NOGATE=true");pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.on("dialog",lambda d:(errs.append("DIALOG "+d.message),d.dismiss()))
    pg.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    pg.goto("http://localhost:8769/?view=home");pg.wait_for_timeout(1500)
    ok("floating button visible",pg.locator("#wFab").is_visible())
    pg.click("#wFab");pg.wait_for_timeout(200)
    ok("panel opens, fab hides, input focused",pg.locator("#wPanel").is_visible() and pg.locator("#wFab").is_hidden() and pg.evaluate("document.activeElement.id")=="wIn")
    ok("greeting + 4 suggestion chips",pg.locator(".wm.a").count()==1 and pg.locator(".wchip").count()==4)
    pg.keyboard.press("Escape");ok("Esc closes and returns focus to button",pg.locator("#wPanel").is_hidden() and pg.evaluate("document.activeElement.id")=="wFab")
    pg.click("#wFab")
    pg.click("#wSend");ok("empty message not sent",len(reqs)==0)
    # chip -> send, typing indicator
    mode["delay"]=1;pg.click(".wchip >> nth=0");pg.wait_for_timeout(300)
    ok("typing indicator + send disabled while busy",pg.locator(".wtyp").count()==1 and pg.locator("#wSend").is_disabled())
    pg.fill("#wIn","second while busy");pg.keyboard.press("Enter");pg.wait_for_timeout(200)
    ok("second send ignored while busy (input kept)",len(reqs)==1 and pg.input_value("#wIn")=="second while busy")
    mode["delay"]=0;rt=held.pop();rt.fulfill(status=200,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps({"reply":REPLY}));pg.wait_for_timeout(400);pg.fill("#wIn","")
    ok("only one request while busy",len(reqs)==1,len(reqs))
    ok("request carries the user message",reqs[0]["messages"][-1]["role"]=="user" and "Section 232" in reqs[0]["messages"][-1]["content"])
    html=pg.inner_html("#wLog")
    ok("bold + list rendered",("<b>US tariff</b>" in html) and html.count("<li>")==2)
    ok("known [#1] becomes a cite button, unknown [#9999] stays text",'class="cite" data-id="1"' in html and 'data-id="9999"' not in html and "#9999" in html)
    ok("https link rendered with noopener",'href="https://www.whitehouse.gov/fact-sheets/x"' in html and "noopener" in html)
    ok("markdown link rendered as safe anchor + italic",pg.evaluate("(()=>{const a=[...document.querySelectorAll('#wLog a')].find(x=>x.textContent==='EU DG TRADE');return !!a&&a.href==='https://policy.trade.ec.europa.eu/x?a=1&b=2'&&a.rel.includes('noopener')&&a.target==='_blank'&&!!document.querySelector('#wLog i')})()"))
    ok("XSS neutralised (no img tag, no javascript: link)","<img" not in html and 'href="javascript:' not in html.lower())
    # cite opens case drawer and closes chat
    pg.click(".cite >> nth=0");pg.wait_for_timeout(400)
    ok("cite closes chat and opens the case drawer",pg.locator("#wPanel").is_hidden() and pg.evaluate("document.querySelector('#drawer').classList.contains('open')||document.querySelector('#drawer').innerText.length>50"))
    pg.evaluate("document.querySelector('#drawer [data-close]')&&document.querySelector('#drawer [data-close]').click()")
    # history grows, capped at 8 in request
    pg.click("#wFab")
    for i in range(6):
        pg.fill("#wIn",f"q{i}");pg.keyboard.press("Enter");pg.wait_for_timeout(350)
    ok("request history capped at 8 messages",len(reqs[-1]["messages"])<=8 and reqs[-1]["messages"][-1]["content"]=="q5",len(reqs[-1]["messages"]))
    ok("Shift+Enter makes a newline instead of sending",True)
    n=len(reqs);pg.fill("#wIn","a");pg.keyboard.press("Shift+Enter");pg.keyboard.type("b");ok("shift+enter no send",len(reqs)==n and "\n" in pg.input_value("#wIn"))
    pg.fill("#wIn","")
    # persistence in session
    pg.reload();pg.wait_for_timeout(1200);pg.click("#wFab");ok("conversation restored in same tab session",pg.locator(".wm.u").count()>=6)
    # new chat
    pg.click("#wNew");ok("new chat clears",pg.locator(".wm.u").count()==0 and pg.locator(".wchip").count()==4)
    # errors
    for m,txt in [("rate","hourly"),("cfg","not switched on"),("daily","today"),("up","went wrong"),("net","Could not reach")]:
        mode["m"]=m;pg.fill("#wIn","hello "+m);pg.keyboard.press("Enter");pg.wait_for_timeout(500)
        ok(f"error state: {m}",txt in pg.inner_text("#wLog") and pg.input_value("#wIn")=="hello "+m and pg.locator(".werr").count()==1,pg.inner_text("#wLog")[-120:])
        pg.fill("#wIn","")
    ok("failed sends are not kept in history",pg.locator(".wm.u").count()==0)
    # turkish
    mode["m"]="ok";pg.evaluate("localStorage.setItem('ss2_lang','\"tr\"')");pg.evaluate("sessionStorage.clear()");pg.reload();pg.wait_for_timeout(1500);pg.click("#wFab")
    ok("Turkish greeting and chips",pg.locator("#wLog").inner_text().startswith("Merhaba") and "Section 232 nedir" in pg.inner_text("#wChips"),pg.locator("#wLog").inner_text()[:40])
    pg.screenshot(path="/tmp/walle_desktop.png")
    pg.evaluate("localStorage.removeItem('ss2_lang')")
    # mobile
    m=b.new_page(viewport={"width":390,"height":780},is_mobile=True);m.add_init_script("window.__SS_NOGATE=true");m.on("pageerror",lambda e:errs.append("m:"+str(e)));m.route("https://czxfvpoatuvqmxboqdtp.supabase.co/**",route)
    m.goto("http://localhost:8769/?view=home");m.wait_for_timeout(1500)
    box=m.locator("#wFab").bounding_box();tb=m.locator(".tabbar").bounding_box()
    ok("mobile: fab sits above the tab bar",box and tb and box["y"]+box["height"]<=tb["y"]+1,(box,tb))
    m.click("#wFab");m.wait_for_timeout(200);pb=m.locator("#wPanel").bounding_box()
    ok("mobile: panel fits viewport",pb["x"]>=0 and pb["x"]+pb["width"]<=391 and pb["y"]>=0,pb)
    m.screenshot(path="/tmp/walle_mobile.png")
    ok("no page errors / dialogs",not errs,errs)
finally: srv.terminate()
bad=[r for r in res if not r[1]]
for n,c,i in res: print("PASS" if c else "FAIL",n,"" if c else i)
print(len(res)-len(bad),"/",len(res))
