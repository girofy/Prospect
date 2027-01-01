// App da tortinha: abre na hora e sem internet. Nunca guarda respostas da API aqui.
const CACHE = 'tortinha-v1';
const CASCA = ['/tortinha/', '/tortinha/manifest.webmanifest', '/tortinha/icone-192.png', '/tortinha/icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tortinha-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/tortinha/')) return;
  const chave = e.request.mode === 'navigate' ? '/tortinha/' : e.request;
  const rede = fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(chave, k)); } return r; });
  e.waitUntil(rede.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(chave)).then(g => g || rede));
});
