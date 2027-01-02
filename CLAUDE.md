# Nostra : guide pour continuer le jeu

Jeu 3D (three.js 0.180) pour apprendre le sicilien. Répondre en français. Le site est servi tel quel par GitHub Pages depuis `main` : pas de compilation, pousser sur `main` met le jeu à jour.

## Fichiers
- `index.html` : structure de la page. `style.css` : placement ; `faience.css` : habillage. `fonts.css` et `fonts/` : polices locales.
- `game.js` : tout le jeu, dans l'ordre : outils (`Build`, `patch`), vallée, habitants de la vallée (`PEOPLE`), Aragona (`buildRaona`, `buildChiesa`, `PEOPLE_A`, `REG`), jeu (ambiances `MOODS`, rendu, musique, commandes, dialogues, entrées `DOORS`, plan, carte du trajet `RIDE`, caméra, boucle).
- `personnages.js` : fabrique des personnages (`makePerson`, `animPerson`, `setFace`, `seated`, version légère `detail`). `personnages/*.bin` : leurs formes calculées à l'avance par ce même code (`python3 tools/personnages.py`), pour que le jeu s'ouvre vite. Aucun modèle 3D extérieur.
- `crispi.js` : Via Francesco Crispi (`buildCrispi`, `slopeCrispi`) ; Via Vittoria Colonna, côté sud en ruine d'après les vidéos de Santo (`buildCrollo`) et maison ocre du côté nord (`buildOcra`). Reçoit les outils de `buildRaona` dans `KIT`.
- `casa.js` : rez-de-chaussée de la maison des arrière-grands-parents, d'après les souvenirs de Santo. Pièces dans `ROOMS`, zones dans `CASA_REG`, objets à regarder dans `RA_.signs` (`in: 'casa'`, `room`, `cam`).
- **Aragona, choix de Santo du 2 janvier 2027** : pas d'arche après le drapeau italien de la mairie ; fond de scène uni avec une banderole, jamais de toile peinte ; palmes simples. La mairie prend les traits du palazzo crème de la Piazza Umberto I : Santo trouve la vraie mairie laide. **Lieu réel : regarder Street View ou ses photos avant de dessiner**, puis comparer au même angle (le bar et la fontaine suivent juillet 2025 ; la statue, elle, reste notre création). **Le bar s'appelle Aurora** : pas de vrai nom de commerce sans autorisation écrite. **La fontaine de la place est à sec**, l'histoire en a besoin : jamais d'eau, ni de bleu au fond, en dehors du souvenir (`monter`, `raona.js`).
- `campagna.js` : campagne autour d'Aragona (`buildCampagna` : relief, parcelles peintes, crêtes, arbres et fermes) et belvédère à droite de l'église (`buildBelvedere`, zone `BELV`). Maisons détaillées en contrebas de la place, derrière la rambarde est (`buildVicini`) : tout bâtiment vu de près doit avoir de vraies façades, les blocs simples (`cityMat`) ne servent qu'au loin. `VUES` = endroits où la caméra se redresse un peu (`vue`) et où le lointain devient net.
- `entrata.js` : bas de Via Roma (`buildEntrata` : palmiers, place du jumelage avec La Louvière `GEMMA`, rue fermée à `FINE` par la préparation de la fête de la saucisse) et placette à l'entrée de Via Francesco Crispi (`buildSlargo`, `SLARGO` : pavé clair, bougainvilliers, fontaine, panneaux, ampoules).
- `modelli.js` : modèles détaillés d'Aragona et de l'ouverture, reçus dans `MO` (lot R1). Voitures (`voiture`, huit types : `paesana`, années 2000, la première qu'on voit en arrivant ; `citta`, `alta`, `elettra`, récentes ; `freccia`, `quadra`, `uovo`, `lapa`, anciennes ; sans logo ni marque), `palmiers`, `festa` (scène), `luminarie` (arches, liste `ARCHI` dans `game.js`), `caisse`, `fenetre`, `plafond`, `plante`, `vivre` (chambre), `sicile`. `quartiers` : depuis la Via Roma, ce qui est caché derrière les façades n'est pas dessiné. Chez lui et dans l'avion, le héros n'a pas son sac à dos. `palazzo` (mairie de la Via Roma), `bar` (devanture), `fontana` et `jarre` : troisième version, 2 janvier 2027.
- `sw.js` : jeu hors connexion. Changer `CACHE` quand un fichier de `vendor/`, `fonts/`, `icons/` ou `personnages/` change. Tout nouveau fichier doit être ajouté à `FILES`.
- `tests/check.py` : à lancer avant chaque envoi (`pip install playwright && playwright install chromium`, puis `python3 tests/check.py`).

## Les textes (lot D1, 1er janvier 2027) : à lire avant d'écrire la moindre phrase
- **Aucune phrase dans le code.** `TX('clé')` : langue du joueur (`testi/fr.js`). `SC('clé')` : sicilien (`scn/agrigentu.js`). Une réplique a la même clé des deux côtés : `dis(n, SC('raona.place.1'), TX('raona.place.1'))`. Mode d'emploi complet, traduction comprise : `testi/LISEZMOI.md`. Outils : `parole.js`.
- Nouvelle phrase : une ligne dans chaque fichier, puis l'appel. Les vraies enseignes et plaques de rue, en italien, restent dans le décor.
- **Un texte se lit au moment de l'afficher**, jamais d'avance : dans une table fixe (habitants, panneaux, portes, adversaires), utiliser un accesseur, `get f() { return TX('…'); }`. Sinon il reste dans l'ancienne langue quand on en change.
- Ne jamais comparer un texte affiché pour décider de quelque chose (`/pain/.test(texte)`) : ajouter un champ à côté.
- Les textes cités plus bas dans ce guide (règles, dialogues, `SENS`, `ORDRES`, `W`…) sont maintenant dans ces fichiers ; `cahier.js` garde les mêmes noms et les relit.
- `python3 tests/testi.py` (à lancer avant chaque envoi) : texte oublié dans le code, clé absente ou inutile, langues comparées au modèle, toute l'histoire jouée dans une langue inventée, changement de langue en pleine partie. `--vite` : sans navigateur, deux secondes.

## Chapitre 1 (ajouté le 26 décembre 2026)
- `chapitre.js` : l'histoire. `ORDRE` et `ETAPES` (but affiché, endroit à rejoindre), scènes, zio Lino qui guide (`guider`), signes au-dessus des têtes, sauvegarde (`localStorage`, clé `nostra-ch1`), écran d'accueil. `N` et `A` : carrefours d'Aragona, pour la flèche et pour les déplacements. Balade libre : `E.libre`, tout est traduit, sans histoire.
- `duel.js` : duels, cahier, fiches de mots, réglage de la radio, leçon du « ddr ». `plateau.js`, `carreaux.js`, `objets.js` : la 3D du duel. **Un seul moteur 3D** : le duel emprunte celui du jeu (`figer`, `photoMonde`, `reprendre` dans `game.js`). Le décor est une photo prise en direct (`SPOTS`, `decorDuel`).
- `cahier.js` : les mots, le poème, les lettres, le contrôle de ce qui est écrit au clavier (les textes sont dans `testi/` et `scn/`). `voix.js` et `oreille.js` : la dictée, facultative (223 Mo dans `voix/m00` à `m08.wasm`).
- `musique.js` : quel air à quel endroit (`LIEUX`), fondus, niveaux égalisés (`DB`). `airs.js`, `moteur.js` : les airs siciliens. `musiques.imposer(id)` pour une scène, `liberer()` ensuite. « Mi votu e mi rivotu » : seulement les moments émouvants.
- `faience.css` : tout l'habillage. **Règle de Santo : tout est en faïence, avec Lilita One et Baloo 2 ; rien ne doit rappeler le style de ses artefacts.**
- `CH` (`game.js`) : ce que l'histoire change au jeu. `CH.muet` = avant la radio, rien n'est traduit. `CH.scene` = scène en cours, commandes bloquées. `n.hors` = habitant absent, `n.va` = habitant conduit par l'histoire.
- Au-dessus d'une tête : rien pour une discussion, « ! » pour un duel, un **soleil de céramique** qui flotte pour un maître (pas de couronne).
- `python3 tests/chapitre.py` joue toute l'histoire ; à lancer avec `tests/check.py`. Dans les tests, `window.__direct = 1` saute l'histoire.

## Repères
- Vallée : -z = ouest, -x = sud (mer). Aragona : -z = nord, +x = est. `AR` = on est à Aragona, `inChurch` = dans l'église.
- `REG` : rectangles où l'on marche à Aragona, avec leur hauteur ; le premier qui contient le point gagne, et ils doivent se chevaucher.
- Nouveau lieu où l'on entre : une ligne dans `DOORS`. `calm: true` pour un passage à ciel ouvert (la ruelle de la maison) : ni lumière ni paillettes. Nouveau trajet : `ROAD` et `paintRegion`.
- Modifier un personnage : changer son `look` dans `PEOPLE` ou `PEOPLE_A` (ou `personnages.js`), lancer `python3 tools/personnages.py`, changer `CACHE` dans `sw.js`, puis `python3 tests/check.py`. Sans cela, il est calculé sur place : le jeu marche, mais s'ouvre plus lentement.
- Expressions : `setFace(p, 'neutre' | 'content' | 'surpris' | 'decu')`, ou `p.smile = 1.5` pour un sourire d'une seconde et demie.
- Chiens errants : `makeDog` (couleurs, taille, zone de promenade) et `dogStep`, rangés dans `RA_.dogs`.
- Mode confort (mal des transports) : `CF`, `comfort`, `calmEdges`, bouton `#cf`, éteint par défaut. Tout nouveau mouvement de caméra doit le respecter : aucune rotation automatique, un fondu (`CF.cut`) à la place des grands mouvements.
- Carte du trajet : à la verticale, pixels fins (`q = 1`) ; à l'horizontale, dessin deux fois plus fin et lissé (`q = 2`, `hi`), nuages de transition, trajet bleu. Toute ville ou route ajoutée doit être vérifiée dans les deux sens (`CITIES` a deux places pour chaque nom).
- Maison : `inCasa` = pièce où l'on est (`inChurch` est vrai aussi). Une seule pièce affichée ; ce qui est accroché à un mur passe par `onWall`, pour disparaître quand la caméra est derrière. `yawC` garde le sens de la manette quand la vue change de pièce.
- **Caméra des rues (`streetCam`) : simple, calme, toujours à la même distance. Jamais de zoom, jamais de rapprochement près d'un mur** (essayé le 26 décembre 2026, violent, refusé par Santo). Dans le sens de la rue, elle reste entre les façades ; en travers, la partie de maison située **entre la caméra et le joueur** s'efface (`uCut`). **Rien de ce qui est devant le joueur ou à côté de lui ne disparaît jamais.** Le mur à effacer est celui où la ligne joueur → caméra sort des rues (`sight`), jamais le bord du rectangle où se trouve le joueur. Si seul un coin de maison s'interpose, la maison reste debout : petit rond autour du joueur (`uHole`) et la vue contourne le coin. Ce qui dépasse dans la rue (balcon, fil) s'efface sur la ligne de vue (`uRue`). Contrôle : comparer des vues au coin de la ruelle de la maison. Face à un mur, la vue tourne doucement vers le côté libre (`bump`). Les murs de `buildRaona` portent `wall: true`.
- Deux sols ne doivent jamais être à la même hauteur au même endroit : ils clignotent sur le téléphone. Utiliser `UNDER` pour celui du dessous, ou les arrêter bord à bord.
- Mauvaises herbes : fournies près de la maison des arrière-grands-parents, rares ailleurs (`garder`). La rue doit rester agréable.
- **Maison des arrière-grands-parents : ne rien ajouter ni changer à la vraie maison ni à sa ruelle** (pots et carreaux refusés par Santo le 26 décembre 2026). On guide par l'interface seulement : étiquette « A casa » visible de toute la rue (`home`, `loin` dans `DOORS`), petite flèche animée dessous qui montre où tourner (`versLa`, `--a`). Le nom complet « A casa d’i catananni » s'affiche à l'intérieur et dans la phrase de Donna Vicenza.
- À l'intérieur, le nom de la pièce reste affiché en haut (`#zone.dedans`).
- Une étiquette de porte ne s'affiche que si la porte se voit depuis la rue (`seen`).
- On entre et on sort en marchant vers la porte (`pushDoor`). On ne court jamais à l'intérieur, et on y marche plus lentement (`regAt0`, `moveHero`). Dans la maison, les passages restent discrets : lueur au sol, petit chevron et nom de près seulement.
- L'intérieur doit correspondre à la façade : une seule porte-fenêtre côté rue.
- Après chaque ajout de maison dans `buildRaona`, remettre `seed` à sa valeur d'avant, sinon toutes les maisons suivantes changent d'allure.
- `window.nostra` sert aux tests (`set`, `step`, `render`, `act`, `go('raona')`). Avec `window.__test = 1`, la boucle ne démarre pas seule.

- Hauteur de l'écran : toujours `var(--H)` (`style.css`), jamais `100%` ni `100dvh`. Sur l'écran d'accueil de l'iPhone, iOS ouvre une fenêtre trop courte de la barre d'état (WebKit 301108) ; `--H` et le petit script de `index.html` lui font prendre tout l'écran.

## Décisions
- Style 3D doux façon jeu de console, fidèle aux vrais lieux. Trois ambiances, jour à l'ouverture. Plans en pixel art.
- Pensé d'abord pour la verticale, mais l'horizontale doit marcher aussi. Aucun dialogue ne doit demander de défiler.
- Personnages, design validé par Santo le 26 décembre 2026 : yeux en points, cheveux en grosses masses simples dont le contour est un seul trait net (surtout autour des oreilles), pas de picots à la nuque, un signe fort par personnage, foulard de Nonna Rosa uni. 12 000 triangles au plus par personnage.
- Le logo ne contient pas de texte. La police de « Nostra » dans le jeu n'est pas définitive.
- Musique douce, balancement léger de tarentelle (`leggera`). Rien de dur ni d'aigu.
- Sicilien : le parler du lieu. À Agrigente : articles u / a / i, négation « un », ddr, gli, hi, pas de diphtongue. Textes à faire relire par un locuteur natif.

## Limites
- Environ 1 million de triangles affichés au maximum, ombres comprises (téléphone).
- Ne pas reproduire la statue « Icaro caduto » d'Igor Mitoraj, ni celle de la place d'Aragona, ni les vrais tableaux de l'église, ni le vrai mineur de la place du jumelage (œuvre d'un sculpteur ; le cadre, lui, est fidèle) : le jeu a ses propres créations. Pas de logo de marque sur le van.
- Dépôt public : ne pas y mettre de photos personnelles, d'adresse précise ni de coordonnées GPS.

