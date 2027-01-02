// Les personnages de Nostra : fabrique, animation, expressions. Fiches et règles du style : claude/fiches-personnages.md dans le projet Claude.
// makePerson(options) → { g, body, parts: { head, eyes, torso, aL, aR, lL, lR }, … } (à ajouter soi-même à la scène), animPerson(p, dt, t),
// setFace(p, 'neutre' | 'content' | 'surpris' | 'decu'), detail(p, loin) pour la version légère, seated(p).
//
// Principe : chaque vêtement, mèche ou main est décrit par une fonction de distance (« à combien suis-je de la surface ? »),
// puis transformé en maillage lisse. Les volumes se fondent au lieu de se traverser : pas de dents de scie, pas de trous.
// Ce calcul prend environ une seconde par personnage : `python3 tools/personnages.py` le fait à l'avance et range les formes dans personnages/*.bin.
// Le jeu les lit avec load(). Si une forme manque (options modifiées), elle est calculée sur place : le jeu marche quand même, plus lentement.
import { economie } from './memoire.js';
export default function personnages(THREE) {
const V3 = THREE.Vector3, C = h => new THREE.Color(h);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const { min, max, abs, hypot, sin, cos, PI } = Math;

// ───────── Volumes de base. Chaque fonction rend f(x, y, z) = distance signée, négative à l'intérieur
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, r) => min(max(a, b) + r, 0) + hypot(max(a + r, 0), max(b + r, 0)) - r; // coupe à l'arête ronde, de rayon r
const ell = (cx, cy, cz, a, b, c) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const p = x / a, q = y / b, r = z / c, k = hypot(p, q, r); if (k < 1e-5) return -min(a, b, c); return k * (k - 1) / hypot(p / a, q / b, r / c); };
const cone = (A, B, ra, rb) => { const [ax, ay, az] = A, bx = B[0] - ax, by = B[1] - ay, bz = B[2] - az, L = bx * bx + by * by + bz * bz; return (x, y, z) => { x -= ax; y -= ay; z -= az; const t = clamp((x * bx + y * by + z * bz) / L); return hypot(x - bx * t, y - by * t, z - bz * t) - (ra + (rb - ra) * t); }; };
const box = (cx, cy, cz, a, b, c, r) => (x, y, z) => { x = abs(x - cx) - a + r; y = abs(y - cy) - b + r; z = abs(z - cz) - c + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; };
const turn = (f, cx, cy, cz, rx = 0, ry = 0, rz = 0) => { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).elements; return (x, y, z) => { x -= cx; y -= cy; z -= cz; return f(e[0] * x + e[1] * y + e[2] * z, e[4] * x + e[5] * y + e[6] * z, e[8] * x + e[9] * y + e[10] * z); }; };
const melt = (k, ...F) => (x, y, z) => { let d = F[0](x, y, z); for (let i = 1; i < F.length; i++) d = smin(d, F[i](x, y, z), k); return d; };
const cut = (k, ...F) => (x, y, z) => { let d = F[0](x, y, z); for (let i = 1; i < F.length; i++) d = smax(d, F[i](x, y, z), k); return d; };
const mirror = f => (x, y, z) => f(abs(x), y, z);
// Une mèche : courbe à trois points, épaisse à la racine, effilée au bout, un peu aplatie
const lock = (a, b, c, r0, r1 = .02) => { const n = 9, P = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([0, 1, 2].map(k => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k])); R.push(lerp(r0, r1, t ** 1.7) * (1 + .22 * sin(t * PI))); }
  const S = []; for (let i = 0; i < n; i++) S.push(cone(P[i], P[i + 1], R[i], R[i + 1])); const m = P.reduce((s, p) => s.map((v, k) => v + p[k] / (n + 1)), [0, 0, 0]), far = max(...P.map((p, i) => hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]) + R[i]));
  return (x, y, z) => { const q = hypot(x - m[0], y - m[1], z - m[2]) - far; if (q > .12) return q; let d = 9; for (const s of S) d = min(d, s(x, y, z)); return d; }; };
// Volume tourné autour de l'axe vertical : prof = [[hauteur, rayon], …], courbe lissée
const lathe = (prof, flat = .86, lean = () => 0, wave = null) => { const n = prof.length, R = y => { if (y <= prof[0][0]) return prof[0][1]; for (let i = 1; i < n; i++) if (y < prof[i][0]) { const a = prof[max(0, i - 2)], b = prof[i - 1], c = prof[i], d = prof[min(n - 1, i + 1)], h = c[0] - b[0], t = (y - b[0]) / h, m0 = (c[1] - a[1]) / (c[0] - a[0]) * h, m1 = (d[1] - b[1]) / (d[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; return b[1] * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + c[1] * (3 * t2 - 2 * t3) + m1 * (t3 - t2); } return prof[n - 1][1]; };
  return (x, y, z) => { z = (z - lean(y)) / flat; const r = hypot(x, z), q = R(y) + (wave ? wave(Math.atan2(x, z), y) : 0); return (r - q) * .84; }; };
const above = h => (x, y, z) => h - y, below = h => (x, y, z) => y - h;
// Couche de tissu posée sur un volume : épouse la forme, avec une vraie épaisseur
const layer = (f, t) => (x, y, z) => { const d = f(x, y, z); return max(d - t, -d - .03); };

// ───────── Du volume au maillage (« surface nets ») : grille grossière d'abord, fine seulement près de la surface
// Puis allègement : on retire les arêtes qui changent le moins la forme (erreur quadrique), surtout sur les zones lisses
function lighten(P, I, limit) {
  const nv = P.length / 3, nt = I.length / 3, Q = new Float64Array(nv * 10), of = Array.from({ length: nv }, () => []), dead = new Uint8Array(nt), gone = new Uint8Array(nv), ver = new Uint32Array(nv), n = [0, 0, 0];
  const nor = (a, b, c, o) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; const l = hypot(o[0], o[1], o[2]) || 1e-12; o[0] /= l; o[1] /= l; o[2] /= l; return l; }, pt = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  for (let t = 0; t < nt; t++) { const a = pt(I[t * 3]), A = nor(a, pt(I[t * 3 + 1]), pt(I[t * 3 + 2]), n), [x, y, z] = n, d = -(x * a[0] + y * a[1] + z * a[2]), k = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (let e = 0; e < 3; e++) { const v = I[t * 3 + e]; of[v].push(t); for (let q = 0; q < 10; q++) Q[v * 10 + q] += k[q] * A; } }
  const err = (a, b, p) => { const q = i => Q[a * 10 + i] + Q[b * 10 + i], [x, y, z] = p; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); };
  const heap = [], up = e => { let i = heap.length; heap.push(e); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; }, pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return r; };
  const edge = (a, b) => { const p = pt(a), r = pt(b), m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2, (p[2] + r[2]) / 2], L = (p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2 + (p[2] - r[2]) ** 2; let best = m, c = err(a, b, m); for (const q of [p, r]) { const e = err(a, b, q); if (e < c) { c = e; best = q; } } c = abs(c) + L * L * 1.6e-3; if (c < limit) up([c, a, b, ver[a], ver[b], best]); };
  const ring1 = v => { const S = new Set(); for (const t of of[v]) if (!dead[t]) for (let e = 0; e < 3; e++) if (I[t * 3 + e] !== v) S.add(I[t * 3 + e]); return S; };
  for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) { const a = I[t * 3 + e], b = I[t * 3 + (e + 1) % 3]; if (a < b) edge(a, b); }
  const o0 = [0, 0, 0], o1 = [0, 0, 0]; while (heap.length) { const [, a, b, va, vb, p] = pop(); if (gone[a] || gone[b] || ver[a] !== va || ver[b] !== vb) continue; const ra = ring1(a), rb = ring1(b); let com = 0; for (const x of ra) if (rb.has(x)) com++; if (com !== 2) continue;
    let bad = false; for (const [v, w] of [[a, b], [b, a]]) for (const t of of[v]) { if (dead[t] || bad) continue; const T = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]]; if (T.includes(w)) continue; const q = T.map(pt); nor(...q, o0); q[T.indexOf(v)] = p; if (nor(...q, o1) < 1e-9 || o0[0] * o1[0] + o0[1] * o1[1] + o0[2] * o1[2] < .55) bad = true; } if (bad) continue;
    P[a * 3] = p[0]; P[a * 3 + 1] = p[1]; P[a * 3 + 2] = p[2]; gone[b] = 1; ver[a]++; for (let q = 0; q < 10; q++) Q[a * 10 + q] += Q[b * 10 + q];
    for (const t of of[b]) { if (dead[t]) continue; const i = [0, 1, 2].findIndex(e => I[t * 3 + e] === b); if (I[t * 3] === a || I[t * 3 + 1] === a || I[t * 3 + 2] === a) dead[t] = 1; else { I[t * 3 + i] = a; of[a].push(t); } } of[a] = of[a].filter(t => !dead[t]); for (const x of ring1(a)) edge(a, x); }
  const map = new Int32Array(nv).fill(-1), P2 = [], I2 = []; for (let t = 0; t < nt; t++) if (!dead[t]) for (let e = 0; e < 3; e++) { const v = I[t * 3 + e]; if (map[v] < 0) { map[v] = P2.length / 3; P2.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } I2.push(map[v]); } return [P2, I2];
}
function net(f, b, h, limit) {
  let P = []; const nx = Math.ceil((b[3] - b[0]) / h) + 2, ny = Math.ceil((b[4] - b[1]) / h) + 2, nz = Math.ceil((b[5] - b[2]) / h) + 2, X = b[0] - h, Y = b[1] - h, Z = b[2] - h;
  const id = (i, j, k) => i + nx * (j + ny * k), D = new Float32Array(nx * ny * nz).fill(NaN), at = new Int32Array(nx * ny * nz).fill(-1), cells = [], q = 4, far = q * h * .866 * 1.5;
  for (let k = 0; k < nz - 1; k += q) for (let j = 0; j < ny - 1; j += q) for (let i = 0; i < nx - 1; i += q) {
    if (abs(f(X + (i + q / 2) * h, Y + (j + q / 2) * h, Z + (k + q / 2) * h)) > far) continue;
    for (let c = k; c <= min(k + q, nz - 1); c++) for (let e = j; e <= min(j + q, ny - 1); e++) for (let a = i; a <= min(i + q, nx - 1); a++) { const n = id(a, e, c); if (D[n] !== D[n]) D[n] = f(X + a * h, Y + e * h, Z + c * h); }
    for (let c = k; c < min(k + q, nz - 1); c++) for (let e = j; e < min(j + q, ny - 1); e++) for (let a = i; a < min(i + q, nx - 1); a++) cells.push(a, e, c); }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let c = 0; c < cells.length; c += 3) { const i = cells[c], j = cells[c + 1], k = cells[c + 2]; let m = 0; for (let e = 0; e < 8; e++) { v[e] = D[id(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))]; if (v[e] < 0) m |= 1 << e; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, d] of E) if (v[a] < 0 !== v[d] < 0) { const t = v[a] / (v[a] - v[d]); x += lerp(a & 1, d & 1, t); y += lerp(a >> 1 & 1, d >> 1 & 1, t); z += lerp(a >> 2, d >> 2, t); n++; }
    at[id(i, j, k)] = P.length / 3; P.push(X + (i + x / n) * h, Y + (j + y / n) * h, Z + (k + z / n) * h); }
  let I = []; const g = [0, 0, 0], grad = (x, y, z, e) => { g[0] = f(x + e, y, z) - f(x - e, y, z); g[1] = f(x, y + e, z) - f(x, y - e, z); g[2] = f(x, y, z + e) - f(x, y, z - e); const l = hypot(...g) || 1; g[0] /= l; g[1] /= l; g[2] /= l; return l / (2 * e); };
  const settle = (n, rep) => { for (let r = 0; r < rep; r++) { const d = f(P[n], P[n + 1], P[n + 2]), l = max(.4, grad(P[n], P[n + 1], P[n + 2], h * .2)), s = clamp(d / l, -h * .5, h * .5); P[n] -= g[0] * s; P[n + 1] -= g[1] * s; P[n + 2] -= g[2] * s; } }; for (let n = 0; n < P.length; n += 3) settle(n, 1);
  const d2 = (a, c) => hypot(P[a * 3] - P[c * 3], P[a * 3 + 1] - P[c * 3 + 1], P[a * 3 + 2] - P[c * 3 + 2]), S = [1, nx, nx * ny];
  for (let c = 0; c < cells.length; c += 3) { const i = cells[c], j = cells[c + 1], k = cells[c + 2], o = id(i, j, k); for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, w = (a + 2) % 3, q0 = [i, j, k]; if (!q0[u] || !q0[w]) continue; const s0 = D[o] < 0, s1 = D[o + S[a]] < 0; if (s0 === s1) continue;
    let q = [at[o], at[o - S[u]], at[o - S[u] - S[w]], at[o - S[w]]]; if (min(...q) < 0) continue; if (!s0) q.reverse(); d2(q[0], q[2]) < d2(q[1], q[3]) ? I.push(q[0], q[1], q[2], q[0], q[2], q[3]) : I.push(q[1], q[2], q[3], q[1], q[3], q[0]); } }
  // Détente : chaque point glisse vers le centre de ses voisins, puis revient sur la surface. Les bords deviennent réguliers
  const sum = new Float32Array(P.length), cnt = new Uint8Array(P.length / 3); for (let r = 0; r < 4; r++) { sum.fill(0); cnt.fill(0); for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e], b = I[i + (e + 1) % 3]; for (let k = 0; k < 3; k++) sum[a * 3 + k] += P[b * 3 + k]; cnt[a]++; }
    for (let n = 0; n < P.length; n += 3) { const c = cnt[n / 3]; if (!c) continue; for (let k = 0; k < 3; k++) P[n + k] = lerp(P[n + k], sum[n + k] / c, .55); settle(n, 1); } }
  if (limit) [P, I] = lighten(P, I, limit); const N = new Float32Array(P.length);
  for (let n = 0; n < P.length; n += 3) { settle(n, 1); grad(P[n], P[n + 1], P[n + 2], h * .32); N.set(g, n); }
  return { P, N, I };
}
// Un cordon ou une sangle le long d'une courbe
const cord = (pts, r, n) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n, r, 6); return { P: [...g.attributes.position.array], N: [...g.attributes.normal.array], I: [...g.index.array] }; };
const spot = (f, a, y, out = 0, cz = 0) => { let r = .5; while (r > 0 && f(sin(a) * r, y, cz + cos(a) * r) > out) r -= .003; return [sin(a) * r, y, cz + cos(a) * r]; };

