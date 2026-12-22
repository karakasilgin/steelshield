// Publisher allow-list for the news feeds. Anything not listed here is dropped:
// this keeps SEO farms, scrapers, aggregators, blogs and promotional pages out.
// Criteria: established trade/business press, wire services and major financial or national
// newspapers, official bodies and international organisations, and specialist law firms
// that publish trade-remedy analysis. Add a name only after checking the outlet.

const GROUPS = {
  "Steel and metals trade press": ["SteelOrbis", "Steel Orbis", "GMK Center", "EUROMETAL", "Steel Market Update", "BigMint", "Fastmarkets", "Kallanish Commodities", "Steel Times International", "Recycling Today", "Recycling International", "The Fabricator", "Mining.com", "Quantum Commodity Intelligence", "AL Circle", "worldsteel", "World Steel Association", "Shanghai Metals Market", "Metal Bulletin", "Argus Media", "Platts", "S&P Global", "S&P Global Commodity Insights", "BloombergNEF", "Metal Miner", "MetalMiner", "Construction Dive", "The Manufacturer", "Manufacturing.net", "Automotive News", "Interfax", "Interfax-Ukraine", "Kallanish"],
  "Wire services and global business media": ["Reuters", "Bloomberg.com", "Bloomberg", "BNN Bloomberg", "WSJ", "The Wall Street Journal", "Barron's", "Financial Times", "FT.com", "CNBC", "The Guardian", "BBC", "BBC News", "DW.com", "AP News", "Associated Press", "AFP", "Nikkei Asia", "The Japan Times", "Yahoo Finance", "Yahoo Finance UK", "Yahoo! Finance Canada", "MarketScreener", "marketscreener.com", "www.marketscreener.com", "Morningstar", "Investing.com", "Investing.com Türkiye", "CME Group", "The Globe and Mail", "The Economist", "Politico", "POLITICO Europe", "Euractiv", "The Brussels Times", "Agence Europe", "IntelliNews", "Kyiv Post", "The Kyiv Independent", "Ukrainska Pravda"],
  "Official bodies and institutions": ["EBRD", "European Commission", "Department of Energy (.gov)", "Valtioneuvosto", "OECD", "WTO", "World Trade Organization", "Anadolu Ajansı", "Anadolu Agency", "TRT Haber", "TRT World"],
  "Textile and apparel trade press": ["Fibre2Fashion", "Just Style", "just-style.com", "Apparel Resources", "Sourcing Journal", "Textile World", "Apparel Views", "Innovation in Textiles", "Knitting Industry", "Textile Today", "FashionUnited", "FashionNetwork.com", "Common Objective", "Textilwirtschaft", "TextileTechnology.net", "Technical Textiles International", "ITKIB", "İTKİB", "İstanbul Tekstil ve Hammaddeleri İhracatçı Birlikleri", "Hazır Giyim ve Konfeksiyon Sanayicileri Derneği", "TGSD", "Tekstil Teknik", "Ekonomi Gazetesi"],
  "Rail trade press": ["Railway Gazette International", "Railway Gazette", "International Railway Journal", "IRJ", "RailTech.com", "Railway Technology", "Railway Age", "Railway News", "RailwayPro", "Rail Business Daily", "Railjournal", "Rail Insider", "Railway-News", "Mass Transit", "Global Railway Review", "Raillife", "Demiryolu Haber", "RayHaber", "Railway Supply", "RAILMARKET.com"],
  "Maritime trade press": ["Lloyd's List", "TradeWinds", "Splash247", "Seatrade Maritime", "gCaptain", "Maritime Executive", "The Maritime Executive", "Hellenic Shipping News", "Global Trade Magazine", "Safety4Sea", "Offshore Energy", "Riviera Maritime Media", "Ship & Bunker", "Ship Technology", "Marine Insight", "MarineLink", "Marine Log", "Maritime Fairtrade", "Container News", "Freightwaves", "FreightWaves", "JOC.com", "Journal of Commerce", "Denizhaber", "Deniz Haber", "Denizcilik Haber", "Gemi Haber", "Maritime Turkey", "DNV", "Lloyd's Register", "ABS Group", "Clarksons"],
  "Aviation trade press": ["Flight Global", "FlightGlobal", "Aviation Week", "Aviation Week Network", "Aviation International News", "AIN", "Simple Flying", "Aerotime", "AeroTime", "Aviation Business News", "Airline Weekly", "Skift", "Reuters", "Airwise", "Aviation24.be", "Anadolu Havacılık", "Havayolu 101", "Airlines Magazine", "ch-aviation", "EASA", "IATA"],
  "Trade-law firms": ["Sandler, Travis & Rosenberg, P.A.", "Akin Gump Strauss Hauer & Feld LLP", "EU Law Live"],
  "Indian business press": ["The Economic Times", "Business Standard", "Livemint", "BusinessLine", "The Hindu BusinessLine", "The Hindu", "The Indian Express", "Hindustan Times", "The Financial Express", "Moneycontrol.com", "CNBC TV18", "NDTV Profit", "Business Today", "The Times of India", "ET Manufacturing"],
  "Turkish national and business press": ["EKOTÜRK", "Ekonomim", "Dünya Gazetesi", "Dünya", "Bloomberg HT", "Bloomberght", "Hürriyet", "Hürriyet Daily News", "Habertürk", "Milliyet", "Sabah", "Daily Sabah", "Cumhuriyet", "Sözcü Gazetesi", "Sözcü", "Türkiye Gazetesi", "Aydınlık", "DHA | Demirören Haber Ajansı", "İhlas Haber Ajansı", "Para Analiz", "Foreks.com", "Bigpara", "Anka Haber", "Ekonomi Gazetesi", "Sanayi Gazetesi", "Patronlar Dünyası", "Dünya Gazetesi", "NTV", "CNN Türk", "TRT Haber"],
  "Other quality regional press": ["The Nation (Pakistan )", "The News International", "ProPakistani", "Mail & Guardian", "Moneyweb", "News24", "Financial Mail", "BusinessToday Malaysia", "Vietnam Economic Times", "Romania Insider", "The Diplomat Bucharest", "Wales Online", "Business News Wales", "Canadian Manufacturing", "Pittsburgh Business Times", "Daily Excelsior"],
  "German-language business and trade press": ["Handelsblatt", "FAZ.NET", "Frankfurter Allgemeine", "Süddeutsche Zeitung", "WirtschaftsWoche", "manager magazin", "DER SPIEGEL", "DIE WELT", "ZEIT ONLINE", "Börsen-Zeitung", "tagesschau.de", "Deutsche Welle", "DW", "stahl-online.de", "Stahlmarkt", "Industrieanzeiger", "EUWID", "Euractiv Germany", "finanzen.net", "boerse.de", "Reuters Deutschland", "Der Standard", "NZZ", "Neue Zürcher Zeitung", "Die Presse"],
  "Polish-language business press": ["Rzeczpospolita", "Puls Biznesu", "Business Insider Polska", "Bankier.pl", "Money.pl", "Dziennik Gazeta Prawna", "Gazeta Prawna", "Forsal.pl", "Wnp.pl", "PAP", "Polska Agencja Prasowa", "Polskie Radio", "Gazeta Wyborcza", "Parkiet", "Strefa Biznesu", "Interia Biznes"],
  "Russian-language business press": ["Коммерсантъ", "Kommersant", "РБК", "RBC", "Интерфакс", "Interfax", "Ведомости", "Vedomosti", "Forbes.ru", "Известия", "Газета.Ru", "Металлоснабжение и сбыт", "Metal Expert"],
  "Japanese-language business and trade press": ["日本経済新聞", "日経電子版", "Nikkei", "日刊工業新聞", "鉄鋼新聞", "日刊産業新聞", "ロイター", "Bloomberg.co.jp", "朝日新聞", "毎日新聞", "読売新聞", "NHK", "東洋経済オンライン", "ダイヤモンド・オンライン", "Japan Metal Daily", "共同通信", "時事通信"],
  "Chinese-language business and trade press": ["新华网", "Xinhua", "人民网", "中国新闻网", "财新网", "第一财经", "我的钢铁网", "Mysteel", "中国冶金报", "界面新闻", "21世纪经济报道", "证券时报", "上海证券报", "中国证券报", "澎湃新闻", "新浪财经", "东方财富网", "财联社", "每日经济新闻", "经济参考报", "中国经济网"],
};

export const TRUSTED_GROUPS = GROUPS;
export const normPub = (s) => String(s || "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "").replace(/\s+/g, " ").trim();
export const TRUSTED = new Set(Object.values(GROUPS).flat().map(normPub));
export const isTrusted = (publisher) => TRUSTED.has(normPub(publisher));

// Headlines may be in English, Turkish, German, Polish (Latin script), Russian (Cyrillic), Japanese or Chinese.
// Drops Korean, Arabic, Thai and other scripts we do not monitor. The publisher allow-list is the real quality gate.
export function isEnTr(title) {
  const letters = String(title || "").match(/\p{L}/gu) || [];
  if (!letters.length) return false;
  const ok = letters.filter((c) => /\p{Script=Latin}|\p{Script=Cyrillic}|\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Common}/u.test(c)).length;
  return ok / letters.length >= 0.9;
}
export const isSupportedLang = isEnTr;

export const keepItem = (it) => isTrusted(it.s) && isEnTr(it.t);
