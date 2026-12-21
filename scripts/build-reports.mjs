// Builds reports.json: a weekly trade-defense brief generated only from SteelShield's own records and the
// trusted-publisher news archive (no free text is invented), plus a list of publications from international bodies.
// Past weeks are frozen once the following week has been written; the current and previous week are recomputed.
import fs from "node:fs";
import { keepItem } from "./lib/sources.mjs";

const read = (p) => fs.readFileSync(p, "utf8");
const day = (d) => String(d || "").slice(0, 10);
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const addDays = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

export function weekOf(iso) {
  const d = new Date(Date.parse(day(iso) + "T00:00:00Z")), wd = (d.getUTCDay() + 6) % 7; // Monday = 0
  const from = addDays(day(iso), -wd), to = addDays(from, 6);
  const th = new Date(Date.parse(from + "T00:00:00Z") + 3 * 864e5), y = th.getUTCFullYear();
  const jan4 = new Date(Date.UTC(y, 0, 4)), w1 = new Date(jan4 - ((jan4.getUTCDay() + 6) % 7) * 864e5);
  const wk = 1 + Math.round((Date.parse(from + "T00:00:00Z") - w1) / (7 * 864e5));
  return { id: `${y}-W${String(wk).padStart(2, "0")}`, from, to };
}

const ORG = ["worldsteel", "world steel association", "oecd", "wto", "world trade organization", "european commission", "ebrd"];
const REPORT_RE = /\b(report|outlook|forecast|statistics|statistical|yearbook|study|survey|annual review|monthly|steel in figures|crude steel (production|output)|steel (output|demand|production)|short range outlook)\b|rapor|bericht|prognose|raport|報告|报告|отчет|прогноз/i;

export function buildBrief(D, archive, win, ref) {
  const inWin = (d) => d >= win.from && d <= win.to;
  const events = [];
  for (const m of D) {
    const tl = (m.tl || []).filter((e) => e && e[0] && inWin(day(e[0])));
    for (const e of tl) events.push({ id: m.id, date: day(e[0]), kind: "timeline", text: clip(e[1], 220), type: m.type, imp: m.imp, tgt: m.tgt, pn: clip(m.pn, 120) });
    if (!tl.length && m.upd && inWin(day(m.upd))) events.push({ id: m.id, date: day(m.upd), kind: "update", text: "", type: m.type, imp: m.imp, tgt: m.tgt, pn: clip(m.pn, 120) });
  }
  events.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : a.id - b.id));
  const horizon = addDays(win.to, 90);
  const expiring = D.filter((m) => m.exp && day(m.exp) > win.to && day(m.exp) <= horizon && m.st !== "EXPIRED")
    .map((m) => ({ id: m.id, date: day(m.exp), type: m.type, imp: m.imp, tgt: m.tgt, pn: clip(m.pn, 120) })).sort((a, b) => (a.date > b.date ? 1 : -1) || a.id - b.id);
  const starting = D.filter((m) => m.eff && day(m.eff) > win.to && day(m.eff) <= addDays(win.to, 30))
    .map((m) => ({ id: m.id, date: day(m.eff), type: m.type, imp: m.imp, tgt: m.tgt, pn: clip(m.pn, 120) })).sort((a, b) => (a.date > b.date ? 1 : -1) || a.id - b.id);
  const news = { trade: [], cbam: [], prices: [], industry: [] };
  for (const x of archive) { const d = day(x.d); if (!inWin(d) || !news[x.c] || news[x.c].length >= 6) continue; news[x.c].push({ d, s: x.s, t: clip(x.t, 200), u: x.u, l: x.l }); }
  const active = D.filter((m) => m.st !== "EXPIRED"), byType = {};
  for (const m of active) byType[m.type] = (byType[m.type] || 0) + 1;
  const newsN = Object.values(news).reduce((a, v) => a + v.length, 0);
  return { id: win.id, from: win.from, to: win.to, generated: ref, stats: { records: D.length, active: active.length, byType, events: events.length, expiring: expiring.length, starting: starting.length, headlines: newsN }, events: events.slice(0, 60), expiring: expiring.slice(0, 40), starting: starting.slice(0, 20), news };
}

export function publications(archive) {
  const out = [];
  for (const x of archive) {
    const org = ORG.some((o) => String(x.s || "").toLowerCase().includes(o)) || x.f === "worldsteel";
    if (org && REPORT_RE.test(x.t)) out.push({ d: day(x.d), s: x.s, t: clip(x.t, 200), u: x.u, l: x.l });
  }
  return out.sort((a, b) => (b.d > a.d ? 1 : -1)).slice(0, 100);
}

function main() {
  const w = {}; new Function("window", read("data.js"))(w);
  const D = w.SS_DATA || [];
  const archive = (fs.existsSync("exports/news-archive.json") ? JSON.parse(read("exports/news-archive.json")) : []).filter(keepItem);
  let prev = { briefs: [] }; try { prev = JSON.parse(read("reports.json")); } catch {}
  const nowIso = new Date().toISOString(), today = day(nowIso), cur = weekOf(today), last = weekOf(addDays(cur.from, -1));
  const old = new Map((prev.briefs || []).map((b) => [b.id, b]));
  const stamp = (b, o) => { // keep the old timestamp when nothing changed, so the file does not change every hour
    const { generated, ...rest } = b; const { generated: g0, ...rest0 } = o || {};
    return o && JSON.stringify(rest) === JSON.stringify(rest0) ? o : { ...b, generated: nowIso };
  };
  for (const win of [last, cur]) old.set(win.id, stamp(buildBrief(D, archive, win, nowIso), old.get(win.id)));
  const briefs = [...old.values()].sort((a, b) => (b.id > a.id ? 1 : -1)).slice(0, 26);
  const pubs = publications(archive);
  const data = { updated: (prev.briefs && prev.briefs.length && JSON.stringify(prev.briefs) === JSON.stringify(briefs) && JSON.stringify(prev.publications) === JSON.stringify(pubs)) ? prev.updated : nowIso, briefs, publications: pubs };
  const next = JSON.stringify(data) + "\n";
  if (!fs.existsSync("reports.json") || read("reports.json") !== next) { fs.writeFileSync("reports.json", next); console.log("reports.json written:", briefs.length, "briefs,", pubs.length, "publications"); } else console.log("reports.json unchanged");
}
if (import.meta.url === `file://${process.argv[1]}`) main();
