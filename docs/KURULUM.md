# Kurulum — bir kerelik adımlar

Bu adımlar hesaplarınızda yapıldığı için sizin tarafınızdan atılır. Sıra önemlidir.

## 1. GitHub deposu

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

## 2. Vercel

1. Vercel'de **Add New → Project** ile `scopewire-app` deposunu içe aktarın.
2. Framework Preset: **Other**. Derleme komutu ve çıktı klasörü `vercel.json` dosyasından okunur
   (`node scripts/derle.mjs`, `public`); elle bir şey girmeniz gerekmez.
3. Production Branch: `main`.
4. İlk dağıtım bitince verilen `*.vercel.app` adresinde siteyi açıp son günün geldiğini kontrol edin.

Not: ücretsiz planın ticari kullanım koşullarını kendi durumunuza göre kontrol edin.

## 3. Alan adı

1. Vercel projesinde **Settings → Domains** altına `thescopewire.com` ekleyin (isterseniz `www` de).
2. Vercel'in gösterdiği DNS kayıtlarını alan adını aldığınız yerde girin.
3. Sertifika hazır olunca `https://thescopewire.com/` açılmalı.

## 4. Zamanlanmış görev

1. Claude GitHub App'in erişim listesine `scopewire-app` deposunu ekleyin.
2. Günlük bülten görevinin depo listesine `scopewire-app`'i ikinci depo olarak ekleyin.
3. Görevin talimatının sonuna, `docs/poster-yonergesi.md` dosyasının en altındaki bölümü ekleyin.
   Talimatın mevcut kısmı değişmez.

## 5. İlk deneme

- **Yedek yol:** GitHub'da **Actions → Yedek poster verisi → Run workflow**. O günün dosyası zaten varsa
  "zaten var" deyip çıkar; yoksa bültenden üretip gönderir.
- **Ajan:** Görevi bir kez elle çalıştırın. Özet mesajındaki poster satırına ve
  `https://thescopewire.com/data/index.json` içindeki ilk tarihe bakın.

## Yerelde çalıştırma

```bash
npm run onizle        # derler ve http://localhost:4173 adresinde sunar
npm run dogrula       # data/ altındaki tüm günleri denetler
npm test              # ayrıştırıcı ve denetleyici testleri
```

`public/index.html` dosyasını çift tıklayarak açmak çalışmaz; tarayıcılar `file://` adresinden veri dosyası
yüklemeye izin vermez. `npm run onizle` kullanın.