### Avant la radio, après la radio (26 décembre 2026)
- Avant la radio (`CH.muet`), rien n'est traduit, mais chaque réplique décrit le geste : dans `dis`, un texte français qui commence par `*` s'affiche en bleu.
- `regler` (duel.js) : explication, test de niveau en trois phrases, résultat modifiable, puis la station.
- Étapes `visite` (Donna Vicenza, mot « matri ») et `place` (Zu Pè et Don Cicciu, mot « pensu ») entre la radio et le départ.
- Bar : la vue y est bornée, donc `yaw` l'est aussi. Garder 60 cm de passage entre les meubles. `tests/bar.py` vérifie qu'on ressort de partout.
- Zio Lino en route (`guider`) : il ouvre la marche, attend si le joueur s'arrête, et suit sa trace dès qu'il est dépassé ou semé. `tests/gino.py`.
- Voix : un morceau raté est redemandé, les morceaux reçus restent en cache, et un échec laisse le joueur dans la leçon avec « Réessayer ». `nostra-voix` (localStorage) signale un chargement coupé par la mort de la page.
- Cahier : vieux cuir, pages jaunies. Icônes d'objets : `python3 tools/icone.py livre`.
- Musique : seulement les airs d'`airs.js` ; `leggera` ne se joue plus.
- Voix dans le dépôt depuis le 27 décembre 2026, à la demande de Santo : `voix/m00` à `m08.wasm` (223 Mo) et `vendor/ort/`. Téléchargée seulement si le joueur accepte ; hors de la liste de `sw.js`. Ne pas la modifier sans raison : chaque version alourdit le dépôt pour toujours. Si les fichiers manquent, `V.fichiers()` le détecte.

