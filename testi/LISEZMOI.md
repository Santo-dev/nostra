# Les textes de Nostra

Aucune phrase n'est écrite dans le code. Tout est dans deux dossiers :
- `testi/` : la langue du joueur. `fr.js` est le modèle.
- `scn/` : le sicilien. `agrigentu.js` est le modèle.

Une réplique a **la même clé** des deux côtés : `'raona.place.1'` donne la phrase de Zu Pè dans `scn/agrigentu.js` et sa traduction dans `testi/fr.js`. Une clé ne change jamais.

Dans le code : `TX('clé')` pour la langue du joueur, `SC('clé')` pour le sicilien (`parole.js`). Après tout changement : `python3 tests/testi.py`.

## Ce qu'un texte peut contenir
| Écriture | Effet |
|---|---|
| `[[nome\|toi]]` | le nom du joueur ; le mot après la barre s'il n'en a pas donné |
| `[[io:prêt\|prête\|d’attaque]]` | selon le héros : homme, femme, neutre, toujours dans cet ordre et toujours les trois |
| `[[n]]`, `[[qui]]`, `[[mot]]`… | une valeur donnée par le jeu : à garder telle quelle, on peut la déplacer |
| `[[n:mot\|mots]]` | singulier ou pluriel, selon les règles de la langue |
| `{casa\|maison}` | dans une traduction : si le joueur connaît « casa », le mot reste en sicilien. On traduit seulement « maison » |
| `{crapa:crapi\|chèvres}` | la même chose, avec la forme sicilienne à montrer |
| `{suli:soleil}` | dans les lettres et le poème : une tache d'encre tant que le mot n'est pas connu |
| `*` au début | un geste décrit en bleu, avant la radio |
| `_` | le trou d'une phrase du cahier, un seul par phrase |
| `<b>…</b>`, `<br>` | gras, à la ligne : à garder |

Espaces et guillemets : on écrit normalement. Le français reçoit tout seul ses espaces qui ne se coupent pas ; chaque langue a ses guillemets (`LINGUE`, dans `parole.js`).

## Ajouter une langue (D11)
1. Copier `testi/fr.js` en `testi/en.js` et traduire, en regardant le sicilien de la même clé.
2. `sens.*` : trois mauvais sens, **refaits** dans la langue. Aucun ne doit pouvoir être juste.
3. Dans `parole.js`, mettre `pronta: true` à la ligne de la langue. Ajouter sa ligne dans `testi/attesa.js` (écran de chargement) et son fichier dans `sw.js`.
4. `python3 tests/testi.py` dit ce qui manque.

## Ajouter un sicilien (D10)
Même chose avec `scn/agrigentu.js`, `PARLATI` dans `parole.js`, `testi/attesa.js` et `sw.js`. Dépendent du sicilien : les mots, les phrases à trou, les pièges (`pieges`), les ordres acceptés (`ordres`), les autres graphies (`autres`), ce que l'oreille accepte (`formes`), les cousins italiens refusés (`italien`), les sons vérifiés (`bleu`). Le nom d'un mot dans le code (`casa`, `stiddra`…) ne change pas : c'est lui que la partie enregistre, donc les mots appris restent appris. Dans les `{casa|…}`, la forme sicilienne du pluriel est écrite dans la traduction : à revoir en D10 pour les siciliens où elle diffère.

## Changer en pleine partie
`lingua('en')`, `parlata('livanti')`, `eroe({ nome: 'Tina', forma: 'fimmina' })` dans `parole.js`. Rien n'est perdu : ces choix sont rangés dans `nostra-parole`, à part de la partie (`nostra-ch1`). `quandu(f)` prévient le reste du jeu.

