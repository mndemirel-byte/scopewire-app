# Scopewire — devir notu

Son güncelleme: 11 Aralık 2026

Bu not, başka bir oturumda işe kaldığı yerden devam edebilmek için yazıldı. Doğruluk kaynağı lokal repodur
(`C:\wsApp\scopwire-app`); yeni çalışma oradaki dosyaların üzerine yapılır.

## Ürün

Scopewire, Günlük Yapay Zeka Bülteni'nin (her sabah, Türkçe, 10 haber + "Radarda") poster destesi olarak okunduğu,
herkese açık bir web uygulamasıdır. Bülteni üreten ai-bulten sitesinden ayrı, ikinci bir üründür.

- Her gün bir deste: kapak, 10 haber posteri, Radarda.
- Dört görünüm modu: Newsprint, Terminal, E-paper, OLED.
- Adres: thescopewire.com (Vercel). Depo: `scopewire-app` (public).

## Durum

| Aşama | Kapsam | Durum |
|---|---|---|
| 1 | Veriden beslenen okuyucu, şema ve denetim, arşiv çevrimi, ana ekrana eklenebilme, Vercel ayarı, yedek iş akışı, ajan yönergesi | Yayında (11 Aralık 2026); kurulum tamamlandı (`docs/KURULUM.md`) |
| 2 | E-posta aboneliği ve bülten gönderimi | Başlanmadı |
| 3 | Bildirim | Başlanmadı |

Site https://thescopewire.com adresinde yayında. Ajan ilk gün dosyasını 12 Aralık 2026 04:40'ta gönderecek; o güne kadarki günler arşiv çevriminden gelir (aşağıda "Arşiv").

## Kesinleşen kararlar

- **ai-bulten değişmez.** Deposuna ve sitesine dokunulmaz. Yalnızca zamanlanmış görevin talimatının sonuna bir bölüm eklenir.
- **Poster verisini aynı ajan üretir.** Bülteni yayımladıktan sonra ikinci adım olarak gün dosyasını yazar ve
  `scopewire-app` deposunun `main` dalına gönderir. Kurallar `docs/poster-yonergesi.md` dosyasındadır.
- **Yedek yol.** Ajan dosya göndermezse `.github/workflows/yedek.yml` 06:40'ta (İstanbul) bülteni modelsiz
  ayrıştırıcıyla çevirip gönderir. Ajan sonradan gönderirse yedek dosyanın üzerine yazar.
- **Barındırma Vercel.** Her gönderimde `node scripts/derle.mjs` çalışır; ayrı bir yayın iş akışı yoktur.
- **Hatalı gün derlemeyi durdurmaz.** Denetimden geçmeyen gün dosyası yayına alınmaz, diğer günler yayımlanır.
  (İlk planda "derleme başarısız olsun" denmişti; tek bozuk dosyanın sonraki günleri de kilitlememesi için değiştirildi.)
- **Arayüz kararları** (v2 prototipinde onaylandı, geri dönülmemeli):
  - Gün seçimi alt menüdeki Arşiv panelinden yapılır; gün sürgüsü denendi ve kaldırıldı.
  - Alt menü: solda logo, ortada Bugün ve Arşiv, sağda Ayarlar; seçili öğe dolu gösterilir. Arşiv'in yanında tarih yazmaz.
  - Sayfa oklarında yazı yoktur, yalnızca işaret; ilk ve son poster düğmeleri vardır.
  - İçerik ile sayfa gezinmesi arasında çizgi yoktur. Üst satır ve alt menü, sert çizgi yerine kıvrım efektiyle ayrılır.
  - E-paper modunda da sayfa geçişi animasyonludur.
  - Logo her mod için ayrı dosyadır; turuncu çizgi dört modda da aynı kalır. Renk filtresi kullanılmaz.
  - Üst satırda logo yoktur; mod düğmeleri ve Tam ekran düğmesi vardır.

## Ana ekran uygulaması (PWA)

`manifest.webmanifest` içinde `display: standalone`; `sw.js` önce ağdan, olmazsa önbellekten sunar (`scopewire-v1`).
Çevrimiçi telefonda yeni CSS ve JS bir sonraki açılışta gelir; önbellek sürümünü değiştirmek gerekmez.

iOS ayarları (11 Aralık 2026):

