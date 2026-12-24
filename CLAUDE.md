# Nostra : guide pour continuer le jeu

Jeu 3D (three.js 0.180) pour apprendre le sicilien. Répondre en français. Le site est servi tel quel par GitHub Pages depuis `main` : pas de compilation, pousser sur `main` met le jeu à jour.

## Fichiers
- `index.html` : structure de la page. `style.css` : interface. `fonts.css` et `fonts/` : polices locales.
- `game.js` : tout le jeu, dans l'ordre : outils (`Build`, `patch`), vallée, personnages (`makePerson`, `PEOPLE`), Aragona (`buildRaona`, `buildChiesa`, `PEOPLE_A`, `REG`), jeu (ambiances `MOODS`, rendu, musique, commandes, dialogues, entrées `DOORS`, plan, carte du trajet `RIDE`, caméra, boucle).
- `sw.js` : jeu hors connexion. Changer `CACHE` quand un fichier de `vendor/`, `fonts/` ou `icons/` change. Tout nouveau fichier doit être ajouté à `FILES`.
- `tests/check.py` : à lancer avant chaque envoi (`pip install playwright && playwright install chromium`, puis `python3 tests/check.py`).

## Repères
- Vallée : -z = ouest, -x = sud (mer). Aragona : -z = nord, +x = est. `AR` = on est à Aragona, `inChurch` = dans l'église.
- `REG` : rectangles où l'on marche à Aragona, avec leur hauteur ; le premier qui contient le point gagne, et ils doivent se chevaucher.
- Nouveau lieu où l'on entre : une ligne dans `DOORS`. `calm: true` pour un passage à ciel ouvert (la ruelle de la maison) : ni lumière ni paillettes. Nouveau trajet : `ROAD` et `paintRegion`.
- Chiens errants : `makeDog` (couleurs, taille, zone de promenade) et `dogStep`, rangés dans `RA_.dogs`.
- Mode confort (mal des transports) : `CF`, `comfort`, `calmEdges`, bouton `#cf`, éteint par défaut. Tout nouveau mouvement de caméra doit le respecter : aucune rotation automatique, un fondu (`CF.cut`) à la place des grands mouvements.
- Carte du trajet : à la verticale, pixels fins (`q = 1`) ; à l'horizontale, dessin deux fois plus fin et lissé (`q = 2`, `hi`), nuages de transition, trajet bleu. Toute ville ou route ajoutée doit être vérifiée dans les deux sens (`CITIES` a deux places pour chaque nom).
- `window.nostra` sert aux tests (`set`, `step`, `render`, `act`, `go('raona')`). Avec `window.__test = 1`, la boucle ne démarre pas seule.

- Hauteur de l'écran : toujours `var(--H)` (`style.css`), jamais `100%` ni `100dvh`. Sur l'écran d'accueil de l'iPhone, iOS ouvre une fenêtre trop courte de la barre d'état (WebKit 301108) ; `--H` et le petit script de `index.html` lui font prendre tout l'écran.

## Décisions
- Style 3D doux façon jeu de console, fidèle aux vrais lieux. Trois ambiances, jour à l'ouverture. Plans en pixel art.
- Pensé d'abord pour la verticale, mais l'horizontale doit marcher aussi. Aucun dialogue ne doit demander de défiler.
- Le logo ne contient pas de texte. La police de « Nostra » dans le jeu n'est pas définitive.
- Musique douce, balancement léger de tarentelle (`leggera`). Rien de dur ni d'aigu.
- Sicilien : le parler du lieu. À Agrigente : articles u / a / i, négation « un », ddr, gli, hi, pas de diphtongue. Textes à faire relire par un locuteur natif.

## Limites
- Environ 1 million de triangles affichés au maximum, ombres comprises (téléphone).
- Ne pas reproduire la statue « Icaro caduto » d'Igor Mitoraj, ni celle de la place d'Aragona, ni les vrais tableaux de l'église : le jeu a ses propres créations. Pas de logo de marque sur le van.
- Dépôt public : ne pas y mettre de photos personnelles, d'adresse précise ni de coordonnées GPS.