// Ourlets, ceintures, semelles : un anneau régulier qui épouse le volume f, à la hauteur y0 (± hh) et d'épaisseur t
function ring(f, y0, hh, t, n, { cz = 0, m = 5, deep = t * .8, wave = null } = {}) {
  const P = [], I = [], at = (a, y) => { const u = sin(a), w = cos(a); let lo = 0, hi = .5; for (let r = .5; r > 0; r -= .02) if (f(u * r, y, cz + w * r) < 0) { lo = r; hi = r + .02; break; } for (let i = 0; i < 12; i++) { const r = (lo + hi) / 2; f(u * r, y, cz + w * r) < 0 ? lo = r : hi = r; } return lo; };
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2; for (let j = 0; j < m; j++) { const q = (j + .5) / m * PI * 2, c = cos(q), z = sin(q), y = y0 + (wave ? wave(a) : 0) + hh * Math.sign(z) * abs(z) ** .7, r = at(a, y) + (c > 0 ? t * c ** .7 : c * deep); P.push(sin(a) * r, y, cz + cos(a) * r); const b = i * m + j, d = i * m + (j + 1) % m, e = (i + 1) % n * m + j, g = (i + 1) % n * m + (j + 1) % m; I.push(b, e, g, b, g, d); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); return { P, N: [...G.attributes.normal.array], I };
}

// ───────── Matière : rugosité et douceur par sommet (peau mate, tissu mat, cheveux satinés, cuir un peu brillant)
const SKIN = [.62, 1], CLOTH = [.88, .75], HAIR = [.62, .5], LEATHER = [.38, .1], METAL = [.25, 0], PLAID = [.88, .75, 2]; // PLAID : chemise à carreaux, dessinée par le shader
const matter = map => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map }); m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mt;varying vec3 vMt,vPo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt=mt;vPo=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMt,vPo;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=vMt.x;').replace('#include <color_fragment>', '#include <color_fragment>\nif(vMt.z>1.5){float R=length(vPo.xz),nb=R>.13?34.:15.;vec2 q=vec2(atan(vPo.x,vPo.z)/6.2832*nb+.5,vPo.y/.039),w=fwidth(q);w.x=min(w.x,.3);vec2 d=abs(fract(q)-.5),b=smoothstep(vec2(.17)+w,vec2(.17)-w,d);float k=(b.x+b.y)*.5;diffuseColor.rgb*=mix(vec3(1.),vec3(.05,.065,.12),clamp(k*1.5,0.,1.)*(.8+.2*k));}')
    .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, 'directLight.color*=mix($1,1.,vMt.z<-.5?.8:0.);'))
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float fr=1.-saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse*=1.+vMt.y*(.9*fr*fr*fr+.12);}'); };
  m.customProgramCacheKey = () => 'perso'; return m; };

// ───────── Visage dessiné : 416 × 416 pixels pour la face, une colonne pour les rayures, une bande blanche pour le reste
const FW = .34, FP = 416, TX = 512, px = FP / (2 * FW), hexA = (c, a) => { c = C(c); return `rgba(${c.r ** (1 / 2.2) * 255 | 0},${c.g ** (1 / 2.2) * 255 | 0},${c.b ** (1 / 2.2) * 255 | 0},${a})`; };
function paint(p) {
  if (!p.ctx.canvas.width) p.ctx.canvas.width = p.ctx.canvas.height = TX; // toile vidée quand on a quitté le lieu (memoire.js)
  const { ctx: g, traits: k, o } = p, e = p.face, open = p.mouth, shut = p.shut, X = x => (x + FW) * px, Y = y => FP - y * px, L = v => v * px;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = o.skin || '#f2c49b'; g.fillRect(0, 0, 424, TX); g.lineCap = g.lineJoin = 'round';
  const oval = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), L(a), L(b), r, 0, 7); g.fill(); }, line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = L(w); g.beginPath(); g.moveTo(X(pts[0]), Y(pts[1])); pts.length > 4 ? g.quadraticCurveTo(X(pts[2]), Y(pts[3]), X(pts[4]), Y(pts[5])) : g.lineTo(X(pts[2]), Y(pts[3])); g.stroke(); };
  const glow = (x, y, r, c, a, q = 1) => { g.save(); g.translate(X(x), Y(y)); g.scale(1, q); const G = g.createRadialGradient(0, 0, 0, 0, 0, L(r)); G.addColorStop(0, hexA(c, a)); G.addColorStop(.45, hexA(c, a * .7)); G.addColorStop(1, hexA(c, 0)); g.fillStyle = G; g.beginPath(); g.arc(0, 0, L(r), 0, 7); g.fill(); g.restore(); };
  const ex = k.ex, ey = k.ey, dark = '#2b1a1c', lip = k.lip, fold = hexA(C(o.skin || '#f2c49b').multiply(C(k.old ? '#c8876f' : '#d99a80')), .75);
  for (const s of [-1, 1]) glow(s * k.cx, k.cy, k.cr, k.blush, k.ba * (e === 'content' ? 1.25 : 1), .8); glow(0, k.ny, .06, k.blush, .3); if (k.stubble) glow(0, .07, .24, '#8d8a90', .3, .62);
  // Rides douces : pattes d'oie, plis du sourire
  if (k.old) for (const s of [-1, 1]) { const w = .009; line([s * (ex + .068), ey + .012, s * (ex + .085), ey + .022, s * (ex + .098), ey + .038], w, fold); line([s * (ex + .07), ey - .012, s * (ex + .09), ey - .012, s * (ex + .106), ey - .004], w, fold); if (!o.tash) line([s * .088, k.my + .07, s * .125, k.my + .035, s * .112, k.my - .012], w, fold); }
  // Yeux
  for (const s of [-1, 1]) { const x = s * ex, w = k.ew, h = k.eh;
    if (shut || e === 'content') { const up = shut && e !== 'content' ? -1 : 1; line([x - w * 1.35, ey - up * h * .22, x, ey + up * h * .62, x + w * 1.35, ey - up * h * .22], .021, dark); }
    else if (k.big) { const H = h * (e === 'surpris' ? 1.14 : 1), W = w * (e === 'surpris' ? 1.08 : 1), r = e === 'surpris' ? .72 : .86; g.save(); oval(x, ey, W, H, '#fffaf3'); g.beginPath(); g.ellipse(X(x), Y(ey), L(W), L(H), 0, 0, 7); g.clip(); oval(x - s * .006, ey - .006 - (e === 'decu' ? .014 : 0), W * r, H * r, k.iris); oval(x - s * .006, ey + .004 - (e === 'decu' ? .014 : 0), W * r * .66, H * r * .68, dark); oval(x - s * .006, ey - H * .5, W * .4, H * .2, hexA('#d99a62', .75)); if (e === 'decu') { g.fillStyle = o.skin; g.beginPath(); g.moveTo(X(x - .1), Y(ey + .12)); g.lineTo(X(x + .1), Y(ey + .12)); g.lineTo(X(x + .1), Y(ey + (s > 0 ? .018 : .05))); g.lineTo(X(x - .1), Y(ey + (s > 0 ? .05 : .018))); g.fill(); } g.restore(); line([x - W * 1.02, ey + H * (e === 'decu' ? .3 : .42), x, ey + H * (e === 'decu' ? .62 : 1.36), x + W * 1.02, ey + H * (e === 'decu' ? .3 : .42)], .017, dark); oval(x + .014, ey + H * (e === 'decu' ? .02 : .34), W * .27, H * .22, '#ffffff'); }
    else { const sq = e === 'surpris' ? 1.16 : e === 'decu' ? .84 : k.squint || 1, W = w * (e === 'surpris' ? 1.08 : 1), y = ey - (e === 'decu' ? .008 : 0); if (e === 'surpris') oval(x, y, W + .017, h * sq + .017, '#fffaf3'); oval(x, y, W, h * sq, dark); oval(x, y - h * sq * .46, W * .58, h * sq * .32, hexA(k.iris, .8)); oval(x + W * .28, y + h * sq * (e === 'decu' ? .1 : .42), W * .34, h * sq * .24, '#ffffff');
      if (k.squint && e === 'neutre') { g.strokeStyle = g.fillStyle = o.skin; g.beginPath(); g.moveTo(X(x - W * 1.7), Y(y - h * sq * 1.25)); g.quadraticCurveTo(X(x), Y(y - h * sq * .3), X(x + W * 1.7), Y(y - h * sq * 1.25)); g.fill(); line([x - W * 1.45, y - h * sq * .98, x, y - h * sq * .48, x + W * 1.45, y - h * sq * .98], .011, fold); line([x - w * 1.3, y + h * sq * .5, x, y + h * sq * 1.42, x + w * 1.3, y + h * sq * .5], .012, dark); }
if (e === 'decu') { g.fillStyle = o.skin; g.beginPath(); g.moveTo(X(x - w * 1.75), Y(y + .1)); g.lineTo(X(x + w * 1.75), Y(y + .1)); g.lineTo(X(x + w * 1.75), Y(y + h * (s > 0 ? .34 : .66))); g.lineTo(X(x - w * 1.75), Y(y + h * (s > 0 ? .66 : .34))); g.fill(); line([x - w * 1.02, y + h * (s > 0 ? .68 : .36), x + w * 1.02, y + h * (s > 0 ? .36 : .68)], .013, dark); } } }
  if (k.lash && !shut && e !== 'content') for (const s of [-1, 1]) { const x = s * ex, h = k.eh * (e === 'surpris' ? 1.16 : e === 'decu' ? .6 : 1), w = k.ew; line([x + s * w * .55, ey + h * .82, x + s * w * 1.35, ey + h * .86, x + s * w * 1.85, ey + h * 1.12], .013, dark); line([x + s * w * .85, ey + h * .5, x + s * w * 1.5, ey + h * .5, x + s * w * 1.95, ey + h * .62], .011, dark); }
  // Sourcils
  const b = { neutre: [0, .006], content: [.018, .012], surpris: [.045, .016], decu: [.008, -.004] }[e], inn = e === 'decu' ? .034 : e === 'surpris' ? 0 : k.bi || 0;
  if (!k.bushy) for (const s of [-1, 1]) line([s * (ex - k.bw), k.by + b[0] + inn - (e === 'decu' ? .004 : .004), s * ex, k.by + b[0] + b[1] + .012 + inn * .4, s * (ex + k.bw), k.by + b[0] - .01 - (e === 'decu' ? .012 : 0)], k.bt, k.brow);
  if (k.bushy) for (const s of [-1, 1]) { const dy = k.by + b[0] + inn, X0 = s * (ex - k.bw * .95), X2 = s * (ex + k.bw * 1.12); line([X0, dy - .002, s * (ex - k.bw * .1), dy + b[1] + .013, X2, dy - .026], k.bt * .86, k.brow); line([s * (ex - k.bw * .7), dy + .008, s * ex, dy + b[1] + .015, s * (ex + k.bw * .75), dy - .006], k.bt * .8, k.brow); }
  // Bouche
  const m = k.my, mw = k.mw, mouth = (w, h, y, flat) => { g.save(); g.beginPath(); if (flat) { g.moveTo(X(-w), Y(y)); g.quadraticCurveTo(X(0), Y(y - h * .16), X(w), Y(y)); g.bezierCurveTo(X(w * .92), Y(y - h * 1.25), X(-w * .92), Y(y - h * 1.25), X(-w), Y(y)); } else g.ellipse(X(0), Y(y - h / 2), L(w), L(h / 2), 0, 0, 7); g.fillStyle = '#7b2a2c'; g.fill(); g.clip(); oval(0, y - h * 1.02, w * .72, h * .42, '#e98276'); if (flat) { g.fillStyle = '#fffaf3'; g.fillRect(X(-w * .8), Y(y + .01), L(w * 1.6), L(.01 + h * .24)); } g.restore(); g.strokeStyle = lip; g.lineWidth = L(.012); if (flat) { g.beginPath(); g.moveTo(X(-w), Y(y)); g.quadraticCurveTo(X(0), Y(y - h * .16), X(w), Y(y)); g.stroke(); } };
  if (open > .15) mouth(mw * (e === 'surpris' ? .62 : lerp(1.02, .8, open)), lerp(.028, .078, open), m + .016, e !== 'surpris');
  else if (e === 'content') mouth(mw * 1.12, .07, m + .018, true);
  else if (e === 'surpris') mouth(mw * .5, .06, m + .02, false);
  else if (e === 'decu') line([-mw * .8, m - .014, 0, m + .02, mw * .8, m - .014], .015, lip);
  else if (k.smirk) line([-mw, m - .002, mw * .15, m - .026, mw, m + .022], .016, lip);
  else line([-mw, m + .01, 0, m - .026, mw, m + .01], .015, lip);
  // Rayures du vêtement : lues le long d'une colonne, donc toujours nettes
  g.fillStyle = '#fff'; g.fillRect(424, 0, 88, TX); if (k.bands) for (const [a, z, c] of k.bands) { g.fillStyle = c; g.fillRect(432, TX * (1 - z), 48, TX * (z - a)); }
  if (!p.muet) p.tex.needsUpdate = true;
}

