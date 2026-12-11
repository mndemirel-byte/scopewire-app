// npm test
import test from "node:test";
import assert from "node:assert/strict";
import { denetle, SINIR } from "./lib/sema.mjs";
import { cevir, kisalt } from "./markdown-cevir.mjs";

const BULTEN = `---
layout: post
title: "Günlük Yapay Zeka Bülteni — 1 Ocak 2027"
date: 2027-01-01 09:00:00 +0300
one_cikanlar:
  - "Birinci başlık"
---

> Kapsam: 31 Aralık 2026 ~08:00 – 1 Ocak 2027 ~09:00 (Europe/Istanbul)<br>
> Kaynaklar: örnek<br>
> Yöntem: örnek

## 🔴 Son Dakika

### 1. Örnek şirket yeni modelini duyurdu ✅
- Şirket, modelin **bugün** kullanıma açıldığını yazdı. ${"Uzun bir ayrıntı cümlesi daha var. ".repeat(12)}
- Neden önemli: Rakipler için çıta yükseliyor.
- Çekince: Bağımsız ölçüm henüz yok.
- Kaynak: [Örnek Blog](https://example.com/duyuru) · [Basın](http://example.org/haber)

---

## 🧭 Stratejik Gelişmeler

### 2. İkinci haber
- Tek satırlık özet.
- Kaynak: [Basın](https://example.org/iki)

---

## 🟡 Söylentiler / Doğrulanmamışlar

### 3. Üçüncü haber; resmi teyit yok
- İddia: isimsiz kaynaklara göre görüşmeler sürüyor.
- Kaynak: [Basın](https://example.org/uc)

---

**Radarda (kısa):** Küçük bir haber (Basın, 31 Aralık) · Kaynaksız ikinci haber

*Alt yazı.*
`;

test("ayrıştırıcı bölümleri, onayı, etiketleri ve kaynakları ayırır", () => {
  const g = cevir(BULTEN);
  assert.equal(g.tarih, "2027-01-01");
  assert.deepEqual(g.maddeler.map((m) => m.bolum), ["son-dakika", "stratejik", "soylenti"]);
  assert.equal(g.maddeler[0].onayli, true);
  assert.equal(g.maddeler[0].baslik, "Örnek şirket yeni modelini duyurdu");
  assert.equal(g.maddeler[0].neden, "Rakipler için çıta yükseliyor.");
  assert.equal(g.maddeler[0].cekince, "Bağımsız ölçüm henüz yok.");
  assert.deepEqual(g.maddeler[0].kaynaklar[1], { ad: "Basın", url: "https://example.org/haber" });
  assert.ok(!g.maddeler[0].ozet[0].includes("**"));
  assert.deepEqual(g.radar, [
    { metin: "Küçük bir haber.", kaynak: "Basın, 31 Aralık" },
    { metin: "Kaynaksız ikinci haber.", kaynak: "" },
  ]);
});

test("taslak uzun metni reddeder, --kisalt çıktısı denetimden geçer", () => {
  assert.ok(denetle(cevir(BULTEN), "2027-01-01").hatalar.some((h) => h.includes("ozet[0]")));
  const g = cevir(BULTEN, { kisaltilsin: true });
  assert.equal(g.ureten, "ayristirici");
  assert.deepEqual(denetle(g, "2027-01-01").hatalar, []);
});

test("denetleyici yanlış tarihi, bilinmeyen alanı ve onaylı söylentiyi yakalar", () => {
  const g = cevir(BULTEN, { kisaltilsin: true });
  assert.ok(denetle(g, "2027-01-02").hatalar.length > 0);
  assert.ok(denetle({ ...g, fazla: 1 }, "2027-01-01").hatalar.some((h) => h.includes("fazla")));
  const s = structuredClone(g);
  s.maddeler[2].onayli = true;
  assert.ok(denetle(s, "2027-01-01").hatalar.some((h) => h.includes("söylenti")));
});

test("kisalt cümle sınırında keser ve sınırı aşmaz", () => {
  const m = "Birinci cümle burada biter ve yeterince uzundur, altmış karakteri geçer. İkinci cümle de vardır ve o da uzundur.";
  assert.equal(kisalt(m, 90), "Birinci cümle burada biter ve yeterince uzundur, altmış karakteri geçer.");
  assert.ok(kisalt("sözcük ".repeat(80), SINIR.ozetMadde).length <= SINIR.ozetMadde);
});
