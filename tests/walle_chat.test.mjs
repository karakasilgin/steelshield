import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const WC = require("../walle-chat.js");
const D = new Date("2026-12-24T14:05:00");
const r = (t, o = {}) => WC.reply(t, { lang: "tr", sector: "hub", date: D, seed: 0, ...o });

test("everyday intents answer in Turkish", () => {
  const cases = { "Merhaba": /Merhaba|Selam|Hey/, "Günaydın": /Günaydın/, "nasılsın?": /İyiyim|yolunda|iyiyim/, "İyiyim sen nasılsın": /Sevindim/, "teşekkürler": /Rica|Ne demek|Estağfurullah/, "görüşürüz": /Görüşürüz|Görüşmek|Hoşça/, "kimsin sen": /Wall-E/, "ne yapabilirsin": /[Öö]nlem kayıtlarını/, "robot musun": /dil modeli de değilim/, "öğrenebiliyor musun": /öğret/, "tamam": /Tamam|Anlaşıldı/, "bravo": /Teşekkür|Sağ ol/, "yorgunum": /Geçmiş olsun|gün/, "moralim bozuk": /Üzüldüm|Geçmiş olsun/, "seni seviyorum": /yazılım/, "aptal": /Beklentin/, "hava nasıl": /göremiyorum/, "ne yiyelim": /kahve/, "hangi takımı tutuyorsun": /takım/, "iyi geceler": /İyi geceler/, "sohbet edelim": /Tabii/, "hobin ne": /bekliyorum/ };
  for (const [q, re] of Object.entries(cases)) { const a = r(q); assert.ok(a && re.test(a.reply), q + " -> " + (a && a.reply)); }
});
test("english intents", () => {
  const e = (t) => WC.reply(t, { lang: "en", sector: "tx", date: D, seed: 0 });
  assert.match(e("hello").reply, /Hi|Hello|Hey/);
  assert.match(e("how are you?").reply, /well|good|Good|fine|All good/);
  assert.match(e("thanks a lot").reply, /welcome|Anytime|Happy/);
  assert.match(e("are you a robot").reply, /software/);
  assert.match(e("i'm bored").reply, /interesting|joke/);
  assert.match(e("tell me a joke").reply, /\?|:/);
});
test("sen/siz mirrors the user", () => {
  assert.match(r("nasılsın").reply, /sen|Sen|sağ ol/);
  assert.match(r("nasılsınız").reply, /Siz|sizin|sizde|sağ olun/);
});
test("combined greeting plus question", () => {
  const a = r("merhaba nasılsın");
  assert.ok(/^(Merhaba|Selam)!/.test(a.reply) && /iyi|yolunda/i.test(a.reply), a.reply);
});
test("time and date use the supplied clock", () => {
  assert.match(r("saat kaç").reply, /14:05/);
  assert.match(r("bugün günlerden ne").reply, /24 Aralık 2026, Perşembe/);
});
test("name is remembered", () => {
  const a = r("benim adım Ilgın");
  assert.equal(a.name, "Ilgın"); assert.match(a.reply, /Ilgın/);
  assert.ok([0, 1, 2, 3, 4].some((i) => /Ilgın/.test(r("teşekkürler", { name: "Ilgın", seed: i }).reply)));
  assert.match(r("ben kimim", { name: "Ilgın" }).reply, /Ilgın/);
});
test("jokes rotate", () => {
  const s = new Set([0, 1, 2, 3].map((i) => r("şaka yap", { seed: i }).reply));
  assert.ok(s.size >= 3);
});
test("sector words and trade questions are left to the engines", () => {
  for (const q of ["Çelik fiyatları nasıl", "merhaba çelik damping nedir", "Türkiye HRC önlemleri", "nasıl bir damping marjı uygulanır", "tekstil haberleri", "CBAM nedir", "IMF Türkiye 2026"]) assert.equal(r(q), null, q);
});
test("crisis wording gets a careful answer, not small talk", () => {
  const a = r("artık yaşamak istemiyorum");
  assert.equal(a.kind, "crisis"); assert.match(a.reply, /112/);
  const b = WC.reply("I want to die", { lang: "en", sector: "hub" }); assert.equal(b.kind, "crisis");
});
test("fallback for short off-topic text only", () => {
  assert.ok(WC.fallback("Kobalt madenleri hakkında ne düşünüyorsun", { lang: "tr", sector: "steel" }));
  assert.equal(WC.fallback("Türkiye HRC önlemleri nelerdir", { lang: "tr", sector: "steel" }), null);
  assert.equal(WC.fallback("x ".repeat(30), { lang: "tr" }), null);
  const f = WC.fallback("bugün canım pizza çekiyor", { lang: "tr", sector: "tp", seed: 1 });
  assert.match(f.reply, /ulaşım/);
});
test("no reply invents trade facts", () => {
  for (const k of WC.RULES) { const a = r(k === "crisis" ? "x" : "x"); }
  const all = ["merhaba", "ne yapabilirsin", "kimsin", "şaka yap", "hava nasıl"].map((t) => r(t).reply).join(" ");
  assert.ok(!/\d+(\.\d+)? ?(%|Mt|USD)/.test(all));
});
