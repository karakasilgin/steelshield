import test from "node:test"; import assert from "node:assert/strict";
import { relevance, parseFederalRegister, parseGnOfficial } from "../scripts/watch-official.mjs";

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
test("google news official: accepts only official source hosts", () => {
  const item = (host, title) => `<item><title>${title} - Src</title><link>https://news.google.com/rss/articles/${host}</link><pubDate>Mon, 08 Dec 2026 10:00:00 GMT</pubDate><source url="https://${host}">Src</source></item>`;
  const xml = `<rss><channel>${item("eur-lex.europa.eu", "Steel safeguard quota regulation")}${item("random-blog.com", "Steel safeguard quota regulation")}${item("www.resmigazete.gov.tr", "Çelik damping soruşturması tebliği")}${item("wto.org", "Football results")}</channel></rss>`;
  const r = parseGnOfficial(xml, "x");
  assert.equal(r.length, 2);
  assert.deepEqual(r.map(x => x.url.split("/").pop()).sort(), ["eur-lex.europa.eu", "www.resmigazete.gov.tr"]);
});
