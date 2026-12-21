// Builds two separate Excel files from the repo data:
//   exports/steelshield-measures.xlsx  <- data.js + wto.js (verified measure records, company rates, timelines, WTO cases)
//   exports/steelshield-news.xlsx      <- news.json merged into exports/news-archive.json (history is kept)
// A file is rewritten only when its content changed, so commits stay small.
import fs from "node:fs";
import crypto from "node:crypto";
import XLSX from "xlsx";
import { keepItem } from "./lib/sources.mjs";

const read = (p) => fs.readFileSync(p, "utf8");
const sha = (o) => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex");
fs.mkdirSync("exports", { recursive: true });
const HP = "exports/.hashes.json";
const hashes = fs.existsSync(HP) ? JSON.parse(read(HP)) : {};

function sheet(rows, header, widths, linkCol) {
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  ws["!cols"] = widths.map((w) => ({ wch: w }));
  ws["!freeze"] = { xSplit: 0, ySplit: 1 };
  ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: header.length - 1 } }) };
  if (linkCol != null) rows.forEach((r, i) => { const u = r[linkCol]; if (/^https?:\/\//.test(u)) { const c = ws[XLSX.utils.encode_cell({ r: i + 1, c: linkCol })]; if (c) c.l = { Target: u }; } });
  return ws;
}
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function writeCsv(sheets) {
  fs.mkdirSync("exports/csv", { recursive: true });
  for (const [n, ws] of sheets) {
    if (n === "About") continue;
    const f = `exports/csv/${slug(n)}.csv`, csv = XLSX.utils.sheet_to_csv(ws);
    if (!fs.existsSync(f) || read(f) !== csv) { fs.writeFileSync(f, csv); console.log(f, "written"); }
  }
}
function write(name, key, sheets, payload) {
  writeCsv(sheets);
  const h = sha(payload);
  const file = `exports/${name}`;
  if (hashes[key] === h && fs.existsSync(file)) { console.log(name, "unchanged"); return; }
  const wb = XLSX.utils.book_new();
  for (const [n, ws] of sheets) XLSX.utils.book_append_sheet(wb, ws, n);
  XLSX.writeFile(wb, file);
  hashes[key] = h;
  console.log(name, "written");
}

/* ---------- measures ---------- */
{
  const w = {}; new Function("window", read("data.js"))(w);
  const v = {}; new Function("window", read("wto.js"))(v);
  const D = w.SS_DATA || [], CN = w.SS_COUNTRIES || {};
  const nm = (c) => (CN[c] && (CN[c].n || CN[c].name)) || c;
  const meas = D.map((m) => [m.id, m.cn, m.imp, nm(m.imp), (m.tgt || []).join(", "), m.cat, m.pn, (m.hs || []).join(", "), m.type, m.dmin ?? "", m.dmax ?? "", m.rt ?? "", m.st, m.eff ?? "", m.exp ?? "", m.upd ?? "", m.ag, m.url, m.sum ?? ""]);
  const comp = [], tl = [];
  for (const m of D) {
    for (const e of m.ex || []) comp.push([m.id, m.cn, m.imp, e.n ?? "", e.o ?? "", e.r ?? "", e.ao ? "yes" : "", ...Object.entries(e).filter(([k]) => !["n", "o", "r", "ao"].includes(k)).map(([k, x]) => `${k}=${x}`)]);
    for (const [d, t] of m.tl || []) tl.push([m.id, m.cn, d, t]);
  }
  const R = v.SS_WTO_R || [], E = v.SS_WTO_E || [], CAT = v.SS_WTO_CAT || {};
  const wto = String(v.SS_WTO_ROWS || "").split("\n").filter(Boolean).map((l) => {
    const [t, r, e, c, from, to, init, no] = l.split("|");
    return [t === "1" ? "CVD" : "AD", R[+r] ?? "", E[+e] ?? "", CAT[c] ?? c, from, to, init, no];
  });
  const M = v.SS_WTO_META || {};
  const info = [["SteelShield measures export"], ["Generated from data.js and wto.js in the repository (auto-built)."], ["Verified records source-linked per row; '' means not verified and intentionally blank."], ["WTO sheet: " + (M.source || "") + ", pulled " + (M.pulled || "") + ", data as of " + (M.asOf || "") + "."], ["Not legal advice; confirm against the official text before customs filing."], ["https://karakasilgin.github.io/steelshield/"]];
  const payload = { meas, comp, tl, wto, M };
  write("steelshield-measures.xlsx", "measures", [
    ["About", XLSX.utils.aoa_to_sheet(info)],
    ["Measures", sheet(meas, ["ID", "Case / notice", "Importer", "Importer name", "Targets", "Category", "Product", "HS", "Type", "Duty min %", "Duty max %", "Rate text", "Status", "Effective", "Expiry", "Updated", "Agency", "Source link", "Summary"], [6, 34, 8, 18, 14, 12, 34, 10, 14, 10, 10, 30, 12, 12, 12, 12, 28, 50, 70], 17)],
    ["Company rates", sheet(comp, ["Measure ID", "Case / notice", "Importer", "Entity", "Origin", "Rate", "All others", "Other fields"], [10, 34, 8, 40, 8, 10, 10, 30])],
    ["Timeline", sheet(tl, ["Measure ID", "Case / notice", "Date", "Event"], [10, 34, 12, 80])],
    ["WTO cases", sheet(wto, ["Type", "Reporting member", "Exporter", "Product group", "In force from", "To", "Initiation year", "WTO ref"], [6, 24, 24, 28, 14, 12, 14, 14])],
  ], payload);
}

/* ---------- news (history kept) ---------- */
{
  const AP = "exports/news-archive.json";
  const arch = (fs.existsSync(AP) ? JSON.parse(read(AP)) : []).filter(keepItem);
  const cur = fs.existsSync("news.json") ? JSON.parse(read("news.json")).items || [] : [];
  const seen = new Set(arch.map((x) => x.u)), now = new Date().toISOString();
  for (const x of cur) if (keepItem(x) && !seen.has(x.u)) { arch.push({ t: x.t, u: x.u, s: x.s, d: x.d, c: x.c, l: x.l, a: now }); seen.add(x.u); }
  arch.sort((a, b) => (a.d === b.d ? (a.u < b.u ? -1 : 1) : b.d > a.d ? 1 : -1));
  const kept = arch.slice(0, 20000);
  const CATN = { trade: "Trade defense", prices: "Prices", cbam: "CBAM", industry: "Industry" };
  const rows = kept.map((x) => [x.d.slice(0, 16).replace("T", " "), CATN[x.c] || x.c, x.l.toUpperCase(), x.t, x.s, x.u, x.a.slice(0, 16).replace("T", " ")]);
  const info = [["SteelShield news archive"], ["Headline, publisher, date and link only; articles belong to their publishers and open on their own sites."], ["Collected automatically from Google News and worldsteel RSS feeds every 2 hours; history is kept here. Not verified by SteelShield."], ["Times are UTC."], ["https://karakasilgin.github.io/steelshield/"]];
  const changed = JSON.stringify(kept) !== JSON.stringify(JSON.parse(fs.existsSync(AP) ? read(AP) : "[]"));
  if (changed) fs.writeFileSync(AP, JSON.stringify(kept));
  write("steelshield-news.xlsx", "news", [
    ["About", XLSX.utils.aoa_to_sheet(info)],
    ["News", sheet(rows, ["Published (UTC)", "Category", "Lang", "Headline", "Publisher", "Link", "Collected (UTC)"], [17, 15, 6, 90, 26, 60, 17], 5)],
  ], kept.map((x) => x.u + x.d));
}
fs.writeFileSync(HP, JSON.stringify(hashes, null, 1) + "\n");
