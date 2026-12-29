/* TradeShield FX: every page gets its own living header scene, plus scroll reveals, count-up numbers,
   a cursor spotlight and a scroll-progress line. Pure 2D canvas, no libraries. Off for automated browsers
   (unless window.__SS_3D) and calm (static) with prefers-reduced-motion. */
(function(){
"use strict";
const AUTO=!!navigator.webdriver&&!window.__SS_3D;
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const ACC={steel:[59,111,212],tx:[234,110,44],tp:[20,170,205]};
const secOf=()=>document.body.classList.contains("sec-tx")?"tx":document.body.classList.contains("sec-tp")?"tp":"steel";
const rgba=(c,a)=>"rgba("+c[0]+","+c[1]+","+c[2]+","+a+")";
const rnd=(a,b)=>a+Math.random()*(b-a);
let landDots=null,landTried=false;
function loadLand(){if(landTried)return;landTried=true;fetch("scripts/3d/globe-land.json").then(r=>r.json()).then(j=>{landDots=j}).catch(()=>{})}

/* ---------------- motifs: each returns {draw(ctx,w,h,t,m,acc)} ---------------- */
const M={};
M.net=()=>{let N=null;const init=(w,h)=>{N=[];const n=Math.round(Math.min(70,w*h/3600));for(let i=0;i<n;i++)N.push({x:rnd(0,w),y:rnd(0,h),vx:rnd(-.18,.18),vy:rnd(-.14,.14),r:rnd(1.4,3.2),k:Math.random()<.12})};
 return{draw(c,w,h,t,m,a){if(!N)init(w,h);const D=Math.min(170,w/4.5);
  for(const p of N){p.x+=p.vx;p.y+=p.vy;if(p.x<-10)p.x=w+10;if(p.x>w+10)p.x=-10;if(p.y<-10)p.y=h+10;if(p.y>h+10)p.y=-10;
   if(m.in){const dx=m.x-p.x,dy=m.y-p.y,d=Math.hypot(dx,dy);if(d<140&&d>1){p.x+=dx/d*.35;p.y+=dy/d*.35}}}
  for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const A=N[i],B=N[j],d=Math.hypot(A.x-B.x,A.y-B.y);if(d<D){c.strokeStyle=rgba(a,.5*(1-d/D));c.lineWidth=1;c.beginPath();c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.stroke();
    if((i+j)%7===0){const q=(t*.5+i*.13)%1;c.fillStyle="rgba(255,255,255,.8)";c.beginPath();c.arc(A.x+(B.x-A.x)*q,A.y+(B.y-A.y)*q,1.4,0,6.3);c.fill()}}}
  for(const p of N){c.fillStyle=p.k?"rgba(255,190,90,.95)":"rgba(255,255,255,.92)";c.beginPath();c.arc(p.x,p.y,p.k?p.r+1.2:p.r,0,6.3);c.fill();if(p.k){c.strokeStyle="rgba(255,190,90,"+(.35*(1-(t*.7+p.x*.01)%1))+")";c.beginPath();c.arc(p.x,p.y,5+((t*.7+p.x*.01)%1)*16,0,6.3);c.stroke()}}}}};
M.flow=()=>{let R=null;const init=(w,h)=>{R=[];const rows=Math.max(3,Math.floor(h/22));for(let i=0;i<rows;i++){const row={y:12+i*(h-24)/Math.max(1,rows-1),sp:rnd(.3,.9)*(i%2?-1:1),it:[]};let x=rnd(-100,0);while(x<w+300){const L=rnd(40,150);row.it.push({x,L,hot:Math.random()<.14});x+=L+rnd(14,40)}R.push(row)}};
 return{draw(c,w,h,t,m,a){if(!R)init(w,h);for(const row of R){for(const it of row.it){it.x+=row.sp;if(row.sp>0&&it.x>w+40)it.x=-it.L-40;if(row.sp<0&&it.x<-it.L-40)it.x=w+40;
  const fade=Math.min(1,Math.min(it.x+it.L,w-it.x)/160);if(fade<=0)continue;c.fillStyle=it.hot?"rgba(255,190,90,"+(.8*fade)+")":"rgba(255,255,255,"+(.2*fade)+")";c.beginPath();c.roundRect(it.x,row.y-3,it.L,6,3);c.fill();
  c.fillStyle=rgba(a,.9*fade);c.beginPath();c.arc(it.x-8,row.y,2.4,0,6.3);c.fill()}}}}};
M.radar=()=>{let B=[];return{draw(c,w,h,t,m,a){const R=Math.min(h*.8,w*.3),cx=w*.78,cy=h*.5,ang=(t*1.1)%6.2832;
  c.strokeStyle="rgba(255,255,255,.14)";c.lineWidth=1;for(let i=1;i<=4;i++){c.beginPath();c.arc(cx,cy,R*i/4,0,6.3);c.stroke()}
  c.beginPath();c.moveTo(cx-R,cy);c.lineTo(cx+R,cy);c.moveTo(cx,cy-R);c.lineTo(cx,cy+R);c.stroke();
  for(let k=0;k<46;k++){const aa=ang-k*.028;c.strokeStyle=rgba(a,.55*(1-k/46));c.lineWidth=2;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(aa)*R,cy+Math.sin(aa)*R);c.stroke()}
  if(Math.random()<.04&&B.length<12){const r=rnd(.25,.95)*R,aa=ang+rnd(-.1,.1);B.push({x:cx+Math.cos(aa)*r,y:cy+Math.sin(aa)*r,l:1})}
  for(const b of B){b.l-=.006;c.fillStyle="rgba(255,190,90,"+Math.max(0,b.l)+")";c.beginPath();c.arc(b.x,b.y,3+(1-b.l)*7,0,6.3);c.fill();c.strokeStyle="rgba(255,190,90,"+Math.max(0,b.l*.5)+")";c.beginPath();c.arc(b.x,b.y,6+(1-b.l)*18,0,6.3);c.stroke()}
  B=B.filter(b=>b.l>0)}}};
