import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
for (const f of ["data.js", "textile.js", "transport.js", "exposure.js", "walle-glossary.js", "walle-glossary-extra.js"]) (0, eval)(readFileSync(f, "utf8"));
const WK = require("../walle-kb.js"), WL = require("../walle-llm.js");
const ix = WK.build({ steel: window.SS_DATA || [], tx: window.TX_DATA || [], tp: window.TP_DATA || [], xp: window.XP_DATA, macro: window.XP_MACRO, lib: window.LIB_FLAG, gloss: [...window.WK_GLOSS_STEEL, ...window.WK_GLOSS_X], news: {} });

test("context returns matching records and nothing for chit-chat", () => {
  const c = WK.context(ix, "Türkiye HRC AB kotası", { lang: "tr", sector: "hub" });
  assert.ok(c.length >= 1 && c.some((x) => x.id === "XS1"));
  assert.ok(c.every((x) => x.text.length <= 651));
  assert.equal(WK.context(ix, "bugün canım pizza çekiyor", { lang: "tr" }).length, 0);
});
test("messages: system rules, records, history without the duplicate current turn", () => {
  const ctx = [{ id: "XS1", text: "quota 642,295 t" }];
  const m = WL.messages("peki Türkiye?", { lang: "tr", ctx, name: "Ilgın", hist: [{ role: "user", content: "AB kotası" }, { role: "assistant", content: "Cevap.\n\n_Gelişmiş mod: yerel dil modeli, hata yapabilir._" }, { role: "user", content: "peki Türkiye?" }] });
  assert.equal(m[0].role, "system"); assert.match(m[0].content, /\[#XS1\] quota 642,295 t/); assert.match(m[0].content, /Ilgın/); assert.match(m[0].content, /never invent/);
  assert.equal(m.at(-1).content, "peki Türkiye?"); assert.equal(m.filter((x) => x.content === "peki Türkiye?").length, 1);
  assert.equal(m[2].content, "Cevap.");
});
test("checkNumbers flags figures that no record or question contains", () => {
  assert.deepEqual(WL.checkNumbers("Kota 642.295 ton, ayrıca 777.777 ton.", "quota 642,295 t", "kota ne kadar"), ["777.777"]);
  assert.deepEqual(WL.checkNumbers("2026 yılında 50 %", "2026 rules 50 %", "x"), []);
});
test("enable fails cleanly without WebGPU", async () => {
  await assert.rejects(() => WL.enable("lite", null, async () => ({})), /nogpu/);
  assert.equal(WL.state().s, "error");
});
