// Collects steel / trade-defense headlines from public RSS feeds into news.json.
// Stores only: headline, link, publisher, date, category, language. No article text.
import { readFile, writeFile } from "node:fs/promises";
import { keepItem } from "./lib/sources.mjs";

const LOC = { tr: "hl=tr&gl=TR&ceid=TR:tr", de: "hl=de&gl=DE&ceid=DE:de", pl: "hl=pl&gl=PL&ceid=PL:pl", ru: "hl=ru&gl=RU&ceid=RU:ru", ja: "hl=ja&gl=JP&ceid=JP:ja", zh: "hl=zh-CN&gl=CN&ceid=CN:zh-Hans" };

function gn(q, lang) {
  const loc = LOC[lang] || "hl=en-US&gl=US&ceid=US:en";
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:7d")}&${loc}`;
}

export const FEEDS = [
  { id: "gn-trade-en", l: "en", url: gn('steel (anti-dumping OR antidumping OR countervailing OR safeguard OR "Section 232" OR tariff OR quota)', "en") },
  { id: "gn-price-en", l: "en", url: gn('steel (price OR prices OR HRC OR rebar OR scrap OR "iron ore")', "en") },
  { id: "gn-cbam-en", l: "en", url: gn('CBAM steel OR "carbon border" steel', "en") },
  { id: "gn-ind-en", l: "en", url: gn('steelmaker OR "steel industry" OR "steel production" OR "steel imports"', "en") },
  { id: "gn-ind-tr", l: "tr", url: gn("demir çelik", "tr") },
  { id: "gn-trade-tr", l: "tr", url: gn("çelik (damping OR ithalat OR tarife OR gümrük OR kota OR korunma)", "tr") },
  { id: "gn-price-tr", l: "tr", url: gn("çelik (hurda OR HRC OR inşaat demiri OR fiyat OR cevher)", "tr") },
  { id: "gn-cbam-tr", l: "tr", url: gn("CBAM çelik OR karbon sınır düzenlemesi çelik", "tr") },
  // Restricted to established outlets (Google News site: operator) so that good sources are always searched.
  { id: "gn-pro-en", l: "en", url: gn('steel (anti-dumping OR safeguard OR tariffs OR imports OR prices) (site:reuters.com OR site:steelorbis.com OR site:gmk.center OR site:eurometal.net OR site:bigmint.co OR site:fastmarkets.com OR site:spglobal.com OR site:mining.com OR site:recyclingtoday.com OR site:ft.com OR site:bloomberg.com)', "en") },
  { id: "gn-pro-tr", l: "tr", url: gn("çelik (damping OR ithalat OR tarife OR hurda OR ihracat) (site:aa.com.tr OR site:bloomberght.com OR site:dunya.com OR site:ekonomim.com OR site:hurriyet.com.tr OR site:haberturk.com OR site:trthaber.com OR site:sabah.com.tr)", "tr") },
  { id: "gn-trade-de", l: "de", url: gn("Stahl (Antidumping OR Schutzzölle OR Zölle OR Importe OR Schutzmaßnahmen OR CBAM)", "de") },
  { id: "gn-ind-de", l: "de", url: gn("Stahlindustrie OR Stahlpreise OR Rohstahl OR Walzstahl OR Stahlschrott", "de") },
  { id: "gn-trade-pl", l: "pl", url: gn("stal (antydumping OR cła OR import OR zabezpieczenie OR CBAM)", "pl") },
  { id: "gn-ind-pl", l: "pl", url: gn("hutnictwo OR ceny stali OR produkcja stali OR złom stalowy", "pl") },
  { id: "gn-trade-ru", l: "ru", url: gn("сталь (антидемпинговые OR пошлины OR квоты OR импорт OR CBAM)", "ru") },
  { id: "gn-ind-ru", l: "ru", url: gn("металлургия OR цены на сталь OR выплавка стали OR прокат OR металлолом", "ru") },
  { id: "gn-trade-ja", l: "ja", url: gn("鉄鋼 (アンチダンピング OR 関税 OR セーフガード OR 輸入 OR CBAM)", "ja") },
  { id: "gn-ind-ja", l: "ja", url: gn("鉄鋼 OR 粗鋼生産 OR 鋼材価格 OR 鉄スクラップ", "ja") },
  { id: "gn-trade-zh", l: "zh", url: gn("钢铁 (反倾销 OR 关税 OR 保障措施 OR 进口 OR 碳边境)", "zh") },
  { id: "gn-ind-zh", l: "zh", url: gn("钢铁 OR 粗钢产量 OR 钢材价格 OR 螺纹钢 OR 铁矿石 OR 废钢", "zh") },
  { id: "worldsteel", l: "en", url: "https://worldsteel.org/feed/", direct: "worldsteel" },
];