M.orbit=()=>({draw(c,w,h,t,m,a){const R=Math.min(h*.9,w*.3),cx=w*.8,cy=h*.52,d=new Date(),sec=d.getSeconds()+d.getMilliseconds()/1000,min=d.getMinutes()+sec/60,hr=(d.getHours()%12)+min/60;
  for(let i=0;i<60;i++){const q=i/60*6.2832-1.5708,L=i%5?.05:.1;c.strokeStyle=i%5?"rgba(255,255,255,.22)":"rgba(255,255,255,.6)";c.lineWidth=i%5?1:2;c.beginPath();c.moveTo(cx+Math.cos(q)*R*(1-L),cy+Math.sin(q)*R*(1-L));c.lineTo(cx+Math.cos(q)*R,cy+Math.sin(q)*R);c.stroke()}
  const hand=(v,len,wd,col)=>{const q=v*6.2832-1.5708;c.strokeStyle=col;c.lineWidth=wd;c.lineCap="round";c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(q)*R*len,cy+Math.sin(q)*R*len);c.stroke()};
  hand(hr/12,.5,4,"rgba(255,255,255,.9)");hand(min/60,.75,3,"rgba(255,255,255,.75)");hand(sec/60,.88,1.6,"rgba(255,190,90,.95)");
  for(let k=0;k<3;k++){const r=R*(1.12+k*.14),q=t*(.35-k*.08)+k*2.1;c.strokeStyle="rgba(255,255,255,.1)";c.beginPath();c.arc(cx,cy,r,0,6.3);c.stroke();c.fillStyle=k?rgba(a,.95):"rgba(255,190,90,.95)";c.beginPath();c.arc(cx+Math.cos(q)*r,cy+Math.sin(q)*r,4.5-k,0,6.3);c.fill()}
  c.fillStyle="#fff";c.beginPath();c.arc(cx,cy,4,0,6.3);c.fill()}});
