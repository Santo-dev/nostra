// La campagne autour d'Aragona, et le belvédère près de l'église.
// D'après une photo du paysage (Wikimedia Commons, « Aragona AG panorama ») : blé coupé ocre, oliviers en rangées, terre labourée, petites fermes, crêtes au loin.
// Tout est simple : une image peinte posée sur le relief, et quelques petites formes répétées.
export const BELV = [30.1, 40.6, -97.4, -84.9]; // terrasse du belvédère (x0, x1, z0, z1), à la hauteur de la place
// Endroits d'où l'on voit la campagne : zone, puis direction du regard (x, z)
export const VUES = [[...BELV, .5, -.87], [27, 33.5, -53, -47, 1, 0], [-3.6, 2.6, -119.5, -108, 0, -1]];

export function buildCampagna(K) {
  const { THREE, C, M4, Build, scene, patch, stoneTex, canvasTex, nearR, noise, fbm, ss, sph, cyl, rough, rbox, U, horizon } = K;
  let s = 20261; const R = (a = 1, b) => { s = (s * 16807) % 2147483647; const r = s / 2147483647; return b === undefined ? r * a : a + r * (b - a); }, h2 = (x, y) => { const v = Math.sin(x * 91.7 + y * 283.3) * 24634.63; return v - Math.floor(v); };
  const CXx = -12, CZz = -26, SIZE = 1440, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hill = (x, z) => { const q = nearR(x, z).d, r = Math.hypot(x - CXx, z - CZz); return -4.5 - ss(6, 165, q) * 36 + (fbm(x * .0085 + 3, z * .0085) - .5) * 30 * ss(60, 230, q) + ss(300, 640, r) * (8 + 62 * fbm(x * .0052 + 9, z * .0052)); };

  // ───────── Parcelles : une grille déformée. Chaque case a sa culture
  const S = 62, corner = (i, j) => [(i + (h2(i, j) - .5) * .62) * S, (j + (h2(j + 40, i) - .5) * .62) * S];
  const kind = (i, j) => { const v = h2(i * 1.7 + 4, j * 2.3 + 8); return v < .22 ? 'blé' : v < .4 ? 'chaume' : v < .7 ? 'oliviers' : v < .78 ? 'labour' : v < .88 ? 'vert' : 'amandiers'; };
  const COL = { 'blé': ['#dcbd74', '#d3b067'], chaume: ['#cfae6e', '#dcc48c'], oliviers: ['#b5a865', '#a39c58'], labour: ['#8f7050', '#7f6348'], vert: ['#9aa653', '#aab161'], amandiers: ['#c4ad72', '#b9a568'] };
  const N = 2048, px = N / SIZE, P2 = (x, z) => [(x - CXx) * px + N / 2, (z - CZz) * px + N / 2];
  const ROUTE = [[52, -150], [64, -196], [38, -238], [70, -290], [140, -318], [176, -372], [150, -440], [196, -520], [260, -590]], PISTE = [[70, -70], [118, -84], [150, -60], [210, -74], [262, -40], [330, -58], [420, -20], [520, -44]];
  let depart; const tex = canvasTex(N, N, g => { const suite = depart && s; if (depart) s = depart; else depart = s; // repeinte (memoire.js) : même hasard
    g.fillStyle = '#c3ad70'; g.fillRect(0, 0, N, N); const M = Math.ceil(SIZE / S / 2) + 1, i0 = Math.round(CXx / S), j0 = Math.round(CZz / S);
    for (let i = i0 - M; i < i0 + M; i++) for (let j = j0 - M; j < j0 + M; j++) {
      const k = kind(i, j), q = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)].map(p => P2(...p)), path = () => { g.beginPath(); q.forEach((p, n) => n ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
      g.save(); path(); g.globalAlpha = 1; g.fillStyle = COL[k][Math.floor(h2(i, j + 9) * 2)]; g.fill(); g.clip(); const [cx, cy] = P2(...corner(i, j)); g.translate(cx, cy); g.rotate(h2(j, i) * 3.14);
      const e = k === 'labour' ? 5 : k === 'blé' || k === 'chaume' ? 6 : k === 'vert' ? 8 : 0; if (e) for (let y = -190; y < 190; y += e) { g.globalAlpha = k === 'labour' ? .34 : .22; g.fillStyle = k === 'labour' ? '#5f4835' : k === 'vert' ? '#7d8c40' : '#b48f4c'; g.fillRect(-190, y, 380, e * .34); g.globalAlpha = .16; g.fillStyle = '#f3dfa8'; g.fillRect(-190, y + e * .5, 380, e * .3); } g.restore();
      if (h2(i + 3, j) > .35) { g.globalAlpha = .75; g.strokeStyle = h2(i, j + 3) > .5 ? '#6f7d3c' : '#dcc99a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(...q[0]); g.lineTo(...q[1]); g.stroke(); } if (h2(i, j + 5) > .45) { g.globalAlpha = .7; g.strokeStyle = '#6f7d3c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(...q[0]); g.lineTo(...q[3]); g.stroke(); }
    }
    for (let i = 0; i < 700; i++) { g.globalAlpha = .07; g.fillStyle = i % 3 ? '#8c8a48' : '#f0dba4'; g.beginPath(); g.ellipse(R(N), R(N), R(10, 60), R(6, 34), R(3), 0, 7); g.fill(); }
    // la terre plus verte juste sous le village, puis les chemins blancs
    for (const l of [ROUTE, PISTE]) for (const [w, c, a] of [[7.5, '#8d8650', .5], [4.6, '#e9dcbc', 1]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); const p = l.map(v => P2(...v)); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p.at(-1)); g.stroke(); }
    g.globalAlpha = 1; if (suite) s = suite;
  });

  // ───────── Le relief
  { const NA = 128, RR = [0, 34, 48, 60, 72, 84, 98, 114, 132, 152, 175, 200, 230, 265, 305, 350, 400, 460, 530, 610, 700], P = [], T = [], I = [];
    for (const r of RR) for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2, x = Math.cos(a) * r + CXx, z = Math.sin(a) * r + CZz; P.push(x, hill(x, z), z); T.push((x - CXx) / SIZE + .5, .5 - (z - CZz) / SIZE); }
    for (let j = 0; j < RR.length - 1; j++) for (let i = 0; i < NA; i++) { const q = j * (NA + 1) + i; I.push(q, q + 1, q + NA + 1, q + 1, q + NA + 2, q + NA + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: tex, roughness: .95 }), { uniforms: { uDet: { value: stoneTex } }, head: 'uniform sampler2D uDet;', map: 'float dt=texture2D(uDet,vWP.xz*.09).g*.6+texture2D(uDet,vWP.zx*.31).g*.4;diffuseColor.rgb*=mix(1.,.5+dt*.75,.45);' })); m.frustumCulled = false; scene.add(m); }

  // ───────── Les montagnes au loin (vers le nord, le grand dos du Monte Cammarata). Couleurs de terre et de maquis, jamais de bleu ni de bord lisse : cela ressemblerait à la mer (Santo, 26 décembre)
  const ridge = (r, base, amp, f, haze, cols, peak) => { const n = 260, m = 7, P = [], K2 = [], I = [], k = new THREE.Color(), A = cols.map(C), top = a => { const c = Math.cos(a), q = Math.sin(a); let y = base + amp * fbm(c * f + 7 + r, q * f + 3) + amp * .42 * (fbm(c * f * 4 + 2, q * f * 4 + r) - .5) + amp * .12 * (noise(a * 58, r) - .5); if (peak) y += 58 * ss(.36, .02, Math.abs(a - 4.95)) + 30 * ss(.2, 0, Math.abs(a - 5.42)) + 24 * ss(.22, 0, Math.abs(a - .15)); return y; };
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, y = top(a), sl = (top(a + .02) - top(a - .02)) / (r * .04); for (let j = 0; j <= m; j++) { const t = j / m, w = (noise(a * 40 + t * 3, t * 5 + r) - .5) * (r * .02) * (1 - t), R2 = r - (1 - t) * r * .12; P.push(Math.cos(a + w / r) * R2 + CXx, lerp(-60, y, t), Math.sin(a + w / r) * R2 + CZz); const v = fbm(a * 26 + t * 1.5, t * 3.2 + r), li = 1 + clamp(sl * 1.5, -.26, .26) + (noise(a * 70 + t * 4, t * 2) - .5) * .34; k.copy(A[0]).lerp(A[1], ss(.35, .62, v)).lerp(A[2], ss(.55, 1, t) * .5).multiplyScalar(li); K2.push(k.r, k.g, k.b); if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('kol', new THREE.Float32BufferAttribute(K2, 3)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uH: horizon, uNight: U.uNight, z: { value: haze } }, vertexShader: 'attribute vec3 kol;varying vec3 vK;void main(){vK=kol;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vK;uniform vec3 uH;uniform float z,uNight;void main(){float l=dot(uH,vec3(.3,.45,.25));vec3 pale=mix(uH,vec3(l)*vec3(1.12,1.04,.9),.75);vec3 c=mix(vK*l*2.1,pale,z);c*=mix(vec3(1.),uH/max(l,.001),min(.75,uNight*1.3))*(1.-uNight*.45);gl_FragColor=vec4(c,1.);}' })); o.frustumCulled = false; scene.add(o); };
  ridge(1250, 38, 62, 3.4, .56, ['#8f8a68', '#a89468', '#9a8f80'], true); ridge(880, 6, 50, 4.6, .3, ['#8a8a50', '#b59a5c', '#9c8c62'], false);

  // ───────── Arbres, fermes, bottes de paille, moutons : placés selon la culture de la case
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), put = (geo, list) => { const Q = [[], [], [], []]; for (const l of list) Q[(l[0] > CXx ? 1 : 0) + (l[1] > CZz ? 2 : 0)].push(l); for (const q of Q) if (q.length) { const m = new THREE.InstancedMesh(geo, mat, q.length); q.forEach(([x, z, k, ry, dy = 0], i) => m.setMatrixAt(i, M4(x, hill(x, z) + dy, z, 0, ry ?? R(6), 0, k))); m.computeBoundingSphere(); scene.add(m); } };
  const tree = (c, w, h) => { const B = new Build(); B.add(cyl(.16, .28, 1.7, 4, true), M4(0, .7, 0), C('#7c6048')); B.add(rough(sph(1.55, 7, 5), .2, 1.1), M4(0, h, 0, 0, 0, 0, w, .82, w), C(c), (p, n) => .62 + .5 * ss(-1, 1, n.y)); return B.geo(); };
  const far = c => { const B = new Build(); B.add(sph(1.7, 6, 4), M4(0, 1.75, 0, 0, .4, 0, 1, .82, 1), C(c), (p, n) => .66 + .5 * ss(-1, 1, n.y)); B.add(cyl(.2, .28, 1.2, 4), M4(0, .3, 0), C('#7c6048')); return B.geo(); };
  const ol = [], am = [], loin = [], cy = [], bot = [], fer = [], mou = [], dry = (x, z) => [...ROUTE, ...PISTE].every(p => Math.hypot(p[0] - x, p[1] - z) > 9), ok = (x, z, q) => nearR(x, z).d > q && dry(x, z);
  const at = (i, j, u, v) => { const [a, b, c, d] = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)]; return [0, 1].map(k => lerp(lerp(a[k], b[k], u), lerp(d[k], c[k], u), v)); };
  for (let i = -8; i < 8; i++) for (let j = -9; j < 8; j++) { const k = kind(i, j), [mx, mz] = at(i, j, .5, .5), r = Math.hypot(mx - CXx, mz - CZz); if (r > 430) continue; const near = r < 230, n = k === 'oliviers' ? (near ? 5 : 4) : k === 'amandiers' ? (near ? 4 : 3) : 0;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { if (R() < .1) continue; const [x, z] = at(i, j, (a + .7 + R(.2)) / (n + .4), (b + .7 + R(.2)) / (n + .4)); if (!ok(x, z, 22)) continue; near ? (k === 'oliviers' ? ol : am).push([x, z, R(1, 1.6)]) : loin.push([x, z, R(1.3, 2)]); }
    if (k === 'chaume' && r < 300) for (let a = 0; a < 6; a++) { const [x, z] = at(i, j, R(.15, .85), R(.15, .85)); if (ok(x, z, 24)) bot.push([x, z, R(1, 1.3)]); }
    if (k !== 'labour' && h2(i + 12, j + 5) > .68 && r > 95) { const [x, z] = at(i, j, .3, .34); if (ok(x, z, 40)) { const ry = R(3); fer.push([x, z, R(1, 1.35), ry]); for (let a = 0; a < 3; a++) cy.push([x + 8 + a * 3.6, z - 5 + R(2), R(.9, 1.3)]); if (near) for (let a = 0; a < 3; a++) am.push([x - 8 + R(4), z + 7 + R(4), R(1.2, 1.7)]); } }
    if (k === 'vert' && r < 260) for (let a = 0; a < 9; a++) { const [x, z] = at(i, j, .5 + R(-.16, .16), .5 + R(-.16, .16)); if (ok(x, z, 24)) mou.push([x, z, R(.9, 1.15)]); } }
  // face au belvédère : une ferme et ses cyprès, une oliveraie, un troupeau
  fer.push([22, -196, 1.4, .5], [96, -206, 1.3, 2.2]); for (let a = 0; a < 5; a++) cy.push([33 + a * 4, -201 + a * 1.5, R(1, 1.4)]); for (let a = 0; a < 7; a++) for (let b = 0; b < 5; b++) { const x = -32 + a * 7.5 + b * 2, z = -186 + b * 8 - a * 1.5; if (ok(x, z, 24)) ol.push([x, z, R(1.2, 1.7)]); } for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { const x = 84 + a * 8, z = -172 + b * 8 + a * 2; if (ok(x, z, 24)) am.push([x, z, R(1.2, 1.7)]); } for (let a = 0; a < 12; a++) mou.push([48 + R(-10, 10) + 34, -146 + R(-7, 7), R(1, 1.3)]);
  // la pente sous le village : arbres épars
  for (let i = 0; i < 260; i++) { const a = R(6.28), r = R(60, 210), x = Math.cos(a) * r + CXx, z = Math.sin(a) * r + CZz, q = nearR(x, z).d; if (q > 15 && q < 46 && R() < .55 && dry(x, z) && Math.hypot(x - 40, z + 104) > 34) ol.push([x, z, R(.8, 1.35)]); }
  for (const [x, z, k] of [[37.5, -54.5, 1], [42.5, -52.5, 1.25], [48, -55, 1.1], [53.5, -51.5, 1.35], [60, -47, 1.4], [62, -38, 1.5], [59.5, -54, 1.2], [66, -44, 1.3]]) ol.push([x, z, k]); // sous la rambarde est de la place
  const vueLibre = l => l.filter(([x, z]) => !(x > 8 && x < 62 && z < -98 && z > -150)); // rien de haut juste devant le belvédère
  put(tree('#8a9a62', 1, 2.3), vueLibre(ol)); put(tree('#7ca04c', .9, 2.5), vueLibre(am)); put(far('#7f8f52'), loin);
  { const B = new Build(); B.add(new THREE.ConeGeometry(.85, 7, 6), M4(0, 4, 0), C('#4d6b3c'), p => .7 + p.y * .05); put(B.geo(), cy); }
  { const B = new Build(); B.add(new THREE.CylinderGeometry(1, 1, 1.5, 9).rotateZ(Math.PI / 2), M4(0, .85, 0), C('#e3c67c'), (p, n) => Math.abs(n.x) > .8 ? .84 : 1); put(B.geo(), bot); }
  { const B = new Build(), b = (x, y, z, w, h, d, c) => B.add(new THREE.BoxGeometry(w, h, d), M4(x, y, z), C(c)); b(0, 1.6, 0, 10, 5.4, 6, '#ecd9b2'); b(7, 1, .6, 5, 4, 4.6, '#dfc69a'); for (const [x, w, d, y] of [[0, 10.8, 6.8, 4.3], [7.1, 5.4, 5.2, 3]]) B.add(new THREE.ConeGeometry(.7072, 1, 4).rotateY(Math.PI / 4), M4(x, y + .85, x ? .6 : 0, 0, 0, 0, w, 1.7, d), C('#c4744c')); for (const s of [-1, 1]) { for (const x of [-3, 3]) b(x, 2.7, s * 3.02, 1, 1.3, .06, '#5f5344'); b(0, 1.2, s * 3.02, 1.3, 2.4, .06, '#6b4530'); } put(B.geo(), fer); }
  { const B = new Build(); B.add(new THREE.IcosahedronGeometry(.62, 0), M4(0, .85, 0, 0, 0, 0, 1.35, .9, .9), C('#f6efe0')); B.add(new THREE.BoxGeometry(.36, .36, .3), M4(.92, 1.05, 0), C('#5a4a40')); put(B.geo(), mou); }
}

