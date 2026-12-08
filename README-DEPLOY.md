# SteelShield — Canlıya alma rehberi

Bu klasör statik bir sitedir (sunucu/veritabanı yok). Herhangi bir statik barındırmaya olduğu gibi yüklenir.

## 1) Yayınlamadan önce doldurulacaklar (ZORUNLU)
1. `legal.html` içindeki `OP` satırı: şu an işletmeci GitHub kullanıcı adı, iletişim GitHub Issues, hukuk Türkiye/İstanbul, barındırma GitHub Pages olarak ayarlı. Gerçek ticari unvan veya e-posta kullanacaksanız burayı güncelleyin.
2. Alan adı: şu an `https://karakasilgin.github.io/steelshield` olarak ayarlı. Kendi alan adınıza geçerseniz `sed -i 's|https://karakasilgin.github.io/steelshield|https://alanadiniz.com|g' index.html robots.txt sitemap.xml` çalıştırın.
3. Veriyi alan uzmanına doğrulatın (özellikle boş bırakılan şirket bazlı oranlar ve CBAM 2028–2033 katsayıları).
4. Hukuk metinlerini bir avukata okutun (KVKK/GDPR, sorumluluk sınırı).

## 2) Barındırma seçenekleri
**GitHub Pages:** repoya tüm dosyaları yükleyin → Settings → Pages → Branch: main / root. `.nojekyll` hazır. Özel alan adı için Pages ayarında Custom domain. Not: GitHub Pages `_headers` dosyasını uygulamaz; güvenlik başlıkları yerine index.html içindeki CSP meta etiketi çalışır.
**Cloudflare Pages:** repoyu bağlayın, build komutu boş, çıktı dizini `/`. `_headers` otomatik uygulanır.
**Netlify:** klasörü sürükleyip bırakın veya repoyu bağlayın. `_headers` otomatik uygulanır.

Alan adında HTTPS açık olmalı (service worker ve PWA kurulumu için şart).

## 3) Veri güncelleme
- `data.js` (karar kayıtları) ve `wto.js` (WTO vaka listesi) dosyalarını düzenleyip yeniden yükleyin.
- Kullanıcılar sayfada "Sync now" dediğinde yeni dosya çekilir ve değişenler bildirim olarak görünür.
- `index.html`, `i18n.js` veya diğer uygulama dosyalarını değiştirirseniz `sw.js` içindeki `VERSION` değerini artırın (çevrimdışı önbellek yenilensin).

## 4) Canlıya almadan önce kontrol listesi
- [ ] legal.html yer tutucuları dolduruldu
- [ ] set-domain.sh çalıştırıldı
- [ ] HTTPS aktif, www/çıplak alan adı yönlendirmesi yapıldı
- [ ] Telefonda açılış, dil değiştirme, çevrimdışı açılış denendi
- [ ] Veri uzman tarafından doğrulandı
- [ ] (İsteğe bağlı) Google Search Console'a sitemap.xml eklendi

## 5) Pakette OLMAYANLAR
- Sunucu tarafı yok: e-posta/push uyarısı, kullanıcı hesabı, çok kullanıcılı izleme listesi yoktur. Uyarılar yalnızca sayfa açıkken tarayıcıda çalışır.
- Kota kullanım (utilization) beslemesi yok.
- Analitik/çerez yok. Eklerseniz çerez bildirimi ve gizlilik metnini güncelleyin.

## Dosyalar
index.html, data.js, wto.js, i18n.js — uygulama · vendor/ — SheetJS (kendi sunucunuzdan) · fonts/ — Inter ve JetBrains Mono (OFL) · sw.js, manifest.webmanifest, icons/ — PWA · _headers — güvenlik başlıkları · legal.html, 404.html, robots.txt, sitemap.xml
