// Permet de jouer hors connexion. En ligne, les fichiers du jeu sont toujours revérifiés : une mise à jour apparaît à l'ouverture suivante.
// Les fichiers lourds qui ne bougent pas (moteur 3D, polices, icônes, formes des personnages) sont servis depuis le téléphone. Changer CACHE si l'un d'eux change.
const CACHE = 'nostra-5';
const FILES = ['./', 'index.html', 'style.css', 'fonts.css', 'game.js', 'personnages.js', 'crispi.js', 'casa.js', 'campagna.js', 'entrata.js', 'personnages/vallee.bin', 'personnages/aragona.bin', 'manifest.webmanifest', 'vendor/three.module.min.js', 'vendor/three.core.min.js', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/vt323-latin-400-normal.woff2', ...[500, 600, 700, 800].flatMap(w => ['latin', 'latin-ext'].map(s => `fonts/gantari-${s}-${w}-normal.woff2`))];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nostra-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fixed = /\/(vendor|fonts|icons|personnages)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request, { ignoreSearch: true });
    if (fixed && hit) return hit;
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    // Réseau trop lent : on joue avec la version déjà sur le téléphone, la nouvelle sera prête la fois d'après
    const slow = new Promise(r => setTimeout(() => r(hit), 4000)); net.catch(() => {}); e.waitUntil(net.catch(() => {}));
    return Promise.race([net.catch(() => hit), slow]);
  })());
});
