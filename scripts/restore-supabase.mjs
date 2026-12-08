// Kullanim: SUPABASE_SERVICE_KEY=... node scripts/restore-supabase.mjs backups/2026-12-08.json.gz
// Yedekteki satirlari birincil anahtara gore geri yazar (upsert). Tablolari silmez.
import fs from "node:fs"; import zlib from "node:zlib";
const URL_ = (process.env.SUPABASE_URL || "https://czxfvpoatuvqmxboqdtp.supabase.co").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY; const file = process.argv[2];
if (!KEY || !file) { console.error("SUPABASE_SERVICE_KEY ve yedek dosyasi gerekli"); process.exit(1); }
const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
const PK = { measures: "id", company_rates: "id", timeline: "id", wto_cases: "id", news: "url", meta: "key" };
for (const [t, rows] of Object.entries(data.tables)) {
  for (let i = 0; i < rows.length; i += 500) {
    const r = await fetch(`${URL_}/rest/v1/${t}?on_conflict=${PK[t]}`, { method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows.slice(i, i + 500)) });
    if (!r.ok) throw new Error(`${t} ${r.status} ${await r.text()}`);
  }
  console.log("geri yuklendi", t, rows.length);
}
