# SteelShield

Demir-çelik (GTİP 72/73) ticaret savunma önlemleri izleme aracı: anti-damping, telafi edici vergi, korunma/TRQ, Section 232, CBAM; indirilmiş maliyet simülatörü; WTO vaka listesi; çok dilli (EN, TR, DE, FR, ES, RU, AR); canlı çelik haberleri.

Canlı adres: https://karakasilgin.github.io/steelshield/

## Klasör yapısı (hepsi repo kökünde, `main` dalı)
| Yol | Ne işe yarar |
|---|---|
| `index.html` | Uygulamanın kendisi (tek sayfa) |
| `data.js` | Doğrulanmış karar kayıtları (kaynak bağlantılı) |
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
