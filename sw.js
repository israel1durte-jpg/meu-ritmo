// Rede primeiro; sem internet, usa a última versão guardada.
const CACHE = 'meu-ritmo';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'calculo.js', 'icone.png', 'manifest.webmanifest']))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); } return r; }).catch(() => caches.match(e.request)));
});