const RELEVANT = /steel|iron ore|\bhrc\b|rebar|scrap|cbam|carbon border|aluminium and steel|çelik|demir|hurda|cevher|inşaat demiri|nucor|arcelor|tata steel|posco|thyssen|baowu|cleveland-cliffs|erdemir|kardemir|habaş|çolakoğlu|stahl|roheisen|eisenerz|walzstahl|stali\b|stal\b|stalow|hutnic|złom|rudy żelaza|сталь|стали\b|стальн|металлург|чугун|металлопрокат|железн[а-я]* руд|металлолом|鉄鋼|製鉄|鋼材|粗鋼|高炉|電炉|钢铁|钢材|粗钢|螺纹钢|热轧|铁矿|废钢/i;
export function classify(t) {
  if (/anti-?dumping|countervailing|safeguard|section 232|tariff|duty|duties|quota|\btrq\b|trade remed|damping|gümrük vergisi|tarife|korunma önlem|kota|vergi|ithalat önlem|sanction|export ban|ihracat yasa|antidumping|schutzzoll|zoll|zölle|schutzmaßnahme|cło|cła|antydumping|zabezpiecz|пошлин|антидемпинг|квот|関税|アンチダンピング|セーフガード|关税|反倾销|保障措施|配额/i.test(t)) return "trade";
  if (/cbam|carbon border|carbon tax|emissions trading|\bets\b|karbon|co2-grenz|węglow|углерод|炭素|碳/i.test(t)) return "cbam";
  if (/price|prices|\bhrc\b|rebar|scrap|iron ore|futures|\$\/t|per tonne|fiyat|hurda|cevher|ton başına|preis|preise|cena|ceny|цен|価格|市況|价格|行情/i.test(t)) return "prices";
  return "industry";
}
const dec = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, "i")); return m ? dec(m[1]) : ""; };
export function parseRss(xml, feed) {
  const out = [];
  for (const m of xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)) {
    const x = m[1];
    let title = tag(x, "title"), link = tag(x, "link");
    let src = tag(x, "source") || feed.direct || "";
    if (src && title.endsWith(" - " + src)) title = title.slice(0, -(src.length + 3)).trim();
    else if (!feed.direct) { const i = title.lastIndexOf(" - "); if (i > 20) { src = src || title.slice(i + 3); title = title.slice(0, i).trim(); } }
    const dt = new Date(tag(x, "pubDate") || tag(x, "dc:date"));
    if (!title || !/^https:\/\//.test(link) || isNaN(dt) || !src) continue;
    out.push({ t: title, u: link, s: src, d: dt.toISOString(), l: feed.l, f: feed.id });
  }
  return out;
}
const key = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "").slice(0, 60);

