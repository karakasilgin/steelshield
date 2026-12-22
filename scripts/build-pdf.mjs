// Builds exports/tradeshield-measures.pdf and exports/tradeshield-news.pdf from the same data as the Excel files.
// A PDF is rewritten only when its content changed, so commits stay small. Needs: npm i pdfkit
import fs from "node:fs";
import crypto from "node:crypto";
import PDFDocument from "pdfkit";
import { keepItem } from "./lib/sources.mjs";

const read = (p) => fs.readFileSync(p, "utf8");
const sha = (o) => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex");
const HP = "exports/.pdf-hashes.json";
const hashes = fs.existsSync(HP) ? JSON.parse(read(HP)) : {};
const FONT = new URL("./assets/LiberationSans-Regular.ttf", import.meta.url).pathname, BOLD = new URL("./assets/LiberationSans-Bold.ttf", import.meta.url).pathname;
const INK = "#0F1B2D", MUTE = "#5B6B7F", LINE = "#D5DCE4", ACC = "#0F6F6A";
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };

function table(doc, cols, rows, { size = 7.5, title, sub }) {
  const left = doc.page.margins.left, W = doc.page.width - left - doc.page.margins.right, bottom = () => doc.page.height - doc.page.margins.bottom - 14;
  const tot = cols.reduce((a, c) => a + c.w, 0), widths = cols.map((c) => (c.w / tot) * W);
  const head = () => {
    const y = doc.y; doc.font(BOLD).fontSize(size).fillColor("#fff");
    doc.rect(left, y, W, 16).fill(ACC); let x = left;
    cols.forEach((c, i) => { doc.fillColor("#fff").text(c.h, x + 3, y + 4, { width: widths[i] - 6, lineBreak: false }); x += widths[i]; });
    doc.y = y + 16;
  };
  doc.font(BOLD).fontSize(16).fillColor(INK).text(title, left, doc.page.margins.top - 4);
  doc.font(FONT).fontSize(8.5).fillColor(MUTE).text(sub, { width: W }); doc.moveDown(0.6); head();
  rows.forEach((r, ri) => {
    doc.font(FONT).fontSize(size);
    const hs = r.map((cell, i) => doc.heightOfString(String(cell.t ?? cell), { width: widths[i] - 6 }));
    const h = Math.max(...hs) + 6;
    if (doc.y + h > bottom()) { doc.addPage(); doc.y = doc.page.margins.top; head(); }
    const y = doc.y; if (ri % 2) doc.rect(left, y, W, h).fill("#F4F6F8");
    let x = left;
    r.forEach((cell, i) => {
      const t = String(cell.t ?? cell), o = { width: widths[i] - 6 };
      doc.font(cell.b ? BOLD : FONT).fontSize(size).fillColor(cell.u ? ACC : INK);
      if (cell.u) o.link = cell.u, o.underline = true;
      doc.text(t, x + 3, y + 3, o); x += widths[i];
    });
    doc.moveTo(left, y + h).lineTo(left + W, y + h).lineWidth(0.4).strokeColor(LINE).stroke(); doc.y = y + h;
  });
}
function footer(doc, label) {
  const n = doc.bufferedPageRange();
  for (let i = n.start; i < n.start + n.count; i++) {
    doc.switchToPage(i); doc.font(FONT).fontSize(7).fillColor(MUTE);
    const y = doc.page.height - 26, m = doc.page.margins;
    doc.page.margins.bottom = 0;
    doc.text(label, m.left, y, { width: doc.page.width - m.left - m.right - 60, lineBreak: false });
    doc.text(`${i + 1} / ${n.count}`, doc.page.width - m.right - 60, y, { width: 60, align: "right", lineBreak: false });
  }
}
function make(file, title, build) {
  return new Promise((res, rej) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 36, bufferPages: true, info: { Title: title, Author: "TradeShield", Creator: "TradeShield", CreationDate: new Date(0), ModDate: new Date(0) } });
    const out = fs.createWriteStream(file); doc.pipe(out); build(doc); out.on("finish", res).on("error", rej); doc.end();
  });
}
const out = async (name, key, payload, title, build) => {
  const h = sha(payload), file = `exports/${name}`;
  if (hashes[key] === h && fs.existsSync(file)) { console.log(name, "unchanged"); return; }
  await make(file, title, build); hashes[key] = h; console.log(name, "written");
};

