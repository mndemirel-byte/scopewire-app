#!/usr/bin/env node
// ai-bulten'in günlük Markdown dosyasını Scopewire gün dosyasına çevirir. Model kullanmaz.
//
//   node scripts/markdown-cevir.mjs <bulten.md>              taslak: metinler olduğu gibi, uzun kalabilir
//   node scripts/markdown-cevir.mjs <bulten.md> --kisalt     metinleri sınırlara göre keser; doğrudan yayınlanabilir
//   ... --cikti data/2026-12-11.json                         çıktıyı dosyaya yazar (yoksa ekrana basar)
//
// Taslak, ajanın elle kısaltması içindir (ureten: "ajan"). --kisalt çıktısı yedek yoldur (ureten: "ayristirici").
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { SINIR, SURUM } from "./lib/sema.mjs";

const BOLUM = { "Son Dakika": "son-dakika", "Stratejik Gelişmeler": "stratejik", "Söylentiler": "soylenti" };
const NEDEN_ETIKET = /^(Neden önemli|Önemi):\s*/;
const CEKINCE_ETIKET = /^(Çekinceler|Çekince|Kaynağın niteliği|Karşı görüş|Sınırlar):\s*/;
const KAYNAK_ETIKET = /^Kaynak(lar)?:\s*/;

// Yedek yolda kullanılan, sınırlardan biraz dar hedefler: toplam metin postere rahat sığsın.
const HEDEF = { baslik: 180, ozetMadde: 190, ozetAdet: 3, neden: 190, cekince: 170, radarMetin: 240 };

/** Satır içi Markdown'ı düz metne çevirir. */
function duz(s) {
  return s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:]|$)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Metni cümle sınırında keser; ilk cümle bile sığmıyorsa sözcük sınırında keser. */
export function kisalt(metin, sinir) {
  if (metin.length <= sinir) return metin;
  const cumleler = metin.split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ"“(0-9])/);
  let cikti = "";
  for (const c of cumleler) {
    const aday = cikti ? `${cikti} ${c}` : c;
    if (aday.length > sinir) break;
    cikti = aday;
  }
  if (cikti.length >= Math.min(60, sinir / 2)) return cikti;
  const kesik = metin.slice(0, sinir - 1);
  return kesik.slice(0, Math.max(kesik.lastIndexOf(" "), 1)).replace(/[\s,;:–-]+$/, "") + "…";
}

/** Uzun başlığı önce noktalı virgül, iki nokta ya da virgülde keser. */
function baslikKisalt(baslik, sinir) {
  if (baslik.length <= sinir) return baslik;
  for (const ayrac of ["; ", ": ", ", "]) {
    let kes = baslik.lastIndexOf(ayrac, sinir);
    if (ayrac === ": ") kes = baslik.indexOf(ayrac) > 40 ? baslik.lastIndexOf(ayrac, sinir) : -1;
    if (kes >= 50) return baslik.slice(0, kes).trim();
  }
  return kisalt(baslik, sinir);
}

