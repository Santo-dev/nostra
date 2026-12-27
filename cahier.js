// Le cahier : un recueil de lettres courtes entre Francesco et Giuseppa, et le poème à la fin (décision de Santo, 27 décembre 2026). Les mots, et ce que l'oreille accepte. Tout le sicilien est à faire relire par un locuteur.
// mot : [sicilien, français, phrase à trou, traduction, pièges, autres graphies acceptées]
export const W = {
  suli: ['suli', 'le soleil', 'Quannu nesci u _, caminu.', 'Quand le soleil sort, je marche.', ['sali', 'sulu', 'sira']],
  mari: ['mari', 'la mer', 'Talìa u _!', 'Regarde la mer !', ['mali', 'mani', 'muru']],
  hiuri: ['hiuri', 'la fleur', 'Stu _ ciàura!', 'Cette fleur sent bon !', ['hiumi', 'hiatu', 'hiamma'], ['ciuri', 'sciuri', 'hjuri']],
  arvulu: ['àrvulu', 'l’arbre', 'St’_ è vecchiu assà.', 'Cet arbre est très vieux.', ['ànciulu', 'àutru', 'àcitu'], ['arburu']],
  tia: ['tia', 'toi', 'Chistu è pi _.', 'Ceci est pour toi.', ['mia', 'nui', 'iddru']],
  occhi: ['occhi', 'les yeux', 'Havi l’_ beddri.', 'Elle a de beaux yeux.', ['oricchi', 'ossa', 'ogliu']],
  pensu: ['pensu', 'je pense', 'Iu _ sempri a tia.', 'Je pense toujours à toi.', ['pensa', 'pensi', 'persu'], ['penzu']],
  aspettu: ['aspettu', 'j’attends', 'T’_ ccà.', 'Je t’attends ici.', ['aspetta', 'aspetti', 'aspittamu']],
  beddru: ['beddru', 'beau', 'Talìa chi _ suli!', 'Regarde quel beau soleil !', ['beddra', 'beddri', 'bonu'], ['beddu']],
  matri: ['matri', 'la mère', 'Me _ canta sempri.', 'Ma mère chante toujours.', ['patri', 'mari', 'frati']],
  stiddra: ['stiddra', 'l’étoile', 'Talìa, na _!', 'Regarde, une étoile !', ['stiddri', 'strata', 'sidda'], ['stidda']],
  petra: ['petra', 'la pierre', 'Sta _ è antica.', 'Cette pierre est ancienne.', ['petri', 'pezza', 'porta']],
  // Les douze mots d'Aragona (lot 2) : ceux des lettres
  casa: ['casa', 'la maison', 'Trasi, sta _ è to.', 'Entre, cette maison est à toi.', ['cosa', 'cascia', 'cani']],
  chiavi: ['chiavi', 'la clé', 'Haiu a _ d’a porta.', 'J’ai la clé de la porte.', ['chiovu', 'chiesa', 'chianu']],
  acqua: ['acqua', 'l’eau', 'L’_ è frisca.', 'L’eau est fraîche.', ['àcitu', 'agnu', 'arba']],
  cori: ['cori', 'le cœur', 'Mi batti u _.', 'Mon cœur bat fort.', ['curri', 'corpu', 'cosi']],
  manu: ['manu', 'la main', 'Dammi a _!', 'Donne-moi la main !', ['mari', 'mastru', 'mènnula']],
  nomu: ['nomu', 'le nom', 'U me _ è Nzulu.', 'Mon nom est Nzulu.', ['nannu', 'nuddru', 'novu']],
  strata: ['strata', 'la rue', 'Sta _ acchiana sempri.', 'Cette rue monte toujours.', ['stiddra', 'strittu', 'scala']],
  pani: ['pani', 'le pain', 'U _ è ancora caudu.', 'Le pain est encore chaud.', ['patri', 'peri', 'pinna']],
  luci: ['luci', 'la lumière', 'Astuta a _!', 'Éteins la lumière !', ['duci', 'lupu', 'latti']],
  duci: ['duci', 'doux, sucré', 'Stu cannolu è _.', 'Ce cannolo est sucré.', ['luci', 'duru', 'dui']],
  jornu: ['jornu', 'le jour', 'Veni ccà ogni _.', 'Il vient ici chaque jour.', ['furnu', 'jocu', 'notti'], ['giornu', 'iornu']],
  amuri: ['amuri', 'l’amour', 'L’_ è comu u mari.', 'L’amour est comme la mer.', ['amaru', 'amicu', 'umuri']],
};
// Les douze mots du poème : il faut les avoir tous pour lire la dernière page
export const POEME = ['suli', 'mari', 'hiuri', 'arvulu', 'tia', 'occhi', 'pensu', 'aspettu', 'beddru', 'matri', 'stiddra', 'petra'];
export const K = Object.keys(W);
// Les quatre mots au carreau bleu : le jeu sait vérifier leur son. À l'oreille : avant, consonne, après
export const BLEU = { beddru: ['ddr', 'be', 'd', 'u'], stiddra: ['ddr', 'sti', 'd', 'a'], matri: ['tr', 'ma', 't', 'i'], petra: ['tr', 'pe', 't', 'a'] };
export const POEM = [
  ['Quannu nesci u {suli}, {pensu} a {tia}.', 'Quand sort le {suli:soleil}, je {pensu:pense} à {tia:toi}.'],
  ['{beddru:Beddru} è u {mari}, ma cchiù beddri sunnu l’{occhi} to.', '{beddru:Belle} est la {mari:mer}, mais plus beaux sont tes {occhi:yeux}.'],
  ['Sutta l’{arvulu}, supra sta {petra}, t’{aspettu}.', 'Sous l’{arvulu:arbre}, sur cette {petra:pierre}, je t’{aspettu:attends}.'],
  ['Ti portu un {hiuri} d’u jardinu di me {matri}, e na {stiddra}.', 'Je t’apporte une {hiuri:fleur} du jardin de ma {matri:mère}, et une {stiddra:étoile}.'],
];
// Le temple dessiné à la plume en bas de la page
const TEMPLE = '<svg class="temple" viewBox="0 0 200 74" fill="none" stroke="#4a3020" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M34 25 99 5l66 19M36 25q64-2 128-1M37 31q63-1 126 0M39 31v-6M162 31v-6M30 62q70-2 141 0M24 68q76-2 153 0"/><path d="M44 32v29M52 32v29M65 32v29M73 32v29M86 32v29M94 32v29M107 32v29M115 32v29M128 32v29M136 32v29M149 32v29M157 32v29"/><path d="M8 69q6-13 12-4M182 66q5-15 9 2" stroke-width="1.6"/></svg>';
// Les lettres, dans l'ordre du cahier. mot : celui que la page apprend quand on la ramasse. Prénoms donnés par Santo ; histoire inventée, validée par lui.
const PLUME = b => `<svg class="croquis" viewBox="0 0 120 64" fill="none" stroke="#4a3020" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
export const LETTRES = [
  { id: 'l1', mot: 'manu', ou: 'Au belvédère, près de l’église', de: 'Francesco', l: [
    ['A {tia}, ca un sacciu cu si’:', 'À {tia:toi}, dont je ne sais rien :'],
    ['oi ti vitti a la funtana, cu l’{acqua} ni i {manu}.', 'aujourd’hui je t’ai vue à la fontaine, l’{acqua:eau} dans les {manu:mains}.'],
    ['Un sacciu u to {nomu}. Ma u me {cori} già ti canusci.', 'Je ne sais pas ton {nomu:nom}. Mais mon {cori:cœur} te connaît déjà.']],
    c: PLUME('<path d="M60 2v13M54 5q-2 8 1 13M66 5q2 8-1 13" stroke-width="1.6"/><path d="M28 27q4-5 8 1l6 8M42 36q-1-10 6-8l8 12q3 6 3 13M28 27q-4 14 6 22 8 6 9 13M92 27q-4-5-8 1l-6 8M78 36q1-10-6-8l-8 12q-3 6-3 13M92 27q4 14-6 22-8 6-9 13M48 28q12 6 24 0"/>') },
  { id: 'l2', mot: 'jornu', ou: 'Dans l’escalier,<br>Via Indipendenza', de: 'Giuseppa', l: [
    ['Francesco, u me {nomu} è Giuseppa.', 'Francesco, mon {nomu:nom} est Giuseppa.'],
    ['Ogni {jornu} passu di sta {strata}, davanti a {tia}.', 'Chaque {jornu:jour} je passe par cette {strata:rue}, devant {tia:toi}.'],
    ['A me {matri} ci dicu: « Vaiu a accattari u {pani}. »', 'À ma {matri:mère}, je dis : « Je vais acheter le {pani:pain}. »']],
    c: PLUME('<path d="M42 40a18 18 0 0 1 36 0M60 14V6M42 20l-5-7M78 20l5-7M34 31l-8-4M86 31l8-4"/><path d="M8 58h22v-6h20v-6h20v-6h20v-6h22"/>') },
  { id: 'l3', mot: 'amuri', ou: 'Sur la petite place, en bas de Via Roma', de: 'Francesco', l: [
    ['Giuseppa, a {luci} d’a to {casa} s’astuta tardu.', 'Giuseppa, la {luci:lumière} de ta {casa:maison} s’éteint tard.'],
    ['Iu restu ddrà sutta, cu na {chiavi} ca un grapi nenti.', 'Moi, je reste en bas, avec une {chiavi:clé} qui n’ouvre rien.'],
    ['L’{amuri} è {duci}, ma un fa dòrmiri u {cori}.', 'L’{amuri:amour} est {duci:doux}, mais il empêche le {cori:cœur} de dormir.']],
    c: PLUME('<path d="M34 60V10h52v50M50 22h20v26H50zM60 22v26M50 35h20M44 22v26M76 22v26M42 50h36M46 50v7M54 50v7M62 50v7M70 50v7M96 14q8 2 6 10-9-1-6-10M22 60h76"/>') },
];
export const motsDe = L => [...new Set(L.l.flatMap(([a]) => [...a.matchAll(/\{(\w+)/g)].map(m => m[1])))], lue = (L, st) => motsDe(L).every(k => st[k]);
// Une ligne sicilienne et sa ligne française : un mot inconnu reste une tache d'encre dans la traduction
const ligne = ([a, b], st, nv, muet) => `<p lang="scn">${a.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, k, t) => `<span class="${st[k] ? 'su' : ''}">${t || W[k][0]}</span>`)}</p>${muet ? '' : `<p class="f">${b.replace(/\{(\w+):([^}]+)\}/g, (_, k, t) => st[k] ? `<span class="${nv.includes(k) ? 'nv' : 'su'}"${nv.includes(k) ? ` style="animation-delay:${.4 + nv.indexOf(k) * .3}s"` : ''}>${t}</span>` : '<span class="tr"></span>')}</p>`}`;
export const lettreHTML = (L, st, nv = []) => `<div class="cahier lettre1">${L.l.map(q => ligne(q, st, nv)).join('')}<div class="pied sign">${L.c}<span lang="scn">${L.de}</span></div></div>`;
export const envolee = L => `<div class="cahier vide"><p>Cette page s’est envolée.</p><p class="f">Cherche ce qui brille.<br><b>${L.ou}</b></p></div>`;
// La liste des mots appris : le français reste caché tant qu'on n'a pas entendu le mot
export const lexique = st => `<div class="cahier lexique"><p class="tl" lang="scn">I me paroli</p><div class="lx">${K.map(k => `<div class="${st[k] ? '' : 'non'}"><b lang="scn">${st[k] ? W[k][0] : '· · ·'}</b><span>${st[k] ? W[k][1] : ''}</span></div>`).join('')}</div></div>`;
// st : mots connus ; nv : mots tout neufs ; muet : la page avant la radio, sans aucune traduction
export const page = (st, nv = [], muet = false) => '<div class="cahier">' + POEM.map(q => ligne(q, st, nv, muet)).join('') + `<div class="pied">${TEMPLE}<span lang="scn">Girgenti</span></div></div>`;
// Coupe de la bouche. À gauche les lèvres et les dents. Langue du « d » français (pointe contre les dents) ou du « ddr » (pointe recourbée vers le palais)
const coupe = (langue, x, y, dit, c) => `<svg class="bouche" viewBox="0 0 300 190" role="img" aria-label="${dit}"><path d="M40 0H300V190H262Q262 120 246 96Q222 40 156 34Q112 32 92 56L82 64H58Q34 60 30 44Q38 20 40 0Z" fill="#f3b79b"/><path d="M58 64h24l-7 31q-5 6-10 0z" fill="#fff" stroke="#1f4fa8" stroke-width="3"/><path d="M36 142q6-16 22-14h26l40 34v28H50q-20-20-14-48z" fill="#f3b79b"/><path d="M60 130h22l-6-22q-5-5-10 0z" fill="#fff" stroke="#1f4fa8" stroke-width="3"/><path d="${langue}" fill="#e2503f" stroke="#a93222" stroke-width="3" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${c}" stroke-width="6"/><g font-family="Baloo 2" font-weight="800" font-size="19" fill="#7c3b22"><text x="176" y="23" text-anchor="middle">palais</text><text x="196" y="160" text-anchor="middle" fill="#fff3df">langue</text><text x="4" y="100">dents</text></g></svg>`;
export const BOUCHE = coupe('M250 190Q250 104 204 92Q168 86 146 100Q132 106 131 84Q132 66 124 51Q117 41 109 52Q100 84 104 112Q110 146 134 190Z', 118, 45, 'La pointe de la langue est recourbée vers le palais', '#1f4fa8');
export const BOUCHE_D = coupe('M250 190Q250 112 204 100Q164 92 128 82Q104 74 92 80Q84 88 94 100Q116 122 134 190Z', 88, 86, 'La pointe de la langue touche les dents', '#a5422f');
// Ce que l'oreille accepte pour chaque mot (écrit « comme on l'entend »), et les cousins italiens à ne pas confondre
export const FORMES = { suli: 'suli zuli', mari: 'mari', hiuri: 'hiuri xuri churi curi chiuri shuri iuri ciuri sciuri', arvulu: 'arvulu', tia: 'tia tija', occhi: 'occhi oki okki ochi', pensu: 'pensu penzu', aspettu: 'aspettu aspetu', beddru: 'beddru bedru beddu bedu beddhu', matri: 'matri machi matci matshi maci mattri', stiddra: 'stiddra stidra stidda stida', petra: 'petra pecha petca petsha peca pettra', casa: 'casa caza kasa', chiavi: 'chiavi kiavi ciavi', acqua: 'acqua akua aqua acua', cori: 'cori kori', manu: 'manu', nomu: 'nomu', strata: 'strata shtrata', pani: 'pani', luci: 'luci lushi luchi', duci: 'duci dushi duchi', jornu: 'jornu iornu yornu giornu', amuri: 'amuri' };
export const ITALIEN = { suli: 'sole', mari: 'mare', hiuri: 'fiore fiori', arvulu: 'albero', occhi: 'occhio okio', beddru: 'bello', matri: 'madre', stiddra: 'stella', petra: 'pietra', chiavi: 'chiave', cori: 'cuore', manu: 'mano mani', nomu: 'nome', strata: 'strada', pani: 'pane', luci: 'luce', duci: 'dolce', jornu: 'giorno', amuri: 'amore' };
export const simple = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
// Le mot écrit au clavier est-il bon ? Une petite faute passe, sauf si elle donne un autre mot ou change la fin d'un verbe
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
export const nz = s => simple(s).replace(/(.)\1+/g, '$1');
export const okay = (s, k) => { const x = nz(s), w = nz(W[k][0]); if (!x || (ITALIEN[k] || '').split(' ').map(nz).includes(x)) return false; /* l'italien n'est pas du sicilien */ if (x === w || (W[k][5] || []).map(nz).includes(x)) return true; if (W[k][4].map(nz).includes(x) || K.some(o => o !== k && nz(W[o][0]) === x) || x.at(-1) !== w.at(-1)) return false; return w.length >= 5 && lev(x, w) <= 1; };
