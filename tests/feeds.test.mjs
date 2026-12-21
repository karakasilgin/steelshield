import test from "node:test";
import assert from "node:assert/strict";
import { FEEDS } from "../scripts/fetch-news.mjs";

test("fetch-news loads and every feed has a valid https url and language", () => {
  assert.ok(FEEDS.length >= 20);
  for (const f of FEEDS) { assert.match(f.url, /^https:\/\//, f.id); assert.match(f.l, /^(en|tr|de|pl|ru|ja|zh)$/, f.id); }
  const ids = FEEDS.map((f) => f.id); assert.equal(new Set(ids).size, ids.length);
});
test("Google News feeds carry the locale of their language", () => {
  const de = FEEDS.find((f) => f.id === "gn-trade-de").url, ja = FEEDS.find((f) => f.id === "gn-trade-ja").url;
  assert.ok(de.includes("hl=de") && ja.includes("hl=ja"));
});
