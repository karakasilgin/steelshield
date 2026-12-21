// Publisher allow-list for the news feeds. Anything not listed here is dropped:
// this keeps SEO farms, scrapers, aggregators, blogs and promotional pages out.
// Criteria: established trade/business press, wire services and major financial or national
// newspapers, official bodies and international organisations, and specialist law firms
// that publish trade-remedy analysis. Add a name only after checking the outlet.

const GROUPS = {
  "Steel and metals trade press": ["SteelOrbis", "Steel Orbis", "GMK Center", "EUROMETAL", "Steel Market Update", "BigMint", "Fastmarkets", "Kallanish Commodities", "Steel Times International", "Recycling Today", "Recycling International", "The Fabricator", "Mining.com", "Quantum Commodity Intelligence", "AL Circle", "worldsteel", "World Steel Association", "Shanghai Metals Market", "Metal Bulletin", "Argus Media", "Platts", "S&P Global", "S&P Global Commodity Insights", "BloombergNEF", "Metal Miner", "MetalMiner", "Construction Dive", "The Manufacturer", "Manufacturing.net", "Automotive News", "Interfax", "Interfax-Ukraine", "Kallanish"],
  "Wire services and global business media": ["Reuters", "Bloomberg.com", "Bloomberg", "BNN Bloomberg", "WSJ", "The Wall Street Journal", "Barron's", "Financial Times", "FT.com", "CNBC", "The Guardian", "BBC", "BBC News", "DW.com", "AP News", "Associated Press", "AFP", "Nikkei Asia", "The Japan Times", "Yahoo Finance", "Yahoo Finance UK", "Yahoo! Finance Canada", "MarketScreener", "marketscreener.com", "www.marketscreener.com", "Morningstar", "Investing.com", "Investing.com Türkiye", "CME Group", "The Globe and Mail", "The Economist", "Politico", "POLITICO Europe", "Euractiv", "The Brussels Times", "Agence Europe", "IntelliNews", "Kyiv Post", "The Kyiv Independent", "Ukrainska Pravda"],
  "Official bodies and institutions": ["EBRD", "European Commission", "Department of Energy (.gov)", "Valtioneuvosto", "OECD", "WTO", "World Trade Organization", "Anadolu Ajansı", "Anadolu Agency", "TRT Haber", "TRT World"],
  "Trade-law firms": ["Sandler, Travis & Rosenberg, P.A.", "Akin Gump Strauss Hauer & Feld LLP", "EU Law Live"],
  "Indian business press": ["The Economic Times", "Business Standard", "Livemint", "BusinessLine", "The Hindu BusinessLine", "The Hindu", "The Indian Express", "Hindustan Times", "The Financial Express", "Moneycontrol.com", "CNBC TV18", "NDTV Profit", "Business Today", "The Times of India", "ET Manufacturing"],
  "Turkish national and business press": ["EKOTÜRK", "Ekonomim", "Dünya Gazetesi", "Dünya", "Bloomberg HT", "Bloomberght", "Hürriyet", "Hürriyet Daily News", "Habertürk", "Milliyet", "Sabah", "Daily Sabah", "Cumhuriyet", "Sözcü Gazetesi", "Sözcü", "Türkiye Gazetesi", "Aydınlık", "DHA | Demirören Haber Ajansı", "İhlas Haber Ajansı", "Para Analiz", "Foreks.com", "Bigpara", "Anka Haber", "Ekonomi Gazetesi", "Sanayi Gazetesi", "Patronlar Dünyası", "Dünya Gazetesi", "NTV", "CNN Türk", "TRT Haber"],
  "Other quality regional press": ["The Nation (Pakistan )", "The News International", "ProPakistani", "Mail & Guardian", "Moneyweb", "News24", "Financial Mail", "BusinessToday Malaysia", "Vietnam Economic Times", "Romania Insider", "The Diplomat Bucharest", "Wales Online", "Business News Wales", "Canadian Manufacturing", "Pittsburgh Business Times", "Daily Excelsior"],
};

export const TRUSTED_GROUPS = GROUPS;
export const normPub = (s) => String(s || "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "").replace(/\s+/g, " ").trim();
export const TRUSTED = new Set(Object.values(GROUPS).flat().map(normPub));
export const isTrusted = (publisher) => TRUSTED.has(normPub(publisher));

// Headlines must be in English or Turkish (Latin script). Drops Korean, Cyrillic, Arabic, CJK, Thai ...
export function isEnTr(title) {
  const letters = String(title || "").match(/\p{L}/gu) || [];
  if (!letters.length) return false;
  const latin = letters.filter((c) => /\p{Script=Latin}/u.test(c)).length;
  return latin / letters.length >= 0.9;
}

export const keepItem = (it) => isTrusted(it.s) && isEnTr(it.t);
