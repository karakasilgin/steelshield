// Action basarisiz olursa: health satirini ok=false yapar (en iyi caba).
const URL_ = (process.env.SUPABASE_URL || "https://czxfvpoatuvqmxboqdtp.supabase.co").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY;
if (!KEY) process.exit(0);
try {
  await fetch(`${URL_}/rest/v1/health?on_conflict=job`, { method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify([{ job: process.env.JOB || "hourly", ok: false, finished_at: new Date().toISOString(),
      detail: { run: process.env.RUN_URL || null } }]) });
} catch (e) { console.log("health yazilamadi", String(e)); }