M.bars=()=>({draw(c,w,h,t,m,a){const n=Math.max(10,Math.round(w/34)),bw=w/n;let py=0;c.beginPath();
  for(let i=0;i<n;i++){const ph=t*.9-i*.35,v=.35+.3*Math.sin(ph)+.25*Math.sin(ph*.43+i),H=Math.max(.08,v)*h*.8,x=i*bw+4,y=h-H;
   const g=c.createLinearGradient(0,y,0,h);g.addColorStop(0,rgba(a,.75));g.addColorStop(1,rgba(a,.05));c.fillStyle=g;c.fillRect(x,y,bw-8,H);
   c.fillStyle="rgba(255,255,255,.85)";c.fillRect(x,y,bw-8,2);const ly=h*.62-(Math.sin(t*.7+i*.5)*.2+.04*i/n*10)*h*.5;if(i)c.lineTo(x+bw/2,ly);else c.moveTo(x+bw/2,ly)}
  c.strokeStyle="rgba(255,190,90,.95)";c.lineWidth=2.2;c.stroke()}});
M.cascade=()=>({draw(c,w,h,t,m,a){const rows=6,rh=Math.min(26,h/(rows+1)),x0=w*.5,tw=w*.46,cyc=(t*.35)%1.25;let cum=0;
  for(let i=0;i<rows;i++){const widths=[.34,.1,.16,.12,.08,.2][i],p=Math.max(0,Math.min(1,(cyc-i*.14)/.3)),y=h*.5-rows*rh/2+i*rh;
   c.fillStyle="rgba(255,255,255,.06)";c.fillRect(x0,y+2,tw,rh-6);
   const g=c.createLinearGradient(x0+cum*tw,0,x0+(cum+widths)*tw,0);g.addColorStop(0,i===rows-1?"rgba(255,190,90,.95)":rgba(a,.95));g.addColorStop(1,i===rows-1?"rgba(255,150,40,.85)":rgba(a,.55));
   c.fillStyle=g;c.beginPath();c.roundRect(x0+cum*tw,y+2,widths*tw*p,rh-6,4);c.fill();
   if(p>0){c.strokeStyle="rgba(255,255,255,.18)";c.setLineDash([3,4]);c.beginPath();c.moveTo(x0+(cum+widths*p)*tw,y+rh-4);c.lineTo(x0+(cum+widths*p)*tw,y+rh+2);c.stroke();c.setLineDash([])}cum+=widths*p>0?widths:0}
  c.fillStyle="rgba(255,255,255,.55)";c.fillRect(x0+cum*tw-1,h*.5-rows*rh/2,2,rows*rh)}});
M.wave=()=>({draw(c,w,h,t,m,a){for(let k=0;k<4;k++){c.beginPath();for(let x=0;x<=w;x+=6){const y=h*(.5+.07*k)+Math.sin(x*.012+t*(.6+k*.15)+k)*h*.12+Math.sin(x*.004-t*.4)*h*.1;x?c.lineTo(x,y):c.moveTo(x,y)}
  c.strokeStyle=k===3?"rgba(255,190,90,.8)":rgba(a,.35+k*.15);c.lineWidth=k===3?2:1.5;c.stroke()}}});
