/* Los archivos y la versión se incorporan al crear la versión de producción. */
const scope = self.registration.scope;
const prefix = 'crochetera:' + scope + ':';
const cacheName = prefix + version;
// El alojamiento puede redirigir index.html. Guarda la URL inicial sin redirección.
const homeUrl = scope;
const appFiles = new Set(files.map((file) => new URL(file, scope).href));
appFiles.add(homeUrl);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([...appFiles])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const isNavigation = request.mode === 'navigate';
  if (!isNavigation && !appFiles.has(request.url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    // Estos archivos estáticos tienen el mismo contenido para todas las peticiones.
    const cached = await cache.match(isNavigation ? homeUrl : request, { ignoreVary: true });
    return cached ?? fetch(request);
  })());
});