fs.mkdirSync("exports", { recursive: true });
const w = {}; new Function("window", read("data.js"))(w);
const D = w.SS_DATA || [], CN = w.SS_COUNTRIES || {};
const nm = (c) => (CN[c] && (CN[c].n || CN[c].name)) || c;
const TYPE = { ANTI_DUMPING: "Anti-dumping", CVD: "Countervailing", SAFEGUARD: "Safeguard", SECTION_232: "Section 232", CBAM: "CBAM", EXPORT_RESTRICTION: "Export restriction" };
const date = D.reduce((a, m) => (m.upd && m.upd > a ? m.upd : a), "");
const mrows = D.map((m) => [{ t: String(m.id), b: 1 }, nm(m.imp), (m.tgt || []).includes("ALL") ? "All origins" : (m.tgt || []).map(nm).join(", "), TYPE[m.type] || m.type, clip(m.pn, 90) + ((m.hs || []).length ? "\nHS " + m.hs.slice(0, 5).join(", ") : ""), clip(m.rt, 110) || "—", m.st, m.eff || "—", m.url ? { t: clip(m.ag || "Source", 40), u: m.url } : clip(m.ag, 40) || "—"]);
await out("tradeshield-measures.pdf", "m", [mrows, date], "TradeShield measures", (doc) =>
  table(doc, [{ h: "ID", w: 3 }, { h: "Importer", w: 9 }, { h: "Targets", w: 12 }, { h: "Type", w: 8 }, { h: "Product / HS", w: 22 }, { h: "Rate", w: 20 }, { h: "Status", w: 8 }, { h: "Effective", w: 8 }, { h: "Source", w: 14 }], mrows,
    { title: "TradeShield — iron & steel trade-defense measures", sub: `${D.length} records · latest record update ${date || "—"} · values not verified against an official source are shown as "—" · confirm the official notice before any business decision` }) || footer(doc, "TradeShield · karakasilgin.github.io/steelshield · verified, source-linked records"));

// The embedded font covers Latin and Cyrillic; Japanese and Chinese headlines stay on the website and in the Excel file.
const noCJK = (x) => !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(x.t || "");
const arch = (fs.existsSync("exports/news-archive.json") ? JSON.parse(read("exports/news-archive.json")) : []).filter(keepItem).filter(noCJK).sort((a, b) => (b.d > a.d ? 1 : -1)).slice(0, 250);
const CAT = { trade: "Trade defense", prices: "Prices", cbam: "CBAM", industry: "Industry" };
const nrows = arch.map((x) => [x.d.slice(0, 10), CAT[x.c] || x.c, clip(x.s, 40), { t: clip(x.t, 180), u: x.u }]);
await out("tradeshield-news.pdf", "n", nrows, "TradeShield news", (doc) =>
  table(doc, [{ h: "Date", w: 8 }, { h: "Category", w: 10 }, { h: "Publisher", w: 16 }, { h: "Headline (opens on the publisher's site)", w: 66 }], nrows,
    { title: "TradeShield — steel & trade news", sub: `${arch.length} latest headlines from selected publishers · headlines and links only; articles belong to their publishers and are not verified by TradeShield · Japanese and Chinese headlines are on the website and in the Excel file` }) || footer(doc, "TradeShield · news archive (latest 250)"));

// Weekly brief: latest generated brief from reports.json (built by scripts/build-reports.mjs)
if (fs.existsSync("reports.json")) {
  const R = JSON.parse(read("reports.json")), b = (R.briefs || [])[0];
  if (b) {
    const rows = [];
    for (const e of b.events) rows.push(["Change", e.date, { t: `${nm(e.imp)} → ${(e.tgt || []).includes("ALL") ? "all origins" : (e.tgt || []).map(nm).join(", ")} · ${TYPE[e.type] || e.type} · ${e.pn}${e.text ? "\n" + e.text : ""}`, b: 0 }, `#${e.id}`]);
    for (const e of b.expiring) rows.push(["Expiring", e.date, `${nm(e.imp)} · ${TYPE[e.type] || e.type} · ${e.pn}`, `#${e.id}`]);
    for (const e of b.starting) rows.push(["Starting", e.date, `${nm(e.imp)} · ${TYPE[e.type] || e.type} · ${e.pn}`, `#${e.id}`]);
    for (const [c, list] of Object.entries(b.news)) for (const x of list.filter(noCJK)) rows.push(["News · " + (CAT[c] || c), x.d, { t: clip(x.s + " — " + x.t, 190), u: x.u }, ""]);
    if (!rows.length) rows.push(["—", b.from, "No record changes or tracked headlines in this period.", ""]);
    await out("tradeshield-weekly-brief.pdf", "b", [b.id, rows], "TradeShield weekly brief", (doc) =>
      table(doc, [{ h: "Section", w: 12 }, { h: "Date", w: 9 }, { h: "Item", w: 72 }, { h: "Record", w: 7 }], rows,
        { title: `TradeShield weekly brief ${b.id} (${b.from} to ${b.to})`, sub: `${b.stats.active} active measures of ${b.stats.records} records · ${b.stats.events} record changes · ${b.stats.expiring} measures expiring within 90 days · ${b.stats.headlines} headlines · generated only from TradeShield records and trusted-publisher headlines` }));
  }
}
fs.writeFileSync(HP, JSON.stringify(hashes, null, 1) + "\n");
