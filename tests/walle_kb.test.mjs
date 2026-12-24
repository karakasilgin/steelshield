import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
for (const f of ["data.js", "textile.js", "transport.js", "exposure.js", "walle-glossary.js", "walle-glossary-extra.js"]) (0, eval)(readFileSync(f, "utf8"));
const WK = require("../walle-kb.js");
const C = window.SS_COUNTRIES || {};
const lib = [...window.LIB_FLAG.map((x) => ({ ...x })), { t: "OECD Steel Outlook 2026", u: "https://www.oecd.org/x", b: "OECD", d: "2026-12-01", sec: ["steel"] }];
const ix = WK.build({
  steel: window.SS_DATA, tx: window.TX_DATA, tp: window.TP_DATA, xp: window.XP_DATA, macro: window.XP_MACRO, lib,
  gloss: [...window.WK_GLOSS_STEEL, ...window.WK_GLOSS_X], cn: (c) => C[c] || c,
  labels: { types: { ANTI_DUMPING: "Anti-dumping", CBAM: "CBAM", SECTION_232: "Sec. 232" }, st: { DEFINITIVE: "Definitive" }, txst: {} },
  news: { steel: [{ t: "Turkish steel exports rise in November", u: "https://example.org/a", s: "Example", d: "2026-12-20" }], tx: [], tp: [] },
});
const ask = (q, o = {}) => WK.ask(ix, q, { lang: "en", sector: "hub", ...o });
test("index holds every kind of record", () => {
  const k = new Set(ix.docs.map((d) => d.kind));
  for (const x of ["steel", "tx", "tp", "xp", "macro", "gloss", "lib", "news"]) assert.ok(k.has(x), x);
  assert.ok(ix.docs.length > 100);
});
const cases = [
  ["What is CBAM?", "gloss", /CBAM/i],
  ["CBAM nedir", "gloss", /CBAM/i],
  ["What is the CBAM default value for rebar?", "xp", /1\.2111/],
  ["EU steel quota 2026 for Türkiye", "xp", /2026\/1384|50 %/],
  ["Section 301 tariff on Turkish textile exports", "xp", /12\.5/],
  ["ABD 301 tarifesi tekstil", "xp", /12[.,]5/],
  ["THY Boeing 737 MAX order", "xp", /737/],
  ["TÜRASAŞ high speed train programme", "xp", /TÜRASAŞ|national/i],
  ["shipbuilding exports Türkiye 2025", "xp", /3\.06|shipbuild/i],
  ["EU ETS for shipping 5000 GT", null, /5,000 GT/],
  ["What is anti-dumping?", "gloss", /anti-dumping/i],
  ["Türkiye emissions trading system TR-ETS", "xp", /50,000|pilot/i],
  ["US Section 232 steel tariff rate", "xp", /50 %/],
  ["IMF forecast Türkiye growth", "macro", /2\.7/],
];
for (const [q, kind, re] of cases) test("answers: " + q, () => {
  const r = ask(q); assert.ok(r, "no answer"); if (kind) assert.equal(r.kind, kind, JSON.stringify(r.top));
  assert.match(r.reply, re); assert.match(r.reply, /https?:\/\/|General explanation|Genel açıklama/, "has a source or a general-explanation tag");
});
test("Turkish question gets Turkish text", () => { const r = ask("polyester iplik damping önlemi", { lang: "tr" }); assert.ok(r); assert.match(r.reply, /Durum|Kaynak/); });
test("calculations", () => {
  assert.match(ask("convert 30 Ne to Tex").reply, /19\.68 Tex/);
  assert.match(ask("150 denier kaç tex", { lang: "tr" }).reply, /16\.67 Tex/);
  assert.match(ask("CBAM cost for 1000 tonnes").reply, /99,698/);
  assert.match(ask("Section 232 on 100000 USD").reply, /50,000/);
});
test("CBAM calculator defaults match the XS2 record", () => {
  const x = window.XP_DATA.find((r) => r.id === "XS2"), txt = JSON.stringify(x);
  assert.ok(txt.includes("1.2111") && txt.includes("82.32"), "XS2 must carry the defaults used by Wall-E");
  assert.equal(WK.CBAM.c, 1.2111); assert.equal(WK.CBAM.p, 82.32);
});
test("sector overview", () => {
  const r = ask("tell me about the textile sector"); assert.match(r.reply, /Textile and apparel/); assert.match(r.reply, /exposure/i);
  assert.match(ask("çelik sektörü hakkında bilgi ver", { lang: "tr" }).reply, /Demir çelik/);
});
test("news and reports intents", () => {
  assert.match(ask("latest steel news").reply, /Turkish steel exports rise/);
  assert.match(ask("latest OECD reports").reply, /OECD Steel Outlook 2026|Economic Survey/);
});
test("follow-up uses the previous topic", () => {
  const a = ask("EU steel quota 2026"); const b = ask("and the source?", { ctx: a.ctx }); assert.match(b.reply, /https?:\/\//);
  const c = ask("peki ne zaman?", { ctx: a.ctx, lang: "tr" }); assert.ok(c.reply.length > 10);
});
test("nonsense and off-topic return null", () => {
  assert.equal(ask("what is the best pizza in Rome"), null);
  assert.equal(ask("asdkjh qwe"), null);
});
test("sector preference: textile context favours textile records", () => {
  const r = ask("import regime duties", { sector: "tx" }); assert.ok(r); assert.ok(["XT5"].some((id) => r.top.includes(id)), JSON.stringify(r.top));
});

test("coverage of everyday questions", () => {
  const exp = [
    ["How much steel did Türkiye produce in 2026?", "XS6"], ["Türkiye ETS ne zaman başlıyor?", "XS3"], ["When can I buy CBAM certificates?", "XS2"],
    ["ABD'nin Türkiye'ye uyguladığı ek tarife kaç?", "XT1"], ["Türkiye'de tersane ihracatı", "XP1"], ["THY kaç uçak sipariş etti?", "XP2"],
    ["How many national trains has TÜRASAŞ delivered?", "XP3"], ["EU rules on textile waste", "XT4"], ["Dahilde işleme rejimi nedir", "G:dir"],
  ];
  for (const [q, id] of exp) { const r = ask(q, { lang: /[ğşıöüç]|nedir|kaç|ne zaman/i.test(q) ? "tr" : "en" }); assert.ok(r && r.top.includes(id), q + " -> " + (r && r.top)); }
});
test("abstains instead of guessing", () => {
  for (const q of ["Who is the Turkish minister of trade?", "Çelik fiyatları nasıl", "Is there a tariff on imported ships in Türkiye?", "What is the weather in Ankara?"]) assert.equal(ask(q), null, q);
});
test("compare two jurisdictions", () => { const r = ask("Compare the EU and US steel measures"); assert.ok(r); assert.match(r.reply, /### EU/); assert.match(r.reply, /### US/); });
test("apostrophe suffixes are ignored", () => { assert.deepEqual(WK.toks("ABD'nin"), WK.toks("ABD")); });

test("new facts: Türkiye HRC country quota, airports, shipping ETS, steel output", () => {

  const q = (t, o = {}) => WK.ask(ix, t, { lang: "en", ...o });
  const a = q("What is Türkiye's EU quota for hot-rolled coil?");
  assert.ok(a && /642,295/.test(a.reply), a && a.reply.slice(0, 200));
  const b = q("How many passengers did Turkish airports handle in 2026?");
  assert.ok(b && /234,674,455/.test(b.reply), b && b.reply.slice(0, 200));
  const c = q("Do Turkish ship owners pay EU ETS?");
  assert.ok(c && /ETS/.test(c.reply));
  const d = q("Türkiye crude steel production January-November 2026");
  assert.ok(d && /36\.3/.test(d.reply), d && d.reply.slice(0, 200));
});
