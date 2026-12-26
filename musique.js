// Les musiques du jeu : les airs siciliens d'airs.js, joués par moteur.js, et le choix de l'air selon le lieu et le moment.
// Décisions de Santo : « Mi votu e mi rivotu » seulement pour les moments émouvants ; les tarentelles aussi en promenade, de temps en temps ; jamais strident ; garder `leggera`.
import { MUS } from './moteur.js';
import { AIRS } from './airs.js';
const TARENTELLES = ['danza', 'napoletana', 'siciliana', 'calabria'], FRAPPE = new Set(['boom', 'tap', 'shk', 'hoof']);
// Programme de chaque lieu : [air, tours ou secondes]. « T » : une tarentelle légère, jamais deux fois de suite la même. « leggera » : l'air d'origine, dans game.js
const LIEUX = {
  vallee: [['leggera', 64], ['carritteri', 1], ['leggera', 50], ['T', 1], ['leggera', 64], ['massaru', 1], ['leggera', 50], ['T', 1]],
  rues: [['maritau', 1], ['leggera', 50], ['T', 1], ['leggera', 40], ['viale', 1], ['massaru', 1], ['leggera', 50], ['T', 1]],
  place: [['fontana', 2], ['leggera', 40], ['T', 1]], bar: [['massaru', 1], ['leggera', 40]], casa: [['leggera', 90]], eglise: [['marinai', 2]], fete: [['fasola', 2], ['leggera', 30]], voyage: [['ciuri', 9]],
};
const PAUSE = 4;
// Force de chaque air, mesurée en dB : elle sert à les jouer tous au même niveau, sans saut quand on passe de l'un à l'autre
const DB = { 'abballati-connue': -28.7, 'abballati-maitre': -26.9, danza: -27, napoletana: -29.1, siciliana: -26.4, calabria: -26.1, fasola: -25.8, viale: -32.1, maritau: -27.5, massaru: -26.8, fontana: -24.5, cummari: -27, tuppiti: -27.4, ciuri: -24.8, carritteri: -26.2, mivotu: -25.1, marinai: -30.4 }, FOND = -33.5, SCENE = -29;
export default function orchestre() {
  let ac = null, R = null, airs = [], lieu = null, prog = null, pos = 0, fin = 0, vise = null, depuis = 0, force = null, bas = 1, tarent = Math.random() * 4 | 0; const partitions = {};
  const partition = (id, leger) => partitions[id + (leger ? '-' : '')] ??= (() => { const S = MUS.score(AIRS.find(a => a.id === id)); return leger ? { ...S, ev: S.ev.filter(e => !FRAPPE.has(e.k)) } : S; })();
  const lacher = (a, f) => { a.fini = true; const t = ac.currentTime; a.bus.gain.cancelScheduledValues(t); a.bus.gain.setTargetAtTime(0, t, f / 3); setTimeout(() => { a.bus.disconnect(); airs = airs.filter(b => b !== a); }, f * 1000 + 400); };
  // Un air à la fois ; le précédent s'éteint en fondu
  const jouer = (id, { leger = false, vol = 1, fond = false, fois = 1e9, fondu = 1.4 } = {}) => { if (!R) return; for (const a of airs) if (!a.fini) lacher(a, fondu); const S = partition(id, leger), bus = ac.createGain(), t = ac.currentTime; bus.connect(R.inp); bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(vol * 10 ** (((fond ? FOND : SCENE) - (leger ? 1.5 : 0) - DB[id]) / 20), t + (fondu > 1 ? .9 : .05)); airs.push({ id, S, bus, t0: t + .12, i: 0, tour: 0, fois }); };
  const taire = (f = 1.4) => { for (const a of airs) if (!a.fini) lacher(a, f); };
  const suite = now => { const [q, n] = prog[pos++ % prog.length]; if (q === 'leggera') { taire(); O.leggera = true; fin = now + n; return; } O.leggera = false; let id = q; const T = q === 'T'; if (T) { tarent = (tarent + 1 + (Math.random() * 3 | 0)) % 4; id = TARENTELLES[tarent]; } jouer(id, { leger: T, fois: n, fond: true }); fin = now + partition(id, T).dur * n + PAUSE; };
  const O = { leggera: true, get air() { const a = airs.find(b => !b.fini); return a ? a.id : O.leggera ? 'leggera' : null; },
    init: (ctx, dest) => { if (R) return; ac = ctx; const g = ac.createGain(); g.gain.value = 1; g.connect(dest); R = MUS.rack(ac, g); R.vol.gain.value = .95; if (force && force.id) jouer(force.id, force.o); },
    // un moment de l'histoire impose son air, ou le silence (id = null), jusqu'à liberer()
    imposer: (id, o = {}) => { force = { id, o }; O.leggera = false; if (!R) return; id ? jouer(id, o) : taire(o.fondu); }, liberer: () => { force = null; lieu = null; }, get impose() { return !!force; },
    baisser: v => { bas = v; },
    tic: (ou, parle) => { if (!R || ac.state !== 'running') return; const now = ac.currentTime; R.vol.gain.setTargetAtTime(.95 * Math.min(bas, parle ? .5 : 1), now, bas < .3 ? .06 : .25);
      if (!force) { if (ou !== vise) { vise = ou; depuis = now; } if (ou !== lieu && (lieu === null || now - depuis > 1.2)) { lieu = ou; prog = LIEUX[ou] || LIEUX.rues; pos = 0; suite(now); } else if (prog && now > fin) suite(now); }
      for (const a of airs) { if (a.fini) continue; if (now - a.t0 - a.tour * a.S.dur > a.S.dur + 1) { a.t0 = now + .1; a.tour = 0; a.i = 0; } for (;;) { if (a.i >= a.S.ev.length) { a.i = 0; a.tour++; if (a.tour >= a.fois) { a.fini = true; const b = a; setTimeout(() => { b.bus.disconnect(); airs = airs.filter(c => c !== b); }, 2500); break; } } const e = a.S.ev[a.i], t = a.t0 + a.tour * a.S.dur + e.t; if (t > now + .45) break; a.i++; if (t < now - .05) continue; MUS.play(R, a.bus, e, Math.max(t, now)); } } },
  };
  return O;
}
