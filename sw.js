// Offline support: the demo must not depend on the venue's wifi.
// Stale-while-revalidate: serve from cache instantly, refresh in the background.
const CACHE = "r10-v2";
const CORE = [
  "./", "index.html", "manifest.webmanifest", "css/styles.css",
  "js/main.js", "js/engine.js", "js/format.js", "js/audio.js", "js/analytics.js", "js/share.js",
  "js/content/characters.js", "js/content/episode1.js", "js/content/literacy.js", "js/content/credits.js",
  "assets/brand/betway-wordmark.png", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/apple-touch-icon.png",
  "assets/scenes/title.jpg", "assets/scenes/ep1-first-night.jpg", "assets/scenes/ep1-church.jpg", "assets/scenes/ep1-monday.jpg",
  "assets/scenes/ep1-advisor.jpg", "assets/scenes/ep1-closing.jpg", "assets/scenes/home-siphokazi.jpg", "assets/scenes/home-thabo.jpg",
  "assets/scenes/home-lungelo.jpg", "assets/scenes/home-madlamini.jpg", "assets/scenes/home-sizwe.jpg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
