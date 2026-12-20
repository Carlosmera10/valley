// Service worker del Almanaque de la granja
// - Primero intenta descargar de internet (así siempre ves la última versión). Si no hay conexión,
//   o tarda más de 3 segundos, usa la copia guardada.
// - Si cambias los archivos de la app, sube el número de CACHE.
const CACHE = "valley-v7";
const FILES = ["./", "index.html", "marco.js", "estilos.css", "datos.js", "guia.js", "ingles.js", "donde.js", "vecinos.js", "app.js", "limpia.js", "escena.js", "inicio.js",
  "app.webmanifest", "icon-192.png", "icon-512.png", "fuentes/jersey-15.woff2", "fuentes/nunito-sans.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  // Solo se borran las cachés de esta app: las demás de carlosmera10.github.io comparten origen.
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("valley-") && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

const guardada = async req => {
  const c = await caches.open(CACHE);
  return (await c.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? c.match("index.html") : undefined);
};

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const red = fetch(req, { cache: "no-cache" }).then(res => {
    if (res.ok && !new URL(req.url).search) { const copia = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copia))); }
    return res;
  });
  e.respondWith((async () => {
    const espera = new Promise(ok => setTimeout(ok, 3000));
    try {
      const r = await Promise.race([red, espera]);
      if (r) return r;
      return (await guardada(req)) || red;
    } catch {
      return (await guardada(req)) || Response.error();
    }
  })());
  red.catch(() => {});
});
