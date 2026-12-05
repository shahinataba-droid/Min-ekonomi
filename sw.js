// Service worker: gör appen installerbar och användbar utan nätverk.
// CACHE-namnet innehåller en kontrollsumma av app.js, vilket är signalen
// webbläsaren behöver för att hämta en ny version i stället för den cachade.
const CACHE = "min-ekonomi-launcher-403";
const ASSETS = ["./", "./index.html", "./app.js?v=110b9e3203", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./ekonomi-beta.html", "./me-v4.webmanifest", "./me-v4-icon-192.webp", "./me-v4-icon-512.webp"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("min-ekonomi-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Appfilerna hämtas nätverk-först när det finns uppkoppling, med cachen som
// reserv offline.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const isAppShell =
    url.origin === location.origin &&
    (url.pathname.endsWith("/") || url.pathname.endsWith("index.html") || url.pathname.endsWith("app.js") || url.pathname.endsWith("ekonomi-beta.html") || url.pathname.endsWith(".webmanifest"));

  if (isAppShell) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (!res.ok) return res;
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(e.request).then((hit) => hit || caches.match(url.pathname.endsWith("ekonomi-beta.html") ? "./ekonomi-beta.html" : url.pathname.endsWith("/") || url.pathname.endsWith("index.html") ? "./index.html" : e.request, {ignoreSearch:true}).then(cached=>cached||Response.error())))
    );
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).catch(() => Response.error())));
});
