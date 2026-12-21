import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { weekOf, buildBrief, publications } from "../scripts/build-reports.mjs";

const w = {}; new Function("window", fs.readFileSync("data.js", "utf8"))(w);
const D = w.SS_DATA;

test("ISO week windows are Monday to Sunday", () => {
  assert.deepEqual(weekOf("2026-12-21"), { id: "2026-W52", from: "2026-12-21", to: "2026-12-27" });
  assert.deepEqual(weekOf("2026-12-27"), { id: "2026-W52", from: "2026-12-21", to: "2026-12-27" });
  assert.equal(weekOf("2027-01-01").id, "2026-W53");
  assert.equal(weekOf("2026-01-01").id, "2026-W01");
});

test("brief is deterministic and only contains real records", () => {
  const win = { id: "2026-W49", from: "2026-11-30", to: "2026-12-06" };
  const a = buildBrief(D, [], win, "x"), b = buildBrief(D, [], win, "x");
  assert.deepEqual(a, b);
  const ids = new Set(D.map((m) => m.id));
  for (const e of [...a.events, ...a.expiring, ...a.starting]) assert.ok(ids.has(e.id));
  assert.ok(a.events.length > 0, "the first week of December 2026 has recorded case events");
  for (const e of a.events) assert.ok(e.date >= win.from && e.date <= win.to);
  for (const e of a.expiring) assert.ok(e.date > win.to);
});

test("news in a brief comes only from the given archive and window", () => {
  const arch = [{ d: "2026-12-02", c: "trade", s: "X", t: "In window", u: "https://x/1" }, { d: "2026-11-01", c: "trade", s: "X", t: "Outside", u: "https://x/2" }];
  const b = buildBrief(D, arch, { id: "t", from: "2026-11-30", to: "2026-12-06" }, "x");
  assert.deepEqual(b.news.trade.map((x) => x.u), ["https://x/1"]);
});

test("publications need an institution and a report-like title", () => {
  const p = publications([
    { d: "2026-12-01", s: "worldsteel", t: "Short range outlook 2026", u: "https://a" },
    { d: "2026-12-01", s: "worldsteel", t: "Chairman interview", u: "https://b" },
    { d: "2026-12-01", s: "Random Blog", t: "Annual report", u: "https://c" },
  ]);
  assert.deepEqual(p.map((x) => x.u), ["https://a"]);
});

test("reports.json on disk is well formed", () => {
  const r = JSON.parse(fs.readFileSync("reports.json", "utf8"));
  assert.ok(Array.isArray(r.briefs) && r.briefs.length >= 1 && r.briefs.length <= 26);
  for (const b of r.briefs) for (const list of Object.values(b.news)) for (const x of list) assert.match(x.u, /^https:\/\//);
  for (const x of r.publications) assert.match(x.u, /^https:\/\//);
});
