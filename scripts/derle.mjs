#!/usr/bin/env node
// Siteyi derler: data/ altındaki gün dosyalarını denetler, geçerli olanları public/data/ altına
// kopyalar ve tarih listesini (index.json) üretir. Vercel her gönderimde bunu çalıştırır.
//
// Hatalı bir gün dosyası derlemeyi durdurmaz; o gün yayına alınmaz ve hata günlüğe yazılır.
// Böylece tek bir bozuk dosya sonraki günlerin yayınını engellemez.
// Hiç geçerli gün yoksa derleme başarısız olur.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { denetle } from "./lib/sema.mjs";

const kok = fileURLToPath(new URL("..", import.meta.url));
const kaynak = join(kok, "data");
const hedef = join(kok, "public", "data");

rmSync(hedef, { recursive: true, force: true });
mkdirSync(hedef, { recursive: true });

const gunler = [];
let atlanan = 0;
for (const ad of readdirSync(kaynak).sort()) {
  const tarih = /^(\d{4}-\d{2}-\d{2})\.json$/.exec(ad)?.[1];
  if (!tarih) continue;
  let gun, sonuc;
  try {
    gun = JSON.parse(readFileSync(join(kaynak, ad), "utf8"));
    sonuc = denetle(gun, tarih);
  } catch (e) {
    sonuc = { hatalar: [`JSON okunamadı: ${e.message}`], uyarilar: [] };
  }
  if (sonuc.hatalar.length) {
    atlanan++;
    console.error(`ATLANDI ${ad}`);
    sonuc.hatalar.forEach((h) => console.error(`  ✗ ${h}`));
    continue;
  }
  writeFileSync(join(hedef, ad), JSON.stringify(gun));
  gunler.push({ tarih, baslik: gun.maddeler[0].baslik, ureten: gun.ureten });
}

if (!gunler.length) {
  console.error("Geçerli gün dosyası yok; derleme durduruldu.");
  process.exit(1);
}

gunler.sort((a, b) => (a.tarih < b.tarih ? 1 : -1)); // en yeni başta
writeFileSync(join(hedef, "index.json"), JSON.stringify({ surum: 1, guncelleme: new Date().toISOString(), gunler }));
console.log(`${gunler.length} gün yayına hazır (son: ${gunler[0].tarih})${atlanan ? `, ${atlanan} gün hatalı olduğu için atlandı` : ""}.`);
