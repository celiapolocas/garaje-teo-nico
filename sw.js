// Guarda la app en el móvil para que abra sin internet. Al cambiar archivos, sube el número de versión.
const V = "garaje-v6", FOTOS = "garaje-fotos-v2";
const BASE = ["./", "index.html", "estilo.css", "app.js", "datos.js", "config.js", "pegatina.js", "catalogo.json", "manifest.webmanifest", "fonts/rubik-i.woff2", "fonts/rubik.woff2", "vendor/firebase.js", "icons/hueco.svg", "icons/logo-2.webp", "icons/icon-192.png"];
addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE.map(u => new Request(u, { cache: "reload" })))).then(() => skipWaiting())));
addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("garaje-") && x !== V && x !== FOTOS).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const fijo = /\/(img|vendor|fonts|icons)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(/\/(img|vendor)\//.test(u.pathname) ? FOTOS : V);
    if (fijo) { const g = await caches.match(e.request); if (g) return g; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (x) { return (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" ? caches.match("index.html") : Promise.reject(x)); }
  })());
});
