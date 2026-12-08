// Izleme kurali eslestirme + e-posta ozeti. Mantik index.html icindeki ruleHit() ile BIREBIR aynidir.
export function ruleHit(r, m) {
  if (r.o && !(m.tgt.includes(r.o) || (m.tgt.includes("ALL") && !(m.excl || []).includes(r.o) && m.imp !== r.o))) return false;
  if (r.i && m.imp !== r.i) return false;
  if (r.p && m.cat !== r.p) return false;
  if (r.t && m.type !== r.t) return false;
  if (r.h && !m.hs.some(h => h.replace(".", "").startsWith(r.h) || r.h.startsWith(h.replace(".", "")))) return false;
  return true;
}
export const daysSince = (d, now = Date.now()) => d ? Math.floor((now - new Date(d + "T00:00:00Z")) / 864e5) : 9999;

// watches: [{id,user_id,name,o,i,p,h,t,active}] ; measures: data.js kayitlari
export function matchAll(watches, measures, now = Date.now()) {
  const out = [];
  for (const w of watches) {
    if (!w.active) continue;
    for (const m of measures) {
      if (daysSince(m.upd, now) > 60 || !ruleHit(w, m)) continue;
      const last = (m.tl && m.tl.length) ? m.tl[m.tl.length - 1][1] : m.cn;
      out.push({ user_id: w.user_id, ref: `${w.id}-${m.id}-${m.upd}`, title: `${last} — ${m.pn}`.slice(0, 300),
        url: /^https:\/\//.test(m.url || "") ? m.url : null, measure_id: String(m.id), rule: w.name });
    }
  }
  return out;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function digestEmail(items, site) {
  const shown = items.slice(0, 10), more = items.length - shown.length;
  const subject = items.length === 1 ? `SteelShield: ${items[0].title.slice(0, 80)}` : `SteelShield: ${items.length} yeni uyarı`;
  const li = shown.map(i => `<li><b>${esc(i.title)}</b><br><small>Kural: ${esc(i.rule || "")}${i.url ? ` · <a href="${esc(i.url)}">Resmî kaynak</a>` : ""}</small></li>`).join("");
  const html = `<div style="font-family:system-ui,sans-serif;max-width:560px"><h2 style="margin:0 0 8px">SteelShield uyarıları</h2><ul style="padding-left:18px">${li}</ul>${more > 0 ? `<p>… ve ${more} uyarı daha.</p>` : ""}<p><a href="${esc(site)}#alerts">Bildirim merkezini aç</a><br><small>E-posta almak istemiyorsanız sitedeki Hesap kartından kapatabilirsiniz.</small></p></div>`;
  const text = shown.map(i => `- ${i.title}${i.url ? " " + i.url : ""}`).join("\n") + (more > 0 ? `\n… ve ${more} uyarı daha.` : "") + `\n\nBildirim merkezi: ${site}#alerts`;
  return { subject, html, text };
}
