// @ts-nocheck
// TradeShield kayit servisi. E-posta gondermeden (SMTP gerektirmeden) hesap acar.
// SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY calisma ortami tarafindan otomatik verilir.
// Kayit sonrasi istemci /auth/v1/token?grant_type=password ile giris yapar.
const ALLOWED = [/^https:\/\/karakasilgin\.github\.io$/, /^https:\/\/steelshield\.zeynepilginkarakas\.workers\.dev$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
export const LIMITS = { perIpHour: 5, perIpDay: 12, minPw: 8, maxPw: 72, maxBody: 4000 };
const EMAIL = /^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,24}$/;

export const validate = (b) => {
  if (!b || typeof b !== "object") return "bad_json";
  const email = String(b.email || "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return "bad_email";
  const pw = String(b.password || "");
  if (pw.length < LIMITS.minPw) return "weak_password";
  if (pw.length > LIMITS.maxPw) return "bad_password";
  if (!(/[a-zA-Z]/.test(pw) && /[0-9]/.test(pw)) && pw.length < 12) return "weak_password";
  return {
    email, password: pw,
    name: String(b.name || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80),
    company: String(b.company || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 120),
  };
};

const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

export async function handler(req, env, fetchFn = fetch) {
  const origin = req.headers.get("origin") || "";
  const okOrigin = !origin || ALLOWED.some(r => r.test(origin));
  const cors = { "Access-Control-Allow-Origin": okOrigin && origin ? origin : "https://karakasilgin.github.io", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return J({ error: "method" }, 405);
  if (!okOrigin) return J({ error: "origin" }, 403);
  const SB = (env.SUPABASE_URL || "").replace(/\/$/, ""), SK = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SB || !SK) return J({ error: "unavailable" }, 503);
  const H = { apikey: SK, Authorization: "Bearer " + SK, "Content-Type": "application/json" };
  try {
    const raw = await req.text();
    if (raw.length > LIMITS.maxBody) return J({ error: "too_large" }, 413);
    let body; try { body = JSON.parse(raw); } catch { return J({ error: "bad_json" }, 400); }
    const v = validate(body);
    if (typeof v === "string") return J({ error: v }, 400);

    const ip = (req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "unknown").split(",")[0].trim();
    const h = (await sha(ip + "|" + (env.CHAT_SALT || SK.slice(-12)))).slice(0, 32);
    const count = async (since) => {
      const r = await fetchFn(`${SB}/rest/v1/signup_usage?select=id&ip_hash=eq.${h}&created=gte.${since}`, { headers: { ...H, Prefer: "count=exact", Range: "0-0" } });
      if (!r.ok) throw new Error("db");
      return parseInt((r.headers.get("content-range") || "0/0").split("/")[1] || "0", 10);
    };
    const now = Date.now();
    if (await count(new Date(now - 3600e3).toISOString()) >= LIMITS.perIpHour) return J({ error: "rate_limited" }, 429);
    if (await count(new Date(now - 86400e3).toISOString()) >= LIMITS.perIpDay) return J({ error: "rate_limited" }, 429);
    const ins = await fetchFn(`${SB}/rest/v1/signup_usage`, { method: "POST", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify([{ ip_hash: h }]) });
    if (!ins.ok) return J({ error: "unavailable" }, 503);

    const r = await fetchFn(`${SB}/auth/v1/admin/users`, {
      method: "POST", headers: H,
      body: JSON.stringify({ email: v.email, password: v.password, email_confirm: true,
        user_metadata: { display_name: v.name, company: v.company },
        // Adres dogrulanmadi: e-posta bildirimi icin ayrica dogrulama gerekir.
        app_metadata: { signup: "password" } }),
    });
    if (r.status === 422 || r.status === 409) return J({ error: "email_taken" }, 409);
    if (!r.ok) return J({ error: "unavailable" }, 503);
    return J({ ok: true });
  } catch (e) {
    return J({ error: "unavailable" }, 503);
  }
}
if (typeof Deno !== "undefined" && Deno.serve) Deno.serve((req) => handler(req, Deno.env.toObject()));