### Accueil et ouverture (27 décembre 2026, version 2, lot 1)
- `ouverture.js` : écran d'accueil (terrasse sur la mer, l'Etna) et séquence d'ouverture d'environ 70 secondes : pluie, vieille caisse de Nonna (photo, adresse, clés), valise, avion, Sicile vue du ciel (la Calabre derrière), taxi de Giusy, arrivée devant Aragona. Chaque plan est une petite scène à part (`plan`), jetée à la fin. `OUV.vue` existe : `render()` la dessine à la place du monde.
- Caméra : `P.film` = clés [seconde, position, regard, zoom], à la verticale puis à l'horizontale. En mode confort, plan fixe (`P.fixe`) et fondus.
- **« Passer » reste grisé jusqu'à l'étiquette des clés** (demande de Santo) : l'adresse est indispensable.
- Ne jamais nommer le pays de départ. Aucune image de la Vallée avant d'y arriver.
- Musique : `mivotu` (émotion), `ciuri` (avion, arrivée), `napoletana` (taxi, coupée net par les chèvres).
- Aragona de loin suit une vraie vue : village étalé, colline boisée à gauche, palais Naselli à droite sur la crête.
- Les gens croisés sur la route (Turiddu, Rusiddra, Nonna Rosa, Don Tanu, Calò, Lucas dans l'avion) sont ceux qu'on rencontrera dans la Vallée.
- `makeTaxi` et `makeGoat` servent aussi au jeu. Appelés depuis l'ouverture, ils ne touchent pas à `seed` : le village se construit pendant ce temps.
- Le visage du héros : `tete(expression, durée)` dans `chapitre.js`, puis neutre.
- `tests/ronde.py` : photos de contrôle partout où l'on marche, en planches par zone.

## Regard neuf (demande de Santo, 27 décembre 2026)
Avant de montrer une scène nouvelle ou refaite : `python3 tests/regard.py /tmp/regard` photographie chaque plan sans légende, puis un agent qui n'a rien construit regarde seulement ces images. Il dit ce qu'il ne reconnaît pas, ce qui dépasse, flotte, traverse, est à l'envers ou ne pourrait pas fonctionner en vrai. On compare à la liste `PLANS` du fichier (que l'agent ne voit jamais), on corrige, on repasse. Santo ne doit pas être le premier à voir ces défauts. Une nouvelle scène = une ligne de plus dans `PLANS`.

