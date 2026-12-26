// Nostra : petit moteur de musique. Tout est synthétisé, sans fichier son.
// Règle : rien de strident. Mélodies sous 700 Hz, timbres pauvres en harmoniques, aigus coupés en sortie.
export const MUS = (() => {
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const parse = (s, key, tr) => {
    const out = []; let t = 0;
    for (const [, ac, l, oc, n, sl, d] of s.replace(/\s/g, '').matchAll(/([\^_=]?)([A-Ga-gz])([',]*)(\d*)(\/?)(\d*)/g)) {
      const len = (n ? +n : 1) / (sl ? (d ? +d : 2) : 1);
      if (l !== 'z') { const k = l.toLowerCase(), a = ac === '^' ? 1 : ac === '_' ? -1 : ac === '=' ? 0 : key[k] || 0; out.push({ t, len, n: 60 + PC[l.toUpperCase()] + (l === k ? 12 : 0) + (oc[0] === ',' ? -12 : 12) * oc.length + a + tr }); }
      t += len;
    }
    return { notes: out, len: t };
  };
  // Accords : m = mineur, o = demi-diminué, 7 = septième, /X = basse imposée
  const chord = (name, tr) => {
    const m = name.match(/^([A-G])([#b]?)([mo]?)(7?)(?:\/([A-G])([#b]?))?$/), pc = (l, a) => (PC[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + tr + 24) % 12, r = pc(m[1], m[2]);
    const pcs = [r, (r + (m[3] ? 3 : 4)) % 12, (r + (m[3] === 'o' ? 6 : 7)) % 12], up = (p, lo) => lo + (p - lo % 12 + 12) % 12; let main = pcs.slice();
    if (m[4] || m[3] === 'o') { pcs.push((r + 10) % 12); main = pcs.slice(1); } // la fondamentale reste à la basse : moins de frottements
    const b = m[5] ? up(pc(m[5], m[6]), 40) : null;
    return { pcs, bass: b ?? up(r, 40), fifth: b ?? up(pcs[2], 40), v: main.map(p => up(p, 53)).sort((x, y) => x - y) };
  };
  // Seconde voix : la note de l'accord la plus proche, au moins une tierce sous la mélodie
  const under = (n, c) => { for (let k = n - 3; k > n - 12; k--) if (c.pcs.includes(k % 12)) return k; return n - 12; };

  // Transforme un air en liste d'événements { t, d, k (timbre), n (hauteur), v (volume) }
  function score(T) {
    const ev = [], roll = [], q = T.q; let t0 = 0;
    const add = (t, d, k, n, v) => ev.push({ t: (t0 + t) * q, d: d * q, k, n, v });
    for (const [name, o] of T.plan) {
      const S = T.sec[name], M = parse(S.m, T.key, T.tr), ch = S.ch.split(' ').map(c => chord(c, T.tr)), cu = T.cu, at = t => ch[Math.min(ch.length - 1, Math.floor(t / cu + 1e-6))];
      if (Math.abs(M.len - ch.length * cu) > 1e-6) throw new Error(`${T.id} ${name} : mélodie ${M.len}, accords ${ch.length * cu}`);
      for (const e of M.notes) { const strong = Math.abs(e.t % cu) < 1e-6; add(e.t, e.len, o.lead, e.n, strong ? 1 : .84); roll.push({ t: (t0 + e.t) * q, d: e.len * q, n: e.n }); }
      if (o.harm) { const H = S.h ? parse(S.h, T.key, T.tr).notes : M.notes.filter(e => e.len >= 1).map(e => ({ ...e, n: under(e.n, at(e.t)) })); for (const e of H) add(e.t, e.len, o.harm, e.n, .42); }
      ch.forEach((c, i) => {
        const t = i * cu, odd = i % 2, b = odd ? c.fifth : c.bass, v = c.v;
        if (o.acc === 'tar') { add(t, 1.7, 'bass', b, .9); add(t + 2, .8, 'pluck', v[0], .5); add(t + 2, .8, 'pluck', v[1], .5); add(t + 2, .8, 'pluck', v[2], .45); }
        if (o.acc === 'gal') { add(t, 1.5, 'bass', b, 1); add(t + 2, .8, 'bass', c.bass, .62); add(t + 1, .7, 'pluck', v[1], .4); add(t + 2, .8, 'pluck', v[2], .45); }
        if (o.acc === 'arp') { add(t, 2.6, 'bass', b, .8); for (let k = 0; k < 3; k++) add(t + k, 1.2, 'pluck', v[odd ? 2 - k : k], .5); }
        if (o.acc === 'arp3') { if (!odd || cu * q > .75) add(t, 3, 'bass', c.bass, .72); [v[0], v[1], v[2]].forEach((n, k) => add(t + k, 1.9, 'pluck', n, .5)); }
        if (o.acc === 'pom') { add(t, 1.1, 'bass', b, .85); add(t + 1, .8, 'pluck', v[0], .5); add(t + 1, .8, 'pluck', v[1], .5); add(t + 1, .8, 'pluck', v[2], .45); }
        if (o.acc === 'maz') { const b3 = i % 3, bar = (i - b3) / 3; if (!b3) add(t, 2.6, 'bass', bar % 2 ? c.fifth : c.bass, .9); else for (const n of v) add(t, 1.5, 'pluck', n, b3 === 1 ? .52 : .44); } // mazurka : trois temps par mesure
        if (o.acc === 'org') { v.forEach(n => add(t, cu * 1.05, 'pad', n, .5)); if (!odd) add(t, cu * 2, 'bass', c.bass, .55); }
        const D = o.drum;
        if (D >= 1 && D <= 3) { if (cu === 3) { if (!odd || D > 1) add(t, 1, 'boom', 0, D === 3 ? 1 : .7); add(t + 2, 1, 'tap', 0, D === 1 ? .4 : .62); if (D > 1) add(t + 1, 1, 'shk', 0, .5); if (D === 3 && i % 4 === 3) add(t + 1, 1, 'tap', 0, .5); } else { if (!odd) add(t, 1, 'boom', 0, .6); add(t + 1, 1, 'tap', 0, .4); } }
        if (D === 5) { const b3 = i % 3; if (!b3) add(t, 1, 'boom', 0, .7); else add(t, 1, 'tap', 0, b3 === 1 ? .55 : .38); if (b3 === 2) add(t + 2, 1, 'shk', 0, .45); }
        if (D === 4) { add(t, 1, 'hoof', 0, .8); add(t + 2, 1, 'hoof', 1, .55); }
      });
      t0 += M.len;
    }
    ev.sort((a, b) => a.t - b.t);
    return { ev, roll, dur: t0 * q };
  }

  // Timbres : harmoniques choisies une à une, donc aucun son dur
  const TIM = { ocar: [1, .1, .07, .02], mando: [1, .5, .26, .14, .07, .03], pulse: [1, .5, .3, .02, .1, .07], accor: [1, .5, .34, .16, .1, .05], box: [1, .02, .02, .16], pluck: [1, .4, .16, .06], pad: [1, .3, .1, .04], bass: [1, .62, .34, .16, .07] };
  const VOL = { ocar: .2, mando: .19, pulse: .125, accor: .12, box: .17, pluck: .072, pad: .045, bass: .2 };
  function rack(ac, dest = ac.destination) {
    const waves = {}; for (const k in TIM) { const a = TIM[k]; waves[k] = ac.createPeriodicWave(new Float32Array(a.length + 1), new Float32Array([0, ...a])); }
    const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = nb.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823 - 1; }
    const inp = ac.createGain(), tone = ac.createBiquadFilter(), sh = ac.createBiquadFilter(), vol = ac.createGain(), lim = ac.createDynamicsCompressor();
    tone.type = 'lowpass'; tone.frequency.value = 3200; tone.Q.value = .4; sh.type = 'highshelf'; sh.frequency.value = 2200; sh.gain.value = -5; lim.threshold.value = -12; lim.ratio.value = 5; lim.attack.value = .006; lim.release.value = .16;
    const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(), df = ac.createBiquadFilter(); dl.delayTime.value = .27; fb.gain.value = .26; wet.gain.value = .17; df.type = 'lowpass'; df.frequency.value = 1500;
    inp.connect(tone); inp.connect(dl); dl.connect(df).connect(fb).connect(dl); df.connect(wet).connect(tone); tone.connect(sh).connect(vol).connect(lim).connect(dest);
    return { ac, waves, nb, inp, tone, vol };
  }
  function play(R, out, e, t) {
    const { ac } = R, g = ac.createGain(); g.connect(out);
    if (e.k === 'boom' || e.k === 'hoof') { const o = ac.createOscillator(), h = e.k === 'hoof', f = h ? (e.n ? 300 : 370) : 135; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(h ? f * .7 : 58, t + (h ? .05 : .11)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((h ? .085 : .3) * e.v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + (h ? .1 : .24)); o.connect(g); o.start(t); o.stop(t + .26); return; }
    if (e.k === 'tap' || e.k === 'shk') { const b = ac.createBufferSource(), f = ac.createBiquadFilter(), sk = e.k === 'shk'; b.buffer = R.nb; f.type = 'bandpass'; f.frequency.value = sk ? 2400 : 950; f.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((sk ? .035 : .11) * e.v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + (sk ? .05 : .09)); b.connect(f).connect(g); b.start(t, Math.abs(Math.sin(t * 91)) * .8); b.stop(t + .12); return; }
    const v = VOL[e.k] * e.v, f = hz(e.n), sus = e.k === 'ocar' || e.k === 'accor' || e.k === 'pulse' || e.k === 'pad';
    const end = sus ? Math.max(.13, e.d * .93) : Math.max(e.k === 'pluck' ? .3 : .42, Math.min(e.d * 1.5, 1.7)), at = e.k === 'pad' ? .07 : e.k === 'ocar' ? .018 : .01;
    for (const c of e.k === 'accor' ? [-6, 6] : [0]) { const o = ac.createOscillator(); o.setPeriodicWave(R.waves[e.k]); o.frequency.value = f; o.detune.value = c; o.connect(g); if (e.k === 'ocar' && e.d > .5) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 4.8; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(9, t + .5); l.connect(lg).connect(o.detune); l.start(t); l.stop(t + end + .1); } o.start(t); o.stop(t + end + .09); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at);
    if (sus) { g.gain.setTargetAtTime(v * .72, t + at, .12); g.gain.setTargetAtTime(0, t + end - .02, .025); } else g.gain.exponentialRampToValueAtTime(.0001, t + end);
  }
  return { score, rack, play };
})();
