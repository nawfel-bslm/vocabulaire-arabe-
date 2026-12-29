// Hors connexion : tout est gardé sur l'appareil. En ligne, la page vient du réseau pour avoir la dernière version.
const CACHE = "alisbaah-v2";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png",
  "fonts/nunito-latin-wght-normal.woff2", "fonts/nunito-latin-ext-wght-normal.woff2",
  "fonts/amiri-arabic-400-normal.woff2", "fonts/amiri-arabic-700-normal.woff2",
  "fonts/amiri-latin-400-normal.woff2", "fonts/amiri-latin-700-normal.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("alisbaah-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.includes("/fonts/")) { e.respondWith(caches.match(req).then(hit => hit || fetch(req))); return; }
  const isPage = req.mode === "navigate" || url.pathname.endsWith("/index.html");
  const key = isPage ? "index.html" : req;
  const net = fetch(isPage ? "index.html" : req, { cache: "no-cache" }).then(async r => {
    if (r.ok) { const c = await caches.open(CACHE); await c.put(key, r.clone()); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  // Réseau lent ou absent : après 3 secondes, on ouvre la version gardée sur l'appareil.
  const cached = () => caches.match(key);
  e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error("lent")), 3000))])
    .then(async r => r.ok ? r : (await cached()) || r)
    .catch(async () => (await cached()) || net));
});