## La clé et les conversations (27 décembre 2026, au soir)
- **La maison s'ouvre une seule fois avec la clé de Nonna** : `CH.clef` (`chapitre.js`) lance `OUV.serrure` (`ouverture.js`, plan `porte`), puis on entre et une poussière d'or mène au buffet (`dorer`). Ensuite, on entre en marchant comme avant. La vraie façade n'est pas modifiée : la porte de bois et sa serrure n'existent que dans cette scène.
- **Aucun mur ne doit s'effacer pendant une scène ou une conversation** (règle de Santo). En conversation, `vueLibre` (`game.js`) cherche dans la rue une place d'où l'on voit les deux personnes, et la caméra y va d'un coup. L'effacement (`uCut`) ne reste que pour la marche. Une scène importante se joue dans un décor à part, avec de vrais murs pleins.
- Avant le premier plan d'une scène, l'horloge des plans n'avance pas : `attends` utilise alors une vraie minuterie. Tester une scène sans `__vite`, sinon ce genre de blocage ne se voit pas.

## Aragona, lot 2 (27 décembre 2026)
- `raona.js` : tout ce qui se passe à Aragona entre la radio et le départ. Étapes `visite` (Donna Vicenza, le vent emporte trois lettres), `place` (Zu Pè, la fontaine d'autrefois), `chiesa`, `cannila` (allumer un cierge), `foglia` (première lettre, au belvédère), `nzulu` (premier duel), puis `pars`. En plus, sans obligation : Pippina et le pain (`E.pip` 0 à 3), Carmilina, Tanina puis Caloriu (`E.bar` 0 à 2), Rusalia, deux lettres. `bonus()` alimente la ligne « En plus » sous le but et les signes du plan (`CH.marques`).
- Cahier (`cahier.js`) : `LETTRES` (Gerlando et Concetta), le poème (`POEME`, 12 mots), les cartes ; les mots sont dans U Vocabbulariu (voir R3). `K` = tous les mots. Une lettre se lit en entier dès que tous ses mots sont connus (`E.lues`). Une page ramassée : `E.pages`.
- **`{casa|maison}` dans une traduction** : si le mot est appris, la radio le laisse en sicilien. C'est la répétition principale hors duel. `E.vus` compte combien de fois chaque mot a été croisé ; les duels d'entraînement prennent les moins vus.
- `demande(n, sicilien, français, réponses, mot)` : question à choix en sicilien, sans traduction. Une erreur fait rire, et on réessaie. `REV` : une question par habitant quand on revient le voir.
- Duel de Nzulu : `RV.nzulu.jeu`. Pas de limite de mots, rien à perdre, les attaques s'ouvrent une par une (`REGLES`).
- La fontaine d'autrefois (`souvenir`) se joue sur la vraie place : `CH.passe` cache les gens d'aujourd'hui, `#stage.passe` passe les couleurs. Plans dans `PLANS`, à la verticale puis à l'horizontale.
- `CH.cam` marche maintenant aussi dans la rue, sans qu'aucun mur s'efface. `d.vue` = vue fixe d'un habitant (Pippina à son balcon, Patri Àngilu). Une pensée du héros (`pense`) passe par `vueLibre`.
- Ne rien ajouter dans la vraie maison ni sa ruelle : les lettres tombent au belvédère, Via Indipendenza et sur la place du jumelage.
- `python3 tests/regard.py dossier --raona` : seulement les scènes d'Aragona.
- **Flèche du but** (`route`, `chapitre.js`) : elle suit un vrai chemin sur une grille de 60 cm, autour des tables, bancs et murets. `rues` (carrefours `N` et `A`) ne sert plus qu'à l'intérieur et de secours. Petite flèche dorée devant « En plus » pour le bonus le plus proche. `python3 tests/fleche.py` la suit à la lettre depuis tout le village : à lancer après tout changement de rue, de muret ou de mobilier.
- Caméra des rues : elle reste à un mètre des façades quand c'est possible (`large` dans `streetCam`), et le mur s'ouvre plus vite dès qu'elle est derrière. Dans l'église, un mur placé entre la caméra et le héros n'est pas dessiné.
- Pendant le souvenir (`uPasse`), bancs de fer et guirlande sont cachés aussi. Les ombres suivent `CH.cam`.
- `RA_.portes` : portes des maisons ; aucune herbe ne pousse devant.
- **Van de Giusy : toujours plein, jamais de trou** (essayé puis refusé par Santo le 28 décembre 2026). Ce n'est pas grave si le van cache le héros un instant.
- **Bar, vu de dedans** (demande de Santo, 28 décembre 2026) : une pièce sur fond sombre, comme la maison et comme dans les jeux de console. La ville disparaît autour (`uBar` dans `patch`, boîte sombre `RA_.nuit`), en un fondu d'un quart de seconde. Les murs montent jusqu'à un vrai plafond (6,2 m), avec la mezzanine au fond : la hauteur sous plafond est importante pour Santo. La cloison vitrée du coin laisse un muret bas (`RA_.hide`). La caméra reste dans l'axe de la salle (`vueBar`), à la même distance. **La sortie doit sauter aux yeux** : ligne `fora` dans `DOORS`, étiquette « Fora » visible de toute la salle (au bas de l'écran avec une flèche quand la sortie est du côté de la caméra, classe `bas`), paillasson, deux bornes et lumière du jour (`RA_.dedans`). Pas de clé `room` : ce n'est pas une pièce de la maison.
- Murs vus de près : grain fin ajouté dans `PM` à moins de 13 m (`uDet`), et flou de profondeur réduit en ville.

