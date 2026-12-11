// Gün dosyasının kuralları. Tek doğruluk kaynağı burasıdır:
// dogrula.mjs, derle.mjs ve markdown-cevir.mjs aynı sınırları buradan okur.

export const SURUM = 1;
export const BOLUMLER = ["son-dakika", "stratejik", "soylenti"];
export const URETEN = ["ajan", "ayristirici"];

// Karakter sınırları poster yerleşiminden gelir: bundan uzun metin postere sığmak için fazla küçülür.
export const SINIR = {
  kapsam: 220,
  oneCikan: 80,
  baslik: 200,
  ozetMadde: 220,
  ozetEnAz: 1,
  ozetEnCok: 4,
  neden: 240,
  cekince: 240,
  maddeToplam: 1150, // başlık + özet + neden + çekince
  kaynakEnCok: 6,
  maddeEnAz: 1,
  maddeEnCok: 12,
  radarEnCok: 6,
  radarMetin: 260,
  radarKaynak: 60,
};

const metinMi = (v) => typeof v === "string" && v.trim().length > 0;
const tarihMi = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z"));
const izinli = (o, anahtarlar) => Object.keys(o).filter((k) => !anahtarlar.includes(k));

/**
 * Bir gün nesnesini denetler.
 * @param {unknown} gun  JSON'dan okunan nesne
 * @param {string} [beklenenTarih]  Dosya adından gelen tarih (YYYY-AA-GG)
 * @returns {{hatalar: string[], uyarilar: string[]}}
 */