// ───────── Le belvédère, dans l'angle de la place à droite de l'église
export function buildBelvedere(K) {
  const { louvre, pipe, THREE, C, M4, V3, rnd, pick, box, rod, frame, wp, ash, rub, prop, cloth, globe, sph, cyl, strip, canvasTex, circ, foliage, matRound, scene, rough, rboxHi } = K, [x0, x1, z0, z1] = BELV, X0 = 29.8, X1 = x1 + .35, Z0 = z0 - .35, Z1 = -84.5, y = 3;
  strip(X0, X1, Z0, -88, y + .01, canvasTex(1024, 1024, (g, W, H) => { g.fillStyle = '#b39f80'; g.fillRect(0, 0, W, H); const n = 11, s = W / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = rnd(-9, 9); g.fillStyle = (i + j) % 2 ? `rgb(${224 + v},${206 + v},${172 + v})` : `rgb(${206 + v},${150 + v},${118 + v})`; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); } }), 1, 1);
  strip(33.3, X1, -88, Z1, y + .01, canvasTex(512, 256, (g, W, H) => { g.fillStyle = '#b9ab92'; g.fillRect(0, 0, W, H); for (let j = 0; j < 6; j++) { let x = -rnd(60); while (x < W) { const w = rnd(50, 95), v = rnd(-8, 10); g.fillStyle = `rgb(${226 + v},${214 + v},${192 + v})`; g.fillRect(x + 1.2, j * 43 + 1.2, w - 2.4, 40.6); x += w; } } }), 1, 1);
  // muret de pierre et rambarde de fer, au nord et à l'est
  const side = (a, b, ry) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = frame(a[0], y, a[1], ry); rub.add(new THREE.BoxGeometry(L, 7.5, .36, Math.ceil(L), 6, 1), f(L / 2, -3.35, 0), C('#d6bf94')); box(ash, f(L / 2, .44, 0), L + .1, .12, .5, '#eadcbc', .03); for (let u = .18; u < L; u += .3) rod(prop, wp(f, u, .5, 0), wp(f, u, 1.06, 0), .013, '#3d4a44', 4); rod(prop, wp(f, 0, 1.07, 0), wp(f, L, 1.07, 0), .03, '#3d4a44', 6); for (let u = 0; u <= L + .1; u += L / Math.round(L / 3)) { box(ash, f(u, .55, 0), .36, 1.2, .46, '#e3d2ac', .04); box(ash, f(u, 1.19, 0), .46, .1, .56, '#f0e4c8', .03); } };
  side([X0, Z0], [X1, Z0], 0); side([X1, Z0], [X1, Z1], -Math.PI / 2);
  // banc de pierre tourné vers la vue, au milieu
  { const f = frame(35.4, y, -92.6, Math.PI); box(ash, f(0, .42, 0), 2.4, .14, .6, '#eadcbc', .04); for (const s of [-.85, .85]) box(ash, f(s, .18, 0), .3, .36, .5, '#d8c69e', .03); for (const s of [-.8, 0, .8]) circ(35.4 + s, -92.6, .34); }
  // pots de terre cuite fleuris, dans les angles
  const [fl] = foliage([[0, .3, 0, .42], [.28, .22, .1, .3], [-.24, .24, -.12, .32], [0, .62, 0, .28]], '#6f9a48', { density: 190, size: .2 }), pots = [[30.45, -96.9, 1.1], [40.1, -96.9, 1.25], [40.1, -85.6, 1.1], [30.45, -88.7, 1]];
  { const m = new THREE.InstancedMesh(fl, matRound, pots.length); pots.forEach(([x, z, s], i) => m.setMatrixAt(i, M4(x, y + .62, z, 0, i * 1.7, 0, s))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); }
  for (const [x, z, s] of pots) { prop.add(cyl(.4 * s, .27 * s, .62, 14), M4(x, y + .31, z), C('#c56a42')); prop.add(cyl(.44 * s, .44 * s, .1, 14), M4(x, y + .62, z), C('#d07a50')); for (let i = 0; i < 15; i++) { const a = i * 2.4, r = rnd(.12, .5) * s; prop.add(sph(.055, 6, 4), M4(x + Math.cos(a) * r, y + rnd(.86, 1.35), z + Math.sin(a) * r), C(pick(['#e2486a', '#f06f8a', '#ffffff']))); } circ(x, z, .48 * s); }
  // petite niche votive au mur de la maison, avec sa lampe et ses fleurs (création du jeu)
  { const f = frame(29.8, y, -92.4, Math.PI / 2); box(ash, f(0, 1.75, .1), 1.05, 1.5, .24, '#f0e4c8', .05); ash.add(new THREE.CylinderGeometry(.52, .52, .24, 18, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), f(0, 2.5, .1), C('#f0e4c8')); box(prop, f(0, 1.75, .225), .66, 1, .02, '#4f86b8', 0); prop.add(new THREE.CircleGeometry(.33, 16, 0, Math.PI), f(0, 2.25, .235), C('#4f86b8')); prop.add(cyl(.07, .15, .55, 10), f(0, 1.62, .28), C('#f7f2e6')); prop.add(sph(.085, 10, 8), f(0, 1.98, .28), C('#f3d2b0')); prop.add(new THREE.TorusGeometry(.13, .012, 5, 16), f(0, 2.04, .25), C('#e8c35a')); box(ash, f(0, .98, .2), 1.2, .12, .44, '#e3d2ac', .03); for (let i = 0; i < 9; i++) prop.add(sph(.06, 6, 5), f(-.4 + i * .1, 1.12 + (i % 2) * .05, .3), C(pick(['#e2486a', '#f3c03f', '#ffffff']))); globe.add(cyl(.045, .045, .12, 8), f(.36, 1.45, .3), C('#ffd9a0')); }
  // mur de soutien sous le bout de Via Indipendenza
  rub.add(new THREE.BoxGeometry(6.2, 6, .4, 6, 5, 1), M4(-.5, -4.06, -121.12), C('#d6bf94')); box(ash, M4(-.5, -1.05, -121.12), 6.3, .12, .55, '#eadcbc', .03);
  // le grand mur du palais : fenêtres à l'étage, bandeau de pierre, gouttière
  { const f = frame(29.8, y, -92.4, Math.PI / 2); for (const u of [-2.9, 2.9]) { louvre(f, u, 4.35, .95, 1.5, '#6b5a4c'); box(ash, f(u, 4.24, .12), 1.35, .12, .3, '#eadcbc', .03); box(ash, f(u, 6.0, .1), 1.4, .16, .26, '#eadcbc', .03); } louvre(f, 2.9, 1.1, .8, 1.15, '#6b5a4c'); box(ash, f(2.9, 1, .12), 1.15, .11, .28, '#eadcbc', .03); box(ash, f(0, 3.7, .07), 9.2, .16, .16, '#e3d2ac', .02); pipe(f, -4.3, 0, 8.6, '#b98f78'); }
  // le dos de la dernière maison de Via Indipendenza, qu'on voit d'ici : volets, appuis et gouttière au lieu d'un mur nu
  { const f = frame(9.7, 0, -115.9, Math.PI / 2); for (const [u, Y] of [[-1.55, .5], [1.45, .5], [1.45, -3.1]]) { louvre(f, u, Y, .9, 1.45, '#3f6f5c'); box(ash, f(u, Y - .1, .1), 1.3, .12, .28, '#eadcbc', .03); } louvre(f, -1.55, -2.8, .7, .9, '#3f6f5c'); pipe(f, 2.9, -7, 10, '#b98f78'); }
  // figuiers de Barbarie sous le muret, côté campagne
  const pad = (x, Y, z, k, ry) => { const c = pick(['#7f9f5c', '#8bab64', '#739455']); const add = (u, v, r, w, t) => prop.add(sph(1, 9, 6), M4(x, Y, z, 0, ry, 0).multiply(M4(u, v, w, 0, 0, t, r * .72, r, r * .16)), C(c)); add(0, .5 * k, .55 * k, 0, 0); add(-.42 * k, 1.25 * k, .44 * k, .05, .45); add(.4 * k, 1.3 * k, .46 * k, -.05, -.4); add(.05 * k, 1.5 * k, .4 * k, .12, .05); for (const [u, v] of [[-.72, 1.66], [-.5, 1.74], [.66, 1.74], [.45, 1.82], [.1, 1.95]]) prop.add(sph(.09 * k, 6, 5), M4(x, Y, z, 0, ry, 0).multiply(M4(u * k, v * k, .05)), C('#d9663c')); };
  for (const [x, z, k, r] of [[31.8, -99, 1.25, .3], [33.1, -99.5, 1, -.4], [38.9, -99.1, 1.3, .2], [42.3, -95.6, 1.2, 1.4], [42.2, -89.5, 1.35, 1.8]]) pad(x, 1.05, z, k, r);
  // l'étroit passage à gauche de l'église : un petit jardin derrière un muret, au lieu du vide
  { rub.add(new THREE.BoxGeometry(2.7, 1.5, .34, 3, 2, 1), M4(3.95, 2.95, -88.25), C('#d6bf94')); box(ash, M4(3.95, 3.74, -88.25), 2.8, .1, .46, '#eadcbc', .03); box(prop, M4(3.95, 2.7, -93), 2.6, .9, 9.2, '#8a7454', 0); rub.add(new THREE.BoxGeometry(.34, 2.9, 9.5, 1, 3, 9), M4(2.66, 1.8, -92.9), C('#d6bf94')); box(ash, M4(2.66, 3.29, -92.9), .46, .1, 9.6, '#eadcbc', .03); rub.add(new THREE.BoxGeometry(2.7, 2.9, .34, 3, 3, 1), M4(3.95, 1.8, -97.6), C('#d6bf94')); box(ash, M4(3.95, 3.29, -97.6), 2.8, .1, .46, '#eadcbc', .03); const l = [[3.2, -89, 1.5], [4.4, -89.1, 1.7], [3.7, -90.2, 1.9], [4.5, -91.4, 1.7], [3.3, -92.2, 1.7], [4.1, -93.8, 1.9]], m = new THREE.InstancedMesh(fl, matRound, l.length); l.forEach(([x, z, s], i) => m.setMatrixAt(i, M4(x, 3.1, z, 0, i * 2, 0, s))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); for (let i = 0; i < 12; i++) prop.add(sph(.07, 6, 5), M4(rnd(3, 4.7), rnd(3.7, 4.1), rnd(-89.1, -88.55)), C(pick(['#e2486a', '#f3c03f', '#ffffff']))); }
}

