/* Permite abrir la app sin internet. Al publicar cambios, subir el número de versión. */
const PREFIJO = 'calidad-bpm-', CACHE = PREFIJO + 'v1.14.0';
const ARCHIVOS = ['./', 'index.html', 'app.css', 'app.js', 'pdf.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/icon-180.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Solo borra versiones viejas de ESTA app (otras apps pueden compartir la misma dirección).
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const guardado = await c.match(req, {ignoreSearch: true});
    const red = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => guardado || Response.error());
    return guardado || red;
  }));
});
