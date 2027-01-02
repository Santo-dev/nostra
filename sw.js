// Permet de jouer hors connexion. En ligne, les fichiers du jeu sont toujours revérifiés : une mise à jour apparaît à l'ouverture suivante.
// Les fichiers lourds qui ne bougent pas (moteur 3D, polices, icônes, formes des personnages) sont servis depuis le téléphone. Changer CACHE si l'un d'eux change.
const CACHE = 'nostra-25';
const PAROLI = 'suli mari hiuri arvulu tia occhi pensu aspettu beddru matri stiddra petra casa chiavi acqua cori manu nomu strata pani luci duci jornu amuri ventu crapa porta celu luna notti terra aliva vuci focu figliu'.split(' '); // les photos de U Vocabbulariu
const FILES = ['./', 'index.html', 'style.css', 'faience.css', 'fonts.css', 'game.js', 'parole.js', 'testi/attesa.js', 'testi/fr.js', 'scn/agrigentu.js', 'memoire.js', 'personnages.js', 'crispi.js', 'casa.js', 'campagna.js', 'entrata.js', 'modelli.js', 'chapitre.js', 'raona.js', 'valli.js', 'tempii.js','strada.js', 'culline.js', 'casi.js', 'essai.js', 'decor/campagna.webp', 'ouverture.js', 'duel.js', 'collezioni.js', 'collezioni.css', 'paroli.js', 'plateau.js', 'carreaux.js', 'pitture.js', 'objets.js', 'cahier.js', 'voix.js', 'musique.js', 'moteur.js', 'airs.js', 'personnages/vallee.bin', 'personnages/aragona.bin', 'manifest.webmanifest', 'vendor/three.module.min.js', 'vendor/three.core.min.js', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/vt323-latin-400-normal.woff2', 'fonts/lilita-one-latin-400-normal.woff2', 'fonts/baloo-2-latin-600-normal.woff2', 'fonts/baloo-2-latin-800-normal.woff2', 'fonts/caveat-latin-700-normal.woff2', ...['bang', 'carreau', 'carreau_ko', 'carreau_ok', 'carte_cobalt', 'carte_corail', 'carte_gris', 'carte_vert', 'carta_coppe', 'carta_bastoni', 'carta_spade', 'carta_denari', 'carta_sette', 'carta_dos', 'mazzu', 'couronne', 'drapeau', 'etna', 'fico', 'fleche', 'pani', 'glace', 'gouttiere', 'jauge', 'jeton', 'livre', 'micro', 'oliva', 'panneau', 'paroli', 'crudu', 'plaque_cobalt', 'plaque_corail', 'plaque_vert', 'radio', 'radio_off', 'radio_on', 'sarda', 'sou', 'touche', 'touche_b', 'touche_c', 'touche_r', 'alba_notti_v', 'alba_notti_o', 'alba_matina_v', 'alba_matina_o'].map(n => `ui/${n}.webp`), ...PAROLI.flatMap(k => [`foto/${k}.webp`, `foto/nica/${k}.webp`])];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nostra-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/(voix|vendor\/ort)\/|sons\.json$/.test(u.pathname)) return; // la voix du joueur est gardée à part, par oreille.js
  const fixed = /\/(vendor|fonts|icons|personnages|ui|decor|foto)\//.test(u.pathname);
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
