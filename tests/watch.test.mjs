import test from "node:test"; import assert from "node:assert/strict";
import { relevance, parseFederalRegister, parseOfficialRss } from "../scripts/watch-official.mjs";

test("relevance: needs steel word AND trade-action word", () => {
  assert.ok(relevance("Welded line pipe from Türkiye: continuation of countervailing duty order"));
  assert.ok(relevance("EU steel safeguard regulation 2026/1384 quota"));
  assert.equal(relevance("Certain lined paper products from India: antidumping review"), null);
  assert.equal(relevance("Steel mill opens new plant"), null);
});
test("federal register: keeps steel trade notices, drops unrelated, requires official url", () => {
  const j = { results: [
    { title: "Welded Line Pipe From the Republic of Türkiye: Continuation of Countervailing Duty Order", abstract: "Commerce publishes notice that the order continues.", document_number: "2026-24862", html_url: "https://www.federalregister.gov/documents/2026/12/08/2026-24862/x", publication_date: "2026-12-08" },
    { title: "Certain Lined Paper Products From India: Preliminary Results of Antidumping Review", abstract: "paper", document_number: "2026-24878", html_url: "https://www.federalregister.gov/documents/2026/12/08/2026-24878/y", publication_date: "2026-12-08" },
    { title: "Steel wire rod antidumping", abstract: "", document_number: "1", html_url: "https://evil.example/doc", publication_date: "2026-12-08" } ] };
  const r = parseFederalRegister(j);
  assert.equal(r.length, 1); assert.equal(r[0].ext_id, "2026-24862"); assert.equal(r[0].source, "federal-register");
  assert.ok(r[0].keywords.includes("countervailing"));
});
test("official rss: keeps steel trade items on the expected host only", () => {
  const item = (link, title, d = "") => `<item><title>${title}</title><link>${link}</link><description>${d}</description><pubDate>Mon, 08 Dec 2026 10:00:00 GMT</pubDate></item>`;
  const xml = `<rss><channel>${item("https://www.wto.org/english/news_e/a.htm", "Canada initiates safeguard investigation on steel wire")}${item("https://www.wto.org/english/news_e/b.htm", "Zimbabwe initiates safeguard investigation on pasta products")}${item("https://evil.example/c.htm", "Steel safeguard quota review")}</channel></rss>`;
  const r = parseOfficialRss(xml, "wto", /(^|\.)wto\.org$/i);
  assert.equal(r.length, 1); assert.match(r[0].url, /a\.htm$/); assert.equal(r[0].source, "wto");
});