async function mainSteel() {
  let prev = { items: [] };
  try { prev = JSON.parse(await readFile("news.json", "utf8")); } catch {}
  const got = []; let ok = 0;
  for (const f of FEEDS) {
    try {
      const r = await fetch(f.url, { headers: { "user-agent": "Mozilla/5.0 (TradeShield news bot; +https://github.com/karakasilgin/steelshield)" }, signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const items = parseRss(await r.text(), f); got.push(...items); ok++;
      console.log(f.id, items.length);
    } catch (e) { console.log("FAIL", f.id, String(e)); }
  }
  if (!ok) { console.log("all feeds failed; keeping previous news.json"); return; }
  const cutoff = Date.now() - 10 * 864e5, now = Date.now() + 36e5, seen = new Set(), items = [], perPub = {};
  for (const it of [...got, ...(prev.items || [])].sort((a, b) => new Date(b.d) - new Date(a.d))) {
    const t = Date.parse(it.d);
    if (t < cutoff || t > now || !RELEVANT.test(it.t) || !keepItem(it)) continue;
    const k = key(it.t); if (seen.has(k)) continue;
    if ((perPub[it.s] = (perPub[it.s] || 0) + 1) > 12) continue; // no single outlet dominates the list
    seen.add(k);
    items.push({ ...it, c: it.f === "worldsteel" ? "industry" : classify(it.t) });
  }
  const out = { updated: new Date().toISOString(), feeds: ok + "/" + FEEDS.length, items: items.slice(0, 160) };
  const old = JSON.stringify(prev.items || []);
  if (JSON.stringify(out.items) === old) { console.log("no change"); return; }
  await writeFile("news.json", JSON.stringify(out) + "\n");
  console.log("wrote", out.items.length, "items");
}

export const FEEDS_TX = [
  { id: "gn-tx-trade-tr", l: "tr", url: gn("tekstil (damping OR ithalat OR gümrük OR ihracat OR önlem OR vergi) iplik OR kumaş OR hazır giyim", "tr") },
  { id: "gn-tx-ind-tr", l: "tr", url: gn("hazır giyim OR tekstil sektörü OR konfeksiyon OR pamuk fiyatları OR iplik fiyatları", "tr") },
  { id: "gn-tx-trade-en", l: "en", url: gn('Turkey (textile OR apparel OR yarn OR fabric) (anti-dumping OR tariff OR exports OR imports OR duty)', "en") },
  { id: "gn-tx-ind-en", l: "en", url: gn('"Turkish textile" OR "Turkish apparel" OR "Türkiye textile" OR "Turkish garment"', "en") },
  { id: "gn-tx-de", l: "de", url: gn("Türkei Textil OR Bekleidung OR Garn OR Stoffe (Zoll OR Antidumping OR Export)", "de") },
];
export const RELEVANT_TX = /tekstil|hazır giyim|konfeksiyon|iplik|kumaş|pamuk|elyaf|polyester|dokuma|örme|textile|apparel|garment|clothing|yarn|fabric|cotton|fibre|fiber|knitwear|woven|spinning|Textil|Bekleidung|Garn|Stoff/i;
export function classifyTx(t) {
  if (/anti-?dumping|damping|tariff|duty|duties|quota|safeguard|gümrük|tarife|vergi|ithalat önlem|önlem|Zoll|Antidumping|sanction|cbam|carbon border|karbon/i.test(t)) return "trade";
  if (/price|prices|fiyat|cotton prices|pamuk|ihracat|export|exports|ihracatı|Export|demand|talep|sipariş|order/i.test(t)) return "market";
  return "industry";
}
async function mainSector(cfg) {
  let prev = { items: [] };
  try { prev = JSON.parse(await readFile(cfg.file, "utf8")); } catch {}
  const got = []; let ok = 0;
  for (const f of cfg.feeds) {
    try {
      const r = await fetch(f.url, { headers: { "user-agent": "Mozilla/5.0 (TradeShield news bot; +https://github.com/karakasilgin/steelshield)" }, signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const items = parseRss(await r.text(), f); got.push(...items); ok++; console.log(f.id, items.length);
    } catch (e) { console.log("FAIL", f.id, String(e)); }
  }
  if (!ok) { console.log("all feeds failed; keeping previous", cfg.file); return; }
  const cutoff = Date.now() - 14 * 864e5, now = Date.now() + 36e5, seen = new Set(), items = [], perPub = {}, drop = { rel: 0, pub: {} };
  for (const it of [...got, ...(prev.items || [])].sort((a, b) => new Date(b.d) - new Date(a.d))) {
    const t = Date.parse(it.d);
    if (t < cutoff || t > now) continue;
    if (!cfg.relevant.test(it.t)) { drop.rel++; continue; }
    if (!keepItem(it)) { drop.pub[it.s] = (drop.pub[it.s] || 0) + 1; continue; }
    const k = key(it.t); if (seen.has(k)) continue;
    if ((perPub[it.s] = (perPub[it.s] || 0) + 1) > 12) continue;
    seen.add(k); items.push({ ...it, c: cfg.classify(it.t) });
  }
  console.log(cfg.file, "dropped: not relevant", drop.rel, "| publisher not allow-listed (top):", JSON.stringify(Object.entries(drop.pub).sort((a, b) => b[1] - a[1]).slice(0, 15)));
  const out = { updated: new Date().toISOString(), feeds: ok + "/" + cfg.feeds.length, items: items.slice(0, 120) };
  if (JSON.stringify(out.items) === JSON.stringify(prev.items || [])) { console.log(cfg.file, "no change"); return; }
  await writeFile(cfg.file, JSON.stringify(out) + "\n");
  console.log("wrote", out.items.length, "items to", cfg.file);
}

async function mainTx() { return mainSector({ file: "news-textile.json", feeds: FEEDS_TX, relevant: RELEVANT_TX, classify: classifyTx }); }
async function mainTp() { return mainSector({ file: "news-transport.json", feeds: FEEDS_TP, relevant: RELEVANT_TP, classify: classifyTp }); }

export const FEEDS_TP = [
  { id: "gn-tp-rail-en", l: "en", url: gn('(railway OR "rolling stock" OR locomotive OR "high-speed rail" OR "electric train") (tariff OR "anti-dumping" OR subsidy OR tender OR sanctions OR "foreign subsidies" OR orders OR contract)', "en") },
  { id: "gn-tp-sea-en", l: "en", url: gn('(shipping OR shipbuilding OR shipyard OR "container line") ("EU ETS" OR FuelEU OR "port fees" OR IMO OR "Section 301" OR tariff OR "net-zero framework" OR newbuild)', "en") },
  { id: "gn-tp-air-en", l: "en", url: gn('(Airbus OR Boeing OR aircraft OR airline OR aviation) (tariff OR subsidy OR ReFuelEU OR SAF OR "EU ETS" OR CORSIA OR deliveries OR "trade deal")', "en") },
  { id: "gn-tp-rail-tr", l: "tr", url: gn("demiryolu OR \"raylı sistem\" OR vagon OR lokomotif OR \"yüksek hızlı tren\" OR TÜRASAŞ OR TCDD", "tr") },
  { id: "gn-tp-sea-tr", l: "tr", url: gn("gemi inşa OR tersane OR denizcilik OR armatör OR \"deniz taşımacılığı\" (ETS OR karbon OR ihracat OR sipariş OR vergi)", "tr") },
  { id: "gn-tp-air-tr", l: "tr", url: gn("havacılık OR THY OR \"uçak siparişi\" OR havayolu OR \"sürdürülebilir havacılık yakıtı\"", "tr") },
];
export const RELEVANT_TP = /\b(rail|railway|railways|railroad|trains?|locomotives?|rolling stock|wagons?|trams?|metro|ships?|shipping|shipbuilding|shipyards?|vessels?|maritime|tankers?|bunker|bunkering|IMO|FuelEU|EU ETS|ETS|aircraft|airlines?|aviation|Airbus|Boeing|flights?|SAF|ReFuelEU|CORSIA)\b|demiryol|raylı|vagon|lokomotif|\btrenler?\b|\btren\b|gemi|tersane|denizcilik|armatör|havacılık|uçak|havayolu|\bTHY\b/i;
export function classifyTp(t) {
  const mode = /\b(rail|railway|railways|railroad|trains?|locomotives?|rolling stock|wagons?|trams?|metro)\b|demiryol|raylı|vagon|lokomotif|\btrenler?\b|\btren\b|TÜRASAŞ|TCDD/i.test(t) ? "rail" : /\b(aircraft|airlines?|aviation|Airbus|Boeing|flights?|SAF|CORSIA|ReFuelEU)\b|uçak|havacılık|havayolu|\bTHY\b/i.test(t) ? "aviation" : "maritime";
  const kind = /anti-?dumping|damping|tariffs?|\bduty\b|duties|subsid|sanction|Section 301|port fees|tender|gümrük|tarife|vergi|ihale/i.test(t) ? "trade" : /\bETS\b|FuelEU|\bIMO\b|emissions?|carbon|net-zero|ReFuelEU|\bSAF\b|CORSIA|karbon|emisyon/i.test(t) ? "rules" : "market";
  return mode + "|" + kind;
}
async function main() { await mainSteel(); await mainTx(); await mainTp(); }
if (import.meta.url === `file://${process.argv[1]}`) main();