// ───────── Coiffures : 5 à 9 grosses mèches qui partent d'un épi et tombent dans le même sens
const skull = ell(0, .355, -.015, .302, .3, .29);
// Base commune : couche courte posée sur la vraie tête. Vu de profil, le contour est un seul trait : front, petite patte ronde, arc autour de l'oreille, puis ligne droite jusqu'à la nuque
const EAR = [-.012, .285]; const crop = (head, front, t = .022, up = .016) => {
  const edge = (x, y, z) => { const top = (lerp(.41, front, ss(.08, .27, z)) - y) * .85, qx = abs(z - .108) - .012, qy = abs(y - .43) - .07, tab = hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - .034;
    const back = smax((z + .1) * .76 - (y - .27) * .65, (.1 + .9 * x * x - y) * .9, .06); // droite de l'oreille à la nuque, puis bord arrondi
    return smax(smin(smin(top, tab, .09), back, .05), .094 - hypot(z - EAR[0], (y - EAR[1]) * .88), .03); };
  const vol = melt(.07, (x, y, z) => head(x, y, z) - t - up * ss(.3, .55, y), ell(0, .2, -.2, .165, .13, .078)); // un peu de matière à la nuque
  return cut(.017, vol, edge); };
const onto = head => (x, y, out) => { let z = .5; while (z > -.1 && head(x, y, z) > out) z -= .004; return [x, y, z]; }; // point posé sur le devant de la tête, à `out` de la peau
const LONGLINE = low => (x, y, z) => smax(min(z - .02, (1 - hypot(x / .262, (y - .245) / (y > .245 ? .235 : .33))) * .24), low - y, .04); // cheveux longs : un seul ovale autour du visage, oreilles couvertes
const mane = (head, low, wide = 1) => cut(.02, melt(.1, (x, y, z) => head(x, y, z) - .034, ell(0, .4, -.045, .335, .31, .315), ell(0, .16 + low * .5, -.12, .285 * wide, .27, .2)), LONGLINE(low));
const sweep = on => melt(.016, lock([.1, .62, .08], on(-.05, .56, .06), on(-.225, .37, .02), .085, .022), lock([.12, .61, .06], on(.21, .54, .05), on(.25, .36, .02), .075, .022)); // frange séparée en deux
const HAIRCUTS = {
  court: head => { const on = onto(head); return melt(.03, crop(head, .5), ell(0, .55, -.03, .25, .12, .24), lock([.15, .58, .1], on(.0, .59, .06), on(-.19, .535, .045), .085, .026)); }, // raie sage
  degarni: head => { // front très haut, tempes dégarnies, cheveux courts et plats, peignés vers l'arrière
    const edge = (x, y, z) => { const ax = abs(x), line = z - lerp(lerp(.188, -.015, ss(.015, .185, abs(x + .015))), .098, ss(.53, .43, y)), side = smax(line, .372 - y, .03), back = smax((z + .1) * .76 - (y - .27) * .65, (.1 + .9 * x * x - y) * .9, .06);
      return smax(smin(side, back, .05), .094 - hypot(z - EAR[0], (y - EAR[1]) * .88), .03); };
    const on = onto(head); return cut(.016, melt(.03, melt(.07, (x, y, z) => head(x, y, z) - .017 - .006 * ss(.5, .62, y) * ss(-.25, .05, z) - .0045 * cos(x * 58 + z * 14) * ss(.46, .56, y), ell(0, .2, -.2, .158, .12, .07)), melt(.012, lock([.075, .59, .15], [.01, .64, .17], [-.1, .6, .13], .06, .014), lock([.085, .605, .09], [.0, .655, .1], [-.11, .615, .05], .06, .012), lock([.09, .61, .02], [.0, .665, .02], [-.12, .62, -.04], .06, .012))), edge); },
  brosse: head => melt(.035, crop(head, .5), cut(.05, ell(0, .53, -.01, .27, .22, .26), (x, y, z) => y - .715 - z * .12), lock([.05, .66, .1], [.02, .72, .2], [-.05, .755, .24], .06, .024)),
  couronne: head => cut(.03, crop(head, .5, .026, 0), (x, y, z) => y - .415 + z * .25, (x, y, z) => z - .035), // chauve sur le dessus
  long: head => melt(.03, mane(head, -.06), sweep(onto(head))),
  carre: head => melt(.03, mane(head, .07, 1.06), melt(.014, lock([.12, .61, .1], onto(head)(.0, .555, .05), onto(head)(-.235, .385, .02), .1, .022), lock([.14, .6, .06], onto(head)(.23, .52, .045), onto(head)(.255, .37, .02), .07, .022))),
  queue: head => melt(.024, crop(head, .5, .026), sweep(onto(head)), ell(0, .47, -.325, .06, .055, .05), lock([0, .47, -.34], [.02, .42, -.52], [.03, .12, -.4], .085, .03)),
  chignon: head => melt(.02, crop(head, .5, .026), sweep(onto(head)), ell(0, .6, -.26, .135, .125, .125)),
  chignonBas: head => melt(.02, crop(head, .5, .028), melt(.016, lock([.02, .64, .04], onto(head)(-.13, .56, .04), onto(head)(-.25, .4, .02), .08, .022), lock([-.02, .64, .04], onto(head)(.13, .56, .04), onto(head)(.25, .4, .02), .08, .022)), ell(0, .3, -.325, .12, .105, .095)),
  frisee: head => { const B = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, u = 1 - i / 25 * 1.32, r = Math.sqrt(1 - u * u), x = sin(a) * r, z = cos(a) * r; if (z > .35 && u < .62) continue; B.push(ell(x * .315, .385 + u * .3, z * .3 - .05, .108, .108, .108)); } return melt(.03, mane(head, .16), melt(.03, ...B)); },
  // Court derrière, cinq grosses mèches couchées par le vent dans le même sens, frange relevée
  bataille: head => { const on = onto(head); return melt(.035, crop(head, .5), ell(0, .575, -.03, .25, .125, .235), melt(.024,
    lock([.14, .57, .1], on(.02, .6, .07), [-.225, .575, .215], .105, .02), lock([.14, .57, .05], [.22, .66, .2], [.09, .72, .295], .105, .02),
    lock([-.08, .6, -.02], [-.14, .73, .05], [-.275, .725, .09], .105, .02), lock([.08, .62, -.07], [.1, .77, -.02], [-.04, .81, .06], .115, .02), lock([.1, .56, -.15], [.16, .69, -.2], [.05, .765, -.19], .11, .02))); },
  // Banane : tout part vers l'avant et remonte
  banane: head => melt(.03, crop(head, .5), ell(0, .565, -.03, .24, .125, .235), melt(.022,
    lock([-.03, .6, -.1], [.0, .72, .2], [-.08, .73, .33], .135, .035), lock([.12, .58, -.06], [.2, .68, .17], [.1, .7, .315], .115, .03), lock([-.13, .58, -.06], [-.24, .65, .13], [-.2, .67, .285], .105, .03))),
  // Boucles : grosses boules rondes sur le dessus
  boucles: head => { const B = [[-.2, .55, .17, .092], [-.07, .565, .235, .098], [.08, .57, .23, .1], [.205, .55, .155, .09], [-.265, .57, .03, .09], [.265, .565, .02, .09], [-.14, .665, .08, .105], [.02, .69, .11, .11], [.165, .66, .06, .1], [-.21, .6, -.11, .1], [-.06, .715, -.05, .108], [.1, .7, -.07, .105], [.215, .59, -.11, .1], [-.1, .61, -.2, .1], [.06, .605, -.215, .102]].map(([x, y, z, r]) => ell(x, y, z, r, r, r)); return melt(.026, crop(head, .5), melt(.03, ...B)); },
};