export function denetle(gun, beklenenTarih) {
  const hatalar = [];
  const uyarilar = [];
  const H = (m) => hatalar.push(m);
  const U = (m) => uyarilar.push(m);
  const uzunluk = (yol, metin, sinir) => {
    if (metin.length > sinir) H(`${yol}: ${metin.length} karakter, sınır ${sinir}. Kısaltın.`);
  };

  if (gun === null || typeof gun !== "object" || Array.isArray(gun)) {
    return { hatalar: ["Dosyanın kökü bir nesne olmalı."], uyarilar };
  }

  for (const k of izinli(gun, ["surum", "tarih", "kapsam", "one_cikanlar", "ureten", "maddeler", "radar"])) {
    H(`Bilinmeyen alan: "${k}".`);
  }

  if (gun.surum !== SURUM) H(`"surum" ${SURUM} olmalı.`);
  if (!tarihMi(gun.tarih)) H(`"tarih" YYYY-AA-GG biçiminde olmalı.`);
  else if (beklenenTarih && gun.tarih !== beklenenTarih) H(`"tarih" (${gun.tarih}) dosya adıyla (${beklenenTarih}) aynı olmalı.`);
  if (!URETEN.includes(gun.ureten)) H(`"ureten" şunlardan biri olmalı: ${URETEN.join(", ")}.`);

  if (!metinMi(gun.kapsam)) H(`"kapsam" boş olmamalı.`);
  else uzunluk("kapsam", gun.kapsam, SINIR.kapsam);

  if (gun.one_cikanlar !== undefined) {
    if (!Array.isArray(gun.one_cikanlar) || gun.one_cikanlar.length > 3) H(`"one_cikanlar" en çok 3 öğeli bir dizi olmalı.`);
    else
      gun.one_cikanlar.forEach((o, i) => {
        if (!metinMi(o)) H(`one_cikanlar[${i}] boş olmamalı.`);
        else uzunluk(`one_cikanlar[${i}]`, o, SINIR.oneCikan);
      });
  }

  if (!Array.isArray(gun.maddeler)) H(`"maddeler" bir dizi olmalı.`);
  else {
    if (gun.maddeler.length < SINIR.maddeEnAz || gun.maddeler.length > SINIR.maddeEnCok)
      H(`"maddeler" ${SINIR.maddeEnAz}–${SINIR.maddeEnCok} öğe içermeli; ${gun.maddeler.length} var.`);
    if (gun.maddeler.length && gun.maddeler.length !== 10) U(`Bülten 10 madde hedefler; ${gun.maddeler.length} madde var.`);
    let sonBolum = 0;
    gun.maddeler.forEach((m, i) => {
      const yol = `maddeler[${i}]`;
      if (m === null || typeof m !== "object" || Array.isArray(m)) return H(`${yol} bir nesne olmalı.`);
      for (const k of izinli(m, ["bolum", "onayli", "baslik", "ozet", "neden", "cekince", "kaynaklar"])) H(`${yol}: bilinmeyen alan "${k}".`);

      const b = BOLUMLER.indexOf(m.bolum);
      if (b < 0) H(`${yol}.bolum şunlardan biri olmalı: ${BOLUMLER.join(", ")}.`);
      else {
        if (b < sonBolum) H(`${yol}: bölümler sırayla gelmeli (son-dakika, stratejik, soylenti).`);
        sonBolum = b;
      }
      if (typeof m.onayli !== "boolean") H(`${yol}.onayli true ya da false olmalı.`);
      if (m.bolum === "soylenti" && m.onayli === true) H(`${yol}: söylenti maddesi onaylı olamaz.`);

      let toplam = 0;
      if (!metinMi(m.baslik)) H(`${yol}.baslik boş olmamalı.`);
      else {
        uzunluk(`${yol}.baslik`, m.baslik, SINIR.baslik);
        toplam += m.baslik.length;
        if (/✅/.test(m.baslik) || /^\d+\.\s/.test(m.baslik)) H(`${yol}.baslik numara ya da ✅ içermemeli; onay "onayli" alanındadır.`);
      }

      if (!Array.isArray(m.ozet) || m.ozet.length < SINIR.ozetEnAz || m.ozet.length > SINIR.ozetEnCok)
        H(`${yol}.ozet ${SINIR.ozetEnAz}–${SINIR.ozetEnCok} maddelik bir dizi olmalı.`);
      else
        m.ozet.forEach((o, j) => {
          if (!metinMi(o)) return H(`${yol}.ozet[${j}] boş olmamalı.`);
          uzunluk(`${yol}.ozet[${j}]`, o, SINIR.ozetMadde);
          toplam += o.length;
        });

      for (const [alan, sinir] of [["neden", SINIR.neden], ["cekince", SINIR.cekince]]) {
        const v = m[alan];
        if (v === null || v === undefined) continue;
        if (!metinMi(v)) H(`${yol}.${alan} metin ya da null olmalı.`);
        else {
          uzunluk(`${yol}.${alan}`, v, sinir);
          toplam += v.length;
        }
      }
      if (toplam > SINIR.maddeToplam) H(`${yol}: metinlerin toplamı ${toplam} karakter, sınır ${SINIR.maddeToplam}. Postere sığmaz; kısaltın.`);

      if (!Array.isArray(m.kaynaklar) || m.kaynaklar.length < 1) H(`${yol}.kaynaklar en az bir kaynak içermeli.`);
      else {
        if (m.kaynaklar.length > SINIR.kaynakEnCok) H(`${yol}.kaynaklar en çok ${SINIR.kaynakEnCok} kaynak içerebilir.`);
        m.kaynaklar.forEach((k, j) => {
          if (k === null || typeof k !== "object") return H(`${yol}.kaynaklar[${j}] bir nesne olmalı.`);
          if (!metinMi(k.ad)) H(`${yol}.kaynaklar[${j}].ad boş olmamalı.`);
          if (typeof k.url !== "string" || !/^https:\/\/[^\s]+$/.test(k.url)) H(`${yol}.kaynaklar[${j}].url https:// ile başlayan bir adres olmalı.`);
        });
      }
    });
  }

  if (gun.radar !== undefined) {
    if (!Array.isArray(gun.radar) || gun.radar.length > SINIR.radarEnCok) H(`"radar" en çok ${SINIR.radarEnCok} öğeli bir dizi olmalı.`);
    else
      gun.radar.forEach((r, i) => {
        if (r === null || typeof r !== "object") return H(`radar[${i}] bir nesne olmalı.`);
        if (!metinMi(r.metin)) H(`radar[${i}].metin boş olmamalı.`);
        else uzunluk(`radar[${i}].metin`, r.metin, SINIR.radarMetin);
        if (r.kaynak !== undefined && typeof r.kaynak !== "string") H(`radar[${i}].kaynak metin olmalı.`);
        else if (r.kaynak) uzunluk(`radar[${i}].kaynak`, r.kaynak, SINIR.radarKaynak);
      });
  }

  return { hatalar, uyarilar };
}
