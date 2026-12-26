// L'oreille du jeu : reconnaît un mot sicilien dans la page, sans rien envoyer. Tourne dans un worker.
// Modèle : Omnilingual ASR CTC 300M v2 (Meta, Apache 2.0), réduit à 4 bits et à 46 lettres.
import * as ort from './vendor/ort/ort.wasm.min.mjs';
const LET = ['', ...' ctòmiáûqewêrnbíagèçxâyñoéôsvʃìdphîóklúùjuzàšf'], IX = Object.fromEntries(LET.map((c, i) => [c, i])), N = LET.length;
const PARTS = 9, TAILLE = 27e6, TOTAL = 222559245, VIDE = 2, LONG = 1.5; // VIDE : le modèle se tait trop ; LONG : ne pas favoriser les mots courts. Réglés sur 594 essais
ort.env.wasm.wasmPaths = new URL('./vendor/ort/', import.meta.url).href; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
let S;
const charger = async () => {
  const b = new Uint8Array(TOTAL); let o = 0, ca = null; try { ca = await caches.open('nostra-oreille-2'); } catch (e) {} // gardé pour la prochaine fois, si le navigateur le permet
  // Chaque morceau est un petit module WebAssembly dont la mémoire « m » contient 27 Mo du modèle
  // Un morceau raté est redemandé trois fois ; ceux déjà reçus restent en cache et ne sont pas retéléchargés
  for (let i = 0; i < PARTS; i++) for (let essai = 0; ; essai++) { const u = new URL(`./voix/m0${i}.wasm`, import.meta.url).href; try {
    let r = essai ? null : await ca?.match(u).catch(() => null); const neuf = !r; if (neuf) { r = await fetch(u, essai ? { cache: 'reload' } : {}); if (!r.ok) throw Error('fichier ' + i + ' : ' + r.status); }
    const l = r.body.getReader(), c = []; let k = 0; for (;;) { const { done, value } = await l.read(); if (done) break; c.push(value); k += value.length; postMessage({ av: Math.min(1, (o + k) / TOTAL) }); }
    const f = await new Blob(c).arrayBuffer(); c.length = 0; const { instance } = await WebAssembly.instantiate(f), n = Math.min(TAILLE, TOTAL - o); b.set(new Uint8Array(instance.exports.m.buffer, 0, n), o); if (neuf && ca) await ca.put(u, new Response(f, { headers: { 'Content-Type': 'application/wasm' } })).catch(() => {}); o += n; break;
  } catch (e) { await ca?.delete(u).catch(() => {}); if (essai > 2) throw e; postMessage({ av: o / TOTAL, reprise: essai + 1 }); await new Promise(ok => setTimeout(ok, 1200 * (essai + 1))); } }
  if (o !== TOTAL) throw Error('fichier incomplet'); postMessage({ av: 1, prep: true });
  S = await ort.InferenceSession.create(b, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  await S.run({ x: new ort.Tensor('float32', new Float32Array(16000).map(() => Math.random() * .01), [1, 16000]) }); };
const la = (a, b) => { if (a < b) [a, b] = [b, a]; return b < -1e8 ? a : a + Math.log1p(Math.exp(b - a)); };
// Probabilité que ces lettres, dans cet ordre, soient dans le son (algorithme CTC)
const ctc = (L, T, g) => { const s = [0]; for (const c of g) s.push(IX[c], 0); const m = s.length; let p = new Float64Array(m).fill(-1e9); p[0] = L[0]; p[1] = L[s[1]]; for (let t = 1; t < T; t++) { const q = new Float64Array(m); for (let j = 0; j < m; j++) { let v = p[j]; if (j) v = la(v, p[j - 1]); if (j > 1 && s[j] && s[j] !== s[j - 2]) v = la(v, p[j - 2]); q[j] = v + L[t * N + s[j]]; } p = q; } return la(p[m - 1], p[m - 2]); };
// Les traits du son testé, ddr ou tr (cinq fenêtres autour de la consonne) ; la décision se prend dans voix.js
const traits = (K, H, T, [a, c0, z]) => { const s = [0]; for (const c of a + c0 + z) s.push(IX[c], 0); const n = s.length, B = []; let D = new Float64Array(n).fill(-1e9); D[0] = K[0]; D[1] = K[s[1]];
  for (let t = 1; t < T; t++) { const q = new Float64Array(n), b = new Uint8Array(n); for (let j = 0; j < n; j++) { let v = D[j], k = j; if (j && D[j - 1] >= v) { v = D[j - 1]; k = j - 1; } if (j > 1 && s[j] && s[j] !== s[j - 2] && D[j - 2] >= v) { v = D[j - 2]; k = j - 2; } q[j] = v + K[t * N + s[j]]; b[j] = k; } D = q; B[t] = b; }
  let j = D[n - 1] > D[n - 2] ? n - 1 : n - 2, c = -1; const vise = 2 * a.length + 1; for (let t = T - 1; t >= 0; t--) { if (j === vise) c = t; if (t) j = B[t][j]; } if (c < 0) c = T >> 1;
  const F = new Float32Array(5120); [[-6, -5, -4], [-3, -2, -1], [0, 1], [2, 3, 4], [5, 6, 7]].forEach((f, i) => { for (const d of f) { const t = Math.min(T - 1, Math.max(0, c + d)) * 1024; for (let k = 0; k < 1024; k++) F[i * 1024 + k] += H[t + k] / f.length; } }); return F; };
const ecouter = async (x, mots, tr) => { let m = 0, v = 0; for (const a of x) m += a; m /= x.length; for (const a of x) v += (a - m) ** 2; v = Math.sqrt(v / x.length) + 1e-5; const y = x.map(a => (a - m) / v);
  const R = await S.run({ x: new ort.Tensor('float32', y, [1, y.length]) }), L = R.logits.data, T = L.length / N, K = new Float32Array(L); let lu = '', pr = -1;
  for (let t = 0; t < T; t++) { const r = K.subarray(t * N, t * N + N); let b = 0; r.forEach((a, i) => { if (a > r[b]) b = i; }); if (b !== pr && b) lu += LET[b]; pr = b; r[0] -= VIDE; const h = Math.max(...r); let s = 0; for (const a of r) s += Math.exp(a - h); s = Math.log(s) + h; for (let i = 0; i < N; i++) r[i] -= s; }
  return { lu, f: tr ? traits(K, R.h.data, T, tr) : null, sc: Object.fromEntries(Object.entries(mots).map(([k, gs]) => [k, Math.max(...gs.map(g => ctc(K, T, g) + LONG * g.length))])) }; };
onmessage = async ({ data: d }) => { try { if (d.charger) { await charger(); postMessage({ pret: true }); } else { const t = performance.now(), r = await ecouter(d.x, d.mots || {}, d.tr); postMessage({ id: d.id, ...r, ms: performance.now() - t }); } } catch (e) { postMessage({ id: d.id, err: String(e.message || e) }); } };
