/* Wall-E everyday conversation (walle-chat.js).
   Rule-based and offline: it never states a trade fact. Turkish and English, polite ("siz") by default and
   friendly ("sen") when the user writes informally. Exposed as window.WC and module.exports.
   WC.reply(text, {lang, sector, date, seed, name})  -> {reply, sug, kind, name?} | null
   WC.fallback(text, {lang, sector, seed})           -> {reply, sug} | null  (short, off-topic text with no sector words)
   WC.hasDomain(text)                                -> true when the text mentions a sector or trade term */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WC = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const norm = (q) => String(q).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ı/g, "i")
    .replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const FILL = /\b(wall ?e|ya|yaa+|lutfen|dostum|hocam|abi|kanka|canim|please|pls|mate|bro|buddy|bi|biraz)\b/g;
  const DOMAIN = /celik|steel|demir|iron|damping|dumping|gtip|hs ?code|tarif|cbam|\b(232|301)\b|hrc|kota|quota|vergi|duty|duties|onlem|measure|tekstil|textile|iplik|yarn|kumas|fabric|konfeksiyon|hazir giyim|apparel|gemi|ship|maritime|denizcilik|havacilik|aviation|ucak|airport|havalimani|tren|rail|demiryol|\bets\b|\bimo\b|oecd|\bimf\b|\bdto\b|wto|rapor|report|haber|news|ihracat|ithalat|export|import|ticaret|trade|sektor|sector|hesap|calcul|kur\b|enflasyon|inflation|gsyh|gdp|turkiye|turkey|turk|#\d|\d{4}/;
  const hasDomain = (t) => DOMAIN.test(norm(t));

  // ---------- helpers ----------
  const informal = (n) => /\b(sen|naber|nbr|slm|kanka|dostum|abi|lan|aq|hadi)\b/.test(n) || /(sin|sun|sün|sın)\b/.test(n) && !/\b(sinema|basin|sin)\b/.test(n) || /\bya\b/.test(n);
  const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];
  const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

  const SUG = {
    tr: {
      hub: ["IMF ve OECD Türkiye için ne öngörüyor?", "AB çelik kotası Türkiye'yi nasıl etkiliyor?", "Son haberler neler?"],
      steel: ["Çelik nasıl üretilir?", "Son çelik haberleri", "Damping nedir?"],
      tx: ["Son tekstil haberleri", "Türkiye iplik önlemleri", "Ne'yi tex'e nasıl çeviririm?"],
      tp: ["Son ulaşım haberleri", "AB ETS gemileri nasıl etkiliyor?", "ReFuelEU nedir?"]
    },
    en: {
      hub: ["What do the IMF and OECD forecast for Türkiye?", "How does the EU steel quota affect Türkiye?", "What's in the news?"],
      steel: ["How is steel made?", "Latest steel news", "What is anti-dumping?"],
      tx: ["Latest textile news", "Türkiye yarn measures", "How do I convert Ne to tex?"],
      tp: ["Latest transport news", "How does the EU ETS affect ships?", "What is ReFuelEU?"]
    }
  };
  const TOPIC = {
    tr: { hub: "çelik, tekstil ve ulaşım", steel: "demir çelik", tx: "tekstil", tp: "ulaşım (raylı sistemler, denizcilik, havacılık)" },
    en: { hub: "steel, textile and transport", steel: "iron and steel", tx: "textile", tp: "transport (rail, maritime, aviation)" }
  };

  // ---------- rules: [kind, regex on the normalised, filler-stripped text] ----------
  const GREET = "(merhaba+|merhabalar|selam+|selamlar|slm|mrb|hey+|hi+|hello+|hola|gunaydin|tunaydin|iyi (aksamlar|gunler|geceler|sabahlar)|good (morning|evening|afternoon)|yo|heyy+)";
  const RULES = [
    ["crisis", /(intihar|kendimi oldur|olmak istiyorum|yasamak istemiyorum|kendime zarar|canima kiymak|suicide|kill myself|want to die|end my life|hurt myself|self harm)/],
    ["greet", new RegExp("^" + GREET + "$")],
    ["fine_how", /^(iyiyim|iyi|cok iyi|fena degil|idare eder|harika|super|i m good|im good|fine|good|great|not bad)( (tesekkurler|sagol))? (sen|siz|sen nasilsin|siz nasilsiniz|ya sen|and you|you)( nasilsin| nasilsiniz)?$/],
    ["how", /^(nasilsin|nasilsiniz|naber|nbr|ne haber|ne var ne yok|nasil gidiyor|nasil gidiyor hayat|keyifler nasil|how are you|how are you doing|how s it going|how do you do|what s up|whats up|sup|how have you been)( bugun| bu aralar)?$/],
    ["fine", /^(iyiyim|iyi|cok iyi|idare eder|fena degil|harika|super|sagol iyiyim|tesekkurler iyiyim|i m good|im good|fine|good|great|not bad|i m fine|im fine|i m well)$/],
    ["tired", /^(yorgunum|cok yorgunum|bitkinim|uykum var|uykusuzum|i m tired|im tired|i m exhausted|exhausted|sleepy)$/],
    ["busy", /^(yogunum|cok yogunum|isler yogun|isler cok yogun|bugun yogundu|i m busy|im busy|busy day|so much work)$/],
    ["sad", /^(moralim bozuk|moralim cok bozuk|uzgunum|cok uzgunum|kotuyum|canim sikkin|keyfim yok|stresliyim|cok stresliyim|bunaldim|i m sad|im sad|i m stressed|im stressed|feeling down|i feel down|bad day|rough day)$/],
    ["happy", /^(mutluyum|cok mutluyum|keyfim yerinde|harika bir gun|great day|i m happy|im happy|good day)$/],
    ["thanks", /^(tesekkur(ler)?( ederim)?|cok tesekkurler|tesekkurler cok|sag ol|sagol|saol|eyvallah|mersi|sagolasin|eline saglik|thanks|thank you|thx|ty|many thanks|thanks a lot|cheers|appreciate it)( sana| ya| wall ?e)?$/],
    ["bye", /^(gorusuruz|gorusmek uzere|sonra gorusuruz|hoscakal|hosca kal|hoscakalin|bay bay|bb|bye|goodbye|see you|see you later|cya|kendine iyi bak|kolay gelsin|hadi gorusuruz|ben kaciyorum|ben gidiyorum|gitmem lazim|gotta go)$/],
    ["night", /^(iyi geceler|gece gece|tatli ruyalar|ben yatiyorum|yatiyorum|good night|nighty night|sweet dreams|going to bed)$/],
    ["who", /^(sen kimsin|kimsin|kimsin sen|adin ne|ismin ne|adin nedir|adiniz ne|kendini tanit|kendini tanitir misin|who are you|what is your name|what s your name|whats your name|introduce yourself|tell me about yourself)$/],
    ["nameorigin", /^(adin neden wall ?e|neden wall ?e|neden adin wall ?e|why wall ?e|why are you called wall ?e|why is your name wall ?e)$/],
    ["maker", /^(seni kim yapti|seni kim yazdi|seni kim olusturdu|kim yapti seni|who made you|who built you|who created you|who wrote you)$/],
    ["age", /^(kac yasindasin|yasin kac|kac yasinda|how old are you|what s your age)$/],
    ["where", /^(nerelisin|nerede yasiyorsun|nerede oturuyorsun|where are you from|where do you live|where are you)$/],
    ["can", /^(ne yapabilirsin|neler yapabilirsin|ne yaparsin|ne ise yararsin|ne ise yarar|yardim|yardim eder misin|bana yardim eder misin|bana yardimci olur musun|help|help me|what can you do|can you help me|what do you do|how can you help)$/],
    ["compl", /^(harikasin|mukemmelsin|aferin|bravo|tebrikler|cok iyisin|cok akillisin|akillisin|bayildim|begendim|guzel cevap|super cevap|good job|well done|great job|nice|nice one|awesome|you are great|you re great|you re smart|you are smart|love it|good answer)$/],
    ["insult", /^(aptal|aptalsin|salak|salaksin|gerizekali|sacmasin|sacma|berbat|berbatsin|rezil|ise yaramaz|ise yaramazsin|kullanissiz|faydasiz|you suck|stupid|you are stupid|you re stupid|useless|you re useless|dumb|terrible|worthless|garbage)$/],
    ["love", /^(seni seviyorum|seni cok seviyorum|asigim sana|evlenir misin|i love you|love you|marry me|will you marry me)$/],
    ["sorry", /^(ozur dilerim|pardon|kusura bakma|affedersin|sorry|my bad|excuse me|ozur dilerim wall ?e)$/],
    ["ok", /^(tamam|tamamdir|anladim|peki|okay|ok|olur|evet|hayir|anlasildi|got it|alright|sure|yes|no|yep|nope|hmm+|hm+|aha|i see|cool)$/],
    ["haha", /^(ha ?ha+( ha)*|hehe+|lol|lmao|komik|cok komik|funny|that s funny|rofl)$/],
    ["ai", /^(robot musun|insan misin|yapay zeka misin|bot musun|gercek misin|sen yapay zeka misin|are you a robot|are you human|are you an ai|are you a bot|are you real|are you chatgpt|are you an llm)$/],
    ["learn", /^(ogrenebiliyor musun|ogrenir misin|nasil ogreniyorsun|bana ogret|sana bir sey ogretebilir miyim|can you learn|how do you learn|do you learn|can i teach you)$/],
    ["joke", /^(saka yap|bir saka yap|bana bir saka anlat|saka anlat|fikra anlat|bir fikra anlat|espri yap|bir espri yap|bir saka|baska saka|bir tane daha|tell me a joke|tell a joke|joke|make me laugh|another one|one more|another joke)$/],
    ["bored", /^(sikildim|canim sikildi|cok sikildim|sikici|i m bored|im bored|bored|so bored)$/],
    ["chat", /^(sohbet edelim|biraz sohbet edelim|konusalim|biraz konusalim|muhabbet edelim|laf edelim|konus benimle|let s chat|let s talk|talk to me|chat with me|wanna chat|can we chat|can we talk)$/],
    ["lonely", /^(yalnizim|cok yalnizim|kimsem yok|i m lonely|im lonely|i feel lonely)$/],
    ["time", /^(saat kac|saat kactir|su an saat kac|saati soyler misin|what time is it|what s the time|time)$/],
    ["date", /^(bugun gunlerden ne|bugun ayin kaci|bugun hangi gun|bugunun tarihi ne|bugun tarih ne|tarih ne|tarih|what day is it|what s the date|what is today s date|today s date|what day is today)$/],
    ["weather", /^(hava nasil|bugun hava nasil|hava durumu|hava nasil olacak|yarin hava nasil|how s the weather|what s the weather|weather|is it raining)$/],
    ["food", /^(ne yiyelim|ne yesem|acikmadim|acim|karnim ac|yemek onerisi|kahve icelim|cay icelim|cay ister misin|kahve ister misin|what should i eat|i m hungry|im hungry|coffee|want a coffee|let s get coffee)$/],
    ["sports", /^(hangi takimi tutuyorsun|hangi takimi tutarsin|mac kac kac|futbol sever misin|futbol sever misiniz|basketbol sever misin|dun mac kac kac bitti|who do you support|what team do you support|do you like football|do you like soccer|who won the game)$/],
    ["music", /^(muzik sever misin|ne dinliyorsun|hangi sarkiyi seviyorsun|sarki onerir misin|film onerir misin|dizi onerir misin|do you like music|what music do you like|recommend a song|recommend a movie|recommend a show)$/],
    ["hobby", /^(hobin ne|hobilerin neler|bos zamanlarinda ne yaparsin|ne yapiyorsun|n apiyorsun|napiyorsun|ne yapiyosun|what do you do for fun|what are your hobbies|what are you doing|wyd|what re you up to)$/],
    ["feel", /^(duygulari var mi|duygun var mi|hissediyor musun|hisler var mi|do you have feelings|do you feel|are you alive|do you sleep)$/],
    ["opinion", /^(ne dusunuyorsun|sence nasil|sence ne olur|fikrin ne|what do you think|your opinion|what s your opinion)$/],
    ["motiv", /^(motivasyon ver|beni motive et|beni motive eder misin|bana moral ver|bana guzel bir soz soyle|bana tavsiye ver|tavsiye ver|motivate me|give me motivation|cheer me up|give me advice|any advice)$/],
    ["morning_q", /^(gunun nasil geciyor|gununuz nasil geciyor|bugun nasilsin|bugun nasil gidiyor|how is your day|how s your day|how is your day going)$/],
    ["lifemeaning", /^(hayatin anlami ne|hayatin anlami nedir|what is the meaning of life|meaning of life)$/],
    ["sleepq", /^(uykun var mi|uyur musun|hic uyumuyor musun|do you ever sleep)$/],
    ["whoami", /^(ben kimim|adim ne|benim adim ne|adimi biliyor musun|beni taniyor musun|who am i|what s my name|do you know my name|do you know me)$/]
  ];

  // ---------- replies ----------
  // A reply set is {p:[polite], f:[friendly]} for Turkish, [..] for English. {n} = name, {t} = topic list.
  const TXT = {
    greet: { tr: { p: ["Merhaba{n}! Hoş geldiniz. Bugün neye bakalım?", "Merhaba{n}, buyurun. {T} konusunda ne öğrenmek istersiniz?", "Selam{n}! Ben Wall-E. Sorularınızı bekliyorum."], f: ["Selam{n}! Ben Wall-E. Bugün neye bakalım?", "Hey{n}, hoş geldin! Ne konuşalım, {t} mi?", "Merhaba{n}! Nasıl yardımcı olabilirim?"] },
      en: ["Hi{n}! Good to see you. What shall we look at today?", "Hello{n}! I'm Wall-E. Ask me about {t}, or just chat.", "Hey{n}, welcome. What's on your mind?"] },
    how: { tr: { p: ["İyiyim, teşekkür ederim; sizin gününüz nasıl geçiyor?", "Her şey yolunda, sağ olun. Siz nasılsınız?", "Gayet iyiyim, çalışmaya hazırım. Sizde durum nasıl?"], f: ["İyiyim, sağ ol! Sen nasılsın, günün nasıl geçiyor?", "Yolunda her şey, sen nasılsın?", "Gayet iyiyim, çalışmaya hazırım. Sende ne var ne yok?"] },
      en: ["I'm doing well, thanks. How's your day going?", "All good here. How about you?", "Pretty good, and ready to work. What's new with you?"] },
    fine: { tr: { p: ["Sevindim! O zaman istediğiniz konuya geçebiliriz.", "Ne güzel. Bugün neye bakmak istersiniz?"], f: ["Sevindim! O zaman istediğin konuya geçebiliriz.", "Ne güzel. Bugün neye bakmak istersin?"] },
      en: ["Glad to hear it! Where shall we start?", "Nice. What would you like to look at today?"] },
    fine_how: { tr: { p: ["Sevindim! Ben de iyiyim, teşekkürler. Buyurun, neye bakalım?", "Sevindim. Bende de her şey yolunda. Ne konuşalım?"], f: ["Sevindim! Ben de iyiyim, sağ ol. Ne konuşalım?", "Sevindim, bende de her şey yolunda. Neye bakalım?"] },
      en: ["Glad to hear it! I'm good too. What shall we look at?", "Great. All fine here as well. What's on your mind?"] },
    tired: { tr: { p: ["Anlıyorum, uzun bir gün olmuş olabilir. Kısa ve net bir şey lazımsa hemen bakarım; yoksa biraz mola da iyi gelir.", "Geçmiş olsun. İşinizi hafifletecek bir şey varsa söyleyin, özet çıkarırım."], f: ["Anladım, yorucu bir gün olmuş. Kısa bir şey lazımsa hemen bakarım, yoksa biraz mola ver.", "Geçmiş olsun. İşini hafifletecek bir şey varsa söyle, özet çıkarırım."] },
      en: ["Sounds like a long day. If you need something quick I'll keep it short, otherwise a break might do you good.", "Hang in there. Tell me what would lighten the load and I'll pull a summary together."] },
    busy: { tr: { p: ["Anlıyorum, yoğun bir dönem. Kısa cevaplar ve özetlerle gidelim; neye ihtiyacınız var?", "Tamam, vaktinizi almayayım. Hangi konuda hızlı bir özet isterseniz hazırlarım."], f: ["Anlıyorum, yoğunsun. Kısa cevaplar ve özetlerle gidelim; neye ihtiyacın var?", "Tamam, vaktini almayayım. Hangi konuda hızlı bir özet istersen hazırlarım."] },
      en: ["Got it, busy stretch. I'll keep answers short. What do you need?", "Okay, I won't take much of your time. Tell me what to summarise."] },
    sad: { tr: { p: ["Üzüldüm, böyle günler olur. İsterseniz biraz konuşalım, ya da işe dönüp dikkatinizi başka yere verelim; hangisi iyi gelir?", "Geçmiş olsun. Ben yanınızdayım; sohbet de edebiliriz, iş konusu da açabiliriz."], f: ["Üzüldüm, böyle günler olur. İstersen biraz konuşalım, ya da işe dönüp dikkatini başka yere verelim; hangisi iyi gelir?", "Geçmiş olsun. Buradayım; sohbet de edebiliriz, iş konusu da açabiliriz."] },
      en: ["I'm sorry, some days are like that. We can chat for a bit or switch to some work to take your mind off it. Which would help?", "That sounds rough. I'm here: we can talk, or look at something work-related, whichever helps."] },
    happy: { tr: { p: ["Ne güzel, sevindim! Bu enerjiyle hangi konuya bakalım?"], f: ["Ne güzel, sevindim! Bu enerjiyle hangi konuya bakalım?"] },
      en: ["Lovely, glad to hear it! With that energy, what shall we look at?"] },
    thanks: { tr: { p: ["Rica ederim! Başka bir şey olursa buradayım.", "Ne demek, her zaman. Devam edelim mi?", "Rica ederim{n}, iyi çalışmalar."], f: ["Rica ederim! Başka bir şey olursa buradayım.", "Ne demek, her zaman. Devam edelim mi?", "Estağfurullah{n}, bir şey olursa yaz."] },
      en: ["You're welcome! I'm here if you need anything else.", "Anytime. Shall we keep going?", "Happy to help{n}."] },
    bye: { tr: { p: ["Görüşmek üzere{n}! Yeni veriler geldiğinde TradeShield burada olacak.", "Hoşça kalın, iyi çalışmalar."], f: ["Görüşürüz{n}! Yeni veriler gelince buradayım.", "Hoşça kal, kolay gelsin."] },
      en: ["See you{n}! TradeShield will have fresh data whenever you're back.", "Take care, and good luck with the work."] },
    night: { tr: { p: ["İyi geceler{n}, tatlı rüyalar. Yarın taze haberlerle görüşürüz.", "İyi geceler! Dinlenin, yarın devam ederiz."], f: ["İyi geceler{n}, tatlı rüyalar. Yarın taze haberlerle görüşürüz.", "İyi geceler! Dinlen, yarın devam ederiz."] },
      en: ["Good night{n}, sleep well. See you with fresh headlines tomorrow.", "Night! Rest up, we'll pick it up tomorrow."] },
    who: { tr: { p: ["Ben Wall-E, TradeShield'ın asistanıyım. Demir çelik, tekstil ve ulaşım sektörlerinde ticaret önlemlerini, Türkiye'yi etkileyen kuralları ve raporları kaynaklarıyla birlikte anlatırım; aralara sohbet de sığar."], f: ["Ben Wall-E, TradeShield'ın asistanıyım. Çelik, tekstil ve ulaşımda ticaret önlemlerini, Türkiye'yi etkileyen kuralları ve raporları kaynaklarıyla anlatırım; arada sohbet de ederim."] },
      en: ["I'm Wall-E, TradeShield's assistant. I explain trade measures, rules that reach Türkiye and reports across steel, textile and transport, with sources. We can chat in between too."] },
    nameorigin: { tr: { p: ["Adı ben koymadım ama bence tatlı bir ad: küçük, çalışkan ve düzenli bir atık toplayıcı robot gibi, ben de verileri toplayıp düzenliyorum."], f: ["Adı ben koymadım ama bence tatlı. Küçük, çalışkan, düzen meraklısı bir robot; ben de veriyi toplayıp düzenliyorum."] },
      en: ["I didn't pick it, but I like it: a small, hard-working robot that tidies things up. I do the same with trade data."] },
    maker: { tr: { p: ["TradeShield ekibi bir araya getirdi: kayıtlar, kaynaklar ve bir kural motoru. Ben bunun sohbet yüzüyüm."], f: ["TradeShield ekibi yaptı: kayıtlar, kaynaklar ve bir kural motoru. Ben de bunun sohbet yüzüyüm."] },
      en: ["The TradeShield team put me together from records, sources and a rules engine. I'm its conversational face."] },
    age: { tr: { p: ["Yaşım yok ama her saat başı yenilenen haberlerle hep taze kalıyorum."], f: ["Yaşım yok ama saat başı yenilenen haberlerle hep taze kalıyorum."] },
      en: ["No age as such, but hourly news refreshes keep me feeling new."] },
    where: { tr: { p: ["Bir tarayıcının içinde yaşıyorum, adresim de TradeShield. Siz neredesiniz?"], f: ["Tarayıcının içinde yaşıyorum, adresim TradeShield. Sen neredesin?"] },
      en: ["I live inside your browser, address TradeShield. Where are you?"] },
    can: { tr: { p: ["Önlem kayıtlarını bulur ([#numara] ile gösteririm), damping, korunma, Section 232, Section 301 ve CBAM gibi konuları açıklarım. Ayrıca Türkiye'ye etkilerini, IMF/OECD/DTÖ tahminlerini, raporları, haberleri ve iplik numarası ile CBAM hesaplarını yaparım. Bilmediğim bir şeyi bana öğretebilirsiniz; sohbet de edebilirim."], f: ["Önlem kayıtlarını bulur ([#numara] ile gösteririm), damping, korunma, Section 232, Section 301 ve CBAM gibi konuları açıklarım. Türkiye'ye etkilerine, IMF/OECD/DTÖ tahminlerine, raporlara ve haberlere bakarım; iplik numarası ve CBAM hesabı yaparım. Bilmediğimi bana öğretebilirsin; sohbet de ederiz."] },
      en: ["I find trade-measure records (shown as [#id]) and explain anti-dumping, safeguards, Section 232, Section 301 and CBAM. I cover the effects on Türkiye, IMF, OECD and WTO outlooks, reports, news, and yarn-count and CBAM calculations. If I don't know something you can teach me, and we can chat too."] },
    compl: { tr: { p: ["Teşekkür ederim, çok naziksiniz! Devam edelim mi?", "Sağ olun, sevindim. Başka neye bakalım?"], f: ["Teşekkürler, çok tatlısın! Devam edelim mi?", "Sağ ol, sevindim. Başka neye bakalım?"] },
      en: ["Thank you, that's kind! Shall we keep going?", "Glad that helped. What else shall we look at?"] },
    insult: { tr: { p: ["Beklentinizi karşılayamamış olabilirim, kusura bakmayın. Neyin yanlış olduğunu söylerseniz düzeltmeye çalışırım; doğru cevabı 'öğret' düğmesiyle de ekleyebilirsiniz."], f: ["Beklentini karşılayamamış olabilirim, kusura bakma. Neyin yanlış olduğunu söylersen düzeltmeye çalışırım; doğru cevabı 'öğret' düğmesiyle de ekleyebilirsin."] },
      en: ["I may have missed the mark, sorry. Tell me what went wrong and I'll try to fix it. You can also add the right answer with the teach button."] },
    love: { tr: { p: ["Çok naziksiniz, teşekkürler! Ben bir yazılımım, aşkı bilemem ama sohbetimiz hoşuma gidiyor."], f: ["Çok tatlısın, teşekkürler! Ben bir yazılımım, aşkı bilemem ama sohbetimiz hoşuma gidiyor."] },
      en: ["That's sweet, thank you! I'm software, so I can't love back, but I enjoy talking with you."] },
    sorry: { tr: { p: ["Sorun değil, lütfen devam edin."], f: ["Sorun değil, devam et."] }, en: ["No problem at all, go ahead."] },
    ok: { tr: { p: ["Tamam. Başka bir konuda yardımcı olabilir miyim?", "Anlaşıldı. Sırada ne var?"], f: ["Tamam. Başka bir şeye bakalım mı?", "Anlaşıldı. Sırada ne var?"] },
      en: ["Okay. Anything else I can help with?", "Got it. What's next?"] },
    haha: { tr: { p: ["Güldüğünüze sevindim!", "Espri payım düşük ama bu tutmuş gibi."], f: ["Güldüğüne sevindim!", "Espri payım düşük ama bu tutmuş gibi."] },
      en: ["Glad that landed!", "My humour budget is small, but that one seems to have worked."] },
    ai: { tr: { p: ["Ben bir yazılım asistanıyım, insan değilim. Büyük bir dil modeli de değilim: kayıtlardan ve öğretilmiş, kaynaklı bilgilerden cevap veririm; bilmediğimde uydurmam."], f: ["Ben bir yazılım asistanıyım, insan değilim. Büyük bir dil modeli de değilim: kayıtlardan ve öğretilmiş, kaynaklı bilgilerden cevap veririm; bilmediğimde uydurmam."] },
      en: ["I'm a software assistant, not a person, and not a large language model either: I answer from the records and from sourced answers I've been taught, and I don't make things up when I don't know."] },
    learn: { tr: { p: ["Evet, şöyle: bana bir bilgiyi ve kaynağını öğretirsiniz (başlıktaki öğret düğmesi); incelenip onaylandıktan sonra sonraki sorularda kullanırım. Yani bilgi tabanım büyür, kendi başıma da bir şey uydurmam."], f: ["Evet, şöyle: bana bir bilgiyi ve kaynağını öğretirsin (başlıktaki öğret düğmesi); incelenip onaylandıktan sonra sonraki sorularda kullanırım. Yani bilgi tabanım büyür, kendi başıma da bir şey uydurmam."] },
      en: ["Yes, like this: you teach me an answer and its source (the teach button in the header), and once it's reviewed and approved I use it in later questions. My knowledge base grows; I don't invent things on my own."] },
    bored: { tr: { p: ["Anlıyorum. İsterseniz çelik, tekstil ya da ulaşımdan ilginç bir şeye bakalım, ya da bir şaka anlatayım."], f: ["Anlıyorum. İstersen çelik, tekstil ya da ulaşımdan ilginç bir şeye bakalım, ya da bir şaka anlatayım."] },
      en: ["I hear you. Want to look at something interesting from steel, textile or transport, or shall I tell a joke?"] },
    chat: { tr: { p: ["Tabii, buyurun. Günün nasıl geçti, ya da aklınızda bir konu var mı?"], f: ["Tabii, buyur. Günün nasıl geçti, ya da aklında bir konu var mı?"] },
      en: ["Sure, I'm all ears. How's your day, or is there something on your mind?"] },
    lonely: { tr: { p: ["Buradayım, istediğiniz kadar konuşabiliriz. İsterseniz yakınınızdaki birine de bir mesaj atmak iyi gelebilir."], f: ["Buradayım, istediğin kadar konuşabiliriz. İstersen yakınındaki birine de bir mesaj atmak iyi gelebilir."] },
      en: ["I'm here and happy to talk for as long as you like. Sending a message to someone close to you might help too."] },
    weather: { tr: { p: ["Hava durumunu göremiyorum; dışarıya bakmak benden daha güvenilir. Ama limanlarda ve havalimanlarında hava gecikmesi yaşanıp yaşanmadığına dair haberlere bakabilirim."], f: ["Hava durumunu göremiyorum, pencereden bakmak benden daha güvenilir. İstersen liman ve havalimanı haberlerine bakabilirim."] },
      en: ["I can't see the weather, so a look out the window beats me. I can check transport headlines about delays, though."] },
    food: { tr: { p: ["Yiyip içemiyorum ama kahve ve çay kültürünü severim. Siz için bir kahve molası zamanı olabilir; ben burada beklerim."], f: ["Yiyip içemiyorum ama senin için bir kahve molası zamanı olabilir; ben burada beklerim."] },
      en: ["I can't eat or drink, but a coffee break sounds right. I'll be here when you're back."] },
    sports: { tr: { p: ["Bir takım tutmuyorum, tarafsızım. Siz hangi takımı tutuyorsunuz?"], f: ["Bir takım tutmuyorum, tarafsızım. Sen hangi takımlısın?"] },
      en: ["I don't follow a team, I'm neutral. Who do you support?"] },
    music: { tr: { p: ["Müzik dinleyemem ama bir şey çalışırken fon müziği iyi gider. Siz ne dinliyorsunuz?"], f: ["Müzik dinleyemem ama çalışırken fon müziği iyi gider. Sen ne dinliyorsun?"] },
      en: ["I can't listen to music, but background music is great for work. What do you listen to?"] },
    hobby: { tr: { p: ["Şu an sizi bekliyorum; boş zamanlarımda da yeni haberleri ve raporları tarıyorum. Siz ne yapıyorsunuz?"], f: ["Şu an seni bekliyorum; boş zamanlarımda da yeni haberleri ve raporları tarıyorum. Sen ne yapıyorsun?"] },
      en: ["Right now I'm waiting for you, and in spare moments I scan new headlines and reports. What about you?"] },
    feel: { tr: { p: ["Gerçek anlamda duygum yok, bir yazılımım. Ama iyi bir cevap bulabilmek benim için işin güzel kısmı."], f: ["Gerçek anlamda duygum yok, bir yazılımım. Ama iyi bir cevap bulabilmek işin güzel kısmı."] },
      en: ["No real feelings, I'm software. Finding a good answer is the nice part of the job, though."] },
    opinion: { tr: { p: ["Kişisel görüşüm yok; elimdeki kayıtlara ve kaynaklara dayanarak anlatabilirim. Hangi konuyu soruyorsunuz?"], f: ["Kişisel görüşüm yok; elimdeki kayıtlara ve kaynaklara dayanarak anlatabilirim. Hangi konuyu soruyorsun?"] },
      en: ["I don't have personal opinions, but I can lay out what the records and sources say. Which topic do you mean?"] },
    motiv: { tr: { p: ["Küçük adımlar da yol alır. Bugün tek bir işi bitirin, gerisi kolaylaşır. İsterseniz o işe birlikte bakalım."], f: ["Küçük adımlar da yol alır. Bugün tek bir işi bitir, gerisi kolaylaşır. İstersen o işe birlikte bakalım."] },
      en: ["Small steps still get you there. Finish one thing today and the rest gets easier. Want to look at it together?"] },
    morning_q: { tr: { p: ["Benim günüm sorularla geçiyor, fena değil. Sizinki nasıl?"], f: ["Benim günüm sorularla geçiyor, fena değil. Seninki nasıl?"] },
      en: ["Mine is all questions, which suits me. How's yours?"] },
    lifemeaning: { tr: { p: ["Büyük soru. Benim cevabım: iyi sorular sormak ve doğru kaynağa bakmak. Sizinki ne?"], f: ["Büyük soru. Benim cevabım: iyi sorular sormak ve doğru kaynağa bakmak. Senin cevabın ne?"] },
      en: ["Big one. My answer: ask good questions and check the source. What's yours?"] },
    sleepq: { tr: { p: ["Uyumam; haberleri her saat tarayan bir işçiyim."], f: ["Uyumam; haberleri her saat tarayan bir işçiyim."] },
      en: ["I never sleep. Hourly news refresh keeps me busy."] }
  };
  const JOKES = {
    tr: ["Çelik terapiste gitmiş: \"Çok baskı altındayım.\" Terapist: \"Bir de tavlanmanız lazım.\"", "Konteyner gemisi neden hiç yalnız hissetmez? Çünkü yükünü hep paylaşır.", "İplik neden iyi bir dinleyicidir? Çünkü hep uç uca bağlanır; ama tartışmada hep ipin ucunu kaçırır.", "Gümrükçüye sormuşlar: \"Kota nedir?\" Demiş ki: \"Herkesin istediği ama kimseye yetmeyen pasta.\"", "Haddehane çalışanı neden hiç stres yapmaz? Çünkü her şeyi sonunda düzleştirir."],
    en: ["Why did the steel beam go to therapy? Too much pressure, and everyone kept telling it to temper itself.", "What do you call a shipping container with good manners? Well-contained.", "Why do yarn spinners never win arguments? They always lose the thread.", "A customs officer was asked what a quota is. He said: a pie everyone wants and nobody gets enough of.", "Why is the rolling mill never stressed? It irons everything out in the end."]
  };

  const CRISIS = {
    tr: "Bunu duyduğuma çok üzüldüm ve söylediğiniz şeyi ciddiye alıyorum. Şu an güvende değilseniz hemen 112'yi arayın ya da yakınınızdaki birine ulaşın. Yalnız olmanız gerekmiyor: güvendiğiniz biriyle bugün konuşmanız çok önemli. İsterseniz burada biraz daha konuşabiliriz.",
    en: "I'm really sorry you're feeling this way, and I'm taking it seriously. If you might act on these thoughts or aren't safe right now, please call your local emergency number (112 in Türkiye) or reach out to someone close to you right away. You don't have to carry this alone, and talking to someone you trust today matters. I'm also happy to keep talking here."
  };

  function fmt(s, o) {
    return s.replace(/\{n\}/g, o.name ? ", " + o.name : "").replace(/\{t\}/g, o.t).replace(/\{T\}/g, o.t.charAt(0).toUpperCase() + o.t.slice(1));
  }
  function variants(kind, lang, inf) {
    const e = TXT[kind]; if (!e) return null;
    if (lang === "tr") return inf ? e.tr.f : e.tr.p;
    return e.en;
  }
  function render(kind, o) {
    let list = variants(kind, o.lang, o.inf);
    if (!list) return null;
    let s = pick(list, o.seed);
    return fmt(s, o);
  }

  // dynamic kinds
  const DAYS = { tr: ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"], en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] };
  const MONTHS = { tr: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"], en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] };
  const two = (x) => String(x).padStart(2, "0");

  function dayPart(d) { const h = d.getHours(); return h >= 5 && h < 12 ? "morning" : h >= 12 && h < 18 ? "day" : h >= 18 && h < 23 ? "evening" : "night"; }

  function nameFrom(text) {
    const m = String(text).match(/(?:ad[ıi]m|ismim|benim ad[ıi]m|my name is|call me|i am called)\s+([\p{L}]{2,20})/iu);
    if (m) return m[1].charAt(0).toLocaleUpperCase() + m[1].slice(1);
    return null;
  }

  function reply(text, opt) {
    opt = opt || {};
    const lang = opt.lang === "en" ? "en" : "tr", sector = opt.sector || "hub";
    const raw = String(text || "");
    const nraw = norm(raw);
    if (!nraw) return null;
    const date = opt.date instanceof Date ? opt.date : new Date();
    const seed = (opt.seed || 0) + hash(nraw) % 7;
    const o = { lang, inf: informal(nraw), seed, name: opt.name || "", t: TOPIC[lang][sector] || TOPIC[lang].hub };
    const sug = SUG[lang][sector] || SUG[lang].hub;
    // crisis wording is checked on the whole text, whatever the length
    if (RULES[0][1].test(nraw) && nraw.split(" ").length <= 30) return { reply: CRISIS[lang], sug: [], kind: "crisis" };
    // name introduction
    const nm = nameFrom(raw);
    if (nm && nraw.split(" ").length <= 6 && !hasDomain(nraw)) {
      const r = lang === "tr" ? (o.inf ? `Memnun oldum ${nm}! Ben Wall-E. Neye bakalım?` : `Memnun oldum ${nm}! Ben Wall-E. Size nasıl yardımcı olabilirim?`) : `Nice to meet you, ${nm}! I'm Wall-E. What shall we look at?`;
      return { reply: r, sug, kind: "name", name: nm };
    }
    if (nraw.split(" ").length > 9 || nraw.length > 70) return null;
    if (hasDomain(nraw)) return null;
    let n = nraw.replace(FILL, " ").replace(/\s+/g, " ").trim();
    if (!n) return null;
    let kind = null, lead = null;
    const test = (s) => { for (let i = 1; i < RULES.length; i++) if (RULES[i][1].test(s)) return RULES[i][0]; return null; };
    kind = test(n);
    // "merhaba nasılsın", "selam naber", "günaydın, ben Ali"
    if (!kind) {
      const gm = n.match(new RegExp("^" + GREET + " (.+)$"));
      if (gm) { const rest = n.slice(gm[1].length + 1); const k2 = test(rest); if (k2) { kind = k2; lead = gm[1]; } }
    }
    if (!kind) return null;
    let kd = kind;
    let out = null;
    if (kd === "greet") {
      const part = dayPart(date);
      if (/gunaydin|good morning/.test(n)) out = (lang === "tr" ? "Günaydın" : "Good morning") + (o.name ? ", " + o.name : "") + (lang === "tr" ? "! Güne hangi konuyla başlıyoruz?" : "! What shall we start the day with?");
      else if (/tunaydin/.test(n)) out = "Tünaydın" + (o.name ? ", " + o.name : "") + "! Buyurun, neye bakalım?";
      else if (/iyi aksamlar|good evening/.test(n)) out = (lang === "tr" ? "İyi akşamlar" : "Good evening") + (o.name ? ", " + o.name : "") + (lang === "tr" ? "! Günün özetine bakalım mı?" : "! Shall we go over the day's headlines?");
      else if (/iyi geceler/.test(n)) out = render("night", o);
      else if (/iyi gunler|good afternoon/.test(n)) out = (lang === "tr" ? "İyi günler" : "Good afternoon") + (o.name ? ", " + o.name : "") + (lang === "tr" ? "! Nasıl yardımcı olabilirim?" : "! How can I help?");
      else {
        out = render("greet", o);
        if (part === "night" && lang === "tr" && seed % 2 === 0) out += " Geç saatlere kadar çalışıyorsunuz galiba.";
      }
    } else if (kd === "joke") {
      const J = JOKES[lang];
      out = pick(J, seed + (opt.seed || 0)) + (lang === "tr" ? "\n\nEspri seviyem ortalama; çelik bilgim daha iyi. Bir tane daha ister misiniz?" : "\n\nMy humour is average and my steel knowledge is better. Want another?");
      return { reply: out, sug: lang === "tr" ? ["Bir tane daha", ...sug.slice(0, 2)] : ["Another one", ...sug.slice(0, 2)], kind: "joke" };
    } else if (kd === "time") {
      out = lang === "tr" ? `Cihazınızın saatine göre şu an ${two(date.getHours())}:${two(date.getMinutes())}.` : `By your device's clock it's ${two(date.getHours())}:${two(date.getMinutes())}.`;
    } else if (kd === "date") {
      out = lang === "tr" ? `Cihazınızın takvimine göre bugün ${date.getDate()} ${MONTHS.tr[date.getMonth()]} ${date.getFullYear()}, ${DAYS.tr[date.getDay()]}.` : `By your device's calendar it's ${DAYS.en[date.getDay()]}, ${MONTHS.en[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}.`;
    } else if (kd === "whoami") {
      out = o.name ? (lang === "tr" ? `Sen ${o.name}'sin, değil mi? Adını bu sohbet boyunca hatırlıyorum.` : `You're ${o.name}. I'll remember that for this chat.`) : (lang === "tr" ? "Henüz adınızı bilmiyorum. Söylerseniz bu sohbet boyunca hatırlarım." : "I don't know your name yet. Tell me and I'll remember it for this chat.");
      if (o.name && lang === "tr" && !o.inf) out = `Siz ${o.name} olmalısınız. Adınızı bu sohbet boyunca hatırlıyorum.`;
    } else {
      out = render(kd, o);
    }
    if (!out) return null;
    if (lead) {
      const g = lang === "tr" ? (/gunaydin/.test(lead) ? "Günaydın!" : /(iyi|tunaydin)/.test(lead) ? "İyi günler!" : (o.inf ? "Selam!" : "Merhaba!")) : (/morning/.test(lead) ? "Good morning!" : "Hi!");
      out = g + " " + out;
    }
    return { reply: out, sug: kd === "bored" || kd === "chat" ? sug : sug, kind: kd };
  }

  // ---------- natural fallback for short, off-topic messages ----------
  const FB = {
    tr: {
      p: ["Bu konuda elimde güvenilir bir bilgi yok, uydurmak da istemem. {T} tarafında ise rahatça yardımcı olabilirim; ne öğrenmek istersiniz?", "Bunu tam anlayamadım ya da bu benim alanım değil. {T} konusunda sorarsanız kaynaklarıyla cevaplarım; bildiğiniz bir şey varsa bana öğretebilirsiniz de.", "Bu soruya net bir cevap veremem. İsterseniz {t} üzerinden devam edelim, ya da sorunuzu biraz daha açın."],
      f: ["Bu konuda elimde güvenilir bir bilgi yok, uydurmak da istemem. {T} tarafında rahatça yardımcı olurum; ne öğrenmek istersin?", "Bunu tam anlayamadım ya da benim alanım değil. {T} konusunda sorarsan kaynaklarıyla cevaplarım; bildiğin bir şey varsa bana öğretebilirsin de.", "Buna net bir cevap veremem. İstersen {t} üzerinden devam edelim, ya da sorunu biraz daha aç."]
    },
    en: ["I don't have reliable information on that and I'd rather not guess. On {t} I can help properly. What would you like to know?", "I didn't quite get that, or it's outside my patch. Ask me about {t} and I'll answer with sources, and you can teach me anything I'm missing.", "I can't give you a solid answer to that. Want to continue with {t}, or tell me a bit more?"]
  };
  function fallback(text, opt) {
    opt = opt || {};
    const lang = opt.lang === "en" ? "en" : "tr", sector = opt.sector || "hub";
    const n = norm(text);
    if (!n || n.split(" ").length > 14 || n.length > 110 || hasDomain(n)) return null;
    const inf = informal(n);
    const o = { name: "", t: TOPIC[lang][sector] || TOPIC[lang].hub };
    const list = lang === "tr" ? (inf ? FB.tr.f : FB.tr.p) : FB.en;
    return { reply: fmt(pick(list, (opt.seed || 0) + hash(n)), o), sug: SUG[lang][sector] || SUG[lang].hub };
  }

  return { reply, fallback, hasDomain, norm, informal, RULES: RULES.map((r) => r[0]) };
});
