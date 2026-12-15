const CACHE_NAME = "surjya-bakery-v13";
const STATIC_ASSETS = [
  "./index.html","./dashboard.html","./items.html","./item-details.html","./inventory.html",
  "./orders.html","./cart.html","./invoice.html","./customer_view.html","./client_rates.html",
  "./delivery.html","./livesale.html","./subscriptions.html","./suppliers.html","./ledger.html",
  "./records.html","./history.html","./employees.html","./settings.html","./reset-pin.html","./setup.html","./auth.js",
  "./manifest.json","./animations.css","./mobile-fix.css","./animations.js","./print-templates.js","./pdf-templates.js","./pwa-install.js",
  "./icons/logo.png","./icons/icon-192.png","./icons/icon-512.png"
];
// CDN libraries (Firebase SDK, FontAwesome, jsPDF...) — cached so the app opens offline
const CDN_HOSTS = ["www.gstatic.com","cdnjs.cloudflare.com","fonts.googleapis.com","fonts.gstatic.com"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // allSettled: ek file fail ho to poora install fail na ho
      .then(cache => Promise.allSettled(STATIC_ASSETS.map(u => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Firestore live data: hamesha network (Firestore ka apna offline cache hai)
  if (url.hostname.endsWith("googleapis.com") && url.hostname !== "fonts.googleapis.com") return;
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // CDN files: cache first, background me update
  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(req).then(cached => {
        const net = fetch(req).then(res => {
          if (res && (res.status === 200 || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // Apni files: network first, fail ho to cache, page ho to index.html
  event.respondWith(
    fetch(req).then(res => {
      if (res && res.status === 200 && res.type === "basic") {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() =>
      caches.match(req).then(r => r || (req.mode === "navigate" ? caches.match("./index.html") : undefined))
    )
  );
});
