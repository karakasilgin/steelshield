// exports/csv/*.csv -> Supabase (REST). SUPABASE_SERVICE_KEY yoksa sessizce atlar.
import fs from "node:fs";
const URL_ = (process.env.SUPABASE_URL || "https://czxfvpoatuvqmxboqdtp.supabase.co").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY;
if (!KEY) { console.log("SUPABASE_SERVICE_KEY yok, atlandi."); process.exit(0); }

function parseCsv(txt) {
  const rows = []; let r = [], f = "", q = false;
  txt = txt.replace(/^﻿/, "");
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { r.push(f); f = ""; }
    else if (c === "\n") { r.push(f); rows.push(r); r = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  if (f !== "" || r.length) { r.push(f); rows.push(r); }
  return rows.filter(x => x.length > 1);
}
const read = n => parseCsv(fs.readFileSync(`exports/csv/${n}.csv`, "utf8")).slice(1);
const s = v => (v == null || v === "" || v === "—") ? null : v;
const d = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : null;
const n = v => (v !== "" && v != null && !isNaN(+v)) ? +v : null;
const ts = v => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(v || "") ? v.replace(" ", "T") + ":00Z" : null;

const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
async function call(path, opt) {
  const res = await fetch(`${URL_}/rest/v1/${path}`, { ...opt, headers: { ...H, ...(opt.headers || {}) } });
  if (!res.ok) throw new Error(`${path} ${res.status} ${await res.text()}`);
}
const del = t => call(`${t}?id=gt.0`, { method: "DELETE" });
async function insert(t, rows, upsertKey) {
  for (let i = 0; i < rows.length; i += 500) {
    const q = upsertKey ? `${t}?on_conflict=${upsertKey}` : t;
    await call(q, { method: "POST", body: JSON.stringify(rows.slice(i, i + 500)),
      headers: { Prefer: upsertKey ? "resolution=merge-duplicates,return=minimal" : "return=minimal" } });
  }
  console.log(t, rows.length);
}

const W = {}; new Function("window", fs.readFileSync("data.js", "utf8"))(W);
new Function("window", fs.readFileSync("wto.js", "utf8"))(W);
const full = new Map((W.SS_DATA || []).map(m => [String(m.id), m]));
const measures = read("measures").map(c => ({ id: c[0], notice: s(c[1]), importer: s(c[2]), importer_name: s(c[3]),
  targets: s(c[4]), category: s(c[5]), product: s(c[6]), hs: s(c[7]), type: s(c[8]), duty_min: n(c[9]), duty_max: n(c[10]),
  rate_text: s(c[11]), status: s(c[12]), effective: d(c[13]), expiry: d(c[14]), updated: d(c[15]), agency: s(c[16]),
  source_link: s(c[17]), summary: s(c[18]), payload: full.get(String(c[0])) || null }));
const ids = new Set(measures.map(m => m.id));
const crates = read("company-rates").filter(c => ids.has(c[0])).map(c => ({ measure_id: c[0], notice: s(c[1]), importer: s(c[2]),
  entity: s(c[3]), origin: s(c[4]), rate: s(c[5]), all_others: s(c[6]), other_fields: s(c[7]) }));
const tl = read("timeline").filter(c => ids.has(c[0])).map(c => ({ measure_id: c[0], notice: s(c[1]), event_date: d(c[2]), event: s(c[3]) }));
const wto = read("wto-cases").map(c => ({ type: s(c[0]), reporter: s(c[1]), exporter: s(c[2]), product_group: s(c[3]),
  in_force_from: d(c[4]), to_date: d(c[5]), init_year: n(c[6]) == null ? null : Math.trunc(n(c[6])), wto_ref: s(c[7]) }));
const seen = new Set();
const nj = JSON.parse(fs.readFileSync("exports/news-archive.json", "utf8"));
const news = nj.map(x => ({ published: x.d, category: x.c, lang: (x.l || "").toUpperCase(), headline: x.t, publisher: x.s,
  url: x.u, collected: x.a || null, payload: { t: x.t, u: x.u, s: x.s, d: x.d, l: x.l, f: x.f, c: x.c } })).filter(x => x.url && x.published && x.headline && !seen.has(x.url) && seen.add(x.url));

// Kucuk tablolar: tamamen yenile. Haberler: upsert (arsiv birikir).
await del("timeline"); await del("company_rates"); await del("wto_cases");
await insert("measures", measures, "id");
await insert("company_rates", crates);
await insert("timeline", tl);
await insert("wto_cases", wto);
// Remove rows from publishers that are not on the allow-list (older runs collected them).
{ const { TRUSTED_GROUPS } = await import("./lib/sources.mjs");
  const names = [...new Set(Object.values(TRUSTED_GROUPS).flat())].map(n => '"' + n.replace(/"/g, "") + '"').join(",");
  await call(`news?publisher=not.in.(${encodeURIComponent(names)})`, { method: "DELETE" }); }
await insert("news", news, "url");

const metaRows = [["countries", W.SS_COUNTRIES || {}], ["eu_members", W.SS_EU || []], ["wto_meta", W.SS_WTO_META || {}], ["wto_categories", W.SS_WTO_CAT || {}]]
  .map(([key, value]) => ({ key, value, updated: new Date().toISOString() }));
await insert("meta", metaRows, "key");

await insert("health", [{ job: "hourly", ok: true, finished_at: new Date().toISOString(),
  detail: { measures: measures.length, company_rates: crates.length, timeline: tl.length, wto_cases: wto.length, news: news.length } }], "job");
