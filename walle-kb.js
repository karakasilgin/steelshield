/* Wall-E knowledge engine. Runs in the browser, no key, no model: it indexes every record TradeShield holds
   (steel, textile and transport measures, Türkiye exposure records, outlooks, reports, news, glossary) and answers from them,
   with sources. It returns null when nothing matches well, so the caller can say so instead of guessing. */
(function (root) {
  const norm = (q) => String(q).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ı/g, "i").replace(/['’]\w+/g, "").replace(/[^a-z0-9\s.%']/g, " ").replace(/\s+/g, " ").trim();
  const SYN = {
    damping: "dump", dumping: "dump", damp: "dump", celik: "steel", demir: "iron", kota: "quota", kotasi: "quota", kotalar: "quota", tarife: "tariff", tarifesi: "tariff", tariffs: "tariff",
    vergi: "duty", vergisi: "duty", duties: "duty", gumruk: "duty", customs: "duty", tekstil: "textile", tekstiller: "textile", iplik: "yarn", iplikler: "yarn", kumas: "fabric", kumaslar: "fabric",
    giyim: "apparel", konfeksiyon: "apparel", garment: "apparel", gemi: "ship", gemiler: "ship", gemisi: "ship", gemiyi: "ship", vessel: "ship", denizcilik: "maritime", deniz: "maritime", shipping: "maritime",
    havacilik: "aviation", havayolu: "aviation", airline: "aviation", ucak: "aircraft", demiryolu: "rail", demiryollari: "rail", tren: "rail", train: "rail", railway: "rail", ihracat: "export", ihrac: "export", exports: "export",
    ithalat: "import", imports: "import", karbon: "carbon", emisyon: "emission", emissions: "emission", onlem: "measure", onlemler: "measure", measures: "measure", haber: "news", haberler: "news", headline: "news",
    rapor: "report", raporlar: "report", reports: "report", tahmin: "forecast", tahminler: "forecast", outlook: "forecast", gorunum: "forecast", buyume: "growth", oran: "rate", orani: "rate", rates: "rate",
    tarih: "date", tarihi: "date", kaynak: "source", kaynaklar: "source", durum: "status", durumu: "status", turkey: "turkiye", turk: "turkiye", turkish: "turkiye", abd: "us", usa: "us", america: "us", united: "us",
    ab: "eu", avrupa: "eu", europe: "eu", european: "eu", cin: "china", chinese: "china", hindistan: "india", rusya: "russia", ukrayna: "ukraine", kore: "korea", japonya: "japan", mensei: "origin",
    sektor: "sector", sektorler: "sector", hesap: "calculate", hesapla: "calculate", hesaplama: "calculate", maliyet: "cost", fiyat: "price", kural: "regulation", kurallar: "regulation", duzenleme: "regulation", duzenlemeler: "regulation",
    yururluk: "force", korunma: "safeguard", sinir: "border", mekanizmasi: "mechanism", sertifika: "certificate", uretim: "production", uretici: "producer", pamuk: "cotton", hurda: "scrap", yuksek: "high", firin: "furnace",
    liman: "port", ucret: "fee", ucretler: "fee", yakit: "fuel", pazar: "market", piyasa: "market", siparis: "order", kutuphane: "library", yayin: "publication", yayinlar: "publication", produce: "production", produced: "production", producing: "production", output: "production", uretti: "production", uretildi: "production", buy: "buy", buyable: "buy", purchase: "buy", satin: "buy", ek: "additional", ilave: "additional", extra: "additional", ihracati: "export", ithali: "import", ithalati: "import"
  };
  const STOP = new Set(("ne nedir nasil ve ile icin bir bu su mi mu da de ki var hakkinda bilgi ver soyle anlat bana bize peki olan olarak gibi kadar en cok daha hangi kac nelerdir neler midir mudur misin musun lutfen " +
    "much how zaman when where who why will would could should may many long basliyor baslar baslayacak start starts begin uyguladigi uygulanan uygulanir uygular uygulayan apply applies applied imposed var yok kim kimdir the a an of in on for to is are was were what which how do does did me tell about give please and or with by from at as it its this that there any can you i my we our show info information now currently current have has be been").split(" "));
  const GENS = new Set();
  const GEN = new Set(["steel", "iron", "textile", "apparel", "ship", "maritime", "rail", "aviation", "aircraft", "turkiye", "eu", "us", "china", "india", "export", "import", "trade", "sector", "measure", "duty", "price", "market", "news", "report", "rate", "source", "date", "status", "regulation", "cost", "forecast", "growth", "tariff", "quota", "calculate"]);
  const stem = (t) => (t === "production" ? "prodn" : /^products?$/.test(t) ? "prodt" : t === "ministry" ? "minis" : t === "minister" ? "minr" : t.length >= 5 ? t.slice(0, 4) : t);
  for (const g of [...GEN]) GENS.add(stem(g));
  const canon = (t) => { if (SYN[t]) return SYN[t]; for (const k in SYN) if (k.length >= 5 && t.length > k.length && t.startsWith(k)) return SYN[k]; return t; };
  const PHR = [[/hot rolled|sicak haddelenmis|sicak hadde/g, "hrc"], [/cold rolled|soguk haddelenmis|soguk hadde/g, "crc"], [/galvaniz\w*|galvanized|galvanised|boyali|kaplamali/g, "coated"], [/insaat demiri|reinforcing bar\w*|betonarme/g, "rebar"], [/filmasin/g, "wire rod"], [/paslanmaz/g, "stainless"], [/yassi celik/g, "flat steel"], [/dis ticaret/g, "trade"]];
  const phr = (n) => { for (const [re, to] of PHR) n = n.replace(re, to); return n; };
  const toks = (q) => phr(norm(q)).split(" ").filter((t) => t && !STOP.has(t) && !/^[.%']+$/.test(t)).map(canon).map(stem);
  const SECW = { steel: /\b(steel|celik|iron|demir|hrc|rebar|inşaat demiri|insaat demiri|wire rod|slab|billet|eaf|bof|scrap|hurda|worldsteel)\b/, tx: /\b(textile|tekstil|yarn|iplik|fabric|kumas|apparel|garment|giyim|konfeksiyon|polyester|cotton|pamuk|fibre|fiber|elyaf)\b/, tp: /\b(rail|demiryolu|tren|train|ship|gemi|maritime|denizcilik|shipping|aviation|havacilik|airline|ucak|aircraft|port|liman|vessel|railway|shipbuilding|tersane|thy)\b/ };
  const SECN = { steel: ["Iron & steel", "Demir çelik"], tx: ["Textile and apparel", "Tekstil ve hazır giyim"], tp: ["Transport (rail, sea, air)", "Ulaşım (demiryolu, deniz, hava)"] };
  const A = (x) => (Array.isArray(x) ? x : []);

  function build(S) {
    const cn = S.cn || ((c) => c), L = S.labels || {}, docs = [];
    const add = (d) => { d.kwn = A(d.kw).map(norm).filter(Boolean); d.tt = new Set(toks(d.title)); d.kt = new Set(toks(d.kwn.join(" "))); const m = new Map(); for (const t of toks(d.body || "")) m.set(t, (m.get(t) || 0) + 1); d.bt = m; d.tn = norm(d.title); docs.push(d); };
    for (const m of A(S.steel)) add({ id: "S" + m.id, kind: "steel", sec: "steel", raw: m, title: `${m.pn} (${cn(m.imp)}, ${(L.types || {})[m.type] || m.type})`,
      kw: [cn(m.imp), ...A(m.tgt).map(cn), (L.types || {})[m.type] || m.type, m.cat, (L.cats || {})[m.cat] || "", ...A(m.hs).map((h) => "hs " + h), m.cn, m.ag], body: [m.sum, m.rt, m.ag, ...A(m.ex).map((e) => e.n + " " + (e.r != null ? e.r + "%" : ""))].join(" ") });
    for (const [key, list, sec] of [["tx", S.tx, "tx"], ["tp", S.tp, "tp"]])
      for (const m of A(list)) add({ id: m.id, kind: key, sec, raw: m, title: `${m.pn} ${m.pt || ""}`, kw: [m.id, ...A(m.tgt).map(cn), m.imp ? cn(m.imp) : "", m.type, m.mode || "", m.notice || ""], body: [m.sum, m.sumTr, m.rate, m.notice].join(" ") });
    for (const r of A(S.xp)) add({ id: r.id, kind: "xp", sec: r.sec, raw: r, title: `${r.en} ${r.tr}`, kw: String(r.kw || "").split("|").concat([r.id]), body: [r.sum, r.sumTr, ...A(r.facts).map((f) => f[0] + " " + f[2])].join(" ") });
    for (const [i, m] of A(S.macro).entries()) add({ id: "MC" + i, kind: "macro", sec: "gen", raw: m, title: `${m.b} ${m.en} ${m.tr}`, kw: [m.b, "outlook", "forecast", "growth", "gdp", "buyume", "tahmin", "turkiye"], body: A(m.v).map((v) => v[0] + " " + v[2]).join(" ") });
    for (const g of A(S.gloss)) add({ id: "G:" + g.id, kind: "gloss", sec: g.sec || "steel", raw: g, title: `${g.en[0]} ${g.tr[0]}`, kw: g.kw, body: g.en[1] + " " + g.tr[1] });
    for (const x of A(S.lib)) add({ id: "L:" + x.u, kind: "lib", sec: A(x.sec)[0] || "gen", raw: x, title: x.t, kw: [x.b], body: x.b });
    for (const sec of ["steel", "tx", "tp"]) for (const x of A((S.news || {})[sec])) add({ id: "N:" + x.u, kind: "news", sec, raw: x, title: x.t, kw: [x.s || ""], body: "" });
    const df = new Map(); for (const d of docs) { const u = new Set([...d.tt, ...d.kt, ...d.bt.keys()]); for (const t of u) df.set(t, (df.get(t) || 0) + 1); }
    const byId = new Map(docs.map((d) => [d.id, d])); const N = docs.length;
    return { docs, df, N, byId, src: S, idf: (t) => Math.log(1 + N / (df.get(t) || 0.5)) };
  }

  function rank(ix, q, o) {
    const qt = [...new Set(toks(q))]; if (!qt.length) return [];
    
    const nq = " " + phr(norm(q)) + " ", tot = qt.reduce((s, t) => s + ix.idf(t), 0) || 1, out = [];
    const sc = o.qsec; const kw = o.kindW || {};
    for (const d of ix.docs) {
      let s = 0, hit = 0, sp = 0;
      for (const t of qt) {
        const i = ix.idf(t); let v = 0;
        if (d.tt.has(t)) v = 3; else if (d.kt.has(t)) v = 2.2; else if (d.bt.has(t)) v = Math.min(1.5, 0.5 + 0.4 * Math.log(d.bt.get(t) + 1));
        if (v) { s += i * v; hit += i; if (!GEN.has(t) && !GENS.has(t) && !/^\d{4}$/.test(t)) sp += i; }
      }
      if (!hit) continue;
      for (const p of d.kwn) if (p.length >= 4 && nq.includes(" " + p + " ") && (p.includes(" ") || p.length >= 5)) { s += 4; break; }
      const cov = hit / tot; s *= 0.4 + 0.6 * cov;
      if (d.kind !== "news" && d.tn.length > 6 && nq.includes(d.tn)) s += 6;
      s *= kw[d.kind] != null ? kw[d.kind] : 1;
      if (d.kind === "steel" || d.kind === "tx" || d.kind === "tp") { const c = ix.src.cn || ((x) => x); const AL = { US: ["us", "usa", "abd"], GB: ["uk"], EU: ["eu", "ab"], TR: ["turkey", "turk"] }; const nm = [d.raw.imp].concat(A(d.raw.tgt)).filter((x) => x && x !== "ALL").flatMap((x) => [norm(c(x))].concat(AL[x] || [])); if (nm.some((x) => x.length > 1 && (nq.includes(" " + x + " ") || false))) s *= 1.25; }
      if (d.kind === "xp" && /\b(turkiye|turkey|turkish|turk)\b/.test(nq)) s *= 1.35;
      if (sc && d.sec !== "gen" && d.sec !== sc) s *= 0.45; else if (o.sector && o.sector !== "hub" && d.sec === o.sector) s *= 1.12;
      out.push({ d, s, cov, sp });
    }
    return out.sort((a, b) => b.s - a.s);
  }

  const fmtDate = (x) => String(x || "").slice(0, 10);
  function renderDoc(ix, d, L, full) {
    const t = (e, r) => (L === "tr" ? r : e), tg = (a) => A(a).map(ix.src.cn || ((c) => c)).join(", ");
    const lb = ix.src.labels || {}, r = d.raw, out = [];
    const link = (n, u) => `[${String(n).replace(/[\[\]]/g, "")}](${u})`;
    if (d.kind === "steel") {
      out.push(`**${r.pn}** (${(ix.src.cn || ((c) => c))(r.imp)}, ${(lb.types || {})[r.type] || r.type})`);
      out.push(`- ${t("Status", "Durum")}: ${(lb.st || {})[r.st] || r.st}${r.eff ? " · " + t("effective", "yürürlük") + " " + fmtDate(r.eff) : ""}${r.exp ? " · " + t("expires", "bitiş") + " " + fmtDate(r.exp) : ""}`);
      if (r.rt) out.push(`- ${t("Rate", "Oran")}: ${r.rt}`);
      if (A(r.tgt).length && r.tgt[0] !== "ALL") out.push(`- ${t("Origins", "Menşe")}: ${tg(r.tgt)}`); else if (A(r.tgt)[0] === "ALL") out.push(`- ${t("Origins", "Menşe")}: ${t("all origins", "tüm menşeler")}`);
      if (full && A(r.ex).length) out.push(`- ${t("By origin", "Menşeye göre")}: ` + r.ex.slice(0, 8).map((e) => `${e.n}${e.r != null ? " " + e.r + "%" : ""}`).join("; "));
      out.push(`- ${r.sum}`);
      if (r.url) out.push(`- ${t("Source", "Kaynak")}: ${link(r.ag || r.url, r.url)}`);
    } else if (d.kind === "tx" || d.kind === "tp") {
      const st = (lb.txst || {})[r.st]; out.push(`**${r.id} · ${L === "tr" ? r.pt : r.pn}**`);
      out.push(`- ${t("Status", "Durum")}: ${st ? st[L === "tr" ? 1 : 0] : r.st}${r.eff ? " (" + r.eff + ")" : ""}`);
      if (A(r.tgt).length) out.push(`- ${t("Origins", "Menşe")}: ${tg(r.tgt)}`);
      if (r.imp) out.push(`- ${t("Applied by", "Uygulayan")}: ${(ix.src.cn || ((c) => c))(r.imp)}`);
      if (r.rate) out.push(`- ${t("Rate", "Oran")}: ${r.rate}`);
      out.push(`- ${L === "tr" ? r.sumTr || r.sum : r.sum}`);
      if (A(r.srcs).length) out.push(`- ${t("Source", "Kaynak")}: ` + r.srcs.slice(0, 2).map((s) => link(s.n, s.u)).join(", "));
      if (d.kind === "tx") out.push(t("_Records come from published reports; check the Resmi Gazete notice._", "_Kayıtlar yayımlanmış haberlerden alınmıştır; Resmî Gazete metniyle doğrulayın._"));
    } else if (d.kind === "xp") {
      out.push(`**${L === "tr" ? r.tr : r.en}**`, L === "tr" ? r.sumTr : r.sum);
      for (const f of r.facts.slice(0, full ? 8 : 5)) out.push(`- ${L === "tr" ? f[1] : f[0]}: ${f[2]}`);
      out.push(`- ${t("Source", "Kaynak")}: ` + r.srcs.slice(0, 3).map(([n, u]) => link(n, u.replace(/ /g, "%20"))).join(", "));
      if (r.ver === "press") out.push(t("_Press or secondary source: check the official text._", "_Basın veya ikincil kaynak: resmî metinle doğrulayın._"));
    } else if (d.kind === "macro") {
      out.push(`**${r.b} · ${L === "tr" ? r.tr : r.en}**`); for (const v of r.v) out.push(`- ${L === "tr" ? v[1] : v[0]}: ${v[2]}`); out.push(`- ${t("Source", "Kaynak")}: ${link(r.n, r.u)}`);
    } else if (d.kind === "gloss") {
      const g = r, e = L === "tr" ? g.tr : g.en; out.push(`**${e[0]}**`, e[1]);
      const rel = A(g.rel).map((i) => ix.byId.get(i)).filter(Boolean); if (g.m) for (const x of ix.docs.filter((z) => z.kind === "steel" && z.raw.type === g.m && z.raw.st !== "EXPIRED").slice(0, 3)) rel.push(x);
      if (rel.length) out.push(`- ${t("Related records", "İlgili kayıtlar")}: ` + rel.slice(0, 4).map((x) => x.kind === "steel" ? x.raw.pn + " (" + (ix.src.cn || ((c) => c))(x.raw.imp) + ")" : x.kind === "xp" ? (L === "tr" ? x.raw.tr : x.raw.en) : (L === "tr" ? x.raw.pt : x.raw.pn)).join("; "));
      out.push(t("_General explanation, not an official text._", "_Genel açıklama, resmî metin değildir._"));
    } else if (d.kind === "lib") out.push(`- ${link(r.t, r.u)} (${r.b}, ${fmtDate(r.d)})`);
    else if (d.kind === "news") out.push(`- ${link(r.t, r.u)} (${r.s || ""}, ${fmtDate(r.d)})`);
    return out.join("\n");
  }
  const titleOf = (d, L) => d.kind === "steel" ? d.raw.pn : d.kind === "xp" ? (L === "tr" ? d.raw.tr : d.raw.en) : d.kind === "gloss" ? (L === "tr" ? d.raw.tr[0] : d.raw.en[0]) : d.kind === "macro" ? d.raw.b + " " + (L === "tr" ? d.raw.tr : d.raw.en) : d.kind === "tx" || d.kind === "tp" ? (L === "tr" ? d.raw.pt : d.raw.pn) : d.raw.t;

  /* yarn count conversion and three simple exposure calculations, on numbers the person types */
  const toTex = { ne: (v) => 590.5 / v, nm: (v) => 1000 / v, tex: (v) => v, den: (v) => v / 9 }, fromTex = { ne: (x) => 590.5 / x, nm: (x) => 1000 / x, tex: (x) => x, den: (x) => x * 9 };
  const UN = { ne: "Ne", nm: "Nm", tex: "Tex", den: "denier" };
  const CBAM = { c: 1.2111, p: 82.32 };
  const num = (s) => { s = String(s).replace(/\s/g, ""); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ""); else s = s.replace(",", "."); return parseFloat(s); };
  const f0 = (x) => Math.round(x).toLocaleString("en-US"), f2 = (x) => (Math.round(x * 100) / 100).toLocaleString("en-US");
  function calc(text, L) {
    const n = norm(text), t = (e, r) => (L === "tr" ? r : e);
    const u = n.match(/(\d+(?:[.,]\d+)?)\s*(ne|nm|tex|denier|denye|den)\b/);
    if (u && /\b(tex|ne|nm|denier|denye|den|cevir|convert|kac|to|in|into)\b/.test(n.replace(u[0], ""))) {
      const from = u[2].startsWith("den") ? "den" : u[2], v = num(u[1]); if (!(v > 0)) return null;
      const rest = n.slice(n.indexOf(u[0]) + u[0].length), tm = rest.match(/\b(tex|ne|nm|denier|denye|den)\b/), only = tm ? [tm[1].startsWith("den") ? "den" : tm[1]] : Object.keys(UN).filter((k) => k !== from);
      const x = toTex[from](v); return { reply: `**${t("Yarn count conversion", "İplik numarası dönüşümü")}**\n` + only.map((k) => `- ${v} ${UN[from]} = ${f2(fromTex[k](x))} ${UN[k]}`).join("\n") + `\n- ${t("Formula: Tex = 590.5 / Ne, Nm = 1000 / Tex, denier = 9 x Tex.", "Formül: Tex = 590,5 / Ne, Nm = 1000 / Tex, denye = 9 x Tex.")}` };
    }
    const q = n.match(/(\d+(?:[.,]\d+)*)\s*(k|bin|thousand|m|milyon|million)?\s*(tons?|tonnes?|ton|t|mt|usd|dolar|dollars?|eur|euro|\$)?/g);
    const first = (re) => { const m = n.match(re); return m ? m : null; };
    if (/\b(cbam|skdm)\b/.test(n)) { const m = first(/(\d+(?:[.,]\d+)*)\s*(k|bin|thousand)?\s*(tons?|tonnes?|ton|t)\b/); if (m) { const tn = num(m[1]) * (m[2] ? 1000 : 1); return { reply: `**CBAM ${t("estimate", "tahmini")}** (${t("default values of record XS2", "XS2 kaydındaki varsayılan değerler")})\n- ${f0(tn)} t x ${CBAM.c} ${t("certificates per tonne", "ton başına sertifika")} = ${f0(tn * CBAM.c)} ${t("certificates", "sertifika")}\n- ${t("At", "Fiyat")} EUR ${CBAM.p} = **EUR ${f0(tn * CBAM.c * CBAM.p)}** (EUR ${f2(CBAM.c * CBAM.p)} ${t("per tonne", "ton başına")})\n${t("_Default value for billet and rebar; real cost depends on verified emissions and the Q3 2026 price. Use the CBAM calculator on the exposure page with your own values._", "_Kütük ve inşaat demiri için varsayılan değerdir; gerçek maliyet doğrulanmış emisyona ve fiyata bağlıdır. Etkilenim sayfasındaki SKDM hesaplayıcısını kendi değerlerinizle kullanın._")}`, rel: "XS2" }; } }
    const money = first(/(\d+(?:[.,]\d+)*)\s*(k|bin|thousand|m|milyon|million)?\s*(usd|dolar|dollars?|\$|eur|euro)/) || first(/(?:usd|\$|eur)\s*(\d+(?:[.,]\d+)*)\s*(k|bin|thousand|m|milyon|million)?/);
    if (money && /\b232\b/.test(n)) { const v = num(money[1]) * (/^(k|bin|thousand)$/.test(money[2] || "") ? 1e3 : /^(m|milyon|million)$/.test(money[2] || "") ? 1e6 : 1); return { reply: `**Section 232 ${t("estimate", "tahmini")}**\n- ${f0(v)} x 50% = **${f0(v * 0.5)}** ${t("duty", "vergi")}\n${t("_50% applies to primary steel articles; derivatives and the UK differ. See the record for the exact scope._", "_%50 birincil çelik ürünlerine uygulanır; türev ürünler ve Birleşik Krallık farklıdır. Kapsam için kayda bakın._")}`, rel: "XS4" }; }
    if (money && /\b301\b/.test(n)) { const v = num(money[1]) * (/^(k|bin|thousand)$/.test(money[2] || "") ? 1e3 : /^(m|milyon|million)$/.test(money[2] || "") ? 1e6 : 1); return { reply: `**Section 301 ${t("estimate", "tahmini")}**\n- ${f0(v)} x 12.5% = **${f0(v * 0.125)}** ${t("additional duty", "ilave vergi")}\n${t("_Reports differ on whether 12.5% is added to or capped against the ordinary duty. The exposure page calculator lets you choose._", "_Kaynaklar %12,5'in olağan vergiye eklenip eklenmediği veya tavan olup olmadığı konusunda ayrışıyor. Etkilenim sayfasındaki hesaplayıcıda seçebilirsiniz._")}`, rel: "XT1" }; }
    return null;
  }

  function compare(ix, text, L, o) {
    const n = " " + norm(text) + " "; if (!/\b(compare|versus|vs|karsilastir\w*|difference between|farki)\b/.test(n)) return null;
    const E = [["eu", /\b(eu|ab|european union|avrupa birligi)\b/], ["us", /\b(us|usa|abd|united states|america)\b/], ["uk", /\b(uk|united kingdom|britain)\b/], ["turkiye", /\b(turkiye|turkey)\b/], ["china", /\b(china|cin)\b/], ["india", /\b(india|hindistan)\b/]];
    const ents = E.filter(([, re]) => re.test(n)).map((e) => e[0]); if (ents.length < 2) return null;
    const rest = norm(text).replace(/\b(compare|versus|vs|and|ve|the|with|between|difference|farki|karsilastir\w*|eu|ab|us|usa|abd|uk|turkiye|turkey|china|cin|india|hindistan|european union|united states|united kingdom)\b/g, " ");
    const out = [], top = []; for (const e of ents.slice(0, 3)) { const r = rank(ix, e + " " + rest, { sector: o.sector === "hub" ? null : o.sector, kindW: { gloss: 0.4, news: 0, lib: 0, macro: 0.3, xp: 1.2 } }).filter((x) => x.sp > 0 || x.s > 5); if (!r.length) continue; out.push(`### ${e.toUpperCase()}\n` + renderDoc(ix, r[0].d, L, false)); top.push(r[0].d.id); }
    return out.length >= 2 ? { reply: out.join("\n\n"), top } : null;
  }
  function brief(ix, sec, L) {
    const t = (e, r) => (L === "tr" ? r : e), cn = ix.src.cn || ((c) => c), lb = ix.src.labels || {}, out = [`**${SECN[sec][L === "tr" ? 1 : 0]}**`];
    const link = (n, u) => `[${String(n).replace(/[\[\]]/g, "")}](${u})`;
    const ms = ix.docs.filter((d) => d.kind === (sec === "steel" ? "steel" : sec)), xp = ix.docs.filter((d) => d.kind === "xp" && d.sec === sec), nw = ix.docs.filter((d) => d.kind === "news" && d.sec === sec).sort((a, b) => (fmtDate(b.raw.d) > fmtDate(a.raw.d) ? 1 : -1)).slice(0, 3);
    if (sec === "steel") { const act = ms.filter((d) => d.raw.st !== "EXPIRED"), by = {}; for (const d of act) by[d.raw.type] = (by[d.raw.type] || 0) + 1;
      out.push(`- ${t("Measures tracked", "İzlenen önlem")}: ${ms.length} (${act.length} ${t("not expired", "süresi dolmamış")}) · ` + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${(lb.types || {})[k] || k} ${v}`).join(", "));
      const imp = {}; for (const d of act) imp[d.raw.imp] = (imp[d.raw.imp] || 0) + 1; out.push(`- ${t("Most active authorities", "En etkin otoriteler")}: ` + Object.entries(imp).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${cn(k)} ${v}`).join(", "));
    } else out.push(`- ${t("Measures tracked", "İzlenen önlem")}: ${ms.length}: ` + ms.slice(0, 5).map((d) => (L === "tr" ? d.raw.pt : d.raw.pn)).join("; "));
    if (xp.length) { out.push(`- ${t("Türkiye exposure records", "Türkiye etkilenim kayıtları")}:`); for (const d of xp.slice(0, 7)) out.push(`  - ${L === "tr" ? d.raw.tr : d.raw.en}`); }
    if (nw.length) { out.push(`- ${t("Latest headlines", "Son haberler")}:`); for (const d of nw) out.push(`  - ${link(d.raw.t, d.raw.u)} (${d.raw.s || ""}, ${fmtDate(d.raw.d)})`); }
    out.push(`- ${t("Also here: calculators, the Reports library and the Türkiye exposure page. Ask me about any record by name, country or product.", "Ayrıca: hesaplayıcılar, Rapor kütüphanesi ve Türkiye etkilenim sayfası. Herhangi bir kaydı adı, ülkesi veya ürünüyle sorabilirsiniz.")}`);
    return out.join("\n");
  }

  const SUGS = { steel: [["What is CBAM?", "CBAM nedir?"], ["Which measures hit Türkiye?", "Türkiye'yi hangi önlemler etkiliyor?"], ["EU steel quota 2026", "AB çelik kotası 2026"]], tx: [["US Section 301 on Turkish textiles", "Türk tekstiline ABD Section 301"], ["Convert 30 Ne to Tex", "30 Ne kaç Tex?"], ["Türkiye import regime 2026", "Türkiye 2026 ithalat rejimi"]], tp: [["What is the EU ETS for shipping?", "Denizcilikte AB ETS nedir?"], ["THY Boeing order", "THY Boeing siparişi"], ["SAF mandate ReFuelEU", "ReFuelEU SAF zorunluluğu"]], hub: [["What do IMF and OECD forecast for Türkiye?", "IMF ve OECD Türkiye için ne öngörüyor?"], ["Tell me about the textile sector", "Tekstil sektörü hakkında bilgi ver"], ["Latest reports", "Son raporlar"]] };

  function ask(ix, text, o) {
    o = o || {}; const L = o.lang === "tr" ? "tr" : "en", t = (e, r) => (L === "tr" ? r : e), n = norm(text), ctx = o.ctx || {};
    if (!n) return null;
    const qsec = ["steel", "tx", "tp"].filter((k) => SECW[k].test(n)); const qs = qsec.length === 1 ? qsec[0] : null;
    const sectorNow = o.sector && o.sector !== "hub" ? o.sector : null;
    const done = (reply, top, sug, extra) => ({ reply, top: top || [], sug: (sug || []).slice(0, 4), ctx: { top: top || [] }, ...extra });
    const sugFor = (sec) => (SUGS[sec || "hub"] || SUGS.hub).map((x) => x[L === "tr" ? 1 : 0]);
    if (/\b(who is|who s|kimdir|minister|bakani|bakan|president|baskani|ceo)\b/.test(n)) return null;
    const cmp = compare(ix, text, L, o); if (cmp) return done(cmp.reply, cmp.top, sugFor(qs || sectorNow));
    const cl = calc(text, L); if (cl) return done(cl.reply, cl.rel ? [cl.rel] : [], sugFor(qs || sectorNow));
    if (/\b(what do you know|ne biliyorsun|neler biliyorsun|neler yapabilirsin|what can you do|yardim|help)\b/.test(n)) return done(t("I answer from what TradeShield holds, with sources: steel, textile and transport trade measures, what reaches Türkiye's exporters (quotas, carbon rules, tariffs), IMF, OECD and WTO outlooks, the reports library, headlines, a glossary of trade terms and simple calculations (yarn count, CBAM, Section 232 and 301). Ask about a sector, a country, a product or a rule. If I have no sourced answer I say so.", "TradeShield'ın elindeki verilerden, kaynaklarıyla cevap veririm: çelik, tekstil ve ulaşım ticaret önlemleri, Türkiye'nin ihracatçılarına ulaşanlar (kotalar, karbon kuralları, tarifeler), IMF, OECD ve DTÖ görünümleri, rapor kütüphanesi, haberler, ticaret terimleri sözlüğü ve basit hesaplar (iplik numarası, SKDM, Section 232 ve 301). Bir sektörü, ülkeyi, ürünü veya kuralı sorun. Kaynaklı cevabım yoksa bunu söylerim."), [], sugFor(qs || sectorNow));
    const ov = /\b(hakkinda|about|overview|ozet|summary|genel durum|genel bakis|sector)\b/.test(n) && !/\b(measure|dump|quota|duty|tariff|rate)\b/.test(n.replace(/sector/g, ""));
    const ovsec = qs || (ov && sectorNow && /\b(sector|sektor\w*|overview|ozet|summary|genel)\b/.test(n) && !/\b(turkiye)\b/.test(n) && toks(text).length <= 3 ? sectorNow : null);
    if (ov && ovsec) return done(brief(ix, ovsec, L), [], sugFor(ovsec));
    if (/\b(haber|news|headline|baslik|latest|son dakika|gelisme)\b/.test(n) && !/\b(reports?|rapor\w*)\b/.test(n)) {
      const secs = qs ? [qs] : sectorNow ? [sectorNow] : ["steel", "tx", "tp"], q2 = toks(text).filter((x) => !["news", "late", "late"].includes(x));
      let pool = ix.docs.filter((d) => d.kind === "news" && secs.includes(d.sec)); const rk = rank(ix, text, { qsec: null, kindW: { news: 1 } }).filter((r) => r.d.kind === "news" && secs.includes(r.d.sec) && r.cov >= 0.5);
      const pick = (rk.length >= 2 && toks(text).filter((x) => x !== "news" && x !== "late").length >= 2 ? rk.map((r) => r.d) : pool.sort((a, b) => (fmtDate(b.raw.d) > fmtDate(a.raw.d) ? 1 : -1))).slice(0, 5);
      if (!pick.length) return done(t("There are no headlines yet for that sector. The lists fill after the next hourly update.", "Bu sektör için henüz haber yok. Listeler bir sonraki saatlik güncellemeden sonra dolar."), [], sugFor(qs || sectorNow));
      return done(t("Latest headlines:", "Son haberler:") + "\n" + pick.map((d) => renderDoc(ix, d, L)).join("\n"), [], sugFor(qs || sectorNow), { deferSteel: secs.length === 1 && secs[0] === "steel" });
    }
    if (/\b(reports?|rapor\w*|publications?|yayin\w*|library|kutuphane)\b/.test(n)) {
      const B = [["OECD", /\boecd\b/], ["IMF", /\bimf\b/], ["WTO", /\b(wto|dto)\b/], ["World Bank", /world bank|dunya bankasi/], ["UNCTAD", /unctad/], ["IEA", /\biea\b/], ["IMO", /\bimo\b/], ["ICAO", /\bicao\b/], ["IATA", /\biata\b/], ["worldsteel", /worldsteel|world steel/], ["ILO", /\bilo\b/]];
      const hit = B.find(([, re]) => re.test(n)); const pool = ix.docs.filter((d) => d.kind === "lib" && (!hit || String(d.raw.b).toLowerCase() === hit[0].toLowerCase()) && (!qs && !sectorNow ? true : !A(d.raw.sec).length || A(d.raw.sec).includes(qs || sectorNow)));
      if (hit || /\b(latest|son|new|yeni|recent|list|liste)\b/.test(n) || pool.length) { const pick = pool.sort((a, b) => (fmtDate(b.raw.d) > fmtDate(a.raw.d) ? 1 : -1)).slice(0, 5);
        if (!pick.length) return done(t("The reports list has nothing for that publisher yet. It fills after the next hourly update.", "Rapor listesinde bu yayıncı için henüz kayıt yok. Bir sonraki saatlik güncellemeden sonra dolar."), [], sugFor("hub"));
        return done(t("From the reports library (open the Reports library page for filters):", "Rapor kütüphanesinden (süzgeçler için Rapor kütüphanesi sayfasını açın):") + "\n" + pick.map((d) => renderDoc(ix, d, L)).join("\n"), [], [t("What do IMF and OECD forecast for Türkiye?", "IMF ve OECD Türkiye için ne öngörüyor?")]); }
    }
    /* follow-up on the previous topic: a short question about rate, date, source or status */
    const facet = /\b(rate|oran|orani|ne kadar|how much)\b/.test(n) ? "rate" : /\b(when|ne zaman|date|tarih|since|from when|baslangic|yururluk)\b/.test(n) ? "date" : /\b(source|kaynak|link|where)\b/.test(n) ? "source" : /\b(status|durum|still|hala)\b/.test(n) ? "status" : "";
    const content = toks(text).filter((x) => !["rate", "date", "sourc", "statu", "much", "when", "kadar", "tari"].includes(x));
    if (facet && content.length <= 1 && A(ctx.top).length) { const d = ix.byId.get(ctx.top[0]); if (d) { const r = d.raw, ttl = titleOf(d, L); let line = "";
      if (d.kind === "steel" || d.kind === "tx" || d.kind === "tp") { line = facet === "rate" ? (r.rt || r.rate || t("no rate stated in the record", "kayıtta oran belirtilmemiş")) : facet === "date" ? [r.eff && t("effective ", "yürürlük ") + fmtDate(r.eff), r.exp && t("expires ", "bitiş ") + fmtDate(r.exp)].filter(Boolean).join(" · ") || t("no date in the record", "kayıtta tarih yok") : facet === "status" ? ((ix.src.labels || {}).st || {})[r.st] || r.st : A(r.srcs).map((s) => `[${s.n}](${s.u})`).join(", ") || (r.url ? `[${r.ag || r.url}](${r.url})` : ""); }
      else if (d.kind === "xp") { const rows = r.facts.filter((f) => facet === "rate" ? /rate|duty|price|%|tariff|oran|vergi|fiyat/i.test(f[0] + f[1] + f[2]) : facet === "date" ? /\d{4}|date|from|since|tarih|başlangıç/i.test(f[0] + f[1]) : true); line = facet === "source" ? r.srcs.map(([nm, u]) => `[${nm}](${u.replace(/ /g, "%20")})`).join(", ") : (rows.length ? rows : r.facts).slice(0, 5).map((f) => `\n- ${L === "tr" ? f[1] : f[0]}: ${f[2]}`).join(""); }
      else line = renderDoc(ix, d, L);
      return done(`**${ttl}**: ${line}`, [d.id], sugFor(d.sec === "gen" ? null : d.sec)); } }
    const define = /\b(nedir|ne demek|what is|what are|what s|whats|define|explain|acikla|anlat|meaning|what does)\b/.test(n);
    const rk = rank(ix, text, { qsec: qs, sector: sectorNow, kindW: { gloss: define ? 1.7 : /\b(duty|tariff|measure|rate|onlem|vergi|damping|dumping|quota|kota)\b/.test(n) ? 0.75 : 1, xp: 1.1, lib: 0.7, news: 0.45, macro: /\b(forecast|growth|gdp|outlook|imf|oecd|wto|tahmin|buyume)\b/.test(n) ? 1.4 : 0.9 } });
    if (!rk.length) return null; const top = rk[0];
    const nq = toks(text).length, minCov = nq <= 2 ? 0.75 : 0.45;
    if (!(top.cov >= minCov && top.s >= 4 && (top.sp > 0 || (nq >= 3 && top.cov >= 0.75)))) return null;
    let picks = rk.filter((r) => r.s >= top.s * (r.d.kind === top.d.kind ? 0.55 : 0.85) && r.cov >= minCov && r.d.kind !== "news").slice(0, top.d.kind === "gloss" ? 1 : 3);
    if (!picks.length) picks = [top];
    if (picks[0].d.kind === "gloss") { const rd = A(picks[0].d.raw.rel).map((i) => ix.byId.get(i)).find((x) => x && !picks.some((p) => p.d === x)); if (rd) picks.push({ d: rd, s: 0, cov: 1 }); }
    const parts = picks.map((r, i) => renderDoc(ix, r.d, L, i === 0)), more = rk.filter((r) => !picks.includes(r) && r.d.kind !== "news" && r.s >= top.s * 0.3).slice(0, 3);
    const nws = top.d.kind === "news" ? "" : "";
    return done(parts.join("\n\n") + nws, picks.map((r) => r.d.id), more.map((r) => titleOf(r.d, L).slice(0, 60)).concat(top.d.sec !== "gen" ? sugFor(top.d.sec).slice(0, 1) : []), { conf: top.cov, kind: top.d.kind, deferSteel: top.d.kind === "steel" || (top.d.kind === "gloss" && top.d.sec === "steel") });
  }
  /* Grounding for the optional in-browser language model: the best matching records as short plain texts.
     Returns [{id, text}] (at most n, each cut to max characters); empty when nothing matches well. */
  function context(ix, text, o) {
    o = o || {}; const L = o.lang === "en" ? "en" : "tr", n = o.n || 4, max = o.max || 650;
    const rk = rank(ix, text, { sector: o.sector === "hub" ? null : o.sector, kindW: { gloss: 1, xp: 1.1, lib: 0.7, news: 0.5, macro: 0.9 } }).filter((r) => r.sp > 0 && r.cov >= 0.3);
    if (!rk.length) return [];
    const top = rk[0].s, out = [];
    for (const r of rk) { if (out.length >= n || r.s < top * 0.35) break; const t = renderDoc(ix, r.d, L, true).replace(/\n{3,}/g, "\n\n").trim(); out.push({ id: r.d.id, text: t.length > max ? t.slice(0, max) + "…" : t }); }
    return out;
  }
  const api = { build, ask, norm, toks, calc, brief, rank, context, CBAM };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.WK = api;
})(typeof window !== "undefined" ? window : globalThis);