export function cevir(md, { kisaltilsin = false } = {}) {
  const onMadde = /^---\n([\s\S]*?)\n---\n/.exec(md);
  if (!onMadde) throw new Error("Front matter bulunamadı.");
  const fm = onMadde[1];
  const tarih = /^date:\s*(\d{4}-\d{2}-\d{2})/m.exec(fm)?.[1];
  if (!tarih) throw new Error("Front matter'da date yok.");
  const one_cikanlar = [...fm.matchAll(/^\s+-\s+"?(.+?)"?\s*$/gm)].map((m) => duz(m[1])).slice(0, 3);

  const govde = md.slice(onMadde[0].length);
  const satirlar = govde.split("\n");

  const kapsamSatiri = satirlar.find((s) => /^>\s*Kapsam:/.test(s)) || "";
  let kapsam = duz(kapsamSatiri.replace(/^>\s*Kapsam:\s*/, "")).replace(/[.;]\s*$/, "");
  if (!kapsam) kapsam = tarih;

  const maddeler = [];
  let bolum = null;
  let madde = null;
  let radarHam = "";
  for (const s of satirlar) {
    const h2 = /^##\s+(.+)$/.exec(s);
    if (h2 && !s.startsWith("###")) {
      const ad = Object.keys(BOLUM).find((k) => h2[1].includes(k));
      if (!ad) throw new Error(`Tanınmayan bölüm başlığı: ${h2[1]}`);
      bolum = BOLUM[ad];
      continue;
    }
    const h3 = /^###\s+(?:\d+\.\s*)?(.+)$/.exec(s);
    if (h3) {
      if (!bolum) throw new Error(`Bölüm başlığından önce madde: ${h3[1]}`);
      const onayli = /✅/.test(h3[1]);
      madde = { bolum, onayli, baslik: duz(h3[1].replace(/✅/g, "")), ozet: [], neden: null, cekince: null, kaynaklar: [] };
      maddeler.push(madde);
      continue;
    }
    const radar = /^\*\*Radarda[^*]*\*\*\s*(.*)$/.exec(s);
    if (radar) {
      radarHam = radar[1];
      madde = null;
      continue;
    }
    const m = /^-\s+(.+)$/.exec(s);
    if (!m || !madde) continue;
    const ham = m[1];
    if (KAYNAK_ETIKET.test(ham)) {
      for (const k of ham.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
        madde.kaynaklar.push({ ad: duz(k[1]), url: k[2].replace(/^http:/, "https:") });
      }
      continue;
    }
    const metin = duz(ham);
    if (NEDEN_ETIKET.test(metin) && madde.neden === null) madde.neden = metin.replace(NEDEN_ETIKET, "");
    else if (CEKINCE_ETIKET.test(metin) && madde.cekince === null) madde.cekince = metin.replace(CEKINCE_ETIKET, "");
    else madde.ozet.push(metin);
  }

  const radar = radarHam
    .split(/\s+·\s+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const kaynak = /\s\(((?:[^()]|\([^()]*\))+)\)\.?$/.exec(p);
      const metin = duz(kaynak ? p.slice(0, kaynak.index) : p).replace(/\s*\.$/, "") + ".";
      return { metin, kaynak: kaynak ? duz(kaynak[1]) : "" };
    });

  for (const md2 of maddeler) {
    if (!md2.ozet.length && md2.neden) {
      md2.ozet.push(md2.neden);
      md2.neden = null;
    }
    md2.kaynaklar = md2.kaynaklar.slice(0, SINIR.kaynakEnCok);
  }

  const gun = { surum: SURUM, tarih, kapsam, one_cikanlar, ureten: kisaltilsin ? "ayristirici" : "ajan", maddeler, radar: radar.slice(0, SINIR.radarEnCok) };

  if (kisaltilsin) {
    gun.kapsam = kisalt(gun.kapsam, SINIR.kapsam);
    gun.one_cikanlar = gun.one_cikanlar.map((o) => kisalt(o, SINIR.oneCikan));
    for (const m of gun.maddeler) {
      m.baslik = baslikKisalt(m.baslik, HEDEF.baslik);
      m.ozet = m.ozet.slice(0, HEDEF.ozetAdet).map((o) => kisalt(o, HEDEF.ozetMadde));
      if (m.neden) m.neden = kisalt(m.neden, HEDEF.neden);
      if (m.cekince) m.cekince = kisalt(m.cekince, HEDEF.cekince);
    }
    for (const r of gun.radar) {
      r.metin = kisalt(r.metin, HEDEF.radarMetin);
      r.kaynak = r.kaynak.slice(0, SINIR.radarKaynak);
    }
  }
  return gun;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const dosya = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--cikti");
  if (!dosya) {
    console.error("Kullanım: node scripts/markdown-cevir.mjs <bulten.md> [--kisalt] [--cikti data/YYYY-AA-GG.json]");
    process.exit(2);
  }
  const gun = cevir(readFileSync(dosya, "utf8"), { kisaltilsin: args.includes("--kisalt") });
  const json = JSON.stringify(gun, null, 2) + "\n";
  const cikti = args.includes("--cikti") ? args[args.indexOf("--cikti") + 1] : null;
  if (cikti) {
    writeFileSync(cikti, json);
    console.error(`${cikti} yazıldı (${gun.maddeler.length} madde, ${gun.radar.length} radar).`);
  } else process.stdout.write(json);
}
