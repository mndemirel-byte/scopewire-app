#!/usr/bin/env node
// Gün dosyalarını denetler. Hata varsa 1 ile çıkar; push etmeden önce çalıştırılır.
//   node scripts/dogrula.mjs data/2026-12-11.json
//   node scripts/dogrula.mjs            (data/ altındaki tüm günler)
import { readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { denetle } from "./lib/sema.mjs";

const kok = fileURLToPath(new URL("..", import.meta.url));
const verilen = process.argv.slice(2);
const dosyalar = verilen.length
  ? verilen
  : readdirSync(join(kok, "data"))
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .sort()
      .map((f) => join(kok, "data", f));

let hatali = 0;
for (const yol of dosyalar) {
  const ad = basename(yol);
  const tarih = /^(\d{4}-\d{2}-\d{2})\.json$/.exec(ad)?.[1];
  let sonuc;
  if (!tarih) sonuc = { hatalar: ["Dosya adı YYYY-AA-GG.json biçiminde olmalı."], uyarilar: [] };
  else {
    try {
      sonuc = denetle(JSON.parse(readFileSync(yol, "utf8")), tarih);
    } catch (e) {
      sonuc = { hatalar: [`JSON okunamadı: ${e.message}`], uyarilar: [] };
    }
  }
  if (sonuc.hatalar.length || sonuc.uyarilar.length || verilen.length) {
    console.log(`${sonuc.hatalar.length ? "HATA " : "TAMAM"} ${ad}`);
    sonuc.hatalar.forEach((h) => console.log(`  ✗ ${h}`));
    sonuc.uyarilar.forEach((u) => console.log(`  ! ${u}`));
  }
  if (sonuc.hatalar.length) hatali++;
}
console.log(`${dosyalar.length} dosya denetlendi, ${hatali} hatalı.`);
process.exit(hatali ? 1 : 0);
