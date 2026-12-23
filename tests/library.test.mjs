import test from "node:test";
import assert from "node:assert/strict";
import { staleTitle, bodyOf, tags, kindOf, KIND_RE, parseRss, TR_RE } from "../scripts/fetch-library.mjs";

test("publisher names map to the allow-listed bodies, others are rejected", () => {
  assert.equal(bodyOf("OECD"), "OECD");
  assert.equal(bodyOf("International Monetary Fund"), "IMF");
  assert.equal(bodyOf("World Trade Organization"), "WTO");
  assert.equal(bodyOf("World Bank Group"), "World Bank");
  assert.equal(bodyOf("worldsteel.org"), "worldsteel");
  assert.equal(bodyOf("Daily Mail"), "");
  assert.equal(bodyOf("Imfaker News"), "");
});
test("sector tags use whole words", () => {
  assert.deepEqual(tags("Global steel outlook"), ["steel"]);
  assert.deepEqual(tags("Review of Maritime Transport 2026"), ["tp"]);
  assert.deepEqual(tags("Textiles and apparel trade report"), ["tx"]);
  assert.deepEqual(tags("Economic Outlook"), []);
  assert.ok(!tags("Passport renewal").includes("tp"));
});
test("only publication-like headlines pass", () => {
  assert.ok(KIND_RE.test("Global Economic Prospects"));
  assert.ok(KIND_RE.test("World Economic Outlook Update"));
  assert.ok(!KIND_RE.test("Director speaks at conference"));
  assert.equal(kindOf("Economic Outlook, Volume 2026"), "outlook");
  assert.equal(kindOf("Steel Statistical Yearbook"), "stats");
  assert.ok(TR_RE.test("Türkiye economic survey"));
  assert.ok(!TR_RE.test("Turkeys and farms"));
});
test("RSS parsing keeps title, https link, source and date; drops incomplete items", () => {
  const xml = `<rss><channel><item><title>World Economic Outlook - IMF</title><link>https://news.google.com/x</link><pubDate>Tue, 13 Oct 2026 10:00:00 GMT</pubDate><source url="https://imf.org">IMF</source></item><item><title>No source</title><link>https://a.b/c</link><pubDate>Tue, 13 Oct 2026 10:00:00 GMT</pubDate></item><item><title>Bad link - IMF</title><link>http://a.b/c</link><pubDate>Tue, 13 Oct 2026 10:00:00 GMT</pubDate><source>IMF</source></item></channel></rss>`;
  const r = parseRss(xml);
  assert.equal(r.length, 1);
  assert.deepEqual(r[0], { t: "World Economic Outlook", u: "https://news.google.com/x", s: "IMF", d: "2026-10-13" });
});

test("titles naming only old years are dropped", () => {
  assert.equal(staleTitle("World Energy Outlook 2012: Golden Rules"), true);
  assert.equal(staleTitle("Global Economic Prospects, June 2026"), false);
  assert.equal(staleTitle("Türkiye: Article IV consultation"), false);
  assert.equal(staleTitle("Outlook 2024-2025"), false);
});