// ───────── Fabrique
const kept = new Map(), wanted = [], live = []; // formes déjà prêtes ; allures demandées ; allures calculées sur place
const LIMBS = ['head', 'torso', 'aL', 'aR', 'lL', 'lR'], keyOf = (o, lod) => JSON.stringify([{ ...o, eyes: 0, scale: 0 }, lod]);
function makePerson(o, opt = {}) {
  const lod = opt.lod || 0, pieces = [], fat = !!o.fat, old = !!o.old, dress = !!o.dress, scarfed = o.hat === 'scarf', capped = o.hat === 'cap', robe = !!o.robe, slim = dress && !fat, cut0 = o.cut || (o.bald ? 'couronne' : { messy: 'bataille', long: 'long', bun: 'chignon', curly: dress ? 'frisee' : 'boucles' }[o.style] || 'court'), woman = !robe && (dress || /long|carre|queue|chignon|frisee/.test(cut0));
  const S = C(o.skin || '#f2c49b'), T = C(o.top), LG = C(o.legs || '#4a5a86'), H = C(o.hair || '#33262a'), SO = C(o.shoes || '#6b4432'), W = C('#ffffff'), CR = C('#fff3df'), LE = C('#8a5232'), dk = (c, k) => c.clone().multiplyScalar(k);
  const hipY = slim ? .34 : dress ? .3 : .37, shY = slim ? .705 : dress ? .685 : fat ? .715 : .705, shX = o.fort ? .205 : fat ? dress ? .205 : .235 : robe ? .172 : slim ? .15 : .165, nY = slim ? .8 : dress ? .775 : .8, nZ = slim ? 0 : dress ? .085 : fat ? .02 : 0;
  const hoop = (part, f, y, hh, t, n, col, mt, x = {}) => pieces.push({ part, f: (X, Y, Z) => max(f(X, Y, Z) - t, abs(Y - y) - hh), b: [-.4, y - hh - .02, -.4, .4, y + hh + .02, .4], hoop: [f, y, hh, t, lod ? n >> 1 : n, { m: lod ? 3 : 5, ...x }], col, mt, fine: true, ...x, base: null });
  const rope = (part, pts, r, n, col, mt) => { const S = pts.slice(1).map((q, i) => cone(pts[i], q, r, r)), v = k => pts.map(p => p[k]); pieces.push({ part, f: (x, y, z) => min(...S.map(q => q(x, y, z))), b: [min(...v(0)) - r, min(...v(1)) - r, min(...v(2)) - r, max(...v(0)) + r, max(...v(1)) + r, max(...v(2)) + r], tube: [pts, r, lod ? n >> 1 : n], col, mt, fine: true, soft: true }); };
  const add = (part, f, b, h, col, mt, x = {}) => pieces.push({ part, f, b, h: h * (lod ? 1.15 : h < .018 ? .8 : .66), col, mt, ...x }); // x : face, stripe, fine (retiré de la version légère)

  // ── Tête : crâne, mâchoire, joues, nez, oreilles fondus ensemble. Chacun a son propre visage
  const softy = scarfed || fat && dress, cheek = o.fort ? .112 : fat || scarfed ? .15 : .12, jaw = o.fort ? [.212, .205, .2] : softy ? [.215, .16, .2] : fat ? [.225, .17, .2] : [.19, .165, .19], nose = o.fort ? [.216, .05, .048] : softy ? [.215, .044, .036] : fat ? [.225, .058, .05] : old ? [.228, .05, .046] : woman ? [.232, .026, .022] : [.232, .03, .026];
  const bel = o.traits === 'bel'; const bareF = bel ? melt(.078, turn(ell(0, 0, 0, .29, .3, .285), 0, .36, -.015, 0), box(0, .135, .035, .212, .125, .165, .085), ell(0, .045, .135, .1, .062, .085), mirror(ell(.118, .205, .125, .118, .09, .118)), mirror(ell(.132, .138, .095, .113, .105, .13))) : melt(.12, skull, ell(0, .17, .035, ...jaw), mirror(ell(cheek, .185, .12, .13, .115, .13))), earF = mirror(turn(cut(.012, ell(0, 0, 0, .036, .076, .06), (x, y, z) => -ell(.046, .004, .006, .028, .048, .034)(x, y, z)), o.fort ? .294 : .306, .285, -.012, 0, o.fort ? .08 : .28, -.1)), headF = scarfed ? bareF : bareF;
  const noseF = bel ? melt(.03, cone([0, .315, .255], [0, .225, .305], .02, .034), ell(0, .212, .305, .042, .034, .042), mirror(ell(.03, .207, .287, .022, .02, .026))) : ell(0, nose[0], softy ? .288 : fat ? .3 : .283, nose[1], nose[2], nose[1] * .95), faceF = melt(.035, headF, noseF);
  add('head', faceF, [-.37, -.01, -.33, .37, .68, .37], .0315, W, SKIN, { face: true });
  if (!scarfed && !/long|carre|frisee/.test(cut0)) add('head', earF, [-.38, .18, -.11, .38, .39, .1], .017, S, SKIN, { calm: true, neat: .1 });
  add('torso', cone([0, nY - .1, nZ * .6], [0, nY + .1, nZ], .085, .08), [-.1, nY - .19, -.1, .1, nY + .18, .15], .04, S, SKIN);
  let look;
  if (scarfed) { // Foulard noué sous le menton : une vraie épaisseur, un bord roulé, des plis qui filent vers le nœud
    const hc = C(o.hatCol), sh = melt(.1, (x, y, z) => bareF(x, y, z) - .02, ell(0, .375, -.04, .332, .325, .325), ell(0, .16, -.07, .24, .19, .22)), op = (x, y, z) => { const v = y - .285; return min(z - .07, (1 - hypot(x / .262, v / (v > 0 ? .232 : .262))) * .25); };
    const pli = (x, y, z) => .007 * sin(Math.atan2(y + .02, abs(x) + .1) * 17) * ss(.12, .26, abs(x)) * ss(-.05, .1, z + .1);
    const scF = cut(.035, (x, y, z) => sh(x, y, z) - pli(x, y, z), (x, y, z) => op(x, y, z), (x, y, z) => -.035 - y);
    const tail = cut(.03, turn(ell(0, 0, 0, .21, .2, .055), 0, .05, -.265, .32), (x, y, z) => abs(x) * .8 - (y + .16) * .75, (x, y, z) => y - .25);
    add('head', melt(.05, scF, tail), [-.38, -.2, -.42, .38, .74, .36], .038, hc, CLOTH);
    add('head', (x, y, z) => hypot(sh(x, y, z) + .004, op(x, y, z) + .004) - .023, [-.34, -.06, .05, .34, .58, .38], .0275, dk(hc, 1.22), CLOTH, { fine: true });
    add('head', melt(.012, turn(ell(0, 0, 0, .05, .042, .04), 0, -.005, .205, .2), mirror(turn(ell(0, 0, 0, .085, .05, .03), .095, -.025, .2, 0, .35, -.42)), lock([.01, -.02, .2], [.03, -.08, .235], [.055, -.15, .2], .026, .03), lock([-.01, -.02, .2], [-.03, -.07, .235], [-.05, -.135, .2], .026, .03)), [-.21, -.2, .13, .21, .06, .27], .0235, dk(hc, 1.12), CLOTH);
    add('head', melt(.014, lock([.02, .5, .255], [.13, .5, .3], [.235, .33, .215], .052, .016), lock([.02, .5, .255], [-.1, .52, .3], [-.225, .345, .225], .055, .016), lock([.05, .52, .23], [.05, .47, .31], [.13, .425, .3], .04, .014)), [-.29, .3, .15, .3, .58, .35], .0245, H, HAIR);
    look = { ex: .108, ey: .292, ew: .032, eh: .05, squint: .84, by: .376, bw: .042, bt: .02, brow: '#a0928f', cx: .165, cy: .198, cr: .098, blush: '#ec7f70', ba: .68, ny: .215, my: .13, mw: .058, lip: '#a04a45', iris: '#7a5040', old: true };
  } else if (capped) { // Casquette de pêcheur : calotte souple, bandeau, visière ; cheveux blancs dessous
    const hc = C(o.hatCol), T0 = f => turn(f, 0, .47, 0, 0), crown = T0(cut(.03, melt(.05, ell(0, .1, -.03, .338, .135, .335), ell(0, .03, -.02, .318, .13, .312)), (x, y, z) => .01 - y)), band = ell(0, .47, -.02, .322, .6, .316);
    add('head', crown, [-.38, .4, -.42, .38, .76, .36], .04, hc, CLOTH); hoop('head', band, .474, .042, .012, 44, dk(hc, .72), CLOTH); hoop('head', band, .452, .009, .021, 44, CR, CLOTH);
    add('head', turn(((x, y, z) => { const k = hypot(x / .235, z / .145), e = z < -.04 ? -.04 - z : (k - 1) * .145, r = .0175; return hypot(max(e + r, 0), (y + x * x * 1.1) * .95) - r; }), 0, .447, .25, .16), [-.28, .32, .18, .28, .54, .48], .0225, dk(hc, .82), LEATHER);
    add('head', mirror(ell(.262, .452, .19, .02, .02, .02)), [-.3, .42, .16, .3, .48, .23], .013, C('#e6c07a'), METAL, { fine: true });
    add('head', melt(.02, cut(.03, ell(0, .33, -.045, .325, .25, .3), (x, y, z) => z - .03 + (y - .3) * .3, (x, y, z) => y - .47), ...[-1, 1].flatMap(s => [lock([s * .29, .4, .02], [s * .335, .3, .04], [s * .3, .175, .075], .05, .02), lock([s * .24, .32, -.16], [s * .3, .2, -.19], [s * .25, .1, -.17], .072, .02)]), lock([-.12, .32, -.23], [-.14, .16, -.32], [-.13, .055, -.245], .08, .02), lock([.13, .32, -.23], [.15, .16, -.32], [.15, .06, -.24], .08, .02), lock([.01, .33, -.25], [0, .15, -.35], [.02, .035, -.265], .085, .02)), [-.38, -.02, -.4, .38, .49, .14], .033, H, HAIR);
look = {}; Object.assign(look, { ex: .115, ey: .315, ew: .031, eh: .048, squint: .88, by: .402, bw: .055, bt: .034, brow: '#f1ece6', bi: -.008, cx: .19, cy: .215, cr: .09, blush: '#c95f45', ba: .5, ny: .225, my: .076, mw: .055, lip: '#7d3a30', iris: '#4e6f80', old: true, stubble: true });
  } else {
    const hatted = o.hat === 'coppola' || o.hat === 'straw', hf = HAIRCUTS[cut0](bareF), hb = [-.46, -.12, -.58, .46, .9, .44], top = o.hat === 'coppola' ? .5 : .485;
    add('head', hatted ? cut(.03, hf, (x, y, z) => y - top) : hf, hb, /long|carre|frisee|boucles/.test(cut0) ? .031 : .027, H, HAIR, { neat: /frisee|boucles/.test(cut0) ? 1.1 : /long|carre/.test(cut0) ? .5 : cut0 === 'degarni' ? .2 : .4 });
    if (o.hat === 'coppola') { const hc = C(o.hatCol); // casquette plate : un galet incliné vers l'avant, une petite visière
      add('head', cut(.03, melt(.05, turn(ell(0, 0, 0, .35, .145, .36), 0, .555, -.015, .13), ell(0, .5, -.02, .33, .1, .325)), (x, y, z) => .468 - z * .06 - y), [-.4, .4, -.42, .4, .76, .4], .04, hc, CLOTH, { neat: .6 });
      add('head', turn((x, y, z) => { const k = hypot(x / .225, z / .125), e = z < -.05 ? -.05 - z : (k - 1) * .125, r = .02; return hypot(max(e + r, 0), (y + x * x * 1.2) * .95) - r; }, 0, .482, .262, .2), [-.27, .34, .16, .27, .57, .45], .0235, dk(hc, .8), CLOTH);
      add('head', ell(0, .7, -.02, .024, .012, .024), [-.04, .67, -.06, .04, .73, .02], .014, dk(hc, .8), CLOTH, { fine: true }); }
    if (o.hat === 'straw') { const hc = C(o.hatCol), T1 = f => turn(f, 0, .5, -.02, -.1), dome = ell(0, .045, 0, .315, .2, .31);
      add('head', T1((x, y, z) => { const r = hypot(x, z * 1.04), e = r - .52, q = .0195; return hypot(max(e + q, 0), (y - .0 + r * r * .12 - .012 * cos(Math.atan2(x, z) * 2 + .5) * r * 2) * .95) - q; }), [-.57, .34, -.6, .57, .64, .56], .031, hc, CLOTH, { neat: .55 });
      add('head', T1(cut(.03, dome, (x, y, z) => -.02 - y)), [-.36, .4, -.38, .36, .8, .34], .038, hc, CLOTH, { neat: 1.2 });
      add('head', T1(cut(.012, (x, y, z) => { const d = dome(x, y, z); return max(d - .012, -d - .035); }, above(.012), below(.075))), [-.36, .42, -.38, .36, .66, .34], .029, C(o.band || '#d8432f'), CLOTH, { neat: .6 }); }
    look = { ex: .115, ey: .268, ew: .033, eh: .058, by: hatted ? .372 : .385, bw: .044, bt: .024, brow: o.hair || '#33262a', cx: .182, cy: .188, cr: .072, blush: '#ee7d68', ba: .55, ny: .232, my: .132, mw: .05, lip: '#9c4638', iris: '#8a5234' };
    if (woman) Object.assign(look, { bt: .017, bw: .04, lash: true, lip: '#b0453f', ba: .68, cr: .078, eh: .06 });
    if (old) Object.assign(look, { old: true, squint: .86, eh: .05, ew: .031, lash: false, brow: softy ? '#a0928f' : '#e3dcd6', bt: softy ? .02 : .031, bw: .05, ey: .28, by: hatted ? .372 : .383, blush: softy ? '#ec7f70' : '#cf6a4f' });
    if (softy) Object.assign(look, { ex: .11, my: .128, mw: .056, cx: .17, cr: .095 }); else if (fat) Object.assign(look, { ey: .3, my: .1, cx: .19, cy: .21, cr: .09 });
    if (o.fort) Object.assign(look, { ew: .027, eh: .043, mw: .058, my: .088, bt: .024, bw: .046, by: .386, cr: .08, ba: .42 });
    if (bel) Object.assign(look, { ew: .026, eh: .034, ey: .3, by: .377, bt: .038, bw: .058, bi: .002, bushy: true, mw: .07, my: .098, smirk: true, lip: '#85402e', blush: '#b8553a', stubble: true, cr: .07, ba: .3, cy: .2 });
    if (o.brow) look.brow = o.brow; if (o.iris) look.iris = o.iris;
    if (o.eyes === 'big') Object.assign(look, { big: true, ew: .055, eh: .072, ex: .122, by: .398, my: .122, iris: '#8a4f2b' });
  }

  { const on = onto(headF);
    if (o.tash) { const y = nose[0] - .045, k = o.tash === 'fine' ? .62 : 1, L = [-1, 1].flatMap(q => o.tash === 'guidon' ? [lock([q * .012, y + .005, .305], on(q * .1, y - .012, .035), on(q * .215, y + .055, .03), .042, .018)] : o.tash === 'fine' ? [lock([q * .01, y + .008, .3], on(q * .085, y - .008, .02), on(q * .165, y + .035, .016), .027, .012)] : o.tash === 'tombante' ? [lock([q * .012, y + .005, .305], on(q * .11, y - .01, .032), on(q * .165, y - .11, .02), .042, .021)] : o.tash === 'brosse' ? [lock([q * .012, y + .004, .3], on(q * .07, y - .004, .024), on(q * .122, y - .03, .018), .042, .03)]
      : [lock([q * .015, .188, .312], [q * .11, .2, .35], [q * .235, .135, .215], .046, .021), lock([q * .012, .166, .312], [q * .085, .14, .34], [q * .16, .082, .25], .04, .021)]);
      add('head', melt(.014, ...L), [-.28, .02, .12, .28, .32, .39], k < 1 ? .02 : .024, H, HAIR, { neat: .6 }); if (!capped) { look.my = o.tash === 'fine' ? y - .055 : y - .075; look.mw = .046; } }
    if (o.beard) { const my = look.my; add('head', cut(.02, (x, y, z) => faceF(x, y, z) - .03, (x, y, z) => y - lerp(.34, .165, ss(.08, .24, z)) - .02 * ss(.16, .02, abs(x)) * ss(.2, .26, z), (x, y, z) => .03 - z, (x, y, z) => z < .15 ? -1 : (1 - hypot(x / .082, (y - my + .002) / .046)) * .05), [-.36, -.08, -.02, .36, .4, .4], .029, H, HAIR, { neat: .4 }); }
    if (o.glasses) { const G = C(o.frame || '#3a3f5c'), r = .076, rc = o.glasses === 'rect' || o.glasses === 'soleil', so = o.glasses === 'soleil', e4 = v => Math.sign(v) * abs(v) ** .5, ring = q => Array.from({ length: 25 }, (_, i) => { const a = i / 24 * PI * 2, x = q * look.ex + (rc ? e4(cos(a)) * r * 1.06 : cos(a) * r), y = look.ey + (rc ? e4(sin(a)) * r * (so ? .66 : .74) : sin(a) * r * .98); return [x, y, on(q * look.ex, look.ey, .03)[2] - .02 * (cos(a) * q)]; });
      for (const q of [-1, 1]) { rope('head', ring(q), so ? .013 : rc ? .0075 : .0095, rc ? 32 : 22, G, rc && !so ? METAL : LEATHER); if (so) { const c = q * look.ex, zz = on(c, look.ey, .03)[2]; add('head', (x, y, z) => { const k = (abs((x - c) / (r * 1.08)) ** 4 + abs((y - look.ey) / (r * .68)) ** 4) ** .25, m = zz - .26 * (x - c) * q - 0; return max((k - 1) * r * .62, abs(z - m) - .012) * .9; }, [c - .1, look.ey - .07, zz - .06, c + .1, look.ey + .07, zz + .05], .016, C('#2a211f'), [.3, 0], { neat: .6 }); } rope('head', [on(q * (look.ex + r), look.ey + .01, .02), [q * .285, look.ey + .025, .12], [q * .308, look.ey + .03, .0]], .009, 6, G, LEATHER); } const z = on(0, look.ey, .022)[2]; rope('head', [[-look.ex + r, look.ey + .012, z + .004], [0, look.ey + .026, z + .014], [look.ex - r, look.ey + .012, z + .004]], .009, 5, G, LEATHER); }
    if (o.earring) add('head', mirror(ell(.33, .185, -.005, .018, .022, .018)), [-.36, .15, -.04, .36, .22, .03], .013, C('#e6b45a'), METAL, { fine: true }); }

  // ── Buste
  let BV; // volume du haut du corps, pour y poser gilet, sangles et appareil photo
  const lean = slim ? () => 0 : dress ? y => .085 * ss(.42, .8, y) : fat ? y => .035 * ss(.76, .5, y) : () => 0;
  if (dress) {
    const pleat = (a, y) => .0125 * cos(a * 13) * ss(.52, .22, y), D0 = robe ? lathe([[.03, .262], [.1, .25], [.3, .215], [.45, .19], [.6, .18], [.7, .15], [.76, .1], [.82, .07]], .86, lean, (a, y) => .007 * cos(a * 9) * ss(.4, .1, y)) : slim ? lathe([[.14, .29], [.2, .28], [.3, .235], [.4, .182], [.48, .158], [.56, .168], [.64, .165], [.71, .135], [.76, .1], [.82, .07]], .86, lean, (a, y) => .012 * cos(a * 11) * ss(.44, .2, y)) : lathe([[.1, .335], [.18, .322], [.3, .285], [.42, .24], [.5, .228], [.6, .238], [.68, .212], [.75, .14], [.82, .07]], .88, lean, pleat), y1 = robe ? .05 : slim ? .185 : .135, D = cut(robe ? .02 : .045, D0, above(y1), below(.8)), hem = dk(T, .78); BV = D0;
    add('torso', D, [-.36, .03, -.33, .36, .83, .35], .04, T, CLOTH); hoop('torso', D0, y1 + .015, .021, .012, slim ? 44 : 52, hem, CLOTH); if (slim && !o.apron) hoop('torso', D0, robe ? .47 : .478, robe ? .03 : .018, .012, 34, C(o.belt || (robe ? '#1c1b20' : '#fff3df')), CLOTH);
    if (robe) { for (let i = 0; i < 9; i++) { const y = .16 + i * .062 + (i > 4 ? .02 : 0), q = spot(D0, 0, y, 0); add('torso', ell(q[0], q[1], q[2], (.0155), .0155, .011), [-.02, y - .02, q[2] - .02, .02, y + .02, q[2] + .02], .012, C('#8e2f3a'), LEATHER, { fine: true }); } hoop('torso', cone([0, .74, .0], [0, .86, .0], .092, .092), .8, .024, .006, 26, C('#ffffff'), CLOTH); }
    if (o.apron) { const A = C(o.apron), db = slim ? .046 : 0 /* le nœud touche la robe */, edge = (x, y, z) => { const a = Math.atan2(x, z - .02); return (abs(a) - lerp(1.02, .82, ss(.2, .5, y))) * .27; };
      add('torso', cut(.02, layer(D0, .027), edge, above(.185), below(.505)), [-.32, .16, .0, .32, .54, .36], .029, A, CLOTH);
      hoop('torso', D0, .495, .027, .026, 40, dk(A, .93), CLOTH, { cz: .02 });
      add('torso', cut(.012, layer(D0, .042), (x, y, z) => abs(x - .1) - .062, above(.29), below(.385), (x, y, z) => -z), [.02, .26, .1, .18, .41, .34], .02, dk(A, .95), CLOTH, { fine: true });
      add('torso', melt(.012, mirror(turn(ell(0, 0, 0, .072, .046, .03), .066, .515, -.19 + db, 0, .3, .3)), ell(0, .497, -.198 + db, .028, .03, .028), lock([.015, .49, -.198 + db], [.05, .4, -.25 + db], [.07, .3, -.28 + db * .4], .02, .024), lock([-.015, .49, -.198 + db], [-.04, .4, -.25 + db], [-.06, .33, -.28 + db * .4], .02, .024)), [-.16, .26, -.34, .16, .58, -.17 + db], .0245, dk(A, .97), CLOTH); }
    if (!robe) add('torso', cut(.022, layer(D0, .022), (x, y, z) => (slim ? .715 : .675) + (z > .05 ? .05 * ss(.045, 0, abs(x)) : 0) - y, below(.79)), [-.25, .63, -.2, .25, .81, .3], .0265, C(slim ? '#fff3df' : '#f6efe3'), CLOTH, { fine: true });
  } else {
    const chk = !!o.check, B0 = o.fort ? lathe([[.36, .192], [.44, .2], [.52, .204], [.6, .207], [.68, .197], [.74, .156], [.8, .098], [.85, .07]], .86, lean) : fat ? lathe([[.36, .235], [.44, .262], [.52, .272], [.6, .258], [.68, .218], [.74, .165], [.8, .1], [.85, .07]], .9, lean) : lathe([[.36, .186], [.44, .19], [.54, .184], [.63, .172], [.7, .145], [.75, .105], [.8, .075]], .82, lean, (a, y) => .004 * sin(a * 5 + 1) * ss(.55, .42, y));
    BV = B0; const y0 = fat ? .44 : .405, top = fat ? .8 : .775, B = cut(.03, B0, above(y0), below(top)); look.y0 = .4; look.yh = .4;
    add('torso', B, fat ? [-.3, .42, -.27, .3, .81, .32] : [-.22, .38, -.2, .22, .79, .2], fat ? .034 : .033, o.stripes ? W : T, chk ? PLAID : CLOTH, { stripe: !!o.stripes });
    if (o.stripes) { const a = '#' + T.getHexString(), s = o.stripes; look.bands = fat ? [[0, 1, a], ...[.44, .53, .62, .71].map(y => [(y - .4) / .4, (y + .042 - .4) / .4, s])] : [[0, 1, a], [(.545 - .4) / .4, (.585 - .4) / .4, s], [(.625 - .4) / .4, (.645 - .4) / .4, s]]; }
    if (!fat) hoop('torso', B0, .417, .018, .011, 32, dk(T, .82), CLOTH);
    const P0 = fat ? ell(0, .4, o.fort ? .008 : .02, o.fort ? .19 : .243, o.fort ? .1 : .115, o.fort ? .152 : .222) : ell(0, .385, 0, .184, .1, .155); add('torso', P0, fat ? [-.27, .26, -.24, .27, .53, .27] : [-.2, .27, -.18, .2, .5, .18], .036, LG, CLOTH);
    if (fat) { hoop('torso', B0, .432, .023, .009, 40, LE, LEATHER, { cz: .03 }); add('torso', box(0, .43, o.fort ? .204 : .272, .03, .026, .014, .009), [-.05, .39, .17, .05, .47, .31], .015, C('#d9b36a'), METAL, { fine: true }); }
    if (fat) { // Col de polo ouvert, patte et deux boutons
      const col = o.stripes ? C(o.stripes) : dk(T, .9), N0 = lathe([[.7, .2], [.76, .148], [.82, .108], [.87, .1]], .95, y => .02); add('torso', cut(.022, layer(N0, .028), (x, y, z) => (chk ? min(.765, z > 0 ? .688 + .62 * abs(abs(x) - .085) : 1) : .745 + (z > 0 ? -.075 * ss(.02, .17, z) : 0)) - y, (x, y, z) => y - .835 + .02 * ss(0, .1, z), (x, y, z) => (z > 0 ? .028 + (.8 - y) * -.1 + max(0, y - .74) * .75 - abs(x) : -1) * .8), [-.25, .64, -.21, .25, .87, .28], .0255, chk ? T : col, chk ? PLAID : CLOTH);
      add('torso', cut(.012, layer(B0, .013), (x, y, z) => abs(x) - .034, above(chk ? .455 : .585), below(.78), (x, y, z) => -z), [-.05, chk ? .44 : .57, .08, .05, .79, .3], .0205, T, chk ? PLAID : CLOTH, { fine: true });
      if (chk) { for (const y of [.69, .625, .56, .495]) { const q = spot(B0, 0, y, .014); add('torso', ell(q[0], q[1], q[2], .0145, .0145, .01), [-.025, y - .025, q[2] - .02, .025, y + .025, q[2] + .02], .0115, C('#f3f1ec'), LEATHER, { fine: true }); }
        add('torso', cut(.01, layer(B0, .014), (x, y, z) => abs(x - .118) - .05, above(.565), below(.655), (x, y, z) => -z), [.04, .55, .05, .2, .68, .3], .0205, T, PLAID, { fine: true }); } // patte, boutons et poche de poitrine
      if (!o.apron && !chk) add('torso', melt(.001, ell(0, .69, .226, .0165, .0165, .012), ell(0, .627, .257, .0165, .0165, .012)), [-.025, .6, .19, .025, .72, .28], .0115, col, LEATHER, { fine: true }); }
    if (!fat && !o.scarf) { const N1 = lathe([[.7, .15], [.755, .118], [.81, .096], [.86, .092]], .92); add('torso', cut(.018, layer(N1, .02), (x, y, z) => .728 + (z > 0 ? -.05 * ss(.02, .12, z) : 0) - y, below(.825), (x, y, z) => (z > 0 ? .02 + max(0, y - .73) * .7 - abs(x) : -1) * .8), [-.18, .64, -.17, .18, .85, .2], .0225, o.vest || o.apron ? dk(T, .96) : dk(T, 1.12), CLOTH); }
    if (o.vest) { const v = C(o.vest), t = .024, z1 = fat ? .3 : .22; add('torso', cut(.018, layer(B0, t), above(fat ? .445 : .42), (x, y, z) => y - .765 + abs(x) * .1, (x, y, z) => (z > 0 ? (y > .56 ? .022 + (y - .56) * .42 : .022 + (.56 - y) * .12) - abs(x) : -1) * .9), fat ? [-.32, .42, -.3, .32, .8, .34] : [-.24, .39, -.21, .24, .8, .22], .029, v, CLOTH, { neat: .6 });
      for (const y of [.47, .53]) { const q = spot(B0, .17, y, t); add('torso', ell(q[0], q[1], q[2], .014, .014, .01), [q[0] - .025, y - .025, q[2] - .02, q[0] + .025, y + .025, q[2] + .02], .012, C('#e2c48e'), LEATHER, { fine: true }); } }
    if (o.apron) { const A = C(o.apron), sk = fat ? lathe([[.2, .285], [.3, .278], [.42, .275], [.52, .278], [.6, .264], [.68, .224], [.74, .17], [.8, .1]], .9, lean) : lathe([[.2, .225], [.3, .216], [.42, .2], [.54, .19], [.63, .178], [.7, .15], [.76, .1]], .84), zz = fat ? .34 : .24; // tablier à bavette
      add('torso', cut(.022, layer(sk, .018), above(.235), (x, y, z) => y - .7, (x, y, z) => .02 - z, (x, y, z) => abs(Math.atan2(x, max(z, .01))) * .24 - lerp(.25, .13, ss(.46, .58, y))), [-.33, .2, -.01, .33, .75, zz + .05], .03, A, CLOTH, { neat: 1 });
      hoop('torso', (x, y, z) => min(sk(x, y, z), B0(x, y, z)), .468, .02, .024, 36, dk(A, .86), CLOTH, { cz: fat ? .02 : 0 }); for (const q of [-1, 1]) rope('torso', [[...spot(sk, q * .36, .69, .012)], [...spot(sk, q * .5, .745, .012)], [q * .1, nY - .005, -.02], [0, nY - .012, -.095 + nZ]], .0125, 10, dk(A, .86), CLOTH);
      const zb = -(fat ? .245 : .185); add('torso', melt(.012, mirror(turn(ell(0, 0, 0, .06, .038, .026), .056, .478, zb, 0, .3, .3)), ell(0, .468, zb, .024, .026, .025)), [-.13, .41, zb - .06, .13, .54, zb + .06], .0225, dk(A, .86), CLOTH, { fine: true }); }
  }

  {
    if (o.scarf && !robe) { const sc = C(o.scarf), ring = turn((x, y, z) => { const a = Math.atan2(x, z); return hypot(hypot(x, z) - .118, y * .82) - .043 - .006 * sin(a * 7 + y * 30); }, 0, .782, .012, .2);
      add('torso', ring, [-.2, .69, -.18, .2, .88, .2], .029, sc, CLOTH); add('torso', melt(.01, ell(.012, .738, .166, .034, .032, .03), lock([.015, .735, .16], [.065, .71, .2], [.09, .61, .185], .026, .026), lock([0, .735, .16], [-.03, .69, .205], [-.03, .585, .188], .026, .024)), [-.08, .54, .11, .14, .79, .23], .0205, dk(sc, 1.06), CLOTH); }
    if (o.pack) { // Sac à dos : corps rembourré, rabat, poche, sangles de cuir et boucles
      const p = C(o.pack), z0 = -.222, bag = melt(.05, box(0, .55, z0, .152, .162, .092, .07), box(0, .47, z0 - .012, .162, .085, .1, .07)); add('torso', bag, [-.18, .37, -.39, .18, .73, -.09], .033, p, CLOTH);
      add('torso', cut(.02, (x, y, z) => { const d = bag(x, y, z); return max(d - .021, -d - .035); }, (x, y, z) => .585 - .035 * ss(.1, 0, abs(x)) * 1 - y, (x, y, z) => z + .131), [-.19, .53, -.4, .19, .75, -.09], .0275, dk(p, .8), CLOTH);
      add('torso', box(0, .462, z0 - .116, .095, .058, .036, .03), [-.11, .39, -.42, .11, .54, -.27], .0245, dk(p, 1.08), CLOTH); add('torso', cut(.01, box(0, .505, z0 - .118, .101, .026, .043, .018)), [-.12, .47, -.42, .12, .55, -.27], .021, dk(p, .8), CLOTH, { fine: true });
      add('torso', mirror(cut(.01, (x, y, z) => { const d = bag(x, y, z); return max(d - .034, -d - .03); }, (x, y, z) => abs(x - .1) - .0165, above(.53), below(.67), (x, y, z) => z + .25)), [-.13, .51, -.42, .13, .69, -.21], .0165, LE, LEATHER, { fine: true });
      add('torso', mirror(box(.1, .56, z0 - .129, .025, .019, .01, .007)), [-.14, .53, -.39, .14, .59, -.31], .0135, C('#e8c078'), METAL, { fine: true });
      add('torso', turn((x, y, z) => hypot(hypot(x, y) - .038, z) - .012, 0, .735, z0 + .01, .3), [-.07, .67, -.32, .07, .81, -.12], .0145, LE, LEATHER, { fine: true });
      for (const q of [-1, 1]) rope('torso', [[q * .1, .7, -.12], [q * .1, .765, -.03], ...[[.98, .725], [.86, .66], [.95, .57], [1.35, .49], [2, .445]].map(([a, y]) => spot(BV, q * a, y, .008))], .0195, 16, LE, LEATHER); }
    if (o.camera) { const q = spot(BV, 0, .55, .03), z = q[2]; add('torso', melt(.012, box(0, .55, z, .066, .046, .028, .014), box(-.03, .598, z, .022, .012, .018, .008)), [-.09, .48, z - .05, .09, .63, z + .05], .0185, C('#2f3444'), LEATHER); add('torso', cut(.006, (x, y, zz) => hypot(x, y - .55) - .032, (x, y, zz) => zz - z - .056, (x, y, zz) => z - zz), [-.05, .5, z - .01, .05, .6, z + .07], .016, C('#8792b3'), METAL); for (const k of [-1, 1]) rope('torso', [[k * .064, .58, z - .01], spot(BV, k * .62, .67, .014), [k * .1, .775, 0], [0, .79, -.09]], .011, 9, C('#4a3a34'), LEATHER); }
  }

  // ── Bras et mains : moufle à pouce, plis des doigts légers ; manche avec revers
  const long = o.sleeve !== 'short', thin = slim && !robe ? .88 : 1, aw = o.fort ? 1.14 : fat && !dress ? 1.28 : 1, hs = (fat && !dress ? 1.2 : 1.06), hy = -.325;
  for (const s of [-1, 1]) { const A = s < 0 ? 'aR' : 'aL', bend = .02, hand = melt(.03, ell(0, hy, .018, .04 * hs, .054 * hs, .05 * hs), ell(-s * .004, hy - .034, .024, .034 * hs, .036 * hs, .046 * hs), cone([-s * .008, hy + .012, .04], [-s * .02, hy - .02, .078 * hs], .021 * hs, .018 * hs));
    const grooves = (x, y, z) => hand(x, y, z) + .0045 * max(0, cos((z - .024) * 175)) * ss(hy - .02, hy - .05, y);
    const arm = fat && !dress ? melt(.05, cone([0, -.05, 0], [0, -.13, 0], .06, .058), ell(0, -.2, .006, o.fort ? .057 : .066, .085, o.fort ? .056 : .064), cone([0, -.24, .01], [0, -.3, .015], .05, .042)) : cone([0, -.04, 0], [0, -.3, .014], .05 * thin, .037 * thin);
    add(A, melt(.028, arm, grooves), [-.12, -.45, -.1, .12, .06, .15], .0245, S, SKIN);
    if (long) { const sl = cut(.02, melt(.05, cone([0, 0, 0], [0, -.13, 0], .082, .075), cone([0, -.13, 0], [0, -.262, .012], .075, .066)), above(-.262)); add(A, sl, [-.11, -.28, -.1, .11, .1, .1], .031, T, CLOTH); hoop(A, sl, -.246, .02, .009, 22, dk(T, 1.35), CLOTH, { cz: .01 }); }
    else { const L = fat ? -.115 : -.118, r = .062 * aw * thin, sl = cone([0, 0, 0], [0, -.13, 0], r, r * 1.1); add(A, cut(.02, sl, above(L)), [-.13, -.14, -.12, .13, .11, .12], .029, o.stripes && fat ? C(o.top) : T, o.check ? PLAID : CLOTH); hoop(A, sl, L + .008, .015, .008, 24, o.stripes ? C(o.stripes) : dk(T, .85), o.check ? PLAID : CLOTH); }
    if (o.brush && s === 1) { add(A, cone([0, -.35, -.05], [0, -.31, .2], .011, .013), [-.03, -.38, -.08, .03, -.28, .23], .015, C('#c98f5a'), LEATHER); add(A, lock([0, -.312, .195], [0, -.307, .24], [0, -.3, .275], .021, .01), [-.04, -.35, .17, .04, -.26, .31], .015, C('#e2703a'), HAIR); }
    if (o.bag && s === 1) { const bg = C(o.bag), F = C('#f0803c'); // sac de figues de Barbarie
      const pan = (x, y, z) => { const t = ss(-.42, -.6, y), w = lerp(.05, .102, t), d = lerp(.034, .066, t); return (hypot((x - .03) / w, (z - .03) / d) - 1) * d + .005 * sin(Math.atan2(x - .03, z - .03) * 7 + y * 14); };
      add(A, cut(.03, pan, (x, y, z) => -.655 - y, (x, y, z) => y + .44 + .9 * (.03 - abs(x - .03)) * .6), [-.1, -.68, -.07, .16, -.4, .13], .024, bg, [.42, .5]);
      for (const k of [-1, 1]) rope(A, [[.03 + k * .044, -.46, .03], [.02 + k * .03, -.4, .03], [-.002 + k * .006, -.345, .03]], .015, 7, bg, [.42, .5]);
      add(A, melt(.004, ell(.016, -.445, .04, .03, .036, .03), ell(.05, -.45, .022, .028, .034, .028)), [-.05, -.49, -.06, .11, -.37, .1], .02, F, HAIR); }
    if (o.stick && s === 1) add(A, melt(.02, cone([0, -.27, .05], [0, -.72, .05], .019, .021), ell(0, -.262, .05, .032, .026, .036)), [-.05, -.77, -.01, .05, -.21, .11], .02, C('#9a6b43'), LEATHER);
  }

  // ── Jambes et chaussures. y = 0 au sol
  for (const s of [-1, 1]) { const A = s < 0 ? 'lR' : 'lL', f0 = -hipY, w = o.fort ? 1.02 : fat ? 1.12 : 1, bare = o.shorts || dress && !robe, sn = o.shorts;
    const up = melt(.04, ell(0, f0 + .062, -.005, .062 * w, .055, .078), ell(s * .004, f0 + .043, .065, .069 * w, .046, .088)), shoe = cut(.02, up, above(f0 + .012)), foot = (x, y, z) => { const t = clamp((z + .03) / .1); return hypot(x - s * .004 * t, z - lerp(-.022, .068, t)) - lerp(.061 * w, .076 * w, t); };
    add(A, shoe, [-.1, f0, -.11, .1, f0 + .14, .18], .0275, SO, sn ? CLOTH : LEATHER); hoop(A, foot, f0 + .015, .015, .004, 24, sn ? C(o.pack || '#e0563c') : dk(SO, .55), CLOTH, { cz: .03, deep: .035 }); add(A, cut(.008, (x, y, z) => foot(x, y, z) + .012, above(f0 + .003), below(f0 + .022)), [-.1, f0 - .01, -.12, .1, f0 + .04, .17], .024, sn ? C(o.pack || '#e0563c') : dk(SO, .55), CLOTH);
    if (sn) { hoop(A, cone([0, f0 + .04, -.005], [0, f0 + .2, -.003], .05, .05), f0 + .125, .02, .012, 20, W, CLOTH);
      for (const [a, y] of [[.098, .083], [.066, .098]]) rope(A, [[-.036, f0 + y - .012, a], [0, f0 + y, a], [.036, f0 + y - .012, a]], .0095, 5, C(o.pack || '#e0563c'), CLOTH); }
    if (bare) add(A, cone([0, -.02, 0], [0, f0 + .07, 0], .058 * (dress ? 1.1 : 1), .046 * (dress ? 1.15 : 1)), [-.08, f0 + .02, -.08, .08, .05, .08], .034, dress ? dk(S, .93) : S, SKIN);
    if (o.shorts) { const sh = cut(.02, cone([0, -.01, 0], [0, -.17, .004], .088, .098), above(-.158)); add(A, sh, [-.12, -.18, -.12, .12, .09, .12], .032, LG, CLOTH); hoop(A, cone([0, -.01, 0], [0, -.17, .004], .088, .098), -.143, .021, .009, 24, dk(LG, 1.08), CLOTH); }
    else if (!dress || robe) { const tr = cut(.02, cone([0, 0, 0], [0, f0 + .1, .002], .1 * w, .078 * w), above(f0 + .085)); add(A, tr, [-.13, f0 + .06, -.13, .13, .12, .13], .04, LG, CLOTH); hoop(A, cone([0, 0, 0], [0, f0 + .1, .002], .1 * w, .078 * w), f0 + .1, .021, .01, 26, dk(LG, o.check ? 1.12 : 1.4), CLOTH); }
  }

  // ── Assemblage : un maillage par partie du corps, ombres douces calculées dans les creux
  const at = { head: [0, nY, nZ], torso: [0, 0, 0], aL: [shX, shY, nZ * .6], aR: [-shX, shY, nZ * .6], lL: [o.fort ? .102 : fat ? .118 : slim && !robe ? .082 : .098, hipY, .008], lR: [o.fort ? -.102 : fat ? -.118 : slim && !robe ? -.082 : -.098, hipY, .008] }, g = new THREE.Group(), body = new THREE.Group(), parts = {}; let tris = 0;
  const cv = document.createElement('canvas'); cv.width = cv.height = TX; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const mat = matter(tex);
  const key = keyOf(o, lod), done = kept.get(key), made = {}, meshes = []; if (!done) { kept.set(key, made); live.push(key); } if (!lod) wanted.push(o);
  for (const k of LIMBS) {
    let G; if (done) { G = done[k]; tris += G.index.count / 3; } else {
    const own = pieces.filter(p => p.part === k && !(lod && p.fine && !p.hoop && !p.tube)), oth = k === 'head' ? 'torso' : k === 'torso' ? 'head' : null, near = pieces.filter(p => p.part === oth && !p.fine), d = oth ? at[k].map((v, i) => v - at[oth][i]) : [0, 0, 0], P = [], N = [], Q = [], U = [], M = [], I = [];
    for (const p of own) { p.n0 = I.length / 3; const m = p.tube ? cord(...p.tube) : p.hoop ? ring(...p.hoop) : net(p.f, p.b, p.h, lod ? 1.6e-6 : (opt.limit || (fat && o.apron && !dress ? 5e-8 : 3.2e-8)) * (p.neat || 1)), n = m.P.length / 3, hide = new Uint8Array(n), base = P.length / 3, rest = own.filter(r => r !== p && !r.fine);
      const within = (r, x, y, z, e = 0) => x > r.b[0] - e && y > r.b[1] - e && z > r.b[2] - e && x < r.b[3] + e && y < r.b[4] + e && z < r.b[5] + e;
      for (let i = 0; i < n; i++) { const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], a = m.N[i * 3], b = m.N[i * 3 + 1], c = m.N[i * 3 + 2]; for (const r of rest) if (within(r, x, y, z) && r.f(x, y, z) < -.011) { hide[i] = 1; break; }
        let ao = 0; for (const [e, w] of [[.035, .34], [.09, .3], [.18, .22]]) { const X = x + a * e, Y = y + b * e, Z = z + c * e; let v = p.f(X, Y, Z); for (const r of rest) if (within(r, X, Y, Z, e)) v = min(v, r.f(X, Y, Z)); for (const r of near) if (within(r, X + d[0], Y + d[1], Z + d[2], e)) v = min(v, r.f(X + d[0], Y + d[1], Z + d[2])); ao += w * clamp(1 - v / e); }
        if (hide[i]) ao = min(ao, .5); ao *= p.face ? .5 : p.mt === HAIR ? .55 : 1; const s = 1 - .78 * ao, warm = p.mt === SKIN ? .5 : .85; let col = p.col; Q.push(col.r * lerp(1, s, warm + (p.mt === SKIN ? .05 : 0)), col.g * s, col.b * s);
        M.push(p.mt[0], p.mt[1], p.face || p.calm ? -1 : p.mt[2] || 0); if (p.face) { U.push(clamp((x + FW) * px, 3, FP - 3) / TX, clamp(z < -.02 ? 2 : y * px, 2, FP - 2) / TX + (TX - FP) / TX); } else if (p.stripe) U.push(456 / TX, clamp((y - .4) / .4, .003, .997)); else U.push(1, .5); }
      P.push(...m.P); N.push(...m.N); const mid = (...v) => { const [x, y, z] = [0, 1, 2].map(k => v.reduce((s, q) => s + m.P[q * 3 + k], 0) / v.length); return rest.some(r => within(r, x, y, z) && r.f(x, y, z) < -.008); }; // triangle caché seulement si ses coins, ses bords et son centre le sont
      for (let i = 0; i < m.I.length; i += 3) { const [u, v, w] = [m.I[i], m.I[i + 1], m.I[i + 2]]; if (!(hide[u] && hide[v] && hide[w] && mid(u, v, w) && mid(u, v) && mid(v, w) && mid(u, w))) I.push(m.I[i] + base, m.I[i + 1] + base, m.I[i + 2] + base); } p.nt = I.length / 3 - (p.n0 || 0); }
    G = made[k] = new THREE.BufferGeometry(); const F = (a, s) => new THREE.Float32BufferAttribute(a, s), map = new Int32Array(P.length / 3).fill(-1), K = []; for (let i = 0; i < I.length; i++) { if (map[I[i]] < 0) { map[I[i]] = K.length; K.push(I[i]); } I[i] = map[I[i]]; }
    const take = (a, s) => F(K.flatMap(i => a.slice(i * s, i * s + s)), s); G.setAttribute('position', take(P, 3)); G.setAttribute('normal', take(N, 3)); G.setAttribute('color', take(Q, 3)); G.setAttribute('uv', take(U, 2)); G.setAttribute('mt', take(M, 3)); G.setIndex(I); tris += I.length / 3; if (opt.log) console.log(k, own.map(p => p.nt).join(' ')); }
    const mesh = new THREE.Mesh(G, mat); mesh.castShadow = mesh.receiveShadow = true; meshes.push(mesh); if (k === 'torso') { body.add(mesh); parts.torso = mesh; } else { const h = new THREE.Group(); h.position.set(...at[k]); h.add(mesh); body.add(h); parts[k] = h; } }
  parts.eyes = new THREE.Object3D(); parts.head.add(parts.eyes); // gardé pour le jeu ; les yeux sont dessinés sur la texture
  g.add(body); body.scale.setScalar(1.18 * (o.scale || 1));
  const p = { g, body, parts, o, traits: look, tex, ctx: cv.getContext('2d'), mat, tris, meshes, at, near: kept.get(key), light: kept.get(keyOf(o, 1)), far: false, phase: Math.random() * 9, beat: Math.random() * 6, blink: 1 + Math.random() * 3, speed: 0, h: 0, pos: g.position, talk: 0, r: .32, face: 'neutre', mouth: 0, shut: false }; economie(THREE, tex, cv, () => { p.muet = true; paint(p); p.muet = false; }, true); paint(p); return p;
}

