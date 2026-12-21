/* SteelShield textile module: Turkish trade-defense records for textile inputs.
   Only records that could be confirmed in at least one named published report are listed.
   The official Ministry of Trade and Resmi Gazete pages could not be opened when this file was built,
   so every record carries verified:false and a link to the report it comes from. Rates and HS codes that the
   reports do not state are left empty (shown as "-"). Check each record against the Resmi Gazete notice before relying on it. */
window.TX_META = { asOf: "2026-12-21", official: "https://ticaret.gov.tr/ithalat/ticaret-politikasi-savunma-araclari/damping-ve-subvansiyon/yururlukteki-onlemler" };
window.TX_DATA = [
  { id: "T1", imp: "TR", tgt: ["CN", "ID", "IN", "MY", "PK", "TH", "VN"], type: "ANTI_DUMPING", st: "DEFINITIVE",
    pn: "Yarns of synthetic and artificial staple fibres", pt: "Sentetik ve suni devamsız liflerden iplikler (kesik elyaf ipliği)",
    notice: "2026/32", eff: "2026-11-18", exp: "2031-11-18", expNote: "Calculated: 5 years from entry into force, as reported", rate: "", hs: "",
    sum: "Expiry review completed; the Ministry decided the measures continue for 5 more years. Duties vary by country and company.",
    sumTr: "Nihai gözden geçirme tamamlandı; önlemlerin 5 yıl daha sürmesine karar verildi. Oranlar ülke ve firmaya göre değişiyor.", upd: "2026-11-18",
    srcs: [{ n: "Resmi Gazete, 18 Nov 2026", u: "https://www.resmigazete.gov.tr/eskiler/2026/11/20261118-5.htm" }, { n: "CNBC-e", u: "https://www.cnbce.com/haberler/7-ulkeden-iplik-ithalatina-5-yil-daha-damping-vergisi-oranlar-belli-oldu-h42055" }, { n: "Foreks", u: "https://www.foreks.com/haber/detay/6afd183f4b1852391446465b/PICNEWS/tr/cin-dahil-7-ulkeden-iplik-ithalatinda-dampinge-karsi-onlemler-5-yil-uzatildi-18-11-26/" }] },
  { id: "T2", imp: "TR", tgt: ["CN", "ID", "MY", "TH", "VN"], type: "ANTI_DUMPING", st: "REVIEW",
    pn: "Polyester textured yarn", pt: "Polyester tekstüre iplik",
    notice: "", eff: "", exp: "", expNote: "", rate: "", hs: "",
    sum: "Expiry review of the definitive anti-dumping measures was opened (reported 29 Jan 2026). The existing measure stays in force during the review.",
    sumTr: "Yürürlükteki kesin damping önlemleri için nihai gözden geçirme soruşturması başlatıldı (29 Ocak 2026 haberi). İnceleme sürerken mevcut önlem yürürlükte kalır.", upd: "2026-01-29",
    srcs: [{ n: "Türkgün (AA), 29 Jan 2026", u: "https://www.turkgun.com/ekonomi/tekstilde-damping-alarmi-cin-ve-4-ulkeye-yeni-ithalat-incelemesi/354603" }] },
  { id: "T3", imp: "TR", tgt: ["GE"], type: "ANTI_DUMPING", st: "DEFINITIVE",
    pn: "Metallised yarn (of textile yarns)", pt: "Dokumaya elverişli ipliklerden metalize iplikler",
    notice: "", eff: "2023-04-06", exp: "", expNote: "", rate: "15% of CIF value (Georgia)", hs: "",
    sum: "Anti-dumping duty of 15% of the CIF value on imports from Georgia, reported on 6 Apr 2023 when the notice was published.",
    sumTr: "Gürcistan menşeli ithalatta CIF bedelinin %15'i oranında dampinge karşı önlem; Tebliğ'in yayımlandığı 6 Nisan 2023'te haberleştirildi.", upd: "2023-04-06",
    srcs: [{ n: "Cumhuriyet, 6 Apr 2023", u: "https://www.cumhuriyet.com.tr/ekonomi/resmi-gazete-duyurdu-bazi-ulkelerden-gelen-iplik-mentese-ve-askiliklarin-ithalatinda-dampinge-karsi-onlem-uygulanacak-2068706" }] },
  { id: "T4", imp: "TR", tgt: [], type: "ANTI_DUMPING", st: "DEFINITIVE",
    pn: "Synthetic and artificial woven fabrics (anti-circumvention extension)", pt: "Suni ve sentetik dokuma kumaşlar (önlemin etkisiz kılınmasına karşı kapsam genişletmesi)",
    notice: "", eff: "2024-02-20", exp: "", expNote: "", rate: "", hs: "",
    sum: "The anti-dumping measure on these fabrics, first started in 2001, was extended to countries used to get around it. The report does not name the countries or give rates.",
    sumTr: "2001'de başlayan damping önlemi, önlemi etkisiz kılmak için kullanılan ülkelere de genişletildi. Haber ülkeleri ve oranları belirtmiyor.", upd: "2024-02-20",
    srcs: [{ n: "Bloomberg HT, 20 Feb 2024", u: "https://www.bloomberght.com/ticaret-bakanligi-ndan-kumasta-haksiz-rekabet-aciklamasi-2347927" }] }
];
