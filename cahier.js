// Le cahier de poèmes, page 1 : les douze mots, le poème, et ce que l'oreille accepte. Tout le sicilien est à faire relire par un locuteur.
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
};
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
// st : mots connus ; nv : mots tout neufs ; muet : la page avant la radio, sans aucune traduction
export const page = (st, nv = [], muet = false) => '<div class="cahier">' + POEM.map(([a, b]) => `<p lang="scn">${a.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, k, t) => `<span class="${st[k] ? 'su' : ''}">${t || W[k][0]}</span>`)}</p>${muet ? '' : `<p class="f">${b.replace(/\{(\w+):([^}]+)\}/g, (_, k, t) => st[k] ? `<span class="${nv.includes(k) ? 'nv' : 'su'}"${nv.includes(k) ? ` style="animation-delay:${.4 + nv.indexOf(k) * .3}s"` : ''}>${t}</span>` : '<span class="tr"></span>')}</p>`}`).join('') + `<div class="pied">${TEMPLE}<span lang="scn">Girgenti</span></div></div>`;
// Coupe de la bouche. À gauche les lèvres et les dents. Langue du « d » français (pointe contre les dents) ou du « ddr » (pointe recourbée vers le palais)
const coupe = (langue, x, y, dit, c) => `<svg class="bouche" viewBox="0 0 300 190" role="img" aria-label="${dit}"><path d="M40 0H300V190H262Q262 120 246 96Q222 40 156 34Q112 32 92 56L82 64H58Q34 60 30 44Q38 20 40 0Z" fill="#f3b79b"/><path d="M58 64h24l-7 31q-5 6-10 0z" fill="#fff" stroke="#1f4fa8" stroke-width="3"/><path d="M36 142q6-16 22-14h26l40 34v28H50q-20-20-14-48z" fill="#f3b79b"/><path d="M60 130h22l-6-22q-5-5-10 0z" fill="#fff" stroke="#1f4fa8" stroke-width="3"/><path d="${langue}" fill="#e2503f" stroke="#a93222" stroke-width="3" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${c}" stroke-width="6"/><g font-family="Baloo 2" font-weight="800" font-size="19" fill="#7c3b22"><text x="176" y="23" text-anchor="middle">palais</text><text x="196" y="160" text-anchor="middle" fill="#fff3df">langue</text><text x="4" y="100">dents</text></g></svg>`;
export const BOUCHE = coupe('M250 190Q250 104 204 92Q168 86 146 100Q132 106 131 84Q132 66 124 51Q117 41 109 52Q100 84 104 112Q110 146 134 190Z', 118, 45, 'La pointe de la langue est recourbée vers le palais', '#1f4fa8');
export const BOUCHE_D = coupe('M250 190Q250 112 204 100Q164 92 128 82Q104 74 92 80Q84 88 94 100Q116 122 134 190Z', 88, 86, 'La pointe de la langue touche les dents', '#a5422f');
// Ce que l'oreille accepte pour chaque mot (écrit « comme on l'entend »), et les cousins italiens à ne pas confondre
export const FORMES = { suli: 'suli zuli', mari: 'mari', hiuri: 'hiuri xuri churi curi chiuri shuri iuri ciuri sciuri', arvulu: 'arvulu', tia: 'tia tija', occhi: 'occhi oki okki ochi', pensu: 'pensu penzu', aspettu: 'aspettu aspetu', beddru: 'beddru bedru beddu bedu beddhu', matri: 'matri machi matci matshi maci mattri', stiddra: 'stiddra stidra stidda stida', petra: 'petra pecha petca petsha peca pettra' };
export const ITALIEN = { suli: 'sole', mari: 'mare', hiuri: 'fiore fiori', arvulu: 'albero', occhi: 'occhio okio', beddru: 'bello', matri: 'madre', stiddra: 'stella', petra: 'pietra' };
export const simple = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
// Le mot écrit au clavier est-il bon ? Une petite faute passe, sauf si elle donne un autre mot ou change la fin d'un verbe
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
export const nz = s => simple(s).replace(/(.)\1+/g, '$1');
export const okay = (s, k) => { const x = nz(s), w = nz(W[k][0]); if (!x || (ITALIEN[k] || '').split(' ').map(nz).includes(x)) return false; /* l'italien n'est pas du sicilien */ if (x === w || (W[k][5] || []).map(nz).includes(x)) return true; if (W[k][4].map(nz).includes(x) || K.some(o => o !== k && nz(W[o][0]) === x) || x.at(-1) !== w.at(-1)) return false; return w.length >= 5 && lev(x, w) <= 1; };
