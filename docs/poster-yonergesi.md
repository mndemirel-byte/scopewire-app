# Scopewire poster verisi — çalışma yönergesi

Bu belge, günlük bülteni hazırlayan ajanın bülteni yayımladıktan **sonra** izlediği ikinci adımı tanımlar:
o günün bültenini Scopewire'ın poster destesi için kısa bir gün dosyasına çevirmek ve yayımlamak.
Zamanlanmış görevin talimatı kısa tutulur; kurallar burada yaşar ve sürümlenir.

Yayın: https://thescopewire.com/ · Depo: `scopewire-app` · Bültenin kaynağı: `mndemirel-byte/ai-bulten` · Saat dilimi: Europe/Istanbul

## İlke: önce bülten, sonra poster

- Bu adım, ai-bulten akışı **tamamlanıp push edildikten sonra** başlar. Bülten yayımlanamadıysa bu adım atlanır.
- Bu adımdaki hiçbir hata ai-bulten'i etkilemez. ai-bulten deposuna bu adımda **dokunulmaz**.
- Yapı koddan, kısaltma modelden: `scripts/markdown-cevir.mjs` bülteni ayrıştırıp taslak üretir (bölüm, başlık, ✅,
  kaynaklar ve radar hazır gelir). Ajan yalnızca metinleri postere sığacak uzunluğa indirir.
- `scripts/dogrula.mjs` dosyayı denetler. Hata varsa push edilmez.
- Ajan dosya göndermezse `.github/workflows/yedek.yml` 10:30'da bülteni modelsiz çevirip yayımlar. Yani bu adım
  başarısız olsa da poster çıkar; yalnızca metinler kesilmiş olur.

## Günlük akış

Aşağıdaki komutlar `scopewire-app` deposunun kökünde çalışır. `<ai-bulten>` bu oturuma bağlı ai-bulten deposunun yoludur.

```bash
TARIH=$(TZ=Europe/Istanbul date +%F)                       # bugünün tarihi
git push --dry-run origin HEAD:main                         # push erişimi
git checkout main && git pull --rebase -q origin main
ls data/$TARIH.json                                         # varsa "ureten" alanına bak:
#   "ajan"        → bugünün poster verisi zaten var, bitir
#   "ayristirici" → yedek yol devreye girmiş; üzerine yaz ve devam et
mkdir -p _calisma
node scripts/markdown-cevir.mjs <ai-bulten>/_posts/${TARIH:0:7}/$TARIH-gunluk-bulten.md --cikti _calisma/$TARIH.json
#   Taslak: metinler bültendeki gibi uzundur ve denetimden geçmez.
# Taslağı aşağıdaki kısaltma kurallarına göre düzenle ve data/$TARIH.json olarak kaydet.
node scripts/dogrula.mjs data/$TARIH.json                   # "0 hatalı" olana kadar düzelt
git status --short                                          # yalnızca data/$TARIH.json değişmiş olmalı
git add data/$TARIH.json && git commit -m "Poster: $TARIH" && git push origin main
```

`claude/` önekli dal ya da PR açılmaz; doğrudan `main` dalına push edilir. Site `main` dalından yayımlanır.

Push bir kez başarısız olursa `git pull --rebase` yapıp bir kez daha dene. Yine başarısızsa bırak; yedek iş akışı
devreye girer. Özet mesajında bunu tek cümleyle belirt.

Denetim üç denemede geçmiyorsa elle kısaltmayı bırak ve yedek çıktıyı kullan:

```bash
node scripts/markdown-cevir.mjs <ai-bulten>/_posts/${TARIH:0:7}/$TARIH-gunluk-bulten.md --kisalt --cikti data/$TARIH.json
node scripts/dogrula.mjs data/$TARIH.json
```

Push'tan ~2 dakika sonra `https://thescopewire.com/data/index.json` adresini kontrol et; ilk kayıtta bugünün tarihi
görünmeli. Görünmüyorsa 2 dakika bekleyip bir kez daha dene.

## Kısaltma kuralları

Posterde her haber tek ekrana sığar; metin uzadıkça yazı küçülür. Hedef, bültendeki bilgiyi bozmadan kısaltmaktır.

**Dokunulmayanlar** (taslaktan aynen kalır)

