import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { uniqueQuestions, research, reviewMarkdown } from "../scripts/learn-web.mjs";
const WW = createRequire(import.meta.url)("../walle-web.js");

const wiki = (title, extract, type = "standard") => ({ type, title, extract, content_urls: { desktop: { page: "https://en.wikipedia.org/wiki/" + title.replace(/ /g, "_") } } });
const mk = (pages, calls = []) => async (url) => {
  calls.push(url);
  const u = new URL(url);
  if (u.pathname === "/w/api.php") return { ok: true, json: async () => ({ query: { search: pages.map((p) => ({ title: p.title })) } }) };
  const t = decodeURIComponent(u.pathname.split("/").pop()).replace(/_/g, " ");
  const p = pages.find((x) => x.title === t);
  return p ? { ok: true, json: async () => p } : { ok: false, json: async () => ({}) };
};
const LONG = "An electric arc furnace heats charged material by means of an electric arc. Arc furnaces range in size from small units to units of about 400 tonnes capacity used for secondary steelmaking.";

test("wanted: factual questions only", () => {
  assert.ok(WW.wanted("What is an electric arc furnace?"));
  assert.ok(WW.wanted("elektrik ark ocağı nedir"));
  assert.ok(!WW.wanted("ok"));
  assert.ok(!WW.wanted("selam"));
  assert.ok(!WW.wanted("Çin'den HRC ithalatı"));
});

test("lookup returns a sourced extract and uses the page link", async () => {
  const h = await WW.lookup("What is an electric arc furnace?", { lang: "en", fetch: mk([wiki("Electric arc furnace", LONG)]) });
  assert.equal(h.title, "Electric arc furnace");
  assert.match(h.url, /^https:\/\/en\.wikipedia\.org\/wiki\/Electric_arc_furnace$/);
  assert.ok(h.extract.length > 60);
});

test("unrelated titles, disambiguation pages and short stubs are rejected", async () => {
  assert.equal(await WW.lookup("what is an arc furnace quality", { lang: "en", fetch: mk([wiki("Banana", LONG)]) }), null);
  assert.equal(await WW.lookup("what is an arc furnace dis", { lang: "en", fetch: mk([wiki("Arc furnace", LONG, "disambiguation")]) }), null);
  assert.equal(await WW.lookup("what is an arc furnace stub", { lang: "en", fetch: mk([wiki("Arc furnace", "Short.")]) }), null);
});

test("falls back to English when the visitor's language has no page; non-wikipedia links are dropped", async () => {
  const calls = [];
  const f = async (url) => { calls.push(url); return new URL(url).hostname.startsWith("tr.") ? { ok: true, json: async () => ({ query: { search: [] } }) } : mk([wiki("Blast furnace", LONG)])(url); };
  const h = await WW.lookup("what is a blast furnace?", { lang: "tr", fetch: f });
  assert.equal(h.lang, "en"); assert.ok(calls.some((c) => c.includes("tr.wikipedia.org")) && calls.some((c) => c.includes("en.wikipedia.org")));
  const bad = { type: "standard", title: "Blast furnace", extract: LONG, content_urls: { desktop: { page: "https://evil.example/x" } } };
  assert.equal(await WW.lookup("what is a blast furnace evil?", { lang: "en", fetch: mk([bad]) }), null);
});

test("network failures never throw", async () => {
  assert.equal(await WW.lookup("what is a blast furnace boom?", { lang: "en", fetch: async () => { throw new Error("x"); } }), null);
});

test("format marks it as general knowledge with source and licence", () => {
  const t = WW.format({ title: "Blast furnace", extract: "x", url: "https://en.wikipedia.org/wiki/Blast_furnace" }, true);
  assert.match(t, /resmî kaynak değil/); assert.match(t, /\(https:\/\/en\.wikipedia\.org\/wiki\/Blast_furnace\)/); assert.match(t, /CC BY-SA/);
});

test("learner: dedupes, skips chit-chat, researches, builds the review text", async () => {
  const q = uniqueQuestions([{ question: "Elektrik ark ocağı nedir?", lang: "tr" }, { question: "elektrik ark ocagi nedir?", lang: "tr" }, { question: "iyidir nolsun knk", lang: "en" }, { question: "tekstil", lang: "tr" }]);
  assert.equal(q.length, 1);
  const found = await research(q, { lookup: async () => ({ title: "T", extract: LONG, url: "https://tr.wikipedia.org/wiki/T" }), sleep: async () => {} });
  assert.equal(found.length, 1);
  assert.deepEqual(await research(q, { lookup: async () => null, sleep: async () => {} }), []);
  const md = reviewMarkdown([{ id: 5, question: "x <b>", lang: "tr", answer: LONG, source_url: "https://tr.wikipedia.org/wiki/T" }]);
  assert.match(md, /#5/); assert.ok(!md.includes("<b>")); assert.equal(reviewMarkdown([]), "");
});
