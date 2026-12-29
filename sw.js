// Rede primeiro, sempre conferindo se há versão nova (o GitHub manda guardar por 10 min); sem internet, com erro ou depois de 3 s, usa a última versão guardada.
const CACHE = 'meu-ritmo';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'calculo.js', 'icone.png', 'manifest.webmanifest']))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const rede = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); } return r; });
  const boa = rede.then(r => { if (!r.ok) throw 0; return r; }), demora = new Promise((_, erro) => setTimeout(erro, 3000));
  e.respondWith(Promise.race([boa, demora]).catch(async () => await caches.match(e.request) || rede));
});
