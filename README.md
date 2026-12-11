# Scopewire

Günlük Yapay Zeka Bülteni'nin poster destesi olarak okunduğu web uygulaması: https://thescopewire.com/

Her gün bir deste: kapak, 10 haber posteri ve Radarda. Dört görünüm modu: Newsprint, Terminal, E-paper, OLED.

## Nasıl çalışır

1. Bülten ajanı her sabah [ai-bulten](https://github.com/mndemirel-byte/ai-bulten)'i yayımlar, ardından o günün
   poster verisini `data/YYYY-AA-GG.json` olarak bu depoya gönderir.
2. Vercel her gönderimde `node scripts/derle.mjs` çalıştırır: gün dosyalarını denetler, geçerli olanları ve tarih
   listesini `public/data/` altına yazar.
3. Okuyucu (`public/`) açılışta tarih listesini okur ve son günü gösterir.

Ajan dosya göndermezse `.github/workflows/yedek.yml` bülteni modelsiz çevirip gönderir.

## Dosyalar

| Yol | Görev |
|---|---|
| `data/` | Gün dosyaları (doğruluk kaynağı) |
| `public/` | Site |
| `scripts/lib/sema.mjs` | Gün dosyasının kuralları |
| `scripts/dogrula.mjs` | Denetleyici; hata varsa push edilmez |
| `scripts/derle.mjs` | Derleme |
| `scripts/markdown-cevir.mjs` | Bülten Markdown'ından gün dosyası |
| `docs/poster-yonergesi.md` | Ajanın akışı ve kısaltma kuralları |
| `docs/KURULUM.md` | Bir kerelik kurulum |
| `docs/DEVIR.md` | Kararlar, durum, sıradaki adımlar |

## Komutlar

```bash
npm run onizle                                   # derle ve http://localhost:4173 adresinde sun
npm run dogrula                                  # tüm günleri denetle
node scripts/dogrula.mjs data/2026-12-11.json    # tek günü denetle
node scripts/markdown-cevir.mjs <bulten.md> --kisalt --cikti data/2026-12-11.json
npm test
```

Node 20 ya da üstü gerekir; ek paket yoktur.