M.globe=()=>({draw(c,w,h,t,m,a){loadLand();const R=Math.min(h*1.0,w*.3),cx=w*.8,cy=h*.6,rot=t*.25+m.px*.4,tilt=.35,cs=Math.cos(tilt),sn=Math.sin(tilt);
  const P=(lat,lon)=>{const la=lat*.0174533,lo=lon*.0174533+rot,x=Math.cos(la)*Math.sin(lo),y0=Math.sin(la),z0=Math.cos(la)*Math.cos(lo);return[cx+x*R,cy-(y0*cs-z0*sn)*R,y0*sn+z0*cs]};
  c.strokeStyle=rgba(a,.35);c.lineWidth=1;c.beginPath();c.arc(cx,cy,R,0,6.3);c.stroke();
  const D=landDots;if(D){for(let i=0;i<D.length;i+=3){const p=P(D[i]/10,D[i+1]/10);if(p[2]<0)continue;const f=D[i+2];c.fillStyle=f===1?"rgba(255,190,90,.98)":f===2?"rgba(255,255,255,.8)":"rgba(255,255,255,"+(.16+.4*p[2])+")";const s=f===1?2:1.4;c.fillRect(p[0]-s/2,p[1]-s/2,s,s)}}
  else{for(let i=0;i<700;i++){const y=1-2*(i+.5)/700,la=Math.asin(y)*57.2958,lo=((i*137.508)%360)-180,p=P(la,lo);if(p[2]<0)continue;c.fillStyle="rgba(255,255,255,"+(.15+.4*p[2])+")";c.fillRect(p[0],p[1],1.4,1.4)}}
  const tr=P(39,35);[[50,8],[39,-98],[35,105],[22,78],[50,31]].forEach((d,i)=>{const b=P(d[0],d[1]);if(tr[2]<-.2&&b[2]<-.2)return;const q=(t*.35+i*.2)%1,mx=(tr[0]+b[0])/2,my=Math.min(tr[1],b[1])-R*.25,u=1-q;
   c.strokeStyle=rgba(a,.35);c.beginPath();c.moveTo(tr[0],tr[1]);c.quadraticCurveTo(mx,my,b[0],b[1]);c.stroke();c.fillStyle="rgba(255,255,255,.95)";c.beginPath();c.arc(u*u*tr[0]+2*u*q*mx+q*q*b[0],u*u*tr[1]+2*u*q*my+q*q*b[1],2.2,0,6.3);c.fill()});
  if(tr[2]>-.1){c.fillStyle="rgba(255,190,90,1)";c.beginPath();c.arc(tr[0],tr[1],3.4,0,6.3);c.fill();c.strokeStyle="rgba(255,190,90,"+(.7*(1-(t*.8)%1))+")";c.beginPath();c.arc(tr[0],tr[1],4+((t*.8)%1)*20,0,6.3);c.stroke()}}});

/* ---------------- page headers ---------------- */
const KIND={overview:"bars",explorer:"net",simulator:"cascade",alerts:"radar",pipeline:"net",news:"flow",calendar:"orbit",countries:"globe",reports:"bars",library:"flow",xp:"globe","tx-home":"wave","tx-news":"flow","tx-calc":"cascade","tx-measures":"net","tp-home":"wave","tp-news":"flow","tp-calc":"cascade","tp-measures":"net"};
const inst=new Map();let raf=0,mouse={x:0,y:0,px:0,in:false};
const vis=new WeakMap();
const io=new IntersectionObserver(es=>es.forEach(e=>vis.set(e.target,e.isIntersecting)),{threshold:0});
function size(o){const r=o.el.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);o.w=Math.max(1,r.width);o.h=Math.max(1,r.height);o.cv.width=Math.round(o.w*d);o.cv.height=Math.round(o.h*d);o.ctx.setTransform(d,0,0,d,0,0)}
function frame(o,t){const c=o.ctx;c.clearRect(0,0,o.w,o.h);const r=o.el.getBoundingClientRect();o.m.in=mouse.in&&mouse.y>=r.top&&mouse.y<=r.bottom;o.m.x=mouse.x-r.left;o.m.y=mouse.y-r.top;o.m.px=mouse.px;
  o.s.draw(c,o.w,o.h,t,o.m,ACC[o.sec])}
function loop(now){raf=0;const t=now/1000;let any=false;
  for(const [el,o] of inst){if(!el.isConnected){inst.delete(el);io.unobserve(el);continue}
   if(vis.get(el)===false||document.hidden)continue;any=true;if(o.sec!==secOf()){o.sec=secOf()}frame(o,t)}
  if(any||inst.size)raf=requestAnimationFrame(loop)}
