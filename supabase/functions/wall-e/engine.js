// Wall-E yerel cevap motoru: harici yapay zeka servisi ve anahtar gerektirmez.
// Soruyu Turkce/Ingilizce cozumler (ulke, onlem turu, urun, HS kodu), SteelShield kayitlarinda arar
// ve yalnizca kayitlarda bulunan bilgiyle kaynakli cevap yazar. Bulamazsa bulamadigini soyler.
import { GLOSSARY } from "./glossary.js";

const TRM = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" };
export const norm = (s) => String(s == null ? "" : s).replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase().replace(/[çğıöşüâîû]/g, (c) => TRM[c]);
const rawTok = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);
export const stem = (t) => { if (/^\d+$/.test(t)) return t; let s = t.length > 5 ? t.slice(0, 5) : t; return s.endsWith("g") ? s.slice(0, -1) + "k" : s; };

const STOP = new Set(("ve ile bir bu su o icin ne nedir nasil mi mu mi hangi kac var yok olan den dan ten tan de da ya ye ki en daha gibi ama veya ise ben bana beni sen soyle anlat hakkinda lutfen bilgi ver verir misin musun misiniz bakar " +
  "the a an of in on for to is are was were what which how do does did about tell me please and or with any there current latest give show can you i my it its be has have been this that these those by at as").split(" ").map(stem));

// Turkce -> Ingilizce kavram genisletmesi (kayitlar Ingilizce yazili).
const EXPAND = { filmasin: ["wire", "rod"], sac: ["sheet"], levha: ["plate"], boru: ["pipe", "tube"], tel: ["wire"], kaplamali: ["coated"], kaplama: ["coated"], galvanizli: ["galvanized"], paslanmaz: ["stainless"], hurda: ["scrap"], kutuk: ["billet"], cevher: ["ore"], ithalat: ["import"], ihracat: ["export"], oran: ["rate"], vergi: ["duty"], gumruk: ["customs"], sicak: ["hot"], soguk: ["cold"], hadde: ["rolled"], haddelenmis: ["rolled"], celik: ["steel"], demir: ["iron"], teneke: ["tinplate"], profil: ["section"], kiris: ["beam"], insaat: ["rebar"] };
const EXPAND_S = {}; for (const k in EXPAND) EXPAND_S[stem(k)] = EXPAND[k].map(stem);

const DOMAIN = ["celik", "steel", "demir", "iron", "hrc", "crc", "hdg", "rebar", "hurda", "scrap", "damping", "dumping", "antidamping", "antidumping", "tarife", "tariff", "duty", "vergi", "gumruk", "wto", "dto", "gtip", "boru", "pipe", "tube", "cbam", "korunma", "safeguard", "quota", "kota", "slab", "billet", "bloom", "kutuk", "ore", "cevher", "kok", "coke", "alasim", "alloy", "galvaniz", "paslanmaz", "stainless", "filmasin", "wire", "sac", "sheet", "plate", "levha", "hadde", "rolled", "coil", "rulo", "bobin", "tinplate", "teneke", "furnace", "firin", "ocak", "bof", "eaf", "dri", "hbi", "pig", "pik", "ingot", "profil", "beam", "kiris", "nervurlu", "onlem", "measure", "sorusturma", "investigation", "dava", "section", "carbon", "karbon", "subsidy", "sovansiyon", "subvansiyon", "countervailing", "telafi", "kalite", "grade", "hs", "metalurji", "metallurgy", "melt", "dokum", "casting", "haddehane", "mill", "worldsteel", "ferro", "ferroalloy", "mangan", "krom", "chromium", "nikel", "nickel", "galvaniz"].map((w) => stem(norm(w)));
const DOMAIN_S = new Set(DOMAIN);

const CODES = {
  US: { en: ["united states", "usa", "america", "american"], tr: ["abd", "amerika", "amerikan", "birlesik devletler"], n: ["United States", "ABD"] },
  EU: { en: ["european union", "europe", "european", "eu"], tr: ["ab", "avrupa birligi", "avrupa"], n: ["European Union", "Avrupa Birliği"] },
  TR: { en: ["turkey", "turkiye", "turkish"], tr: ["turkiye", "turk"], n: ["Türkiye", "Türkiye"] },
  CN: { en: ["china", "chinese"], tr: ["cin", "cinli"], n: ["China", "Çin"] },
  IN: { en: ["india", "indian"], tr: ["hindistan", "hint"], n: ["India", "Hindistan"] },
  RU: { en: ["russia", "russian"], tr: ["rusya", "rus"], n: ["Russia", "Rusya"] },
  UA: { en: ["ukraine", "ukrainian"], tr: ["ukrayna"], n: ["Ukraine", "Ukrayna"] },
  JP: { en: ["japan", "japanese"], tr: ["japonya", "japon"], n: ["Japan", "Japonya"] },
  KR: { en: ["south korea", "korea", "korean"], tr: ["guney kore", "kore"], n: ["South Korea", "Güney Kore"] },
  TW: { en: ["taiwan"], tr: ["tayvan"], n: ["Taiwan", "Tayvan"] },
  VN: { en: ["vietnam"], tr: ["vietnam"], n: ["Vietnam", "Vietnam"] },
  ID: { en: ["indonesia"], tr: ["endonezya"], n: ["Indonesia", "Endonezya"] },
  BR: { en: ["brazil"], tr: ["brezilya"], n: ["Brazil", "Brezilya"] },
  EG: { en: ["egypt"], tr: ["misir"], n: ["Egypt", "Mısır"] },
  CA: { en: ["canada"], tr: ["kanada"], n: ["Canada", "Kanada"] },
  MX: { en: ["mexico"], tr: ["meksika"], n: ["Mexico", "Meksika"] },
  GB: { en: ["united kingdom", "britain", "british", "uk"], tr: ["ingiltere", "birlesik krallik"], n: ["United Kingdom", "Birleşik Krallık"] },
  DE: { en: ["germany"], tr: ["almanya"], n: ["Germany", "Almanya"] },
  IR: { en: ["iran"], tr: ["iran"], n: ["Iran", "İran"] },
  SA: { en: ["saudi arabia", "saudi"], tr: ["suudi arabistan", "suudi"], n: ["Saudi Arabia", "Suudi Arabistan"] },
  AE: { en: ["uae", "united arab emirates"], tr: ["bae", "birlesik arap emirlikleri"], n: ["UAE", "BAE"] },
  MY: { en: ["malaysia"], tr: ["malezya"], n: ["Malaysia", "Malezya"] },
  TH: { en: ["thailand"], tr: ["tayland"], n: ["Thailand", "Tayland"] },
  AU: { en: ["australia"], tr: ["avustralya"], n: ["Australia", "Avustralya"] },
  ZA: { en: ["south africa"], tr: ["guney afrika"], n: ["South Africa", "Güney Afrika"] },
  MA: { en: ["morocco"], tr: ["fas"], n: ["Morocco", "Fas"] },
  DZ: { en: ["algeria"], tr: ["cezayir"], n: ["Algeria", "Cezayir"] },
  PK: { en: ["pakistan"], tr: ["pakistan"], n: ["Pakistan", "Pakistan"] },
  BY: { en: ["belarus"], tr: ["belarus"], n: ["Belarus", "Belarus"] },
  KZ: { en: ["kazakhstan"], tr: ["kazakistan"], n: ["Kazakhstan", "Kazakistan"] },
};
const SUFF = new Set(["den", "dan", "ten", "tan", "ye", "ya", "e", "a", "nin", "nun", "in", "un", "li", "lu", "lı", "de", "da", "te", "ta", "si", "su", "i", "u", "s", "lari", "leri", "mn"]);

