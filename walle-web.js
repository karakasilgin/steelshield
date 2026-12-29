/* Wall-E live web lookup (walle-web.js). Keyless: asks Wikipedia (the visitor's language first, then English) for a short
   encyclopedic summary when TradeShield's own records cannot answer. Nothing but the question text is sent, directly from the
   browser to wikipedia.org. The reply shows a short extract with its source link and licence (CC BY-SA) and is always marked
   as general knowledge, not an official source. Never invents text: no match -> null.
   WW.lookup(question, { lang, fetch, timeout }) -> { title, extract, url, lang } | null
   WW.format(hit, tr) -> Markdown reply · WW.wanted(question) -> true when the text looks like a factual question */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WW = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const STOP = new Set(("nedir ne neden nasil nasıl kim kimdir nerede nerde ne zaman hangi kac kaç anlat acikla açıkla bilgi ver hakkinda hakkında lutfen lütfen bana bir mi mu mı mü ile icin için ve veya the a an is are was were what who when where why how does did do about tell me please explain define meaning of in on for to and or with any there").split(" "));
  const strip = (s) => String(s || "").replace(/İ/g, "i").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const toks = (s) => (strip(s).match(/[a-z0-9]+/g) || []).filter((t) => t.length > 2 && !STOP.has(t));
  const QRX = /(\?|\bnedir\b|\bne demek\b|\bkimdir\b|\bnasil\b|\bnasıl\b|\bneden\b|\bne zaman\b|\bnerede\b|\bhangi\b|\banlat\b|\ba[cç][iı]kla|\bwhat\b|\bwho\b|\bwhy\b|\bhow\b|\bwhen\b|\bwhere\b|\bdefine\b|\bexplain\b|\btell me\b|\bhistory\b|\btarih[cç]e)/i;
  const wanted = (q) => { const t = String(q || "").trim(); return t.length >= 6 && t.length <= 200 && toks(t).length >= 1 && QRX.test(t); };

  const cache = new Map();
  const HOSTS = { tr: "tr.wikipedia.org", en: "en.wikipedia.org", de: "de.wikipedia.org", fr: "fr.wikipedia.org", es: "es.wikipedia.org", ru: "ru.wikipedia.org", ar: "ar.wikipedia.org" };

  async function getJson(f, url, ms) {
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    const to = ac ? setTimeout(() => ac.abort(), ms) : null;
    try { const r = await f(url, ac ? { signal: ac.signal } : {}); if (!r || !r.ok) return null; return await r.json(); }
    catch (e) { return null; } finally { if (to) clearTimeout(to); }
  }

  const cut = (s, n) => {
    const t = String(s || "").replace(/\s+/g, " ").trim();
    if (t.length <= n) return t;
    const w = t.slice(0, n), i = Math.max(w.lastIndexOf(". "), w.lastIndexOf("! "), w.lastIndexOf("? "));
    return (i > 120 ? w.slice(0, i + 1) : w.slice(0, w.lastIndexOf(" ")).trimEnd() + "…");
  };

  async function inLang(q, lg, f, ms) {
    const host = HOSTS[lg]; if (!host) return null;
    const qt = toks(q); if (!qt.length) return null;
    const s = await getJson(f, `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(qt.join(" "))}&srlimit=3&srprop=snippet&format=json&origin=*`, ms);
    const rows = s && s.query && s.query.search; if (!rows || !rows.length) return null;
    for (const row of rows) {
      const tt = toks(row.title), hit = tt.filter((t) => qt.some((x) => x === t || (x.length > 4 && t.startsWith(x.slice(0, 5))))).length;
      if (!hit) continue; // the title must share a word with the question: keeps unrelated pages out
      const sm = await getJson(f, `https://${host}/api/rest_v1/page/summary/${encodeURIComponent(row.title.replace(/ /g, "_"))}`, ms);
      if (!sm || sm.type === "disambiguation" || !sm.extract || sm.extract.length < 60) continue;
      const url = sm.content_urls && sm.content_urls.desktop && sm.content_urls.desktop.page;
      if (!/^https:\/\/[a-z]{2,3}\.wikipedia\.org\//.test(url || "")) continue;
      return { title: String(sm.title || row.title).slice(0, 120), extract: cut(sm.extract, 520), url, lang: lg };
    }
    return null;
  }

  async function lookup(q, o = {}) {
    q = String(q || "").trim().slice(0, 200);
    const f = o.fetch || (typeof fetch === "function" ? fetch.bind(globalThis) : null); if (!f || !q) return null;
    const lg = HOSTS[o.lang] ? o.lang : "en", key = lg + "|" + strip(q);
    if (cache.has(key)) return cache.get(key);
    const ms = o.timeout || 6000;
    let hit = await inLang(q, lg, f, ms);
    if (!hit && lg !== "en") hit = await inLang(q, "en", f, ms);
    if (cache.size > 60) cache.clear();
    cache.set(key, hit);
    return hit;
  }

  function format(h, tr) {
    if (!h) return "";
    const lead = tr ? "Kayıtlarımda bu yok ama genel bilgi olarak şunu buldum (resmî kaynak değil):" : "My records don't cover this, but here is general knowledge (not an official source):";
    const src = tr ? "Kaynak" : "Source";
    const lic = tr ? "Metin Vikipedi'den alınmıştır (CC BY-SA); doğrulanmamıştır, önemli kararlar için resmî kaynağa bakın." : "Text from Wikipedia (CC BY-SA); unverified, check an official source for important decisions.";
    return `${lead}\n\n**${h.title}**\n${h.extract}\n\n${src}: [Wikipedia: ${h.title.replace(/[\[\]()]/g, " ")}](${h.url})\n\n_${lic}_`;
  }

  return { lookup, format, wanted, toks, _cut: cut };
});