// ───────── Les maisons en contrebas, juste derrière la rambarde est de la place : vraies façades, tournées vers nous (nord et ouest)
export function buildVicini(K) {
  const { THREE, C, M4, rnd, pick, box, rod, frame, wp, wire, ash, rub, prop, cloth, sph, cyl, house, louvre, win, balcony, doorW, pipe, antenna, tank, lantern, foliage, matRound, scene } = K, pots = [];
  // x, façade nord, largeur, profondeur, hauteur, sol, couleur, toit, éléments du nord, éléments de l'ouest (l volet, w fenêtre, b balcon)
  const L = [
    [37.4, -43.6, 7, 8, 6.2, 1, '#e3c08c', 'tile', [['d', -1.9, 0, 1.15, 2.2, '#5b3b2a', { stone: true, arch: true }], ['l', 1.5, .95, .95, 1.3, '#4f7a63'], ['b', -1.3, 3, 2.9, .85, { iron: '#54463f', pots: 3 }], ['l', -1.3, 3, 1.05, 2.05, '#4f7a63'], ['l', 1.9, 3.55, .95, 1.3, '#4f7a63']], [['l', -2.2, 3.5, .95, 1.3, '#4f7a63'], ['w', .4, 3.7, .8, 1], ['l', 2.5, 3.5, .95, 1.3, '#4f7a63'], ['l', -1.2, .9, .9, 1.2, '#4f7a63']]],
    [44.5, -42.4, 6.6, 7.4, 5.8, -.7, '#ecdcba', 'flat', [['d', 1.7, 0, 1.1, 2.1, '#8d4a34', { stone: true }], ['w', -1.4, 1, .9, 1.1], ['b', .3, 2.95, 3.4, .85, { iron: '#3f4a48', wash: true }], ['l', -.6, 2.95, 1.05, 2, '#7a5236'], ['l', 2, 3.5, .9, 1.25, '#7a5236']], [['l', -1.6, 3.6, .9, 1.2, '#7a5236'], ['w', 1.6, 3.7, .8, 1]]],
    [51.2, -43.2, 6, 7, 3.5, -2.2, '#dfb796', 'tile', [['d', -1.4, 0, 1.1, 2.1, '#4f7a63', { stone: true, arch: true }], ['l', 1.2, .9, .95, 1.25, '#5b3b2a']], [['l', 0, 1, .9, 1.2, '#5b3b2a']]],
    [39.4, -33.4, 7.4, 8, 8.8, 1, '#dcc094', 'tile', [['l', -2.2, 6.1, .95, 1.35, '#6b4530'], ['b', .8, 5.7, 3, .85, { iron: '#54463f', pots: 4 }], ['l', .8, 5.7, 1.05, 2.05, '#6b4530'], ['l', 2.9, 6.2, .8, 1.2, '#6b4530']], [['l', -2.4, 6.1, .95, 1.35, '#6b4530'], ['l', .2, 6.1, .95, 1.35, '#6b4530'], ['l', 2.7, 6.1, .95, 1.35, '#6b4530'], ['l', -2.4, 3.2, .95, 1.35, '#6b4530'], ['w', 1.6, 3.3, .8, 1]]],
    [47.3, -33, 7, 7.6, 8, -.7, '#e6cf9f', 'flat', [['l', -1.9, 5.7, .95, 1.3, '#3f6a58'], ['l', .2, 5.7, .95, 1.3, '#3f6a58'], ['w', 2.3, 5.9, .8, 1]], [['l', -1.4, 5.7, .9, 1.3, '#3f6a58'], ['l', 1.7, 5.7, .9, 1.3, '#3f6a58']]],
    [55, -33.6, 6.6, 7.4, 6.4, -2.2, '#e0b7a2', 'tile', [['b', -1, 3.2, 2.7, .85, { iron: '#8b8780' }], ['l', -1, 3.2, 1.05, 2, '#8d4a34'], ['l', 1.9, 3.8, .9, 1.25, '#8d4a34']], [['l', 0, 3.7, .9, 1.25, '#8d4a34']]]];
  const F = { l: louvre, w: win, b: balcony, d: doorW };
  L.forEach(([x, z, w, d, h, y, col, roof, n, o], i) => {
    house({ face: 2, x, z, w, d, h, y, col, roof, plinth: 'ash', ph: .8, peel: i % 2 ? 1 : 2, it: n });
    const at = frame(x, y, z, Math.PI), ow = frame(x - w / 2, y, z + d / 2, -Math.PI / 2); for (const [k, ...a] of o) F[k](ow, ...a); pipe(at, w / 2 - .16, -.1, h, pick(['#c98f78', '#e9e3d6', '#a9a49a']));
    box(ash, ow(0, -.1, .03), d, 1.8, .1, '#cbb590', 0); if (i % 2) tank(x + 1.2, y + h, z + d * .6, '#a9b4b8'); antenna(x - w * .22, y + h + (roof === 'tile' ? 1 : 0), z + d * .55, 1.9, i);
    // soubassement de moellons, et devant la porte une petite terrasse pavée
    const T = i < 3 ? 3.4 : 0; rub.add(new THREE.BoxGeometry(w + .3, 9, d + T, 7, 7, 7), M4(x, y - 4.55, z + (d - T) / 2), C('#cdb58a')); if (!T) return;
    box(ash, M4(x, y - .02, z - T / 2), w + .4, .1, T + .1, '#dccba6', .03); const e = z - T + .16; rub.add(new THREE.BoxGeometry(w + .3, .55, .28, 6, 1, 1), M4(x, y + .3, e), C('#d6bf94')); box(ash, M4(x, y + .6, e), w + .4, .08, .38, '#eadcbc', .02);
    for (const u of [-.4, .12, .42]) pots.push([x + w * u, y, z - rnd(.45, .7), rnd(.7, 1.05)]);
  });
  // chaises, linge entre deux maisons, lanterne
  for (const [x, z, r, c] of [[35.6, -45.4, .5, '#4f7fae'], [36.7, -45.6, -.4, '#4f7fae']]) { const a = frame(x, 1.03, z, r); box(prop, a(0, .44, 0), .44, .05, .42, c, .01); box(prop, a(0, .74, -.2), .44, .5, .04, c, .01); for (const i of [-.18, .18]) for (const j of [-.17, .17]) rod(prop, wp(a, i, 0, j), wp(a, i, .44, j), .018, c); }
  lantern(frame(37.6, 1, -43.6, Math.PI), .3, 2.65); wire([41, 6.1, -45], [41.4, 5, -34], .5, .014, '#4a4644'); for (let i = 0; i < 5; i++) box(cloth, M4(34.6 + i * .62, 2.25, -46.4, 0, rnd(-.08, .08)), .46, .62, .02, pick(['#f7f3ea', '#d8506a', '#6fa8d0', '#f3cf6a']), 0); for (const x of [34.2, 37.6]) rod(prop, [x, 1, -46.4], [x, 2.62, -46.4], .025, '#6b5a48'); rod(prop, [34.2, 2.58, -46.4], [37.6, 2.58, -46.4], .008, '#4a4644');
  const [fl] = foliage([[0, .3, 0, .4], [.26, .24, .1, .28], [-.22, .26, -.12, .3], [0, .6, 0, .26]], '#6f9a48', { density: 120, size: .22 }), m = new THREE.InstancedMesh(fl, matRound, pots.length);
  pots.forEach(([x, y, z, s], i) => { m.setMatrixAt(i, M4(x, y + .45 * s, z, 0, i * 1.9, 0, s)); prop.add(cyl(.3 * s, .2 * s, .46 * s, 10), M4(x, y + .25 * s, z), C('#c56a42')); for (let k = 0; k < 7; k++) prop.add(sph(.05, 5, 4), M4(x + rnd(-.3, .3), y + rnd(.75, 1.15) * s, z + rnd(-.3, .3)), C(pick(['#e2486a', '#f3c03f', '#ffffff']))); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m);
  // pied du palais de la place, qui touche maintenant la pente
  rub.add(new THREE.BoxGeometry(15.9, 8, 24.9, 10, 6, 14), M4(41, -4.9, -72), C('#c9b083'));
}
