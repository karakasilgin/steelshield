import test from "node:test"; import assert from "node:assert/strict";
import { ruleHit, matchAll, digestEmail } from "../scripts/lib/alerts.mjs";
import { run } from "../scripts/match-alerts.mjs";

const NOW = Date.parse("2026-12-08T12:00:00Z");
const M = [
  { id: 1, cn: "P", imp: "US", tgt: ["ALL"], cat: "MULTI", pn: "Steel", hs: ["72", "73"], type: "SECTION_232", upd: "2026-12-01", url: "https://www.whitehouse.gov/x", tl: [["2026-12-01", "Raised to 50%"]] },
  { id: 2, cn: "Q", imp: "EU", tgt: ["TR"], cat: "FLAT", pn: "HRC", hs: ["7208"], type: "AD", upd: "2026-11-20", url: "javascript:alert(1)", tl: [["2026-11-20", "Duty imposed"]] },
  { id: 3, cn: "R", imp: "EU", tgt: ["CN"], cat: "FLAT", pn: "Old", hs: ["7208"], type: "AD", upd: "2025-01-01", tl: [["2025-01-01", "old"]] },
];
test("ruleHit mirrors the site rules", () => {
  assert.ok(ruleHit({ o: "TR", h: "72" }, M[1]));
  assert.ok(!ruleHit({ o: "CN", h: "72" }, M[1]));
  assert.ok(ruleHit({ o: "TR" }, M[0]), "ALL-targeted measure hits any origin");
  assert.ok(!ruleHit({ o: "US" }, M[0]), "imposing country is not a target of its own measure");
  assert.ok(ruleHit({ h: "7208" }, M[1]) && ruleHit({ h: "72081" }, M[1]) && !ruleHit({ h: "73" }, M[1]));
});
test("matchAll: 60-day window, inactive rules, unsafe urls dropped", () => {
  const w = [{ id: 5, user_id: "u1", name: "TR watch", o: "TR", active: true }, { id: 6, user_id: "u2", name: "off", o: "TR", active: false }];
  const r = matchAll(w, M, NOW);
  assert.equal(r.length, 2);
  assert.deepEqual(r.map(x => x.ref).sort(), ["5-1-2026-12-01", "5-2-2026-11-20"]);
  assert.equal(r.find(x => x.measure_id === "2").url, null);
  assert.match(r.find(x => x.measure_id === "1").title, /Raised to 50%/);
});
test("digestEmail escapes html and caps at 10", () => {
  const items = Array.from({ length: 12 }, (_, i) => ({ title: `<b>x${i}</b>`, url: "https://a.example/?a=1&b=2", rule: 'r"' }));
  const m = digestEmail(items, "https://s.example/");
  assert.match(m.subject, /12 yeni/); assert.ok(!m.html.includes("<b>x0</b>")); assert.match(m.html, /2 uyarı daha/);
});
test("run: inserts only new notifications, emails once, respects prefs and missing key", async () => {
  const calls = []; const store = new Set();
  const fetchFn = async (url, o = {}) => {
    calls.push([o.method || "GET", url.replace(/^https:\/\/[^/]+/, "")]);
    const ok = (b) => ({ ok: true, status: 200, json: async () => b, text: async () => JSON.stringify(b) });
    if (url.includes("/rest/v1/watches")) return ok([{ id: 5, user_id: "u1", name: "TR watch", o: "TR", active: true }, { id: 7, user_id: "u2", name: "TR2", o: "TR", active: true }]);
    if (url.includes("/rest/v1/notifications") && o.method === "POST") { const rows = JSON.parse(o.body).filter(n => !store.has(n.user_id + n.ref)); rows.forEach(n => store.add(n.user_id + n.ref)); return ok(rows); }
    if (url.includes("/rest/v1/prefs")) return ok(url.includes("u2") ? [{ email_alerts: false }] : []);
    if (url.includes("/auth/v1/admin/users/")) return ok({ email: "a@example.com" });
    if (url.includes("resend.com")) return ok({ id: "e1" });
    if (url.includes("/rest/v1/notifications") && o.method === "PATCH") return ok([]);
    throw new Error("unexpected " + url);
  };
  const env = { SUPABASE_SERVICE_KEY: "k", RESEND_API_KEY: "r", EMAIL_FROM: "a@b.c" };
  const a = await run({ fetchFn, env, measures: M, now: NOW });
  assert.equal(a.newNotifications, 4); assert.equal(a.emailed, 1, "u2 opted out");
  const b = await run({ fetchFn, env, measures: M, now: NOW });
  assert.equal(b.newNotifications, 0); assert.equal(b.emailed, 0, "second run is a no-op");
  const c = await run({ fetchFn, env: { SUPABASE_SERVICE_KEY: "k" }, measures: [{ ...M[0], id: 9, upd: "2026-12-07" }], now: NOW });
  assert.equal(c.newNotifications, 2); assert.match(c.emailSkipped, /RESEND/);
  assert.equal((await run({ fetchFn, env: {}, measures: M })).skipped, "no key");
});