function ensureLoop(){if(!raf&&!reduced())raf=requestAnimationFrame(loop)}
function mount(el,kind){let o=inst.get(el);if(o){o.sec=secOf();return}
  const cv=el.querySelector("canvas"),ctx=cv.getContext("2d");o={el,cv,ctx,s:(M[kind]||M.net)(),sec:secOf(),m:{x:0,y:0,px:0,in:false},w:1,h:1};inst.set(el,o);size(o);io.observe(el);
  new ResizeObserver(()=>{size(o);if(reduced())frame(o,3)}).observe(el);
  if(reduced()){frame(o,3);setTimeout(()=>frame(o,3),600)}else ensureLoop()}
addEventListener("pointermove",e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.px=(e.clientX/innerWidth-.5);mouse.in=true},{passive:true});
addEventListener("pointerleave",()=>{mouse.in=false});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)ensureLoop()});

const COPY={
 overview:["Overview","Genel bakış","Where the measures stand right now","Önlemlerin şu anki durumu"],
 explorer:["Measures explorer","Önlem tarayıcı","Filter every measure by country, product and type","Her önlemi ülke, ürün ve türe göre süzün"],
 simulator:["Cost simulator","Maliyet simülatörü","From FOB to landed cost, duty by duty","FOB'dan kapıdaki maliyete, vergi vergi"],
 alerts:["Alerts","Uyarılar","Rules that watch the sources for you","Kaynakları sizin yerinize izleyen kurallar"],
 pipeline:["Data pipeline","Veri hattı","Where every record comes from","Her kaydın nereden geldiği"],
 news:["News","Haberler","The trade-defense feed, newest first","Ticaret savunma akışı, en yeni üstte"],
 calendar:["Calendar","Takvim","Deadlines and hearings that matter","Önemli son tarihler ve duruşmalar"],
 countries:["Country profiles","Ülke profilleri","Who imposes, who is targeted","Kim uyguluyor, kim hedefte"],
 reports:["Reports","Raporlar","Weekly brief and trends","Haftalık özet ve eğilimler"],
 library:["Reports library","Rapor kütüphanesi","Official publications in one place","Resmî yayınlar tek yerde"],
 xp:["Türkiye exposure","Türkiye etkilenimi","What trade measures mean for Türkiye","Ticaret önlemlerinin Türkiye için anlamı"],
 "tx-home":["Textile","Tekstil","Türkiye textile and apparel trade at a glance","Türkiye tekstil ve hazır giyim ticareti bir bakışta"],
 "tx-news":["Textile news","Tekstil haberleri","Markets, measures and rules of origin","Pazarlar, önlemler ve menşe kuralları"],
 "tx-calc":["Textile calculator","Tekstil hesaplayıcı","Duty and landed cost for textile goods","Tekstil ürünleri için vergi ve maliyet"],
 "tx-measures":["Textile measures","Tekstil önlemleri","Duties, quotas and rules that touch textiles","Tekstili etkileyen vergi, kota ve kurallar"],
 "tp-home":["Transport","Ulaşım","Rail, maritime and aviation at a glance","Raylı sistemler, denizcilik ve havacılık bir bakışta"],
 "tp-news":["Transport news","Ulaşım haberleri","Rail, ports, shipping and airports","Raylı sistemler, limanlar, deniz ve havalimanları"],
 "tp-calc":["Transport calculator","Ulaşım hesaplayıcı","Freight, emissions and port cost","Navlun, emisyon ve liman maliyeti"],
 "tp-measures":["Transport measures","Ulaşım önlemleri","Regulation and levies that move freight","Yük taşımayı etkileyen düzenleme ve ücretler"]};
const SECN={steel:["Iron & steel","Demir çelik"],tx:["Textile","Tekstil"],tp:["Transport","Ulaşım"]};

