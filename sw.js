/* TradeShield service worker. Bump VERSION when shipping new app files. Data files are network-first so Sync now always sees fresh data. */
const VERSION = "v29";const SHELL="ss-shell-"+VERSION,DATA="ss-data";
const ASSETS=["./","index.html","legal.html","login.html","manifest.webmanifest","fonts/fonts.css","theme.css","fonts/manrope-latin.woff2","fonts/manrope-latin-ext.woff2","fonts/manrope-cyrillic.woff2","fonts/mono-latin.woff2","fonts/mono-cyrillic.woff2","vendor/xlsx.full.min.js","i18n.js","i18n-x.js","icons/favicon.svg","icons/icon-192.png","icons/icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("ss-shell-")&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const isData=u=>/\/(data\.js|wto\.js|news\.json|reports\.json|textile\.js|news-textile\.json|transport\.js|news-transport\.json|library\.json|exposure\.js|walle-[a-z-]+\.js|fx\.js|scene3d\.js|i18n(-x)?\.js)$/.test(u.pathname);
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(isData(u)){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(DATA).then(c=>c.put(u.origin+u.pathname,cp));return res}).catch(()=>caches.match(u.origin+u.pathname,{cacheName:DATA}).then(x=>x||Response.error())));return}
  if(r.mode==="navigate"){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(SHELL).then(c=>c.put(u.pathname.endsWith("/")?"./":u.pathname.split("/").pop(),cp));return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||caches.match("index.html"))));return}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(x=>x||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(SHELL).then(c=>c.put(r,cp))}return res})))});
