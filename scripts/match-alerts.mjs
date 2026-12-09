// Saatlik: izleme kurallarini data.js ile eslestirir, yeni bildirimleri yazar, (varsa) e-posta gonderir.
// Gerekli: SUPABASE_SERVICE_KEY. E-posta icin: RESEND_API_KEY ve EMAIL_FROM (yoksa e-posta atlanir).
import fs from "node:fs";
import { matchAll, digestEmail } from "./lib/alerts.mjs";

const SITE = "https://karakasilgin.github.io/steelshield/";
export async function run({ fetchFn = fetch, env = process.env, measures, now = Date.now() }) {
  const URL_ = (env.SUPABASE_URL || "https://czxfvpoatuvqmxboqdtp.supabase.co").replace(/\/$/, "");
  const KEY = env.SUPABASE_SERVICE_KEY; if (!KEY) return { skipped: "no key" };
  const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
  const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json(); };
  const watches = await j(await fetchFn(`${URL_}/rest/v1/watches?select=id,user_id,name,o,i,p,h,t,active&active=eq.true&limit=5000`, { headers: H }));
  const matches = matchAll(watches, measures, now);
  const fresh = [];
  for (let i = 0; i < matches.length; i += 200) {
    const chunk = matches.slice(i, i + 200).map(({ rule, ...n }) => n);
    const r = await fetchFn(`${URL_}/rest/v1/notifications?on_conflict=user_id,ref`, { method: "POST", headers: { ...H, Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify(chunk) });
    const rows = await j(r); const ruleOf = new Map(matches.map(m => [m.user_id + "|" + m.ref, m.rule]));
    for (const n of rows) fresh.push({ ...n, rule: ruleOf.get(n.user_id + "|" + n.ref) });
  }
  const result = { watches: watches.length, matches: matches.length, newNotifications: fresh.length, emailed: 0, emailSkipped: null };
  if (!fresh.length) return result;
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) { result.emailSkipped = "RESEND_API_KEY/EMAIL_FROM yok"; return result; }
  const byUser = new Map();
  for (const n of fresh) { if (!byUser.has(n.user_id)) byUser.set(n.user_id, []); byUser.get(n.user_id).push(n); }
  for (const [uid, items] of byUser) {
    try {
      const prefs = await j(await fetchFn(`${URL_}/rest/v1/prefs?select=email_alerts&user_id=eq.${uid}`, { headers: H }));
      if (prefs[0] && prefs[0].email_alerts === false) continue;
      const u = await j(await fetchFn(`${URL_}/auth/v1/admin/users/${uid}`, { headers: H }));
      if (!u.email) continue;
      // Parola ile e-posta dogrulamadan acilan hesaplara e-posta atilmaz (baskasinin adresine spam riski).
      if (u.app_metadata && u.app_metadata.signup === "password" && !u.app_metadata.verified) continue;
      const mail = digestEmail(items, SITE);
      const r = await fetchFn("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env.EMAIL_FROM, to: [u.email], subject: mail.subject, html: mail.html, text: mail.text }) });
      if (!r.ok) throw new Error(`resend ${r.status} ${await r.text()}`);
      await fetchFn(`${URL_}/rest/v1/notifications?user_id=eq.${uid}&ref=in.(${items.map(i => `"${i.ref}"`).join(",")})`, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ emailed_at: new Date(now).toISOString() }) });
      result.emailed++;
    } catch (e) { console.log("e-posta hatasi", uid, String(e).slice(0, 160)); result.emailError = true; }
  }
  return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const W = {}; new Function("window", fs.readFileSync("data.js", "utf8"))(W);
  run({ measures: W.SS_DATA || [] }).then(r => console.log(JSON.stringify(r))).catch(e => { console.error(e); process.exit(1); });
}
