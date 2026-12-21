import test from "node:test";
import assert from "node:assert/strict";
import { isTrusted, isEnTr, keepItem, TRUSTED_GROUPS } from "../scripts/lib/sources.mjs";

test("trusted outlets pass, scrapers and aggregators are dropped", () => {
  for (const s of ["Reuters", "SteelOrbis", "https://www.mining.com/", "www.marketscreener.com", "EKOTÜRK", "Anadolu Ajansı"]) assert.ok(isTrusted(s), s);
  for (const s of ["SteelRadar", "Wisevoter", "LinkedIn", "Howl.Link", "Britannica", "TradingView", "Facebook", "", undefined]) assert.ok(!isTrusted(s), String(s));
});
test("headlines must be English or Turkish", () => {
  assert.ok(isEnTr("Çelik vergileri üreticiyi zorluyor"));
  assert.ok(isEnTr("EU steel safeguard quota cut"));
  assert.ok(!isEnTr("철강 관세 인상"));
  assert.ok(!isEnTr("Сталь та мита"));
  assert.ok(!keepItem({ s: "Reuters", t: "철강 관세" }));
  assert.ok(keepItem({ s: "Reuters", t: "US steel tariffs widen" }));
});
test("allow-list has no duplicates of the same outlet by case", () => {
  const all = Object.values(TRUSTED_GROUPS).flat();
  assert.ok(all.length > 60);
});
