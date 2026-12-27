/* Wall-E "advanced mode" (walle-llm.js): an optional open-weights language model that runs inside the visitor's browser.
   Nothing is sent to a server: the model files are downloaded once from Hugging Face by WebLLM (MLC) and kept in the
   browser cache. It needs WebGPU. It is grounded with the best matching TradeShield records and may only state trade
   facts that appear in them; numbers it adds on its own are flagged. Exposed as window.WL and module.exports.
   WL.supported() · WL.state() · WL.enable(key, onProgress[, importer]) · WL.disable() · WL.messages(...) · WL.generate(...)
   WL.checkNumbers(reply, contextText, userText) -> list of numbers in the reply that no record or question contains */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WL = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIB_URL = "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm";
  const MODELS = {
    full: { id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC", mb: 1000, name: "Qwen2.5 1.5B" },
    lite: { id: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC", mb: 400, name: "Qwen2.5 0.5B" }
  };
  const st = { s: "off", pct: 0, text: "", key: null, err: "" };
  let mod = null, engine = null;

  const supported = () => typeof navigator !== "undefined" && !!navigator.gpu;
  const state = () => ({ ...st });

  async function lib(importer) { if (!mod) mod = await (importer || ((u) => import(u)))(LIB_URL); return mod; }

  async function cached(key, importer) {
    try { const m = await lib(importer); return typeof m.hasModelInCache === "function" ? !!(await m.hasModelInCache(MODELS[key].id)) : false; } catch (e) { return false; }
  }

  async function enable(key, onProgress, importer) {
    if (!MODELS[key]) key = "lite";
    if (!supported()) { st.s = "error"; st.err = "nogpu"; throw new Error("nogpu"); }
    if (st.s === "loading") throw new Error("busy");
    st.s = "loading"; st.pct = 0; st.text = ""; st.key = key; st.err = "";
    try {
      const m = await lib(importer);
      if (engine && engine.unload) { try { await engine.unload(); } catch (e) { /* ignore */ } }
      engine = await m.CreateMLCEngine(MODELS[key].id, {
        initProgressCallback: (p) => { st.pct = Math.max(0, Math.min(1, p && p.progress || 0)); st.text = p && p.text || ""; if (onProgress) onProgress({ pct: st.pct, text: st.text }); }
      });
      st.s = "ready"; st.pct = 1; return true;
    } catch (e) {
      st.s = "error"; st.err = String(e && e.message || e).slice(0, 160); engine = null; throw e;
    }
  }

  async function disable() {
    try { if (engine && engine.unload) await engine.unload(); } catch (e) { /* ignore */ }
    engine = null; st.s = "off"; st.pct = 0; st.text = ""; st.err = "";
  }

  function system(lang) {
    const L = lang === "en" ? "English" : "Turkish";
    return [
      "You are Wall-E, the assistant of TradeShield, a monitor of trade-defence and trade rules for iron and steel, textile and transport (rail, maritime, aviation), from a Türkiye point of view.",
      "Write in " + L + ", in natural, warm, conversational language. Keep answers short (under 130 words) and use plain sentences.",
      "For any trade fact (duties, quotas, dates, rates, volumes, legal references, names of measures) use ONLY the RECORDS given below and cite them as [#id]. If the records do not contain the answer, say plainly that you have no sourced answer and suggest what the person could ask; never invent numbers, dates, rates, quotas, laws, names or links.",
      "For everyday chat you may answer freely, but you cannot browse the web, see today's news or know anything after your training; say so when asked about current events.",
      "You are not a lawyer, customs broker or investment adviser; do not give legal, customs or investment advice.",
      "If the person seems to be in distress or mentions harming themselves, answer with care and suggest they contact someone they trust or call 112 in Türkiye."
    ].join("\n");
  }

  function messages(text, o) {
    o = o || {};
    const recs = (o.ctx || []).map((c) => "[#" + c.id + "] " + c.text).join("\n\n");
    const sys = system(o.lang) + "\n\nRECORDS:\n" + (recs || "(no matching records)") + (o.name ? "\n\nThe person's name is " + o.name + "." : "");
    const hist = (o.hist || []).filter((m) => m && (m.role === "user" || m.role === "assistant") && m.content).slice(-6)
      .map((m) => ({ role: m.role, content: String(m.content).replace(/(\n\n_[^_]*_)+$/, "").slice(0, 900) }));
    // the last user message is the current one
    if (hist.length && hist[hist.length - 1].role === "user" && hist[hist.length - 1].content === String(text).slice(0, 900)) hist.pop();
    return [{ role: "system", content: sys }, ...hist, { role: "user", content: String(text).slice(0, 900) }];
  }

  const NUM = /\d[\d.,]*\d|\d{3,}/g;
  function checkNumbers(reply, ctx, user) {
    const have = String(ctx) + " " + String(user), flat = (s) => String(s).replace(/[.,\s]/g, "");
    const hay = flat(have);
    const out = [];
    for (const n of String(reply).match(NUM) || []) {
      if (have.includes(n) || hay.includes(flat(n))) continue;
      if (!out.includes(n)) out.push(n);
    }
    return out;
  }

  async function generate(msgs, o) {
    o = o || {};
    if (st.s !== "ready" || !engine) throw new Error("not ready");
    const req = { messages: msgs, temperature: o.temperature != null ? o.temperature : 0.4, max_tokens: o.maxTokens || 320, stream: true };
    let acc = "";
    const it = await engine.chat.completions.create(req);
    for await (const ch of it) {
      if (o.signal && o.signal.aborted) { try { engine.interruptGenerate(); } catch (e) { /* ignore */ } break; }
      const d = ch && ch.choices && ch.choices[0] && ch.choices[0].delta && ch.choices[0].delta.content || "";
      if (d) { acc += d; if (o.onToken) o.onToken(acc); }
    }
    return acc.trim();
  }

  return { supported, state, enable, disable, cached, messages, generate, checkNumbers, MODELS, LIB_URL };
});