- **`viewport-fit=cover`** (`index.html`): sayfa çentiğin ve ana ekran çubuğunun altına uzanır; güvenli alanlar
  sayfanın sorumluluğundadır. Bu yüzden:
  - `body` sol ve sağda `env(safe-area-inset-left/right)` payı alır (yatay tutulan iPhone'da çentik için; tarayıcıda da geçerli).
  - Tam ekrandan çıkış düğmesi `.fsx` konumuna `safe-area-inset-top/right` eklenir.
  - Yeni bir `position: fixed` öğe eklenirse o da güvenli alan payı almalıdır.
- **Üst ve alt boşluk** (yalnızca `display-mode: standalone`): `calc(20px + env(safe-area-inset-top/bottom))`.
- **`apple-mobile-web-app-status-bar-style: black-translucent`**: arka plan durum çubuğunun arkasına uzanır;
  durum çubuğu yazısı her zaman beyazdır. iOS bu etiketi yalnızca ana ekrana eklerken okur; değişirse uygulama
  silinip yeniden eklenmelidir.
- **Koyu şerit**: beyaz yazı açık modlarda okunmadığı için standalone'da durum çubuğu yüksekliğinde bir `body::before`
  şeridi vardır. Rengi `--sb` değişkeninden gelir: varsayılan `var(--ink)` (Newsprint, E-paper), Terminal ve OLED'de
  `transparent`. Yeni bir koyu mod eklenirse `--sb: transparent` listesine eklenmelidir; açık modlar kendiliğinden şerit alır.

## Repo yapısı

| Yol | İçerik |
|---|---|
| `data/YYYY-AA-GG.json` | Gün dosyaları; doğruluk kaynağı. Ajan ve yedek iş akışı buraya yazar |
| `public/` | Site: `index.html`, `styles.css`, `app.js`, `sw.js`, `manifest.webmanifest`, logolar, simgeler |
| `public/data/` | Derleme çıktısı (git'e girmez): gün dosyaları ve `index.json` |
| `scripts/lib/sema.mjs` | Gün dosyasının kuralları ve karakter sınırları |
| `scripts/dogrula.mjs` | Denetleyici; push öncesi çalışır |
| `scripts/derle.mjs` | Derleme: denetler, `public/data/` ve `index.json` üretir |
| `scripts/markdown-cevir.mjs` | ai-bulten Markdown'ını gün dosyasına çevirir; `--kisalt` ile yedek çıktı |
| `scripts/sema.test.mjs` | Testler (`npm test`) |
| `.github/workflows/yedek.yml` | Yedek yol |
| `vercel.json` | Derleme komutu, çıktı klasörü, önbellek başlıkları |
| `docs/poster-yonergesi.md` | Ajanın ikinci adımı ve kısaltma kuralları |
| `docs/KURULUM.md` | Bir kerelik kurulum adımları |
| `prototype/poster-deck/` | Onaylanan v2 prototipi (tek dosya, veri gömülü); yalnızca başvuru için |
| `assets/brand/` | Özgün logo |

## Veri

- Gün dosyasının alanları: `surum`, `tarih`, `kapsam`, `one_cikanlar`, `ureten` (`ajan` ya da `ayristirici`),
  `maddeler` (`bolum`, `onayli`, `baslik`, `ozet`, `neden`, `cekince`, `kaynaklar`), `radar` (`metin`, `kaynak`).
- Arşiv: 7 Ekim – 11 Aralık 2026 arası 66 gün çevrildi. 4–10 Aralık elle kısaltılmış (`ureten: ajan`),
  diğer 59 gün ayrıştırıcı çıktısıdır; bunlarda bazı cümleler "…" ile kesilmiştir.
- Okuyucu açılışta `data/index.json` dosyasını okur, son günü gösterir; diğer günleri Arşiv'den seçilince yükler.
- Adres biçimi: `#g20261210-4` (gün ve poster).

## ai-bulten hakkında bilinenler

- Depo `mndemirel-byte/ai-bulten` (public), Jekyll + GitHub Pages. Bültenler
  `_posts/YYYY-AA/YYYY-AA-GG-gunluk-bulten.md`; her gün 04:40'ta (İstanbul) başlayan görevle ~04:50'de yayımlanır.
- Ajan bir Claude zamanlanmış görevidir; kuralları `docs/bulten-yonergesi.md`, denetleyicisi `scripts/dogrula.py`.
  Doğrudan `main` dalına gönderir.
- Biçim sabittir: üç bölüm, 10 madde, etiketli satırlar (Neden önemli, Çekince, Kaynağın niteliği, Kaynak),
  `**Radarda (kısa):**` satırı. Ayrıştırıcı bu biçime dayanır; biçim değişirse `markdown-cevir.mjs` güncellenmelidir.

## Denenenler

- 66 günün tamamı denetimden geçti.
- 66 gün × 12 poster, dört modda ve iki ekran boyutunda (1280×800, 390×780) tarandı; taşan poster yok.
- Derin bağlantı, Arşiv'den gün seçimi, Bugün, hata durumu ve service worker kaydı yerel sunucuda denendi.
- Vercel'de derleme ve `main` push'larında otomatik dağıtım çalışıyor (~3 sn).
- Yedek iş akışı GitHub'da elle tetiklendi ("zaten var" yolu); üretim adımları yerelde, push edilmeden denendi.
- Denenmeyenler: gerçek dokunmatik cihaz, iPhone'da ana ekran uygulamasının güvenli alanları ve durum çubuğu şeridi,
  yedek iş akışının Actions içinden push etmesi, ajanın ikinci adımı (ilk çalışma 12 Aralık 04:40).

## Sıradaki adımlar

1. iPhone'da ana ekran uygulamasını dört modda denemek: üst ve alt boşluk, durum çubuğu şeridi, yatay kullanım.
2. İlk hafta ajanın gün dosyalarını izlemek; kısaltma kurallarını gerekirse yönergede düzeltmek.
3. 2. aşama: e-posta aboneliği. ai-bulten'in RSS beslemesi (`/feed.xml`) bir bülten servisine bağlanarak başlanabilir.
   Kişisel veri toplandığı için açık rıza, abonelikten çıkma ve aydınlatma metni gerekir.
4. 3. aşama: bildirim. Küçük bir sunucu işlevi ve zamanlayıcı Vercel'de durabilir.