// Version légère pour les personnages éloignés
function detail(p, far) { if (!p.light || p.far === far) return; p.far = far; LIMBS.forEach((k, i) => { p.meshes[i].geometry = (far ? p.light : p.near)[k]; }); }

// ───────── Formes préparées : un petit en-tête JSON, puis des nombres rangés octet par octet en différences, pour bien se compresser
const COLS = [['position', 3, 16, v => v / 1.6 * 32767, v => v / 32767 * 1.6], ['normal', 3, 8, v => v * 127, v => v / 127], ['color', 3, 8, v => Math.sqrt(v) * 200 - 128, v => ((v + 128) / 200) ** 2], ['uv', 2, 16, v => v * 32767, v => v / 32767], ['mt', 3, 8, v => v * 100, v => v / 100]];
function pack(list) { // list : options des personnages → ArrayBuffer
  const head = [], out = []; for (const o of list) for (const lod of [0, 1]) { const key = keyOf(o, lod); if (!kept.has(key)) makePerson(o, { lod }); const G = kept.get(key), e = { key, n: [] }; head.push(e);
    for (const k of LIMBS) { const a = G[k].attributes, nv = a.position.count, I = G[k].index.array; e.n.push([nv, I.length]); const put = (get, n, bits) => { const lo = new Uint8Array(n), hi = new Uint8Array(n); let prev = 0; for (let i = 0; i < n; i++) { const v = Math.round(get(i)), d = v - prev; prev = v; const z = d >= 0 ? d * 2 : -d * 2 - 1; lo[i] = z & 255; hi[i] = z >> 8 & 255; if (z > 65535) throw new Error('écart trop grand'); } out.push(lo); if (bits === 16) out.push(hi); };
      for (const [name, w, , enc] of COLS) for (let c = 0; c < w; c++) put(i => enc(a[name].array[i * w + c]), nv, 16); put(i => I[i], I.length, 16); } }
  const H = new TextEncoder().encode(JSON.stringify(head)), size = 4 + H.length + out.reduce((s, u) => s + u.length, 0), B = new Uint8Array(size); new DataView(B.buffer).setUint32(0, H.length, true); B.set(H, 4); let p = 4 + H.length; for (const u of out) { B.set(u, p); p += u.length; } return B.buffer; }
