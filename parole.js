// ───────── Les textes du jeu. Aucune phrase n'est écrite dans le code : tout est dans deux dossiers.
// testi/fr.js : la langue du joueur (TX). scn/agrigentu.js : le sicilien (SC). Une même réplique a la même clé des deux côtés.
// Mode d'emploi, pour traduire ou ajouter une phrase : testi/LISEZMOI.md. Contrôle : python3 tests/testi.py
import fr from './testi/fr.js';
import agrigentu from './scn/agrigentu.js';
const CLE = 'nostra-parole', fine = '\u00a0'; // espace qui ne se coupe pas : jamais un « ! » seul à la ligne
const francais = s => s.replace(/ ([?!:;»])/g, fine + '$1').replace(/« /g, '«' + fine), telle = s => s;
// Les six langues prévues. pronta : le fichier testi/<code>.js existe et il est complet. virg : guillemets, puis guillemets à l'intérieur. typo : espaces propres à la langue.
// clavier : les rangées du duel ; « - » efface, « ! » lance le mot
const ACCENTS = 'àèìòù!', QWERTY = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm-', ACCENTS];
export const LINGUE = {
  fr: { nom: 'Français', pronta: true, virg: ['« ', ' »', '“', '”'], typo: francais, clavier: ['azertyuiop', 'qsdfghjklm', 'wxcvbn-', ACCENTS] },
  en: { nom: 'English', virg: ['“', '”', '‘', '’'], typo: telle, clavier: QWERTY },
  it: { nom: 'Italiano', virg: ['«', '»', '“', '”'], typo: telle, clavier: QWERTY },
  de: { nom: 'Deutsch', virg: ['„', '“', '‚', '‘'], typo: telle, clavier: ['qwertzuiop', 'asdfghjkl', 'yxcvbnm-', ACCENTS] },
  es: { nom: 'Español', virg: ['«', '»', '“', '”'], typo: telle, clavier: QWERTY },
  nl: { nom: 'Nederlands', virg: ['‘', '’', '“', '”'], typo: telle, clavier: QWERTY },
};
// Les quatre siciliens prévus (lot D10). Celui d'Agrigente est le seul écrit ; il sert de secours si une phrase manque ailleurs
export const PARLATI = { agrigentu: { nom: 'Girgenti', pronta: true }, cumuni: {}, punenti: {}, livanti: {} };
export const FORME = ['omu', 'fimmina', 'neutru']; // le héros : homme, femme, neutre. Dans un texte : [[io:prêt|prête|…]], toujours dans cet ordre
const testi = { fr }, scn = { agrigentu }, scelta = { lingua: 'fr', parlata: 'agrigentu', nome: '', forma: 'omu' }, amici = new Set();
export const manquants = new Set(); // clés demandées et introuvables (tests)

// ── Ce qu'un texte peut contenir, en plus des mots : [[nome|mot si le nom est vide]], [[io:homme|femme|neutre]], [[n]], [[n:mot|mots]]
const quantu = (l, n) => { try { return new Intl.PluralRules(l).select(n) === 'one' ? 0 : 1; } catch { return n > 1 ? 1 : 0; } }, cifra = (l, n) => { try { return typeof n === 'number' ? n.toLocaleString(l) : n; } catch { return n; } };
const riempi = (s, v, l) => s.includes('[[') ? s.replace(/\[\[(\w+)(?:\|([^\]]*)|:([^\]]*))?\]\]/g, (_, k, vide, choix) => {
  if (k === 'nome') return scelta.nome || vide || ''; if (choix === undefined) return cifra(l, v[k] ?? '');
  const c = choix.split('|'); return k === 'io' ? c[FORME.indexOf(scelta.forma)] ?? c[0] : c[Math.min(c.length - 1, quantu(l, v[k]))]; }) : s;
const cerca = (dossier, code, secours, k, v, l) => { let q = dossier[code]?.[k]; if (q === undefined) { manquants.add(`${code} ${k}`); q = dossier[secours][k]; } if (q === undefined) { console.warn('texte introuvable', k); return ''; } return typeof q === 'string' ? riempi(q, v, l) : Array.isArray(q) ? q.map(s => typeof s === 'string' ? riempi(s, v, l) : s) : q; };
export const TX = (k, v = {}) => cerca(testi, scelta.lingua, 'fr', k, v, scelta.lingua); // la langue du joueur
export const ho = k => (scn[scelta.parlata]?.[k] ?? scn.agrigentu[k]) !== undefined; // cette ligne facultative existe-t-elle ?
let lus = 0; export const sicilianuLettu = () => lus; // compte les mots siciliens demandés : une image peinte avec l'un d'eux est repeinte si l'on change de sicilien
export const SC = (k, v = {}) => { lus++; return cerca(scn, scelta.parlata, 'agrigentu', k, v, 'it'); }; // le sicilien choisi

