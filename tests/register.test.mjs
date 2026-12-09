import test from "node:test"; import assert from "node:assert/strict";
import { handler, validate, LIMITS } from "../supabase/functions/register/index.ts";
const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "srv-key-123456789" };
const req = (b, o = {}) => new Request("https://f/register", { method: "POST", headers: { origin: "https://karakasilgin.github.io", "x-forwarded-for": "1.2.3.4", ...o.h }, body: typeof b === "string" ? b : JSON.stringify(b) });
const mk = (opts = {}) => { const calls = []; const f = async (u, i = {}) => { calls.push({ u: String(u), i });
  if (String(u).includes("signup_usage") && (!i.method || i.method === "GET")) return new Response("[]", { status: 200, headers: { "content-range": `0-0/${opts.count ?? 0}` } });
  if (String(u).includes("signup_usage")) return new Response(null, { status: opts.insFail ? 500 : 201 });
  if (String(u).includes("/admin/users")) return new Response("{}", { status: opts.auth ?? 200 });
  return new Response("x", { status: 500 }); }; return { f, calls }; };
const good = { email: "A@B.com", password: "abcdefgh1", name: "Ada", company: "Acme" };

test("validate: email, password strength, sanitising", () => {
  assert.equal(validate({ email: "nope", password: "abcdefgh1" }), "bad_email");
  assert.equal(validate({ email: "a@b.co", password: "short1" }), "weak_password");
  assert.equal(validate({ email: "a@b.co", password: "onlyletters" }), "weak_password");
  assert.equal(typeof validate({ email: "a@b.co", password: "onlyletterslong" }), "object");
  assert.equal(validate({ email: "a@b.co", password: "x1".repeat(40) }), "bad_password");
  const v = validate({ ...good, name: "<b>Ada</b>\u0001" }); assert.equal(v.email, "a@b.com"); assert.ok(!/[<>]/.test(v.name));
});
test("creates confirmed user with unverified-email marker; no PII leaked in response", async () => {
  const { f, calls } = mk(); const r = await handler(req(good), env, f); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true });
  const c = calls.find(x => x.u.includes("/admin/users")); const b = JSON.parse(c.i.body);
  assert.equal(b.email, "a@b.com"); assert.equal(b.email_confirm, true); assert.equal(b.app_metadata.signup, "password"); assert.equal(b.user_metadata.display_name, "Ada");
  const ins = calls.find(x => x.u.endsWith("/signup_usage") && x.i.method === "POST"); assert.ok(!ins.i.body.includes("1.2.3.4"), "raw IP must not be stored");
});
test("duplicate email -> 409", async () => { const r = await handler(req(good), env, mk({ auth: 422 }).f); assert.equal(r.status, 409); assert.equal((await r.json()).error, "email_taken"); });
test("rate limit per IP -> 429 and no user created", async () => { const { f, calls } = mk({ count: LIMITS.perIpHour }); const r = await handler(req(good), env, f); assert.equal(r.status, 429); assert.ok(!calls.some(c => c.u.includes("/admin/users"))); });
test("fails closed if usage table cannot be written", async () => { const { f, calls } = mk({ insFail: true }); const r = await handler(req(good), env, f); assert.equal(r.status, 503); assert.ok(!calls.some(c => c.u.includes("/admin/users"))); });
test("bad origin, bad json, oversize, method", async () => {
  assert.equal((await handler(req(good, { h: { origin: "https://evil.example" } }), env, mk().f)).status, 403);
  assert.equal((await handler(req("{nope"), env, mk().f)).status, 400);
  assert.equal((await handler(req({ ...good, name: "x".repeat(5000) }), env, mk().f)).status, 413);
  assert.equal((await handler(new Request("https://f/register", { method: "GET" }), env, mk().f)).status, 405);
});
test("no service key -> 503, error bodies leak nothing", async () => { const r = await handler(req(good), {}, mk().f); assert.equal(r.status, 503); assert.ok(!JSON.stringify(await r.json()).includes("key")); });
