// Collects publications of international bodies (OECD, IMF, WTO, World Bank, UNCTAD, IEA, IMO, ICAO, IATA, worldsteel, ILO, EU)
// into library.json. Stores only: title, link, body, date, kind, sector tags. No text of the publications.
// Sources: Google News RSS "site:" searches (headline + link) and the World Bank documents API. Every item must come from
// one of the bodies below; anything else is dropped. A feed that fails is skipped; if all fail the old file is kept.
import { readFile, writeFile } from "node:fs/promises";

export const BODIES = [
  { id: "OECD", re: /\boecd\b/i, site: "oecd.org" },
  { id: "IMF", re: /\bimf\b|international monetary fund/i, site: "imf.org" },
  { id: "WTO", re: /\bwto\b|world trade organi[sz]ation/i, site: "wto.org" },
  { id: "World Bank", re: /world bank/i, site: "worldbank.org" },
  { id: "UNCTAD", re: /unctad/i, site: "unctad.org" },
  { id: "IEA", re: /\biea\b|international energy agency/i, site: "iea.org" },
  { id: "IMO", re: /\bimo\b|international maritime organi[sz]ation/i, site: "imo.org" },
  { id: "ICAO", re: /\bicao\b|international civil aviation/i, site: "icao.int" },
  { id: "IATA", re: /\biata\b|international air transport/i, site: "iata.org" },
  { id: "worldsteel", re: /worldsteel|world steel association/i, site: "worldsteel.org" },
  { id: "ILO", re: /\bilo\b|international labour/i, site: "ilo.org" },
  { id: "European Commission", re: /european commission|eurostat/i, site: "ec.europa.eu" },
];
export const bodyOf = (s) => (BODIES.find((b) => b.re.test(String(s || ""))) || {}).id || "";

// a headline must look like a publication, not a press quote
export const KIND_RE = /\b(report|outlook|forecast|prospects|statistics|statistical|yearbook|review|survey|monitor|update|database|brief|analysis|study|paper|trends?|barometer|tracker|scoreboard|index)\b|rapor|bericht|raport/i;
export const SEC = {
  steel: /\b(steel|iron|metals?|aluminium|aluminum|cbam|carbon border|overcapacity|excess capacity)\b|çelik/i,
  tx: /\b(textiles?|apparel|garments?|clothing|cotton|fib(re|er)s?|fashion)\b|tekstil|hazır giyim/i,
  tp: /\b(shipping|maritime|ports?|vessels?|ships?|rail|railways?|aviation|air transport|aircraft|airlines?|freight|logistics|container|transport|saf|sustainable aviation)\b|ulaştırma|denizcilik/i,
};
export const TR_RE = /\b(t[üu]rkiye|turkey|turkish|türk\p{L}*)(?![\p{L}])/iu;
export const tags = (t) => Object.entries(SEC).filter(([, re]) => re.test(t)).map(([k]) => k);
export const kindOf = (t) => /outlook|forecast|prospects|projection/i.test(t) ? "outlook" : /statistic|yearbook|database|data\b|index/i.test(t) ? "stats" : /survey|country|article iv/i.test(t) ? "country" : "report";

const gn = (q) => `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:45d")}&hl=en-US&gl=US&ceid=US:en`;
const FEEDS = [];
for (const b of BODIES) {
  FEEDS.push({ id: b.id + " reports", url: gn(`site:${b.site} (report OR outlook OR forecast OR statistics OR survey)`), body: b.id });
}
FEEDS.push({ id: "Türkiye outlook", url: gn("(OECD OR IMF OR \"World Bank\" OR WTO) Türkiye economic outlook report"), body: "" });
FEEDS.push({ id: "Steel outlook", url: gn("(OECD OR worldsteel OR IMF) steel outlook report overcapacity"), body: "" });
FEEDS.push({ id: "Textile outlook", url: gn("(WTO OR ILO OR \"World Bank\" OR UNCTAD) textile apparel trade report"), body: "" });
FEEDS.push({ id: "Transport outlook", url: gn("(UNCTAD OR IMO OR IATA OR ICAO OR IEA) shipping aviation maritime outlook report"), body: "" });

