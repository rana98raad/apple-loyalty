// ارفع الرقم عند كل تحديث للملفات
const VERSION = "loyalty-v1";
const SHELL = [
  "./", "index.html", "cashier.html", "config.js", "manifest.json", "css/style.css",
  "js/common.js", "js/customer.js", "js/cashier.js", "js/db.js", "vendor/qrcode.mjs",
  "icons/icon-192.png", "icons/icon-512.png",
];
const SDK = "https://www.gstatic.com/firebasejs/13.5.1/";
const CDN = [
  SDK + "firebase-app.js", SDK + "firebase-firestore.js", SDK + "firebase-auth.js",
  "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL);
    await Promise.allSettled(CDN.map((url) => cache.add(url)));  // فشل CDN لا يلغي التثبيت
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("loyalty-") && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  const local = url.origin === location.origin;
  // طلبات Firestore والمصادقة تذهب للشبكة مباشرة
  if (req.method !== "GET" || (!local && !CDN.includes(url.href))) return;

  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: local });
    const fresh = fetch(req).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    if (hit) {                       // من الكاش فوراً ثم التحديث بالخلفية
      e.waitUntil(fresh.catch(() => {}));
      return hit;
    }
    return fresh;
  })());
});
