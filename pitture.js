// Les fresques du mur de faïence, peintes comme les carreaux du sol des duels : aplats, un seul trait bleu, peu de couleurs.
// Santo, 30 décembre 2026 : pas de visage sur les objets, des formes justes, rien d'enfantin. 31 décembre : pas trop de détail non plus, sinon le mur et le sol ont l'air de deux choses différentes quand les carreaux se posent.
// Le motif du sol, partagé avec carreaux.js : le mur porte exactement le même autour du médaillon. Ne pas le changer (Santo). x, y, T : coin et côté du carreau
export const motif = (g, x, y, T, boss) => { const a = boss ? '#bf6f5c' : '#5377b0', b = boss ? '#5377b0' : '#d07a66', BL = '#efe0c6'; g.save(); g.translate(x, y); g.scale(T / 256, T / 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); g.fillStyle = BL; g.fillRect(0, 0, 256, 256); for (const x of [0, 256]) for (const y of [0, 256]) for (const [R, c] of [[104, a], [88, BL], [76, a], [40, BL], [24, b]]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); } fiore(g, 128, 128, 1, a, b, BL); g.restore(); };
const fiore = (g, x, y, k, a, b, BL) => { g.save(); g.translate(x, y); g.scale(k, k); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = i % 2 ? a : b; g.beginPath(); g.ellipse(0, -32, 11, 25, 0, 0, 7); g.fill(); } g.fillStyle = BL; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.restore(); };
export default function pitture(g) {
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, h1 = (i, k = 0) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  // Les couleurs du sol, et trois tons doux de plus : ocre, olive, ciel. CS : le trait
  const CS = '#2f4d86', CB = '#5377b0', CP = '#b4c6de', BL = '#efe0c6', CL = '#d07a66', CK = '#e6b59f', OC = '#dcae66', VE = '#6f8f68', VP = '#a3b58a';
  const lerp = (a, b, t) => a + (b - a) * t;
  // Courbe souple qui passe par les points
  const courbe = (p, ferme, n = 9) => { const o = [], L = p.length, q = i => ferme ? p[(i + L) % L] : p[Math.max(0, Math.min(L - 1, i))]; for (let i = 0; i < (ferme ? L : L - 1); i++) { const a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v))); } } if (!ferme) o.push(p[L - 1]); return o; };
  const trace = l => { g.beginPath(); l.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); };
  // Coup de pinceau : épais au milieu, fin aux bouts (f = 0 : bouts pleins)
  const pin = (p, w, c = CB, f = 1) => { const l = courbe(p, false, 8), n = l.length - 1; if (n < 1) return; const A = [], B = []; for (let i = 0; i <= n; i++) { const a = l[Math.max(0, i - 1)], b = l[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / n, k = w / 2 * (f ? .22 + .78 * Math.pow(sin(Math.min(1, u * .92 + .06) * PI), .6) : 1) * (.93 + .14 * h1(i, w)); A.push([l[i][0] - (b[1] - a[1]) / d * k, l[i][1] + (b[0] - a[0]) / d * k]); B.unshift([l[i][0] + (b[1] - a[1]) / d * k, l[i][1] - (b[0] - a[0]) / d * k]); } trace(A.concat(B)); g.closePath(); g.fillStyle = c; g.fill(); };
  const forme = (p, c, trait = 0, ct = CB, doux = true) => { const l = doux ? courbe(p, true) : p; trace(l); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (trait) { g.lineWidth = trait; g.strokeStyle = ct; g.stroke(); } };
  const rond = (x, y, a, c, b = a, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }, anneau = (x, y, r, w, c, ry = r) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.stroke(); };
  const dans = (p, f, doux = true) => { g.save(); trace(doux ? courbe(p, true) : p); g.closePath(); g.clip(); f(); g.restore(); }, voile = (a, f) => { g.save(); g.globalAlpha *= a; f(); g.restore(); };
  const degrade = (x0, y0, x1, y1, ...s) => { const d = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([k, c]) => d.addColorStop(k, c)); return d; }, halo = (x, y, r, ...s) => { const d = g.createRadialGradient(x, y, 0, x, y, r); s.forEach(([k, c]) => d.addColorStop(k, c)); return d; };

  // ── Scènes, dans un médaillon centré en 0,0 (demi-axes a et b). Aplats, une ombre par objet, trait régulier
  const TR = 5, fond = c => { g.fillStyle = c; g.fillRect(-900, -900, 1800, 1800); };
  // rangées d'écailles : les mêmes ronds que les coins des carreaux
  const onde = (y0, pas = 84) => { for (let r = 0, y = y0; y < 520; y += pas * .36, r++) for (let x = -11 * pas + (r % 2) * pas / 2; x < 11 * pas; x += pas) for (const [k, c] of [[.5, CB], [.42, BL], [.35, CB], [.17, BL]]) rond(x, y + pas * .5, pas * k, c); };
  const feuille = (x, y, l, t, c) => { const u = cos(t), v = sin(t), w = l * .2; forme([[x, y], [x + u * l * .5 - v * w, y + v * l * .5 + u * w], [x + u * l, y + v * l], [x + u * l * .5 + v * w, y + v * l * .5 - u * w]], c, 2.6, CS); };
  const SC = {
    // Le temple de la Concorde au soleil levant
    soleil() { fond(CP); const Y = -84;
      for (let i = 0; i < 16; i++) { g.save(); g.translate(0, Y); g.rotate(i / 16 * 2 * PI); const l = i % 2 ? 158 : 200; forme([[-19, -90], [0, -l], [19, -90]], i % 2 ? CL : OC, TR, CS, false); g.restore(); }
      rond(0, Y, 104, CS); rond(0, Y, 99, OC); rond(0, Y, 82, BL); anneau(0, Y, 72, 5, CB); fiore(g, 0, Y, 1.02, CB, CL, BL);
      g.fillStyle = CB; g.fillRect(-900, 62, 1800, 120); g.fillStyle = CS; g.fillRect(-900, 60, 1800, TR); for (const [x, y, l] of [[-236, 84, 50], [-206, 108, 40], [176, 80, 56], [214, 104, 44], [-330, 98, 46], [300, 90, 50]]) pin([[x, y], [x + l / 2, y - 6], [x + l, y]], 6, BL);
      const C = [[-900, 170], [-420, 146], [-230, 132], [-90, 150], [90, 150], [230, 130], [420, 146], [900, 170], [900, 900], [-900, 900]]; forme(C, VP, TR, CS); dans(C, () => { rond(0, 470, 900, VE, 238); });
      for (const [x, y, k] of [[-206, 146, 1], [212, 144, 1.1]]) { pin([[x, y + 34 * k], [x + 3, y]], 10 * k, CS, 0); forme([[x - 40 * k, y - 8 * k], [x - 26 * k, y - 34 * k], [x, y - 44 * k], [x + 28 * k, y - 32 * k], [x + 40 * k, y - 6 * k], [x, y + 8 * k]], VE, TR, CS); }
      // six colonnes, un fronton, trois marches
      for (let i = 0; i < 3; i++) { g.fillStyle = BL; g.strokeStyle = CS; g.lineWidth = 4; g.beginPath(); g.rect(-150 - i * 12, 168 + i * 14, 300 + i * 24, 14); g.fill(); g.stroke(); } g.fillStyle = CS; g.fillRect(-134, 50, 268, 118);
      for (let i = 0; i < 6; i++) { const x = -122 + i * 48.8, p = [[x - 12, 58], [x + 12, 58], [x + 15, 168], [x - 15, 168]]; forme(p, BL, 0, CS, false); dans(p, () => { g.fillStyle = CK; g.fillRect(x + 4, 40, 20, 140); }, false); forme(p, null, 4, CS, false); g.fillStyle = BL; g.beginPath(); g.rect(x - 19, 48, 38, 11); g.fill(); g.stroke(); }
      g.fillStyle = BL; g.beginPath(); g.rect(-148, 18, 296, 30); g.fill(); g.lineWidth = TR; g.stroke(); for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? CL : CB; g.fillRect(-137 + i * 25.4, 25, 14, 16); } forme([[-162, 18], [0, -44], [162, 18]], BL, TR, CS, false); forme([[-104, 9], [0, -30], [104, 9]], CK, 4, CS, false); },

    // Le denti, roi des poissons du pêcheur
    tanu(a, b) { fond(BL); for (const [x, y] of [[-150, -150], [60, -178], [150, -120], [-40, -214], [-60, 130], [120, 116], [-230, -70], [230, -40]]) pin([[x - 30, y], [x - 12, y - 9], [x + 10, y], [x + 30, y - 8]], 6, CP); onde(Math.min(b * .5, 160));
      g.save(); g.rotate(-.09); g.translate(-8, -8);
      const nage = (p, n, u0, u1) => { forme(p, CL); dans(p, () => { for (let i = 0; i <= n; i++) { const t = i / n; pin([[lerp(u0[0], u0[2], t), lerp(u0[1], u0[3], t)], [lerp(u1[0], u1[2], t), lerp(u1[1], u1[3], t)]], 4.5, CK, 0); } }); forme(p, null, TR, CS); };
      nage([[150, -4], [196, -42], [250, -92], [240, -40], [224, 0], [240, 42], [252, 92], [196, 44]], 6, [158, -8, 158, 12], [262, -96, 262, 100]); nage([[-92, -88], [-70, -128], [-30, -142], [30, -132], [92, -98], [138, -46], [110, -34], [0, -90]], 8, [-84, -70, 128, -30], [-92, -150, 160, -80]); nage([[36, 84], [52, 122], [98, 108], [130, 60], [120, 34]], 4, [44, 76, 124, 34], [54, 134, 140, 78]);
      const c = [[-222, 14], [-204, -22], [-168, -62], [-112, -92], [-40, -102], [40, -88], [108, -52], [158, -18], [172, 0], [158, 18], [108, 50], [40, 82], [-40, 98], [-112, 90], [-172, 60], [-206, 34]]; forme(c, BL);
      dans(c, () => { forme([[-240, -120], [240, -120], [200, 6], [100, 14], [0, 30], [-100, 34], [-240, 14]], CB); for (let l = 0; l < 4; l++) for (let i = 0; i < 8; i++) { const x = -78 + i * 30 + (l & 1) * 15, y = -64 + l * 27; g.lineWidth = 4.5; g.strokeStyle = l < 3 ? CP : CB; g.beginPath(); g.arc(x, y * (1 - Math.max(0, x) / 260), 13, -1.2, 1.2); g.stroke(); }
        const T = [[-250, -130], [-112, -110], [-96, -48], [-92, 0], [-100, 50], [-120, 110], [-250, 110]]; forme(T, CP, TR, CS); }); forme(c, null, 6.5, CS); nage([[-92, 18], [-60, 6], [-18, 26], [4, 56], [-34, 58], [-76, 42]], 3, [-92, 16, -88, 34], [10, 14, -6, 76]);
      rond(-164, -20, 18, CS); rond(-164, -20, 13, BL); rond(-164, -20, 7, CS); pin([[-220, 15], [-202, 17], [-184, 24]], 6, CS); g.restore(); },

    // Trinacria : la Gorgone ailée, trois jambes en course, trois épis
    trinacria() { g.scale(.93, .93); fond(CK); for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * 2 * PI); g.fillStyle = BL; g.beginPath(); g.moveTo(0, 0); g.lineTo(-900 * .0655, -900); g.lineTo(900 * .0655, -900); g.fill(); g.restore(); } rond(0, 0, 236, CB); rond(0, 0, 226, BL);
      const tour = f => { for (let k = 0; k < 3; k++) { g.save(); g.rotate(k * 2 * PI / 3); f(k); g.restore(); } };
      tour(() => { g.rotate(1.12); pin([[0, -44], [4, -110], [0, -196]], 7, VE); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) feuille(0, -118 - i * 20, 29, -PI / 2 + q * .62, OC); feuille(0, -188, 32, -PI / 2, OC); });
      const J = [[-46, 6], [-51, -40], [-50, -92], [-45, -138], [-37, -168], [-20, -187], [4, -191], [28, -185], [62, -176], [96, -168], [113, -167], [121, -178], [127, -198], [135, -218], [146, -227], [157, -221], [158, -204], [156, -184], [158, -164], [158, -147], [148, -139], [134, -142], [116, -146], [92, -136], [64, -124], [38, -124], [20, -134], [18, -112], [26, -64], [36, 6]];
      tour(() => { forme(J, '#f0cda8'); dans(J, () => { forme([[8, 20], [2, -60], [0, -118], [14, -146], [60, -142], [110, -156], [170, -150], [170, -120], [60, -100], [60, 20]], CK); }); pin([[-32, -160], [-20, -152], [-6, -158]], 4, CL); forme(J, null, TR, CS); });
      for (const q of [-1, 1]) { g.save(); g.scale(q, 1); for (const [n, l0, l1, t0, t1, c, w] of [[5, 120, 80, -.6, .5, CB, 17], [4, 76, 54, -.5, .4, BL, 15]]) for (let i = n - 1; i >= 0; i--) { const l = lerp(l0, l1, i / (n - 1)); g.save(); g.translate(38, -14 + i * 5); g.rotate(lerp(t0, t1, i / (n - 1))); forme([[0, -w * .5], [l * .6, -w * .62], [l, 0], [l * .5, w * .55], [0, w * .4]], c, 4, CS); g.restore(); } g.restore(); }
      for (let i = 0; i < 11; i++) { const t = -PI * 1.12 + i / 10 * PI * 1.24, x = cos(t) * 42, y = -6 + sin(t) * 48; rond(x, y, 15, CS); rond(x, y, 7.5, i % 2 ? VE : CB); }
      const V = [[-33, -22], [-34, 4], [-27, 28], [-12, 46], [0, 50], [12, 46], [27, 28], [34, 4], [33, -22], [20, -40], [0, -45], [-20, -40]]; forme(V, '#f0cda8'); dans(V, () => { forme([[14, -60], [22, 0], [8, 60], [60, 60], [60, -60]], CK); }); forme(V, null, TR, CS);
      for (const q of [-1, 1]) { rond(q * 15, -5, 4.4, CS, 5); pin([[q * 5, -7], [q * 15, -14], [q * 26, -6]], 4, CS); pin([[q * 5, -19], [q * 15, -25], [q * 27, -18]], 4, CS); } pin([[-3, -12], [-5, 12], [3, 15]], 3.2, CS); pin([[-12, 29], [0, 32], [12, 29]], 6, CL); },

    // L'olivier de mille ans
    ninu() { fond(CK); rond(104, 78, 78, CS); rond(104, 78, 73, OC); rond(104, 78, 56, BL); for (const [x, y, l] of [[-250, 20, 120], [-230, 62, 80], [190, -10, 110], [-330, -40, 90], [260, 40, 90]]) pin([[x, y], [x + l / 2, y - 9], [x + l, y]], 8, BL);
      const C = [[-900, 170], [-360, 142], [-150, 126], [0, 134], [150, 124], [360, 146], [900, 170], [900, 900], [-900, 900]]; forme(C, VP, TR, CS); dans(C, () => { rond(0, 500, 900, VE, 300); }); for (const [x, y] of [[-190, 176], [-128, 214], [150, 184], [196, 218], [60, 226], [-40, 232]]) for (const q of [-1, 0, 1]) pin([[x, y + 14], [x + q * 9, y - 4]], 5, CS);
      const T = [[-98, 190], [-64, 168], [-54, 128], [-66, 84], [-50, 40], [-72, -2], [-116, -44], [-96, -56], [-50, -22], [-26, -64], [-8, -66], [-4, -16], [26, -50], [88, -76], [96, -60], [48, -10], [40, 30], [58, 76], [44, 122], [62, 162], [102, 190], [40, 186], [0, 196], [-46, 186]]; forme(T, '#cf9f74'); dans(T, () => { forme([[20, 220], [6, 150], [24, 90], [4, 30], [40, -30], [120, -90], [160, 220]], '#a9745a'); for (const x of [-34, -10, 16]) pin([[x * 1.6, 194], [x + 6, 130], [x - 10, 70], [x + 6, 10], [x * 1.4, -40]], 6, CS); }); forme(T, null, TR + 1, CS);
      const M = [[-122, -80, 72], [122, -84, 72], [-58, -130, 82], [48, -134, 84], [-4, -84, 74], [0, -180, 58]]; for (const [x, y, r] of M) rond(x, y, r + TR, CS, r * .8 + TR); for (const [x, y, r] of M) rond(x, y, r, VE, r * .8);
      let n = 0; for (const [x, y, r] of M) for (let i = 0; i < 11; i++, n++) { const t = i * 2.4, d = Math.sqrt((i + .5) / 11) * r * .86, u = x + cos(t) * d, v = y + sin(t) * d * .78; feuille(u - 15, v + 7, 38, -.5 + (h1(n, 5) - .5) * 1.5, (n % 5) ? VP : BL); } for (const [x, y] of [[-140, -66], [-84, -150], [-34, -104], [30, -166], [78, -112], [140, -72], [6, -62], [-10, -206]]) { rond(x, y, 11, CS, 14); rond(x, y, 7, CL, 10); } },
  };

  // ── Le mur entier : le motif du sol, aux couleurs inversées sur le bord, puis le médaillon et son cadre
  // w, h : taille du dessin ; co : carreaux par rangée ; dy : départ de la première rangée, en carreaux ; boss : le sol qui suivra
  return (n, w, h, co, dy, boss = n === 'ninu') => { const T = w / co, X = w / 2, Y = h * .47, haut = h > w; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round'; g.fillStyle = BL; g.fillRect(0, 0, w, h);
    const li = Math.ceil(h / T) + 2; for (let l = 0; l < li; l++) for (let c = 0; c < co; c++) motif(g, c * T, (l + dy) * T, T, boss);
    let a = haut ? w * .425 : 0, b = haut ? Math.min(h * .37, a * 1.32) : h * .37; if (!haut) a = Math.min(w * .4, b * 1.32); const s = Math.min(a, b) / 262, A = a / s, Bb = b / s; g.save(); g.translate(X, Y); g.scale(s, s);
    const ell = (k, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, A + k, Bb + k, 0, 0, 7); g.fill(); }, c1 = boss ? '#bf6f5c' : CB, c2 = boss ? CB : CL;
    ell(40, BL); ell(30, c1); const N = 2 * Math.round((A + Bb) * PI / 92); for (let i = 0; i < N; i++) { const t = i / N * 2 * PI; rond(cos(t) * (A + 16), sin(t) * (Bb + 16), i % 2 ? 5 : 8.5, BL); if (i % 2 === 0) rond(cos(t) * (A + 16), sin(t) * (Bb + 16), 4, c2); } ell(3, BL);
    g.beginPath(); g.ellipse(0, 0, A - 5, Bb - 5, 0, 0, 7); g.clip(); SC[n in SC ? n : 'soleil'](A, Bb); g.restore(); anneau(X, Y, a - 5 * s, 5 * s, CS, b - 5 * s); };
}