function page(v){if(AUTO)return;if(page.v!==v){page.v=v;lastPage=performance.now()}const k=KIND[v];if(!k)return;const view=document.getElementById("v-"+v);if(!view)return;
  const L=typeof window.__fxLang==="function"?window.__fxLang():"en",cp=COPY[v];if(!cp)return;const tr=(en,t)=>L==="en"?en:L==="tr"?t:((window.__fxTr&&window.__fxTr(en))||en);
  let el=view.querySelector(":scope>.pgh");const sc=tr(SECN[secOf()][0],SECN[secOf()][1]);
  if(!el){el=document.createElement("div");el.className="pgh";el.innerHTML='<canvas aria-hidden="true"></canvas><div class="pt"><small></small><b></b><span></span></div>';view.insertAdjacentElement("afterbegin",el)}
  el.dataset.s=secOf();el.querySelector("small").textContent=sc;el.querySelector("b").textContent=tr(cp[0],cp[1]);el.querySelector("span").textContent=tr(cp[2],cp[3]);
  mount(el,k);document.dispatchEvent(new Event("fx:page"))}

/* ---------------- reveal / count-up / spotlight / progress ---------------- */
const REV=".view.on .card,.view.on .kpi,.view.on .ncard,.view.on .nlead,.view.on .hstats>*,.view.on .feat";
const rio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting||e.boundingClientRect.top<0){e.target.classList.add("in");rio.unobserve(e.target);cnt(e.target)}}),{rootMargin:"0px 0px -6% 0px",threshold:.05});
function rdy(e){setTimeout(()=>e.classList.add('rdy'),1100)}
function cnt(el){if(reduced())return;el.querySelectorAll(".v,.big,b").forEach(n=>{if(n.__c||n.children.length)return;const m=/^(\D*)(\d{1,3}(?:[.,]\d{3})+|\d+)(\D*)$/.exec(n.textContent.trim());if(!m)return;const sep=/[.,]/.exec(m[2]),raw=+m[2].replace(/[.,]/g,"");if(!raw||raw>1e9)return;n.__c=1;
  const t0=performance.now(),D=900;const fmt=v=>{let s=String(Math.round(v));if(sep)s=s.replace(/\B(?=(\d{3})+(?!\d))/g,sep[0]);return m[1]+s+m[3]};
  const st=()=>{const q=Math.min(1,(performance.now()-t0)/D),e=1-Math.pow(1-q,3);n.textContent=fmt(raw*e);if(q<1)requestAnimationFrame(st);else n.textContent=m[1]+m[2]+m[3]};st()})}
let scanT=0,lastPage=0;const pend=new Set();let sw=0;
function sweep(){sw=0;pend.forEach(e=>{if(!e.isConnected||e.classList.contains('in')){pend.delete(e);return}if(e.getBoundingClientRect().top<innerHeight*.94){e.classList.add('in');rdy(e);rio.unobserve(e);pend.delete(e);cnt(e)}})}
function scan(){scanT=0;if(AUTO)return;const els=document.querySelectorAll(REV);let n=0;els.forEach(e=>{if(e.__rv)return;e.__rv=1;if(reduced()){return}const r=e.getBoundingClientRect(),inView=r.top<innerHeight*.98&&r.bottom>0;if(inView&&performance.now()-lastPage>1600)return;e.classList.add("rv");e.style.setProperty("--d",Math.min(n++,8)*55+"ms");
  if(inView){requestAnimationFrame(()=>requestAnimationFrame(()=>{e.classList.add("in");rdy(e);cnt(e)}))}else{rio.observe(e);pend.add(e)}})}
function queueScan(){if(!scanT)scanT=setTimeout(scan,60)}
function progress(){const b=document.getElementById("fxp");if(!b)return;const h=document.documentElement,max=h.scrollHeight-innerHeight;b.style.transform="scaleX("+(max>0?Math.min(1,scrollY/max):0)+")"}