## Phrases qui parlent du héros comme d'un garçon
**Règle choisie par Santo (2 janvier 2027)** : une phrase sans genre quand elle reste aussi belle, la même pour tous ; les trois formes quand le mot a du caractère (*picciottu, picciotta*). Pour le troisième héros : son nom, ou une phrase sans adjectif, jamais « prêt·e » ni « prêtə ». Exemple : `Bongiornu, [[io:picciottu|picciotta|[[nome]]]]!` ne marche pas, on n'emboîte pas les crochets ; écrire la phrase de façon à pouvoir se passer du nom, ou ajouter cette possibilité à `parole.js` en D8 (et prévoir le nom vide : « Bongiornu! »).

Elles sont restées telles quelles, pour que le jeu ne change pas. À accorder avec `[[io:…|…|…]]` quand les trois héros arriveront (D8 pour le français, D10 pour le sicilien).
- **Français** : `duel.coupe.maitre`, `duel.pret`, `lecon.pret`, `niveau.nom.0`, `gens.rosa.open`, `gens.rusidda.ask1r`, `gens.nicuzza.ask2r`, `gens.pitrinu.open`, `gens.mena.ask1r`, `gens.pippina.open`, `panneau.casa.1`, `ouverture.jouer.13`, `ouverture.jouer.17`, `chapitre.perdu`, `chapitre.vicenza.visite.7_2`, `chapitre.rosa.2`, `chapitre.gino.6`, `raona.pippina.6`, `raona.caloriu.1`, `raona.rev.carmelina.1.cr`, `valli.ninu.lettre`, `valli.bang.ciccina.1`, `valli.apres.ciccina.1`, `valli.suite.mena.3.ar`, `valli.plus.mena.5.br`, `valli.parler.2`, `valli.rosasuite.5.a`.
- **Sicilien** : `duel.coupe.maitre`, `lecon.bravu`, `gens.rosa.open`, `gens.rusidda.ask1r`, `gens.pitrinu.open`, `gens.mena.ask1r`, `gens.pippina.open`, `gens.pippina.ask2r`, `panneau.casa.1`, `ouverture.jouer.26`, `chapitre.perdu`, `chapitre.vicenza.cherche.1`, `chapitre.vicenza.visite.6.ar`, `chapitre.vicenza.visite.7_2`, `chapitre.rosa.2`, `chapitre.rosa.10`, `chapitre.gino.6`, `chapitre.pas.1_3`, `raona.place.7.ar`, `raona.pippina.6`, `raona.caloriu.1`, `raona.pas.2`, `raona.pas.3`, `valli.ninu.lettre`, `valli.bang.ciccina.1`, `valli.apres.carmela.1`, `valli.suite.turiddu.5.ar`, `valli.suite.mena.3.ar`, `valli.plus.mena.5.br`, `valli.parler.2`, `valli.appel.rosa.1`.
- Les accords cachés dans le contexte (« Tu m'as trouvé ») sont corrects tels quels.

## U Vocabbulariu (clés `voc.…`)
Pour chaque mot : `voc.casa.o` (origine), `.f` (phrase du jeu traduite), `.d` (ce que dit la source), et s'il a un féminin `.fs` et `.q` ; en sicilien `.f`, `.p` (pièges), `.fm` (féminin), `.macari` et `.fmacari` (formes d'ailleurs acceptées), `.autri` (`uest = ciuri; est = ciuri`, dit comment on le dit ailleurs). Le mot, son sens et la phrase à trou sont ceux du cahier (`mot.…`, `phrase.…`) : ne pas les écrire deux fois. **Nouveau mot** : ces lignes, une ligne dans `paroli.js`, une photo (`tools/paroli/fotografii.js`, puis `python3 tools/paroli.py mot`), et son nom dans `sw.js`. Si la forme change selon la région, la fiche le dit toujours (Santo).
**D10** : *àrvulu* devient *àrbulu* à Agrigente ; changer alors `mot.arvulu`, `phrase.arvulu`, `voc.arvulu.f`, et mettre `uest = àrvulu; est = àrvulu` dans `voc.arvulu.autri`.