## La Vallée, lot 3 (28 décembre 2026)
- `valli.js` : tout ce qui se passe dans la Vallée. Étapes `rosa`, `v4` (première lettre), `carmela`, `turiddu`, `nicuzza`, `calo`, `tanu`, `rusidda`, `ciccina`, `lucas`, `mena`, `pippinu`, `v7` (dernière lettre), `ninu`, `page`, puis `retour`. Avant le duel : `AVANT` ; après : `APRES` ; question quand on revient : `REV`. Deux séquences : `arrivee` (trois travellings, `VUES`) et `rendezvous` (Gerlando et Concetta sous l'olivier, plans `PL`).
- `tempii.js` : ce qu'on a ajouté au décor (mur de soutènement de Junon `RIPA`, fouille `SCAVU`, vieil olivier `ULIVU`, bouts de murets, affaires des habitants).
- **Passer une séquence** : tout ce qui bouge la caméra dans le temps (`travelling`) doit s'arrêter quand on passe (compteur `plan`), sinon il reprend `CH.cam` après la fin et la caméra ne suit plus le héros. `tests/valli.py` le vérifie à vitesse réelle.
- **Rien sur les routes** : arbres, immeubles et fermes passent par `STR.libre(x, z, marge)` ; `tests/valli.py` contrôle les maisons. Une route finit toujours derrière une crête, jamais net sur une pente visible.
- `strada.js` : la route derrière chaque entrée (29 décembre 2026, demande de Santo). `routes()` donne les deux tracés et `creuse`, qui aplanit le terrain dessous ; `buildStrada()` pose bitume, glissières, poteaux, panneaux, arbres et trois voitures. Seul le côté où se trouve le héros est dessiné ; caché dans les scènes d'autrefois.
- **Leçon de Nonna Rosa** (`essais`, `duel.js`) : le son est acquis après **trois bons essais**, pas forcément à la suite. « Quasi » ne compte pas. « Plus tard » reste possible, et après huit essais « Continuer, ça viendra » : on n'est jamais bloqué.
- **Six duels** (`RV`, `duel.js`, champ `mode`). Retour de Santo du 28 décembre 2026 : le jeu de base d'abord, pas de devinettes mimées. `mots` (Carmela et Calò, comme Nzulu), puis `capisci` (Don Tanu dit une phrase, on choisit son sens parmi des phrases qui se ressemblent, `SENS` dans `cahier.js`), `trou` (Ciccina, sans français), `frasi` (Pippinu, ordres acceptés dans `ORDRES`), `tutti` (Zu Ninu). **Un duel finit dès que la jauge est pleine**, et elle ne déborde jamais. Bouton « Changer » (`changer`) : on revient au choix de l'attaque ; après avoir lu des réponses, on ne peut plus monter de niveau. `chute` = un point de moins après une défaite. Chez Ciccina, une mauvaise réponse ne doit jamais pouvoir être juste : vérifier le genre du mot dans la phrase.
- **`{crapa:crapi|chèvres}`** : la forme à montrer quand elle diffère du mot du cahier.
- Conversation dans la Vallée : `vueLibreV` et `clair` cherchent une place d'où rien ne cache les visages (chèvres comprises). Les chèvres s'arrêtent pendant une scène.
- À l'horizontale, le dialogue prend le bas de l'image : les plans d'une séquence sont reculés (`recule`) pour garder les visages entiers.
- Décor semé au hasard : changer le nombre de tirages déplace tout ce qui suit. Garder la graine (`seed`) ou l'option `avant` de `foliage`.
- Tests : `python3 tests/valli.py` (vue dégagée de chaque conversation, aucun mot jamais vu demandé en duel), `tests/fleche.py` (600 trajets dans la Vallée), `tests/regard.py dossier --valli`, `tests/ronde.py dossier valle-1-junon,…`.
- Références : photos de Wikimedia Commons. Dioscures : l'angle debout est au nord-ouest. Hercule : huit colonnes, un chapiteau sur deux environ.
- **Micro et son sur iPhone** (`voix.js`, `session`) : le micro ne reste ouvert que pendant qu'on écoute un mot. Ouvert, il fait baisser tout le son du téléphone. On règle `navigator.audioSession` avant, on le rend après.
- **Ce qui ressemble à un escalier se monte** (Santo) : l'autel de Junon passe par `AUTEL` dans `ground`. Même règle pour tout nouveau décor.
- Calò et ses chèvres sont à droite du chemin (Santo) : pas plus d'une ou deux choses à voir au même endroit.

## Écran de chargement (29 décembre 2026)
- **Public adulte** (Santo) : la première version, un théâtre de céramique avec un soleil à visage, a été refusée, « très enfantin ».
- `#attesa` dans `index.html`, styles en fin de `faience.css`. La vraie terrasse de l'accueil photographiée la nuit puis à l'aube (`ui/alba_*.webp`, `python3 tools/alba.py`) : le jour se lève avec le chargement (`window.__attesa(0 à 1)`, appelé par `souffle` dans `game.js`), puis `leverRideau` fond vers le vrai décor. Si `terrasse()` ou sa caméra change, relancer `tools/alba.py`.
- La construction du jeu bloque la page plus d'une seconde d'affilée : **n'animer que `transform` et `opacity` en CSS**. Les boutons restent cachés tant qu'ils ne marchent pas (`#stage.leve`).

## Collines autour de la Vallée (29 décembre 2026)
- `python3 tools/campagna.py` peint `decor/campagna.webp` (parcelles, haies, murets, oliveraies, garrigue, 600 m sans raccord) et écrit `culline.js` (arbres et fermes). Le sol lointain la prend dans son shader (`uCam`). Jamais de carrés de couleur au bord net, et aucune route sur la colline de l'ouest : on la voit de toute la Vallée.
- `casi.js` : maisons vues de loin mais visibles (Santo, 29 décembre) : `fermes` (relief : tuiles, volets, tonnelle, cour), `facades` + `boite` + `toits` (Girgenti, huit façades peintes dans une image, fenêtres allumées la nuit par `villeMat`), `duomo`. Son hasard (`H`) est à part : il ne déplace pas le décor.

## Bouton « Tester la Vallée »
- `essai.js`, chargé par `index.html` : en ligne à la demande de Santo tant qu'il est le seul joueur. La vraie partie est mise de côté (`nostra-ch1-avant-essai`) et revient avec « Mon autre partie ». **À retirer avant l'ouverture au public** (fichier, `index.html`, `sw.js`).

## Mémoire du téléphone (29 décembre 2026)
- L'iPhone de Santo a tué la page deux fois au retour de la Vallée vers Aragona : la Vallée et Aragona étaient gardées ensemble, avec chaque image en double. `memoire.js` : la toile d'une image peinte (`canvasTex`) est vidée dès que la carte graphique l'a reçue, et **un seul lieu à la fois** garde ses images (`quitter`, `trajet`, `tranche` dans `game.js`). Elles reviennent pendant la carte du trajet.
- **Le dessin donné à `canvasTex` peut être refait** : il doit donner la même image chaque fois. Pas de `Math.random`, pas de compteur extérieur (le `seed` du jeu, lui, est remis tout seul ; voir `depart` dans `campagna.js` pour un hasard à part).
- Les listes d'un `Build` sont vidées une fois le lieu construit (`finir`) : ne pas réutiliser un `Build` de la construction après coup.
- `python3 tests/memoire.py`, à lancer avant chaque envoi : mémoire par lieu, avec une limite, et images repeintes à l'identique. Mesure sur ordinateur, pas la vraie mémoire d'un iPhone. La voix (au moins 223 Mo une fois chargée) n'y est pas comptée et n'est pas encore libérée.

## Retours du 30 décembre 2026 (duels de la Vallée)
- **Une variante de duel doit apprendre quelque chose** (Santo). Le filet et ses poissons sont retirés : pas clair, rien de pédagogique. Il aime remettre les mots dans l'ordre, et le maître qui reprend tout.
- **Pas de dessin plat au milieu de la 3D** (Santo) : objet en relief, ou image tirée d'un objet 3D. L'objet a du volume, mais ce qui est peint ou imprimé dessus reste à plat, comme en vrai.
- **Cartes siciliennes** (choix de Santo, à la place des carreaux) : cinq cartes manquent au jeu de Zu Ninu, une par adversaire (`CARTI`, `carta`, `cinqHTML` dans `cahier.js`). Dessin traditionnel refait par nous (`tools/carti/carte.js`), jamais celui d'un fabricant. `python3 tools/carti.py` refait `ui/carta_*.webp` et `ui/mazzu.webp`. **Garder le filet noir et la tranche** : sans eux, plusieurs cartes côte à côte font une masse blanche. Noms siciliens des cartes à faire relire.
- Difficulté : barres remontées dans `RV`, pièges proches partout sauf chez Carmela. Avant, trois ou quatre bonnes réponses suffisaient.
- **Le clavier s'ouvre d'abord**, le micro est à côté avec +1 (et −1 si le son du mot est vérifié). Seul « Dimmillu! » impose la voix.
- **Micro ouvert = jeu muet** (`snd.taire`, appelé par `voix.js`). Sans annulation d'écho : elle faisait passer l'iPhone en mode « appel » (volume qui change, démarrage lent). Le micro s'ouvre dès que le doigt touche le bouton (`chauffer`), et reste ouvert quelques secondes pour un nouvel essai.
- La radio se coupe à l'écran à chaque duel (`eteindre(seule)`) : à la main, sinon toute seule après deux secondes.
- Choix à deux boutons (`dis`) : l'action est en corail, le refus en clair. Lettre ou poème : le bouton pour refermer est là tout de suite.
- `pitture.js` : les fresques du mur de faïence (temple de la Concorde, denti, trinacria, olivier). Pas de visage sur un objet, formes justes. **Même niveau de détail que le sol du duel** (Santo, 31 décembre 2026) : aplats, un seul trait bleu, couleurs du sol ; autour du médaillon, exactement le carreau du sol (`motif`, partagé avec `carreaux.js`), qu'il ne faut pas changer.
- Musique : Abballati reste l'air de tous les duels, c'est la marque sonore du jeu (Santo). **La balade reprend l'air là où il s'était arrêté** (`place`, `musique.js`), et la liste ne repart jamais du début.

## 3 bis : noms, nouveau début, défauts (30 décembre 2026)
- **Noms inventés** (Santo : aucun prénom de sa famille dans le jeu) : les arrière-grands-parents sont **Gerlando et Concetta**, le voisin est **Zio Lino**. L'identifiant du code reste `gino` (sauvegardes, `personnages/*.bin`) : ne jamais l'afficher.
- **Début** : le héros ouvre la vieille caisse de Nonna, y trouve la photo de ses arrière-grands-parents, deux clés et leur étiquette (l'adresse). Il décide lui-même de partir ; personne ne lui a écrit. `chambre()` dans `ouverture.js` : `versCaisse`, `ouvrir`, `versPhoto`, `versCles`. La photo (`photoFam`, `cadreFam`) revient dans la valise, dans l'avion, sur la terrasse de l'accueil, et Donna Vicenza la reconnaît. La petite clé ouvre le tiroir du buffet ; le cahier trouvé est celui que l'arrière-grand-père tient sur la photo.
- **Temples : colonnes et murs s'ouvrent en rond doux autour du héros** (`pezzo` les distingue du sol, qui ne s'efface pas). L'effacement de pièces entières, essayé le 30 décembre, a été refusé par Santo le 31 : ne pas y revenir. Toute nouvelle colonne ou tout nouveau mur de temple doit être déclaré par `pezzo`.
- **Formes légères au loin** (`g.lod`, `Build.allege`, `LODS`, `leger`) : mêmes sommets, liste de triangles plus courte à partir de 45 m, puis de 110 m. Automatique pour ce qui passe par `rbox`, `rboxHi`, `sph`, `cyl`, `column` et `forest` pendant la construction de la Vallée seulement (`allegeable`) : à Aragona, cela coûtait 28 Mo de mémoire pour peu de gain. Le sol de la Vallée est en tranches.
- **Girgenti** : `borgo(x, z)` dit où s'étend la ville ; soubassements, terrasses, murs de soutènement et arbres la tiennent à la colline. Hasard à part (`h2`).
- **Paroi de roche** (`roche` dans `strip`) : là où le sol d'Aragona tombe à pic, la pierre remplace l'image étirée.
- `hirondelle()` et `bateau()` dans `ouverture.js` : à réutiliser, plus de triangles blancs.
- L'ordre des duels est imposé et le reste (Santo).
- **Juge du son : réglage 5** (`sons.json`), en ligne depuis le 31 décembre 2026 à la demande de Santo. Moins sévère : l'ancien (réglage 3, commit `bf4808a`) refusait trop de vraies prononciations. Même format, même zone de doute (`DOUTE`).

## R3 (2 janvier 2027)
- **Sorties** : `sorti` (secondes depuis la sortie d'un bâtiment ou du taxi) et `elan` : 1,2 s au pas, puis une seconde d'accélération. Toute nouvelle sortie met `sorti = 0`.
- **Manette et vue** : quand la vue change d'un coup (`garde`), la manette garde son sens ; dès que le doigt tourne d'une trentaine de degrés, ou que le héros bute, elle suit ce que l'on voit (`versC`). Sans cela on pousse contre un mur en changeant de pièce. `python3 tests/casa.py` : chaque pièce, chaque passage, les sorties, les pieds des habitants.
- **Assis en robe** : `asseoir(p)` (`personnages.js`) plie la robe sur les cuisses ; `assise` dans `PEOPLE_A` = hauteur au-dessus du sol. Un habitant près d'un escalier se place au milieu d'une marche.
- **Paramètres** (`#par`, `showPar`) : un seul bouton en haut, avec le plan à part (Santo). Tout nouveau réglage va dans ce panneau. Noms des airs : clés `musica.…`.
- **Époque** : les lettres datent de 1938 environ (Santo, 2 janvier 2027 ; repère interne, jamais affiché). Les anciens ont connu Gerlando et Concetta adultes ou vieux, personne ne les a connus amoureux à vingt ans. Ne jamais écrire « cent ans ». Chaque récit dit comment on le sait. Aucun texte ne dit si Nonna est en vie ou non.
- Exclamation : « Beddra Matri », jamais « Matri mia », et pas à tout bout de champ.
- Dans un moment fort, au plus une phrase très simple (arrivée en avion).
- **U Vocabbulariu** (`collezioni.js`, `collezioni.css`, `paroli.js`) : la collection des mots, à part du cahier, qui garde lettres, poème et cartes. Bouton `#pv`. Fermé pendant un duel. Textes : clés `voc.…`. L'entraînement compte dans `E.ripassu`, sans toucher à la difficulté des duels. Trois grandes photos en mémoire au plus. Photos prises dans le jeu : `python3 tools/paroli.py [mots]` après tout changement de décor, puis changer `CACHE`. Contrôle : `python3 tests/paroli.py`.