// ── Ponctuation, guillemets, listes
const qui = () => LINGUE[scelta.lingua];
export const typo = s => qui().typo(s), typoS = francais; // typoS : le sicilien garde la même présentation dans toutes les langues
export const virgulette = s => qui().virg[0] + s + qui().virg[1];
// un guillemet dans un guillemet change de dessin : « … “ … ” … »
export const dintra = s => { const [a, b, c, d] = qui().virg.map(q => q.trim()), e = q => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return s.replace(new RegExp(`${e(a)}([^${e(a)}${e(b)}]*)${e(a)}\\s?([^${e(a)}${e(b)}]*?)\\s?${e(b)}`, 'g'), (_, x, y) => a + x + c + y + d); };
export const elenco = l => { try { return new Intl.ListFormat(scelta.lingua, { type: 'conjunction' }).format(l); } catch { return l.join(', '); } };
export const clavier = () => qui().clavier, codice = () => scelta.lingua, scelte = () => ({ ...scelta });

// ── Tables vivantes : elles ont l'air d'objets ordinaires, mais relisent les textes à chaque fois. Changer de langue ne casse donc rien
export const vivo = f => new Proxy({}, { get: (_, k) => f()[k], has: (_, k) => k in f(), ownKeys: () => Reflect.ownKeys(f()), getOwnPropertyDescriptor: (_, k) => { const d = Object.getOwnPropertyDescriptor(f(), k); return d && { ...d, configurable: true }; } });
export const suUna = l => Object.defineProperties([], Object.fromEntries(l.map((f, i) => [i, { get: f, enumerable: true, configurable: true }]))); // un tableau dont chaque case est relue

// ── La page : data-tx="clé" remplit le texte, data-txl l'étiquette lue à voix haute, data-sc un texte en sicilien
export const vestire = (r = document) => { document.documentElement.lang = scelta.lingua; r.querySelectorAll('[data-tx]').forEach(e => { e.textContent = TX(e.dataset.tx); }); r.querySelectorAll('[data-sc]').forEach(e => { e.textContent = SC(e.dataset.sc); }); r.querySelectorAll('[data-txl]').forEach(e => { e.setAttribute('aria-label', TX(e.dataset.txl)); }); };

export const etichetta = (e, k) => { e.dataset.txl = k; e.setAttribute('aria-label', TX(k)); };

// ── Choisir. Ces choix sont rangés à part de la partie (`nostra-ch1`) : les changer ne fait rien perdre
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(scelta)); } catch {} }, avvisa = () => { vestire(); for (const f of amici) f(); };
export const quandu = f => { amici.add(f); return () => amici.delete(f); }; // prévenu à chaque changement
export const lingua = async l => { if (!LINGUE[l]?.pronta) return false; testi[l] ??= (await import(`./testi/${l}.js`)).default; scelta.lingua = l; sauver(); avvisa(); return true; };
export const parlata = async p => { if (!PARLATI[p]?.pronta) return false; scn[p] ??= (await import(`./scn/${p}.js`)).default; scelta.parlata = p; sauver(); avvisa(); return true; };
export const eroe = ({ nome = scelta.nome, forma = scelta.forma } = {}) => { scelta.nome = String(nome).replace(/[<>&"[\]|{}]/g, '').trim().slice(0, 16); if (FORME.includes(forma)) scelta.forma = forma; sauver(); avvisa(); }; // le nom reste sur le téléphone
export const prova = (code, textes, sicilien) => { if (textes) { testi[code] = textes; LINGUE[code] = { virg: ['“', '”', '‘', '’'], typo: telle, clavier: QWERTY, pronta: true }; } if (sicilien) { scn[code] = sicilien; PARLATI[code] = { pronta: true }; } }; // pour les tests : une langue inventée
// Au démarrage : les choix de la dernière fois. Le français et le sicilien d'Agrigente sont toujours là, même hors connexion
try { const d = JSON.parse(localStorage.getItem(CLE)) || {}; if (FORME.includes(d.forma)) scelta.forma = d.forma; if (typeof d.nome === 'string') scelta.nome = d.nome; for (const [k, L, T, dir] of [['lingua', LINGUE, testi, 'testi'], ['parlata', PARLATI, scn, 'scn']]) if (L[d[k]]?.pronta) { T[d[k]] ??= (await import(`./${dir}/${d[k]}.js`)).default; scelta[k] = d[k]; } } catch {}
