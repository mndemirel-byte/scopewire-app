# Kurulum — bir kerelik adımlar

Bu adımlar hesaplarınızda yapıldığı için sizin tarafınızdan atılır. Sıra önemlidir.

## Durum (11 Aralık 2026)

| Adım | Durum |
|---|---|
| 1. GitHub deposu | ✅ Tamamlandı |
| 2. Vercel | ✅ Tamamlandı |
| 3. Alan adı | ✅ Tamamlandı |
| 4. Zamanlanmış görev | ✅ Tamamlandı |
| 5. İlk deneme | ⏳ Yedek yol denendi; ajanın ilk çalışması 12 Aralık 04:40'ta |

Aşağıdaki talimatlar, depoyu sıfırdan kurmak gerekirse diye yerinde bırakıldı.

## 1. GitHub deposu ✅

```bash
cd C:\wsApp\scopwire-app
git init -b main
git add .
git commit -m "Scopewire: veriden beslenen okuyucu, 1. aşama"
git remote add origin https://github.com/<hesap>/scopewire-app.git
git push -u origin main
```

- Depo herkese açık (public) olacak.
- `main` dalına "yalnızca PR ile birleştir" türünde bir koruma kuralı **koymayın**: ajan ve yedek iş akışı gün
  dosyasını doğrudan `main` dalına gönderir.
- Yedek iş akışı için: depo **Settings → Actions → General → Workflow permissions** altında
  "Read and write permissions" seçili olmalı.

Yapılan:
- Depo: https://github.com/mndemirel-byte/scopewire-app (public), `main` dalında koruma kuralı yok.
- Actions iş akışı izni "Read and write" olarak açıldı.
- `.gitattributes` ile satır sonları LF'ye sabitlendi: gün dosyalarını hem Windows'taki makine hem Linux'taki
  ajan ve Actions yazar.
- Not: `gh` CLI ile push için token'da `workflow` kapsamı gerekir (`gh auth refresh -h github.com -s workflow`);
  yoksa GitHub `.github/workflows/` altındaki dosyaları reddeder.

## 2. Vercel ✅

1. Vercel'de **Add New → Project** ile `scopewire-app` deposunu içe aktarın.
2. Framework Preset: **Other**. Derleme komutu ve çıktı klasörü `vercel.json` dosyasından okunur
   (`node scripts/derle.mjs`, `public`); elle bir şey girmeniz gerekmez.
3. Production Branch: `main`.
4. İlk dağıtım bitince verilen `*.vercel.app` adresinde siteyi açıp son günün geldiğini kontrol edin.

Not: ücretsiz planın ticari kullanım koşullarını kendi durumunuza göre kontrol edin.

Yapılan:
- Proje `scopewire-app` (Hobby planı) CLI ile oluşturuldu (`vercel link`) ve GitHub deposuna bağlandı;
  `main` dalına her push production'a dağıtılır.
- Vercel adresi: https://scopewire-app.vercel.app — derleme ~3 sn, ilk dağıtımda 66 gün yayımlandı.

## 3. Alan adı ✅

1. Vercel projesinde **Settings → Domains** altına `thescopewire.com` ekleyin (isterseniz `www` de).
2. Vercel'in gösterdiği DNS kayıtlarını alan adını aldığınız yerde girin.
3. Sertifika hazır olunca `https://thescopewire.com/` açılmalı.

Yapılan:
- Alan adı `scopewire.news` yerine `thescopewire.com` oldu; belgeler buna göre güncellendi.
- Vercel'e `thescopewire.com` ve `www.thescopewire.com` eklendi; `www` adresi 308 ile kök alan adına yönlenir.
- DNS GoDaddy'de kaldı (ad sunucuları değişmedi), yalnızca şu kayıtlar girildi:

  | Tür | Ad | Değer |
  |---|---|---|
  | A | `@` | `216.198.79.1` |
  | CNAME | `www` | `eabb7e2d577b1837.vercel-dns-017.com` |

  GoDaddy'nin park sayfası A kayıtları ve `www → @` CNAME'i silindi; `_dmarc` TXT kaydı yerinde bırakıldı.
- SSL: Let's Encrypt, Vercel kendisi yeniler. `http://` ve `www` adresleri HTTPS kök adrese yönlenir.

## 4. Zamanlanmış görev ✅

1. Claude GitHub App'in erişim listesine `scopewire-app` deposunu ekleyin.
2. Günlük bülten görevinin depo listesine `scopewire-app`'i ikinci depo olarak ekleyin.
3. Görevin talimatının sonuna, `docs/poster-yonergesi.md` dosyasının en altındaki bölümü ekleyin.
   Talimatın mevcut kısmı değişmez.

Yapılan:
- Üç adım da tamam. Görevin talimatının sonundaki bölüm `poster-yonergesi.md` ile birebir aynı.

Saatler (Europe/Istanbul):

| Saat | Ne çalışır |
|---|---|
| 04:40 | Günlük AI Bülteni (bulut görevi): bülten, ardından poster gün dosyası |
| 06:00 | Yedek bülten görevi (masaüstü): bülten yayımlanmadıysa yerel kopya hazırlar, push etmez |
| 06:40 | `.github/workflows/yedek.yml`: gün dosyası yoksa bültenden modelsiz üretir (`ureten: ayristirici`) |

## 5. İlk deneme ⏳

- **Yedek yol:** GitHub'da **Actions → Yedek poster verisi → Run workflow**. O günün dosyası zaten varsa
  "zaten var" deyip çıkar; yoksa bültenden üretip gönderir.
- **Ajan:** Görevi bir kez elle çalıştırın. Özet mesajındaki poster satırına ve
  `https://thescopewire.com/data/index.json` içindeki ilk tarihe bakın.

Yapılan:
- Yedek yol elle tetiklendi (11 Aralık): "zaten var" deyip başarıyla çıktı. Üretim adımları (indirme, çevirme,
  denetim) yerelde push edilmeden denendi; çıktı depodaki gün dosyasıyla birebir aynı.
  Actions içinden push adımı henüz gerçek bir günde çalışmadı.
- Ajan elle çalıştırılmadı: bu, bülteni de yeniden yayımlardı. İlk gerçek çalışma 12 Aralık 04:40'ta;
  07:00'de tek seferlik bir kontrol görevi sonucu bildirir. Başarılı sayılması için `data/2026-12-12.json`
  dosyasında `"ureten": "ajan"` olmalı.

## Yerelde çalıştırma

```bash
npm run onizle        # derler ve http://localhost:4173 adresinde sunar
npm run dogrula       # data/ altındaki tüm günleri denetler
npm test              # ayrıştırıcı ve denetleyici testleri
```

`public/index.html` dosyasını çift tıklayarak açmak çalışmaz; tarayıcılar `file://` adresinden veri dosyası
yüklemeye izin vermez. `npm run onizle` kullanın.
