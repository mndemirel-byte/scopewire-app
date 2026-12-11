/* Scopewire service worker.
   Strateji: önce ağ, olmazsa önbellek. Böylece çevrimiçiyken her zaman güncel sürüm ve güncel
   bülten gelir; çevrimdışıyken uygulama kabuğu ve daha önce açılmış günler çalışmaya devam eder. */
const ONBELLEK = "scopewire-v1";
const KABUK = [
  "./", "index.html", "styles.css", "app.js", "manifest.webmanifest",
  "logo-newsprint.png", "logo-terminal.png", "logo-epaper.png", "logo-oled.png",
  "icons/icon-192.png", "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a !== ONBELLEK).map((a) => caches.delete(a))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const istek = e.request;
  if (istek.method !== "GET") return;
  const url = new URL(istek.url);
  const kendi = url.origin === self.location.origin;
  const font = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!kendi && !font) return;

  e.respondWith(
    fetch(istek)
      .then((yanit) => {
        if (yanit.ok || yanit.type === "opaque") {
          const kopya = yanit.clone();
          caches.open(ONBELLEK).then((c) => c.put(istek, kopya));
        }
        return yanit;
      })
      .catch(() => caches.match(istek, { ignoreSearch: kendi }).then((y) => y || (istek.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});
