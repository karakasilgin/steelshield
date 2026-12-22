# TradeShield

Üç sektörde ticaret savunma ve düzenleme önlemlerini kaynak bağlantılarıyla izleyen çok sektörlü araç: **demir çelik** (GTİP 72/73: damping, telafi edici vergi, korunma/TRQ, Section 232, CBAM; maliyet simülatörü; WTO vaka listesi), **Türkiye tekstil** (iplik ve kumaş önlemleri, haberler, hesaplayıcılar) ve **ulaşım** (raylı sistemler, denizcilik, havacılık: AB ETS, FuelEU, IMO, ABD Section 301, AB yabancı sübvansiyon soruşturmaları, ReFuelEU; haberler ve hesaplayıcılar). Üst çubuktaki sektör seçiciyle geçiş yapılır. Çok dilli arayüz (EN, TR, DE, FR, ES, RU, AR); Wall-E asistanı kaynaklı ve incelenmiş bilgiyle çalışır.

Canlı adres: https://karakasilgin.github.io/steelshield/

## Klasör yapısı (hepsi repo kökünde, `main` dalı)
| Yol | Ne işe yarar |
|---|---|
| `index.html` | Uygulamanın kendisi (tek sayfa) |
| `data.js` | Doğrulanmış karar kayıtları (kaynak bağlantılı) |
| `textile.js`, `transport.js` | Tekstil ve ulaşım kayıtları (her kayıtta kaynak bağlantısı ve doğrulama durumu) |
| `news-textile.json`, `news-transport.json` | Saatlik Action'ın yazdığı sektör haberleri |
| `wto.js` | WTO Ticaret Çareleri Portalı vaka listesi |
| `i18n.js` | 7 dil çevirileri |
| `news.json` | Haber akışı; GitHub Actions otomatik günceller, elle düzenlemeyin |
| `scripts/fetch-news.mjs` | RSS'ten `news.json` üreten betik |
| `.github/workflows/news.yml` | Her 2 saatte bir haberleri yeniler |
| `sw.js`, `manifest.webmanifest`, `icons/` | Çevrimdışı çalışma ve telefona kurulum (PWA) |
| `fonts/`, `vendor/` | Yazı tipleri ve Excel kütüphanesi (dış sunucuya bağımlılık yok) |
| `legal.html` | Kullanım koşulları, gizlilik, kaynaklar (TR/EN) |
| `404.html`, `robots.txt`, `sitemap.xml`, `.nojekyll` | Site yardımcı dosyaları |
| `_headers` | Cloudflare Pages / Netlify için güvenlik başlıkları (GitHub Pages bunu yok sayar) |
| `tests/site_test.py` | Playwright testi |

## GitHub Pages ayarı (bir kez)
Settings → Pages → Build and deployment → Source: **Deploy from a branch** → Branch: **main** → Folder: **/ (root)** → Save.

## Haberleri ilk kez doldurmak
Actions sekmesi → **Update news** → **Run workflow**. Sonrası otomatik (2 saatte bir).

## Veriyi güncelleme
`data.js` ve `wto.js` dosyalarını düzenleyip commit edin. Kullanıcılar sayfada "Sync now" derse yeni dosya çekilir. `index.html`, `i18n.js` gibi uygulama dosyalarını değiştirirseniz `sw.js` içindeki `VERSION` sayısını artırın (çevrimdışı önbellek yenilensin).

## Kendi alan adınıza geçerken
`index.html`, `robots.txt`, `sitemap.xml` içindeki `https://karakasilgin.github.io/steelshield` adresini yeni alan adıyla değiştirin (sed ile tek komut), Pages ayarında Custom domain girin, `legal.html` içindeki `OP` satırını güncelleyin.

## GitHub Pages dışına taşıma (Cloudflare Pages / Netlify vb.)
1. Depoyu sağlayıcıya bağlayın: build komutu boş, çıktı dizini `/` (kök). `_headers` dosyası (güvenlik başlıkları + önbellek) Cloudflare Pages ve Netlify'da otomatik okunur; Supabase adresi `connect-src` içinde zaten izinlidir.
2. Supabase edge function'larında (`wall-e`, `register`) `ALLOWED` listesine yeni alan adını ekleyip yeniden dağıtın; Supabase Auth ayarında site URL'sini güncelleyin.
3. `index.html`, `robots.txt`, `sitemap.xml` içindeki adresi değiştirin. Saatlik GitHub Action aynı depoya commit atmaya devam eder, sağlayıcı her commit'te otomatik yeniden yayınlar.

## Sınırlar
- Sunucu yok: e-posta/push uyarısı, hesap ve çok kullanıcılı izleme listesi yok; uyarılar yalnızca sayfa açıkken çalışır.
- Yeni önlem kayıtları `data.js` / `wto.js` güncellenince görünür; haberler otomatik gelir ama doğrulanmış veri değildir.
- Bazı şirket bazlı oranlar bilinçli olarak boş ("—"); CBAM 2028–2033 katsayıları resmî kaynakla doğrulanmadı.
- Veri alan uzmanınca, hukuk metinleri avukatça kontrol edilmeden geniş kitleyle paylaşmayın.
