// Wall-E gunluk ogrenme: cevaplanamayan sorulari ve olumsuz oylari internetten (Vikipedi, anahtarsiz) arastirir.
// Bulunan kisa ozet, kaynak baglantisiyla "walle_taught" tablosuna status=pending, origin=web olarak yazilir.
// Adaylar sitede GORUNMEZ; yalnizca incelenip status=approved yapilinca Wall-E kullanir. Uydurma yok: sonuc bulunamazsa hicbir sey yazilmaz.
import fs from "node:fs";
import { createRequire } from "node:module";
const WW = createRequire(import.meta.url)("../walle-web.js");

const norm = (s) => String(s || "").replace(/İ/g, "i").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
export function uniqueQuestions(rows, max = 25) {
  const seen = new Set(), out = [];
  for (const r of rows) {
    const q = String(r.question || "").trim().slice(0, 200), k = norm(q) + "|" + (r.lang || "en");
    if (!q || seen.has(k) || !WW.wanted(q)) continue;
    seen.add(k); out.push({ question: q, lang: r.lang || "en" });
    if (out.length >= max) break;
  }
  return out;
}

export async function research(items, { lookup = WW.lookup, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), pause = 700 } = {}) {
  const found = [];
  for (const it of items) {
    const hit = await lookup(it.question, { lang: it.lang });
    if (hit && hit.extract && hit.url) found.push({ question: it.question, lang: it.lang, answer: hit.extract, source_url: hit.url, title: hit.title });
    await sleep(pause);
  }
  return found;
}

export function reviewMarkdown(rows) {
  if (!rows.length) return "";
  const esc = (s) => String(s).replace(/[<>]/g, " ").replace(/\n/g, " ");
  return `# Wall-E: öğrenme adayları (${rows.length})\n\nBu kayıtlar internetten (Vikipedi) otomatik toplandı ve **sitede görünmez**. Onaylananlar Wall-E tarafından "öğrenilmiş bilgi" olarak, kaynak bağlantısı ve uyarı notuyla gösterilir.\n\n` +
    rows.map((r) => `- **#${r.id}** (${r.lang}) ${esc(r.question)}\n  - ${esc(String(r.answer).slice(0, 240))}…\n  - ${r.source_url}`).join("\n") +
    `\n\nOnaylamak için: \`update walle_taught set status='approved', reviewed_at=now() where id in (…)\` veya Claude'a "adayları onayla" deyin.\n`;
}

async function main() {
  const URL_ = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!URL_ || !KEY) { console.log("SUPABASE_URL/SUPABASE_SERVICE_KEY yok; atlandi."); return; }
  const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
  const api = async (path, opt = {}) => { const r = await fetch(URL_ + "/rest/v1/" + path, { ...opt, headers: { ...H, ...(opt.headers || {}) } }); if (!r.ok && r.status !== 409) throw new Error(path.split("?")[0] + " " + r.status); return r.status === 204 || r.status === 409 ? null : r.json(); };
  const un = await api("walle_unanswered?select=id,question,lang,kind&researched_at=is.null&order=created_at.desc&limit=60");
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const fb = await api(`walle_feedback?select=question,lang&vote=eq.-1&created_at=gte.${week}&limit=40`).catch(() => []);
  const items = uniqueQuestions([...un, ...fb]);
  console.log(`unanswered ${un.length}, downvoted ${fb.length}, researchable ${items.length}`);
  const found = await research(items);
  let added = 0;
  for (const f of found) {
    const r = await fetch(URL_ + "/rest/v1/walle_taught", { method: "POST", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ question: f.question, answer: f.answer.slice(0, 900), source_url: f.source_url, lang: f.lang.slice(0, 5), status: "pending", origin: "web" }) });
    if (r.ok) added++; else if (r.status !== 409) console.log("insert", r.status);
  }
  if (un.length) await api(`walle_unanswered?id=in.(${un.map((x) => x.id).join(",")})`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ researched_at: new Date().toISOString() }) });
  console.log(`found ${found.length}, added ${added}`);
  const pend = await api("walle_taught?select=id,question,lang,answer,source_url&status=eq.pending&origin=eq.web&order=id");
  if (process.env.CANDIDATES_MD) fs.writeFileSync(process.env.CANDIDATES_MD, reviewMarkdown(pend));
}
if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) main().catch((e) => { console.error(String(e).slice(0, 200)); process.exit(1); });