1. `surum`, `tarih`, `one_cikanlar`, maddelerin **sırası** ve sayısı.
2. Her maddede `bolum`, `onayli` ve `kaynaklar`. ✅ kararı bültende verilmiştir; burada değiştirilmez.
3. `ureten` alanı `"ajan"` olur.

**Kısaltılanlar**

4. `baslik`: bültendeki başlık. 200 karakteri aşıyorsa ana iddia korunarak kısaltılır; numara ve ✅ yazılmaz.
5. `ozet`: 2–3 madde (en çok 4). Her madde tek, tam bir cümle; hedef 160 karakter, sınır 220.
   İlk madde olayı verir. `Bağlam:`, `İddia:`, `Ayrıntı:` gibi etiketli satırlar etiketsiz düz cümleye çevrilebilir.
6. `neden`: bültendeki "Neden önemli" satırının tek cümlelik hali; sınır 240. Bültende yoksa `null`.
7. `cekince`: bültendeki "Çekince", "Kaynağın niteliği", "Karşı görüş" ya da "Sınırlar" satırının tek cümlelik hali;
   sınır 240. Yoksa `null`. Söylenti maddelerinde kaynağın niteliği ("isimsiz kaynaklar", "resmi teyit yok") **mutlaka** kalır.
8. Bir maddenin başlık + özet + neden + çekince toplamı 1150 karakteri geçemez.
9. `radar`: en çok 6 öğe; `metin` sınırı 260. `kaynak` alanı "Yayıncı, 10 Aralık" biçiminde kalır.
10. `kapsam`: bültendeki Kapsam satırı; sınır 220.

**Editoryal sınırlar**

11. Bültende olmayan hiçbir bilgi, rakam, isim ya da yorum eklenmez. Kaynaklar yeniden okunmaz; tek kaynak bültenin metnidir.
12. Rakamlar, tarihler ve özel adlar bültendekiyle **aynı** yazılır.
13. Atıf korunur: bültende "X'e göre" ile yazılan bir bilgi kısaltılırken de "X'e göre" ile yazılır.
14. Cümleler tamdır; "…" ile yarıda kesilmez. Sığmayan ayrıntı çıkarılır.
15. Bültenin yazım kuralları geçerlidir: sade Türkçe, kısa cümleler, sıfat ve yorum yok.

## Dosya biçimi (özet; tam denetim `scripts/lib/sema.mjs`)

```json
{
  "surum": 1,
  "tarih": "2026-12-11",
  "kapsam": "9 Aralık 2026 ~20:40 – 11 Aralık 2026 ~08:40 (Europe/Istanbul); 36 saatlik pencere",
  "one_cikanlar": ["...", "...", "..."],
  "ureten": "ajan",
  "maddeler": [
    {
      "bolum": "son-dakika",
      "onayli": true,
      "baslik": "...",
      "ozet": ["...", "..."],
      "neden": "...",
      "cekince": null,
      "kaynaklar": [{ "ad": "Yayıncı", "url": "https://..." }]
    }
  ],
  "radar": [{ "metin": "...", "kaynak": "Yayıncı, 10 Aralık" }]
}
```

`bolum` değerleri sırasıyla `son-dakika`, `stratejik`, `soylenti`. Dosya `data/YYYY-AA-GG.json`.
`public/`, `scripts/`, `docs/`, `.github/` ve `vercel.json` dosyalarına bu adımda dokunulmaz.

## Zamanlanmış görevin talimatına eklenecek bölüm

Mevcut günlük talimatın **sonuna** eklenir; öncesi değişmez:

> Bülten yayımlandıktan sonra ikinci adıma geç: bu oturuma bağlı scopewire-app reposundaki docs/poster-yonergesi.md
> dosyasını oku ve "Günlük akış" bölümünü adım adım uygula: bugünün bültenini poster gün dosyasına çevir,
> dogrula.mjs'ten geçir ve doğrudan main dalına push et. claude/ önekli dal veya PR açma. Bülten yayımlanamadıysa bu adımı
> atla. Bu adımdaki bir hata bülteni etkilemez; ai-bulten reposuna bu adımda dokunma. Özet mesajına bir satır ekle:
> poster verisinin durumu (yayımlandı / yedek çıktı kullanıldı / başarısız) ve thescopewire.com bağlantısı.
