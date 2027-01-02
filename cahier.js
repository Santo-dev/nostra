// Le cahier : un recueil de lettres courtes entre Gerlando et Concetta, et le poème à la fin (décision de Santo, 27 décembre 2026). Les mots, et ce que l'oreille accepte. Tout le sicilien est à faire relire par un locuteur.
import { TX, SC, ho, suUna, vivo, typo, typoS } from './parole.js';
// Les mots : leur identifiant ne change jamais, c'est lui que la partie enregistre. Tout le reste vient des textes, selon la langue et le sicilien choisis.
// Sicilien : mot.x, phrase.x (à trou), pieges.x, autres.x (graphies acceptées), ordres.x (chez Pippinu), formes.x et italien.x (l'oreille), bleu.x (son vérifié).
// Langue du joueur : mot.x, phrase.x, sens.x (les mauvais sens de Don Tanu : la même phrase à un détail près, aucun ne doit pouvoir être juste).
export const K = ['suli', 'mari', 'hiuri', 'arvulu', 'tia', 'occhi', 'pensu', 'aspettu', 'beddru', 'matri', 'stiddra', 'petra', 'casa', 'chiavi', 'acqua', 'cori', 'manu', 'nomu', 'strata', 'pani', 'luci', 'duci', 'jornu', 'amuri', 'ventu', 'crapa', 'porta', 'celu', 'luna', 'notti', 'terra', 'aliva', 'vuci', 'focu', 'figliu'];
const tavula = f => Object.defineProperties({}, Object.fromEntries(K.map(k => [k, { get: () => f(k), enumerable: true }]))); // une table relue à chaque fois : on peut changer de langue en pleine partie
// W.casa : [sicilien, français, phrase à trou, traduction, pièges, autres graphies acceptées]
const SCsi = (k, sinon = []) => ho(k) ? SC(k) : sinon; // une ligne facultative
export const W = Object.fromEntries(K.map(k => [k, suUna([() => SC('mot.' + k), () => TX('mot.' + k), () => SC('phrase.' + k), () => TX('phrase.' + k), () => SC('pieges.' + k), () => SCsi('autres.' + k)])]));
export const SENS = tavula(k => TX('sens.' + k)), ORDRES = tavula(k => SCsi('ordres.' + k));
// Mots proches par le sens : de bons pièges quand on traduit ; et mots trop proches pour être proposés ensemble
export const COUSINS = [['suli', 'luna', 'stiddra', 'luci', 'celu'], ['jornu', 'notti', 'luna', 'luci'], ['mari', 'acqua', 'ventu', 'terra'], ['manu', 'occhi', 'cori', 'vuci'], ['matri', 'figliu', 'tia', 'nomu'], ['casa', 'porta', 'chiavi', 'strata'], ['arvulu', 'aliva', 'hiuri', 'terra'], ['pani', 'aliva', 'acqua', 'duci'], ['petra', 'terra', 'strata', 'casa'], ['focu', 'suli', 'luci', 'ventu'], ['pensu', 'aspettu', 'amuri', 'cori'], ['beddru', 'duci', 'amuri'], ['crapa', 'figliu', 'aliva', 'petra']];
const MIME = [['matri', 'figliu'], ['beddru', 'duci'], ['chiavi', 'porta'], ['stiddra', 'notti', 'luna'], ['suli', 'luci', 'celu'], ['mari', 'manu'], ['cori', 'amuri']]; export const confus = (a, b) => MIME.some(l => l.includes(a) && l.includes(b));
// Les douze mots du poème : il faut les avoir tous pour lire la dernière page
export const POEME = ['suli', 'mari', 'hiuri', 'arvulu', 'tia', 'occhi', 'pensu', 'aspettu', 'beddru', 'matri', 'stiddra', 'petra'];
// Les quatre mots au carreau bleu : le jeu sait vérifier leur son. À l'oreille : avant, consonne, après
export const BLEU = vivo(() => Object.fromEntries(K.map(k => [k, SCsi('bleu.' + k, null)]).filter(q => q[1])));
export const POEM = suUna([1, 2, 3, 4].map(i => () => [SC('poeme.' + i), TX('poeme.' + i)]));
// Le temple dessiné à la plume en bas de la page
const TEMPLE = '<svg class="temple" viewBox="0 0 200 74" fill="none" stroke="#4a3020" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M34 25 99 5l66 19M36 25q64-2 128-1M37 31q63-1 126 0M39 31v-6M162 31v-6M30 62q70-2 141 0M24 68q76-2 153 0"/><path d="M44 32v29M52 32v29M65 32v29M73 32v29M86 32v29M94 32v29M107 32v29M115 32v29M128 32v29M136 32v29M149 32v29M157 32v29"/><path d="M8 69q6-13 12-4M182 66q5-15 9 2" stroke-width="1.6"/></svg>';
// Les lettres, dans l'ordre du cahier. mot : celui que la page apprend quand on la ramasse. Prénoms donnés par Santo ; histoire inventée, validée par lui.
const PLUME = b => `<svg class="croquis" viewBox="0 0 120 64" fill="none" stroke="#4a3020" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const fogliu = L => Object.defineProperties(L, Object.getOwnPropertyDescriptors({ get ou() { return TX(`lettre.${L.id}.ou`); }, get de() { return SC(`lettre.${L.id}.de`); }, get l() { return [1, 2, 3].map(i => [SC(`lettre.${L.id}.${i}`), TX(`lettre.${L.id}.${i}`)]); } }));
export const LETTRES = [
  { id: 'l1', mot: 'manu',
    c: PLUME('<path d="M60 2v13M54 5q-2 8 1 13M66 5q2 8-1 13" stroke-width="1.6"/><path d="M28 27q4-5 8 1l6 8M42 36q-1-10 6-8l8 12q3 6 3 13M28 27q-4 14 6 22 8 6 9 13M92 27q-4-5-8 1l-6 8M78 36q1-10-6-8l-8 12q-3 6-3 13M92 27q4 14-6 22-8 6-9 13M48 28q12 6 24 0"/>') },
  { id: 'l2', mot: 'jornu',
    c: PLUME('<path d="M42 40a18 18 0 0 1 36 0M60 14V6M42 20l-5-7M78 20l5-7M34 31l-8-4M86 31l8-4"/><path d="M8 58h22v-6h20v-6h20v-6h20v-6h22"/>') },
  { id: 'l3', mot: 'amuri',
    c: PLUME('<path d="M34 60V10h52v50M50 22h20v26H50zM60 22v26M50 35h20M44 22v26M76 22v26M42 50h36M46 50v7M54 50v7M62 50v7M70 50v7M96 14q8 2 6 10-9-1-6-10M22 60h76"/>') },
  // La suite, cachée dans les pierres de la Vallée (lot 3)
  { id: 'l4', valli: true, mot: 'ventu',
    c: PLUME('<path d="M8 22h44q11 0 11-8t-9-7-7 7M8 32h70q12 0 12-9t-10-7-6 8M8 42h52q10 0 10 8t-9 7-6-6"/><path d="M92 40l10-5 4 9-10 4zM101 20l8-6 5 8-8 5z" stroke-width="1.6"/>') },
  { id: 'l5', valli: true, mot: 'luna',
    c: PLUME('<path d="M66 6a22 22 0 1 0 14 34A18 18 0 0 1 66 6zM94 12v8M90 16h8M30 14v6M27 17h6"/><path d="M8 58q20-12 38-6t34-2 32 4"/>') },
  { id: 'l6', valli: true, mot: 'terra',
    c: PLUME('<path d="M10 52h100M20 52q4-12 16-12t14 12M62 52l4-9h20l6 9M30 58h10M58 59h14M84 58h8"/><path d="M72 43q-6-14 2-26M74 17q-8 0-10-7 8-1 10 7zM74 24q8 0 11-6-8-2-11 6z"/>') },
  { id: 'l7', valli: true, mot: 'porta',
    c: PLUME('<path d="M44 60V22a16 16 0 0 1 32 0v38M38 60h44M60 8v52M54 38h1M66 38h1"/><path d="M92 44a5 5 0 1 1 6 5v11M98 55h5M98 60h4" stroke-width="1.7"/>') },
].map(fogliu);
// Les cinq cartes siciliennes qui manquent au jeu de Zu Ninu, une par adversaire (choix de Santo, 30 décembre 2026, à la place des carreaux). Images : python3 tools/carti.py
export const CINQ = ['carmela', 'calo', 'tanu', 'ciccina', 'pippinu'];
export const CARTI = { carmela: suUna([() => 'coppe', () => SC('carta.carmela'), () => typo(TX('carta.carmela'))]), calo: suUna([() => 'bastoni', () => SC('carta.calo'), () => typo(TX('carta.calo'))]), tanu: suUna([() => 'spade', () => SC('carta.tanu'), () => typo(TX('carta.tanu'))]), ciccina: suUna([() => 'denari', () => SC('carta.ciccina'), () => typo(TX('carta.ciccina'))]), pippinu: suUna([() => 'sette', () => SC('carta.pippinu'), () => typo(TX('carta.pippinu'))]) };
export const carta = (id, eu, neuf) => `<div class="carta ${eu ? 'eu' : ''} ${neuf ? 'nf' : ''}"><img src="ui/carta_${eu ? CARTI[id][0] : 'dos'}.webp" alt="${eu ? CARTI[id][2] : TX('carta.pas')}" draggable="false"></div>`;
export const cinqHTML = (won, neuf) => `<div class="cinq">${CINQ.map(k => `<div>${carta(k, won[k], k === neuf)}<small>${SC('nome.' + k)}</small></div>`).join('')}</div>`;
export const motsDe = L => [...new Set(L.l.flatMap(([a]) => [...a.matchAll(/\{(\w+)/g)].map(m => m[1])))], lue = (L, st) => motsDe(L).every(k => st[k]);
// Une ligne sicilienne et sa ligne française : un mot inconnu reste une tache d'encre dans la traduction
const ligne = ([a, b], st, nv, muet) => `<p lang="scn">${a.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, k, t) => `<span class="${st[k] ? 'su' : ''}">${t || W[k][0]}</span>`)}</p>${muet ? '' : `<p class="f">${b.replace(/\{(\w+):([^}]+)\}/g, (_, k, t) => st[k] ? `<span class="${nv.includes(k) ? 'nv' : 'su'}"${nv.includes(k) ? ` style="animation-delay:${.4 + nv.indexOf(k) * .3}s"` : ''}>${t}</span>` : '<span class="tr"></span>')}</p>`}`;
export const lettreHTML = (L, st, nv = []) => `<div class="cahier lettre1">${L.l.map(([a, b]) => ligne([typoS(a), typo(b)], st, nv)).join('')}<div class="pied sign">${L.c}<span lang="scn">${L.de}</span></div></div>`;
export const envolee = L => `<div class="cahier vide"><p>${TX('lettre.envolee')}</p><p class="f">${TX('lettre.cherche')}<br><b>${L.ou}</b></p></div>`;
// La liste des mots appris : le français reste caché tant qu'on n'a pas entendu le mot
export const lexique = st => `<div class="cahier lexique"><p class="tl" lang="scn">${SC('cahier.paroli')}</p><div class="lx">${K.map(k => `<div class="${st[k] ? '' : 'non'}"><b lang="scn">${st[k] ? W[k][0] : '· · ·'}</b><span>${st[k] ? W[k][1] : ''}</span></div>`).join('')}</div></div>`;
// st : mots connus ; nv : mots tout neufs ; muet : la page avant la radio, sans aucune traduction
export const page = (st, nv = [], muet = false) => '<div class="cahier">' + POEM.map(q => ligne(q, st, nv, muet)).join('') + `<div class="pied">${TEMPLE}<span lang="scn">${SC('cahier.girgenti')}</span></div></div>`;
// Coupe de la bouche. À gauche les lèvres et les dents. Langue du « d » français (pointe contre les dents) ou du « ddr » (pointe recourbée vers le palais)
const coupe = (langue, x, y, dit, c) => `<svg class="bouche" viewBox="0 0 300 190" role="img" aria-label="${dit}"><path d="M40 0H300V190H262Q262 120 246 96Q222 40 156 34Q112 32 92 56L82 64H58Q34 60 30 44Q38 20 40 0Z" fill="#f3b79b"/><path d="M58 64h24l-7 31q-5 6-10 0z" fill="#fff" stroke="#1f4fa8" stroke-width="3"/><path d="M36 142q6-16 22-14h26l40 34v28H50q-20-20-14-48z" fill="#f3b79b"/><path d="M60 130h22l-6-22q-5-5-10 0z" fill="#fff" stroke="#1f4fa8" stroke-width="3"/><path d="${langue}" fill="#e2503f" stroke="#a93222" stroke-width="3" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${c}" stroke-width="6"/><g font-family="Baloo 2" font-weight="800" font-size="19" fill="#7c3b22"><text x="176" y="23" text-anchor="middle">${TX('bouche.palais')}</text><text x="196" y="160" text-anchor="middle" fill="#fff3df">${TX('bouche.langue')}</text><text x="4" y="100">${TX('bouche.dents')}</text></g></svg>`;
export const BOUCHE = () => coupe('M250 190Q250 104 204 92Q168 86 146 100Q132 106 131 84Q132 66 124 51Q117 41 109 52Q100 84 104 112Q110 146 134 190Z', 118, 45, TX('bouche.ddr'), '#1f4fa8');
export const BOUCHE_D = () => coupe('M250 190Q250 112 204 100Q164 92 128 82Q104 74 92 80Q84 88 94 100Q116 122 134 190Z', 88, 86, TX('bouche.d'), '#a5422f');
// Ce que l'oreille accepte pour chaque mot (écrit « comme on l'entend »), et les cousins italiens à ne pas confondre
export const FORMES = tavula(k => SC('formes.' + k)), ITALIEN = tavula(k => SCsi('italien.' + k, ''));
export const simple = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
// Le mot écrit au clavier est-il bon ? Une petite faute passe, sauf si elle donne un autre mot ou change la fin d'un verbe
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
export const nz = s => simple(s).replace(/(.)\1+/g, '$1');
export const okay = (s, k) => { const x = nz(s), w = nz(W[k][0]); if (!x || (ITALIEN[k] || '').split(' ').map(nz).includes(x)) return false; /* l'italien n'est pas du sicilien */ if (x === w || (W[k][5] || []).map(nz).includes(x)) return true; if (W[k][4].map(nz).includes(x) || K.some(o => o !== k && nz(W[o][0]) === x) || x.at(-1) !== w.at(-1)) return false; return w.length >= 5 && lev(x, w) <= 1; };
