// Service worker: lets the app open and work offline after the first visit.
// Strategy: network first (so you always get the newest template/code when online), cache as fallback.
// Bump CACHE_VERSION if you ever want to force every device to drop its old copy.
const CACHE_VERSION = "leavelicense-v5";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./templates/leave-license-template.docx"
];

async function precache() {
  const cache = await caches.open(CACHE_VERSION);
  await cache.addAll(SHELL);
  // Also keep the built JS/CSS files listed in index.html so the first install works offline straight away.
  try {
    const html = await (await fetch("./index.html", { cache: "reload" })).text();
    const urls = [...html.matchAll(/(?:src|href)="([^"]*assets\/[^"]+)"/g)].map((m) => new URL(m[1], self.registration.scope).href);
    await cache.addAll(urls);
  } catch (error) { /* offline or dev build – the fetch handler will cache files as they are used */ }
}

self.addEventListener("install", (event) => { event.waitUntil(precache().then(() => self.skipWaiting())); });

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith("http")) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && (response.ok || response.type === "opaque")) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then((hit) => hit || (request.mode === "navigate" ? caches.match("./index.html") : Response.error())))
  );
});

// Tapping a notification opens the app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window" }).then((open) => open[0] ? open[0].focus() : self.clients.openWindow("./")));
});