/* ---------------- magnetic buttons, cursor ring, 3D tilt, marquee skew ---------------- */
const TILT=".feats .card,.steps .card,.hstats .card,.kpis .card,.kpis .kpi,.ncard,.nlead,.hubc";
function extras(){if(!matchMedia("(pointer:fine)").matches)return;
  const ring=document.createElement("div");ring.id="fxc";document.body.appendChild(ring);let rx=-50,ry=-50,tx=-50,ty=-50,big=0,raf2=0;
  const mv=()=>{raf2=0;rx+=(tx-rx)*.22;ry+=(ty-ry)*.22;ring.style.transform="translate3d("+rx+"px,"+ry+"px,0) scale("+(big?1.9:1)+")";if(Math.abs(tx-rx)+Math.abs(ty-ry)>.4)raf2=requestAnimationFrame(mv)};
  let mag=null;
  document.addEventListener("pointermove",e=>{tx=e.clientX-9;ty=e.clientY-9;ring.classList.add("on");if(!raf2)raf2=requestAnimationFrame(mv);
    const t=e.target.closest&&e.target.closest("button,a,.btn,select,summary,.hubc,.kpi");big=t?1:0;ring.classList.toggle("h",!!t);
    if(reduced())return;
    const b=e.target.closest&&e.target.closest(".btn,.cta button,.p,.s");
    if(mag&&mag!==b){mag.style.transform="";mag=null}
    if(b&&!b.closest(".story.flat")){const r=b.getBoundingClientRect(),dx=(e.clientX-(r.left+r.width/2))/r.width,dy=(e.clientY-(r.top+r.height/2))/r.height;b.style.transform="translate("+(dx*10).toFixed(1)+"px,"+(dy*8).toFixed(1)+"px)";mag=b}
    const c=e.target.closest&&e.target.closest(TILT);
    if(tl&&tl!==c){tl.style.transform="";tl=null}
    if(c&&!c.classList.contains("rv")||c&&c.classList.contains("rdy")){const r=c.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;c.style.transform="perspective(900px) rotateX("+(-py*6).toFixed(2)+"deg) rotateY("+(px*7).toFixed(2)+"deg) translateZ(0)";tl=c}},{passive:true});
  let tl=null;
  document.addEventListener("pointerleave",()=>{ring.classList.remove("on")});
  document.addEventListener("pointerout",e=>{const c=e.target.closest&&e.target.closest(TILT);if(c&&!c.contains(e.relatedTarget)){c.style.transform=""}const b=e.target.closest&&e.target.closest(".btn,.cta button,.p,.s");if(b&&!b.contains(e.relatedTarget))b.style.transform=""});
  let ly=scrollY,sk=0;addEventListener("scroll",()=>{const v=scrollY-ly;ly=scrollY;sk=Math.max(-8,Math.min(8,v*.12));document.documentElement.style.setProperty("--sk",sk+"deg")},{passive:true});
  setInterval(()=>{const c=parseFloat(document.documentElement.style.getPropertyValue("--sk"))||0;if(Math.abs(c)>.05)document.documentElement.style.setProperty("--sk",c*.8+"deg")},60)}

function start(){if(AUTO)return;document.documentElement.classList.add("fx");
  const b=document.createElement("div");b.id="fxp";document.body.appendChild(b);addEventListener("scroll",()=>{progress();if(!sw&&pend.size)sw=requestAnimationFrame(sweep)},{passive:true});
  document.addEventListener("pointermove",e=>{if(reduced())return;const c=e.target.closest&&e.target.closest(".card");if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty("--mx",(e.clientX-r.left)+"px");c.style.setProperty("--my",(e.clientY-r.top)+"px")},{passive:true});
  new MutationObserver(queueScan).observe(document.querySelector("main")||document.body,{childList:true,subtree:true});queueScan();if(!reduced())extras();const on=document.querySelector('.view.on');if(on)page(on.id.slice(2))}
window.FX={page,scan:queueScan,on:!AUTO};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