const TYPE_L = { ANTI_DUMPING: ["Anti-damping", "Anti-dumping"], CVD: ["Telafi edici vergi", "Countervailing duty"], SAFEGUARD: ["Korunma önlemi", "Safeguard"], SECTION_232: ["Section 232", "Section 232"], CBAM: ["CBAM", "CBAM"], EXPORT_RESTRICTION: ["İhracat kısıtı", "Export restriction"] };
const ST_L = { DEFINITIVE: ["kesin", "definitive"], PROVISIONAL: ["geçici", "provisional"], INITIATION: ["soruşturma açıldı", "investigation opened"], REVIEW: ["gözden geçirme", "under review"], EXPIRED: ["süresi doldu", "expired"] };
const ST_ORDER = { DEFINITIVE: 0, PROVISIONAL: 1, INITIATION: 2, REVIEW: 3, EXPIRED: 4 };

const clip = (s, n) => { const t = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const okUrl = (u) => /^https:\/\/[^\s()\[\]<>"]+$/.test(String(u || "")) ? u : "";
const lbl = (x, n) => clip(x, n).replace(/[\[\]()<>]/g, " ").replace(/\s+/g, " ").trim();

export function buildIndex({ measures = [], news = [], wto = [], countries = {} } = {}) {
  const ms = (measures || []).filter((m) => m && m.id != null);
  const names = {}; for (const c in CODES) names[c] = CODES[c].n; for (const c in countries) if (!names[c]) names[c] = [String(countries[c]), String(countries[c])];
  const docs = ms.map((m) => {
    const txt = [m.pn, m.cn, m.cat, m.type, (TYPE_L[m.type] || []).join(" "), m.imp, (m.tgt || []).join(" "), (m.hs || []).join(" "), m.sum, m.rt, m.ag].join(" ");
    const toks = rawTok(txt).map(stem).filter((t) => !STOP.has(t));
    const tf = new Map(); for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    return { m, tf, len: toks.length || 1 };
  });
  const df = new Map(); for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const avg = docs.reduce((a, d) => a + d.len, 0) / (docs.length || 1);
  const gl = GLOSSARY.map((g) => ({ g, kws: g.kw.map((k) => rawTok(k).map(stem).filter(Boolean)).filter((a) => a.length) }));
  const date = ms.reduce((a, m) => (m.upd && m.upd > a ? m.upd : a), "");
  return { ms, docs, df, avg, N: docs.length, gl, news: news || [], wto: wto || [], names, date };
}

export function analyze(text, idx) {
  const rawText = String(text || "");
  const toks = rawTok(rawText);
  const stems = toks.map(stem);
  const pad = " " + toks.join(" ") + " ";
  const has = (p) => toks.some((t) => t.startsWith(p));
  const hasT = (...w) => w.some((x) => toks.includes(x));
  const countries = [], roles = {};
  const EXPS = new Set(["den", "dan", "ten", "tan"]), IMPS = new Set(["ye", "ya", "e", "a", "nin", "nun", "in", "un"]);
  const setRole = (c, suf, prevTok, nextTok) => {
    const r = EXPS.has(suf) || ["from", "against"].includes(prevTok) || /(^| )(karsi|aleyhine)( |$)/.test(nextTok) ? "exp" : (["have", "has", "impose", "imposes", "apply", "applies", "s"].includes(suf) || ["have", "has", "impose", "imposes", "apply", "applies", "s"].includes(nextTok.split(" ")[0])) ? "imp" : (IMPS.has(suf) || ["to", "into", "on"].includes(prevTok) ? "imp" : "any");
    if (!roles[c] || roles[c] === "any") roles[c] = r;
  };
  const add = (c, suf = "", prevTok = "", nextTok = "") => { if (!countries.includes(c)) countries.push(c); setRole(c, suf, prevTok, nextTok); };
  for (const c in CODES) {
    for (const a of [...CODES[c].en, ...CODES[c].tr]) {
      const at = a.split(" ");
      if (at.length > 1) {
        for (let i = 0; i + at.length <= toks.length; i++) if (at.every((w, k) => toks[i + k] === w)) add(c, toks[i + at.length] || "", toks[i - 1] || "", toks.slice(i + at.length, i + at.length + 3).join(" "));
      } else {
        toks.forEach((t, i) => { if (t === a) add(c, toks[i + 1] || "", toks[i - 1] || "", toks.slice(i + 1, i + 4).join(" ")); else if (t.startsWith(a) && (SUFF.has(t.slice(a.length)) || (a.length >= 6 && t.startsWith(a)))) add(c, t.slice(a.length), toks[i - 1] || ""); });
      }
    }
  }
  if (/\bU\.?S\.?A?\b/.test(rawText)) add("US");
  if (/\bUK\b/.test(rawText)) add("GB");
  if (/\bEU\b/.test(rawText)) add("EU");
  const ALIASES = new Set(Object.values(CODES).flatMap((c) => [...c.en, ...c.tr]).flatMap((a) => a.split(" ")));
  const unknown = [...new Set([...rawText.matchAll(/\b(?:from|to|against|into|in)\s+([A-Z][a-z]{2,})\b/g), ...rawText.matchAll(/\b([A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,})['’](?:den|dan|ten|tan|ye|ya|nin|nın|nun|nün|in|un)\b/g)].map((x) => x[1]))]
    .filter((w) => { const n = norm(w); return !ALIASES.has(n) && !DOMAIN_S.has(stem(n)) && ![...ALIASES].some((a) => n.startsWith(a) && a.length >= 4) && !["section", "the", "chapter", "china", "europe", "asia", "africa"].includes(n); });
  const types = [];
  if (has("damping") || has("dumping") || has("antidamp") || has("antidump") || hasT("ad") || (hasT("anti") && (has("damp") || has("dump")))) types.push("ANTI_DUMPING");
  if (has("telafi") || has("counterv") || hasT("cvd") || has("subvan") || has("subsid")) types.push("CVD");
  if (has("korunma") || has("koruma") || has("safeguard")) types.push("SAFEGUARD");
  if (hasT("232")) types.push("SECTION_232");
  if (has("cbam") || ((has("karbon") || has("carbon")) && (has("sinir") || has("border")))) types.push("CBAM");
  if ((has("ihracat") || has("export")) && (has("kisit") || has("restrict") || has("yasak") || hasT("ban", "quota") || has("kota"))) types.push("EXPORT_RESTRICTION");
  const cats = [];
  if (has("hrc") || has("sicak") || hasT("hot")) cats.push("HRC");
  if (has("crc") || has("soguk") || hasT("cold")) cats.push("CRC");
  if (has("galva") || has("kaplam") || has("coated") || has("hdg") || has("zinc") || has("cinko")) cats.push("HDG");
  if (has("rebar") || has("nervur") || has("insaat")) cats.push("REBAR");
  if (has("boru") || has("pipe") || has("tube")) cats.push("PIPE_TUBE");
  if (has("paslanmaz") || has("stainless")) cats.push("STAINLESS");
  if (has("kiris") || has("beam") || has("profil") || (hasT("section") && !hasT("232"))) cats.push("SECTION_BEAM");
  const hs = [...rawText.matchAll(/\b(7[23]\d{2})(?:[.\s]?\d{2})?\b/g)].map((x) => x[1]);
  if (/\b(hs|gtip|chapter|bolum|fasil)\s*(72|73)\b/i.test(rawText)) hs.push(/(72|73)\b/.exec(rawText.replace(/.*(hs|gtip|chapter|bolum|fasil)\s*/i, ""))[1]);
  const defn = /\b(nedir|ne demek|ne anlama|anlami|tanimi|acikla|aciklar|anlat|what is|what are|what s|define|definition|meaning|explain|difference|fark)\b/.test(pad.trim()) || /(nedir|ne demek|anlamı)/i.test(rawText) || /\b(what is|what are|what's|define|explain|meaning of)\b/i.test(rawText);
  const wantsNews = has("haber") || hasT("news") || has("headline") || has("gelisme") || has("son dakika");
  const wantsCount = has("kac") || /\bhow many\b/.test(pad) || has("count") || has("sayi");
  const wantsList = has("hepsi") || has("tumu") || hasT("all", "list") || has("liste");
  const wantsWto = has("wto") || has("dto") || has("dava") || has("notif") || has("bildirim") || hasT("case", "cases");
  const wantsOld = has("expired") || has("sona er") || has("bitmis") || has("gecmis") || has("history") || has("eski");
  const greet = toks.length <= 4 && toks.some((t) => ["merhaba", "selam", "hello", "hi", "hey", "gunaydin", "iyi", "slm", "meraba"].includes(t)) && !countries.length;
  const thanks = toks.length <= 5 && toks.some((t) => t.startsWith("tesekk") || t.startsWith("sagol") || t.startsWith("thank") || t === "eyvallah");
  const help = (toks.length <= 7) && (has("yardim") || hasT("help") || /(ne yapabil|neler yapabil|what can you|neyi biliyor)/.test(pad));
  const who = /(kimsin|sen kimsin|adin ne|ne is yapar|who are you|what are you|your name)/.test(pad.replace(/^ | $/g, ""));
  const chat = toks.length <= 5 && (/(nasilsin|naber|nasil gidiyor|how are you|how s it going|how is it going|whats up|what s up)/.test(pad));
  const detail = /(detay|ayrinti|daha fazla|devam|details|detail|tell me more|more info|expand|full record)/.test(pad) || /\[?#\d{1,4}\]?/.test(rawText);
  const refIds = [...rawText.matchAll(/#(\d{1,4})/g)].map((x) => +x[1]);
  const domain = stems.some((s) => DOMAIN_S.has(s)) || types.length > 0 || cats.length > 0 || hs.length > 0;
  const qs = [];
  for (const s of stems) { if (STOP.has(s)) continue; qs.push(s); if (EXPAND_S[s]) qs.push(...EXPAND_S[s]); }
  return { unknown, who, chat, detail, refIds, toks, stems, qs, countries, roles, types, cats, hs, defn, wantsNews, wantsCount, wantsList, wantsWto, wantsOld, greet, thanks, help, domain };
}

function bm25(idx, doc, qs) {
  let s = 0; const k1 = 1.2, b = 0.75;
  for (const t of new Set(qs)) {
    const f = doc.tf.get(t); if (!f) continue;
    const n = idx.df.get(t) || 0, idf = Math.log(1 + (idx.N - n + 0.5) / (n + 0.5));
    s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * doc.len / (idx.avg || 1)));
  }
  return s;
}

export function searchMeasures(idx, q) {
  const consumed = new Set([...q.countries.flatMap((c) => [...CODES[c].en, ...CODES[c].tr].flatMap((a) => a.split(" ").map((x) => stem(x))))]);
  const lex = q.qs.filter((t) => !consumed.has(t) && !DOMAIN_S.has(t) || EXPAND_S[t]);
  const out = [];
  for (const d of idx.docs) {
    const m = d.m; let s = 0, struct = 0;
    for (const c of q.countries) {
      const r = (q.roles || {})[c] || "any", isImp = m.imp === c, inTgt = (m.tgt || []).includes(c), all = (m.tgt || []).includes("ALL") && !isImp;
      if (r === "exp") { if (inTgt) { s += 5; struct++; } else if (all) { s += 2; struct++; } else s -= 3; }
      else if (r === "imp") { if (isImp) { s += 5; struct++; } else s -= 3; }
      else { if (isImp || inTgt) { s += 4; struct++; } else if (all) { s += 0; } else s -= 3; }
    }
    if (q.types.length) { if (q.types.includes(m.type)) { s += 5; struct++; } else s -= 3; }
    if (q.cats.length) { if (q.cats.includes(m.cat)) { s += 4; struct++; } else if (m.cat === "MULTI") { s += 1.5; struct++; } else s -= 1; }
    if (q.hs.length) { if ((m.hs || []).some((h) => q.hs.some((x) => String(h).startsWith(x) || x.startsWith(String(h))))) { s += 4; struct++; } else s -= 1; }
    const lx = bm25(idx, d, lex); s += Math.min(lx, 6);
    if (m.st === "EXPIRED" && !q.wantsOld) s -= 3;
    out.push({ m, s, struct });
  }
  const need = q.countries.length + (q.types.length ? 1 : 0) + (q.hs.length ? 1 : 0) + (q.cats.length ? 1 : 0);
  // her belirtilen boyut (ulke, tur, HS, urun) tutmali; MULTI kategori urun icin gevsek sayilir
  return out.filter((x) => (need === 0 ? x.s >= 6 : x.s >= 3 && x.struct >= need))
    .sort((a, b) => b.s - a.s || (ST_ORDER[a.m.st] ?? 9) - (ST_ORDER[b.m.st] ?? 9) || String(b.m.upd).localeCompare(String(a.m.upd)));
}

export function searchGlossary(idx, q) {
  const set = new Set(q.stems);
  const res = [];
  for (const { g, kws } of idx.gl) {
    let best = 0;
    for (const k of kws) if (k.every((t) => set.has(t))) best = Math.max(best, k.length * 2 + (k.join("").length > 4 ? 1 : 0));
    if (best) res.push({ g, s: best * (g.w || 1) });
  }
  return res.sort((a, b) => b.s - a.s);
}

export function searchNews(idx, q) {
  const qs = q.qs.filter((t) => !DOMAIN_S.has(t) || q.qs.length < 3);
  const sig = [...new Set(q.qs)];
  const out = idx.news.map((n) => {
    const t = new Set(rawTok(n.headline).map(stem));
    let s = 0; for (const x of sig) if (t.has(x)) s += DOMAIN_S.has(x) ? 1 : 2;
    for (const c of q.countries) if (CODES[c].en.concat(CODES[c].tr).some((a) => a.split(" ").every((w) => t.has(stem(w))))) s += 2;
    return { n, s };
  }).filter((x) => x.s >= 3 || (q.wantsNews && x.s >= 1));
  return out.sort((a, b) => b.s - a.s || String(b.n.published).localeCompare(String(a.n.published)));
}

function nameMatch(idx, code, label) {
  const l = norm(label);
  const ns = [...(CODES[code] ? CODES[code].en : []), norm((idx.names[code] || [])[0] || "")].filter((x) => x && x.length > 2);
  return ns.some((n) => l.includes(n)) || (code === "KR" && l.includes("korea")) || (code === "EU" && l.includes("european"));
}

export function searchWto(idx, q) {
  if (!idx.wto.length) return null;
  const [c1, c2] = q.countries;
  let rows = idx.wto;
  if (c1 && c2) rows = rows.filter((r) => (nameMatch(idx, c1, r.reporter) && nameMatch(idx, c2, r.exporter)) || (nameMatch(idx, c2, r.reporter) && nameMatch(idx, c1, r.exporter)));
  else if (c1) rows = rows.filter((r) => nameMatch(idx, c1, r.reporter) || nameMatch(idx, c1, r.exporter));
  if (q.types.includes("ANTI_DUMPING") && !q.types.includes("CVD")) rows = rows.filter((r) => r.type === "AD");
  if (q.types.includes("CVD") && !q.types.includes("ANTI_DUMPING")) rows = rows.filter((r) => r.type === "CVD");
  return rows;
}

const L = {
  tr: {
    hi: "Merhaba! Ben Wall-E. SteelShield'in demir çelik ticaret önlemleri, DTÖ dava listesi, haberleri ve temel çelik bilgisi üzerinde arama yaparak cevap veriyorum. Bir yapay zekâ sohbet modeli değilim: yalnızca kayıtlarda bulduğumu yazarım, bulamadığımı uydurmam.",
    help: "Şunları sorabilirsiniz:\n- Bir ülke ve ürün için önlem: \"Çin'den HRC ithalatına anti-damping var mı?\"\n- Tür bazında: \"Section 232 oranı nedir?\", \"AB korunma önlemi\"\n- DTÖ kayıtları: \"Türkiye'nin Japonya'ya dava sayısı\"\n- Terimler: \"anti-damping nedir?\", \"BF-BOF ile EAF farkı\"\n- Son haberler: \"çelik haberleri\"",
    thanks: "Rica ederim. Başka bir önlem, ülke veya terim sorabilirsiniz.",
    out: "Ben yalnızca demir çelik ve çelik ticareti (önlemler, DTÖ davaları, GTİP 72/73, ürünler ve üretim) konularında yardımcı olabilirim. Örneğin: \"Çin'den HRC ithalatına anti-damping var mı?\" ya da \"anti-damping nedir?\" diye sorabilirsiniz.",
    none: "Bu soru için SteelShield kayıtlarında doğrulanmış bir sonuç bulamadım. Ülke, ürün (HRC, CRC, boru, inşaat demiri…) veya önlem türünü (anti-damping, korunma, Section 232, CBAM) belirterek tekrar sorabilirsiniz.",
    note: "_Kaynak: SteelShield kayıtları" , cnt: (n, t) => `**${n}** kayıt${t ? " (" + t + ")" : ""} bulundu.`,
    from: "Yürürlük", upd: "Güncelleme", prod: "Ürün", rate: "Oran", src: "Kaynak", sum: "Özet (kaynak metni İngilizce)", more: (n) => `${n} kayıt daha var; ülke, ürün veya tür belirterek daraltabilirsiniz.`,
    gen: "Genel bilgi (resmî kaynak değil)", rel: (n, t) => `SteelShield'de bu türde **${n}** önlem kaydı var (${t}).`, relAsk: "Ülke veya ürün belirterek sorarsanız ilgili kaydı gösteririm.",
    wto: (n, a, c, ex) => `DTÖ bildirim listesinde bu kriterlere uyan **${n}** kayıt var (anti-damping: ${a}, telafi edici: ${c}).`, wtoNone: "DTÖ bildirim listesinde bu kriterlere uyan kayıt bulamadım.", wtoGroups: "Ürün grupları", wtoDate: "Son yürürlük başlangıcı", news: "İlgili haberler (doğrulanmamış, kaynağı kontrol edin)",
    tot: (n, by, d) => `SteelShield'de toplam **${n}** önlem kaydı var (${by}). Son güncelleme: ${d || "—"}.`,
    noExact: "Bu ülke/ürün/tür kombinasyonu için SteelShield kayıtlarında doğrulanmış bir önlem bulamadım. Bu, önlem olmadığı anlamına gelmez; kayıtlarım kapsam dışı kalabilir, resmî kaynağı kontrol edin.", near: "Ülke koşulu olmadan en yakın kayıtlar:",
    unkNote: (w) => `Not: “${w}” ifadesini bir ülke olarak tanıyamadım, bu yüzden sonuçlar ona göre filtrelenmedi.`,
    foot: "Ticari karar vermeden önce resmî bildirimi doğrulayın.", unk: "—",
  },
  en: {
    hi: "Hi! I'm Wall-E. I answer by searching SteelShield's iron and steel trade-defense measures, WTO case list, news and basic steel knowledge. I'm not a generative chat model: I only report what the records contain and I don't make up what they don't.",
    help: "You can ask, for example:\n- Measures for a country and product: \"Is there anti-dumping on HRC from China?\"\n- By type: \"What is the Section 232 rate?\", \"EU safeguard\"\n- WTO records: \"Türkiye cases against Japan\"\n- Terms: \"what is anti-dumping?\", \"BF-BOF vs EAF\"\n- Latest news: \"steel news\"",
    thanks: "You're welcome. Ask about another measure, country or term any time.",
    out: "I can only help with iron and steel and steel trade topics (measures, WTO cases, HS 72/73, products and production). For example: \"Is there anti-dumping on HRC from China?\" or \"what is anti-dumping?\".",
    none: "I couldn't find a verified result for this in SteelShield's records. Try naming a country, a product (HRC, CRC, pipe, rebar…) or a measure type (anti-dumping, safeguard, Section 232, CBAM).",
    note: "_Source: SteelShield records", cnt: (n, t) => `Found **${n}** record(s)${t ? " (" + t + ")" : ""}.`,
    from: "In force", upd: "Updated", prod: "Product", rate: "Rate", src: "Source", sum: "Summary", more: (n) => `${n} more record(s); narrow by country, product or type.`,
    gen: "General knowledge (not an official source)", rel: (n, t) => `SteelShield holds **${n}** measure record(s) of this type (${t}).`, relAsk: "Name a country or product and I'll show the matching record.",
    wto: (n, a, c) => `The WTO notification list has **${n}** record(s) matching (anti-dumping: ${a}, countervailing: ${c}).`, wtoNone: "I found no matching records in the WTO notification list.", wtoGroups: "Product groups", wtoDate: "Latest in-force date", news: "Related news (unverified, check the source)",
    tot: (n, by, d) => `SteelShield holds **${n}** measure records (${by}). Last update: ${d || "—"}.`,
    noExact: "I found no verified measure in SteelShield for this country/product/type combination. That does not mean none exists; my records may not cover it, so check the official source.", near: "Closest records without the country condition:",
    unkNote: (w) => `Note: I did not recognise “${w}” as a country, so the results are not filtered by it.`,
    foot: "Confirm the official notice before any business decision.", unk: "—",
  },
};

const cname = (idx, c, lg) => { const n = idx.names[c]; return n ? (lg === "tr" ? n[1] : n[0]) : c; };
const dateOf = (d) => String(d || "").slice(0, 10);
const typeCounts = (list, lg) => { const c = {}; for (const m of list) c[m.type] = (c[m.type] || 0) + 1; return Object.entries(c).map(([k, v]) => `${(TYPE_L[k] || [k, k])[lg === "tr" ? 0 : 1]}: ${v}`).join(", "); };

function card(idx, m, lg, t) {
  const li = lg === "tr" ? 0 : 1;
  const tg = (m.tgt || []).includes("ALL") ? (lg === "tr" ? "tüm kaynaklar" : "all origins") : (m.tgt || []).map((c) => cname(idx, c, lg)).join(", ");
  const lines = [`**[#${m.id}] ${cname(idx, m.imp, lg)} → ${tg}** — ${(TYPE_L[m.type] || [m.type, m.type])[li]} (${(ST_L[m.st] || [m.st, m.st])[li]})`];
  if (m.pn) lines.push(`${t.prod}: ${clip(m.pn, 110)}${(m.hs || []).length ? " · HS " + m.hs.slice(0, 6).join(", ") : ""}`);
  if (m.rt) lines.push(`${t.rate}: ${clip(m.rt, 160)}`);
  const dts = [m.eff ? `${t.from}: ${dateOf(m.eff)}` : "", m.upd ? `${t.upd}: ${dateOf(m.upd)}` : ""].filter(Boolean).join(" · ");
  if (dts) lines.push(dts);
  if (m.sum) lines.push(`${t.sum}: ${clip(m.sum, 230)}`);
  const u = okUrl(m.url); if (u || m.ag) lines.push(`${t.src}: ${u ? `[${lbl(m.ag || (lg === "tr" ? "resmî kaynak" : "official source"), 70)}](${u})` : lbl(m.ag, 70)}`);
  return lines.join("\n");
}


const CAT_L = { HRC: ["sıcak haddelenmiş rulo (HRC)", "hot-rolled coil (HRC)"], CRC: ["soğuk haddelenmiş rulo (CRC)", "cold-rolled coil (CRC)"], HDG: ["galvanizli/kaplamalı çelik", "coated/galvanised steel"], REBAR: ["inşaat demiri", "rebar"], WIRE_ROD: ["filmaşin", "wire rod"], SECTION_BEAM: ["profil ve kirişler", "sections and beams"], PIPE_TUBE: ["boru", "pipes and tubes"], STAINLESS: ["paslanmaz çelik", "stainless steel"], SEMI_FINISHED: ["yarı mamul", "semi-finished steel"] };
const STARTERS = { tr: ["Çin'den HRC ithalatına anti-damping var mı?", "Section 232 nedir?", "BF-BOF ile EAF farkı nedir?", "Son çelik haberleri"], en: ["Is there anti-dumping on HRC from China?", "What is Section 232?", "BF-BOF vs EAF: what's the difference?", "Latest steel news"] };
const TERM_Q = { ANTI_DUMPING: ["Damping marjı nedir?", "What is a dumping margin?"], CVD: ["Telafi edici vergi nedir?", "What is a countervailing duty?"], SAFEGUARD: ["Korunma önlemi ne kadar sürer?", "How long does a safeguard last?"], SECTION_232: ["Section 232 nedir?", "What is Section 232?"], CBAM: ["CBAM nedir?", "What is CBAM?"], EXPORT_RESTRICTION: ["İhracat kısıtı nedir?", "What is an export restriction?"] };
const OTHER_T = { ANTI_DUMPING: ["SAFEGUARD", "CVD"], CVD: ["ANTI_DUMPING", "SAFEGUARD"], SAFEGUARD: ["ANTI_DUMPING", "SECTION_232"], SECTION_232: ["ANTI_DUMPING", "SAFEGUARD"], CBAM: ["SAFEGUARD", "ANTI_DUMPING"], EXPORT_RESTRICTION: ["ANTI_DUMPING"] };
const GL_Q = { antidumping: ["Anti-damping nedir?", "What is anti-dumping?"] };
function sugg(idx, lg, o) {
  const li = lg === "tr" ? 0 : 1, out = [], lq = norm(o.last || ""), add = (x) => { x = clip(x, 80); if (x && !out.includes(x) && norm(x) !== lq) out.push(x); };
  const tl = (k) => (TYPE_L[k] || [k, k])[li];
  const m = o.top;
  if (m) {
    add(lg === "tr" ? `#${m.id} detaylarını göster` : `Show details of #${m.id}`);
    const c = m.imp && cname(idx, m.imp, lg);
    for (const k of OTHER_T[m.type] || []) { if (c && !(o.types || []).includes(k) && idx.ms.some((x) => x.type === k && (x.imp === m.imp || (x.tgt || []).includes(m.imp)))) { add(lg === "tr" ? `${c} için ${tl(k)} kaydı var mı?` : `Is there a ${tl(k)} record involving ${c}?`); break; } }
    if (TERM_Q[m.type]) add(TERM_Q[m.type][li]);
    const cl = CAT_L[m.cat]; if (cl && !(o.cats || []).length) add(lg === "tr" ? `${cl[0]} için başka önlemler` : `Other measures on ${cl[1]}`);
    add(lg === "tr" ? "Son çelik haberleri" : "Latest steel news");
  }
  for (const g of o.terms || []) add(lg === "tr" ? `${g.tr[0]} nedir?` : `What is ${g.en[0]}?`);
  if (o.glType && TERM_Q[o.glType]) { const n = idx.ms.filter((x) => x.type === o.glType).length; if (n) add(lg === "tr" ? `${tl(o.glType)} kayıtlarını listele` : `List the ${tl(o.glType)} records`); }
  if (o.kind === "wto" || o.kind === "count") { add(lg === "tr" ? "Toplam kaç önlem kaydı var?" : "How many measure records are there in total?"); add(lg === "tr" ? "DTÖ anti-damping dava sayısı" : "WTO anti-dumping case count"); }
  if (o.kind === "noexact") { if ((o.types || []).length) add(lg === "tr" ? `${tl(o.types[0])} kayıtlarını listele` : `List the ${tl(o.types[0])} records`); add(lg === "tr" ? "Hangi ülkeler önlem uyguluyor?" : "Which countries impose measures?"); }
  if (out.length < 3 || ["greet", "help", "none", "out", "thanks", "chat", "who"].includes(o.kind)) for (const x of STARTERS[lg]) add(x);
  return out.slice(0, 4);
}
function detailCard(idx, m, lg, t) {
  const L = lg === "tr" ? { tl: "Zaman çizelgesi", ex: "Kapsam / oranlar", agency: "Kurum", hs: "GTİP", full: "Özet" } : { tl: "Timeline", ex: "Scope / rates", agency: "Agency", hs: "HS codes", full: "Summary" };
  const out = [card(idx, m, lg, t)];
  if ((m.hs || []).length > 6) out.push(`${L.hs}: ${m.hs.join(", ")}`);
  if (m.sum && String(m.sum).length > 230) out.push(`${L.full}: ${clip(m.sum, 900)}`);
  const ex = (m.ex || []).filter((e) => e && (e.n || e.o)); if (ex.length) out.push(`**${L.ex}** (${ex.length})\n` + ex.slice(0, 8).map((e) => `- ${lbl(e.n || e.o, 60)}${e.r != null && e.r !== "" ? " — " + lbl(String(e.r), 20) + (typeof e.r === "number" ? "%" : "") : ""}`).join("\n") + (ex.length > 8 ? "\n- …" : ""));
  const tl = (m.tl || []).filter((e) => e && e[0]); if (tl.length) out.push(`**${L.tl}**\n` + tl.slice(-6).map((e) => `- ${dateOf(e[0])} · ${clip(e[1], 160)}`).join("\n"));
  return out.join("\n\n");
}

export function pickLang(text, hint) {
  if (hint === "tr") return "tr"; if (hint === "en") return "en";
  const s = String(text || "");
  if (/[çğıöşüÇĞİÖŞÜ]/.test(s)) return "tr";
  const w = rawTok(s); const trw = ["nedir", "var", "mi", "mu", "icin", "ile", "ve", "bir", "kac", "hangi", "cin", "turkiye", "celik", "vergi", "onlem", "ithalat", "ihracat", "merhaba", "tesekkurler", "damping", "hurda", "demir"];
  return w.filter((x) => trw.includes(x)).length >= 1 ? "tr" : "en";
}

function answerCore(idx, messages, langHint) {
  const users = (messages || []).filter((m) => m.role === "user");
  const last = (users[users.length - 1] || {}).content || "";
  const lg = pickLang(last, langHint), t = L[lg], li = lg === "tr" ? 0 : 1;
  let q = analyze(last, idx);
  // kisa takip sorusu: onceki sorudan ulke/tur/urun bilgisini devral
  const prev = users.length > 1 ? analyze(users[users.length - 2].content, idx) : null;
  if (prev && q.toks.length <= 6 && !q.defn) {
    const inh = (k) => (q[k].length ? q[k] : prev[k]);
    const merged = { ...q, countries: inh("countries"), types: inh("types"), cats: inh("cats"), hs: inh("hs") };
    if (!q.domain && (prev.domain)) merged.domain = merged.countries.length || merged.types.length || merged.cats.length || merged.hs.length ? true : q.domain;
    if (merged.countries.length + merged.types.length + merged.cats.length + merged.hs.length > q.countries.length + q.types.length + q.cats.length + q.hs.length) q = merged;
  }
  const foot = `\n\n${t.note} · ${idx.date || "—"}_`;
  if (q.thanks) return { reply: t.thanks, kind: "thanks" };
  if (q.greet) return { reply: t.hi + "\n\n" + t.help, kind: "greet" };
  if (q.help) return { reply: t.hi + "\n\n" + t.help, kind: "help" };

  // 1) tanim sorulari -> sozluk
  const gl = searchGlossary(idx, q);
  if (q.defn && gl.length) return { reply: glossAnswer(idx, gl, lg, t, li), kind: "glossary" };

  const wantWto = q.wantsWto && !q.defn;
  // DTO kayitlari
  if (wantWto && idx.wto.length) {
    const rows = searchWto(idx, q);
    if (rows) {
      if (!rows.length) return { reply: t.wtoNone + "\n\n" + t.foot, kind: "wto" };
      const ad = rows.filter((r) => r.type === "AD").length, cv = rows.filter((r) => r.type === "CVD").length;
      const grp = {}; for (const r of rows) grp[r.product_group || "—"] = (grp[r.product_group || "—"] || 0) + 1;
      const top = Object.entries(grp).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} (${v})`).join(", ");
      const latest = rows.map((r) => r.in_force_from).filter(Boolean).sort().pop();
      return { reply: t.wto(rows.length, ad, cv) + `\n- ${t.wtoGroups}: ${top}` + (latest ? `\n- ${t.wtoDate}: ${dateOf(latest)}` : "") + "\n\n" + t.foot + `\n\n${t.note} (WTO)_`, kind: "wto" };
    }
  }

  // 2) onlem kayitlari
  const hits = q.domain ? searchMeasures(idx, q) : [];
  if (q.wantsCount && (q.domain)) {
    const pool = hits.length ? hits.map((h) => h.m) : (q.countries.length + q.types.length + q.cats.length + q.hs.length === 0 ? idx.ms : []);
    if (pool.length) return { reply: t.tot(pool.length, typeCounts(pool, lg), idx.date) + (hits.length ? "\n\n" + hits.slice(0, 3).map((h) => card(idx, h.m, lg, t)).join("\n\n") + foot : foot), kind: "count" };
  }
  if (hits.length) {
    const take = q.wantsList ? 6 : 3;
    const shown = hits.slice(0, take);
    let out = t.cnt(hits.length, typeCounts(hits.map((h) => h.m), lg)) + "\n\n" + shown.map((h) => card(idx, h.m, lg, t)).join("\n\n");
    if (hits.length > take) out += "\n\n" + t.more(hits.length - take);
    if (q.unknown && q.unknown.length) out += "\n\n" + t.unkNote(q.unknown.slice(0, 2).join(", "));
    out += "\n\n" + t.foot + foot;
    const nw = q.wantsNews ? searchNews(idx, q).slice(0, 3) : [];
    if (nw.length) out += "\n\n" + newsBlock(nw, t);
    return { reply: out, kind: "measures", ids: shown.map((h) => h.m.id) };
  }

  // 4) haberler
  if (q.wantsNews || (q.domain && !gl.length)) {
    const nw = searchNews(idx, q).slice(0, q.wantsNews ? 5 : 3);
    if (nw.length) return { reply: newsBlock(nw, t) + "\n\n" + t.foot, kind: "news" };
  }

  // 5) yapisal soru (ulke/tur/urun) ama tam eslesme yok -> acikca soyle, en yakin kayitlari goster
  if (q.domain && (q.countries.length || q.types.length || q.cats.length || q.hs.length) && !gl.some((x) => x.s >= 4 && q.defn)) {
    const near = (q.countries.length ? searchMeasures(idx, { ...q, countries: [], roles: {} }) : []).slice(0, 2);
    let out = t.noExact;
    if (near.length) out += "\n\n**" + t.near + "**\n\n" + near.map((h) => card(idx, h.m, lg, t)).join("\n\n");
    return { reply: out + "\n\n" + t.foot + foot, kind: "noexact" };
  }

  // 6) sozluk (tanim kalibi olmasa da guclu eslesme)
  if (gl.length && gl[0].s >= 4) return { reply: glossAnswer(idx, gl, lg, t, li), kind: "glossary" };

  // 7) kapsam disi / bulunamadi
  if (!q.domain && !gl.length) return { reply: t.out, kind: "out" };
  if (gl.length) return { reply: glossAnswer(idx, gl, lg, t, li), kind: "glossary" };
  return { reply: t.none, kind: "none" };
}

const SMALL = {
  tr: { who: "Ben Wall-E, SteelShield'in demir çelik asistanıyım. Önlem kayıtlarını, DTÖ listesini, haberleri ve çelik sözlüğünü tarayıp kaynaklı cevap veririm; bulamadığımı uydurmam.", chat: "İyiyim, teşekkürler. Demir çelik ticaret önlemleri, GTİP kodları ya da çelik terimleri hakkında ne öğrenmek istersiniz?", nodet: "Bu numaraya ait bir kayıt bulamadım. Önlem kartlarındaki [#numara] bağlantılarından birini yazabilirsiniz." },
  en: { who: "I'm Wall-E, SteelShield's iron and steel assistant. I search the measure records, the WTO list, news and a steel glossary and answer with sources. I don't make things up.", chat: "Doing well, thanks. What would you like to know about steel trade measures, HS codes or steel terms?", nodet: "I couldn't find a record with that number. Try one of the [#id] links from a measure card." },
};
export function answer(idx, messages, langHint) {
  const msgs = messages || [];
  const users = msgs.filter((m) => m.role === "user");
  const last = (users[users.length - 1] || {}).content || "";
  const lg = pickLang(last, langHint), t = L[lg];
  const q0 = analyze(last, idx);
  const lastAsst = [...msgs].reverse().find((m) => m.role === "assistant");
  const prevIds = lastAsst ? [...String(lastAsst.content).matchAll(/\[#(\d{1,4})\]/g)].map((x) => +x[1]) : [];
  const byId = (id) => idx.ms.find((m) => m.id === id);
  let res;
  if (q0.who && q0.toks.length <= 6) res = { reply: SMALL[lg].who + "\n\n" + t.help, kind: "who" };
  else if (q0.chat) res = { reply: SMALL[lg].chat, kind: "chat" };
  else if (q0.detail && (q0.refIds.length || (prevIds.length && q0.toks.length <= 8))) {
    const id = q0.refIds.length ? q0.refIds[0] : prevIds[0], m = byId(id);
    res = m ? { reply: detailCard(idx, m, lg, t) + `\n\n${t.note} · ${idx.date || "—"}_`, kind: "detail", ids: [id], top: m } : { reply: SMALL[lg].nodet, kind: "none" };
  } else res = answerCore(idx, msgs, langHint);
  const top = res.top || (res.ids && res.ids.length ? byId(res.ids[0]) : null);
  const q1 = q0;
  let terms = [], glType = null;
  if (res.kind === "glossary") { const gl = searchGlossary(idx, q1); if (gl.length) { glType = gl[0].g.m || null; terms = gl.slice(1, 3).filter((x) => x.s >= 3).map((x) => x.g).filter((g) => g[lg] && g[lg][0]).map((g) => ({ tr: g.tr, en: g.en })); } }
  res.suggestions = sugg(idx, lg, { last, kind: res.kind, top: res.kind === "detail" ? null : top, types: q1.types, cats: q1.cats, terms, glType });
  delete res.top;
  return res;
}

function newsBlock(nw, t) {
  return `**${t.news}**\n` + nw.map(({ n }) => `- ${dateOf(n.published)} · ${lbl(n.publisher, 30)} — ${okUrl(n.url) ? `[${lbl(n.headline, 150)}](${n.url})` : lbl(n.headline, 150)}`).join("\n");
}

function glossAnswer(idx, gl, lg, t, li) {
  const top = gl[0].g;
  let out = `**${top[lg][0]}**\n${top[lg][1]}\n\n_${t.gen}_`;
  if (top.m) {
    const list = idx.ms.filter((m) => m.type === top.m);
    if (list.length) out += `\n\n${t.rel(list.length, list.slice(0, 6).map((m) => `[#${m.id}]`).join(" ") + (list.length > 6 ? " …" : ""))} ${t.relAsk}`;
  }
  const more = gl.slice(1, 3).filter((x) => x.s >= 3).map((x) => x.g[lg][0]);
  if (more.length) out += `\n\n${lg === "tr" ? "İlgili terimler" : "Related terms"}: ${more.join(", ")}`;
  return out;
}
