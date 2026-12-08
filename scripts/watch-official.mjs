// Resmi kaynaklari tarar; yeni karar/duyuru "aday" olarak Supabase candidates tablosuna (status=pending) yazilir.
// Adaylar herkese KAPALIDIR ve sitede GORUNMEZ; yalnizca onaylandiktan sonra data.js'e islenir.
import fs from "node:fs";

const STEEL = /\b(steel|iron|stainless|rebar|wire rod|tinplate|ferro-?alloys?|pipes? and tubes?|line pipe|oil country|tubular|hot-rolled|cold-rolled|corrosion-resistant|flat[- ]rolled|nails?|fasteners?)\b|çelik|demir|boru|paslanmaz/i;
const ACTION = /anti-?dumping|countervailing|safeguard|section 232|section 301|tariff[- ]rate quota|\btrq\b|quota|duty|duties|proclamation|trade remed|circumvention|sunset review|damping|telafi edici|korunma|kota|gümrük vergisi|ek mali yükümlülük/i;
export function relevance(text) {
  const t = String(text || "");
  const s = t.match(new RegExp(STEEL.source, "gi")) || [], a = t.match(new RegExp(ACTION.source, "gi")) || [];
  if (!s.length || !a.length) return null;
  return [...new Set([...s, ...a].map(x => x.toLowerCase()))].slice(0, 8);
}

export function parseFederalRegister(json) {
  const out = [];
  for (const r of json?.results || []) {
    const text = `${r.title || ""} ${r.abstract || ""}`;
    const kw = relevance(text);
    if (!kw || !r.document_number || !/^https:\/\/www\.federalregister\.gov\//.test(r.html_url || "")) continue;
    out.push({ source: "federal-register", ext_id: r.document_number, title: String(r.title).slice(0, 300), url: r.html_url,
      published: r.publication_date ? new Date(r.publication_date + "T00:00:00Z").toISOString() : null,
      summary: r.abstract ? String(r.abstract).slice(0, 600) : null, keywords: kw });
  }
  return out;
}

export const OFFICIAL_HOSTS = /(^|\.)(eur-lex\.europa\.eu|trade\.ec\.europa\.eu|taxation-customs\.ec\.europa\.eu|resmigazete\.gov\.tr|ticaret\.gov\.tr|wto\.org|trade\.gov|usitc\.gov|ustr\.gov|cbp\.gov|whitehouse\.gov|gov\.uk)$/i;
const tag = (x, n) => (x.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, "i")) || [, ""])[1].replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
// Google News RSS: yalnizca <source url="..."> alani resmi bir alan adiysa kabul edilir.
export function parseGnOfficial(xml, label) {
  const out = [];
  for (const m of xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)) {
    const x = m[1];
    const su = (x.match(/<source[^>]*url="([^"]+)"/i) || [, ""])[1];
    let host = ""; try { host = new URL(su).hostname; } catch {}
    if (!host || !OFFICIAL_HOSTS.test(host)) continue;
    let title = tag(x, "title"); const link = tag(x, "link"); const dt = new Date(tag(x, "pubDate"));
    const sn = tag(x, "source"); if (sn && title.endsWith(" - " + sn)) title = title.slice(0, -(sn.length + 3)).trim();
    const kw = relevance(title);
    if (!kw || !/^https:\/\//.test(link) || isNaN(dt)) continue;
    out.push({ source: label, ext_id: link.slice(-120), title: title.slice(0, 300), url: link, published: dt.toISOString(), summary: `Kaynak: ${host}`, keywords: kw });
  }
  return out;
}

const UA = { "user-agent": "Mozilla/5.0 (SteelShield watcher; +https://github.com/karakasilgin/steelshield)" };
const since = (d) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
function gn(q, tr) { return `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:14d")}&${tr ? "hl=tr&gl=TR&ceid=TR:tr" : "hl=en-US&gl=US&ceid=US:en"}`; }