function unpack(buf) { const B = new Uint8Array(buf), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + hl))); let p = 4 + hl;
  const take = (A, n, w, c, dec) => { let v = 0; for (let i = 0; i < n; i++) { const z = B[p + i] | B[p + n + i] << 8; v += z & 1 ? -(z + 1) / 2 : z / 2; A[i * w + c] = dec ? dec(v) : v; } p += n * 2; };
  for (const e of head) { const made = {}; LIMBS.forEach((k, j) => { const [nv, ni] = e.n[j], G = new THREE.BufferGeometry(); for (const [name, w, , , dec] of COLS) { const A = new Float32Array(nv * w); for (let c = 0; c < w; c++) take(A, nv, w, c, dec); G.setAttribute(name, new THREE.BufferAttribute(A, w)); } const I = new Uint16Array(ni); take(I, ni, 1, 0); G.setIndex(new THREE.BufferAttribute(I, 1)); made[k] = G; }); kept.set(e.key, made); } }
async function load(url) { try { const r = await fetch(url); if (!r.ok) throw 0; unpack(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); return true; } catch { return false; } }

// Change l'expression : 'neutre', 'content', 'surpris', 'decu'
function setFace(p, face) { if (p.face !== face) { p.face = face; paint(p); } }

// Même animation que le jeu, avec les clignements et la bouche dessinés, et un geste de la main pour tous
function animPerson(p, dt, t) {
  const P = p.parts, A0 = p.at, sp = p.speed, run = ss(3.4, 5.4, sp), w = clamp(sp / 2), z = p.o.fat ? .3 : .27; p.phase += dt * (sp > .1 ? 5.5 + sp * 1.55 : 0);
  const s = sin(p.phase), c = cos(p.phase), A = w * lerp(.62, .98, run) * (p.o.robe ? .42 : p.o.apron && !p.o.dress ? .72 : 1), br = sin(t * 2 + p.beat);
  P.lL.rotation.x = s * A; P.lR.rotation.x = -s * A; P.aL.rotation.x = -s * A * .95 - run * .25; P.aR.rotation.x = s * A * .95 - run * .25; P.aL.rotation.y = P.aR.rotation.y = 0; P.aL.rotation.z = z + run * .16 + br * .02; P.aR.rotation.z = -z - run * .16 - br * .02;
  p.body.position.y = abs(c) * w * lerp(.045, .1, run); p.body.rotation.x = run * .16 + w * .03; p.body.rotation.z = s * w * .035; P.torso.rotation.y = s * w * .07;
  P.torso.scale.set(1 + br * .008, 1 + br * .01, 1 + br * .008); P.head.position.y = A0.head[1] + br * .006 * (1 - w); p.talk = max(0, p.talk - dt);
  const k = p.gest = lerp(p.gest || 0, p.talk > 0 ? 1 : 0, 1 - Math.exp(-dt * 9)); let hx = 0;
  if (k > .01) { P.aR.rotation.x = lerp(P.aR.rotation.x, -1.5 + sin(t * 7) * .24, k); P.aR.rotation.z = lerp(P.aR.rotation.z, -.12 + sin(t * 3.5) * .16, k); if (!p.o.stick) { P.aL.rotation.x = lerp(P.aL.rotation.x, -.7 + sin(t * 4.2) * .22, k); } hx = sin(t * 6) * .045 * k; }
  if (p.o.stick && k < .5) P.aL.rotation.x = -.35 + s * A * .3;
  P.head.rotation.x = hx; P.head.rotation.z = sin(t * .7) * .03 - s * w * .03; P.head.rotation.y = lerp(P.head.rotation.y, p.look || 0, 1 - Math.exp(-dt * 6));
  if (p.smile > 0) { p.smile -= dt; setFace(p, p.smile > 0 ? 'content' : 'neutre'); }
  p.blink -= dt; if (p.blink < 0) p.blink = 1.8 + Math.random() * 3.2; const shut = p.blink < .12, m = p.talk > 0 ? [0, .5, 1, .35, .8, .2, .6][Math.floor(t * 9) % 7] : 0; if (shut !== p.shut || m !== p.mouth) { p.shut = shut; p.mouth = m; paint(p); }
}
const seated = p => { const P = p.parts; P.lL.rotation.x = P.lR.rotation.x = -1.42; P.lL.rotation.z = .08; P.lR.rotation.z = -.08; if (p.assise) { P.aL.rotation.x -= .62; P.aR.rotation.x -= .62; } else if (p.o.dress) for (const l of [P.lL, P.lR]) { l.rotation.x = -.35; l.position.z = .16; } }; // sous une robe debout, les pieds dépassent devant l'ourlet
// Robe assise : sous la taille, le tissu se plie vers l'avant et repose à plat sur les cuisses. Sans cela, une robe « debout » traverse la chaise.
function plier(g, y0, fin, tablier) {
  const nA = Object.keys(g.attributes), V = {}, pas = {}; for (const k of nA) { const a = g.attributes[k]; pas[k] = a.itemSize; V[k] = []; for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) V[k].push(a.getComponent(i, c)); } let I = [...g.index.array];
  // d'abord, des mailles plus fines sous la taille, pour un pli doux ; une arête partagée est coupée de la même façon des deux côtés
  for (let tour = 0; fin && tour < 3; tour++) { const N = [], faits = new Map(), y = i => V.position[i * 3 + 1], long = (a, b) => Math.min(y(a), y(b)) < y0 && Math.abs(y(a) - y(b)) > .022, mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!faits.has(k)) { faits.set(k, V.position.length / 3); for (const q of nA) for (let c = 0; c < pas[q]; c++) V[q].push((V[q][a * pas[q] + c] + V[q][b * pas[q] + c]) / 2); } return faits.get(k); };
    for (let i = 0; i < I.length; i += 3) { let t = [I[i], I[i + 1], I[i + 2]], L = t.map((a, k) => long(a, t[(k + 1) % 3])), n = L.filter(Boolean).length; if (!n) { N.push(...t); continue; } while (n === 3 ? 0 : n === 2 ? L[2] : !L[0]) { t = [t[1], t[2], t[0]]; L = [L[1], L[2], L[0]]; }
      const [a, b, c] = t, d = mid(a, b); if (n === 1) N.push(a, d, c, d, b, c); else { const e = mid(b, c); if (n === 2) N.push(a, d, c, d, b, e, d, e, c); else { const f = mid(c, a); N.push(a, d, f, d, b, e, f, e, c, d, e, f); } } } I = N; }
  const P = V.position, N = V.normal, K = V.color, R = .09, T = 1.42;
  const blanc = i => Math.min(K[i * 3], K[i * 3 + 1], K[i * 3 + 2]) > .09, devant = []; if (tablier && I.some(blanc)) I = I.flatMap((_, i) => { if (i % 3) return []; const t = [I[i], I[i + 1], I[i + 2]]; if (!t.every(k => (blanc(k) || t.some(blanc)) && P[k * 3 + 1] < y0 + .055 && P[k * 3 + 2] > .05)) return t; devant.push(t[0]); return []; });
  for (let i = 0; i < P.length; i += 3) { const s = y0 - P[i + 1]; if (s <= 0) continue; const a = Math.min(T, s / R), z0 = P[i + 2], z = lerp(z0, z0 * .5, a / T), c = cos(a), n = sin(a), reste = Math.max(0, s - R * T), ny = N[i + 1], nz = N[i + 2];
    P[i + 1] = y0 - R * n - reste * c + z * n; P[i + 2] = R * (1 - c) + reste * n + z * c; N[i + 1] = ny * c + nz * n; N[i + 2] = nz * c - ny * n; }
  if (devant.length) { // le tablier, reposé sur les genoux : une nappe qui épouse la robe pliée
    const sol = (x, z) => { let m = -1; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (blanc(I[i])) continue; const D = (P[b + 2] - P[c + 2]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 2] - P[c + 2]); if (Math.abs(D) < 1e-9) continue; const u = ((P[b + 2] - P[c + 2]) * (x - P[c]) + (P[c] - P[b]) * (z - P[c + 2])) / D, v = ((P[c + 2] - P[a + 2]) * (x - P[c]) + (P[a] - P[c]) * (z - P[c + 2])) / D; if (u < 0 || v < 0 || u + v > 1) continue; const y = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1]; if (y < y0 + .05) m = Math.max(m, y); } return m; };
    let bout = .44; while (bout > .14 && ![-.15, -.1, -.05, 0, .05, .1, .15].every(x => sol(x, bout) > y0 - .16)) bout -= .006; const nx = 12, nz = 10, bleu = I.find(i => !blanc(i) && P[i * 3 + 1] < y0 - R * .5 && P[i * 3 + 2] > .1);
    for (const [r, W, fin, haut] of [[bleu, .38, bout + .004, .002], [devant[0], .33, bout - .012, .012]]) { // d'abord la robe, dont le tablier cachait un trou, puis le tablier
      const base = P.length / 3, Y = [], X = i => (i / nx - .5) * W, Z = j => lerp(.1, fin, j / nz), at = (i, j, b) => base + b * (nx + 1) * (nz + 1) + j * (nx + 1) + i, face = (a, b, c, d) => I.push(a, b, c, a, c, d); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) Y.push(sol(X(i), Z(j)));
      for (const bas of [0, .018]) for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let y = 0, n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const a = i + u, b = j + v, h = a < 0 || b < 0 || a > nx || b > nz ? -1 : Y[b * (nx + 1) + a]; if (h > y0 - R * 1.6) { y += h; n++; } } y = (n ? y / n : y0 - R) + haut - bas; if (haut > .01) { let t = 0, m = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { let g = 0; for (let w = -1; w <= 1; w++) for (let k = -1; k <= 1; k++) { const a = i + u + k, b = j + v + w; if (a >= 0 && b >= 0 && a <= nx && b <= nz) g = Math.max(g, Y[b * (nx + 1) + a]); } if (g) { t += g; m++; } } if (m) y = t / m + haut - bas; } for (const q of nA) for (let c = 0; c < pas[q]; c++) V[q].push(q === 'position' ? [X(i), y, Z(j)][c] : q === 'normal' ? [0, 1, 0][c] : V[q][r * pas[q] + c]); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) face(at(i, j, 0), at(i, j + 1, 0), at(i + 1, j + 1, 0), at(i + 1, j, 0)); for (let i = 0; i < nx; i++) face(at(i, nz, 0), at(i, nz, 1), at(i + 1, nz, 1), at(i + 1, nz, 0)); for (let j = 0; j < nz; j++) { face(at(0, j, 0), at(0, j, 1), at(0, j + 1, 1), at(0, j + 1, 0)); face(at(nx, j + 1, 0), at(nx, j + 1, 1), at(nx, j, 1), at(nx, j, 0)); }
    }
  }
  const q = new THREE.BufferGeometry(); for (const k of nA) q.setAttribute(k, new THREE.Float32BufferAttribute(V[k], pas[k])); q.setIndex(I); return q;
}
function asseoir(p) { if (!p.o.dress || p.assise) return; p.assise = true; const y0 = p.parts.lL.position.y + .1, i = LIMBS.indexOf('torso'), pris = p.meshes[i].geometry; for (const k of ['near', 'light']) if (p[k] && p[k].torso) { const g = plier(p[k].torso, y0, k === 'near', !!p.o.apron), ici = p[k].torso === pris; p[k] = { ...p[k], torso: g }; if (ici) p.meshes[i].geometry = g; } }
// Le sac à dos ne traverse pas le dossier : assis, le héros l'enlève
function sansSac(p, oui) { if (!p.o.pack || !!p.nu === oui) return; p.nu = oui; const i = LIMBS.indexOf('torso'); if (!p.avec) { const q = makePerson({ ...p.o, pack: null }); p.avec = [p.near.torso, p.light?.torso]; p.sans = [q.near.torso, q.light?.torso]; q.tex.dispose(); }
  const [a, b] = oui ? p.sans : p.avec; p.near = { ...p.near, torso: a }; if (p.light && b) p.light = { ...p.light, torso: b }; p.meshes[i].geometry = (p.far && p.light ? p.light : p.near).torso; }
return { makePerson, animPerson, setFace, seated, asseoir, sansSac, detail, load, pack, wanted, live };
}
