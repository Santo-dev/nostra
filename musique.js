// Les musiques du jeu : les airs siciliens d'airs.js, joués par moteur.js, et le choix de l'air selon le lieu et le moment.
// Décisions de Santo : « Mi votu e mi rivotu » seulement pour les moments émouvants ; les tarentelles aussi en promenade, de temps en temps ; jamais strident. `leggera` (l'air d'origine, dans game.js) ne se joue plus : pas cohérent avec le reste (Santo, 26 décembre 2026, 23 h 46).
import { MUS } from './moteur.js';
import { AIRS } from './airs.js';
const TARENTELLES = ['danza', 'napoletana', 'siciliana', 'calabria'], FRAPPE = new Set(['boom', 'tap', 'shk', 'hoof']);
// Programme de chaque lieu : [air, tours ou secondes]. « T » : une tarentelle légère, jamais deux fois de suite la même.
const LIEUX = {
  vallee: [['T', 1], ['carritteri', 1], ['maritau', 1], ['massaru', 1], ['T', 1], ['fontana', 1], ['viale', 1], ['T', 1], ['fasola', 1]],
  rues: [['maritau', 1], ['T', 1], ['viale', 1], ['massaru', 1], ['T', 1]],
  place: [['fontana', 2], ['T', 1]], bar: [['massaru', 1], ['viale', 1]], casa: [['viale', 1]], eglise: [['marinai', 2]], fete: [['fasola', 2], ['T', 1]], voyage: [['ciuri', 9]],
};
const PAUSE = 7; // entre deux airs, on entend la nature
// Force de chaque air, mesurée en dB : elle sert à les jouer tous au même niveau, sans saut quand on passe de l'un à l'autre
const DB = { 'abballati-connue': -28.7, 'abballati-maitre': -26.9, danza: -27, napoletana: -29.1, siciliana: -26.4, calabria: -26.1, fasola: -25.8, viale: -32.1, maritau: -27.5, massaru: -26.8, fontana: -24.5, cummari: -27, tuppiti: -27.4, ciuri: -24.8, carritteri: -26.2, mivotu: -25.1, marinai: -30.4 }, FOND = -33.5, SCENE = -29;
export default function orchestre() {
  let ac = null, R = null, airs = [], lieu = null, prog = null, pos = 0, fin = 0, vise = null, depuis = 0, force = null, bas = 1, tarent = Math.random() * 4 | 0; const partitions = {};
  const partition = (id, leger) => partitions[id + (leger ? '-' : '')] ??= (() => { const S = MUS.score(AIRS.find(a => a.id === id)); return leger ? { ...S, ev: S.ev.filter(e => !FRAPPE.has(e.k)) } : S; })();
  const lacher = (a, f) => { a.fini = true; const t = ac.currentTime; a.bus.gain.cancelScheduledValues(t); a.bus.gain.setTargetAtTime(0, t, f / 3); setTimeout(() => { a.bus.disconnect(); airs = airs.filter(b => b !== a); }, f * 1000 + 400); };
  // Un air à la fois ; le précédent s'éteint en fondu
  const jouer = (id, { leger = false, vol = 1, fond = false, fois = 1e9, fondu = 1.4, de = 0 } = {}) => { if (!R) return; for (const a of airs) if (!a.fini) lacher(a, fondu); const S = partition(id, leger), bus = ac.createGain(), t = ac.currentTime; bus.connect(R.inp); bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(vol * 10 ** (((fond ? FOND : SCENE) - (leger ? 1.5 : 0) - DB[id]) / 20), t + (fondu > 1 ? .9 : .05)); const tour = Math.floor(de / S.dur); airs.push({ id, S, bus, t0: t + .12 - de, i: Math.max(0, S.ev.findIndex(e => e.t >= de - tour * S.dur)), tour, fois, leger, fond }); };
  // La balade garde sa place : après un duel ou une scène, on reprend l'air là où il s'était arrêté, et la liste ne repart pas du début (Santo, 30 décembre 2026)
  const place = {}, garder = () => { if (!lieu || !prog || !ac) return; const a = airs.find(b => b.fond && !b.fini), now = ac.currentTime; place[lieu] = { pos, reste: Math.max(0, fin - now), air: a && { id: a.id, leger: a.leger, fois: a.fois, de: Math.max(0, now - a.t0) } }; };
  const taire = (f = 1.4) => { for (const a of airs) if (!a.fini) lacher(a, f); };
  const suite = now => { const [q, n] = prog[pos++ % prog.length]; if (q === 'leggera') { taire(); O.leggera = true; fin = now + n; return; } O.leggera = false; let id = q; const T = q === 'T'; if (T) { tarent = (tarent + 1 + (Math.random() * 3 | 0)) % 4; id = TARENTELLES[tarent]; } jouer(id, { leger: T, fois: n, fond: true }); fin = now + partition(id, T).dur * n + PAUSE; };
  const O = { leggera: false, get air() { const a = airs.find(b => !b.fini); return a ? a.id : O.leggera ? 'leggera' : null; },
    init: (ctx, dest) => { if (R) return; ac = ctx; const g = ac.createGain(); g.gain.value = 1; g.connect(dest); R = MUS.rack(ac, g); R.vol.gain.value = .95; if (force && force.id) jouer(force.id, force.o); },
    // un moment de l'histoire impose son air, ou le silence (id = null), jusqu'à liberer()
    imposer: (id, o = {}) => { if (!force) garder(); force = { id, o }; O.leggera = false; if (!R) return; id ? jouer(id, o) : taire(o.fondu); }, liberer: () => { force = null; lieu = null; }, get impose() { return !!force; },
    baisser: v => { bas = v; },
    tic: (ou, parle) => { if (!R || ac.state !== 'running') return; const now = ac.currentTime; R.vol.gain.setTargetAtTime(.95 * Math.min(bas, parle ? .5 : 1), now, bas < .3 ? .06 : .25);
      if (!force) { if (ou !== vise) { vise = ou; depuis = now; } if (ou !== lieu && (lieu === null || now - depuis > 1.2)) { garder(); lieu = ou; prog = LIEUX[ou] || LIEUX.rues; const p = place[ou]; pos = p ? p.pos : 0; if (p && p.reste > 1.5) { fin = now + p.reste; p.air ? jouer(p.air.id, { ...p.air, fond: true }) : taire(); } else suite(now); } else if (prog && now > fin) suite(now); }
      for (const a of airs) { if (a.fini) continue; if (now - a.t0 - a.tour * a.S.dur > a.S.dur + 1) { a.t0 = now + .1; a.tour = 0; a.i = 0; } for (;;) { if (a.i >= a.S.ev.length) { a.i = 0; a.tour++; if (a.tour >= a.fois) { a.fini = true; const b = a; setTimeout(() => { b.bus.disconnect(); airs = airs.filter(c => c !== b); }, 2500); break; } } const e = a.S.ev[a.i], t = a.t0 + a.tour * a.S.dur + e.t; if (t > now + .45) break; a.i++; if (t < now - .05) continue; MUS.play(R, a.bus, e, Math.max(t, now)); } } },
  };
  return O;
}
