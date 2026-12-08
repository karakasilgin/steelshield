// Herkese acik tablolarin gunluk yedegi -> backups/YYYY-MM-DD.json.gz (son 7 gun tutulur).
// Ozel tablolar (watches, notifications, prefs, candidates) BILEREK yedeklenmez: repo herkese aciktir.
import fs from "node:fs"; import zlib from "node:zlib";
const URL_ = (process.env.SUPABASE_URL || "https://czxfvpoatuvqmxboqdtp.supabase.co").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY;
if (!KEY) { console.log("SUPABASE_SERVICE_KEY yok, atlandi."); process.exit(0); }
const TABLES = ["measures", "company_rates", "timeline", "wto_cases", "news", "meta"];
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const out = { taken: new Date().toISOString(), tables: {} };
for (const t of TABLES) {
  const rows = [];
  for (let o = 0; ; o += 1000) {
    const r = await fetch(`${URL_}/rest/v1/${t}?select=*&limit=1000&offset=${o}&order=${t === "meta" ? "key" : t === "news" ? "url" : t === "measures" ? "id" : "id"}`, { headers: H });
    if (!r.ok) throw new Error(`${t} ${r.status} ${await r.text()}`);
    const a = await r.json(); rows.push(...a); if (a.length < 1000) break;
  }
  if (t === "measures" && rows.length < 10) throw new Error("measures bos geldi, yedek yazilmadi");
  out.tables[t] = rows; console.log(t, rows.length);
}
fs.mkdirSync("backups", { recursive: true });
const name = `backups/${new Date().toISOString().slice(0, 10)}.json.gz`;
fs.writeFileSync(name, zlib.gzipSync(JSON.stringify(out)));
const files = fs.readdirSync("backups").filter(f => /^\d{4}-\d{2}-\d{2}\.json\.gz$/.test(f)).sort();
for (const f of files.slice(0, Math.max(0, files.length - 7))) fs.unlinkSync(`backups/${f}`);
console.log("yazildi", name, fs.statSync(name).size, "bayt");
