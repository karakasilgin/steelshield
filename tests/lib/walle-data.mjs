import fs from "node:fs";
export function realData() {
  const w = {}; new Function("window", fs.readFileSync("data.js", "utf8"))(w);
  const arch = JSON.parse(fs.readFileSync("exports/news-archive.json", "utf8"));
  const news = arch.map(x => ({ headline: x.t, url: x.u, publisher: x.s, published: x.d })).sort((a, b) => b.published.localeCompare(a.published)).slice(0, 160);
  const csv = fs.readFileSync("exports/csv/wto-cases.csv", "utf8").trim().split("\n").slice(1);
  const parse = (l) => { const o = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { o.push(cur); cur = ""; } else cur += ch; } o.push(cur); return o; };
  const wto = csv.map(parse).map(c => ({ type: c[0], reporter: c[1], exporter: c[2], product_group: c[3], in_force_from: c[4] || null }));
  return { measures: w.SS_DATA, news, wto, countries: w.SS_COUNTRIES };
}