// Google News lists old documents again whenever a publisher's site is re-indexed, so the feed date is a listing date.
// A title that names only years up to 2024 is an old document, not a new publication.
export const staleTitle = (t) => { const y = String(t).match(/\b(19|20)\d\d\b/g); if (!y) return false; const n = y.map(Number); return !n.some((v) => v >= 2025); };
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, "i")); return m ? m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim() : ""; };
export function parseRss(xml) {
  const out = [];
  for (const m of xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)) {
    const x = m[1]; let title = tag(x, "title"); const link = tag(x, "link"), src = tag(x, "source");
    if (src && title.endsWith(" - " + src)) title = title.slice(0, -(src.length + 3)).trim();
    const dt = new Date(tag(x, "pubDate"));
    if (!title || !/^https:\/\//.test(link) || isNaN(dt) || !src) continue;
    out.push({ t: title, u: link, s: src, d: dt.toISOString().slice(0, 10) });
  }
  return out;
}

async function worldBank() {
  const url = "https://search.worldbank.org/api/v3/wds?format=json&rows=40&os=0&srt=docdt&order=desc&qterm=" + encodeURIComponent("Turkiye OR steel OR textile OR shipping") + "&fl=display_title,docdt,url,docty";
  const r = await fetch(url, { headers: { "user-agent": "TradeShield library bot" }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const j = await r.json(), out = [];
  for (const d of Object.values(j.documents || {})) {
    if (!d || !d.display_title || !d.url || !/^https:\/\//.test(d.url)) continue;
    out.push({ t: String(d.display_title).trim(), u: d.url, s: "World Bank", d: String(d.docdt || "").slice(0, 10), direct: true });
  }
  return out;
}

const key = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "").slice(0, 70);
async function main() {
  let prev = { items: [] };
  try { prev = JSON.parse(await readFile("library.json", "utf8")); } catch {}
  const got = []; let ok = 0;
  for (const f of FEEDS) {
    try {
      const r = await fetch(f.url, { headers: { "user-agent": "Mozilla/5.0 (TradeShield library bot; +https://github.com/karakasilgin/steelshield)" }, signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const it = parseRss(await r.text()); got.push(...it); ok++; console.log(f.id, it.length);
    } catch (e) { console.log("FAIL", f.id, String(e)); }
  }
  try { const wb = await worldBank(); got.push(...wb); ok++; console.log("World Bank API", wb.length); } catch (e) { console.log("FAIL World Bank API", String(e)); }
  if (!ok) { console.log("all sources failed; keeping previous library.json"); return; }
  const cutoff = Date.now() - 400 * 864e5, now = Date.now() + 864e5, seen = new Set(), items = [], drop = { body: {}, kind: 0 };
  for (const it of [...got, ...(prev.items || [])].sort((a, b) => (b.d > a.d ? 1 : -1))) {
    const t = Date.parse(it.d); if (!(t >= cutoff && t <= now)) continue;
    if (staleTitle(it.t)) { drop.stale = (drop.stale || 0) + 1; continue; }
    const b = it.b || bodyOf(it.s); if (!b) { drop.body[it.s] = (drop.body[it.s] || 0) + 1; continue; }
    if (!it.k && !it.direct && !KIND_RE.test(it.t)) { drop.kind++; continue; }
    const k = key(it.t); if (seen.has(k)) continue; seen.add(k);
    const sec = it.sec || tags(it.t), tr = it.tr != null ? it.tr : TR_RE.test(it.t) ? 1 : 0;
    items.push({ t: it.t.slice(0, 220), u: it.u, b, d: it.d, k: it.k || kindOf(it.t), sec, tr });
  }
  console.log("dropped: other publishers (top)", JSON.stringify(Object.entries(drop.body).sort((a, c) => c[1] - a[1]).slice(0, 12)), "| not publication-like", drop.kind, "| old-year titles", drop.stale || 0);
  const out = { updated: new Date().toISOString(), sources: ok + "/" + (FEEDS.length + 1), items: items.slice(0, 400) };
  if (JSON.stringify(out.items) === JSON.stringify(prev.items || [])) { console.log("library.json no change"); return; }
  await writeFile("library.json", JSON.stringify(out) + "\n");
  console.log("wrote", out.items.length, "items to library.json");
}
if (import.meta.url === `file://${process.argv[1]}`) main();