export const SOURCES = [
  { id: "federal-register:ita", kind: "fr", url: `https://www.federalregister.gov/api/v1/documents.json?per_page=100&order=newest&conditions[term]=steel&conditions[agencies][]=international-trade-administration&conditions[publication_date][gte]=${since(14)}` },
  { id: "federal-register:itc", kind: "fr", url: `https://www.federalregister.gov/api/v1/documents.json?per_page=100&order=newest&conditions[term]=steel&conditions[agencies][]=international-trade-commission&conditions[publication_date][gte]=${since(14)}` },
  { id: "federal-register:presidential", kind: "fr", url: `https://www.federalregister.gov/api/v1/documents.json?per_page=50&order=newest&conditions[term]=steel&conditions[type][]=PRESDOCU&conditions[publication_date][gte]=${since(30)}` },
  { id: "eu-official", kind: "gn", label: "eu-official", url: gn('site:eur-lex.europa.eu steel (anti-dumping OR safeguard OR countervailing)', false) },
  { id: "eu-trade", kind: "gn", label: "eu-official", url: gn('site:trade.ec.europa.eu steel (anti-dumping OR safeguard OR quota)', false) },
  { id: "tr-resmigazete", kind: "gn", label: "tr-official", url: gn('site:resmigazete.gov.tr çelik (damping OR korunma OR "telafi edici")', true) },
  { id: "tr-ticaret", kind: "gn", label: "tr-official", url: gn('site:ticaret.gov.tr çelik (damping OR korunma OR "telafi edici")', true) },
  { id: "wto", kind: "gn", label: "wto", url: gn('site:wto.org steel (anti-dumping OR safeguard OR countervailing)', false) },
];

async function main() {
  const URL_ = (process.env.SUPABASE_URL || "https://czxfvpoatuvqmxboqdtp.supabase.co").replace(/\/$/, "");
  const KEY = process.env.SUPABASE_SERVICE_KEY;
  const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
  const found = new Map(); const report = [];
  for (const s of SOURCES) {
    try {
      const r = await fetch(s.url, { headers: UA, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const items = s.kind === "fr" ? parseFederalRegister(await r.json()) : parseGnOfficial(await r.text(), s.label);
      for (const c of items) found.set(c.source + "|" + c.ext_id, c);
      report.push(`${s.id}: ${items.length}`);
    } catch (e) { report.push(`${s.id}: HATA ${String(e).slice(0, 80)}`); }
  }
  console.log(report.join("\n"));
  const rows = [...found.values()];
  if (!KEY) { console.log("SUPABASE_SERVICE_KEY yok; yazilmadi. Bulunan:", rows.length); return; }
  let before = 0;
  { const r = await fetch(`${URL_}/rest/v1/candidates?select=id&status=eq.pending`, { headers: H }); before = r.ok ? (await r.json()).length : 0; }
  for (let i = 0; i < rows.length; i += 200) {
    const r = await fetch(`${URL_}/rest/v1/candidates?on_conflict=source,ext_id`, { method: "POST", headers: { ...H, Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows.slice(i, i + 200)) });
    if (!r.ok) throw new Error(`candidates ${r.status} ${await r.text()}`);
  }
  const pr = await fetch(`${URL_}/rest/v1/candidates?select=source,title,url,published,keywords&status=eq.pending&order=published.desc&limit=60`, { headers: H });
  const pend = pr.ok ? await pr.json() : [];
  console.log(`taranan aday: ${rows.length}, bekleyen onceki: ${before}, bekleyen simdi: ${pend.length}`);
  const md = pend.length ? `# Resmî kaynak adayları: inceleme bekliyor (${pend.length})\n\nBunlar **doğrulanmamış** adaylardır ve sitede görünmez. İnceledikten sonra Claude'dan kabul/ret işlemini isteyin.\n\n` +
    pend.map(p => `- **${(p.published || "").slice(0, 10)}** · \`${p.source}\` · [${p.title.replace(/[\[\]]/g, "")}](${p.url})`).join("\n") + "\n" : "";
  fs.writeFileSync(process.env.CANDIDATES_MD || "candidates.md", md);
  await fetch(`${URL_}/rest/v1/health?on_conflict=job`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify([{ job: "official", ok: true, finished_at: new Date().toISOString(), detail: { scanned: rows.length, pending: pend.length, sources: report } }]) });
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
