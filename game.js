const fail = m => { const d = document.createElement('div'); d.id = 'err'; d.className = 'gl'; d.textContent = m; document.getElementById('stage').append(d); };
let THREE; try { THREE = await import('./vendor/three.module.min.js'); } catch { fail('Le moteur 3D n’a pas pu se charger. Vérifie ta connexion, puis rouvre la page.'); throw 0; }
const { default: personnages } = await import('./personnages.js'), GENS = personnages(THREE), { buildCrispi, buildCrollo, buildOcra, slopeCrispi, CZ, CX } = await import('./crispi.js'), { buildEntrata, buildSlargo, FINE, GEMMA, SLARGO } = await import('./entrata.js'), { buildCampagna, buildBelvedere, buildVicini, BELV, VUES } = await import('./campagna.js'), { OX, OZ, CASA_REG, CASA_KEYS, ROOMS, DOOR_IN, DOOR_OUT, PASSAGES, flyCurtain, casaWalls, buildCasa } = await import('./casa.js'), { makePerson: newPerson, animPerson, setFace, seated, detail } = GENS, { default: orchestre } = await import('./musique.js');
const musiques = orchestre(), CH = { muet: false, scene: false, suite: null, parler: null, pas: null, texte: null }; // CH : ce que l'histoire (chapitre.js) change au jeu. muet : avant la radio, rien n'est traduit
const ready = window.__bake ? Promise.resolve() : GENS.load('personnages/vallee.bin'), readyA = window.__bake ? Promise.resolve() : ready.then(() => GENS.load('personnages/aragona.bin')); let aReady = false; readyA.then(() => { aReady = true; }); await ready; // formes des personnages préparées à l'avance ; celles d'Aragona arrivent pendant qu'on joue
await new Promise(r => setTimeout(r, 60)); // laisse l'écran titre s'afficher avant de construire la vallée
// ───────────────────────── 1. Outils : hasard, bruit, géométrie, matières ─────────────────────────
const V3 = THREE.Vector3, C = h => new THREE.Color(h);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
let seed = 7;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const pick = a => a[Math.floor(rnd(a.length))];
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j;
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g);
};
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 5, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 9) * .15;

const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));

// Assemble beaucoup de petites formes en un seul maillage coloré par sommet
class Build {
  constructor(stone = false) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.stone = stone; }
  add(g, m, col, shade) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, base = this.p.length / 3;
    const nm = new THREE.Matrix3().getNormalMatrix(m || (m = M4())), v = new V3(), n = new V3();
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k); const ly = v.y; v.applyMatrix4(m);
      n.fromBufferAttribute(N, k).applyMatrix3(nm).normalize();
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z);
      if (this.stone && !g.keepUV) {
        const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
        if (ay > .6) this.u.push(v.x * .3, v.z * .3); else if (ax > az) this.u.push(v.z * .3, v.y * .3); else this.u.push(v.x * .3, v.y * .3);
      } else this.u.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0);
      const s = shade ? shade(v, n, ly) : 1; this.c.push(col.r * s, col.g * s, col.b * s);
    }
    const flip = m.determinant() < 0;
    if (g.index) for (let k = 0; k < g.index.count; k += 3) { const a = g.index.getX(k), b = g.index.getX(k + 1), c = g.index.getX(k + 2); flip ? this.i.push(base + a, base + c, base + b) : this.i.push(base + a, base + b, base + c); }
    else for (let k = 0; k < P.count; k += 3) flip ? this.i.push(base + k, base + k + 2, base + k + 1) : this.i.push(base + k, base + k + 1, base + k + 2);
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = (a, s) => new THREE.Float32BufferAttribute(a, s);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('color', F(this.c, 3));
    g.setIndex(this.i); return g;
  }
  sliced(mat, s = 48, sx = 0) { // tranches de 48 m partageant les mêmes sommets
    const g = this.geo(), m = new Map(); for (let k = 0; k < this.i.length; k += 3) { const q = Math.floor(this.p[this.i[k] * 3 + 2] / s) + (sx ? 1e3 * Math.floor(this.p[this.i[k] * 3] / sx) : 0); m.has(q) || m.set(q, []); m.get(q).push(this.i[k], this.i[k + 1], this.i[k + 2]); }
    const out = new THREE.Group(); for (const idx of m.values()) { const s2 = new THREE.BufferGeometry(); for (const a in g.attributes) s2.setAttribute(a, g.attributes[a]); s2.setIndex(idx); const bb = new THREE.Box3(), v = new V3(); for (const i of idx) bb.expandByPoint(v.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2])); s2.boundingBox = bb; s2.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(s2, mat); o.castShadow = o.receiveShadow = true; out.add(o); } return out;
  }
  mesh(mat, cast = true, recv = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

// Bloc aux arêtes adoucies : ce qui donne l'aspect « jouet » plutôt que cube brut
// Version légère : 44 triangles, chanfrein et normales fondues
function rbox(w, h, d, b = .06) {
  const H = [w / 2, h / 2, d / 2], P = [], N = [], I = []; b = Math.min(b, w / 2.2, h / 2.2, d / 2.2);
  const id = (s, a) => ((s[0] > 0 ? 4 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 1 : 0)) * 3 + a, tri = (a, b2, c) => {
    const v = [a, b2, c].map(k => new V3(P[k * 3], P[k * 3 + 1], P[k * 3 + 2])), n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])); n.dot(v[0].add(v[1]).add(v[2])) > 0 ? I.push(a, b2, c) : I.push(a, c, b2); };
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) for (let a = 0; a < 3; a++) { const s = [x, y, z], n = new V3(); for (let k = 0; k < 3; k++) { P.push(s[k] * (H[k] - (k === a ? 0 : b))); n.setComponent(k, s[k] * (k === a ? 1 : .22)); } n.normalize(); N.push(n.x, n.y, n.z); }
  for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3, at = (sa, su, sv) => { const s = []; s[a] = sa; s[u] = su; s[v] = sv; return s; };
    for (const s of [-1, 1]) { const q = [at(s, -1, -1), at(s, 1, -1), at(s, 1, 1), at(s, -1, 1)].map(c => id(c, a)); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
    for (const p of [-1, 1]) for (const r of [-1, 1]) { const A = at(-1, p, r), B = at(1, p, r); tri(id(A, u), id(B, u), id(B, v)); tri(id(A, u), id(B, v), id(A, v)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(id([x, y, z], 0), id([x, y, z], 1), id([x, y, z], 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
function rboxHi(w, h, d, b = .06) {
  const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  b = Math.min(b, w / 2.1, h / 2.1, d / 2.1);
  const q = new V3(), e = new V3();
  for (let k = 0; k < P.count; k++) {
    for (let a = 0; a < 3; a++) {
      const t = P.getComponent(k, a), s = Math.sign(t), edge = Math.abs(t) > .9;
      q.setComponent(a, s * (H[a] - b)); e.setComponent(a, edge ? s : 0);
    }
    e.normalize(); P.setXYZ(k, q.x + e.x * b, q.y + e.y * b, q.z + e.z * b); N.setXYZ(k, e.x, e.y, e.z);
  }
  return g;
}
const sph = (r, a = 18, b = 12, ...rest) => new THREE.SphereGeometry(r, a, b, ...rest);
const caps = (r, l, a = 4, b = 12) => new THREE.CapsuleGeometry(r, l, a, b);
const cyl = (rt, rb, h, s = 14, o = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, o);
function rough(g, amt, f = 2.2, sd = 0) { // érosion
  const P = g.attributes.position, v = new V3();
  for (let k = 0; k < P.count; k++) {
    v.fromBufferAttribute(P, k); const q = n => (noise(v.x * f + n + sd, v.y * f + v.z * f * 1.3 + n * 3) - .5) * 2 * amt;
    P.setXYZ(k, v.x + q(1), v.y + q(7), v.z + q(13));
  }
  g.computeVertexNormals(); return g;
}

// ── Uniformes partagés par tous les matériaux
const U = { uT: { value: 0 }, uFocus: { value: new V3() }, uNight: { value: 0 }, uFade: { value: 1 }, uTown: { value: 0 }, uCut: { value: new THREE.Vector4() }, uHole: { value: 0 }, uRue: { value: new THREE.Vector4() } }; // uTown : 1 dans les rues d'une ville ; uCut : maison située entre la caméra et le joueur, effacée seulement en deçà du joueur, jamais devant lui (normale x et z, distance, force)

// Ajoute à une matière : transparence tramée devant le joueur, vent, éclairage nocturne des temples
function patch(mat, o) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform float uT;uniform vec3 uFocus;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 ip=vec4(0.,0.,0.,1.);
        #ifdef USE_INSTANCING
          ip=instanceMatrix*ip;
        #endif
        ${o.wind ? `float hh=max(position.y-${(o.windBase || 0).toFixed(2)},0.);
          float sw=sin(uT*1.7+ip.x*.45+ip.z*.38)+.4*sin(uT*3.9+ip.x+position.x*2.+position.z*1.7);
          transformed.x+=sw*${o.wind.toFixed(3)}*hh; transformed.z+=cos(uT*1.3+ip.z*.5)*${(o.wind * .6).toFixed(3)}*hh;` : ''}
        ${o.push ? `vec2 pd=ip.xz-uFocus.xz; float pl=length(pd); transformed.y*=1.-.55*smoothstep(.75,.1,pl); ` : ''}
        vec4 wp0=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp0=instanceMatrix*wp0;
        #endif
        vWP=(modelMatrix*wp0).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP;uniform float uT,uNight,uFade,uTown;uniform vec3 uFocus;uniform vec4 uCut;uniform float uHole;uniform vec4 uRue;${o.head || ''}
        float bay(vec2 p){vec2 q=mod(floor(p),4.);float a=mod(q.x,2.),b=mod(q.y,2.),c=floor(q.x/2.),d=floor(q.y/2.);
          return (4.*(2.*mod(a+b,2.)+b)+(2.*mod(c+d,2.)+d)+.5)/16.;}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${o.cima ? 'if(uTown>.5&&uFade>.5&&vWP.y>uFocus.y+1.9&&smoothstep(6.,9.,distance(vWP,cameraPosition))<bay(gl_FragCoord.xy))discard;' : ''}
        ${o.fade ? `if(uCut.w>bay(gl_FragCoord.xy)){float cd=dot(vWP.xz,uCut.xy)-uCut.z;vec2 hv=uFocus.xz-cameraPosition.xz;float hl=length(hv);hv/=hl;vec2 fv=vWP.xz-cameraPosition.xz;float la=abs(fv.x*hv.y-fv.y*hv.x);if(dot(fv,hv)<hl-.12-max(0.,la-.7)*.9&&(cd>-.4||cd>-1.7&&vWP.y>uFocus.y+1.7))discard;}bool dv=uTown>.5&&vWP.x>uRue.x&&vWP.x<uRue.y&&vWP.z>uRue.z&&vWP.z<uRue.w;if(uFade>.5&&(uTown<.5||dv)&&smoothstep(mix(1.8,1.6,uTown),mix(4.2,3.6,uTown),distance(vWP,cameraPosition))<bay(gl_FragCoord.xy))discard;${o.wall ? 'if(uTown<.5||dv||uHole>.02)' : ''}{vec3 ab=uFocus+vec3(0.,.9,0.)-cameraPosition;float L=length(ab);ab/=L;vec3 w=vWP-cameraPosition;float t=dot(w,ab);
          if(t<L-.9){float r=length(w-ab*t);float k=dv?smoothstep(.75,1.3,r):${o.leaf ? 'smoothstep(.55,1.7,r)' : o.wall ? '(uTown<.5?smoothstep(.55,1.7,r):smoothstep(.62,1.15,r)+1.-uHole)' : 'smoothstep(mix(.55,.12,uTown),mix(1.7,.5,uTown),r)'}+(1.-uFade);if(k<bay(gl_FragCoord.xy))discard;}}` : ''}`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + (o.leaf ? '\nnormal=normalize(vNormal);' : ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (o.map || ''))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${o.uplight ? `{float hy=max(vWP.y-${'uBase'},0.);float sp=.62+.38*sin(vWP.x*1.35+1.)*sin(vWP.z*1.35);
          totalEmissiveRadiance+=uNight*diffuseColor.rgb*vec3(1.25,.6,.2)*(exp(-hy*.24)*.62*sp+.04);}`.replace('uBase', '0.5') : ''}`);
  };
  mat.customProgramCacheKey = () => JSON.stringify([o.wind, o.windBase, o.push, o.fade, o.wall, o.leaf, o.uplight, o.map]);
  return mat;
}

function canvasTex(w, h, draw, rep = false, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// Tuf calcaire d'Agrigente : grain, coquilles, alvéoles
const [stoneTex, stoneNrm] = (() => {
  const S = 256, H = new Float32Array(S * S), w = (x, y, f) => { // bruit raccordable
    const X = x / S * f, Y = y / S * f, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, q = (m, n) => h2((m % f + f) % f + f, (n % f + f) % f);
    const e = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return lerp(lerp(q(i, j), q(i + 1, j), e), lerp(q(i, j + 1), q(i + 1, j + 1), e), g);
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = w(x, y, 5) * .3 + w(x, y, 14) * .25 + w(x, y * 2, 32) * .25 + w(x, y, 64) * .2;
    const pit = w(x, y, 24); if (pit > .78) v -= (pit - .78) * 1.5; H[y * S + x] = v;
  }
  const mk = f => canvasTex(S, S, g => { const d = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4, [r, G, b] = f(x, y); d.data[o] = r; d.data[o + 1] = G; d.data[o + 2] = b; d.data[o + 3] = 255; } g.putImageData(d, 0, 0); }, true, f.c);
  const at = (x, y) => H[((y + S) % S) * S + (x + S) % S];
  const col = (x, y) => { const v = clamp(.7 + at(x, y) * .46, 0, 1); return [255 * Math.min(1, v * 1.02), 255 * v, 255 * v * .965]; }; col.c = true;
  const nr = (x, y) => { const dx = (at(x - 1, y) - at(x + 1, y)) * 1.8, dy = (at(x, y + 1) - at(x, y - 1)) * 1.8, l = Math.hypot(dx, dy, 1); return [(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255]; }; nr.c = false;
  return [mk(col), mk(nr)];
})();

const MAT = {
  stone: patch(new THREE.MeshStandardMaterial({ map: stoneTex, normalMap: stoneNrm, normalScale: new THREE.Vector2(.8, .8), vertexColors: true, roughness: .86 }), { fade: true, uplight: true }),
  rock: patch(new THREE.MeshStandardMaterial({ map: stoneTex, normalMap: stoneNrm, vertexColors: true, roughness: .9 }), { fade: true }),
  toy: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .52 }),
  prop: patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), { fade: true }),
  plant: patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }), { fade: true }),
};

// ───────────────────────── 2. La vallée ─────────────────────────
// Repère : -z = ouest (vers le haut de l'écran), -x = sud (la mer), +x = nord (la ville sur sa colline).
// L'ordre des monuments suit la vraie Via Sacra d'est en ouest ; les distances sont resserrées pour le jeu.
let AR = false; // vrai quand la scène d'Aragona est affichée
const pathX = z => 3.2 + 2.6 * Math.sin(z * .045 + .6) + 1.1 * Math.sin(z * .11);
const BOUND = { x0: -24.5, x1: 25.5, z0: -186, z1: 88 };

const temples = {
  giunone: { x: -13.5, z: 58, nx: 6, nz: 13, s: 2.2, h: 5, r: .56, y: 4.3, steps: 4 },
  concordia: { x: -12.5, z: -26, nx: 6, nz: 13, s: 2.3, h: 5.3, r: .58, y: .55, steps: 4 },
  ercole: { x: -13, z: -84, nx: 6, nz: 15, s: 2.4, h: 6.6, r: .74, y: .5, steps: 3 },
  dioscuri: { x: -12, z: -160, nx: 6, nz: 11, s: 2.1, h: 5, r: .52, y: .3, steps: 2 },
};
const SH = .3, TR = .42; // hauteur et profondeur d'une marche
for (const t of Object.values(temples)) { t.hw = (t.nx - 1) * t.s / 2 + t.r + .2; t.hd = (t.nz - 1) * t.s / 2 + t.r + .2; t.top = t.y + t.steps * SH; }

function terrain(x, z) {
  if (AR) return groundA(x, z);
  let y = ss(14, 50, z) * 3 + (fbm(x * .07 + 3, z * .07) - .5) * 1.5 * ss(2, 9, Math.abs(x - pathX(z)));
  y += Math.sin(z * .03) * .35;
  for (const t of Object.values(temples)) {
    const d = Math.max(Math.abs(x - t.x) - t.hw - t.steps * TR - .4, Math.abs(z - t.z) - t.hd - t.steps * TR - .4);
    if (d < 6) y = lerp(t.y, y, ss(0, 6, d));
  }
  const S = -x, far = Math.max(0, Math.abs(z + 50) - 160);
  y -= ss(28, 44, S) * 15 + ss(50, 240, S) * 9 + ss(235, 300, S) * 8;            // falaise sud, plaine, rivage
  y -= ss(29, 62, x) * 8;                                                        // pente nord
  y += ss(105, 215, x) * 46 * ss(260, 90, Math.abs(z + 80)) + ss(150, 420, x) * 34; // colline de Girgenti
  y -= ss(0, 70, far) * 9 * ss(90, 20, x) * ss(240, 60, S);
  const w = Math.max(0, -z - 260);
  y += ss(0, 260, w) * 40 * ss(-190, 60, x) * (.55 + fbm(x * .006, z * .006));   // collines à l'ouest
  y += ss(110, 420, z) * 30 * ss(-150, 60, x);
  return y + (Math.abs(x) > 48 ? (fbm(x * .02, z * .02) - .5) * 5 * ss(48, 80, Math.abs(x)) : 0);
}
function ground(x, z) {
  if (AR) return groundA(x, z);
  for (const t of Object.values(temples)) {
    const d = Math.max(Math.abs(x - t.x) - t.hw, Math.abs(z - t.z) - t.hd);
    if (d < (t.steps - 1) * TR) return t.y + (d <= 0 ? t.steps : t.steps - Math.ceil(d / TR)) * SH;
  }
  return terrain(x, z);
}

// ── Obstacles : cercles et rectangles
const solids = [];
const circle = (x, z, r) => solids.push({ x, z, r });
const rect = (x, z, w, d) => solids.push({ x, z, w: w / 2, d: d / 2 });
function collide(p, r) {
  for (const o of AR ? RA_.solids : solids) {
    if (o.r) { const dx = p.x - o.x, dz = p.z - o.z, m = o.r + r, q = dx * dx + dz * dz; if (q < m * m && q > 1e-6) { const l = Math.sqrt(q); p.x = o.x + dx / l * m; p.z = o.z + dz / l * m; } }
    else {
      const cx = clamp(p.x, o.x - o.w, o.x + o.w), cz = clamp(p.z, o.z - o.d, o.z + o.d), dx = p.x - cx, dz = p.z - cz, q = dx * dx + dz * dz;
      if (q > 1e-8) { if (q < r * r) { const l = Math.sqrt(q); p.x = cx + dx / l * r; p.z = cz + dz / l * r; } }
      else { const ex = o.w - Math.abs(p.x - o.x), ez = o.d - Math.abs(p.z - o.z); if (ex < ez) p.x = o.x + Math.sign(p.x - o.x || 1) * (o.w + r); else p.z = o.z + Math.sign(p.z - o.z || 1) * (o.d + r); }
    }
  }
  if (AR) return stayA(p, r);
  p.x = clamp(p.x, BOUND.x0, BOUND.x1); p.z = clamp(p.z, BOUND.z0, BOUND.z1);
}

const scene = new THREE.Scene();
const spots = []; // ombres de contact peintes au sol : [x,z,rx,rz,force]

// ── Pierre
const STONE = ['#e8bd86', '#e2b278', '#eec896', '#d9a970', '#e6b880'].map(C);
const tint = (cols = STONE) => pick(cols).clone().multiplyScalar(rnd(.92, 1.06));
const ao = y0 => (p, n) => (.62 + .38 * ss(0, 1.1, p.y - y0)) * (n.y < -.5 ? .72 : 1);
function columnGeo(h, rb, o = {}) {
  const fl = 20, seg = fl * 3, dr = o.drums || 5, rows = [], sd = o.sd || 0, rt = rb * .78, cut = o.cut || 0;
  for (let i = 0; i < dr; i++) { const a = i / dr, b = (i + 1) / dr; rows.push([a + .004, 1], ...(dr < 3 ? [[(a + b) / 2, 1]] : []), [i < dr - 1 ? b - .006 : 1, 1]); if (i < dr - 1) rows.push([b, .955]); }
  const P = [], uv = [], I = [];
  rows.forEach(([t, k], j) => {
    for (let a = 0; a <= seg; a++) {
      const th = a / seg * Math.PI * 2, f = a % 3 === 0 ? 1 : .94;
      const er = 1 - .07 * Math.max(0, noise(Math.cos(th) * 2 + sd, t * h * 1.4 + Math.sin(th) * 2) - .45) * 2.2 * (1 + (o.worn || 0));
      const r = lerp(rb, rt, t) * (1 + .035 * Math.sin(t * Math.PI)) * k * f * er;
      let y = t * h; if (cut && j >= rows.length - 2) y -= cut * noise(Math.cos(th) * 1.5 + sd, Math.sin(th) * 1.5 + 3);
      P.push(Math.cos(th) * r, y, Math.sin(th) * r); uv.push(a / seg * 2 * Math.PI * rb * .32, y * .3 + sd);
    }
  });
  const w = seg + 1;
  for (let j = 0; j < rows.length - 1; j++) for (let a = 0; a < seg; a++) { const q = j * w + a; I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
  for (const [j, y0, up] of [[rows.length - 1, h - cut * .4, 1], ...(o.caps ? [[0, 0, 0]] : [])]) { const c = P.length / 3; P.push(0, y0, 0); uv.push(0, 0); for (let a = 0; a <= seg; a++) { const q = (j * w + a) * 3; P.push(P[q], P[q + 1], P[q + 2]); uv.push(P[q] * .5, P[q + 2] * .5); if (a) up ? I.push(c + a, c, c + a + 1) : I.push(c, c + a, c + a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < rows.length; j++) { const a = j * w, b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  g.keepUV = true; return g;
}
// Le bas du chapiteau descend de 12 cm autour du fût et se referme dessous : aucun jour possible entre les deux, même si le fût est usé
const echinus = r => new THREE.LatheGeometry([[r * .45, -.12], [r * .79, -.12], [r * .805, -.1], [r * .805, .06], [r * 1.02, .2], [r * 1.24, .36], [r * 1.26, .42]].map(p => new THREE.Vector2(...p)), 28);

// Une colonne. f = fraction encore debout ; cap = chapiteau
function column(B, x, y, z, h, r, f = 1, cap = f === 1, worn = 0) {
  const sd = rnd(90), ch = cap ? h - .72 : h * f, col = tint();
  B.add(columnGeo(ch, r, { sd, worn, drums: Math.max(1, Math.round(5 * f)), cut: f < 1 ? .5 : cap ? 0 : .25 }), M4(x, y, z, 0, rnd(6), 0), col, ao(y));
  if (cap) { B.add(echinus(r), M4(x, y + ch, z), col); B.add(rbox(r * 2.75, .32, r * 2.75, .05), M4(x, y + ch + .57, z), tint(), (p, n) => n.y < -.5 ? .6 : 1); }
  circle(x, z, r * 1.02); spots.push([x, z, r * 1.7, r * 1.7, 0]);
}
function platform(B, t, ruin = 0) {
  for (let i = 0; i < t.steps; i++) {
    const e = (t.steps - 1 - i) * TR, W = t.hw + e, D = t.hd + e, y = t.y + (i + .5) * SH;
    B.add(new THREE.BoxGeometry(W * 2 - .5, SH, D * 2 - .5), M4(t.x, y, t.z), C('#d9b27a'), (p, n) => n.y > .5 ? .9 : .6);
    const row = (len, fn) => { const n = Math.round(len / 1.9); for (let k = 0; k < n; k++) if (rnd() > ruin * .35) fn((k + .5) / n * len - len / 2, len / n); };
    for (const s of [-1, 1]) {
      row(D * 2, (q, l) => B.add(rbox(.62, SH + rnd(-.02, .03), l - .03, .05), M4(t.x + s * (W - .3), y, t.z + q, 0, 0, rnd(-.01, .01)), tint(), ao(t.y - .5)));
      row(W * 2 - 1.2, (q, l) => B.add(rbox(l - .03, SH + rnd(-.02, .03), .62, .05), M4(t.x + q, y, t.z + s * (D - .3)), tint(), ao(t.y - .5)));
    }
  }
  spots.push([t.x, t.z, t.hw + 2.6, t.hd + 2.6, 1]);
}
const eachCol = (t, f) => { for (let i = 0; i < t.nx; i++) for (let j = 0; j < t.nz; j++) if (!i || !j || i === t.nx - 1 || j === t.nz - 1) f(t.x + (i - (t.nx - 1) / 2) * t.s, t.z + (j - (t.nz - 1) / 2) * t.s, i, j); };
// Architrave, frise à triglyphes, corniche, au-dessus d'une travée
function bay(B, ax, az, bx, bz, y, parts = 3, out = [0, 0]) {
  const L = Math.hypot(bx - ax, bz - az), alongZ = Math.abs(bz - az) > Math.abs(bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2, box = (l, h, d, b) => alongZ ? rbox(d, h, l, b) : rbox(l, h, d, b);
  B.add(box(L - .02, .66, .92, .05), M4(mx, y + .33, mz), tint(), (p, n) => n.y < -.5 ? .6 : 1);
  if (parts < 2) return;
  B.add(box(L - .02, .62, .8, .04), M4(mx, y + .98, mz), tint(), (p, n) => .84);
  for (const k of [0, .5]) for (const g of [-.17, 0, .17]) { const q = (k - .5) * L + g + .0; for (const s of [-1, 1]) B.add(alongZ ? new THREE.BoxGeometry(.1, .56, .12) : new THREE.BoxGeometry(.12, .56, .1), M4(mx + (alongZ ? s * .43 : q), y + .98, mz + (alongZ ? q : s * .43)), C('#edc58c')); }
  if (parts < 3) return;
  B.add(box(L + .02, .26, 1.45, .06), M4(mx + out[0] * .12, y + 1.42, mz + out[1] * .12), tint(), (p, n) => n.y < -.5 ? .55 : 1.03);
}
function pediment(B, t, y, s) { // fronton plein et corniches rampantes
  const W = (t.nx - 1) * t.s / 2 + .85, H = 1.75, z = t.z + s * (t.nz - 1) * t.s / 2;
  const sh = new THREE.Shape([[-W + .3, 0], [W - .3, 0], [0, H - .1]].map(p => new THREE.Vector2(...p)));
  B.add(new THREE.ExtrudeGeometry(sh, { depth: .6, bevelEnabled: false }), M4(t.x, y, z - .3), C('#e0ae70'), (p, n) => .92);
  const L = Math.hypot(W, H), a = Math.atan2(H, W), n = 6;
  for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const q = (i + .5) / n; B.add(rbox(L / n + .03, .24, 1.35, .05), M4(t.x + k * W * (1 - q), y + H * q + .08, z, 0, 0, -k * a), tint()); }
}
function rubble(B, x, z, n, spread, mn = .3, mx = .9, cols, solid = true) {
  for (let i = 0; i < n; i++) {
    const X = x + rnd(-spread, spread), Z = z + rnd(-spread, spread), w = rnd(mn, mx) * 1.5, h = rnd(mn, mx), d = rnd(mn, mx) * 1.2; if (Math.abs(X - pathX(Z)) < 2.2) continue;
    B.add(rough(rboxHi(w, h, d, .1), .04, 2, rnd(50)), M4(X, ground(X, Z) + h * .36, Z, rnd(-.15, .15), rnd(6), rnd(-.2, .2)), tint(cols), ao(ground(X, Z) - .3));
    if (solid && w > .6) circle(X, Z, Math.max(w, d) * .48); spots.push([X, Z, w * .9, d * .9, 0]);
  }
}
function drumFallen(B, x, z, r, ry) { const g = columnGeo(r * 1.5, r, { drums: 1, sd: rnd(50), worn: 1, caps: 1 }), y = ground(x, z); B.add(g, M4(x, y + r * .8, z, Math.PI / 2, ry, 0, 1, 1, 1), tint(), ao(y - .3)); circle(x, z, r * 1.05); spots.push([x, z, r * 1.6, r * 1.6, 0]); }

// ── Temple de la Concorde : presque intact, 34 colonnes, deux frontons, cella percée d'arches
(() => {
  const t = temples.concordia, B = new Build(true), y = t.top, Y = y + t.h; platform(B, t);
  eachCol(t, (x, z) => column(B, x, y, z, t.h, t.r));
  const X = (t.nx - 1) * t.s / 2, Z = (t.nz - 1) * t.s / 2;
  for (const s of [-1, 1]) {
    for (let j = 0; j < t.nz - 1; j++) bay(B, t.x + s * X, t.z - Z + j * t.s, t.x + s * X, t.z - Z + (j + 1) * t.s, Y, 3, [s, 0]);
    for (let i = 0; i < t.nx - 1; i++) bay(B, t.x - X + i * t.s, t.z + s * Z, t.x - X + (i + 1) * t.s, t.z + s * Z, Y, 3, [0, s]);
    pediment(B, t, Y + 1.55, s);
  }
  const wx = 3.35, L = 18, H = 4.9, n = 6, pitch = 2.7, aw = 1.4;
  const sh = new THREE.Shape([[-L / 2, 0], [L / 2, 0], [L / 2, H], [-L / 2, H]].map(p => new THREE.Vector2(...p)));
  for (let i = 0; i < n; i++) { const c = (i - (n - 1) / 2) * pitch, h = new THREE.Path(); h.moveTo(c - aw / 2, .02); h.lineTo(c - aw / 2, 2); h.absarc(c, 2, aw / 2, Math.PI, 0, true); h.lineTo(c + aw / 2, .02); sh.holes.push(h); }
  for (const s of [-1, 1]) {
    B.add(new THREE.ExtrudeGeometry(sh, { depth: .55, bevelEnabled: false, curveSegments: 10 }), M4(t.x + s * wx - .275, y, t.z, 0, Math.PI / 2, 0), C('#e2b074'), ao(y - .2));
    for (let i = 0; i <= n; i++) { const a = i ? (i - 1 - (n - 1) / 2) * pitch + aw / 2 : -L / 2, b = i < n ? (i - (n - 1) / 2) * pitch - aw / 2 : L / 2; rect(t.x + s * wx, t.z - (a + b) / 2, .55, b - a); }
    for (const k of [-1, 1]) { B.add(rough(rboxHi(2.4, H, .55, .06), .02), M4(t.x + s * 2.4, y + H / 2, t.z + k * L / 2), tint(), ao(y - .2)); rect(t.x + s * 2.4, t.z + k * L / 2, 2.4, .55); }
  }
  for (const k of [-1, 1]) B.add(rbox(2.8, 1.2, .55, .05), M4(t.x, y + H - .6, t.z + k * L / 2), tint());
  scene.add(B.mesh(MAT.stone));
})();

// ── Temple de Junon : flanc nord debout, colonnes brisées au sud, pierres rougies par l'incendie
(() => {
  const t = temples.giunone, B = new Build(true), y = t.top; platform(B, t, .5);
  const X = (t.nx - 1) * t.s / 2, Z = (t.nz - 1) * t.s / 2, red = ['#d98f63', '#d59a68', '#e0a877'].map(C);
  eachCol(t, (x, z, i, j) => {
    if (i === t.nx - 1) return column(B, x, y, z, t.h, t.r, 1, true, .6);
    if (j === t.nz - 1) return column(B, x, y, z, t.h, t.r, 1, i > 1, 1);
    if (j === 0) return column(B, x, y, z, t.h, t.r, i > 2 ? 1 : [.35, .8, .55][i], i > 2, 1);
    column(B, x, y, z, t.h, t.r, [.9, .3, .72, 1, 1, .45, .85, 1, .25, .6, .95, 1][j] || .5, false, 1);
  });
  for (let j = 0; j < t.nz - 1; j++) bay(B, t.x + X, t.z - Z + j * t.s, t.x + X, t.z - Z + (j + 1) * t.s, y + t.h, j > 7 && j < 11 ? 2 : 1);
  bay(B, t.x + X - t.s, t.z + Z, t.x + X, t.z + Z, y + t.h, 1); bay(B, t.x + X - 2 * t.s, t.z + Z, t.x + X - t.s, t.z + Z, y + t.h, 1);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) for (let v = 0; v < 2; v++) if (v === 0 || rnd() > .5) B.add(rbox(.6, .62, 1.78, .06), M4(t.x + s * 3.1, y + .31 + v * .62, t.z - 7.4 + k * 1.82), tint(red), ao(y - .2));
  for (const s of [-1, 1]) rect(t.x + s * 3.1, t.z, .6, 16.6);
  for (let k = 0; k < 4; k++) B.add(rbox(7, .3, 1, .05), M4(t.x, t.y + .15 + k * .3, t.z + t.hd + 7.4 - k * .55), tint(), ao(t.y - .5)); // l'autel
  rect(t.x, t.z + t.hd + 6.6, 7, 2.8);
  rubble(B, -21, 47, 9, 3); rubble(B, -20.5, 66, 6, 2.5);
  scene.add(B.mesh(MAT.stone));
})();

// ── Temple d'Hercule : huit colonnes relevées, le reste en tambours au sol
(() => {
  const t = temples.ercole, B = new Build(true), y = t.top; platform(B, t, 1);
  eachCol(t, (x, z, i, j) => {
    if (i === 0 && j > 3 && j < 12) return column(B, x, y, z, t.h, t.r, j === 11 ? .82 : 1, j > 4 && j < 10, .8);
    if (h2(i, j) > .42) column(B, x, y, z, t.h, t.r, .08 + h2(j, i) * .17, false, 1.2);
  });
  for (let k = 0; k < 15; k++) { const a = rnd(6), s = pick([-1, 1]); drumFallen(B, t.x + rnd(-5.4, 5.4), t.z + rnd(-15, 15), t.r * rnd(.85, 1), a); }
  for (const [x, z] of [[-3.2, -70], [-3.6, -94], [-22, -92], [-21.5, -76]]) drumFallen(B, x, z, .72, rnd(6));
  rubble(B, -22, -84, 8, 2.6, .4, 1.1); rubble(B, -13, -104.5, 7, 2.4, .4, 1);
  scene.add(B.mesh(MAT.stone));
})();

// ── Champ de Zeus olympien : gradins écroulés et télamon couché (le géant de pierre)
const giant = { x: 13.5, z: -124 };
(() => {
  const B = new Build(true), cols = ['#e3bd86', '#d9ae74', '#e9c996'].map(C), y = terrain(giant.x, giant.z) + .1;
  const seg = (w, h, d, dx, dy, ry = 0) => B.add(rough(rboxHi(w, h, d, .16), .05, 1.6, rnd(40)), M4(giant.x + dx, y + dy, giant.z, 0, ry, 0).multiply(M4()), tint(cols), ao(y - .3));
  const part = (w, h, l, x, z, ry = 0, up = 0) => B.add(rough(rboxHi(w, h, l, .2), .045, 1.6, rnd(40)), M4(giant.x + x, y + h / 2 + up, giant.z + z, 0, ry, 0), tint(cols), ao(y - .3));
  for (const s of [-1, 1]) { part(.62, .7, 1.3, s * .42, 3.6); part(.7, .8, 1.25, s * .44, 2.3); part(.78, .86, 1, s * .44, 1.15); part(.6, .62, 1.5, s * 1.32, -2.3, s * -.18, .1); part(.5, .55, 1.25, s * .86, -3.35, s * .75, .2); }
  part(1.7, 1, .8, 0, .2); part(1.75, .98, 1.05, 0, -.75); part(2.2, 1.06, 1.15, 0, -1.85); part(.8, .7, .4, 0, -2.6);
  B.add(rough(sph(.62, 16, 12), .06, 2), M4(giant.x, y + .56, giant.z - 3.15, 0, 0, 0, .95, .95, 1.1), cols[0], ao(y - .3));
  B.add(rough(rboxHi(.16, .2, .32, .06), .01), M4(giant.x, y + 1.16, giant.z - 3.1), cols[1]);
  for (const s of [-1, 1]) B.add(sph(.09, 8, 6), M4(giant.x + s * .22, y + 1.08, giant.z - 3.27, 0, 0, 0, 1.3, .5, .8), C('#b98a55'));
  rect(giant.x, giant.z, 2.6, 9);
  for (let k = 0; k < 34; k++) { const X = giant.x + rnd(-8.5, 9.5), Z = giant.z + rnd(-15, 15); if (Math.abs(X - giant.x) < 3 && Math.abs(Z - giant.z) < 6.4 || X - pathX(Z) < 3 || Math.hypot(X - 8.2, Z + 118) < 2.6) continue; const w = rnd(.9, 2), h = rnd(.6, 1.15), d = rnd(.9, 1.5), st = rnd() > .68; const Y = terrain(X, Z), r = pick([0, 0, .3, 1.2]); B.add(rough(rboxHi(w, h, d, .12), .05, 1.4, k), M4(X, Y + h * .42, Z, rnd(-.08, .08), r, rnd(-.12, .12)), tint(cols), ao(Y - .3)); if (st) B.add(rough(rboxHi(w * .8, h * .8, d * .9, .12), .05, 1.4, k + 9), M4(X + .1, Y + h * 1.2, Z, 0, r + .2, .05), tint(cols)); circle(X, Z, Math.max(w, d) * .52); spots.push([X, Z, w, d, 0]); }
  spots.push([giant.x, giant.z, 2.2, 5.4, 1]); scene.add(B.mesh(MAT.stone));
})();

// ── Temple des Dioscures : l'angle de quatre colonnes
(() => {
  const t = temples.dioscuri, B = new Build(true), y = t.top, X = (t.nx - 1) * t.s / 2, Z = (t.nz - 1) * t.s / 2; platform(B, t, 1);
  const cx = t.x + X, cz = t.z + Z, P = [[cx, cz], [cx, cz - t.s], [cx, cz - 2 * t.s], [cx - t.s, cz]];
  for (const [x, z] of P) column(B, x, y, z, t.h, t.r, 1, true, .3);
  bay(B, cx, cz - 2 * t.s, cx, cz - t.s, y + t.h, 3, [1, 0]); bay(B, cx, cz - t.s, cx, cz, y + t.h, 3, [1, 0]); bay(B, cx - t.s, cz, cx, cz, y + t.h, 3, [0, 1]);
  B.add(new THREE.ExtrudeGeometry(new THREE.Shape([[-1.6, 0], [1.3, 0], [-1.6, .95]].map(p => new THREE.Vector2(...p))), { depth: .7, bevelEnabled: false }), M4(cx - .7, y + t.h + 1.55, cz - .35), tint());
  eachCol(t, (x, z, i, j) => { if (!P.some(p => Math.hypot(p[0] - x, p[1] - z) < .1) && h2(i + 3, j) > .55) column(B, x, y, z, t.h, t.r, .08 + h2(j, i) * .1, false, 1); });
  for (let k = 0; k < 6; k++) drumFallen(B, t.x + rnd(-4, 3), t.z + rnd(-9, 7), .5, rnd(6));
  scene.add(B.mesh(MAT.stone));
})();

// ── Mur de défense sud et ses arcosolia, muret nord, tombe de Théron en contrebas
(() => {
  const B = new Build(true), cols = ['#e2b67a', '#d7a869', '#e9c48c'].map(C);
  for (let i = 0; i < 6; i++) {
    const z = 37 - i * 6.2, x = -21.4 + noise(i, 3) * 1.6, w = 5.4, h = rnd(2.6, 3.9), y = terrain(x, z) - .3;
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2 + .1, h * rnd(.7, 1)); s.lineTo(-w * .2, h); s.lineTo(w * .15, h * rnd(.86, .98)); s.lineTo(w * .4, h * rnd(.9, 1.02)); s.lineTo(w / 2, h * rnd(.5, .8)); s.lineTo(w / 2, 0);
    for (const [c, r, b] of i % 3 === 2 ? [[0, .95, .5]] : [[-1.25, .72, .5], [1.15, .78, .4]]) { const p = new THREE.Path(); p.moveTo(c - r, b); p.lineTo(c - r, b + .5); p.absarc(c, b + .5, r, Math.PI, 0, true); p.lineTo(c + r, b); s.holes.push(p); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2, curveSegments: 10 });
    B.add(g, M4(x - .7, y, z, 0, Math.PI / 2, 0), tint(cols), ao(y)); B.add(rough(rboxHi(1, h * .8, w - .4, .2), .08), M4(x - .55, y + h * .38, z), C('#a87a4c')); rect(x, z, 1.9, w); spots.push([x, z, 2.4, 3.6, 1]);
  }
  for (let z = 90; z > -190; z -= 1.15) { // murets de pierre sèche
    for (const side of [-1, 1]) {
      if (side < 0 && z < 41 && z > 2) continue; const x = side < 0 ? -26 : 27, y = terrain(x, z);
      for (let k = 0; k < 2; k++) B.add(rbox(rnd(.55, .75), rnd(.36, .46), rnd(1, 1.25), .12), M4(x + rnd(-.08, .08), y + .16 + k * .38, z + rnd(-.1, .1) + k * .5, 0, rnd(-.1, .1), rnd(-.06, .06)), tint(['#e8d3ae', '#d9bd91', '#efdcb8'].map(C)), ao(y - .3));
    }
  }
  const tx = -66, tz = -98, ty = terrain(tx, tz) - .3; // tombe de Théron
  B.add(rbox(6, 4, 6, .1), M4(tx, ty + 2, tz), cols[0]); B.add(rbox(6.7, .4, 6.7, .08), M4(tx, ty + 4.1, tz), cols[2]); B.add(rbox(5, 4, 5, .1), M4(tx, ty + 6.2, tz), cols[1]); B.add(rbox(5.8, .5, 5.8, .08), M4(tx, ty + 8.3, tz), cols[2]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(cyl(.32, .4, 3.8, 14), M4(tx + a * 2.4, ty + 6.1, tz + b * 2.4), cols[2]);
  B.add(rbox(1.6, 2.4, .2, .05), M4(tx, ty + 5.7, tz + 2.5), C('#a87a4c')); B.add(rbox(.2, 2.4, 1.6, .05), M4(tx + 2.5, ty + 5.7, tz), C('#a87a4c'));
  rubble(B, 19, 30, 8, 5, .4, 1.1); rubble(B, 16, -60, 8, 6, .3, .9); rubble(B, 4, -172, 8, 7, .4, 1);
  scene.add(B.sliced(MAT.rock));
})();

// ── Icare : bronze imaginé pour Nostra, un garçon tombé à genoux qui tend encore la main vers le soleil
const icaro = { x: -11.5, z: -2.6 };
(() => {
  const S = new Build(true), y = terrain(icaro.x, icaro.z) - .1, B = new Build(), Z = ['#a8743f', '#b9824a', '#98683a'].map(C), pat = C('#5f9a86');
  for (const [w, h, q] of [[3.6, .34, .17], [3, .34, .5]]) S.add(rbox(w, h, w, .06), M4(icaro.x, y + q, icaro.z), tint(), ao(y - .3)); scene.add(S.mesh(MAT.stone)); rect(icaro.x, icaro.z, 3.6, 3.6); spots.push([icaro.x, icaro.z, 2.3, 2.3, 1]);
  const R = M4(icaro.x, y + .67, icaro.z, 0, .55, 0, 1.45), at = (...a) => R.clone().multiply(M4(...a)), limb = (a, b, r0, r1) => { const A = new V3(...a), D = new V3(...b).sub(A), l = D.length(), g = cyl(r1, r0, l, 14); g.translate(0, l / 2, 0); const m = new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), D.normalize()), new V3(1, 1, 1)); add(g, R.clone().multiply(m)); add(sph(r0, 14, 10), at(...a)); add(sph(r1, 14, 10), at(...b)); };
  const add = (g, m, c = Z[0]) => B.add(g, m, c, (p, n) => .78 + .3 * Math.max(0, n.y));
  limb([-.17, .56, 0], [-.22, .14, .42], .15, .11); limb([-.22, .14, .42], [-.22, .1, -.12], .11, .075); add(sph(.1, 12, 8), at(-.22, .08, -.24, 0, 0, 0, .8, .6, 1.5)); // jambe à genou
  limb([.17, .58, 0], [.26, .56, .52], .15, .115); limb([.26, .56, .52], [.27, .1, .48], .11, .075); add(sph(.1, 12, 8), at(.27, .07, .6, 0, 0, 0, .85, .6, 1.6)); // jambe pliée
  add(caps(.215, .36, 6, 18), at(0, .93, -.02, .16, 0, .06, 1, 1, .8)); add(sph(.25, 18, 12), at(0, 1.13, .02, 0, 0, 0, 1.08, .72, .82)); add(cyl(.27, .3, .22, 20), at(0, .6, 0), Z[2]);
  limb([.25, 1.2, .03], [.42, 1.56, .22], .095, .075); limb([.42, 1.56, .22], [.4, 2, .4], .075, .055); add(sph(.085, 12, 8), at(.4, 2.07, .43, .3, 0, 0, .9, 1.25, .6)); // la main vers le ciel
  limb([-.25, 1.18, .02], [-.46, .82, .12], .095, .075); limb([-.46, .82, .12], [-.34, .5, .4], .075, .055); add(sph(.08, 12, 8), at(-.31, .46, .44));
  add(cyl(.09, .1, .18, 12), at(.02, 1.36, .05, .1)); add(sph(.235, 22, 16), at(.05, 1.6, .06, -.42, .3, 0, .95, 1.08, 1)); add(sph(.035, 8, 6), at(.13, 1.68, .28)); for (let i = 0; i < 16; i++) { const a = i * 2.4, u = 1 - i / 16 * 1.1, s = Math.sqrt(1 - u * u); add(sph(.085, 9, 7), at(.03 + Math.cos(a) * s * .22, 1.63 + u * .2, -.03 + Math.sin(a) * s * .2), Z[2]); }
  const feather = (m, l, k) => B.add(sph(.5, 10, 6), m.multiply(M4(0, -l / 2, 0, 0, 0, 0, .17, l, .045)), Z[k % 3].clone().lerp(pat, .2 + (k % 4) * .16), p => 1);
  const wingAt = (s, a0, a1, L) => { for (let row = 0; row < 3; row++) { const n = 9 - row * 2; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lerp(a0, a1, t); feather(at(s * (.1 + t * .62), 1.18 + Math.sin(t * 2.2) * .5 * L, -.24 - row * -.035 - t * .12, .12, s * -.25, s * a), (1.02 - row * .27) * lerp(.75, 1.15, Math.sin(t * 2.6)) * L, i + row); } } limb([s * .1, 1.14, -.2], [s * .42, 1.2 + .5 * L, -.24], .075, .06); limb([s * .42, 1.2 + .5 * L, -.24], [s * .76, 1.18 + .42 * L, -.34], .06, .035); };
  wingAt(1, .1, 1.95, 1.15); wingAt(-1, .05, .75, .8);
  for (let i = 0; i < 9; i++) { const a = i * 2.1, r = rnd(.55, .92); feather(at(Math.cos(a) * r, .04, Math.sin(a) * r, Math.PI / 2, 0, a), .34, i); } // plumes perdues
  scene.add(B.mesh(patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .42 }), { fade: true, uplight: true })));
})();

// ── Esplanade de la Concorde : terre sablonneuse et cordon devant les marches
const plaza = (x, z) => ss(1.15, .75, Math.hypot((x + 11.5) / 12, (z + 3) / 8));
{ const B = new Build(), z = -8.7, xs = [-22, -20, -18, -16, -14, null, -11, -9, -7, -5]; xs.forEach((x, i) => { if (x === null) return; const y = terrain(x, z); B.add(cyl(.035, .045, .85, 8), M4(x, y + .4, z), C('#5a5560')); B.add(sph(.055, 10, 8), M4(x, y + .84, z), C('#5a5560')); circle(x, z, .1); const n = xs[i + 1]; if (n == null) return; const y2 = terrain(n, z); for (let k = 0; k < 6; k++) { const p = q => new V3(lerp(x, n, q), lerp(y, y2, q) + .74 - Math.sin(q * Math.PI) * .16, z), a = p(k / 6), b = p((k + 1) / 6), l = a.distanceTo(b), m = a.clone().add(b).multiplyScalar(.5); B.add(cyl(.02, .02, l + .01, 6), M4(m.x, m.y, m.z, 0, 0, Math.PI / 2 + Math.atan2(b.y - a.y, b.x - a.x)), C('#e6d3ac')); } rect((x + n) / 2, z, 2, .08); }); scene.add(B.mesh(MAT.prop)); }

// ───────────────────────── Végétation ─────────────────────────
const sprig = (leafW, leafL, n) => canvasTex(128, 128, (g, S) => {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (i % 2) * .35, r = 6 + (i % 3) * 7; g.save(); g.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); g.rotate(a); const v = 205 + (i * 37) % 50; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(leafL * .5, -leafW, leafL, 0); g.quadraticCurveTo(leafL * .5, leafW, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(2, 0); g.lineTo(leafL * .85, 0); g.stroke(); g.restore(); }
});
const texOlive = sprig(8, 46, 13), texRound = sprig(17, 40, 10);
function foliage(blobs, col, o = {}) {
  const L = new Build(), core = new Build(), q = new THREE.Quaternion(), up = new V3(0, 0, 1), cen = new V3(); blobs.forEach(b => cen.add(new V3(b[0], b[1], b[2]))); cen.divideScalar(blobs.length);
  for (const [x, y, z, r, c2] of blobs) {
    const cc = C(c2 || col); core.add(sph(r * .66, 10, 8), M4(x, y, z, 0, 0, 0, 1, o.flat || 1, 1), cc.clone().multiplyScalar(.6), (p, n) => .72 + .3 * n.y);
    const n = Math.round((o.density || 46) * r * r * 2.3);
    for (let i = 0; i < n; i++) {
      const u = rnd(-1, 1), a = rnd(Math.PI * 2), s = Math.sqrt(1 - u * u), d = new V3(s * Math.cos(a), u, s * Math.sin(a)), k = rnd(.78, 1.06), sz = (o.size || .55) * rnd(.8, 1.25);
      q.setFromUnitVectors(up, d.clone().add(new V3(rnd(-.6, .6), rnd(-.6, .6), rnd(-.6, .6))).normalize());
      const p = new V3(x + d.x * r * k, y + d.y * r * k * (o.flat || 1), z + d.z * r * k), nn = d.clone().lerp(p.clone().sub(cen).normalize(), .4).normalize();
      const g = new THREE.PlaneGeometry(sz, sz), N = g.attributes.normal, inv = q.clone().invert(), ln = nn.clone().applyQuaternion(inv); for (let v = 0; v < 4; v++) N.setXYZ(v, ln.x, ln.y, ln.z);
      L.add(g, new THREE.Matrix4().compose(p, q, new V3(1, 1, 1)), cc.clone().multiplyScalar(rnd(.8, 1.15) * (.62 + .45 * ss(-1, 1, d.y)) * (k < .88 ? .72 : 1)));
    }
  }
  return [L.geo(), core];
}
const leafMat = t => patch(new THREE.MeshStandardMaterial({ map: t, alphaTest: .28, side: THREE.DoubleSide, vertexColors: true, roughness: .7 }), { leaf: true, fade: true, wind: .016, windBase: .8 });
const matOlive = leafMat(texOlive), matRound = leafMat(texRound);
function trunk(B, pts, r0, r1, col, twist = 0) { // tronc noueux
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n = 9, s = 9, P = [], I = [], fr = cv.computeFrenetFrames(n);
  for (let i = 0; i <= n; i++) { const t = i / n, c = cv.getPoint(t), r = lerp(r0, r1, Math.pow(t, .7)); for (let a = 0; a <= s; a++) { const th = a / s * 6.283, k = r * (1 + twist * Math.sin(th * 3 + t * 7) + (i === 0 ? .35 : 0)), v = fr.normals[i].clone().multiplyScalar(Math.cos(th) * k).addScaledVector(fr.binormals[i], Math.sin(th) * k).add(c); P.push(v.x, v.y, v.z); } }
  for (let i = 0; i < n; i++) for (let a = 0; a < s; a++) { const q = i * (s + 1) + a; I.push(q, q + 1, q + s + 1, q + 1, q + s + 2, q + s + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); B.add(g, null, C(col), p => .7 + .35 * ss(0, 1.5, p.y));
}
// Découpe en tranches de 48 m : la caméra et les ombres n'affichent que les tranches proches
const slices = l => { const m = new Map(); for (const q of l) { const k = Math.floor(q[1] / 48); m.has(k) ? m.get(k).push(q) : m.set(k, [q]); } return [...m.values()]; };
function forest(all, leaf, wood, leafM) { const wg = wood.geo(); for (const list of slices(all)) {
  const a = new THREE.InstancedMesh(leaf, leafM, list.length), b = new THREE.InstancedMesh(wg, MAT.prop, list.length);
  list.forEach(([x, z, s, ry, sink = 0], i) => { const m = M4(x, terrain(x, z) - .08 - sink, z, 0, ry, 0, s); a.setMatrixAt(i, m); b.setMatrixAt(i, m); });
  for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); }
} }
const freeSpot = (x, z, m = 2.4) => Math.abs(x - pathX(z)) > 3.1 && !Object.values(temples).some(t => Math.abs(x - t.x) < t.hw + 1.6 + m * .4 && Math.abs(z - t.z) < t.hd + 1.6 + m * .4) && !solids.some(o => o.r ? Math.hypot(o.x - x, o.z - z) < o.r + m * .4 : Math.abs(x - o.x) < o.w + m * .5 && Math.abs(z - o.z) < o.d + m * .5);
const oliveSpots = [[8.6, 33], [10.5, 68], [-4.4, 24], [9.5, 6], [21, 9], [13, -8], [20, -22], [10.5, -31], [-5.4, -48.5], [17, -48], [10, -58], [-20, -56], [19, -78], [11, -86], [13, -101], [22, -106], [-6, -113], [-15, -118], [-20, -126], [-9.5, -131], [9, -146], [17, -152], [14, -168], [22, -178], [-3.4, -180], [-19, -146]];
const olives = [[], []], almonds = [[]], cypress = [], pines = [];
for (const [x, z] of oliveSpots) { olives[rnd() > .5 ? 1 : 0].push([x, z, rnd(.92, 1.25), rnd(6)]); circle(x, z, .55); spots.push([x, z, 2.6, 2.6, 0]); }
for (const [x, z] of [[17, 45], [21, 52], [18, 60], [22, 68], [16.5, 76], [21, 38], [21, 3], [17, -5], [23, -12], [16, -36], [22, -40], [20, -64], [-22, -48], [6.6, 80], [-4, 84]]) { almonds[0].push([x, z, rnd(.9, 1.15), rnd(6)]); circle(x, z, .35); spots.push([x, z, 1.8, 1.8, 0]); }
for (const [x, z] of [[24, 26], [24.4, 23], [24, 20], [9.6, -70], [10.8, -73], [24, -92], [23.6, -95], [-23, -108], [8.4, -182], [11, -184]]) { cypress.push([x, z, rnd(.9, 1.2), rnd(6)]); circle(x, z, .45); spots.push([x, z, 1.2, 1.2, 0]); }
for (const [x, z] of [[23, -58], [-22.5, -64], [23, -134], [-22, -174], [12, 86]]) { pines.push([x, z, rnd(.95, 1.15), rnd(6)]); circle(x, z, .45); spots.push([x, z, 3, 3, 0]); }
[[[0, 2.6, 0, 1.15], [1.1, 2.3, .3, .92], [-1, 2.4, .5, .95], [.2, 2.2, -1.05, .9], [-.5, 3.2, -.3, .85], [.7, 3.05, -.4, .75]], [[-.4, 2.5, 0, 1.2], [.9, 2.7, -.2, 1], [-1.3, 2.1, -.5, .8], [.3, 2.2, 1, .9], [.1, 3.3, .2, .78]]].forEach((b, i) => {
  const [L, W] = foliage(b, i ? '#a7b277' : '#98a866', { density: 52, size: .5 });
  trunk(W, [[0, -.2, 0], [.18, .6, .1], [-.1, 1.2, -.05], [.1, 2.3, 0]], .42, .16, '#8d6f55', .16); trunk(W, [[.05, .8, 0], [.5, 1.4, .1], [1, 2.2, .3]], .2, .09, '#8d6f55', .1); trunk(W, [[0, .9, 0], [-.45, 1.5, .2], [-.95, 2.2, .4]], .2, .09, '#7f634b', .1);
  forest(olives[i], L, W, matOlive);
});
{ const [L, W] = foliage([[0, 2.5, 0, .95], [.75, 2.2, .2, .7], [-.7, 2.3, .1, .72], [.1, 2.25, -.7, .7], [0, 3.05, .1, .62]], '#8fb255', { density: 60, size: .42 }); trunk(W, [[0, -.2, 0], [.05, .7, 0], [0, 2.2, 0]], .2, .1, '#6e5142', .05); for (let i = 0; i < 26; i++) { const a = rnd(6.3), u = rnd(-.5, .6); W.add(sph(.05, 7, 5), M4(Math.cos(a) * 1.08, 2.3 + u, Math.sin(a) * .85, 0, 0, 0, 1, 1.35, 1), C('#c9a06a')); } forest(almonds[0], L, W, matRound); }
{ const [L, W] = foliage([[0, 1.1, 0, .62], [0, 1.9, 0, .66], [0, 2.7, 0, .6], [0, 3.5, 0, .48], [0, 4.2, 0, .33], [0, 4.75, 0, .2]], '#4f7a4a', { density: 105, size: .36 }); trunk(W, [[0, -.2, 0], [0, .4, 0], [0, 1.4, 0]], .16, .1, '#6e5142'); forest(cypress, L, W, matRound); }
{ const [L, W] = foliage([[0, 4.9, 0, 1.5], [1.5, 4.7, .3, 1.15], [-1.4, 4.75, .4, 1.15], [.2, 4.7, -1.5, 1.15], [0, 4.7, 1.5, 1.05]], '#6f9a4c', { density: 38, size: .55, flat: .5 }); trunk(W, [[0, -.2, 0], [.2, 1.6, 0], [.05, 3.2, .1], [0, 4.8, 0]], .3, .16, '#a06a4a', .04); for (const s of [-1, 1]) trunk(W, [[0, 3.1, 0], [s * .6, 3.9, .1], [s * 1.3, 4.6, .3]], .12, .07, '#a06a4a'); forest(pines, L, W, matRound); }

const grassMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .85 }), { leaf: true, wind: .16, push: true });
const grassBands = [];
function scatter(all, geo, mat, cast = true, recv = true) { for (const list of slices(all)) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, s, ry, y = 0], i) => m.setMatrixAt(i, M4(x, terrain(x, z) + y, z, 0, ry, 0, s))); m.castShadow = cast; m.receiveShadow = recv; m.computeBoundingSphere(); scene.add(m); if (mat === grassMat) grassBands.push(m); } }
// Figuiers de Barbarie
{ const B = new Build(), pad = (x, y, z, s, rz, ry, d) => { const m = M4(x, y, z, 0, ry, rz), c = C(pick(['#7fa95a', '#6f9c52', '#8db868'])); B.add(sph(.34, 11, 7), m.clone().multiply(M4(0, .36 * s, 0, 0, 0, 0, s * .82, s * 1.12, s * .22)), c, p => .72 + .3 * ss(0, 1.4, p.y)); const top = new V3(0, .7 * s, 0).applyMatrix4(m);
    if (d) { for (const k of [-1, 1]) if (rnd() > .18) { const q = new V3(k * .2 * s, .58 * s, 0).applyMatrix4(m); pad(q.x, q.y, q.z, s * rnd(.72, .88), rz - k * rnd(.35, .7), ry + rnd(-.7, .7), d - 1); } } else for (const k of [-.55, -.1, .4]) { const a = k, q = new V3(Math.sin(a) * .28 * s, .36 * s + Math.cos(a) * .38 * s, 0).applyMatrix4(m); B.add(caps(.055, .07, 2, 6), M4(q.x, q.y, q.z, 0, 0, rz - a), C(pick(['#e0563c', '#ee8b3a', '#d8405a']))); } };
  pad(0, -.08, 0, 1.15, .05, .2, 3); pad(.45, -.08, .25, .95, -.35, 1.1, 2); pad(-.4, -.08, .2, .9, .4, -.6, 2);
  const L = []; for (const [x, z] of [[-3.2, 37], [-23, 44], [9.4, 45], [12.4, 24], [-17, 11.5], [-23.4, -4], [8.6, -20], [-22.6, -30], [14, -66], [-4.6, -64], [7.6, -92], [-20, -112], [8, -112], [23, -119], [-3, -146], [10, -158], [-22, -158], [18, -186]]) { L.push([x, z, rnd(1, 1.45), rnd(6)]); circle(x, z, .7); spots.push([x, z, 1.5, 1.5, 0]); } scatter(L, B.geo(), MAT.plant); }
// Agaves, certains avec leur hampe
{ const mk = stalk => { const B = new Build(); for (let i = 0; i < 20; i++) { const a = i * 2.4, up = .25 + i / 20 * 1.05, l = lerp(1.15, .75, i / 20), P = [], I = [], N = 5; for (let k = 0; k <= N; k++) { const t = k / N, w = .13 * Math.sin(Math.PI * (.22 + t * .78)) * (1 - t * .3) + .004, r = Math.cos(up) * l * t, y = Math.sin(up) * l * t - .18 * t * t * (1 - up * .4); P.push(r, y + .03, -w, r, y - .02, 0, r, y + .03, w); } for (let k = 0; k < N; k++) for (const o of [0, 1]) { const q = k * 3 + o; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); B.add(g, M4(0, 0, 0, 0, a, 0), C(i % 3 ? '#7fae9b' : '#93bfa6'), p => .62 + .5 * ss(0, .8, p.y)); }
    if (stalk) { B.add(cyl(.045, .09, 4.4, 8), M4(0, 2.2, 0), C('#a9b86a')); for (let i = 0; i < 9; i++) { const a = i * 2.2, y = 2.7 + i * .2, r = .62 - i * .045; B.add(cyl(.018, .025, r, 5), M4(Math.cos(a) * r / 2, y + .06, Math.sin(a) * r / 2, 0, -a, -Math.PI / 2 + .25), C('#a9b86a')); B.add(sph(.17, 9, 7), M4(Math.cos(a) * r, y + .16, Math.sin(a) * r, 0, 0, 0, 1, .6, 1), C('#dcc25a')); } } return B.geo(); };
  const a = [[-4.8, 45], [9, 58], [-18, 38.6], [13, 1], [-22, -10], [8.4, -44], [-4, -60], [-21, -68], [9, -80], [16, -110], [-12, -142], [9, -172]], b = [[11.4, 38], [-23.4, 78], [19, -30], [-23.5, -46], [-23.6, -100], [21, -146], [-22, -182]];
  const go = (l, g) => scatter(l.map(([x, z]) => { circle(x, z, .5); spots.push([x, z, 1.1, 1.1, 0]); return [x, z, rnd(.9, 1.25), rnd(6)]; }), g, MAT.plant); go(a, mk(false)); go(b, mk(true)); }
// Lauriers-roses et bougainvillées
for (const [col, fl, L] of [['#6d9a55', '#f08fae', [[6.2, 72], [13.5, 52], [-3.4, 10], [10.6, -5], [7.4, -52], [-3.4, -108], [10, -134], [-3.8, -152]]], ['#6f9a50', '#d43f8d', [[8.4, 85], [-1.8, 86.5], [19.6, 21], [22, -70], [-20.8, -135]]]]) {
  const [g, W] = foliage([[0, .62, 0, .62, col], [.45, .55, .2, .48, col], [-.42, .55, -.1, .5, col], [.1, .95, 0, .42, fl], [.5, .82, .3, .3, fl], [-.45, .8, .15, .32, fl]], col, { density: 88, size: .36 }); L.forEach(([x, z], i) => { L[i] = [x, z, rnd(1, 1.4), rnd(6)]; circle(x, z, .6); spots.push([x, z, 1.2, 1.2, 0]); }); forest(L, g, W, matRound);
}
// Herbes hautes, coquelicots, fleurs : par bandes pour n'afficher que l'utile
{ const tuft = (n, h, w, c0, c1, flower) => { const B = new Build(); for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(.6), l = h * rnd(.65, 1.1), b = rnd(.1, .3), r = rnd(.02, .11), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * .75, l * .55, b * .35, w * .75, l * .55, b * .35, 0, l, b], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, .2, 0, 1, .2, 0, 1, .2, 0, 1, .2, 0, 1, .2], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); const cc = C(c0).lerp(C(c1), .5); B.add(g, M4(Math.cos(a) * r, 0, Math.sin(a) * r, 0, a, 0), cc, (p) => lerp(.55, 1.2, p.y / h)); }
      if (flower) for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4, x = Math.cos(a) * .13, z = Math.sin(a) * .13, y = h * rnd(.9, 1.25); B.add(cyl(.008, .01, y, 3, true), M4(x, y / 2, z), C('#7f9a4a')); B.add(sph(.062, 6, 3), M4(x, y, z, 0, 0, 0, 1, .55, 1), C(flower)); B.add(sph(.022, 4, 2), M4(x, y + .03, z), C(flower === '#ffffff' ? '#f0c24a' : '#40262a')); } return B.geo(); };
  const kinds = [[tuft(7, .42, .022, '#d9bd66', '#ecd58a'), 5200, .42, 1], [tuft(7, .3, .03, '#8fa94e', '#a9c062'), 3400, 0, .5], [tuft(4, .26, .022, '#93ab52', '#a9c062', '#e4412f'), 420, .3, .75], [tuft(4, .22, .022, '#93ab52', '#a9c062', '#ffffff'), 420, .2, .7]], BANDS = 9;
  for (const [g, n, a, b] of kinds) { const L = Array.from({ length: BANDS }, () => []); let tries = 0; for (let i = 0; i < n && tries < n * 6;) { tries++; const z = rnd(-190, 92), x = rnd(-25.6, 26.6), dp = Math.abs(x - pathX(z)), v = fbm(x * .09 + 3, z * .09); if (dp < 1.75 + noise(x, z) * .7 || v < a * .9 || v > b * 1.05 || h2(x, z) < plaza(x, z) * .93) continue; if (Object.values(temples).some(t => Math.abs(x - t.x) < t.hw + t.steps * TR && Math.abs(z - t.z) < t.hd + t.steps * TR) && rnd() > 0) continue; L[Math.min(BANDS - 1, Math.floor((92 - z) / 282 * BANDS))].push([x, z, rnd(.75, 1.35), rnd(6)]); i++; } for (const l of L) if (l.length) scatter(l, g, grassMat, false); } }

// ───────────────────────── Objets : lanternes, bancs, panneaux, charrette ─────────────────────────
const lampGlobe = new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffb45e', emissiveIntensity: 0, roughness: .4 });
{ const B = new Build(); B.add(cyl(.05, .08, 1.5, 10), M4(0, .75, 0), C('#4b4a57')); B.add(cyl(.17, .05, .1, 12), M4(0, 1.5, 0), C('#4b4a57')); B.add(cyl(.02, .2, .12, 12), M4(0, 1.86, 0), C('#4b4a57')); const L = []; for (let z = 82, s = 1; z > -186; z -= 15, s = -s) { const x = pathX(z) + s * 2.35; if (freeSpot(x + s, z, .5)) { L.push([x, z, 1, 0]); circle(x, z, .16); } } scatter(L, B.geo(), MAT.prop); scatter(L.map(l => [l[0], l[1], 1, 0, 1.67]), sph(.14, 12, 10), lampGlobe, false); }
{ const B = new Build(); B.add(rbox(1.7, .12, .5, .04), M4(0, .46, 0), C('#c98f5a')); B.add(rbox(1.7, .3, .1, .04), M4(0, .78, -.24, -.15), C('#c98f5a')); for (const s of [-1, 1]) B.add(rbox(.16, .44, .46, .04), M4(s * .6, .22, 0), C('#e9d3a8')); const L = [[6.8, 62.5, 1, -1.5], [-1.9, 1, 1, 1.4], [8.4, -26, 1, -1.5], [7.3, -76, 1, -1.5]]; scatter(L, B.geo(), MAT.prop); L.forEach(l => { circle(l[0], l[1] - .4, .42); circle(l[0], l[1] + .4, .42); spots.push([l[0], l[1], .9, 1.2, 0]); }); }
const signs = [
  { x: 5.4, z: 50, t: 'Tempiu di Giunoni', f: 'Temple de Junon', d: 'Bâti au Vᵉ siècle av. J.-C. et incendié en 406 av. J.-C. : certaines pierres en gardent une teinte rougie. Le côté nord a été relevé à la fin du XVIIIᵉ siècle.' },
  { x: -17.8, z: 6.5, t: 'L’arcusoli', f: 'Les arcosolia', d: 'Dans la muraille antique, des tombes en forme de niche voûtée ont été creusées à l’époque byzantine.' },
  { x: 1.9, z: -9.2, t: 'Tempiu d’a Cuncordia', f: 'Temple de la Concorde', d: '34 colonnes, élevé vers 440-430 av. J.-C. Transformé en basilique chrétienne à la fin du VIᵉ siècle, ce qui l’a protégé des pillages.' },
  { x: -8.4, z: -1.2, view: icaro, t: 'Ìcaru cadutu', f: 'Icare tombé', d: 'Icare a volé trop près du soleil et la cire de ses ailes a fondu. À Agrigente, un grand bronze d’Igor Mitoraj, « Icaro caduto », se trouve devant ce temple depuis 2011. Celui-ci est une création pour Nostra.' },
  { x: .6, z: -65, t: 'Tempiu d’Èrculi', f: 'Temple d’Hercule', d: 'Le plus ancien de la vallée, fin du VIᵉ siècle av. J.-C. Huit colonnes ont été relevées dans les années 1920 grâce à Sir Alexander Hardcastle.' },
  { x: 8.2, z: -118, t: 'U Giganti', f: 'Le télamon', d: 'Des géants de pierre d’environ 7,5 m soutenaient le temple de Zeus olympien, resté inachevé. L’un d’eux repose ici.' },
  { x: 1.2, z: -144.5, t: 'Càstori e Pulluci', f: 'Temple des Dioscures', d: 'Quatre colonnes d’angle, remontées au XIXᵉ siècle à partir de plusieurs morceaux. C’est devenu un symbole d’Agrigente.' },
];
{ const B = new Build(); B.add(rbox(.12, 1, .12, .03), M4(-.34, .5, 0), C('#a9744a')); B.add(rbox(.12, 1, .12, .03), M4(.34, .5, 0), C('#a9744a')); B.add(rbox(1.15, .66, .1, .05), M4(0, 1.02, .03, -.35), C('#c98f5a')); B.add(rbox(.99, .5, .05, .03), M4(0, 1.04, .085, -.35), C('#fff4dd')); B.add(rbox(.66, .07, .02, .01), M4(0, 1.16, .075, -.35), C('#2f62d9')); for (const k of [0, 1]) B.add(rbox(.74, .035, .02, .01), M4(0, 1.05 - k * .09, .112 + k * .033, -.35), C('#b49a78')); const L = signs.map(s => { circle(s.x, s.z, .5); spots.push([s.x, s.z, .8, .5, 0]); return [s.x, s.z, 1, s.x < pathX(s.z) ? .55 : -.55]; }); scatter(L, B.geo(), MAT.prop); }
// Charrette sicilienne du marchand de granita
const cart = { x: 9.4, z: -16.4 };
{ const B = new Build(), y = terrain(cart.x, cart.z), R = C('#d8432f'), Y = C('#f3c03f'), Bl = C('#2f7fc4'), G = C('#3f9a5b'), W = C('#fff6e4'), at = (x, Y0, z, ...r) => M4(cart.x, y, cart.z, 0, -.75, 0).multiply(M4(x, Y0, z, ...r));
  B.add(rbox(2.1, .12, 1.15, .04), at(0, .82, 0), R); for (const s of [-1, 1]) { B.add(rbox(2.1, .5, .07, .03), at(0, 1.1, s * .56), Y); for (let i = 0; i < 4; i++) { B.add(rbox(.4, .34, .03, .02), at(-.75 + i * .5, 1.11, s * .61), [Bl, R, G, Bl][i]); B.add(cyl(.1, .1, .03, 14), at(-.75 + i * .5, 1.11, s * .635, Math.PI / 2), i % 2 ? Y : W); } B.add(new THREE.TorusGeometry(.62, .06, 8, 28), at(-.05, .64, s * .78), R); B.add(new THREE.TorusGeometry(.5, .025, 6, 28), at(-.05, .64, s * .78), Y); for (let i = 0; i < 6; i++) B.add(rbox(.05, 1.18, .05, .02), at(-.05, .64, s * .78, 0, 0, i * Math.PI / 6), i % 2 ? Y : Bl); B.add(sph(.12, 12, 8), at(-.05, .64, s * .8), Y); B.add(cyl(.04, .05, 1.7, 8), at(1.75, .78, s * .4, 0, 0, Math.PI / 2 + .12), R); }
  for (const s of [-1, 1]) B.add(rbox(.07, .5, 1.12, .03), at(s * 1.02, 1.1, 0), Bl);
  [['#fff3c4', -.6], ['#f3e6d2', 0], ['#e85a6a', .6]].forEach(([c, x]) => { B.add(cyl(.23, .2, .34, 18), at(x, 1.42, 0), C('#dfe6ec')); B.add(sph(.215, 16, 8), at(x, 1.58, 0, 0, 0, 0, 1, .6, 1), C(c)); });
  B.add(cyl(.035, .035, 2.6, 8), at(-.3, 2.1, .0), W); for (let i = 0; i < 10; i++) { const g = new THREE.ConeGeometry(1.55, .55, 4, 1, true, i / 10 * Math.PI * 2, Math.PI / 5); B.add(g, at(-.3, 3.1, 0), i % 2 ? W : R); B.add(g, at(-.3, 3.07, 0, 0, 0, 0, .99, -.99 * -1, .99), i % 2 ? W : R); } B.add(sph(.08, 10, 8), at(-.3, 3.4, 0), Y);
  for (let i = 0; i < 5; i++) B.add(sph(.1, 10, 8), at(-.85 + (i % 3) * .19, 1.4 + (i > 2 ? .15 : 0), .38, 0, 0, 0, 1.2, 1, 1), C('#f5d23f'));
  MAT.cart = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, side: THREE.DoubleSide }), { fade: true }); scene.add(B.mesh(MAT.cart)); circle(cart.x, cart.z, 1.15); spots.push([cart.x, cart.z, 1.8, 1.6, 0]); }

// ───────────────────────── Le sol : peint une fois au chargement ─────────────────────────
const GX = 45, GZ = 100, GL = 320, EDGE = '#b79c56';
const groundTex = canvasTex(1024, 4096, (g, W, H) => {
  g.setTransform(W / 90, 0, 0, -H / GL, GX * W / 90, GZ * H / GL); g.fillStyle = EDGE; g.fillRect(-GX, GZ - GL, 90, GL);
  const dab = (x, z, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.ellipse(x, z, r, r * rnd(.6, 1), rnd(3), 0, 7); g.fill(); };
  for (let i = 0; i < 7000; i++) { const x = rnd(-GX, GX), z = rnd(GZ - GL, GZ), v = fbm(x * .09 + 3, z * .09); dab(x, z, rnd(.4, 1.8), v > .56 ? pick(['#cfae5c', '#c7a453', '#d8ba6c']) : v > .44 ? pick(['#b3a04c', '#a59a48']) : pick(['#87993f', '#788d38', '#94a048']), .32); }
  for (let i = 0; i < 26000; i++) { const x = rnd(-28, 28), z = rnd(-195, 95); g.globalAlpha = .32; g.strokeStyle = pick(['#e2c67c', '#9c8640', '#748436', '#c4a858']); g.lineWidth = .05; g.beginPath(); g.moveTo(x, z); g.lineTo(x + rnd(-.09, .09), z + rnd(.14, .34)); g.stroke(); }
  for (let i = 0; i < 1500; i++) dab(rnd(-41, -28), rnd(-210, 98), rnd(.5, 1.6), pick(['#dcb277', '#cfa063', '#e6c28b', '#c39257']), .5); // falaise
  const line = (w, c, a, o = 0) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let z = 96; z >= -200; z -= .5) { const x = pathX(z) + o + (noise(z * .6, w) - .5) * .5; z === 96 ? g.moveTo(x, z) : g.lineTo(x, z); } g.stroke(); };
  // terre battue autour des monuments, puis la Via Sacra
  for (const t of Object.values(temples)) for (let i = 0; i < 260; i++) { const a = rnd(6.28), e = rnd(.4, 3.4); dab(t.x + clamp(Math.cos(a) * 60, -t.hw - e, t.hw + e), t.z + clamp(Math.sin(a) * 60, -t.hd - e, t.hd + e) * (Math.abs(Math.cos(a)) > .5 ? rnd(1) : 1), rnd(.5, 1.5), pick(['#d3b27a', '#cba86e', '#dabb86']), .4); }
  for (const [x, z, r] of [[-3, -12.5, 3.4], [-4, 44, 3], [8, -17, 3.2], [13, -114, 3], [-2.6, -148, 3.4], [-2.6, -66, 3], [-16, 9, 3.4], [-8, 9, 3.6], [-1, 9, 3]]) for (let i = 0; i < 60; i++) dab(x + rnd(-r, r) * .8, z + rnd(-r, r) * .7, rnd(.5, 1.3), pick(['#d3b27a', '#dabb86']), .4);
  for (let i = 0; i < 1500; i++) { const x = rnd(-25.5, 2.5), z = rnd(-11, 5.5); if (plaza(x, z) > rnd(.15, 1)) dab(x, z, rnd(.5, 1.4), pick(['#d9b984', '#d0ad76', '#e0c391']), .45); }
  for (let i = 0; i < 1400; i++) { const x = rnd(-24, 1), z = rnd(-10, 4.5); if (plaza(x, z) > .5) dab(x, z, rnd(.03, .1), pick(['#f0ddb6', '#b3935c', '#c4a26a']), .75); }
  line(5, '#a98f4e', .4); line(4.3, '#c4a263', .75); line(3.75, '#dcbd84', 1); line(2.5, '#e6cb97', .6, .1); line(.35, '#cbab73', .5, -.75); line(.3, '#cbab73', .5, .8);
  for (let i = 0; i < 9000; i++) { const z = rnd(-198, 95), o = rnd(-1.8, 1.8); dab(pathX(z) + o, z, rnd(.03, .11), pick(['#f3e2bd', '#bc9b64', '#c9a872', '#a88854']), .75); }
  for (let i = 0; i < 1300; i++) { const z = rnd(-198, 95), s = pick([-1, 1]), x = pathX(z) + s * rnd(1.75, 2.15), r = rnd(.09, .2); g.globalAlpha = .35; g.fillStyle = '#7d6237'; g.beginPath(); g.ellipse(x + .05, z - .05, r * 1.15, r * .9, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = pick(['#f3e3c2', '#e6d0a5', '#dcc293']); g.beginPath(); g.ellipse(x, z, r, r * .8, rnd(3), 0, 7); g.fill(); }
  for (const [x, z, a, b, sq] of spots) { g.globalAlpha = 1; if (sq) { for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(92,62,24,.075)'; const e = k * .3; g.beginPath(); g.roundRect(x - a + e, z - b + e, 2 * (a - e), 2 * (b - e), 1); g.fill(); } } else { g.save(); g.translate(x, z); g.scale(a, b); const q = g.createRadialGradient(0, 0, .1, 0, 0, 1); q.addColorStop(0, 'rgba(82,60,20,.5)'); q.addColorStop(.5, 'rgba(82,60,20,.24)'); q.addColorStop(1, 'rgba(82,60,20,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } }
  g.globalAlpha = 1; const fade = (x0, z0, x1, z1, ...r) => { const q = g.createLinearGradient(x0, z0, x1, z1); q.addColorStop(0, EDGE); q.addColorStop(1, 'rgba(183,156,86,0)'); g.fillStyle = q; g.fillRect(...r); };
  fade(-GX, 0, -GX + 5, 0, -GX, GZ - GL, 5, GL); fade(GX, 0, GX - 9, 0, GX - 9, GZ - GL, 9, GL); fade(0, GZ, 0, GZ - 5, -GX, GZ - 5, 90, 5); fade(0, GZ - GL, 0, GZ - GL + 14, -GX, GZ - GL, 90, 14);
});
groundTex.anisotropy = 8;
(() => {
  const axis = (a, b, st, out, lim) => { const l = []; for (let v = a; v <= b + 1e-6; v += st) l.push(v); let s = st; while (l[0] > -lim) { s *= out; l.unshift(l[0] - s); } s = st; while (l[l.length - 1] < lim) { s *= out; l.push(l[l.length - 1] + s); } return l; };
  const X = axis(-45, 45, 1, 1.17, 1000), Z = axis(-220, 100, 1.6, 1.24, 1000), P = [], UV = [], CO = [], I = [], E = C(EDGE), w = X.length, k = new THREE.Color();
  const F = ['#c9a75a', '#a19c4a', '#74893c', '#d3b56a', '#8b9542'].map(C);
  for (const z of Z) for (const x of X) {
    P.push(x, terrain(x, z), z); UV.push(clamp((x + GX) / 90), clamp(1 - (GZ - z) / GL));
    const o = Math.max(ss(45, 62, Math.abs(x)), ss(100, 125, z), ss(220, 245, -z)); k.copy(F[Math.floor(noise(Math.floor(x / 26) * 3.7, Math.floor(z / 34) * 5.1) * 4.99)]).multiplyScalar(.86 + fbm(x * .05, z * .05) * .3);
    if (x < -238) k.lerp(C('#f2deb0'), ss(-238, -262, x) || ss(238, 262, -x)); CO.push(lerp(1, k.r / E.r, o), lerp(1, k.g / E.g, o), lerp(1, k.b / E.b, o));
  }
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < w - 1; i++) { const q = j * w + i; I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: .93 }), { uniforms: { uDet: { value: stoneTex } }, head: 'uniform sampler2D uDet;', map: 'float dt=texture2D(uDet,vWP.xz*.37).g*.6+texture2D(uDet,vWP.zx*1.3).g*.4;diffuseColor.rgb*=mix(1.,.42+dt*.8,.55);' }));
  m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
})();

// ── Lointains : oliveraies, ville, mer, ciel, nuages
(() => {
  const B = new Build(); B.add(cyl(.18, .26, 1.6, 6), M4(0, .7, 0), C('#7c6048')); B.add(rough(sph(1.5, 9, 6), .16, 1.2), M4(0, 2.4, 0, 0, 0, 0, 1, .8, 1), C('#8a9c5a'), (p, n) => .6 + .5 * ss(-1, 1, n.y)); const L = [];
  for (let i = 0; i < 900 && L.length < 620; i++) { const s = rnd() > .38, x = s ? -rnd(52, 215) : rnd(36, 120), z = rnd(-260, 150), gx = Math.round(x / 8) * 8 + rnd(-1, 1), gz = Math.round(z / 8) * 8 + rnd(-1, 1); if (noise(gx * .02, gz * .02) > .36 && Math.hypot(gx + 66, gz + 98) > 9) L.push([gx, gz, rnd(1, 1.7), rnd(6)]); }
  scatter(L, B.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), false, false);
})();
patch(lampGlobe, { fade: true, wall: true });
const cityMat = new THREE.MeshStandardMaterial({ roughness: .85, vertexColors: false });
(() => {
  const mk = lit => canvasTex(128, 128, (g) => { g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = lit ? (h2(x, y + 3) > .45 ? '#ffb85c' : '#1a1408') : '#7d6a5a'; g.fillRect(x * 32 + 11, y * 32 + 8, 10, 15); } });
  cityMat.map = mk(false); cityMat.emissiveMap = mk(true); cityMat.emissive = C('#ffffff'); cityMat.emissiveIntensity = 0;
  const N = 420, g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.InstancedMesh(g, cityMat, N), r = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .9 }), N);
  for (let i = 0; i < N; i++) { const z = -80 + (rnd() + rnd() - 1) * 170, x = rnd(140, 222), y = terrain(x, z), big = rnd() > .8, w = rnd(5, 9), h = big ? rnd(11, 18) : rnd(5, 9), d = rnd(5, 9), ry = rnd(-.2, .2); m.setMatrixAt(i, M4(x, y + h / 2 - 1.5, z, 0, ry, 0, w, h, d)); m.setColorAt(i, C(pick(['#f6e6c8', '#eecf9f', '#f3d9b8', '#e9b98c', '#fdf3df', '#e8c6a4']))); r.setMatrixAt(i, M4(x, y + h - 1.2, z, 0, ry, 0, w * 1.08, .8, d * 1.08)); r.setColorAt(i, C(pick(['#cf7f56', '#c06f4a', '#d99468']))); }
  m.computeBoundingSphere(); r.computeBoundingSphere(); scene.add(m, r);
  const B = new Build(), y = terrain(205, -86); B.add(rbox(14, 15, 30, .3), M4(205, y + 6, -86), C('#ecc890')); B.add(rbox(15, 2, 31, .3), M4(205, y + 14, -86), C('#c9774f')); B.add(rbox(8, 27, 8, .3), M4(200, y + 12, -66), C('#e6bd82')); B.add(rbox(9, 1.4, 9, .2), M4(200, y + 26, -66), C('#f2d7a4')); scene.add(B.mesh(MAT.toy, false, false));
})();
const horizon = { value: C('#cfe6ee') }, sunDir = { value: new V3() }, sunCol = { value: C('#fff') };
const sea = new THREE.Mesh(new THREE.PlaneGeometry(3200, 4200, 1, 1), new THREE.ShaderMaterial({
  uniforms: { ...U, uH: horizon, uS: sunDir, uC: sunCol, uA: { value: C('#2f93b8') }, uB: { value: C('#5cc6cf') } },
  vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;uniform float uT,uNight;uniform vec3 uH,uS,uC,uA,uB;
    float n(vec2 p){return sin(p.x)*sin(p.y);}
    void main(){vec3 v=normalize(cameraPosition-w);float d=length(cameraPosition-w);vec2 q=w.xz;
      float a=n(q*.11+uT*.5)+n(q.yx*.17-uT*.4+2.)+.6*n(q*.41+vec2(uT,-uT*.7));
      vec3 N=normalize(vec3(a*.05,1.,n(q*.13-uT*.45+4.)*.05+n(q*.37+uT)*.03));
      float shore=smoothstep(-330.,-275.,w.x+a*3.);vec3 c=mix(uA,uB,shore*.8+.08*a);
      c=mix(c,uH,pow(1.-max(dot(v,N),0.),4.)*.6);float s=pow(max(dot(reflect(-uS,N),v),0.),90.);c+=uC*s*.9;
      c+=smoothstep(.93,1.,shore)*.25*(1.-uNight);gl_FragColor=vec4(mix(c,uH,smoothstep(350.,1500.,d)*.85),1.);}` }));
sea.rotation.x = -Math.PI / 2; sea.position.set(-1860, -27.5, -100); scene.add(sea);
const sky = new THREE.Mesh(sph(1600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  uniforms: { ...U, uH: horizon, uTop: { value: C('#3f9fe0') }, uS: sunDir, uC: sunCol },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 uH,uTop,uS,uC;uniform float uNight,uT;
    float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.2,37.7)))*43758.5);}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uH,uTop,pow(smoothstep(0.,.62,y),.62));float s=max(dot(v,uS),0.);
      c+=uC*(pow(s,8.)*.16+pow(s,60.)*.35)*(1.-uNight*.8);c+=uC*smoothstep(.9988,.9993,s)*mix(4.,2.2,uNight);
      vec3 g=floor(v*130.);float r=h(g);if(r>.9965)c+=uNight*smoothstep(.5,.1,length(fract(v*130.)-.5))*(.6+.4*sin(uT*2.+r*900.))*smoothstep(.02,.2,y);
      gl_FragColor=vec4(c,1.);}` })); sky.frustumCulled = false; sky.renderOrder = -5; scene.add(sky);
const cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), clouds = new THREE.Group();
for (let i = 0; i < 13; i++) { const B = new Build(), n = 7; for (let k = 0; k < n; k++) { const r = rnd(14, 26) * (1 - Math.abs(k - n / 2 + .5) / n); B.add(sph(r, 14, 10), M4((k - n / 2) * 15, r * .35, rnd(-8, 8), 0, 0, 0, 1, .72, 1), C('#ffffff'), (p, q) => lerp(.8, 1, ss(-.7, .5, q.y))); } const m = B.mesh(cloudMat, false, false), a = i / 13 * 6.28 + rnd(.3); m.position.set(Math.cos(a) * 950, rnd(120, 300), Math.sin(a) * 950); m.rotation.y = -a + Math.PI / 2; m.scale.setScalar(rnd(.8, 1.5)); clouds.add(m); } scene.add(clouds);

// ───────────────────────── 3. Personnages et chèvres girgentanes ─────────────────────────
// Fabrique, animation et expressions : personnages.js. Ici, on ajoute seulement le personnage à la scène.
const makePerson = o => { const p = newPerson(o); scene.add(p.g); return p; };

function makeGoat(col, s) {
  const g = new THREE.Group(), W = C(col), D = C('#c9a784'), B = new Build(), hB = new Build(), legs = [], poil = (p, n) => .84 + .18 * n.y; for (let i = 0; i < 136; i++) rnd(); // garde la suite du hasard : le reste du décor ne bouge pas
  // corps rond, toison en mèches souples qui se recouvrent, petite queue dressée, collier de cuir et clochette
  B.add(caps(.245, .5, 8, 22), M4(0, .74, 0, Math.PI / 2, 0, 0, 1, 1, 1.06), W, poil); B.add(sph(.225, 18, 13), M4(0, .8, .36, 0, 0, 0, .95, 1.08, 1), W, poil);
  for (let i = 0; i < 96; i++) { const z = -.5 + (i % 12) * .083 + h2(i, 3) * .03, k = Math.floor(i / 12), a = (k % 2 ? 1 : -1) * (.12 + (k >> 1) * .36 + h2(i, 5) * .12), y = .74 + Math.cos(a) * .25, x = Math.sin(a) * .262; B.add(sph(1, 7, 5), M4(x, y - .035, z, .12, 0, -a * .55, .06, .125 + h2(i, 7) * .04, .062), W, () => .86 + h2(i, 9) * .16); }
  B.add(caps(.125, .27, 7, 16), M4(0, 1, .5, .62), W, poil); for (let i = 0; i < 12; i++) B.add(sph(1, 7, 5), M4((h2(i, 2) - .5) * .17, .84 + h2(i, 4) * .16, .6 + (i % 3) * .02, .25, 0, 0, .045, .11, .045), W, () => .93); B.add(sph(1, 10, 8), M4(0, 1, -.56, -.55, 0, 0, .06, .13, .055), W); B.add(new THREE.TorusGeometry(.135, .021, 8, 22), M4(0, 1.03, .535, Math.PI / 2 + .62), C('#8a4a30')); B.add(new THREE.LatheGeometry([[0, .075], [.03, .07], [.042, .03], [.058, 0], [.05, -.006], [0, -.006]].map(p => new THREE.Vector2(...p)), 14), M4(0, .86, .665), C('#d9a84a')); B.add(sph(.014, 8, 6), M4(0, .848, .665), C('#7a5a2a'));
  // tête : front bombé, museau rose, narines, bouche, barbichette, œil à pupille couchée, oreilles tombantes
  hB.add(sph(.165, 22, 15), M4(0, .03, .01, .3, 0, 0, .93, .98, 1.22), W, poil); hB.add(sph(.112, 18, 12), M4(0, -.055, .185, .3, 0, 0, .92, .84, 1.15), W); hB.add(sph(.083, 16, 11), M4(0, -.085, .262, .3, 0, 0, 1.02, .74, .72), C('#f0b9a6')); for (const q of [-1, 1]) hB.add(sph(.013, 8, 6), M4(q * .034, -.062, .322, 0, 0, q * .5, 1, .7, .5), C('#8f5148')); hB.add(sph(1, 10, 6), M4(0, -.118, .292, .2, 0, 0, .046, .007, .03), C('#8f5148')); for (let i = 0; i < 5; i++) hB.add(new THREE.ConeGeometry(.026, .2 - Math.abs(i - 2) * .035, 7), M4((i - 2) * .021, -.22, .165 - (i % 2) * .02, Math.PI + .12, 0, (i - 2) * .1), W, () => .92); for (let i = 0; i < 7; i++) hB.add(sph(1, 7, 5), M4((i - 3) * .03, .175 - Math.abs(i - 3) * .012, .075 + (i % 2) * .02, -.5, 0, (i - 3) * -.16, .028, .062, .028), W, () => .96);
  for (const q of [-1, 1]) { hB.add(sph(.04, 14, 10), M4(q * .126, .062, .108, 0, q * .5, 0, .62, 1.08, 1), C('#e8b04a')); hB.add(sph(.024, 12, 8), M4(q * .143, .062, .121, 0, q * .5, 0, .6, .72, 1.25), C('#1d1820')); hB.add(sph(.009, 7, 5), M4(q * .154, .077, .132), C('#ffffff')); hB.add(sph(1, 10, 6), M4(q * .128, .104, .108, .1, q * .5, q * -.25, .028, .012, .05), W, () => .8); hB.add(sph(.1, 16, 10), M4(q * .215, .02, -.045, 0, q * .35, q * -.62, 1.3, .3, .62), D); hB.add(sph(.075, 12, 8), M4(q * .222, .014, -.032, 0, q * .35, q * -.62, 1.25, .28, .5), C('#efb8a4'));
    const pts = []; for (let i = 0; i <= 34; i++) { const t = i / 34, a = q * t * 15.5; pts.push(new V3(q * (.055 + t * .09) + Math.cos(a) * .048 * (1 - t * .6), .13 + t * .78, -.03 - t * .1 + Math.sin(a) * .048 * (1 - t * .6))); } // cornes en tire-bouchon
    const c = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 66, .034, 9); hB.add(c, null, C('#94795a'), p => (.72 + .5 * ss(.1, .9, p.y)) * (.9 + .1 * Math.sin(p.y * 130))); } // cornes annelées
  const m = B.mesh(MAT.toy), head = new THREE.Group(); head.position.set(0, 1.2, .66); head.add(hB.mesh(MAT.toy)); g.add(m, head);
  for (const [x, z] of [[-.13, .34], [.13, .34], [-.13, -.32], [.13, -.32]]) { const L = new Build(); L.add(cyl(.072, .04, .5, 14), M4(0, -.24, 0), W); L.add(sph(.05, 12, 8), M4(0, -.25, .006), W); L.add(sph(1, 9, 6), M4(0, -.05, -.02, .1, 0, 0, .082, .13, .085), W, () => .92); for (const u of [-1, 1]) L.add(rboxHi(.043, .085, .1, .018), M4(u * .025, -.505, .012), C('#4f4038')); const l = new THREE.Group(); l.position.set(x, .54, z); l.add(L.mesh(MAT.toy)); g.add(l); legs.push(l); }
  g.scale.setScalar(s); scene.add(g); return { g, head, legs, pos: g.position, h: rnd(6), speed: 0, phase: 0, t: rnd(4), graze: 0, r: .5 * s, hop: 0, goat: true };
}

// Chien errant d'Aragona. +z = avant. body pivote aux hanches pour s'asseoir ; home : zone où il se promène [x0, x1, z0, z1]
function makeDog(col, col2, s, home, spot) {
  const g = new THREE.Group(), W = C(col), L2 = C(col2), dk = C('#2a2024'), hip = new V3(0, .44, -.24), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), legs = [], B = new Build(), H = new Build(), Q = new Build(); body.position.copy(hip);
  B.add(caps(.165, .36, 6, 16), M4(0, .02, .2, Math.PI / 2), W, (p, n) => .84 + .18 * n.y); B.add(sph(.185, 18, 12), M4(0, .03, .4, 0, 0, 0, 1, 1.05, 1), W); B.add(sph(.15, 14, 10), M4(0, -.02, .47, 0, 0, 0, .8, 1.05, .8), L2); B.add(sph(.175, 16, 11), M4(0, 0, .02), W); B.add(caps(.11, .18, 5, 12), M4(0, .2, .5, .5), W);
  if (col !== col2) B.add(sph(.15, 14, 10), M4(.07, .08, .16, 0, 0, 0, .75, .75, 1.1), L2);
  H.add(sph(.19, 20, 14), M4(0, 0, 0, 0, 0, 0, 1, .95, 1), W); H.add(sph(.1, 16, 11), M4(0, -.06, .19, 0, 0, 0, .95, .8, 1.25), L2); H.add(sph(.036, 12, 8), M4(0, -.015, .315, 0, 0, 0, 1.15, .85, .8), dk); H.add(sph(.045, 10, 8), M4(0, -.125, .22, .25, 0, 0, .8, .35, 1.1), C('#e8808a'));
  for (const q of [-1, 1]) { H.add(sph(.03, 10, 8), M4(q * .085, .045, .165, 0, 0, 0, 1, 1.25, .7), dk); H.add(sph(.01, 6, 5), M4(q * .078, .062, .188), C('#ffffff')); }
  H.add(new THREE.ConeGeometry(.075, .2, 12), M4(-.115, .2, -.02, -.1, 0, .2, 1, 1, .5), L2 === W ? W : C(col).multiplyScalar(.78)); H.add(sph(.085, 12, 9), M4(.18, .06, -.01, 0, 0, .35, .42, 1.25, .8), C(col).multiplyScalar(.78)); // une oreille droite, l'autre qui tombe
  Q.add(caps(.036, .2, 4, 10), M4(0, .11, -.05, -.45), W); Q.add(caps(.03, .1, 4, 10), M4(0, .25, -.07, .3), L2);
  head.position.set(0, .4, .58); tail.position.set(0, .1, -.12); head.add(H.mesh(MAT.toy)); tail.add(Q.mesh(MAT.toy)); body.add(B.mesh(MAT.toy), head, tail); g.add(body);
  for (const [x, z] of [[-.1, .2], [.1, .2], [-.1, -.26], [.1, -.26]]) { const K = new Build(); K.add(cyl(.056, .042, .4, 10), M4(0, -.2, 0), W); K.add(sph(.056, 12, 8), M4(0, -.395, .02, 0, 0, 0, 1, .75, 1.3), L2); const l = new THREE.Group(); l.position.set(x, .44, z); l.add(K.mesh(MAT.toy)); g.add(l); legs.push(l); }
  g.scale.setScalar(s); g.position.set(...spot); scene.add(g); return { g, body, head, tail, legs, hip, home, pos: g.position, h: rnd(6), speed: 0, phase: 0, t: rnd(1, 3), sit: 0, lazy: false, hop: 0, tx: spot[0], tz: spot[2], r: .4 * s, dog: true };
}

// ───────────────────────── Les gens de la vallée ─────────────────────────
// Chaque réplique : [sicilien, français]. Parler d'Agrigente ville (giurgintanu) :
//  · articles u / a / i / l'  (pas lu / la / li)      · négation « un »  (pas nun)
//  · -LL- → ddr : beddru, ddrà                        · -LJ- → gli : ogliu, squaglia (pas ogghiu)
//  · FL- → hi : hiuri « fleurs », lu comme le « ich » allemand   · pas de diphtongue : bonu (pas buonu)
// À faire relire par un locuteur natif d'Agrigente avant une vraie version.
const PEOPLE = [
  { id: 'rosa', name: 'Nonna Rosa', role: 'Elle vient chaque matin', at: [.3, 70], face: .5, pitch: 1.15,
    look: { skin: '#eebd96', hair: '#d8d4d2', top: '#5b4a7d', dress: true, hat: 'scarf', hatCol: '#6d5a94', apron: '#f6efe3', fat: true, scale: .93, old: true, shoes: '#3f3440' },
    open: ['Bongiornu, picciottu! Unni vai?', 'Bonjour, mon garçon ! Où vas-tu ?'],
    ask: [['Vaiu a caminari.', 'Je vais me promener.', 'Vai, vai! Ma cu stu suli, vivi assà!', 'Va, va ! Mais avec ce soleil, bois beaucoup !'], ['Cu è vossìa?', 'Qui êtes-vous ?', 'Sugnu Rosa. Vegnu ccà ogni matina.', 'Je suis Rosa. Je viens ici chaque matin.']] },
  { id: 'carmela', name: 'Carmela', role: 'En promenade', walk: [[2, 58], [5.5, 30], [5, 14], [2.5, 0], [3.5, 26]], pitch: 1.05, v: 1.25,
    look: { skin: '#e8b48c', hair: '#4a2f2a', style: 'bun', top: '#d9566a', dress: true, sleeve: 'short', shoes: '#f3e6d0', scarf: '#fff1dc', cut: 'chignon', earring: true },
    open: ['Salutamu! Talìa chi beddri hiuri!', 'Salut ! Regarde ces belles fleurs !'],
    ask: [['Sì, beddri assà!', 'Oui, très belles !', 'A Valli è cchiù beddra quannu scura.', 'La Vallée est plus belle quand le soir tombe.'], ['Comu si chiama?', 'Comment vous appelez-vous ?', 'Mi chiamu Carmela. Piaciri!', 'Je m’appelle Carmela. Enchantée !']] },
  { id: 'calo', name: 'Calò', role: 'Chevrier', at: [11.5, 17.5], face: -1.2, pitch: .78,
    look: { skin: '#d99f73', hair: '#5a4636', top: '#efe2c8', vest: '#8a6a48', legs: '#6f6a4d', hat: 'coppola', hatCol: '#6d6250', beard: true, stick: true, cut: 'court' },
    open: ['Sti crapi sunnu giurgintani. Talìa i corna!', 'Ces chèvres sont des girgentanes. Regarde les cornes !'],
    ask: [['Sunnu beddri!', 'Elles sont belles !', 'Beddri e tosti! E u latti è bonu assà.', 'Belles et têtues ! Et leur lait est très bon.'], ['Comu ti chiami?', 'Comment tu t’appelles ?', 'Mi chiamu Calò, comu u santu.', 'Je m’appelle Calò, comme le saint.']] },
  { id: 'tanu', name: 'Don Tanu', role: 'Pêcheur', at: [-22.4, -1.2], face: -1.7, pitch: .68,
    look: { skin: '#d79a6c', hair: '#e7e3df', top: '#fff8ea', stripes: '#1f6f8b', legs: '#31507d', hat: 'cap', hatCol: '#25405f', fat: true, old: true, sleeve: 'short', tash: true },
    open: ['Talìa u mari! Cchiù ddrà c’è l’Àfrica.', 'Regarde la mer ! Plus loin, il y a l’Afrique.'],
    ask: [['È luntana?', 'Elle est loin ?', 'Un tantu. Quannu tira sciroccu, a senti.', 'Pas tant que ça. Quand souffle le sirocco, tu la sens.'], ['Vossìa è piscaturi?', 'Vous êtes pêcheur ?', 'Sì, di quarant’anni. Ma oggi m’arriposu.', 'Oui, depuis quarante ans. Mais aujourd’hui je me repose.']] },
  { id: 'ciccina', name: 'Ciccina', role: 'Guide', at: [-3.2, -14.6], face: 1.1, pitch: 1.12,
    look: { skin: '#f0c09a', hair: '#7a3f2a', style: 'long', top: '#2f62d9', legs: '#e6d6b4', glasses: true, scarf: '#ffffff', shoes: '#c06f4a', cut: 'queue' },
    open: ['Chistu è u tempiu d’a Cuncordia. Havi trentaquattru culonni.', 'Voici le temple de la Concorde. Il a trente-quatre colonnes.'],
    ask: [['Quant’anni havi?', 'Quel âge a-t-il ?', 'Cchiù di dumila e quattrucentu anni!', 'Plus de deux mille quatre cents ans !'], ['Pozzu tràsiri?', 'Je peux entrer ?', 'Trasi, trasi! Ma cu rispettu.', 'Entre, entre ! Mais avec respect.'], ['Cu è ddru carusu cu l’ali?', 'Qui est ce garçon avec des ailes ?', 'È Ìcaru! Vulau troppu vicinu o suli e cadìu.', 'C’est Icare ! Il a volé trop près du soleil et il est tombé.']] },
  { id: 'pippinu', name: 'Pippinu', role: 'Marchand de glaces', at: [7.6, -14.7], face: -1.2, pitch: .9,
    look: { skin: '#e6ae82', hair: '#2f2422', top: '#ffffff', apron: '#d8432f', legs: '#4a5a86', hat: 'straw', hatCol: '#ecd296', fat: true, sleeve: 'short', tash: 'fine', cut: 'court' },
    open: ['Ggilatu friscu! Limuni o mènnula?', 'Glace bien fraîche ! Citron ou amande ?'],
    ask: [['Limuni!', 'Citron !', 'Tè ccà! Manciatìllu prima ca squaglia!', 'Tiens ! Mange-la avant qu’elle fonde !', '#ffe98a'], ['Mènnula!', 'Amande !', 'Tè ccà! I mènnuli sunnu di ccà.', 'Tiens ! Les amandes sont d’ici.', '#f7e6cf']] },
  { id: 'turiddu', name: 'Turiddu', role: 'Il ne tient pas en place', walk: [[5, -36], [-1, -40], [3.5, -52], [7, -46], [1, -58], [6, -62]], pitch: 1.7, v: 3.4,
    look: { skin: '#e9b288', hair: '#241b1d', style: 'curly', top: '#f08a3c', legs: '#3f7f9a', shorts: true, sleeve: 'short', scale: .78, shoes: '#ffffff', cut: 'boucles' },
    open: ['Jucamu ad ammucciareddru?', 'On joue à cache-cache ?'],
    ask: [['Amunì!', 'Allez, on y va !', 'Allura cunta finu a deci!', 'Alors compte jusqu’à dix !'], ['Cchiù tardu.', 'Plus tard.', 'Va beni. Ni videmu!', 'D’accord. À bientôt !']] },
  { id: 'rusidda', name: 'Rusiddra', role: 'Peintre', at: [-2.2, -78.4], face: -1.5, pitch: 1.2,
    look: { skin: '#f3c8a6', hair: '#c8743e', style: 'long', top: '#f7efe0', apron: '#3f7f9a', legs: '#4c4a66', hat: 'straw', hatCol: '#e2c07c', band: '#2f62d9', brush: true, cut: 'long' },
    open: ['Pittu sti culonni, ma a luci cancia sempri.', 'Je peins ces colonnes, mais la lumière change toujours.'],
    ask: [['È beddru!', 'C’est beau !', 'Grazzi! Si’ gintili.', 'Merci ! Tu es gentil.'], ['Chi culuri ti piaci?', 'Quelle couleur te plaît ?', 'U culuri d’a petra quannu scura.', 'La couleur de la pierre quand le soir tombe.']] },
  { id: 'lucas', name: 'Lucas', role: 'Voyageur', walk: [[2, -92], [4, -104], [6.5, -114], [4, -126], [5, -138], [3, -112]], pitch: 1, v: 1.5,
    look: { skin: '#f6d0b0', hair: '#c79a55', style: 'messy', top: '#7fb7d9', legs: '#d9c08c', shorts: true, camera: true, sleeve: 'short', pack: '#4c6a4e', shoes: '#8a5a3c', cut: 'banane' },
    open: ['Comu si dici « merci » in sicilianu?', 'Comment dit-on « merci » en sicilien ?'],
    ask: [['Si dici « grazzi ».', 'On dit « grazzi ».', 'Grazzi assà! Parri bonu!', 'Merci beaucoup ! Tu parles bien !'], ['Un lu sacciu.', 'Je ne sais pas.', 'Allura spiamu a na nonna!', 'Alors demandons à une grand-mère !']] },
  { id: 'ninu', name: 'Zu Ninu', role: 'Gardien des oliviers', at: [6.2, -146.6], face: -.6, pitch: .72,
    look: { skin: '#d49a6e', hair: '#ece8e4', top: '#7f9a5a', legs: '#6b5a48', hat: 'coppola', hatCol: '#4d5a4a', stick: true, old: true, tash: 'tombante', cut: 'court' },
    open: ['St’àrvulu d’alivu è vecchiu assà.', 'Cet olivier est très vieux.'],
    ask: [['Cu u chiantau?', 'Qui l’a planté ?', 'Cu u sapi! Ma l’ogliu u fazzu iu.', 'Qui sait ! Mais l’huile, c’est moi qui la fais.'], ['È beddra l’umbra.', 'L’ombre est agréable.', 'Assèttati e arripòsati. Un c’è prescia.', 'Assieds-toi et repose-toi. Rien ne presse.']] },
];
const BYE = ['Ni videmu!', 'À bientôt !'];
const npcs = PEOPLE.map(d => {
  const p = makePerson(d.look), [x, z] = d.at || d.walk[0]; p.d = d; p.pos.set(x, 0, z); p.h = p.home = d.face || 0; p.wp = 1; p.wait = 0; p.asked = new Set(); return p;
});
{ // chevalet de Rusidda
  const B = new Build(), x = -3.4, z = -78.6, y = terrain(x, z), W = C('#b9804e'), at = (...a) => M4(x, y, z, 0, Math.PI / 2 + .1, 0).multiply(M4(...a));
  for (const s of [-1, 1]) B.add(cyl(.02, .025, 1.5, 6), at(s * .22, .72, 0, .15, 0, s * .12), W); B.add(cyl(.02, .025, 1.45, 6), at(0, .68, -.3, -.28), W); B.add(rbox(.72, .56, .04, .01), at(0, 1.05, .1, -.12), C('#fffaf0')); B.add(rbox(.66, .26, .02, .005), at(0, 1.17, .115, -.12), C('#8fcbe0')); B.add(rbox(.66, .2, .02, .005), at(0, .92, .143, -.12), C('#d9c27a')); for (let i = 0; i < 5; i++) B.add(rbox(.045, .24, .02, .005), at(-.2 + i * .1, 1.03, .142, -.12), C('#e0a060')); B.add(rbox(.6, .05, .1, .02), at(0, .75, .16), W);
  scene.add(B.mesh(MAT.prop)); circle(x, z, .45);
}
const goats = [['#fbf3e4', 1, 14, 14], ['#f3e4cb', .92, 16.5, 17], ['#fff8ec', .8, 13.5, 20.5], ['#ecd7b6', 1.05, 18, 12]].map(([c, s, x, z]) => { const g = makeGoat(c, s); g.pos.set(x, 0, z); g.hx = x; g.hz = z; g.tx = x; g.tz = z; return g; });
// ───────────────────────── 5. Aragona (Raona) : une scène à part, construite au premier trajet en taxi ─────────────────────────
// Repère d'Aragona : -z = nord (vers le haut), +x = est. Rues vraies, distances resserrées :
//   Via Francesco Crispi (crispi.js) entre Via Luciano Manara et Via Garibaldi.
//   Via Roma et le bar Europa au sud, Via Garibaldi, Piazza Umberto I au nord-est, Via Andrea Costa, Via Vittoria Colonna (la rue rouge), Via Luciano Manara, Via Indipendenza.
const slopeRoma = z => clamp((60 - z) / 64) * 1.5, slopeCol = x => x >= -5 ? 1.5 : x >= -47 ? 1.5 + (-5 - x) * .112 : 6.2 + Math.min(10, Math.ceil(-47 - x)) * .18;
const slopeCosta = x => lerp(3, 8, clamp((-4 - x) / 54)), slopeInd = z => 3 - clamp(Math.ceil((-89 - z) / 1.1), 0, 20) * .2;
const REG = [
  { k: 'chiesa', b: [5.5, 15.7, -107.4, -89], y: () => 3 }, { k: 'chiesa', b: [9.9, 11.3, -90.5, -86.8], y: () => 3 }, // zones où l'on marche : [x0, x1, z0, z1, hauteur]. La première qui contient le point gagne
  { k: 'lane', b: [-25.9, -23, -22.45, -11.6], y: (x, z) => lerp(slopeCol(-24.9) + clamp((-13 - z) / 10) * .32, slopeCol(x), ss(-15.2, -13.1, z)) }, { k: 'lane', b: [-25.9, -22.6, -22.45, -19.4], y: (x, z) => lerp(slopeCol(-24.9) + clamp((-13 - z) / 10) * .32, slopeCol(x), ss(-15.2, -13.1, z)) }, { k: 'lane', b: [-25.9, -22.4, -16, -11.6], y: (x, z) => lerp(slopeCol(-24.9) + clamp((-13 - z) / 10) * .32, slopeCol(x), ss(-15.2, -13.1, z)) },
  { k: 'bar', b: [7.8, 12.45, 35.95, 43.02], y: () => slopeRoma(40) + .14 }, { k: 'bar', b: [4.9, 12.45, 40.15, 43.02], y: () => slopeRoma(40) + .14 }, { k: 'bar', b: [3.4, 6.2, 41.02, 42.6], y: () => slopeRoma(40) + .14 }, { k: 'bar', b: [4.9, 7.5, 36, 39.8], y: () => slopeRoma(40) + .14 }, { k: 'bar', b: [3.4, 6.2, 36.85, 39.35], y: () => slopeRoma(40) + .14 }, { k: 'bar', b: [5.65, 7, 39, 41], y: () => slopeRoma(40) + .14 },
  { k: 'ind', b: [-3.4, 2.4, -119, -87], y: (x, z) => slopeInd(z) }, { k: 'piazza', b: [-4, 33, -88, -52], y: () => 3 }, { k: 'piazza', b: BELV, y: () => 3 }, { k: 'costa', b: [-63.4, 33, -53, -47], y: x => slopeCosta(x) },
  { k: 'manara', b: [-63.4, -57.6, -53, -5.5], y: () => 8 }, { k: 'col', b: [-62, -3, -13, -6.4], y: x => slopeCol(x) }, { k: 'gar', b: [-3, 3, -52, -10], y: (x, z) => lerp(1.5, 3, clamp((-13 - z) / 34)) },
  { k: 'crispi', b: [CX[0] - .8, CX[1] + .8, ...CZ], y: slopeCrispi }, // entre Manara et Garibaldi (crispi.js)
  { k: 'gemma', b: GEMMA, y: () => .14 }, { k: 'crispi', b: SLARGO, y: slopeCrispi }, // place du jumelage, placette de Via Crispi (entrata.js)
  { k: 'roma', b: [-4.5, 4.5, -13.2, FINE], y: (x, z) => slopeRoma(z) + (Math.abs(x) > 2.75 && z > -3 ? .14 : 0) },
];
const inR = (r, x, z, e = 0) => x >= r.b[0] + e && x <= r.b[1] - e && z >= r.b[2] + e && z <= r.b[3] - e;
const nearR = (x, z, e = 0) => { let q = null, bd = 1e9; for (const r of REG) { const cx = clamp(x, r.b[0] + e, r.b[1] - e), cz = clamp(z, r.b[2] + e, r.b[3] - e), d = Math.hypot(x - cx, z - cz); if (d < bd) { bd = d; q = { r, x: cx, z: cz, d }; } } return q; };
const nearT = (x, z) => { const q = nearR(x, z), X = clamp(x, -19, 9), Z = clamp(z, 60, 122), d = Math.hypot(x - X, z - Z); return d < q.d ? { r: { y: () => 0 }, x: X, z: Z, d } : q; }; // le terrain, qui va plus loin que la rue où l'on marche
function groundA(x, z) { for (const r of REG) if (inR(r, x, z)) return r.y(x, z); const q = nearR(x, z); return q.r.y(q.x, q.z); }
const regAt = (x, z) => { for (const r of REG) if (inR(r, x, z)) return r.k; return nearR(x, z).r.k; };
function stayA(p, r) { if (REG.some(q => inR(q, p.x, p.z, r))) return; const q = nearR(p.x, p.z, r); p.x = q.x; p.z = q.z; }

const paneMat = new THREE.MeshStandardMaterial({ color: '#3a4654', emissive: '#ffb45e', emissiveIntensity: 0, roughness: .25 });
const RA_ = { solids: [], npcs: [], dogs: [], signs: [], seats: [], places: [], hide: null, group: null, pools: null };

function* buildRaona() { // construit par morceaux : chaque « yield » laisse la carte du trajet s'animer
  while (RIDE.on && !aReady) yield; // les personnages d'Aragona finissent d'arriver
  const had = new Set(scene.children), keep = seed; seed = 4242;
  const { solids: S, seats, signs: SG } = RA_, circ = (x, z, r) => S.push({ x, z, r }), rec = (x, z, w, d) => S.push({ x, z, w: w / 2, d: d / 2 });
  const lc = c => typeof c === 'string' ? C(c) : c;
  // ── Matières : enduit, pierre de taille, moellons
  const masonry = (rows, ir) => canvasTex(512, 512, (g, W) => { g.fillStyle = '#8f8474'; g.fillRect(0, 0, W, W); const h = W / rows; for (let j = 0; j < rows; j++) { let x = -h2(j, 5) * h * 2; while (x < W) { const w = h * (ir ? .7 + h2(x, j) * 1.3 : 1.2 + h2(x, j) * 1.4), v = 188 + h2(x + 3, j) * 58; for (const o of [0, W]) { g.fillStyle = `rgb(${v},${v * .985},${v * .95})`; g.beginPath(); const p = ir ? 3 : 1.6, hh = h - p * 2 - (ir ? h2(x, j + 9) * h * .22 : 0); g.roundRect(x + p + (x < 0 ? o : 0), j * h + p, w - p * 2, hh, ir ? h * .32 : 3); g.fill(); } x += w; } } for (let i = 0; i < 5200; i++) { const v = h2(i, 1) > .5 ? 255 : 70; g.fillStyle = `rgba(${v},${v},${v * .9},.13)`; const r = 1 + h2(i, 4) * 4; g.fillRect(h2(i, 2) * W, h2(i, 3) * W, r, r * .8); } }, true);
  const PM = (map, k = 1, up = true) => patch(new THREE.MeshStandardMaterial({ map, normalMap: stoneNrm, normalScale: new THREE.Vector2(k, k), vertexColors: true, roughness: .92, side: THREE.DoubleSide, shadowSide: THREE.BackSide }), { fade: true, wall: true, uplight: up });
  const T = { ash: PM(masonry(8, false), .7), rub: PM(masonry(12, true), .9, false), plast: PM(stoneTex, .9, false), prop: MAT.prop, cloth: patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), { fade: true, wall: true }), metal: patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .35 }), { fade: true, wall: true }), glass: new THREE.MeshStandardMaterial({ color: '#9fc4d8', transparent: true, opacity: .15, roughness: .08, depthWrite: false }) };
  const Bs = { ash: new Build(true), rub: new Build(true), plast: new Build(true), prop: new Build(), cloth: new Build(), metal: new Build(), glass: new Build(), pane: new Build(), globe: new Build() };
  const { ash, rub, plast, prop, cloth, metal, glass, pane, globe } = Bs;
  const frame = (x, y, z, ry) => { const F = M4(x, y, z, 0, ry); return (...a) => F.clone().multiply(M4(...a)); };
  const box = (B, m, w, h, d, c, b = .02) => B.add(b ? rbox(w, h, d, b) : new THREE.BoxGeometry(w, h, d), m, lc(c));
  const rod = (B, a, b, r, c, n = 6) => { const A = new V3(...a), D = new V3(...b).sub(A), l = D.length(), g = cyl(r, r, l, n, r < .03); g.translate(0, l / 2, 0); B.add(g, new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), D.normalize()), new V3(1, 1, 1)), lc(c)); };
  const wp = (at, x, y, z) => new V3().applyMatrix4(at(x, y, z)).toArray();
  const wire = (a, b, sag = .3, r = .014, c = '#3b3836') => { const n = 7; let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)]; rod(prop, p, q, r, c, 4); p = q; } };
  const blob = (r, n = 11, sx = 1, sy = 1) => { const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i % n / n * 6.283, q = r * (.65 + .5 * h2(i % n, r * 37 + seed % 97)); i ? s.lineTo(Math.cos(a) * q * sx, Math.sin(a) * q * sy) : s.moveTo(Math.cos(a) * q * sx, Math.sin(a) * q * sy); } return new THREE.ShapeGeometry(s); };
  const plane = (tex, w, h, m, o = {}) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), patch(new THREE.MeshStandardMaterial({ map: tex, roughness: .6, ...o }), { fade: true, wall: true })); q.applyMatrix4(m); q.receiveShadow = true; scene.add(q); return q; };
  const weeds = [], tufts = [], poolL = [];
  const weed = (x, z, s = 1, y) => weeds.push([x, z, s * rnd(.8, 1.25), rnd(6), y]), tuftAt = (x, z, s = 1, y) => tufts.push([x, z, s * rnd(.7, 1.3), rnd(6), y]);

  // ── Éléments de façade. at = repère de la façade : x le long du mur, y vers le haut, z vers la rue
  const louvre = (at, x, y, w, h, c, o = {}) => { // persienne sicilienne à deux battants
    const col = lc(c), dk = col.clone().multiplyScalar(.45); box(prop, at(x, y + h / 2, .03), w + .16, h + .12, .08, o.frame || col.clone().multiplyScalar(.8)); box(prop, at(x, y + h / 2, .075), w, h, .03, dk, 0);
    for (const s of [-1, 1]) { const cx = x + s * w / 4, lw = w / 2 - .04; for (const q of [-1, 1]) box(prop, at(cx + q * (lw / 2 - .035), y + h / 2, .1), .07, h, .05, col, .01); const lo = o.panel ? h * .24 : .06; box(prop, at(cx, y + lo / 2 + .02, .1), lw - .1, lo, .045, col, .01); box(prop, at(cx, y + h - .04, .1), lw, .08, .05, col, .01); const n = Math.round((h - lo) / .1); for (let i = 0; i < n; i++) box(prop, at(cx, y + lo + .08 + i / n * (h - lo - .14), .1, .6), lw - .12, .065, .018, col, 0); }
  };
  const roller = (at, x, y, w, h, c, o = {}) => { const col = lc(c); box(plast, at(x, y + h / 2, .01), w + .3, h + .15, .1, o.frame || '#e2d6c0'); box(prop, at(x, y + h / 2, .06), w, h, .04, col.clone().multiplyScalar(.7), 0); const st = o.step || .13, n = Math.round(h / st); for (let i = 0; i < n; i++) box(prop, at(x, y + (i + .5) * st, .085, .16), w - .04, st * .82, .03, col, .008); };
  const doorW = (at, x, y, w, h, c, o = {}) => { const col = lc(c); if (o.stone) { box(ash, at(x - w / 2 - .12, y + h / 2, .03), .24, h + .1, .14, '#e6d3ae'); box(ash, at(x + w / 2 + .12, y + h / 2, .03), .24, h + .1, .14, '#e6d3ae'); if (o.arch) ash.add(new THREE.TorusGeometry(w / 2 + .12, .12, 6, 14, Math.PI), at(x, y + h, .03), C('#e6d3ae')); else box(ash, at(x, y + h + .14, .04), w + .55, .26, .18, '#e6d3ae'); } if (o.arch) prop.add(new THREE.CircleGeometry(w / 2, 16, 0, Math.PI), at(x, y + h, .05), col.clone().multiplyScalar(.6));
    box(prop, at(x, y + h / 2, .04), w, h, .05, col.clone().multiplyScalar(.62), 0); for (const s of [-1, 1]) { box(prop, at(x + s * w / 4, y + h / 2, .07), w / 2 - .03, h - .04, .04, col, .015); for (const [a, b] of [[.18, .24], [.52, .32], [.84, .18]]) box(prop, at(x + s * w / 4, y + h * a, .1), w / 2 - .18, h * b, .03, col.clone().multiplyScalar(1.12), .02); } prop.add(sph(.035, 8, 6), at(x + .07, y + h * .48, .13), C('#c9a55a')); };
  const hole = (at, x, y, w, h) => { box(prop, at(x, y + h / 2, -.0), w, h, .06, '#221c1a', 0); box(ash, at(x, y - .05, .06), w + .2, .1, .2, '#d9c49a'); }; // baie béante d'une maison abandonnée
  const win = (at, x, y, w, h, c = '#7a5236', lit = false) => { box(plast, at(x, y + h / 2, .005), w + .2, h + .2, .07, '#efe4cc'); (lit ? pane : prop).add(new THREE.PlaneGeometry(w, h), at(x, y + h / 2, .045), C(lit ? '#ffffff' : '#46525c')); for (const s of [-.5, 0, .5]) box(prop, at(x + s * (w - .06), y + h / 2, .06), .06, h, .05, c, 0); for (const s of [0, 1]) box(prop, at(x, y + s * (h - .06) + .03, .06), w, .06, .05, c, 0); box(ash, at(x, y - .04, .08), w + .24, .07, .2, '#e2d2b2'); };
  const balcony = (at, x, y, w, d, o = {}) => { // plancher et garde-corps ; belly = ferronnerie bombée à volutes
    const ic = o.iron || '#54463f'; plast.add(rbox(w, .16, d, .03), at(x, y - .08, d / 2), C(o.slab || '#d3c2a2'), (p, n) => n.y < -.5 ? .62 : 1); if (o.belly) plast.add(rbox(w - .3, .14, d - .25, .04), at(x, y - .22, d / 2 - .1), C(o.slab || '#d3c2a2'), () => .72); else for (const s of [-1, 0, 1]) box(ash, at(x + s * (w / 2 - .25), y - .26, d * .35), .14, .22, d * .6, '#cdb88f');
    const H = .98, rail = (a, b, h) => rod(prop, wp(at, ...a), wp(at, ...b), .025, ic, 5), X0 = x - w / 2 + .05, X1 = x + w / 2 - .05, Z = d - .05; for (const h of [.08, H]) { rail([X0, y + h, Z], [X1, y + h, Z]); rail([X0, y + h, 0], [X0, y + h, Z]); rail([X1, y + h, 0], [X1, y + h, Z]); }
    const bar = (px, pz, ox, oz) => { if (!o.belly) return rod(prop, wp(at, px, y + .08, pz), wp(at, px, y + H, pz), .013, ic, 4); const P = [[0, .06], [.13, .2], [.17, .34], [.1, .55], [.02, .78], [0, .98]].map(([b, h]) => new V3(px + ox * b, y + h, pz + oz * b)); prop.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 7, .014, 4), at(), C(ic)); for (const h of [.06, 1.03]) prop.add(new THREE.TorusGeometry(.045, .012, 4, 8), at(px + ox * .02, y + h + .02, pz + oz * .02, 0, ox ? 0 : Math.PI / 2), C(ic)); };
    const st = o.belly ? .145 : .17, n = Math.round((X1 - X0) / st), m = Math.round(Z / st); for (let i = 0; i <= n; i++) bar(lerp(X0, X1, i / n), Z, 0, 1); for (let i = 1; i < m; i++) { bar(X0, i / m * Z, -1, 0); bar(X1, i / m * Z, 1, 0); }
    if (o.pots) for (let i = 0; i < o.pots; i++) { const px = lerp(X0 + .2, X1 - .2, (i + .5) / o.pots); prop.add(cyl(.12, .085, .2, 10), at(px, y + .1, Z - .16), C('#c56a42')); for (let k = 0; k < 5; k++) prop.add(sph(.09, 7, 5), at(px + rnd(-.09, .09), y + .28 + rnd(.08), Z - .16 + rnd(-.08, .08)), C(k > 2 ? pick(['#e2486a', '#f08a3c', '#f3d5dd']) : '#5f8f46')); }
    if (o.wash) { const cs = ['#3f6fd0', '#f7f4ec', '#d9566a', '#f7f4ec', '#8fc4e8']; rail([X0, y + H + .16, Z + .22], [X1, y + H + .16, Z + .22]); for (let i = 0; i < 5; i++) { const cw = .3, px = lerp(X0 + .2, X1 - .2, i / 4), q = new THREE.PlaneGeometry(cw, rnd(.45, .75), 2, 3); q.translate(0, -q.parameters.height / 2, 0); cloth.add(q, at(px, y + H + .16, Z + .22, rnd(-.06, .06), 0, rnd(-.04, .04)), C(cs[i])); } } };
  const acUnit = (at, x, y) => { box(prop, at(x, y, .28), .78, .55, .32, '#efece4', .04); prop.add(cyl(.2, .2, .03, 18), at(x - .1, y, .45, Math.PI / 2), C('#c9c8c4')); for (let i = 0; i < 4; i++) prop.add(new THREE.TorusGeometry(.05 + i * .045, .008, 4, 14), at(x - .1, y, .47), C('#8d8f92')); box(prop, at(x + .27, y - .15, .45), .1, .1, .02, '#2f4a9a', 0); box(prop, at(x, y - .32, .2), .7, .04, .34, '#8a8884', 0); };
  const pipe = (at, x, y0, y1, c = '#e9e3d6', c2) => { rod(prop, wp(at, x, y0 + (c2 ? 1.75 : 0), .09), wp(at, x, y1, .09), .06, c, 9); if (c2) rod(prop, wp(at, x, y0, .1), wp(at, x, y0 + 1.8, .1), .075, c2, 9); for (let y = y0 + 1; y < y1; y += 1.3) prop.add(cyl(.085, .085, .05, 9), at(x, y, .09), C('#8d8880')); };
  const antenna = (x, y, z, h = 1.7, ry = 0) => { const a = frame(x, y, z, ry); rod(prop, wp(a, 0, 0, 0), wp(a, 0, h, 0), .02, '#8c8f92', 5); rod(prop, wp(a, -.5, h - .1, 0), wp(a, .5, h - .1, 0), .012, '#9a9da0', 4); for (let i = 0; i < 6; i++) rod(prop, wp(a, -.45 + i * .18, h - .1, -.28 + i * .02), wp(a, -.45 + i * .18, h - .1, .28 - i * .02), .009, '#9a9da0', 4); };
  const tank = (x, y, z, c = '#a9b4b8') => { prop.add(cyl(.5, .5, .85, 16), M4(x, y + .45, z), C(c)); prop.add(sph(.5, 16, 8, 0, 6.283, 0, 1.57), M4(x, y + .87, z, 0, 0, 0, 1, .35, 1), C(c)); };
  const dish = (at, x, y) => { prop.add(new THREE.SphereGeometry(.5, 18, 6, 0, 6.283, 0, .72), at(x, y, .48, Math.PI / 2 - .3, 0, .3), C('#8f7f78')); rod(prop, wp(at, x, y - .1, .05), wp(at, x, y, .3), .02, '#6d6662', 5); rod(prop, wp(at, x, y - .3, .35), wp(at, x, y + .05, .62), .012, '#6d6662', 4); };
  const lantern = (at, x, y) => { // lanterne de fer forgé sur sa console à volutes
    const ic = C('#3c302b'); rod(prop, wp(at, x, y, .04), wp(at, x, y + .35, 1.25), .028, ic); rod(prop, wp(at, x, y - .42, .04), wp(at, x, y + .16, .72), .02, ic); rod(prop, wp(at, x, y - .5, .04), wp(at, x, y + .1, .04), .03, ic); for (const [q, r, h] of [[.22, .12, -.08], [.48, .1, .05], [.72, .075, .13], [.92, .055, .19]]) prop.add(new THREE.TorusGeometry(r, .014, 5, 14), at(x, y + h, q, 0, Math.PI / 2), ic);
    const L = at(x, y + .72, 1.25), l = (...a) => L.clone().multiply(M4(...a)); globe.add(cyl(.17, .1, .4, 6), l(0, 0, 0), C('#ffffff')); prop.add(cyl(.02, .25, .16, 6), l(0, .29, 0), ic); prop.add(sph(.045, 8, 6), l(0, .39, 0), ic); prop.add(cyl(.11, .06, .1, 6), l(0, -.24, 0), ic); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const A = new V3(Math.sin(a) * .18, .2, Math.cos(a) * .18).applyMatrix4(L), B = new V3(Math.sin(a) * .11, -.2, Math.cos(a) * .11).applyMatrix4(L); rod(prop, A.toArray(), B.toArray(), .013, ic, 4); }
    const p = new V3().applyMatrix4(L); poolL.push([p.x, p.z, 3.4]); };
  const streetSign = (txt, m) => plane(canvasTex(512, 256, (g) => { g.fillStyle = '#f4f1e8'; g.beginPath(); g.roundRect(6, 6, 500, 244, 34); g.fill(); g.strokeStyle = '#2b459c'; g.lineWidth = 9; g.beginPath(); g.roundRect(22, 22, 468, 212, 24); g.stroke(); g.fillStyle = '#22398c'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = txt.split(' '), a = w[0], b = w.slice(1).join(' '); g.font = 'italic 700 62px Georgia,serif'; g.fillText(a, 256, 84); let s = 74; g.font = `italic 700 ${s}px Georgia,serif`; while (g.measureText(b).width > 430) g.font = `italic 700 ${--s}px Georgia,serif`; g.fillText(b, 256, 168); }), .92, .46, m, { transparent: true });
  const mural = (p, n, ly) => (.8 + .28 * fbm((p.x + p.z) * .55 + 7, p.y * .5)) * (n.y < -.5 ? .6 : 1);

  // ── Une maison de rangée. face : 0 sud, 1 est, 2 nord, 3 ouest (le côté où elle regarde la rue)
  const RY = [0, Math.PI / 2, Math.PI, -Math.PI / 2], NV = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const PAL = { old: ['#dcc094', '#d3b68a', '#cdb795', '#dfc9a4', '#c9ae86'], roma: ['#e3c28a', '#ecdcba', '#dfb796', '#f0e5ce', '#e6cf9f', '#dbb097'], costa: ['#e0b7a2', '#e6cf9c', '#eddcbb', '#d9b27c', '#e9d9a6'] };
  function roofTiles(at, w, d, y, sl = .22) { const n = Math.round((w + .5) / .27), g = new THREE.PlaneGeometry(w + .5, Math.hypot(d, d * sl) + .45, n * 2, 1), P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, (Math.round((P.getX(k) / (w + .5) + .5) * n * 2) % 2) * .09); g.computeVertexNormals(); prop.add(g, at(0, y + d * sl / 2 + .04, -d / 2 + .1, -Math.PI / 2 + Math.atan(sl)), C(pick(['#c07a52', '#b87350', '#c98a60', '#b98a68'])), p => .8 + .35 * h2(Math.round(p.x * 3), Math.round(p.z * 3))); }
  function house(o) {
    const { face, w, h, d = 7 } = o, [nx, nz] = NV[face], ry = RY[face], y = o.y ?? groundA(o.x + nx * .4, o.z + nz * .4), at = frame(o.x, y, o.z, ry), B = o.wall === 'rub' ? rub : o.wall === 'ash' ? ash : plast, col = lc(o.col);
    const gy = q => { if (o.y !== undefined) return 0; const p = new V3(q, 0, .4).applyMatrix4(at()); return groundA(p.x, p.z) - y; };
    B.add(new THREE.BoxGeometry(w, h + 3.5, d, Math.ceil(w * 1.4), Math.ceil(h * 1.2), 3), at(0, h / 2 - 1.75, -d / 2), col, (p, n, ly) => { const v = p.y - y; return mural(p, n) * (.74 + .26 * ss(-.3, 1.3, v - gy(0))) * (1 - .18 * ss(.62, .8, noise((p.x + p.z) * 1.6, 3)) * ss(h * .45, h, v)); });
    if (o.roof === 'tile') { roofTiles(at, w, d, h); for (const s of [-1, 1]) { const sh = new THREE.Shape([[0, 0], [-d, 0], [-d, d * .22]].map(p => new THREE.Vector2(...p))); B.add(new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }), at(s * (w / 2 - .07) - .06, h, 0, 0, -Math.PI / 2 * -1 + Math.PI, 0), col); } } else { box(B, at(0, h + .06, .06), w + .16, .16, .3, col.clone().multiplyScalar(1.12), .03); if (rnd() > .45) box(B, at(0, h + .3, -.12), w - .1, .5, .16, col); }
    if (o.plinth) box(o.plinth === 'ash' ? ash : plast, at(0, (o.ph || 1) / 2 - 1, .02), w + .02, (o.ph || 1) + 2, .1, o.pc || '#cbb590', 0);
    for (let i = 0; i < (o.peel || 0); i++) { const r = rnd(.25, .75); rub.add(blob(r, 12, 1.3), at(rnd(-w / 2 + .8, w / 2 - .8), rnd(.6, h - .8), .012), C(pick(['#d3bb90', '#c4a97e', '#b9a27c']))); }
    for (const [k, x, yy, ...a] of o.it || []) { const g = yy === null ? gy(x) : yy; ({ l: louvre, r: roller, d: doorW, w: win, h: hole, b: balcony })[k](at, x, g, ...a); }
    if (o.pipe) pipe(at, w / 2 - .14, -.1, h, pick(['#e9e3d6', '#c98f78', '#a9a49a'])); if (o.ant) antenna(o.x - nx * d * .5, y + h, o.z - nz * d * .5, rnd(1.4, 2.4), rnd(3)); if (o.tank) tank(o.x - nx * d * .6, y + h, o.z - nz * d * .6, pick(['#a9b4b8', '#4f7fae', '#d7d3c8']));
    if (o.ivy) for (let i = 0; i < o.ivy; i++) { const p = wp(at, rnd(-w / 2, w / 2), 0, .1); weed(p[0], p[2], rnd(.9, 1.7), y + rnd() * (o.ivyH || 1.5)); }
    return { at, y, gy };
  }
  const BR = ['#5b3b2a', '#6b4530', '#7a5236', '#8d4a34'], GR = ['#4f7a63', '#3f6a58', '#6f8f7c'];
  function auto(face, fix, a, b, st) { // remplit un côté de rue de maisons variées
    let q = a; while (b - q > 2.6) {
      let w = Math.min(b - q, rnd(4.6, 6.8)); if (b - q - w < 2.8) w = b - q; const c = q + w / 2, x = face % 2 ? fix : c, z = face % 2 ? c : fix, old = st === 'old' || st === 'ruin', ruin = st === 'ruin' ? rnd() > .3 : st === 'old' && rnd() > .72, fl = old ? 2 : rnd() > .45 ? 3 : 2, h = fl * 2.75 + rnd(.2, .7), it = [], c1 = pick(ruin ? [...GR, '#8a7a66'] : rnd() > .75 ? GR : BR);
      const dx = w > 5 ? w / 4 + .1 : 0; if (st === 'roma') { rnd() > .45 ? it.push(['r', -dx, null, 2.2, 2.45, pick(['#c9c5b8', '#b9b3a4', '#ded8c8'])], ['d', dx + .15, null, 1.05, 2.3, pick(BR), { stone: true }]) : it.push(['d', -dx, null, 1.2, 2.4, pick(BR), { stone: true, arch: true }], ['w', dx, 1, 1, 1.1, '#7a5236', true]); } else { it.push(['d', -dx, null, 1.15, 2.05, ruin ? pick(GR) : pick([...BR, '#a8452f']), { stone: true, arch: rnd() > .55 }]); if (dx) it.push(ruin ? ['h', dx, .9, .8, .95] : ['l', dx, 1, .95, 1.25, c1]); }
      for (let f = 1; f < fl; f++) { const Y = f * 2.75 + .12, big = rnd() > .4; if (ruin && rnd() > .5) { it.push(['h', -dx, Y, .95, 1.9]); if (dx) it.push(['h', dx, Y + .6, .8, 1]); continue; } const lit = rnd() > .5; if (big || !dx) { it.push(['b', dx ? -dx : 0, Y, Math.min(w - .7, 2.4), .85, { iron: pick(['#54463f', '#8b8780', '#3f4a48']), pots: rnd() > .5 && !ruin ? 3 : 0, wash: rnd() > .74 && !ruin }], ['l', dx ? -dx : 0, Y, 1.05, 2, c1]); if (dx) it.push(lit ? ['w', dx, Y + .75, .85, 1.05, '#7a5236', true] : ['l', dx, Y + .7, .9, 1.2, c1]); } else { it.push(['l', -dx, Y + .65, .95, 1.25, c1]); if (dx) it.push(lit ? ['w', dx, Y + .7, .9, 1.1, '#7a5236', true] : ['l', dx, Y + .65, .95, 1.25, c1]); } }
      house({ face, x, z, w: w - .04, h, d: 7.2, col: pick(PAL[old ? 'old' : st]), wall: ruin && rnd() > .35 ? 'rub' : 'plast', roof: old && rnd() > .3 ? 'tile' : 'flat', plinth: rnd() > .5 ? 'ash' : 0, ph: rnd(.7, 1.2), it, peel: ruin ? 5 : old ? 2 : 0, pipe: rnd() > .4, ant: rnd() > .55, tank: rnd() > .7, ivy: ruin ? 7 : 0, ivyH: ruin ? 2.4 : .1 });
      if (old) for (let i = 0; i < 4; i++) { const u = rnd(q, q + w), [nx, nz] = NV[face]; const X = face % 2 ? fix + nx * .22 : u, Z = face % 2 ? u : fix + nz * .22; rnd() > .5 ? weed(X, Z, rnd(.4, .8)) : tuftAt(X, Z, 1.1); }
      q += w; } }

  yield;
  // ───────── La maison de Via Vittoria Colonna, d'après des photos de la vraie maison
  const HX = -26, HZ = -13, hy0 = slopeCol(-26.2), HW = 5.8;
  { const spat = (g, W, H, n, cols, a) => { for (let i = 0; i < n; i++) { g.globalAlpha = a; g.fillStyle = cols[i % cols.length]; const r = 1 + rnd(3.4); g.beginPath(); g.ellipse(rnd(W), rnd(H), r, r * rnd(.5, 1), rnd(3), 0, 7); g.fill(); } g.globalAlpha = 1; };
    const stain = (g, x, y, rx, ry, c, a) => { for (let i = 0; i < 26; i++) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.ellipse(x + rnd(-rx, rx) * .7, y + rnd(-ry, ry) * .7, rx * rnd(.2, .5), ry * rnd(.2, .5), rnd(3), 0, 7); g.fill(); } g.globalAlpha = 1; };
    const ragged = (g, x, y, rx, ry, c, sd) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.283, q = .6 + .62 * noise(Math.cos(a) * 2 + sd, Math.sin(a) * 2 + sd); g.lineTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); } g.fill(); };
    const px = 128, wallTex = (w, h, f) => canvasTex(Math.round(w * px), Math.round(h * px), (g, W, H) => { g.setTransform(1, 0, 0, 1, 0, 0); f(g, W, H, m => m * px, m => H - m * px); });
    const wallMat = (t, w, h) => { const n = stoneNrm.clone(); n.repeat.set(w * .8, h * .8); n.needsUpdate = true; return patch(new THREE.MeshStandardMaterial({ map: t, normalMap: n, normalScale: new THREE.Vector2(2.1, 2.1), roughness: .95, side: THREE.DoubleSide, shadowSide: THREE.BackSide }), { fade: true, wall: true }); };
    const wall = (g, t, w, h, m) => { const q = new THREE.Mesh(g, wallMat(t, w, h)); q.applyMatrix4(m); q.castShadow = q.receiveShadow = true; scene.add(q); };
    const LH = 6.1, SK = 1.1; // hauteur à la gouttière ; partie enterrée
    // façade sur la rue
    const tS = wallTex(HW, 8, (g, W, H, X, Y) => { const G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, '#c3aa7c'); G.addColorStop(.42, '#d0b484'); G.addColorStop(.6, '#dcc0a0'); G.addColorStop(1, '#d9bda2'); g.fillStyle = G; g.fillRect(0, 0, W, H); spat(g, W, H, 9000, ['#f1dfbd', '#a98d62', '#c7a878', '#e4cfa9'], .3); stain(g, X(.7), Y(6), X(.9), X(1.2), '#8f8062', .1); stain(g, X(2.4), Y(3.7), X(2), X(.35), '#a5613c', .11); stain(g, X(5.2), Y(4.6), X(.5), X(1.2), '#8d7a5c', .09);
      ragged(g, X(4.9), Y(3.15), X(.5), X(.24), '#a88f69', 2); ragged(g, X(5.35), Y(2.9), X(.3), X(.4), '#b8a27c', 5); ragged(g, X(.55), Y(2.9), X(.24), X(.26), '#b09873', 8); ragged(g, X(1.35), Y(2.5), X(.3), X(.17), '#a58c66', 11); g.fillStyle = '#8c8378'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, Y(SK + 1.3)); for (let i = 0; i <= 60; i++) g.lineTo(W * i / 60, Y(SK + 1.42 - i * .002 + noise(i * .7, 2) * .09)); g.lineTo(W, H); g.fill(); g.save(); g.beginPath(); g.rect(0, Y(SK + 1.4), W, H); g.clip(); spat(g, W, H, 6000, ['#b0a79a', '#6f675e', '#a08f7c'], .35); g.restore(); ragged(g, X(5.4), Y(SK + 1.5), X(.35), X(.3), '#c6b196', 21); });
    const at = frame(HX - HW / 2, hy0, HZ, 0), fs = new THREE.Shape([[-HW / 2, -SK], [HW / 2, -SK], [HW / 2, LH], [-HW / 2 + 1.4, LH + .55], [-HW / 2, LH + .6]].map(p => new THREE.Vector2(...p))), fg = new THREE.ShapeGeometry(fs), uv = fg.attributes.uv, fp = fg.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, (fp.getX(k) + HW / 2) / HW, (fp.getY(k) + SK) / 8); wall(fg, tS, HW, 8, at());
    // mur sur la ruelle, en plein soleil
    const EL = 9.6, tE = wallTex(EL, LH + SK, (g, W, H, X, Y) => { const G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, '#e2bd78'); G.addColorStop(.38, '#e6c587'); G.addColorStop(.52, '#eedcba'); G.addColorStop(.78, '#f0e4cc'); G.addColorStop(1, '#e2d3b8'); g.fillStyle = G; g.fillRect(0, 0, W, H); spat(g, W, H, 17000, ['#fbeed0', '#c49c5c', '#dcb878', '#f6e6c4'], .3); stain(g, X(6.6), Y(4.4), X(2.6), X(1.4), '#dcae62', .06); stain(g, X(2.2), Y(3.2), X(2.2), X(.7), '#fbf3e2', .12);
      for (const [x, y0, l] of [[3.35, LH + SK, 1.9], [5.7, LH + SK, 1.2], [7.4, LH + SK, 1.4], [.35, LH + SK, 1.5]]) for (let i = 0; i < 24; i++) { g.globalAlpha = .09; g.fillStyle = '#3d352a'; g.fillRect(X(x + rnd(-.1, .1)), Y(y0), X(rnd(.03, .1)), X(l * rnd(.4, 1))); } g.globalAlpha = 1;
      g.fillStyle = '#a59c8f'; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 80; i++) g.lineTo(W * i / 80, Y(SK + 1.32 + noise(i * .6, 7) * .1)); g.lineTo(W, H); g.fill(); g.save(); g.beginPath(); g.rect(0, Y(SK + 1.36), W, H); g.clip(); spat(g, W, H, 9000, ['#c9c1b4', '#837a6f', '#b5a893'], .35); g.restore();
      ragged(g, X(1.75), Y(SK + 1.75), X(.75), X(.42), '#b9a684', 3); ragged(g, X(2.3), Y(SK + 1.5), X(.45), X(.3), '#a8967a', 14); ragged(g, X(1.35), Y(SK + 2.05), X(.3), X(.2), '#fffaf0', 31); ragged(g, X(.5), Y(SK + 2.3), X(.25), X(.5), '#f8f0df', 9); ragged(g, X(1.15), Y(SK + 1.6), X(.28), X(.24), '#fdf8ee', 41); ragged(g, X(3), Y(SK + 1.42), X(.55), X(.07), '#efe8da', 23); ragged(g, X(2.55), Y(SK + .75), X(.1), X(.5), '#d8d2c6', 27); ragged(g, X(1.6), Y(SK + 3.3), X(.5), X(.14), '#fbf5e8', 33); g.fillStyle = 'rgba(70,58,44,.28)'; g.fillRect(X(.3), Y(SK + 1.36), X(3.6), 3); ragged(g, X(6.9), Y(SK + 1.9), X(.35), X(.25), '#f4ead6', 17); });
    const ae = frame(HX, hy0, HZ - EL / 2, Math.PI / 2), E0 = -EL / 2, L = q => E0 + q, lane = q => groundA(-25, HZ - q) - hy0; wall(new THREE.PlaneGeometry(EL, LH + SK), tE, EL, LH + SK, ae(0, (LH - SK) / 2, 0));
    yield;
    // éléments de la façade : porte-persienne brune, balcon bombé, volet roulant, petite fenêtre en pointe, climatiseur, parabole
    const dY = groundA(HX - 3.55, HZ + .4) - hy0; louvre(at, -.72, dY + .02, 1.15, 2.35, '#4a3024', { panel: true }); box(plast, at(-.72, dY - .06, .3), 1.7, .16, .6, '#a99b88');
    balcony(at, -1.05, 3.45, 3.5, 1.05, { belly: true, iron: '#5a3f35', slab: '#c9a988' }); roller(at, -.35, 3.45, 1.1, 2.1, '#9a4a48', { frame: '#5b3f30', step: .09 }); { const x = 1.05, y = 4.5; plast.add(new THREE.ShapeGeometry(new THREE.Shape([[-.34, -.1], [.34, -.1], [.34, .62], [0, 1], [-.34, .62]].map(p => new THREE.Vector2(...p)))), at(x, y, .02), C('#e2d9c8')); prop.add(new THREE.ShapeGeometry(new THREE.Shape([[-.22, 0], [.22, 0], [.22, .55], [0, .82], [-.22, .55]].map(p => new THREE.Vector2(...p)))), at(x, y, .04), C('#3a332c')); box(prop, at(x, y + .26, .05), .4, .5, .03, '#7d6a4c'); box(plast, at(x, y - .06, .08), .62, .08, .18, '#d8cbb2'); }
    acUnit(at, -2.05, 5.05); for (const s of [-1, 1]) rod(prop, wp(at, -1.05 + s * 1.7, 4.55, 1), wp(at, -1.05 + s * 1.7 - .5, 4.75, 1.75), .018, '#b9b9b6', 5); for (let i = 0; i < 3; i++) wire(wp(at, -3.1 + i * .12, 4.7, 1.3 + i * .16), wp(at, .4 + i * .1, 4.6, 1.3 + i * .16), .05, .006, '#e8e6e0'); dish(at, 2.35, 5.15);
    pipe(at, HW / 2 - .02, -.35, LH + .02, '#f1ece2', '#6b6a6c'); prop.add(cyl(.13, .13, .22, 12), at(HW / 2 + .02, -.18, .2, Math.PI / 2), C('#d8d0c2')); prop.add(cyl(.085, .085, .02, 12), at(HW / 2 + .02, -.18, .32, Math.PI / 2), C('#1f1a18'));
    box(prop, at(0, LH + .62, -.05, 0, 0, 0), HW, .01, .01, '#8a7a60', 0); { const m = at(-1.4, dY + .35, .75, 0, 0, Math.PI / 2 - .11); prop.add(cyl(.13, .13, 1.7, 12), at(-2.35, dY + .28, .62, 0, 0, Math.PI / 2 - .11), C('#cfc6b4')); prop.add(cyl(.09, .09, .02, 12), at(-1.49, dY + .19, .62, 0, 0, Math.PI / 2 - .11), C('#2a2320')); }
    // éléments du mur de la ruelle
    box(metal, ae(0, LH + .05, .09), EL + .2, .13, .2, '#8d9298', .02); box(metal, ae(E0 + .1, LH + .05, .12), .5, .16, .24, '#8a3f3c', .02); louvre(ae, L(4.6), lane(4.6) + 1.28, 1.05, 1.95, '#553a2a', { frame: '#6b4a36' }); box(ash, ae(L(4.6), lane(4.6) + 1.2, .08), 1.35, .07, .2, '#e8dcc4'); box(prop, ae(L(6), lane(6) + 1.02, .03), .85, 2.05, .07, '#5a4032', .02); box(prop, ae(L(5.95), lane(6) + 1.1, .08), .04, .1, .03, '#2d2420', 0); box(plast, ae(L(6), lane(6) - .06, .25), 1.1, .14, .5, '#cbbfa9');
    balcony(ae, L(6.55), 3.55, 2.7, .95, { belly: true, iron: '#5a3f35', slab: '#d6bb92' }); roller(ae, L(5.85), 3.55, 1.05, 2.05, '#c07876', { frame: '#7a5a3c', step: .09 }); acUnit(ae, L(7.3), 4.95); { const y = lane(8.6), x = L(8.6); box(prop, ae(x, y + 1.08, .0), .98, 2.2, .1, '#5a4032', .02); box(prop, ae(x, y + 1.05, .052), .84, 2.06, .01, '#2a1f19', 0); box(plast, ae(x, y - .03, .24), 1.1, .12, .46, '#d6c9b2', .02); flyCurtain({ cyl, C, box, h2 }, prop, (...q) => ae(x, y, .09).multiply(M4(...q)), .84, 2.06); } // porte principale et son rideau de fils box(prop, ae(L(7.75), lane(7.7) + 1.5, .02), .28, .7, .04, '#8d7a58', 0); box(metal, ae(L(7.6), lane(7.6) + .75, .05), .42, .5, .06, '#7d6a5c', .01); box(metal, ae(L(8), lane(8) + .72, .05), .3, .38, .06, '#b9b4a8', .01);
    lantern(ae, L(1.35), 4.35); wire(wp(ae, L(.2), 4.6, .06), wp(ae, L(1.35), 4.2, .06), .18, .012); wire(wp(ae, L(.1), 3.5, .05), wp(ae, L(4), 3.1, .05), .06, .012, '#8d8578'); rod(prop, wp(ae, L(4), 3.1, .05), wp(ae, L(4), 2.75, .05), .012, '#8d8578', 4); wire(wp(ae, L(4), 2.75, .05), wp(ae, L(9), 2.9, .05), .05, .012, '#8d8578');
    // volume, tour de ciment en retrait avec ses briques creuses
    plast.add(new THREE.BoxGeometry(HW - .06, LH + SK, EL - .06), M4(HX - HW / 2, hy0 + (LH - SK) / 2 - .02, HZ - EL / 2), C('#c9b088')); const cem = '#a39b80', tx = HX - HW + 2, tw = 4; const tower = (x, w, z, d, h, c) => plast.add(new THREE.BoxGeometry(w, h, d, 6, 6, 8), M4(x, hy0 + h / 2 + 3, z), C(c), (p, n) => mural(p, n) * .98); tower(tx, tw - .04, HZ - 4.55, 8.9, 6.9, cem); tower(tx - 1.45, 1.06, HZ - 3.2, 6.2, 5.9 - .1, '#9c9478'); box(plast, M4(tx, hy0 + 9.93, HZ - 4.55), tw + .12, .1, 9, '#b5ad94', .02);
    box(prop, M4(tx + tw / 2 - .02, hy0 + 8.7, HZ - 6.7), .05, 1.5, 3.1, '#8b4c32', 0); for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { if (h2(i, j) > .86) continue; box(prop, M4(tx + tw / 2 + .01, hy0 + 8.05 + j * .215, HZ - 5.3 - i * .34 - (j % 2) * .14), .05, .185, .3, pick(['#cf7448', '#c0653e', '#dc8558']), .01); if (h2(i + 9, j) > .6) box(prop, M4(tx + tw / 2 + .035, hy0 + 8.05 + j * .215, HZ - 5.3 - i * .34 - (j % 2) * .14), .02, .08, .16, '#5b2f20', 0); }
    { const a2 = frame(tx, hy0, HZ - .08, 0); win(a2, .55, 7, .75, .75, '#7a4a32'); } antenna(tx - 1.2, hy0 + 9.9, HZ - 2.4, 1.9, .5); antenna(tx + 1.4, hy0 + 9.9, HZ - 8, 1.3, 1.2); wire([tx + 1.6, hy0 + 9.6, HZ], [HX + 3, slopeCol(-22) + 7.2, -5.6], .35, .02); wire([HX, hy0 + 5.2, HZ + .06], [-33, slopeCol(-33) + 6.6, -5.6], .45, .02);
    // la même façade continue au fond de la ruelle
    const bk = house({ face: 1, x: HX, z: HZ - EL - 2.6, w: 5.2, h: 5.6, d: 5.5, col: '#e3c083', roof: 'flat', plinth: 'p', ph: 1.2, pc: '#a59c8f', peel: 1, it: [['l', 1, 3.4, .95, 1.3, '#8f4a46'], ['d', -1.2, null, 1, 2.1, '#5a4032', {}]] }); tank(HX - 3, hy0 + 6, HZ - EL - 1.5); tank(HX - 2, hy0 + 6, HZ - EL - 3); antenna(HX - 1, hy0 + 6, HZ - EL - 4, 3.2, .4); 
    // au fond de la ruelle : la petite maison basse à vendre, puis le grand mur de parpaings
    { const y = groundA(-25, -22.4), f = frame(-24.2, y, -22.75, 0), gr = '#a99b80'; plast.add(new THREE.BoxGeometry(3.7, 4.4, 2.9, 7, 8, 2), f(0, .7, -1.45), C(gr), (p, n) => mural(p, n) * (.68 + .32 * ss(0, .8, p.y - y)) * (1 - .22 * ss(.55, .75, noise(p.x * 2.4, p.y * .7)))); box(metal, f(0, 2.94, .02, -.03, 0, .012), 3.8, .09, .42, '#a9aca8', .03); for (let i = 0; i < 6; i++) box(metal, f(-1.55 + i * .62, 3 + (i % 2) * .03, .03, rnd(-.2, .2), 0, rnd(-.12, .12)), .64, .03, .5, i % 2 ? '#8f9390' : '#bfc2bd', .01);
      const dx = .22, W2 = 1.24, wd = ['#6a4a36', '#5b3e2d', '#735240', '#644532']; box(prop, f(dx, 2.18, .03), W2 + .34, .2, .16, '#4b3428', .02); for (const s of [-1, 1]) box(prop, f(dx + s * (W2 / 2 + .07), 1.05, .02), .13, 2.15, .12, '#54392b', .02); box(prop, f(dx, 1.05, -.02), W2, 2.12, .05, '#2b1f18', 0); for (let i = 0; i < 8; i++) box(prop, f(dx - W2 / 2 + (i + .5) * W2 / 8, 1.03, .03), W2 / 8 - .014, 2.06, .05, wd[(i * 3) % 4], .01); box(prop, f(dx, 1.03, .065), .07, 2.06, .04, '#7d5a44', .01); for (const q of [.3, 1.15, 1.85]) box(prop, f(dx, q, .062), W2 - .06, .07, .02, '#543a2b', .01); box(metal, f(dx + .16, 1.02, .1), .34, .05, .04, '#5c4a40', .01); metal.add(new THREE.TorusGeometry(.06, .017, 6, 14), f(dx + .1, 1.14, .1), C('#8a6a4a')); box(metal, f(dx + .1, .95, .11), .12, .13, .05, '#94714a', .02); box(ash, f(dx, -.02, .16), W2 + .2, .1, .3, '#b7a88c', .02);
      plane(canvasTex(256, 176, (c, w, h) => { c.fillStyle = '#f7f8f4'; c.fillRect(0, 0, w, h); const q = c.createLinearGradient(0, 84, 0, h); q.addColorStop(0, '#9fdca0'); q.addColorStop(1, '#2f9a4c'); c.fillStyle = q; c.fillRect(8, 84, w - 16, h - 92); c.fillStyle = '#1e2420'; c.font = '800 54px "Baloo 2",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VENDESI', w / 2, 46, w - 24); }), .4, .28, f(dx - .02, 1.92, .1, 0, 0, -.03)); pipe(f, 1.45, -.05, 2.9, '#dcbcae'); weed(-22.85, -22.35, 1); weed(-25.75, -22.3, .5);
      const hw = frame(-23.9, y, -25.7, 0), bw = '#a39c8c'; ash.add(new THREE.BoxGeometry(4.4, 11, 3, 8, 14, 3), hw(0, 2.1, -1.5), C(bw), (p, n) => mural(p, n) * (1 - .25 * ss(5.6, 7.6, p.y - y))); for (let i = 0; i < 5; i++) rub.add(blob(rnd(.55, .95), 13, 1.3), hw(-1 + i * .5, 3.5 + (i % 2) * .5, .02), C(pick(['#cfc3a8', '#c0b293', '#d8cdb4']))); for (let i = 0; i < 6; i++) plast.add(blob(rnd(.2, .4), 9, 1.8), hw(-1.4 + i * .55, 3.02 + rnd(.25), .03), C('#e9e4d8')); { box(prop, hw(-.95, 5, .04), .62, .56, .06, '#f1efe8', .02); for (let i = 0; i < 6; i++) box(prop, hw(-.95, 4.8 + i * .085, .08, .5), .52, .06, .02, '#dcdad2', 0); } for (const [x, q, c] of [[-.35, 4.35, '#3a322c'], [.05, 4.4, '#4a3f36'], [-1.15, 6, '#c9c4b8']]) { prop.add(cyl(.09, .09, .16, 12), hw(x, q, .06, Math.PI / 2), C(c)); prop.add(new THREE.CircleGeometry(.06, 12), hw(x, q, .145), C('#1f1a17')); }
      antenna(-25.6, y + 7.5, -26, 3.4, .5); antenna(-25.2, y + 7.4, -25.9, 1.3, 1.1); for (let i = 0; i < 3; i++) wire([-25.9, y + 5.1 + i * .5, -21.6 - i * .5], [-22.4, y + 5 + i * .42, -23.4 - i * .3], .16, .008, '#d9d4c8');
      // plus loin à droite, la haute maison de moellons jaunes
      rub.add(new THREE.BoxGeometry(5.2, 13, 6, 8, 12, 6), M4(-18.9, y + 2.4, -26.6, 0, .12), C('#cfae74'), mural); box(ash, M4(-21.5, y + 2.4, -23.7, 0, .12), .5, 13, .5, '#c9b283', .02); }
    // l'annexe basse au toit de tuiles, à gauche
    const an = house({ face: 0, x: HX - HW - 2.4, z: HZ - .05, w: 4.8, h: 3.15, d: 5, col: '#cbb08a', roof: 'tile', peel: 3, it: [['d', -1.45, null, 1.05, 1.95, '#8d5236', {}], ['w', 1, 1.35, .75, .95, '#7a4a2c']] }); pipe(an.at, .1, -.1, 3.1, '#d9b3a2'); { const p = wp(an.at, -1.45, 0, .55); box(ash, M4(p[0], groundA(p[0], p[2]) + .04, p[2]), 1.7, .4, .9, '#bdb09a', .05); }
    // le garage de tôle : façade en biais, toit qui monte vers la droite, long mur crépi du côté de la ruelle
    const ly = q => groundA(-25, q), quad = (B, a, b, ha, hb, y0, c, sh = mural) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = Math.max(2, Math.round(l * 2)), ny = 6, g = new THREE.PlaneGeometry(1, 1, nx, ny), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const u = P.getX(k) + .5, v = P.getY(k) + .5; P.setXYZ(k, lerp(a[0], b[0], u), lerp(y0, lerp(ha, hb, u), v), lerp(a[1], b[1], u)); } g.computeVertexNormals(); B.add(g, null, lc(c), sh); };
    { const A = [-22.95, -17.3], Bq = [-19.8, -15.6], Cq = [-19.8, -22.8], Dq = [-22.5, -22.8], y = ly(-18), top = [y + 2.5, y + 3.75, y + 3.75, y + 2.5], wc = '#d5b98a', dk = (p, n) => mural(p, n) * (.62 + .38 * ss(0, .9, p.y - y + .25 * noise(p.x * 3, p.z * 3))); quad(plast, A, Bq, top[0], top[1], y - 1.5, wc, dk); quad(plast, Dq, A, top[3], top[0], y - 1.5, '#d9bb84', dk); quad(plast, Cq, Dq, top[2], top[3], y - 1.5, wc);
      const rf = new THREE.BufferGeometry(); rf.setAttribute('position', new THREE.Float32BufferAttribute([A, Bq, Cq, Dq].flatMap((p, i) => [p[0], top[i] + .04, p[1]]), 3)); rf.setIndex([0, 1, 2, 0, 2, 3]); rf.computeVertexNormals(); plast.add(rf, null, C('#a99c86'));
      const u = [Bq[0] - A[0], Bq[1] - A[1]], l = Math.hypot(...u), a = Math.atan2(-u[1], u[0]), f = frame(A[0], y, A[1], a), sl = Math.atan2(1.25, l); for (let i = 0; i < 15; i++) box(prop, f((i + .5) * l / 15, 2.56 + (i + .5) / 15 * 1.25, .02, 0, 0, sl), l / 15 - .02, .07, .4, i % 2 ? '#f2efe6' : '#4a443e', .02); // rive de tuiles, blanches et sombres
      box(prop, f(1.76, 1.2, .02), 3.1, 2.45, .05, '#4a2f24', 0); const g = new THREE.PlaneGeometry(2.92, 2.32, 84, 4), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const q = ((P.getX(k) + 1.57) / .225) % 1; P.setZ(k, q < .42 ? .045 : q < .5 || q > .92 ? .02 : 0); } g.computeVertexNormals(); metal.add(g, f(1.76, 1.2, .07), C('#c6c8c4'), p => .74 + .4 * noise(p.x * 5, p.y * .8)); for (const x of [.26, 2.2, 3.26]) box(prop, f(x, 1.2, .1), .06, 2.42, .05, '#5a3a2c', .01); box(prop, f(1.76, 2.42, .1), 3.1, .07, .05, '#5a3a2c', .01); prop.add(cyl(.03, .03, .05, 8), f(2.3, 1.05, .14, Math.PI / 2), C('#2d2622')); prop.add(cyl(.03, .03, .05, 8), f(2.1, 1.05, .14, Math.PI / 2), C('#2d2622'));
      // gouttière brune cabossée au coin du toit
      for (let i = 0; i < 3; i++) box(prop, M4(-23.03 + i * .07, y + 2.42 - i * .1, -17.65 - i * .75, .07, -.1, .5), .3, .06, .78, i % 2 ? '#7a4a38' : '#8a5642', .01); weed(-22.85, -17, .7, y); weed(-22.8, -20.6, .55); weed(-22.75, -21.9, .9); tuftAt(-22.95, -19.4, .8); }
    // petite cour de ciment fissuré devant le garage
    { const pts = [[-23, 17.35], [-22.8, 15.2], [-22.3, 13.06], [-19.8, 13], [-19.8, 15.5]], s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), y = ly(-15) + .03; rub.add(new THREE.ExtrudeGeometry(s, { depth: .9, bevelEnabled: false }), M4(0, y - .92, 0, -Math.PI / 2), C('#b59a72')); const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), U2 = g.attributes.uv, P = g.attributes.position; for (let k = 0; k < P.count; k++) U2.setXY(k, (P.getX(k) + 24.1) / 4.4, (-P.getZ(k) - 12.9) / 4.8); const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ roughness: .95, normalMap: stoneNrm, map: canvasTex(768, 768, (c, W, H) => { c.fillStyle = '#c8b28c'; c.fillRect(0, 0, W, H); spat(c, W, H, 5000, ['#dccaa6', '#a58d68', '#b9a27a'], .4); for (let i = 0; i < 8; i++) stain(c, rnd(W), rnd(H), rnd(60, 150), rnd(40, 100), pick(['#7d6a4c', '#96845f', '#dfcfae']), .09); c.strokeStyle = '#4a3b28'; for (let i = 0; i < 7; i++) { let x = rnd(W), q = rnd(H), a = rnd(6.3); c.lineWidth = rnd(2, 5); c.beginPath(); c.moveTo(x, q); for (let k = 0; k < 16; k++) { a += rnd(-.7, .7); x += Math.cos(a) * 22; q += Math.sin(a) * 22; c.lineTo(x, q); } c.stroke(); } }) }), { fade: true, wall: true })); m.position.y = y; m.receiveShadow = true; scene.add(m); }
    const oc = house({ face: 0, x: -16.3, z: -13.9, w: 7, h: 6.1, d: 8, col: '#b99a68', roof: 'flat', peel: 3, it: [['b', 1.3, 3.25, 2.8, .7, { iron: '#d6d0c0', slab: '#b9a888' }], ['h', -2.1, -.15, .95, .95]] }); box(prop, oc.at(0, 6.16, .34), 7.4, .26, .85, '#2f221d', .03); { const a = oc.at, tq = ['#5fa89c', '#6fb8aa', '#4f988c']; for (const s of [-1, 1]) { box(prop, a(1.3 + s * .36, 4.4, .06), .66, 2.3, .07, tq[1]); box(prop, a(1.3 + s * .36, 4.95, .11), .44, 1, .02, s < 0 ? '#e9dcc0' : '#5b7078', 0); box(prop, a(1.3 + s * .36, 3.8, .11), .42, .6, .03, tq[0]); } const gy2 = oc.gy(1.9); box(prop, a(1.9, gy2 + 1.05, .04), 1.35, 2.15, .06, '#6f9a92'); for (let i = 0; i < 4; i++) box(prop, a(1.4 + i * .33, gy2 + 1.05, .09), .3, 2.1, .03, i % 2 ? '#86aca2' : '#7aa39a', .01); box(prop, a(1.6, gy2 + 1.6, .11), .6, .55, .02, '#4d6a66', 0); for (let i = 0; i < 7; i++) box(prop, a(-2.5 + i * .13, .32, .08), .025, .95, .025, '#4a4440', 0); plane(canvasTex(128, 64, g => { g.fillStyle = '#eee7d6'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#22315e'; g.font = '700 46px Georgia'; g.textAlign = 'center'; g.fillText('85', 64, 48); }), .24, .12, a(2.4, gy2 + 2.25, .06)); }
    streetSign('Via Vittoria Colonna', oc.at(-1.9, 2.75, .04));
    // le talus d'herbes folles entre la ruelle et la rue
    { for (let i = 0; i < 9; i++) { const x = -21.9 + i * .62; ash.add(rough(rboxHi(rnd(.4, .7), .28, .34, .08), .03), M4(x, slopeCol(x) + .08, -12.85 + rnd(-.1, .1), 0, rnd(-.3, .3), rnd(-.12, .12)), C(pick(['#e6dcc6', '#d8ccb4']))); } for (let i = 0; i < 30; i++) weed(rnd(-22, -19.9), rnd(-14.1, -12.75), rnd(.7, 1.3), groundA(-25, -14) + .02); for (let i = 0; i < 46; i++) i < 22 ? tuftAt(rnd(-22.1, -19.9), rnd(-14.4, -13), rnd(1, 1.6), groundA(-25, -14) + .03) : tuftAt(rnd(-21.9, -11.4), rnd(-13.5, -12.5), rnd(.8, 1.5)); }
    for (const [x, z, s] of [[-25.6, -14.8, .9], [-25.6, -15.4, 1.1], [-25.65, -16, .8], [-25.7, -19.7, .8], [-25.7, -20.2, .6], [-29.6, -12.7, .5], [-31.9, -12.6, .8], [-32.3, -12.6, 1], [-36.6, -12.5, 1.3], [-37.2, -12.6, 1.4], [-37.8, -12.5, 1.1], [-17, -13.1, 1], [-15.6, -13.2, .9], [-14.1, -13.2, .8], [-11.7, -12.9, .9]]) { weed(x, z, s); if (x < -26 || x > -22) tuftAt(x + .2, z + .1, 1.3); } rec(-20.6, -14, 3.2, 2.2); rec(-28.3, -12.4, 1.8, .4);
  }

  yield;
  // ───────── Le reste de Via Vittoria Colonna, et les vieilles rues
  const KIT = { foliage, matRound, matOlive, scene, rboxHi, THREE, C, M4, V3, rnd, pick, h2, noise, ss, rbox, cyl, sph, rough, canvasTex, ash, rub, plast, prop, cloth, metal, frame, box, rod, wp, wire, blob, plane, louvre, roller, doorW, win, hole, balcony, acUnit, pipe, antenna, tank, lantern, streetSign, roofTiles, house, weed, tuftAt, groundA, mural, circ, slopeCol };
  seed = 4141; buildOcra(KIT); seed = 2145776253; // la graine garde les maisons suivantes comme avant
  auto(0, -13, -57.4, -42.8, 'ruin'); auto(0, -13, -12.7, -3, 'old');

  seed = 777; buildCrollo(KIT); seed = 895310938; // en face, les maisons se dégradent ; la graine garde les maisons suivantes comme avant
  seed = 282517601; // (la maison d'en face, plus bas, est dans buildCrollo)
  auto(2, -5.5, -57, -40.5, 'ruin'); seed = 1365627040; auto(2, -5.5, -15.6, -4.6, 'old'); auto(1, -63.5, -53, -13.4, 'ruin'); auto(3, -57.5, -46.5, CZ[0] - .1, 'old'); auto(3, -57.5, CZ[1] + .1, -13.6, 'old'); seed = 636495580; auto(2, -5.5, -63.5, -57, 'old');
  yield; auto(0, -53, -63.5, -20.2, 'costa'); auto(2, -47, -57.4, -3, 'costa'); auto(2, -47, 3, 33, 'costa');
  yield; auto(3, 3, -46.5, -3, 'roma'); auto(1, -3, -46.5, -39.7, 'old'); seed = 458265488; // plus court : placette à l'entrée de Via Crispi ; la graine garde la suite comme avant
  auto(1, -3, -25.6, -13.4, 'old'); house({ face: 1, x: -3, z: -28.45, w: 5.5, h: 6.4, d: 7, col: '#e2b48c', roof: 'tile', plinth: 'ash', pipe: true, it: [['d', -1.4, null, 1.15, 2.05, '#6b4530', { stone: true, arch: true }], ['l', 1.3, 1, .95, 1.25, '#5b3b2a'], ['b', 0, 2.87, 3, 1.3, { iron: '#4a3f3a', pots: 4 }], ['l', -.8, 2.87, 1.1, 2.1, '#5b3b2a'], ['w', 1.3, 3.6, .9, 1.1, '#7a5236', true]] }); yield; seed = 1859; buildCrispi(KIT); seed = 883899324; auto(1, -3.5, -120, -88.4, 'ruin'); auto(3, 2.5, -120, -97, 'ruin');

  yield;
  // ───────── Via Roma
  auto(3, 4.5, -2.6, 33.2, 'roma'); auto(3, 4.5, 47.6, 67, 'roma'); auto(1, -4.5, -5, 26, 'roma'); auto(1, -4.5, 51, 67, 'roma');
  { const it = []; for (let f = 0; f < 3; f++) for (let i = 0; i < 6; i++) it.push(['w', -9.6 + i * 3.85, 1 + f * 3.1, 1.5, 1.5, '#8a8f96', (i + f) % 3 === 0]); const m = house({ face: 1, x: -4.5, z: 38.5, w: 24.8, h: 10, d: 9, col: '#efe2c4', it, pipe: true }); for (const y of [3.35, 6.5, 9.7]) box(plast, m.at(0, y, .06), 24.8, .22, .16, '#d9b98a'); { // drapeau : le bord vert est attaché le long du mât, le tissu retombe avec quelques plis
      const A = [3.1, 4.05, .02], T = [3.1, 5.45, 1.35], P = u => A.map((v, k) => v + (T[k] - v) * u); rod(prop, wp(m.at, ...A), wp(m.at, ...T), .028, '#8d8880'); prop.add(sph(.05, 9, 7), m.at(...T), C('#c9a55a')); box(prop, m.at(3.1, 4.05, .04), .16, .22, .08, '#6d6862', .02);
      ['#3f9a5b', '#ffffff', '#d8432f'].forEach((c, b) => { const g = new THREE.PlaneGeometry(1, 1, 5, 8), Q = g.attributes.position; for (let k = 0; k < Q.count; k++) { const w = (b + Q.getX(k) + .5) / 3, u = .42 + (Q.getY(k) + .5) * .54, [x, y, z] = P(u); Q.setXYZ(k, x + Math.sin(w * 7 + u * 3) * .07 * w, y - w * .98, z + w * .2 - w * w * .12); } g.computeVertexNormals(); cloth.add(g, m.at(), C(c)); }); for (const u of [.43, .95]) prop.add(new THREE.TorusGeometry(.04, .01, 5, 10), m.at(...P(u), .75), C('#c9a55a')); } }
  yield;
  // ───────── Le bar Europa, 187 Via Roma : enduit ocre, encadrements clairs, soubassement de tuf, enseigne en acier poli
  { const y = slopeRoma(40) + .14, at = frame(4.5, y, 40.4, -Math.PI / 2), W = 13.4, oc = '#e0bd7c', st = '#e9dfcc', hd = new THREE.Group(); // local x : + vers le nord (z négatif)... façade tournée vers l'ouest
    const F = { plast: new Build(true), ash: new Build(true), prop: new Build(), metal: new Build(), pane: new Build() }, bx = (B, m, ...a) => box(B, m, ...a), seg = (x0, x1, y0, y1) => F.plast.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, .3, Math.ceil(x1 - x0), Math.ceil(y1 - y0), 1), at((x0 + x1) / 2, (y0 + y1) / 2, -.15), C(oc), (p, n) => .86 + .22 * fbm((p.x + p.z) * .6, p.y * .7));
    const O = [[-3.65, -.95], [.55, 3.9]]; // les deux grandes ouvertures (x local = z du monde moins 40.4)
    seg(-W / 2, -3.65, -1, 3); seg(-.95, .55, -1, 3); seg(3.9, W / 2, -1, 3); seg(-W / 2, W / 2, 3, 3.55); seg(-W / 2, W / 2, 3.55, 6.3);
    for (const [a, b] of [[-W / 2, -3.95], [-.65, .25], [4.2, W / 2]]) for (let j = 0; j < 2; j++) { const n = Math.max(1, Math.round((b - a) / .85)); for (let i = 0; i < n; i++) bx(F.ash, at(lerp(a, b, (i + .5) / n), .02 + j * .55, .02), (b - a) / n - .03, .53, .12, pick(['#d9c49c', '#cfb98f', '#e2d0ac']), .02); }
    for (const [a, b] of O) { for (const x of [a - .15, b + .15]) bx(F.plast, at(x, 1.5, .04), .34, 3.1, .14, st); bx(F.plast, at((a + b) / 2, 3.13, .04), b - a + .64, .34, .16, st); bx(F.metal, at((a + b) / 2, 2.72, -.05), b - a, .5, .14, '#b9b6ac', 0); for (let i = 0; i < 5; i++) bx(F.metal, at((a + b) / 2, 2.52 + i * .1, .04), b - a, .07, .04, '#d2cfc4', .01); bx(F.prop, at((a + b) / 2, -.03, 0), b - a, .06, .5, '#1f1d1f', 0); }
    louvreTo(F, at, -5.95, 0); // porte rouge écaillée d'à côté
    for (const x of [-4.7, -1.2, 2.2, 5.2]) { bx(F.prop, at(x, 4.9, .02), 1.1, 1.45, .06, '#e9e4d8'); for (let i = 0; i < 11; i++) bx(F.prop, at(x, 4.3 + i * .12, .07, .5), .95, .07, .02, '#dcd6c8', 0); } F.prop.add(rbox(W + .5, .2, 1.3, .04), at(0, 6.42, .25), C('#c98a5a')); roofTo(F, at, W); for (const x of [-4.3, 4.35]) { F.prop.add(cyl(.06, .06, 6.2, 8), at(x, 3.1, .1), C('#c9b48c')); F.prop.add(cyl(.075, .075, 1.6, 8), at(x, .7, .1), C('#2b2726')); }
    const hw = (B, m) => { const q = B.mesh(m); hd.add(q); }; hw(F.plast, T.plast); hw(F.ash, T.ash); hw(F.prop, T.prop); hw(F.metal, T.metal);
    // enseigne miroir et tasse d'acier
    const sg = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1, .05), patch(new THREE.MeshStandardMaterial({ roughness: .3, metalness: .15, map: canvasTex(512, 380, (g, w, h) => { const G = g.createLinearGradient(0, 0, w, h); G.addColorStop(0, '#dfe8ee'); G.addColorStop(.45, '#b4c0ca'); G.addColorStop(.55, '#eef4f7'); G.addColorStop(1, '#a9b6c0'); g.fillStyle = G; g.fillRect(0, 0, w, h); g.fillStyle = '#39434d'; g.textAlign = 'center'; g.font = '600 104px Georgia,serif'; g.fillText('EUROPA', 256, 205); g.font = '600 52px Georgia,serif'; g.fillText('B A R', 256, 290); }) }), { fade: true, wall: true })); sg.applyMatrix4(at(-.2, 1.95, .16)); hd.add(sg); { const K = new Build(), m = '#dfe5ea'; K.add(cyl(.3, .2, .42, 20), at(-4.6, 1.75, .12, 0, 0, 0, .85, 1, .35), C(m)); K.add(new THREE.TorusGeometry(.13, .035, 8, 16), at(-4.33, 1.77, .14, 0, 0, 0, .8), C(m)); K.add(cyl(.42, .36, .06, 22), at(-4.6, 1.48, .13, 0, 0, 0, .8, 1, .4), C('#4a4f58')); for (const s of [-1, 1]) K.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [.09, .12, 0], [-.06, .26, 0], [.05, .42, 0]].map(p => new V3(...p))), 12, .024, 6), at(-4.6 + s * .09, 2.05, .12), C(m)); hd.add(K.mesh(T.metal)); }
    // tables rondes et chaises pliantes blanches
    const wpI = (X, h, Z) => [X, y + h, Z]; const chair = (x, z, h, c = '#f4f1e8') => { const g = groundA(x, z), a = frame(x, g, z, h); for (let i = 0; i < 4; i++) box(prop, a(0, .46, -.15 + i * .1), .42, .025, .075, c, 0); for (const q of [.66, .8]) box(prop, a(0, q, -.24 - (q - .5) * .12), .42, .08, .02, c, 0); for (const s of [-1, 1]) { rod(prop, wp(a, s * .2, 0, .2), wp(a, s * .2, .86, -.27), .014, c, 5); rod(prop, wp(a, s * .19, 0, -.24), wp(a, s * .19, .46, .17), .014, c, 5); } seats.push({ p: new V3(x, g, z), h, y: .07 }); circ(x, z, .2); };
    const table = (x, z) => { const g = groundA(x, z); prop.add(cyl(.42, .42, .035, 22), M4(x, g + .72, z), C('#f7f5ee')); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; rod(prop, [x + Math.cos(a) * .3, g, z + Math.sin(a) * .3], [x - Math.cos(a) * .22, g + .71, z - Math.sin(a) * .22], .014, '#f4f1e8', 5); } prop.add(cyl(.045, .045, .12, 8), M4(x + .1, g + .8, z), C('#ffffff')); circ(x, z, .4); };
    // ── La salle, d'après les photos : vitrines à droite en entrant, comptoir du bar au fond, tables à gauche sous le lustre blanc
    { const inn = (x, h, z, ...a) => M4(x, y + h, z, ...a), blk = '#26252b', al = '#c4c9ce', g2 = (x, h, z, w, hh, d) => glass.add(new THREE.BoxGeometry(w, hh, d), inn(x, h, z), C('#ffffff'));
      const fl = canvasTex(1024, 1024, (g, W, H) => { const n = 5, s = W / n; for (let j = 0; j < n * 2; j++) for (let i = -1; i < n; i++) { const v = h2(i + 2, j) * 12, X = i * s + (j % 2) * s / 2, Y = j * s / 2; g.fillStyle = `rgb(${206 - v},${196 - v},${182 - v})`; g.fillRect(X, Y, s, s / 2); for (let k = 0; k < 26; k++) { g.fillStyle = k % 2 ? 'rgba(120,104,88,.13)' : 'rgba(255,250,240,.16)'; g.fillRect(X, Y + h2(i * 9 + k, j) * s / 2, s, 1 + h2(k, j) * 2); } g.fillStyle = 'rgba(96,84,72,.55)'; g.fillRect(X, Y, s, 2); g.fillRect(X, Y, 2, s / 2); } });
      const floor = (x0, x1, z0, z1, t, c = '#fff', h = .004) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, color: c, roughness: .45 })); m.position.set((x0 + x1) / 2, y + h, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); }; floor(4.6, 15.2, 35.6, 45.7, fl); floor(4.6, 7.6, 35.8, 39.9, fl, '#6d6c74', .012);
      box(prop, inn(9.9, -.1, 40.6), 10.8, .16, 10.3, '#8f8a84', 0); const wc = '#d6cfc2'; box(prop, inn(15.35, 1.75, 40.6), .3, 3.6, 10.4, '#3a3840', 0); box(prop, inn(9.9, 1.75, 35.55), 11, 3.6, .3, wc, 0); box(prop, inn(9.9, 1.75, 45.75), 11, 3.6, .3, '#c9c1b3', 0); box(prop, inn(9.9, .06, 35.75), 10.8, .14, .06, '#4a474c', 0);
      // comptoir en L : lames noires et filets d'acier
      const slats = (x, z, w, d, s) => { box(prop, inn(x, .5, z), w, 1, d, blk, .02); for (let i = 0; i < 7; i++) { const h = .1 + i * .135; if (s === 'n') { box(prop, inn(x, h, z - d / 2 - .015), w, .1, .03, i % 2 ? '#34323a' : '#2b2a31', 0); box(metal, inn(x, h + .06, z - d / 2 - .02), w, .014, .03, '#a9adb4', 0); } else { box(prop, inn(x - w / 2 - .015, h, z), .03, .1, d, i % 2 ? '#34323a' : '#2b2a31', 0); box(metal, inn(x - w / 2 - .02, h + .06, z), .03, .014, d, '#a9adb4', 0); } } };
      slats(9.4, 43.5, 6.4, .95, 'n'); slats(12.95, 41, .95, 5.95, 'w'); box(prop, inn(12.95, 1.05, 40.6), 1.12, .08, 5.2, '#f0ece4', .02); box(metal, inn(9.4, 1.04, 43.5), 6.44, .07, 1.02, al, .02);
      // bacs à glace, juste à droite de l'entrée
      ['#a9bf6a', '#fff4dd', '#7a4a34', '#f3c3c8', '#d9486a', '#e9d3a8', '#f7e6cf', '#c98f5a'].forEach((c, i) => { const px = 6.62 + (i % 4) * .54, pz = 43.28 + Math.floor(i / 4) * .46; box(metal, inn(px, 1.08, pz), .5, .1, .42, '#dfe3e6', .01); box(prop, inn(px, 1.12, pz), .44, .04, .36, C(c).multiplyScalar(.85), 0); for (let k = 0; k < 6; k++) prop.add(sph(.11, 9, 6), inn(px + (k % 3 - 1) * .13, 1.17, pz + (k > 2 ? .08 : -.08), 0, rnd(3), 0, 1, .75, 1), C(c)); for (let k = 0; k < 5; k++) prop.add(sph(.014, 4, 3), inn(px + rnd(-.18, .18), 1.27, pz + rnd(-.13, .13)), C(['#5f7a34', '#7a4a34', '#e9c890'][i % 3])); rod(metal, wpI(px + .14, 1.2, pz), wpI(px + .3, 1.44, pz + .1), .012, '#e6e9ec', 5); });
      g2(7.43, 1.3, 43.02, 2.3, .34, .02); g2(7.43, 1.48, 43.22, 2.3, .02, .42); box(metal, inn(7.43, 1.48, 43.02), 2.32, .025, .03, al, 0);
      // haute vitrine : tavola calda en bas, pâtisseries au-dessus, tubes lumineux
      { const x0 = 8.75, x1 = 12.4, X = (x0 + x1) / 2, w = x1 - x0; for (const h of [1.36, 1.66]) box(metal, inn(X, h, 43.55), w, .03, .72, '#dfe5e8', 0); box(metal, inn(X, 1.98, 43.5), w + .05, .05, .9, al, .01); for (const h of [1.33, 1.63, 1.94]) globe.add(new THREE.BoxGeometry(w - .1, .025, .04), inn(X, h, 43.2), C('#ffffff')); for (const x of [x0, x0 + w / 2, x1]) for (const z of [43.08, 43.92]) box(metal, inn(x, 1.52, z), .04, .92, .04, al, 0); g2(X, 1.52, 43.07, w, .9, .015); g2(x0, 1.52, 43.5, .015, .9, .84);
        for (let i = 0; i < 11; i++) { const x = x0 + .2 + i * .33, k = i % 5; box(prop, inn(x, 1.1, 43.45), .29, .03, .56, '#f4f1ea', 0); if (i < 6) { box(prop, inn(x, 1.14, 43.45), .27, .05, .5, '#e0b05a', .01); for (let q = 0; q < 7; q++) prop.add(sph(.026, 5, 4), inn(x + rnd(-.1, .1), 1.175, 43.45 + rnd(-.2, .2)), C(q % 2 ? '#c8402e' : '#f7ecd2')); } else for (let q = 0; q < 4; q++) prop.add(new THREE.ConeGeometry(.075, .15, 10), inn(x + (q % 2 ? .07 : -.07), 1.19, 43.35 + (q > 1 ? .2 : 0)), C('#d99a45')); // pizza et arancini
          for (let q = 0; q < 6; q++) { const px = x + (q % 2 ? .07 : -.07), pz = 43.32 + Math.floor(q / 2) * .16; k === 0 ? prop.add(caps(.035, .1, 3, 8), inn(px, 1.42, pz, 1.57), C('#d9a860')) : k === 1 ? prop.add(sph(.055, 8, 6), inn(px, 1.42, pz, 0, 0, 0, 1, .8, 1), C('#8fa84a')) : k === 2 ? prop.add(cyl(.055, .045, .06, 10), inn(px, 1.41, pz), C('#b03040')) : k === 3 ? prop.add(new THREE.ConeGeometry(.055, .1, 8), inn(px, 1.43, pz), C('#f0d8a8')) : prop.add(cyl(.05, .05, .07, 10), inn(px, 1.41, pz), C('#6b3f2a')); } if (i % 2 === 0) { const c = ['#f6efe0', '#a9bf6a', '#b03040', '#6b3f2a'][i / 2 % 4]; prop.add(cyl(.19, .19, .02, 18), inn(x + .12, 1.69, 43.5), C('#e9c86a')); prop.add(cyl(.16, .16, .11, 18), inn(x + .12, 1.75, 43.5), C(c)); for (let q = 0; q < 6; q++) prop.add(sph(.028, 6, 5), inn(x + .12 + Math.cos(q * 1.047) * .12, 1.82, 43.5 + Math.sin(q * 1.047) * .12), C(q % 2 ? '#d9304a' : '#fff8ec')); } }
        for (let i = 0; i < 14; i++) { const c = pick(['#d9304a', '#f08a2c', '#3f6fd0', '#7fae4c', '#e6c45a', '#8a4f9a']); i % 3 ? prop.add(new THREE.ConeGeometry(.1, .3, 8), inn(x0 + .5 + i * .22, 2.15, 43.6, 0, 0, Math.PI), C(c)) : box(prop, inn(x0 + .5 + i * .22, 2.12, 43.6, 0, rnd(-.3, .3)), .18, .22, .12, c, .02); } }
      // tonneau et cactus au bout du comptoir
      prop.add(new THREE.LatheGeometry([[0, 0], [.2, 0], [.27, .28], [.28, .42], [.27, .56], [.2, .84], [0, .84]].map(p => new THREE.Vector2(...p)), 18), inn(5.62, 0, 43.75), C('#b98a52')); for (const h of [.12, .28, .56, .72]) prop.add(cyl(.272, .272, .035, 18, true), inn(5.62, h, 43.75), C('#4a4038')); prop.add(cyl(.12, .09, .16, 10), inn(5.62, .92, 43.75), C('#3a4a8a')); for (const [dx, h, dz] of [[0, .5, 0], [.09, .3, .03], [-.08, .36, -.04]]) prop.add(caps(.045, h, 4, 8), inn(5.62 + dx, 1 + h / 2, 43.75 + dz), C('#5f8f4a')); circ(5.62, 43.75, .3);
      // bar du fond : étagères rétroéclairées, ardoises, machine à café, écran
      box(prop, inn(14.85, .5, 40.6), .6, 1, 6.6, '#33313a', 0); box(prop, inn(14.85, 1.02, 40.6), .66, .05, 6.7, '#e9e5dc', 0); for (let j = 0; j < 3; j++) { box(prop, inn(15, 1.3 + j * .42, 40.9), .32, .045, 3.4, '#1f1d23', 0); for (let i = 0; i < 15; i++) { const c = pick(['#4f7a4a', '#c98f3a', '#8a3f2f', '#dfe8ea', '#e6c45a', '#3f5a8a', '#b9743a']), z = 39.35 + i * .22, h = rnd(.2, .28); prop.add(cyl(.045, .045, h, 7), inn(14.97, 1.33 + j * .42 + h / 2, z), C(c)); prop.add(cyl(.016, .022, .09, 6), inn(14.97, 1.36 + j * .42 + h, z), C(c).multiplyScalar(.65)); } } globe.add(new THREE.BoxGeometry(.02, 1.2, 3.3), inn(15.17, 1.75, 40.9), C('#dff2dc'));
      box(metal, inn(14.8, 1.32, 38.5), .5, .5, .95, '#d6dade', .05); box(prop, inn(14.8, 1.6, 38.5), .46, .05, .9, '#2b2a30', .01); for (const d of [-.25, .1]) { prop.add(cyl(.05, .05, .07, 10), inn(14.52, 1.26, 38.5 + d), C('#26252b')); rod(prop, wpI(14.5, 1.26, 38.5 + d), wpI(14.3, 1.24, 38.5 + d), .02, '#26252b', 6); } for (let i = 0; i < 9; i++) prop.add(cyl(.045, .035, .05, 9), inn(14.68 + (i % 3) * .11, 1.66, 38.2 + Math.floor(i / 3) * .13), C('#ffffff')); prop.add(cyl(.09, .07, .2, 12), inn(14.75, 1.15, 37.7), C('#2b2a30')); glass.add(cyl(.09, .06, .22, 12), inn(14.75, 1.36, 37.7), C('#ffffff'));
      const screen = plane(canvasTex(256, 160, (g, W, H) => { const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#b9a4ee'); q.addColorStop(1, '#8a74cf'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(24, 30, 120, 12); g.fillRect(24, 56, 170, 7); g.fillRect(24, 74, 140, 7); g.fillStyle = '#ffd9ec'; g.beginPath(); g.arc(205, 108, 26, 0, 7); g.fill(); }), 1.05, .62, inn(14.98, 2.1, 38.35, 0, -Math.PI / 2), { roughness: .3 }); for (const [z, t] of [[40, 'BIRRE'], [41.5, 'COCKTAIL']]) plane(canvasTex(256, 176, (g, W, H) => { g.fillStyle = '#b98a52'; g.fillRect(0, 0, W, H); g.fillStyle = '#23262a'; g.fillRect(9, 9, W - 18, H - 18); g.fillStyle = '#f3efe2'; g.font = '700 30px Georgia'; g.textAlign = 'center'; g.fillText(t, W / 2, 46); for (let i = 0; i < 6; i++) { g.fillStyle = i % 3 ? 'rgba(243,239,226,.75)' : '#f0b8c8'; g.fillRect(30, 66 + i * 15, 90 + h2(i, z) * 60, 4); g.fillRect(202, 66 + i * 15, 24, 4); } }), .95, .62, inn(15.18, 2.72, z, 0, -Math.PI / 2));
      box(prop, inn(12.95, 1.42, 43.1), .7, .72, .5, '#f1efea', .03); prop.add(cyl(.12, .09, .18, 9), inn(12.95, 1.87, 43.1), C('#f4f1ea')); for (let i = 0; i < 7; i++) prop.add(new THREE.ConeGeometry(.022, .3, 5), inn(12.95 + Math.cos(i) * .06, 2.08, 43.1 + Math.sin(i) * .06, rnd(-.3, .3), 0, rnd(-.3, .3)), C('#6f9a50')); for (let i = 0; i < 6; i++) box(prop, inn(12.98, 1.2 + (i % 2) * .06, 42.4 - i * .2, 0, rnd(-.3, .3)), .16, .22 + (i % 3) * .06, .13, pick(['#c8302a', '#e6a23a', '#7a4a2e', '#f0e6d0']), .01); prop.add(cyl(.07, .1, .32, 12), inn(12.95, 1.24, 39.4), C('#c9ced4'));
      // mezzanine : rive blanche, garde-corps de verre noir, spots
      box(prop, inn(14.15, 3.02, 40.6), 2.3, .16, 10.1, '#e9e6df', 0); box(prop, inn(13.02, 3.3, 40.6), .05, .74, 10.1, '#1c1b21', 0); box(metal, inn(13.02, 3.68, 40.6), .07, .04, 10.1, al, 0); for (const z of [38.4, 40.2, 42]) { prop.add(cyl(.07, .07, .3, 12), inn(13.4, 2.8, z), C('#d9d9d6')); globe.add(cyl(.055, .055, .02, 12), inn(13.4, 2.64, z), C('#ffffff')); }
      // lustre blanc à pampilles, au-dessus de la salle
      { const X = 9.9, Z = 39.6, w = '#fbfaf6'; prop.add(new THREE.LatheGeometry([[0, 0], [.05, .02], [.1, .1], [.04, .18], [.07, .3], [.13, .42], [.05, .52], [.035, .8], [0, .8]].map(p => new THREE.Vector2(...p)), 14), inn(X, 2.45, Z), C(w)); rod(prop, wpI(X, 3.2, Z), wpI(X, 4, Z), .015, '#d9d6cf', 5); for (const [n, r, h, s] of [[8, .62, 2.6, 1], [5, .36, 2.95, .8]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (n === 5 ? .4 : 0), c = Math.cos(a), q = Math.sin(a), P = [[0, 0], [.35, -.12], [.75, -.1], [1, .06]].map(([k, v]) => new V3(X + c * r * k, y + h + v, Z + q * r * k)); prop.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 8, .017, 5), null, C(w)); prop.add(cyl(.06, .025, .04, 10), inn(X + c * r, h + .08, Z + q * r), C(w)); prop.add(cyl(.014, .014, .09, 6), inn(X + c * r, h + .14, Z + q * r), C(w)); globe.add(sph(.03 * s, 8, 6), inn(X + c * r, h + .22, Z + q * r, 0, 0, 0, 1, 1.7, 1), C('#ffffff')); for (const k of [.5, .85]) prop.add(sph(.022, 6, 5), inn(X + c * r * k, h - .19, Z + q * r * k, 0, 0, 0, 1, 1.7, 1), C('#eef4f6')); } }
      // mur des vins et étagère des gâteaux emballés, côté salle
      box(prop, inn(10.4, 1.4, 35.82), 3.6, 2.3, .06, '#1f1d23', 0); for (let j = 0; j < 4; j++) { box(prop, inn(10.4, .55 + j * .52, 35.98), 3.6, .05, .34, '#2b2930', 0); for (let i = 0; i < 20; i++) { const c = pick(['#1f2a20', '#2a1a1c', '#23202a', '#3a4a2a']); prop.add(cyl(.045, .045, .27, 7), inn(8.72 + i * .177, .71 + j * .52, 35.98), C(c)); prop.add(cyl(.016, .024, .11, 6), inn(8.72 + i * .177, .9 + j * .52, 35.98), C(pick(['#8a1f2a', '#c9a55a', '#1f1f24']))); box(prop, inn(8.72 + i * .177, .69 + j * .52, 36.028), .062, .1, .008, '#f3ecda', 0); } } plane(canvasTex(256, 320, (g, W, H) => { g.fillStyle = '#26252b'; g.fillRect(0, 0, W, H); g.fillStyle = '#efe6d6'; g.fillRect(12, 12, W - 24, H - 24); for (const [x, q, r, c] of [[110, 130, 62, '#d98aa0'], [160, 190, 54, '#8a5a7a'], [96, 216, 44, '#e6b06a'], [170, 100, 30, '#5b6f9a']]) { g.globalAlpha = .82; g.fillStyle = c; g.beginPath(); g.ellipse(x, q, r, r * .72, x, 0, 7); g.fill(); } g.globalAlpha = 1; }), .8, 1, inn(12.9, 2, 35.72));
      box(prop, inn(12.75, .95, 36.4), .8, 1.9, .8, '#17171b', .03); box(prop, inn(12.33, .98, 36.4), .02, 1.6, .62, '#dfeef2', 0); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) prop.add(cyl(.04, .04, .2, 7), inn(12.3, .42 + j * .38, 36.16 + i * .12), C(pick(['#d9302a', '#3f9a5b', '#f0a02c', '#dff0f4']))); rec(12.6, 36.4, 1.1, 1);
      // coin vitré donnant sur la rue : verre sombre et lettres claires
      const letters = (t, w, m, s = 60) => plane(canvasTex(1024, 128, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(233,236,240,.92)'; g.font = `600 ${s}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, H / 2, W - 20); }), w, w / 8, m, { transparent: true, side: THREE.DoubleSide, depthWrite: false }); for (const z of [35.85, 37.85, 39.9]) box(prop, inn(7.65, 1.5, z), .08, 3, .08, '#1c1b20', 0); box(prop, inn(7.65, 2.96, 37.9), .08, .1, 4.1, '#1c1b20', 0); g2(7.65, 1.5, 37.88, .02, 2.9, 4); g2(7.62, 1.5, 37.88, .02, 2.9, 4); letters('E U R O P A', 2.5, inn(7.56, 2.45, 37.9, 0, -Math.PI / 2), 92); letters('G E L A T E R I A   ·   W I N E   B A R', 3.4, inn(7.56, 1.72, 37.9, 0, -Math.PI / 2), 46);
      for (const x of [4.75, 5.5, 7.05, 7.6]) box(prop, inn(x, 1.5, 39.92), .07, 3, .07, '#1c1b20', 0); box(prop, inn(6.2, 2.4, 39.92), 2.9, .08, .07, '#1c1b20', 0); g2(5.12, 1.2, 39.92, .7, 2.3, .02); box(metal, inn(5.62, 1.2, 40.6, 0, .25), .03, .9, .03, al, 0); g2(5.55, 1.2, 40.6, .02, 2.2, 1.3);
      const cc = (x, z, h, c) => chair(x, z, h, c), tb = (x, z) => table(x, z); tb(6.3, 37.3); cc(5.45, 37.15, Math.PI / 2); cc(6.3, 38.2, Math.PI, '#4f86a8'); cc(6.5, 36.4, 0); tb(9, 37.5); cc(8.2, 37.5, Math.PI / 2, '#4f86a8'); cc(9, 38.4, Math.PI); tb(10.75, 38.1); cc(10.75, 39, Math.PI); tb(9.6, 40.4); cc(8.8, 40.5, Math.PI / 2); cc(10.4, 40.4, -Math.PI / 2, '#4f86a8'); // de quoi passer partout : 60 cm au moins (tests/bar.py)
      // vitrine d'aluminium de la grande entrée (disparaît quand on est dedans)
      { const K = new Build(), Q = new Build(), a = (z, h, w, hh, d = .06) => K.add(new THREE.BoxGeometry(d, hh, w), inn(4.72, h, z), C('#c9cdd1')); for (const z of [41, 42.55, 44.26]) a(z, 1.35, .07, 2.6); a(42.6, 2.3, 3.3, .07); a(43.4, .1, 1.7, .16); a(42.6, 2.62, 3.3, .07); Q.add(new THREE.BoxGeometry(.02, 2.1, 1.64), inn(4.72, 1.25, 43.4), C('#ffffff')); K.add(new THREE.BoxGeometry(1.45, .06, .05), inn(5.45, 2.2, 41.02), C('#c9cdd1')); K.add(new THREE.BoxGeometry(1.45, .06, .05), inn(5.45, .06, 41.02), C('#c9cdd1')); K.add(new THREE.BoxGeometry(.06, 2.2, .05), inn(6.15, 1.12, 41.02), C('#c9cdd1')); K.add(cyl(.02, .02, .7, 8), inn(6, 1.15, 41.1), C('#eef1f3')); Q.add(new THREE.BoxGeometry(1.4, 2.1, .02), inn(5.45, 1.12, 41.02), C('#ffffff')); hd.add(K.mesh(T.metal)); const q = Q.mesh(T.glass, false, false); q.renderOrder = 3; hd.add(q); }
      rec(9.4, 43.6, 6.6, 1.2);
    }
    table(3.75, 46); chair(3.7, 45.2, 0); chair(3.7, 46.85, Math.PI);
    scene.add(hd); RA_.hide = hd; RA_.bar = { y, z: 40.4 }; poolL.push([4, 38.5, 4], [4, 42.6, 4]);
  }
  function louvreTo(F, at, x, y) { F.prop.add(rbox(1.3, 2.5, .08, .02), at(x, y + 1.22, .02), C('#8a3524')); for (const s of [-1, 1]) for (const [a, h] of [[.45, .55], [1.1, .5], [1.7, .5]]) F.prop.add(rbox(.46, h, .05, .02), at(x + s * .31, y + a, .07), C('#b04630')); }
  function roofTo(F, at, w) { const n = 52, g = new THREE.PlaneGeometry(w + .5, 3.2, n * 2, 1), P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, (Math.round((P.getX(k) / (w + .5) + .5) * n * 2) % 2) * .09); g.computeVertexNormals(); F.prop.add(g, at(0, 6.85, -.7, -Math.PI / 2 + .25), C('#c47d54')); F.plast.add(new THREE.BoxGeometry(w, .3, 10.8), at(0, 6.3, -5.5), C('#cbb48c')); }

  yield;
  // ───────── Piazza Umberto I
  const cream = '#efe0c2', pink = '#e8b59a', PZ = -88;
  { // Chiesa del Rosario : façade crème et rose, clocher-mur à trois cloches, tour de l'horloge
    const at = frame(10.6, 3, PZ, 0), W = 13, st = (m, w, h, d = .4, c = cream, b = .04) => box(ash, m, w, h, d, c, b), up = new THREE.Shape(); ash.add(new THREE.BoxGeometry(W, 10.4, 14, 10, 8, 1), at(0, 5.2, -7), C('#e3cfa8'), mural);
    for (const [x, w] of [[-5.9, 1], [-2.4, .8], [2.4, .8], [5.9, 1]]) { st(at(x, 2.7, .12), w, 5.4); st(at(x, 7.6, .1), w * .9, 3.2, .34); } for (const x of [-4.15, 4.15]) { plast.add(new THREE.BoxGeometry(2.4, 4.3, .1, 4, 5, 1), at(x, 2.5, .06), C(pink), mural); plast.add(new THREE.BoxGeometry(2.4, 2.5, .1, 4, 3, 1), at(x, 7.6, .06), C(pink), mural); } for (const x of [-1.35, 1.35]) plast.add(new THREE.BoxGeometry(.9, 2.3, .1), at(x, 7.6, .06), C(pink));
    for (const y of [5.6, 9.4]) { st(at(0, y, .22), W + .3, .34, .8); st(at(0, y + .28, .3), W + .6, .16, 1, '#f6ead0'); } st(at(0, .2, .2), W + .2, .5, .6); win(at, 0, 6.8, .95, 1.6, '#7a4a30'); for (const s of [-1, 1]) { box(ash, at(s * 1.1, 1.5, .1), .28, 3, .3, '#f3e6ca'); box(prop, at(s * 1.42, 1.5, .5, 0, s * 1.2), .95, 2.95, .08, '#5b3524'); for (const q of [.6, 1.6, 2.45]) box(prop, at(s * 1.36, q, .5, 0, s * 1.2), .7, .6, .1, '#6f4430'); } prop.add(new THREE.PlaneGeometry(1.95, 3), at(0, 1.5, .02), C('#2a201b')); prop.add(new THREE.CircleGeometry(.98, 18, 0, Math.PI), at(0, 3, .02), C('#2a201b')); globe.add(sph(.05, 8, 6), at(-.3, 1.5, .05), C('#ffffff')); globe.add(sph(.05, 8, 6), at(.35, 1.6, .05), C('#ffffff')); ash.add(new THREE.TorusGeometry(1.1, .14, 6, 18, Math.PI), at(0, 3, .1), C('#f3e6ca')); st(at(0, 4.65, .2), 3.2, .22, .5);
    up.moveTo(-6.3, 9.8); up.lineTo(-6.3, 10.3); up.quadraticCurveTo(-2.9, 10.5, -2.5, 13); up.lineTo(-2.5, 13.2); up.lineTo(2.5, 13.2); up.lineTo(2.5, 13); up.quadraticCurveTo(2.9, 10.5, 6.3, 10.3); up.lineTo(6.3, 9.8); for (const [c, r, b, t] of [[-1.5, .46, 10.6, 12], [0, .56, 10.6, 12.2], [1.5, .46, 10.6, 12]]) { const p = new THREE.Path(); p.moveTo(c - r, b); p.lineTo(c - r, t); p.absarc(c, t, r, Math.PI, 0, true); p.lineTo(c + r, b); up.holes.push(p); } ash.add(new THREE.ExtrudeGeometry(up, { depth: .8, bevelEnabled: false, curveSegments: 10 }), at(0, 0, -.6), C(cream), mural);
    for (const [x, s] of [[-1.5, .8], [0, 1.1], [1.5, .8]]) { metal.add(new THREE.LatheGeometry([[0, .5], [.14, .48], [.2, .3], [.24, .1], [.34, 0], [.3, 0]].map(p => new THREE.Vector2(...p)), 14), at(x, 11.1, -.2, 0, 0, 0, s), C('#6f8a74')); rod(prop, wp(at, x - .4, 11.75, -.2), wp(at, x + .4, 11.75, -.2), .04, '#5b4a3a'); } ash.add(new THREE.ExtrudeGeometry(new THREE.Shape([[-2.9, 0], [2.9, 0], [0, 1.15]].map(p => new THREE.Vector2(...p))), { depth: 1, bevelEnabled: false }), at(0, 13.25, -.7), C('#f3e6ca')); st(at(0, 13.25, -.15), 5.9, .2, 1.3, '#f6ead0'); const cross = (x, y, z) => { rod(prop, [x, y, z], [x, y + 1.1, z], .035, '#4a4540'); rod(prop, [x - .3, y + .75, z], [x + .3, y + .75, z], .035, '#4a4540'); }; cross(10.6, 17.35, PZ - .2);
    const tw = frame(18.9, 3, PZ, 0); ash.add(new THREE.BoxGeometry(3.4, 13.2, 3.4, 4, 10, 4), tw(0, 6.6, -1.6), C(cream), mural); for (const y of [5.6, 9.4, 13.1]) st(tw(0, y, -1.6), 3.8, .3, 3.8, '#f6ead0'); prop.add(cyl(.72, .72, .1, 28), tw(0, 11.3, .14, Math.PI / 2), C('#3a4656')); prop.add(cyl(.6, .6, .1, 28), tw(0, 11.3, .17, Math.PI / 2), C('#e9ecef')); box(prop, tw(0, 11.5, .24), .06, .4, .02, '#22262e', 0); box(prop, tw(.14, 11.3, .24), .3, .05, .02, '#22262e', 0); doorW(tw, 0, .05, 1.1, 2, '#5b3524', { stone: true, arch: true }); win(tw, 0, 7, .6, .9);
    { const s = new THREE.Shape(); s.moveTo(-1.35, 0); s.lineTo(-1.35, 2.7); s.lineTo(1.35, 2.7); s.lineTo(1.35, 0); const p = new THREE.Path(); p.moveTo(-.55, .3); p.lineTo(-.55, 1.5); p.absarc(0, 1.5, .55, Math.PI, 0, true); p.lineTo(.55, .3); s.holes.push(p); ash.add(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), tw(0, 13.25, -1.9), C(cream)); st(tw(0, 16, -1.4), 3.1, .2, 1.4, '#f6ead0'); metal.add(new THREE.LatheGeometry([[0, .5], [.14, .48], [.24, .1], [.34, 0]].map(q => new THREE.Vector2(...q)), 14), tw(0, 13.95, -1.4), C('#6f8a74')); cross(18.9, 19.1, PZ - 1.4); }
    house({ face: 0, x: 25.2, z: PZ, w: 9.2, h: 9.2, d: 9, col: '#cdb893', wall: 'rub', roof: 'tile', it: [['l', -3.1, 5.6, .9, 1.3, '#6b5a4c'], ['l', -.5, 5.6, .9, 1.3, '#6b5a4c'], ['l', 2.9, 5.6, .9, 1.3, '#6b5a4c'], ['h', 1.4, 2.6, .7, .9], ['d', -2.9, null, 1.3, 2.4, '#4a3024', { stone: true, arch: true }]] }); seed = 369550137; // raccourcie pour ouvrir le belvédère ; la graine garde la suite comme avant
  }
  yield;
  { // Chiesa del Purgatorio : pierre claire, parapet crénelé, petit clocheton
    const at = frame(-4, 3, -57.6, Math.PI / 2), W = 8.8, st = (m, w, h, d = .35, c = '#f0e6d0', b = .04) => box(ash, m, w, h, d, c, b); ash.add(new THREE.BoxGeometry(W, 13, 16, 6, 8, 10), at(0, 2.5, -8), C('#e0c79a'), mural); for (const s of [-1, 1]) { st(at(s * (W / 2 - .4), 3, .08), .85, 6); st(at(s * (W / 2 - .4), 7.6, .06), .75, 2.6); } box(plast, at(0, 3, .02), W - 1.6, 5.9, .1, '#f5edda', 0); box(plast, at(0, 7.6, .02), W - 1.6, 2.6, .1, '#f5edda', 0); for (const y of [6.1, 8.95]) st(at(0, y, .15), W + .4, .3, .7);
    doorW(at, 0, 0, 1.7, 2.9, '#5b3a28', { stone: true }); ash.add(new THREE.TorusGeometry(1.15, .13, 6, 18, 2.2), at(0, 2.85, .15, 0, 0, .47), C('#e6d3ae')); win(at, 0, 7, .9, 1.2); for (let i = 0; i < 9; i++) { const x = -3.8 + i * .95; if (Math.abs(x) > 1.1) { st(at(x, 9.4, 0), .5, .6, .4); ash.add(sph(.12, 8, 6), at(x, 9.8, 0), C('#e8d8b4')); } } st(at(0, 9.6, -.4), 2.6, 1, 1.4); for (const s of [-1, 1]) st(at(s * .72, 11, -.4), .5, 2, 1.2); st(at(0, 12.1, -.4), 2.2, .4, 1.5); ash.add(new THREE.ConeGeometry(.75, 1.3, 4), at(0, 12.95, -.4, 0, Math.PI / 4), C('#f0e6d0')); metal.add(cyl(.12, .3, .5, 12), at(0, 11.1, -.4), C('#6f8a74')); rod(prop, wp(at, 0, 13.5, -.4), wp(at, 0, 14.4, -.4), .03, '#4a4540');
    const sd = frame(-12, slopeCosta(-12), -53, 0); pipe(sd, 5, -.2, 8.6, '#4a3028'); pipe(sd, -4, -.2, 8.6, '#4a3028'); doorW(sd, 1, slopeCosta(-11) - slopeCosta(-12) - .2, 1.3, 2.2, '#5b3a28', { stone: true });
  }
  { // Palazzo Naselli, le palais du prince
    const at = frame(33, 3, -72, -Math.PI / 2), W = 25, H = 13; ash.add(new THREE.BoxGeometry(W, H + 4, 16, 16, 12, 8), at(0, H / 2 - 2, -8), C('#d3b684'), mural); for (const y of [4.6, 8.9, 12.8]) { box(ash, at(0, y, .12), W + .3, .26, .5, '#e3cda0', .03); } box(ash, at(0, 13.05, .3), W + .8, .25, .9, '#e9d6ac', .03); for (const x of [-12.1, -4.2, 4.2, 12.1]) box(ash, at(x, 6.4, .1), .95, 12.8, .3, '#e0c896', .03);
    for (let i = 0; i < 7; i++) { const x = -10.2 + i * 3.4; if (Math.abs(Math.abs(x) - 4.2) < .5) continue; if (i !== 3) { box(ash, at(x, 2, .04), 1.5, 1.9, .16, '#e6d3a8'); box(prop, at(x, 2, .1), .95, 1.35, .08, '#3a3230', 0); for (let k = 0; k < 5; k++) box(prop, at(x - .38 + k * .19, 2, .16), .03, 1.35, .03, '#4a4440', 0); } louvre(at, x, 5.7, 1.1, 1.8, '#5b4636', { frame: '#e6d3a8' }); box(ash, at(x, 7.75, .12), 1.7, .16, .36, '#e9d6ac'); ash.add(new THREE.TorusGeometry(.62, .09, 6, 22), at(x, 10.9, .06, 0, 0, 0, .8, 1, 1), C('#e6d3a8')); prop.add(new THREE.CircleGeometry(.55, 20), at(x, 10.9, .04, 0, 0, 0, .8, 1, 1), C('#8d7a5c')); }
    doorW(at, 0, 0, 2.4, 2.9, '#4d3022', { stone: true, arch: true }); box(ash, at(0, 5, .25), 4, .3, .7, '#e9d6ac'); roofTiles(at, W, 16, H + .15, .12); poolL.push([31, -66, 4], [31, -78, 4]);
  }
  // côté ouest de la place : immeuble orangé et immeuble crème aux balcons
  house({ face: 1, x: -4, z: -67.4, w: 10.6, h: 9.4, d: 8, col: '#dcab8b', roof: 'flat', it: [['r', -3.2, null, 2.4, 2.5, '#5d5a55'], ['r', 0, null, 2.2, 2.5, '#5d5a55'], ['d', 3.4, null, 1.1, 2.3, '#5b3b2a', { stone: true }], ...[3.2, 6.3].flatMap(y => [['b', -2.5, y, 4.2, 1, { iron: '#4a3f3a', pots: 4 }], ['l', -3.4, y, 1, 2, '#8d4a34'], ['l', -1.5, y, 1, 2, '#8d4a34'], ['b', 2.9, y, 3, 1, { iron: '#4a3f3a' }], ['l', 2.9, y, 1, 2, '#8d4a34']])] });
  house({ face: 1, x: -4, z: -80.4, w: 15, h: 9.8, d: 8, col: '#f0dfbc', roof: 'flat', plinth: 'ash', it: [-6, -3, 0, 3, 6].flatMap((x, i) => [i % 2 ? ['r', x, null, 2, 2.6, '#c9c5b8'] : ['d', x, null, 1.3, 2.5, '#6b4530', { stone: true, arch: true }], ['b', x, 3.4, 1.9, .8, { iron: '#5a5048', pots: i === 2 ? 3 : 0 }], ['l', x, 3.4, 1, 2.1, '#7a4a34'], ['l', x, 7, 1, 1.6, '#7a4a34']]) });
  const PC = [13, -73.5]; { // fontaine et colonne. La figure au sommet est une création de Nostra : un garçon qui lève une lanterne
    const [x, z] = PC, at = (...a) => M4(x, 3, z).multiply(M4(...a)); ash.add(cyl(4, 4.1, .16, 40), at(0, .08, 0), C('#d9c8a4')); ash.add(cyl(3.6, 3.7, .16, 40), at(0, .24, 0), C('#e3d3b0')); ash.add(new THREE.LatheGeometry([[2.7, .3], [3.05, .3], [3.1, .55], [2.95, .7], [3.2, .92], [3.2, 1], [2.75, 1], [2.7, .7]].map(p => new THREE.Vector2(...p)), 40), at(), C('#dcc9a2')); prop.add(new THREE.CircleGeometry(2.75, 30).rotateX(-Math.PI / 2), at(0, .72, 0), C('#8a7a58')); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 1.2 + rnd(1.35); i % 3 ? prop.add(sph(.15, 7, 5), at(Math.cos(a) * r, .85, Math.sin(a) * r), C(pick(['#6f9a50', '#5f8f46', '#e2486a', '#f3c03f', '#ffffff']))) : ash.add(rough(rboxHi(.42, .3, .36, .08), .04), at(Math.cos(a) * r, .82, Math.sin(a) * r, 0, a), C('#cbbd9c')); }
    const c = '#e6e2d6'; for (const [w, h, y] of [[2, .5, 1], [1.6, .4, 1.4], [1.2, .7, 1.9]]) box(ash, at(0, y, 0), w, h, w, c, .05); ash.add(cyl(.42, .62, 3.2, 4), at(0, 3.8, 0, 0, Math.PI / 4), C(c)); box(ash, at(0, 5.45, 0), 1, .2, 1, '#f0ece0', .04); const br = C('#5f7a68'), b = (...a) => at(0, 5.55, 0).multiply(M4(...a)); for (const s of [-1, 1]) metal.add(caps(.09, .5, 4, 8), b(s * .12, .32, 0), br); metal.add(caps(.2, .4, 5, 12), b(0, .95, 0), br); metal.add(sph(.19, 14, 10), b(0, 1.48, 0), br); metal.add(caps(.06, .5, 4, 8), b(.32, 1.35, .05, 0, 0, -.5), br); metal.add(caps(.06, .45, 4, 8), b(-.27, .9, 0, 0, 0, .25), br); globe.add(cyl(.1, .1, .22, 8), b(.5, 1.75, .05), C('#ffffff')); metal.add(new THREE.ConeGeometry(.15, .14, 8), b(.5, 1.93, .05), br); circ(x, z, 4.05); poolL.push([x, z, 6]);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78, X = x + Math.cos(a) * 4.7, Z = z + Math.sin(a) * 4.7; prop.add(cyl(.42, .28, .6, 16), M4(X, 3.3, Z), C('#c56a42')); prop.add(cyl(.46, .46, .1, 16), M4(X, 3.62, Z), C('#d07a50')); weed(X, Z, 1.4, 3.6); circ(X, Z, .45); } }
  const post = (x, z) => { const y = groundA(x, z), c = '#2f2d30'; prop.add(cyl(.2, .26, .25, 10), M4(x, y + .12, z), C('#cfc3a8')); prop.add(cyl(.05, .12, 3.4, 10), M4(x, y + 1.9, z), C(c)); prop.add(new THREE.TorusGeometry(.09, .03, 6, 12), M4(x, y + 1, z, Math.PI / 2), C(c)); globe.add(cyl(.2, .12, .42, 6), M4(x, y + 3.85, z), C('#ffffff')); prop.add(cyl(.03, .28, .18, 6), M4(x, y + 4.15, z), C(c)); prop.add(cyl(.12, .06, .1, 6), M4(x, y + 3.6, z), C(c)); circ(x, z, .22); poolL.push([x, z, 3.6]); };
  for (const p of [[8.4, -78.5], [17.8, -78.5], [8.4, -68.5], [17.8, -68.5], [28.5, -58], [28.5, -85], [1.4, -58], [1.4, -76]]) post(...p); for (let z = 58, s = 1; z > 0; z -= 12, s = -s) post(s * 4.1, z + (s > 0 ? 3 : 0)); for (const p of [[-13, -47.6], [-32, -47.6], [-50, -47.6], [20, -47.7], [-2.4, -24.4], [-58.2, -27.5], [-63, -16]]) post(...p);
  const bench = (x, z, h) => { const y = groundA(x, z), a = frame(x, y, z, h), c = '#33302f'; for (let i = 0; i < 5; i++) box(prop, a(0, .46, -.18 + i * .095), 1.7, .03, .07, c, 0); for (let i = 0; i < 4; i++) box(prop, a(0, .58 + i * .11, -.24 - i * .03), 1.7, .08, .03, c, 0); for (const s of [-1, 1]) { rod(prop, wp(a, s * .75, 0, .22), wp(a, s * .75, .46, .18), .025, c); rod(prop, wp(a, s * .75, 0, -.28), wp(a, s * .75, .98, -.34), .025, c); prop.add(new THREE.TorusGeometry(.1, .018, 5, 12), a(s * .75, .56, .1, 0, Math.PI / 2), C(c)); } const v = [Math.sin(h), Math.cos(h)], u = [Math.cos(h), -Math.sin(h)]; for (const s of [-.42, .42]) { circ(x + u[0] * s, z + u[1] * s, .28); seats.push({ p: new V3(x + u[0] * s, y, z + u[1] * s), h, y: .07 }); } };
  bench(7, -58.6, 0); bench(20, -58.6, 0); bench(27.6, -68, -Math.PI / 2); bench(27.6, -76, -Math.PI / 2); bench(2.1, -66, Math.PI / 2);
  { let last = null; for (let x = -1; x <= 27; x += 2.8) { const z = -53.6; prop.add(cyl(.05, .09, .75, 9), M4(x, 3.38, z), C('#2f2d30')); prop.add(sph(.08, 10, 7), M4(x, 3.8, z), C('#2f2d30')); circ(x, z, .12); if (last !== null && (x < 9 || x > 14)) wire([last, 3.72, z], [x, 3.72, z], .2, .02, '#4a4644'); last = x; } } // chaîne au bord de la place
  for (const [x, z] of [[0.6, -71], [.6, -79], [.6, -84]]) { const g = new THREE.ConeGeometry(1.5, .7, 4, 1, true); rod(prop, [x, 3, z], [x, 5.6, z], .04, '#8a7a66'); cloth.add(g, M4(x, 5.5, z, 0, Math.PI / 4), C('#faf6ec')); circ(x, z, .15); prop.add(cyl(.38, .38, .03, 18), M4(x + .7, 3.7, z), C('#c9b48c')); prop.add(cyl(.03, .16, .7, 8), M4(x + .7, 3.35, z), C('#4a4440')); circ(x + .7, z, .35); }

  // Ficus taillés en boule, comme sur la place
  { const L1 = []; for (const [x, z] of [[4.4, -56.4], [10, -56.2], [17, -56.4], [24, -56.4], [29.6, -62], [29.6, -71.8], [29.6, -81], [-1, -60]]) { L1.push([x, z, rnd(.95, 1.15), rnd(6)]); circ(x, z, .5); ash.add(new THREE.TorusGeometry(.95, .12, 6, 22).rotateX(Math.PI / 2), M4(x, 3.08, z), C('#d9ccb0')); prop.add(new THREE.CircleGeometry(.9, 18).rotateX(-Math.PI / 2), M4(x, 3.05, z), C('#8a7454')); } const [g, W] = foliage([[0, 3, 0, 1.15], [.9, 2.8, .3, .9], [-.85, 2.85, .25, .92], [.1, 2.8, -.9, .88], [.1, 2.75, .9, .85], [0, 3.7, 0, .85]], '#5f9a40', { density: 58, size: .42 }); trunk(W, [[0, -.1, 0], [.12, .6, .05], [-.06, 1.3, 0], [0, 2.6, 0]], .34, .2, '#b09a7c', .24); trunk(W, [[.05, 1.1, 0], [.4, 1.7, .1], [.8, 2.5, .3]], .16, .09, '#b09a7c', .12); trunk(W, [[0, 1.1, 0], [-.4, 1.8, .1], [-.8, 2.5, .2]], .16, .09, '#a89272', .12); forest(L1, g, W, matRound); }

  yield;
  // ───────── Via Indipendenza : le grand escalier et les maisons vides
  for (let i = 0; i < 20; i++) { const z = -89 - i * 1.1, y = 3 - i * .2; for (let k = 0; k < 4; k++) ash.add(rough(rbox(1.42, .24, .34, .04), .012), M4(-2.65 + k * 1.44 + (i % 2) * .05, y - .1, z - .12, 0, rnd(-.02, .02)), C(pick(['#d9c9a8', '#cbbb9a', '#e2d4b6'])), () => .95); for (let k = 0; k < 3; k++) if (rnd() > .35) tuftAt(rnd(-3.2, 2.2), z + .15 + rnd(.6), rnd(.5, 1)); if (i % 3 === 0) { weed(-3.15, z, .8); weed(2.2, z - .4, .7); } }
  for (let i = 0; i < 10; i++) for (let k = 0; k < 5; k++) ash.add(rbox(.34, .2, 1.46, .03), M4(-47 - i, 6.2 + i * .18 + .08, -12.2 + k * 1.48), C(pick(['#d9c9a8', '#cbbb9a', '#c9b996']))); { const a = frame(-3.5, slopeInd(-92), -92, Math.PI / 2); streetSign('Via Indipendenza', a(2.2, 2.7, .14)); lantern(a, 0, 3.9); } lantern(frame(2.5, slopeInd(-104), -104, -Math.PI / 2), 0, 3.8);
  { const y = slopeInd(-119); for (let x = -3.4; x <= 2.4; x += .48) rod(prop, [x, y, -119.3], [x, y + 1, -119.3], .02, '#54504c', 5); rod(prop, [-3.5, y + 1, -119.3], [2.5, y + 1, -119.3], .035, '#54504c'); } // le belvédère
  for (let z = -60.2; z < -46.5; z += .45) rod(prop, [33.2, 3, z], [33.2, 4, z], .02, '#54504c', 5); rod(prop, [33.2, 4, -60.4], [33.2, 4, -46.5], .035, '#54504c'); // rambarde est de la place : d'un seul tenant, jusqu'au mur du palais
  streetSign('Via Roma', frame(4.5, slopeRoma(-2), -1.6, -Math.PI / 2)(0, 2.9, .12)); streetSign('Piazza Umberto I', frame(-4, 3, -62.6, Math.PI / 2)(0, 2.8, .14)); streetSign('Via Andrea Costa', frame(-3.6, 3, -47, Math.PI)(0, 2.9, .14)); streetSign('Via Luciano Manara', frame(-57.5, 8, -14.2, -Math.PI / 2)(0, 2.9, .14)); streetSign('Via Vittoria Colonna', frame(-5.2, 1.5, -13, 0)(0, 2.95, .14));
  // fils électriques d'une façade à l'autre
  for (const [a, b] of [[[-3, 7, -20], [3, 6.6, -23]], [[-3, 7.4, -39], [3, 7, -37]], [[-47, 11, -13], [-44, 11, -5.5]], [[-10, 7, -13], [-13, 7, -5.5]], [[-3.5, 6, -97], [2.5, 6, -99]], [[-40, 12, -53], [-37, 12, -47]]]) wire(a, b, .4, .016);

  yield;
  // ───────── Panneaux
  SG.push({ x: 27.6, z: -72.8, t: 'U palazzu d’u Prìncipi', f: 'Palazzo Naselli', d: 'Le palais des princes Naselli, bâti au XVIIᵉ siècle. Le village est né autour de lui.' }, { x: 6.4, z: -85.6, t: 'A chiesa d’u Rusariu', f: 'Chiesa del Rosario', d: 'Construite en 1689. Trois cloches dans le mur du haut, et une horloge sur la tour.' }, { x: -1.4, z: -54.6, t: 'Raona', f: 'Aragona', d: 'Fondée en 1606 par le comte Baldassare Naselli, qui lui donna le nom de sa mère, Beatrice Aragona.' }, { x: -39.6, z: -7.4, t: 'Via Vittoria Colonna', f: 'La rue rouge', d: 'La maison d’angle est celle des arrière-grands-parents, reconstituée d’après des photos et une vidéo prises en mai 2026.' });
  { const m = (at) => { box(prop, at(-.34, .5, 0), .12, 1, .12, '#5b5650', .03); box(prop, at(.34, .5, 0), .12, 1, .12, '#5b5650', .03); box(prop, at(0, 1.02, .03, -.35), 1.15, .66, .1, '#6b665e', .05); box(prop, at(0, 1.04, .085, -.35), .99, .5, .05, '#fff4dd', .03); box(prop, at(0, 1.16, .075, -.35), .66, .07, .02, '#2f62d9', .01); for (const k of [0, 1]) box(prop, at(0, 1.05 - k * .09, .112 + k * .033, -.35), .74, .035, .02, '#b49a78', .01); }; const ang = [-Math.PI / 2, 0, 0, Math.PI]; SG.forEach((s, i) => { m(frame(s.x, groundA(s.x, s.z), s.z, ang[i])); circ(s.x, s.z, .45); }); }

  yield;
  // ───────── Voitures garées, taxi
  const park = (x, z, h, c) => { makeCar(c, false, prop, metal, glass, frame(x, groundA(x, z), z, h)); const u = [Math.sin(h), Math.cos(h)]; for (const s of [-1.1, 0, 1.1]) circ(x + u[0] * s, z + u[1] * s, .92); };
  park(-3.3, 52, 0, '#c9ced2'); park(-3.3, 27.5, 0, '#31507d'); park(-3.3, 20, 0, '#8a3a34'); park(3.3, 14, Math.PI, '#e9e6dc'); park(-20, -48.1, Math.PI / 2, '#b9c4cc'); park(-26, -48.1, Math.PI / 2, '#4a5a52'); park(-44, -48.1, Math.PI / 2, '#d8b45a'); park(23, -48.1, Math.PI / 2, '#ffffff'); park(-59, -40, 0, '#6f8fae');

  yield;
  // ───────── Sols peints
  // deux sols ne doivent jamais être à la même hauteur au même endroit : ils clignoteraient. UNDER = sol qui passe dessous.
  const UNDER = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }, strip = (x0, x1, z0, z1, y, tex, nx, nz, o = {}) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k) + (x0 + x1) / 2, z = P.getZ(k) + (z0 + z1) / 2; P.setXYZ(k, x, typeof y === 'number' ? y : y(x, z), z); } g.computeVertexNormals(); const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: tex, roughness: .92, ...o }), { uniforms: { uDet: { value: stoneTex } }, head: 'uniform sampler2D uDet;', map: 'float dt=texture2D(uDet,vWP.xz*.37).g*.6+texture2D(uDet,vWP.zx*1.3).g*.4;diffuseColor.rgb*=mix(1.,.42+dt*.8,.5);' })); m.receiveShadow = true; scene.add(m); return m; };
  const dabs = (g, W, H, n, cols, r0, r1, a) => { g.fillStyle = '#000'; for (let i = 0; i < n; i++) { g.globalAlpha = a; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(rnd(W), rnd(H), rnd(r0, r1), rnd(r0, r1) * .7, rnd(3), 0, 7); g.fill(); } g.globalAlpha = 1; }, cracks = (g, W, H, n, c = '#4b4640') => { g.strokeStyle = c; for (let i = 0; i < n; i++) { let x = rnd(W), y = rnd(H), a = rnd(6.3); g.globalAlpha = .4; g.lineWidth = rnd(.8, 2); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { a += rnd(-.6, .6); x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; };
  const asphalt = (w, h, walk) => canvasTex(w, h, (g, W, H) => { g.fillStyle = '#918b83'; g.fillRect(0, 0, W, H); dabs(g, W, H, 500, ['#a39c92', '#7f7a74', '#b0a79a'], 14, 60, .12); dabs(g, W, H, 9000, ['#c4bcae', '#6d6862'], .5, 1.6, .5); for (let i = 0; i < 9; i++) { g.globalAlpha = .5; g.fillStyle = pick(['#7b7670', '#a8a095']); g.fillRect(rnd(W * .2, W * .7), rnd(H), rnd(20, 70), rnd(40, 160)); } g.globalAlpha = 1; cracks(g, W, H, 40); if (walk) for (const s of [0, 1]) { const k = W * 1.75 / 9, x0 = s ? W - k : 0; g.fillStyle = '#8d5f50'; g.fillRect(x0, 0, k, H); for (let y = 0, r = 0; y < H; y += 7, r++) for (let x = -(r % 2) * 7; x < k; x += 14) { g.fillStyle = pick(['#a87362', '#9c6858', '#b27e6b', '#94614f']); g.fillRect(x0 + Math.max(0, x) + .8, y + .8, Math.min(12.6, k - Math.max(0, x) - 1), 5.6); } g.fillStyle = '#d9cdb6'; g.fillRect(s ? x0 : k - 9, 0, 9, H); for (let y = 0; y < H; y += 44) { g.fillStyle = '#a99c86'; g.fillRect(s ? x0 : k - 9, y, 9, 1.5); } } });
  strip(-4.5, 4.5, -3, 92, (x, z) => slopeRoma(z) + (Math.abs(x) > 2.75 ? .14 : 0), asphalt(384, 4096, true), 72, 24); strip(-5.2, 4.6, -13.2, -2.9, 1.5, asphalt(384, 384), 1, 1, UNDER); strip(-3, 3, -47.1, -13, (x, z) => lerp(1.5, 3, clamp((-13 - z) / 34)), asphalt(256, 1600), 2, 20);
  strip(-63.5, 33.3, -53, -47, x => slopeCosta(x), (() => { const t = asphalt(4096, 256); return t; })(), 54, 1); strip(-63.5, -57.5, -47.15, -5.4, 7.99, asphalt(256, 1800), 1, 1); strip(-3.5, 2.5, -121, -110.9, -1, canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#a09680'; g.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { g.fillStyle = pick(['#cbbd9c', '#b9ab8c', '#d9ccb0', '#a89a7c']); g.beginPath(); g.ellipse(rnd(W), rnd(H), rnd(10, 20), rnd(8, 15), rnd(3), 0, 7); g.fill(); } }), 1, 1); strip(-3.5, 2.5, -111, -87.9, (x, z) => slopeInd(z) - .02, canvasTex(256, 1024, (g, W, H) => { g.fillStyle = '#b5a688'; g.fillRect(0, 0, W, H); dabs(g, W, H, 2600, ['#d3c5a6', '#94866a', '#8a9258', '#c4b594'], 2, 9, .5); }), 1, 230);
  strip(-26, -22.2, -22.8, -12.95, (x, z) => groundA(z > -15.9 ? clamp(x, -25.8, -22.5) : -25, z) + .006, canvasTex(760, 1970, (g, W, H) => { const u = 30; g.fillStyle = '#9a6557'; g.fillRect(0, 0, W, H); for (let j = 0; j * u < H; j++) for (let i = 0; i * u < W; i++) { const v = h2(i, j), d = (i + j) % 2; g.fillStyle = ['#cf9484', '#c78a7a', '#d79e8d', '#c08272'][Math.floor(v * 4)]; for (let k = 0; k < 4; k++) d ? g.fillRect(i * u + 2, j * u + 2 + k * 7, u - 4, 4.6) : g.fillRect(i * u + 2 + k * 7, j * u + 2, 4.6, u - 4); }
    g.fillStyle = 'rgba(82,52,42,.6)'; for (let y = 0; y < H; y += u * 2) g.fillRect(0, y - 1, W, 2.4); for (let x = 0; x < W; x += u * 2) g.fillRect(x - 1, 0, 2.4, H); const soil = (x, y, r, c, a) => { for (let k = 0; k < 16; k++) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.ellipse(x + rnd(-r, r), y + rnd(-r, r) * 1.6, r * rnd(.2, .7), r * rnd(.3, .9), 0, 0, 7); g.fill(); } }; for (let i = 0; i < 20; i++) soil(W * (.42 + rnd(.5)), H * rnd(.06, .8), 60, pick(['#5b4a3a', '#6f6048', '#4f4a38']), .085); for (let i = 0; i < 12; i++) soil(rnd(W), rnd(H), 54, pick(['#e6cdb8', '#dbb8a4', '#b9b08a']), .045); g.globalAlpha = 1; dabs(g, W, H, 260, ['#efe6d8', '#e4d6c2', '#6f8a44', '#8a7a5a'], 1, 4, .8); cracks(g, W, H, 5); }), 6, 30);
  yield; strip(-4, 33.3, -88, -52.9, 3.01, canvasTex(2048, 2048, (g, W, H) => { g.fillStyle = '#b9ab92'; g.fillRect(0, 0, W, H); const s = W / 37.3; for (let j = 0; j * .62 * s < H; j++) { let x = -rnd(1.4) * s; while (x < W) { const w = rnd(.8, 1.5) * s, v = rnd(-8, 10); g.fillStyle = `rgb(${226 + v},${214 + v},${192 + v})`; g.fillRect(x + 1.2, j * .62 * s + 1.2, w - 2.4, .62 * s - 2.4); x += w; } } dabs(g, W, H, 700, ['#a8987c', '#f3e8d2', '#c4b498'], 20, 90, .08); g.strokeStyle = '#c4a888'; g.lineWidth = 12; g.beginPath(); g.arc((13 + 4) * s, (88 - 73.5) * H / 35.1, 6.2 * s, 0, 7); g.stroke(); }), 1, 1);
  yield;
  // béton rouge strié et sa rigole, comme sur la vidéo
  strip(-47.2, -3, -13.1, -5.4, x => slopeCol(x) + .005, canvasTex(4096, 768, (g, W, H) => { const s = W / 44.2; g.fillStyle = '#bc7a70'; g.fillRect(0, 0, W, H); dabs(g, W, H, 420, ['#cb9488', '#ab6a60', '#d3a898', '#9f7466', '#a88f78'], 30, 150, .13); for (let i = 0; i < 26; i++) { const x = rnd(W), y = rnd(H); for (let k = 0; k < 14; k++) { g.globalAlpha = .1; g.fillStyle = i % 2 ? '#8f7a62' : '#e6bcb0'; g.beginPath(); g.ellipse(x + rnd(-120, 120), y + rnd(-60, 60), rnd(30, 110), rnd(16, 50), 0, 0, 7); g.fill(); } } g.globalAlpha = 1;
    const mid = H * .46; for (let x = 0; x < W; x += 6.5) { g.globalAlpha = .34; g.fillStyle = '#7d3c36'; g.save(); g.translate(x, mid); g.transform(1, 0, -.16, 1, 0, 0); g.fillRect(0, -H, 2, H - 26); g.restore(); g.save(); g.translate(x, mid); g.transform(1, 0, .16, 1, 0, 0); g.fillRect(0, 26, 2, H); g.restore(); g.globalAlpha = .28; g.fillStyle = '#e7b2a6'; g.fillRect(x + 3, 0, 1.4, H); } g.globalAlpha = 1; g.fillStyle = '#d49a8c'; g.fillRect(0, mid - 13, W, 26); g.fillStyle = '#b0695c'; g.fillRect(0, mid - 2, W, 4); g.fillStyle = '#ecc4b6'; g.fillRect(0, mid - 15, W, 3); g.fillRect(0, mid + 13, W, 2.4); for (let x = 200; x < W; x += 440) { g.globalAlpha = .6; g.fillStyle = '#d9a496'; g.fillRect(x, 0, 9, H); g.fillStyle = '#9d564c'; g.fillRect(x + 4, 0, 1.6, H); g.globalAlpha = 1; } for (let i = 0; i < 34; i++) { const x = rnd(W), y = rnd(H * .12, H * .88), c = i % 3 ? '#efc9bd' : '#8f5148'; for (let k = 0; k < 12; k++) { g.globalAlpha = .075; g.fillStyle = c; g.beginPath(); g.ellipse(x + rnd(-150, 150), y + rnd(-34, 34), rnd(30, 120), rnd(8, 26), rnd(-.1, .1), 0, 7); g.fill(); } } g.globalAlpha = 1; for (let i = 0; i < 90; i++) { g.globalAlpha = .3; g.fillStyle = i % 2 ? '#6f3f38' : '#f3d9cf'; g.fillRect(rnd(W), rnd(H), rnd(60, 260), rnd(1, 2.4)); } g.globalAlpha = 1; cracks(g, W, H, 26, '#7a463e'); dabs(g, W, H, 6000, ['#f1ddcf', '#7d4a40', '#d9c2a8'], .6, 2.4, .55); for (const e of [0, 1]) for (let k = 0; k < 500; k++) { g.globalAlpha = .3; g.fillStyle = pick(['#a08a6c', '#8a7a5c', '#c9b694', '#7d8a4c']); g.beginPath(); g.ellipse(rnd(W), e ? H - rnd(26) : rnd(26), rnd(6, 30), rnd(3, 12), 0, 0, 7); g.fill(); } g.globalAlpha = 1; }), 44, 1);
  strip(CX[0] - .1, -9.95, CZ[0] - .1, CZ[1] + .1, (x, z) => slopeCrispi(x, z) + .006, asphalt(4096, 400), 47, 2); // s'arrête bord à bord avec le pavé de la placette
  strip(-76, 46, -132, 134, (x, z) => { const q = nearT(x, z); return q.r.y(q.x, q.z) - .6 - ss(9.5, 12, q.d) * 9 - (x > 42 && z < -83 || z < -98.5 && x > 19 || z < -108.5 && x > 4 || x > 34 && z > -59 && z < -21 || z < -120.5 && Math.abs(x) < 9 ? 14 * ss(0, 2, q.d) : 0); }, canvasTex(8, 8, g => { g.fillStyle = '#968a76'; g.fillRect(0, 0, 8, 8); }), 52, 112); // sol neutre sous les maisons, visible quand l'une d'elles s'efface
  strip(-57.8, -47, -13.1, -5.4, x => slopeCol(x) - .03, canvasTex(1024, 512, (g, W, H) => { g.fillStyle = '#b7a78a'; g.fillRect(0, 0, W, H); dabs(g, W, H, 3000, ['#d3c5a6', '#94866a', '#c4b594', '#8a9258'], 2, 9, .45); }), 108, 1);

  yield; { const garde = seed; seed = 6262; const K = { ...KIT, Build, patch, strip, asphalt, globe, caps, rec, bench, auto, signs: SG }; buildEntrata(K); yield; seed = 7373; buildSlargo(K); seed = garde; } // entrata.js
  yield;
  // ───────── Mauvaises herbes : feuillages et touffes, posées partout où la rue est vieille
  // fournies près de la maison des arrière-grands-parents, rares ailleurs (Santo, 26 décembre) : la rue doit rester agréable
  const garder = (l, part) => l.filter(([x, z, , , y], i) => (x > -39 && x < -18 && z > -24 && z < -4) || (y !== undefined && y - groundA(x, z) > .5) || (x > 2.8 && x < 5 && z < -88 && z > -96) || h2(i, 3.3) < part); { const W2 = garder(weeds, .45), T2 = garder(tufts, .3); weeds.length = tufts.length = 0; weeds.push(...W2); tufts.push(...T2); }
  { const mk = (blobs, col, o) => { const [L, W] = foliage(blobs, col, o); return [L, W.geo()]; }, V = [mk([[0, .22, 0, .3], [.2, .16, .1, .22], [-.2, .18, -.08, .24]], '#7fa04a', { density: 260, size: .24 }), mk([[0, .3, 0, .24], [.1, .5, 0, .18], [-.16, .2, .1, .22]], '#94ab58', { density: 280, size: .2 })];
    V.forEach(([L], k) => { const l = weeds.filter((_, i) => i % 2 === k), a = new THREE.InstancedMesh(L, k ? matOlive : matRound, l.length); l.forEach(([x, z, s, ry, y], i) => a.setMatrixAt(i, M4(x, (y ?? groundA(x, z)) - .04, z, 0, ry, 0, s))); a.castShadow = a.receiveShadow = true; a.computeBoundingSphere(); scene.add(a); });
    const B = new Build(); for (let i = 0; i < 11; i++) { const a = i * 2.4 + rnd(.6), l = .42 * rnd(.6, 1.15), b = rnd(.1, .24), r = rnd(.02, .12), w = .016, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * .75, l * .55, b * .35, w * .75, l * .55, b * .35, 0, l, b], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(5).fill([0, 1, .2]).flat(), 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); B.add(g, M4(Math.cos(a) * r, 0, Math.sin(a) * r, 0, a, 0), C(i % 3 ? '#93ab52' : '#cdb868'), p => lerp(.55, 1.2, p.y / .42)); } for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * .14, z = Math.sin(a) * .14, y = rnd(.36, .55); B.add(cyl(.006, .008, y, 3, true), M4(x, y / 2, z), C('#7f9a4a')); B.add(sph(.019, 5, 3), M4(x, y, z), C('#f2d13f')); }
    const m = new THREE.InstancedMesh(B.geo(), grassMat, tufts.length); tufts.forEach(([x, z, s, ry, y], i) => m.setMatrixAt(i, M4(x, (y ?? groundA(x, z)) - .02, z, 0, ry, 0, s))); m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); }

  yield;
  // ───────── Lueur des lampadaires au sol, la nuit
  { const t = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, 'rgba(255,196,120,.95)'); q.addColorStop(.4, 'rgba(255,170,90,.42)'); q.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), mt = RA_.pools = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 }); const B = new Build(); for (const [x, z, r] of poolL) { const g = new THREE.PlaneGeometry(r * 2, r * 2, 10, 10).rotateX(-Math.PI / 2), P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setY(k, groundA(x + P.getX(k), z + P.getZ(k)) + .04); B.add(g, M4(x, 0, z), C('#ffffff')); } const m = new THREE.Mesh(B.geo(), mt); m.renderOrder = 2; scene.add(m); RA_.poolMesh = m; }

  yield;
  // ───────── Toits derrière les façades, puis collines des Sicani
  { const L = []; for (let x = -100; x < 72; x += 8.2) for (let z = -148; z < 104; z += 8.2) { const X = x + rnd(-1.4, 1.4), Z = z + rnd(-1.4, 1.4), w = rnd(5.4, 7.6), d = rnd(5.4, 7.6), q = nearR(X, Z); if (Math.abs(X) < 9.5 && Z > 60 || Z > 56 && Math.abs(X) < 46) continue; const m = Math.max(w, d) / 2; if (q.d < m + 7.8 || (X > 30 && Z < -44) || (X > 33 && X < 82 && Z < -8) || (X > -14 && Z < -98 && X < 70) || (X > 33 - m && X < 52 && Z > -92 && Z < -56) || (X > 0 && X < 34 && Z < -86 && Z > -104)) continue; if (q.d > 34 + rnd(12)) continue; L.push([X, q.r.y(q.x, q.z) - Math.max(0, q.d - 14) * .16, Z, w, rnd(4.6, 7.4), d]); }
    const a = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, L.length), b = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .9 }), L.length); L.forEach(([x, y, z, w, h, d], i) => { const r = rnd(-.12, .12); a.setMatrixAt(i, M4(x, y + h / 2 - 4, z, 0, r, 0, w, h + 8, d)); a.setColorAt(i, C(pick(['#efdcb8', '#e6cda0', '#dcc094', '#eed6b4', '#e9c9a0']))); b.setMatrixAt(i, M4(x, y + h + .12, z, 0, r, 0, w * 1.05, .34, d * 1.05)); b.setColorAt(i, C(pick(['#c07a52', '#b87350', '#cbb594', '#c98a60', '#d6c6a8']))); }); for (const m of [a, b]) { m.receiveShadow = true; m.castShadow = true; m.computeBoundingSphere(); scene.add(m); }
}
  yield; { const garde = seed; buildCampagna({ THREE, C, M4, Build, scene, patch, stoneTex, canvasTex, nearR: nearT, noise, fbm, ss, sph, cyl, rough, rbox, U, horizon }); yield; seed = 9091; buildBelvedere({ ...KIT, strip, globe }); yield; seed = 5151; buildVicini(KIT); seed = garde; } // campagna.js

  for (const k of ['ash', 'rub', 'plast', 'prop', 'cloth', 'metal']) { yield; scene.add(Bs[k].sliced(T[k], 15, 15)); } { const m = pane.mesh(paneMat, false); scene.add(m); const g = globe.mesh(lampGlobe, false, false); scene.add(g); const q = glass.mesh(T.glass, false, false); q.renderOrder = 3; scene.add(q); }

  yield;
  // ───────── Les gens d'Aragona. Même parler que la province d'Agrigente (articles u / a / i, « un », ddr, gli) : à faire relire par quelqu'un d'Aragona
  const PEOPLE_A = [
    { id: 'calorio', name: 'Caloriu', role: 'Au comptoir du bar Europa', at: [7.9, 44.75], face: Math.PI, pitch: .9, far: 2.75, give: true,
      look: { skin: '#e6ae82', hair: '#2f2422', top: '#ffffff', apron: '#26252b', legs: '#33323a', style: 'curly', beard: true, cut: 'boucles' },
      open: ['Trasi, trasi! Chi ti dugnu?', 'Entre, entre ! Qu’est-ce que je te sers ?'],
      ask: [['Un cafè!', 'Un café !', 'Tè ccà! Caudu e forti.', 'Tiens ! Chaud et fort.', '#3b1f14', 'cafe'], ['Na granita di limuni!', 'Un granité au citron !', 'Tè ccà! Frisca, pi livari a siti.', 'Tiens ! Bien frais, pour couper la soif.', '#fff3b8', 'granita'], ['Un ggilatu di fastuca!', 'Une glace à la pistache !', 'Tè ccà! A fastuca è di Raffadali.', 'Tiens ! La pistache est de Raffadali.', '#a9bf6a'], ['Un cannulicchiu di mènnula!', 'Un petit cannolo aux amandes !', 'Tè ccà! E assèttati, un c’è prescia.', 'Tiens ! Et assieds-toi, rien ne presse.', '#a9bf6a', 'dolce']] },
    { id: 'tanina', name: 'Tanina', role: 'Elle prend son café', at: [10.75, 39], face: Math.PI, pitch: 1.14, sit: true, far: 2.2,
      look: { skin: '#efc09a', hair: '#5a3422', style: 'curly', top: '#c8566a', dress: true, sleeve: 'short', shoes: '#f3e6d0', cut: 'frisee' },
      open: ['Assèttati! Ccà u cafè è bonu assà.', 'Assieds-toi ! Ici, le café est très bon.'],
      ask: [['Chi mi cunsigli?', 'Qu’est-ce que tu me conseilles ?', 'I cannulicchi di mènnula. Unu tira a l’àutru!', 'Les petits cannoli aux amandes. On n’en mange jamais un seul !'], ['Veni ogni jornu?', 'Tu viens chaque jour ?', 'Ogni matina, prima di travagliari.', 'Chaque matin, avant de travailler.']] },
    { id: 'vicenza', name: 'Donna Vicenza', role: 'Voisine de Via Vittoria Colonna', at: [-35.9, -7.5], face: 2.6, pitch: 1.12, sit: true,
      look: { skin: '#eebd96', hair: '#d8d4d2', top: '#3f4a5e', dress: true, style: 'bun', apron: '#f6efe3', fat: true, scale: .95, old: true, glasses: true, shoes: '#3f3440', cut: 'chignonBas', frame: '#6a4a3c' },
      open: ['Talìa cu c’è! Ddrà c’è a casa d’i catananni!', 'Regarde qui voilà ! Là, c’est la maison des arrière-grands-parents !'],
      ask: [['Cu ci stava ccà?', 'Qui habitait ici ?', 'I to catananni! Chista era a so casa.', 'Tes arrière-grands-parents ! C’était leur maison.'], ['Chi ci fu ddrà?', 'Que s’est-il passé là ?', 'Sdirrupà. Ni sta strata cadèru tanti casi.', 'Elle s’est écroulée. Dans cette rue, beaucoup de maisons sont tombées.'], ['Quant’erba!', 'Que d’herbes !', 'L’erba crisci, ma i mura sunnu ancora ddrà.', 'L’herbe pousse, mais les murs sont toujours là.'], ['Pozzu taliari?', 'Je peux regarder ?', 'Certu! Trasi ni sta vaneddra.', 'Bien sûr ! Entre dans la ruelle.']] },
    { id: 'gino', name: 'Zio Gino', role: 'Devant chez lui, au 59', at: [-34.05, -32.35], face: Math.PI - .25, pitch: .7, far: 2.4,
      look: { skin: '#b97e60', hair: '#a5a3a4', top: '#ffffff', check: true, legs: '#2f5a9c', sleeve: 'short', fat: true, fort: true, glasses: 'soleil', frame: '#2a2524', brow: '#6a605a', shoes: '#5e3a28', bag: '#f6f6f3', scale: 1.07, cut: 'degarni', traits: 'bel' },
      open: ['Veni ccà! Comu jamu?', 'Viens par ici ! Comment ça va ?'],
      ask: [['Unni stai?', 'Où habites-tu ?', 'Ccà, o cinquantanovi. Chista è a me porta!', 'Ici, au cinquante-neuf. C’est ma porte !'], ['Chi hai ni stu saccu?', 'Qu’est-ce que tu as dans ce sac ?', 'Ficudìnnia! I cugglivu stamatina, a la campagna.', 'Des figues de Barbarie ! Je les ai cueillies ce matin, à la campagne.'], ['Comu si sta ccà?', 'Comment est la vie, ici ?', 'Bonu si sta. A sira, tutti assittati fora.', 'On est bien. Le soir, tout le monde s’assied dehors.']] },
    { id: 'gino', name: 'Zio Gino', role: 'Devant chez lui, au 59', at: [-34.05, -32.35], face: Math.PI - .25, pitch: .7, far: 2.4, hors: true, // le même, sans ses lunettes de soleil
      look: { skin: '#b97e60', hair: '#a5a3a4', top: '#ffffff', check: true, legs: '#2f5a9c', sleeve: 'short', fat: true, fort: true, glasses: 'rect', frame: '#b9bcc4', brow: '#6a605a', shoes: '#5e3a28', bag: '#f6f6f3', scale: 1.07, cut: 'degarni', traits: 'bel' }, open: ['', ''], ask: [] },
    { id: 'pippina', name: 'Pippina', role: 'À son balcon', at: [-2.35, -28.15], up: 0, face: 1.4, pitch: 1.2, balc: true,
      look: { skin: '#f0c09a', style: 'bun', dress: true, sleeve: 'short', cut: 'carre', hair: '#33232a', top: '#e08a4a' },
      open: ['O carusu! Acchiana, ca fazzu u cafè!', 'Eh, garçon ! Monte, je fais du café !'],
      ask: [['Grazzi, cchiù tardu!', 'Merci, plus tard !', 'Va beni. A porta è aperta.', 'D’accord. La porte est ouverte.'], ['Unni è a chiazza?', 'Où est la place ?', 'Sempri drittu, e si’ arrivatu.', 'Toujours tout droit, et tu y es.']] },
    { id: 'pe', name: 'Zu Pè', role: 'Sur son banc, comme tous les jours', at: [6.58, -58.6], face: 0, pitch: .7, sit: true, bench: true,
      look: { skin: '#d49a6e', hair: '#ece8e4', top: '#7a8a9a', legs: '#4a4640', hat: 'coppola', hatCol: '#5a5148', old: true, tash: 'brosse', cut: 'court' },
      open: ['Assèttati ccà, all’umbra.', 'Assieds-toi ici, à l’ombre.'],
      ask: [['Chi fa ccà?', 'Que faites-vous ici ?', 'Talìu cu passa. È megliu d’a televisioni.', 'Je regarde qui passe. C’est mieux que la télévision.'], ['Vossìa è di Raona?', 'Vous êtes d’Aragona ?', 'Di Raona, e mi nni vantu!', 'D’Aragona, et j’en suis fier !']] },
    { id: 'cicciu', name: 'Don Cicciu', role: 'Ancien mineur de soufre', at: [7.42, -58.6], face: 0, pitch: .62, sit: true, bench: true,
      look: { skin: '#cf9468', hair: '#d8d4d2', top: '#efe2c8', vest: '#5b4a3c', legs: '#3f3a36', bald: true, old: true, fat: true, tash: 'guidon' },
      open: ['Iu travagliava a pirrera, sutta terra.', 'Moi, je travaillais à la mine, sous terre.'],
      ask: [['Era duru?', 'C’était dur ?', 'Duru assà. Ma cantàvamu.', 'Très dur. Mais on chantait.'], ['Chi si scavava?', 'Qu’est-ce qu’on y creusait ?', 'U sùrfaru, a petra gialla.', 'Le soufre, la pierre jaune.']] },
    { id: 'nzulu', name: 'Nzulu', role: 'Il court après son ballon', walk: [[4, -64], [9, -62], [21, -63], [23, -70], [22, -81], [10, -82], [4, -74]], pitch: 1.75, v: 3.2,
      look: { skin: '#e9b288', hair: '#241b1d', style: 'messy', top: '#e8503c', legs: '#f4f8ff', shorts: true, sleeve: 'short', scale: .78, shoes: '#ffffff', cut: 'banane' },
      open: ['Iòchi cu mia?', 'Tu joues avec moi ?'], ask: [['Amunì!', 'Allez !', 'A porta è a chiesa! Tira forti!', 'Le but, c’est l’église ! Tire fort !'], ['Cchiù tardu.', 'Plus tard.', 'Sempri « cchiù tardu » dìciti!', 'Vous dites toujours « plus tard » !']] },
    { id: 'rusalia', name: 'Rusalia', role: 'Elle dessine les maisons vides', at: [1.2, -102.4], face: -1.4, pitch: 1.1,
      look: { skin: '#f3c8a6', hair: '#7a3f2a', style: 'long', top: '#6f9a7a', legs: '#e6d6b4', glasses: true, scarf: '#ffffff', brush: true, shoes: '#c06f4a', cut: 'carre', frame: '#8a4a34' },
      open: ['Sti casi sunnu vacanti. A genti partìu.', 'Ces maisons sont vides. Les gens sont partis.'],
      ask: [['Unni jeru?', 'Où sont-ils allés ?', 'In Belgiu, in Germania, in Mèrica.', 'En Belgique, en Allemagne, en Amérique.'], ['E l’erba?', 'Et l’herbe ?', 'L’erba trasi unni a genti nesci.', 'L’herbe entre là où les gens sortent.']] },
    { id: 'carmelina', name: 'Carmilina', role: 'Elle revient des courses', walk: [[1.8, 30], [1.4, 18], [1.4, 4], [1, -8], [.9, -24], [1, -8], [1.4, 4], [1.4, 18]], pitch: 1.05, v: 1.3,
      look: { skin: '#e8b48c', hair: '#5a3a2a', style: 'long', top: '#4f7fd0', dress: true, sleeve: 'short', shoes: '#f3e6d0', pack: '#d9b27c', cut: 'long' },
      open: ['Accattavu a sasizza. A megliu è chista!', 'J’ai acheté de la saucisse. La meilleure, c’est celle-ci !'],
      ask: [['A sasizza di Raona?', 'La saucisse d’Aragona ?', 'Certu! Ci facemu macari a festa.', 'Bien sûr ! On lui fait même une fête.'], ['Unni è u bar?', 'Où est le bar ?', 'U bar Europa? Ddrà sutta, a manu manca.', 'Le bar Europa ? Là en bas, à gauche.']] },
  ];
  for (const d of PEOPLE_A) { const p = makePerson(d.look), [x, z] = d.at || d.walk[0]; p.d = d; p.pos.set(x, 0, z); p.h = p.home = d.face || 0; p.wp = 1; p.wait = 0; p.asked = new Set(); if (d.balc) p.fixY = groundA(-2.6, -28.45) + 2.87; if (d.sit) p.fixY = groundA(x, z) + .07; if (d.give) p.fixY = groundA(x, z) + .3; p.hors = !!d.hors; RA_.npcs.push(p); } { const [a, b] = RA_.npcs.filter(p => p.d.id === 'gino'); b.d = a.d; RA_.gino = [a, b]; }
  { const c = frame(-35.9, groundA(-35.9, -7.5), -7.5, 2.6), K = new Build(), s = '#b9804e'; K.add(rbox(.5, .05, .48, .02), c(0, .44, -.02), C(s)); K.add(rbox(.5, .5, .05, .02), c(0, .74, -.27, -.08), C(s)); for (const a of [-1, 1]) for (const b of [-1, 1]) K.add(cyl(.022, .022, .44, 6), c(a * .21, .22, b * .2), C(s)); scene.add(K.mesh(MAT.prop)); }
  const ball = new THREE.Mesh(sph(.16, 18, 12), new THREE.MeshStandardMaterial({ roughness: .5, map: canvasTex(128, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#2f62d9'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i * 37) % 128, 12 + (i % 3) * 20, 7, 0, 7); g.fill(); } }) })); ball.castShadow = true; scene.add(ball); RA_.ball = ball;

  yield; buildChiesa(); yield; seed = 2024; buildCasa({ THREE, C, M4, V3, rnd, pick, h2, rbox, cyl, sph, canvasTex, box, MAT, Build, scene, RA_, lampGlobe, stoneTex }); REG.push(...CASA_REG); yield; // l'intérieur de la maison (casa.js), loin du village
  const tx = makeTaxi(3, 57, Math.PI, groundA(2, 57)); RA_.taxi = tx; for (const s of [-1.5, -.5, .5, 1.5]) circ(3, 57 + s, 1.05);
  RA_.dogs.push(makeDog('#d9a566', '#f6e6c8', 1.15, [-34, -14, -51.2, -48.8], [-22, 0, -50]), makeDog('#4a3a38', '#f4ece2', 1, [-61.6, -59.2, -38, -14], [-60.3, 0, -27])); // Via Andrea Costa et Via Luciano Manara
  const g = RA_.group = new THREE.Group(); for (const c of [...scene.children]) if (!had.has(c) && c !== RA_.church && c !== RA_.casa) g.add(c); scene.add(g); seed = keep;
}

// ───────── Petite voiture sicilienne : la même forme pour le taxi et les voitures garées. Repère : +z = avant
function makeCar(c, taxi, prop, metal, glass, at) {
  const col = C(c), dk = C('#2a2a30'), b = (B, x, y, z, w, h, d, k, r = .05, rx = 0) => B.add(rbox(w, h, d, r), at(x, y, z, rx), typeof k === 'string' ? C(k) : k);
  b(metal, 0, .55, 0, 1.72, .5, 3.7, col, .16); b(metal, 0, .86, 1.28, 1.6, .2, 1.05, col, .09, .1); b(metal, 0, .9, -1.45, 1.6, .22, .65, col, .09, -.08); b(metal, 0, 1.78, -.3, 1.42, .1, 1.85, col, .05);
  for (const s of [-1, 1]) { for (const [z0, z1] of [[.95, .6], [-.42, -.42], [-1.35, -1.18]]) { const A = new V3(s * .78, .95, z0).applyMatrix4(at()), D = new V3(s * .67, 1.76, z1).applyMatrix4(at()).sub(A), l = D.length(), g = new THREE.BoxGeometry(.09, l, .11); g.translate(0, l / 2, 0); metal.add(g, new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), D.normalize()), new V3(1, 1, 1)), col); }
    b(metal, s * .84, .82, -.2, .07, .3, 2.4, col, .03); b(prop, s * .87, .72, .15, .03, .05, .22, '#8d9298', .01); b(prop, s * .93, 1.06, .78, .16, .13, .1, dk, .04); for (const z of [1.15, -1.15]) { prop.add(cyl(.33, .33, .22, 20), at(s * .78, .33, z, 0, 0, Math.PI / 2), C('#26252b')); prop.add(cyl(.19, .19, .24, 14), at(s * .78, .33, z, 0, 0, Math.PI / 2), C('#c9ced4')); } prop.add(sph(.15, 14, 9), at(s * .58, .68, 1.8, 0, 0, 0, 1, 1, .5), C('#fff6dc')); b(prop, s * .66, .72, -1.84, .22, .24, .05, '#c8322a', .03); }
  b(prop, 0, .38, 1.84, 1.6, .16, .12, '#b9bcc0', .05); b(prop, 0, .38, -1.84, 1.6, .16, .12, '#b9bcc0', .05); b(prop, 0, .5, 1.88, .46, .11, .03, '#f4f4f0', .01); b(prop, 0, .5, -1.89, .46, .11, .03, '#f4f4f0', .01); b(prop, 0, .66, 1.87, .7, .12, .04, dk, .02); b(prop, 0, .8, -.2, 1.5, .06, 2.2, '#4a4650', 0);
  for (const x of [-.38, .38]) { b(prop, x, .72, .05, .56, .16, .52, '#6b5a52', .05); b(prop, x, 1, -.2, .54, .5, .12, '#6b5a52', .05, -.12); } b(prop, 0, .74, -.95, 1.3, .16, .5, '#6b5a52', .05); b(prop, 0, 1.02, -1.2, 1.3, .5, .12, '#6b5a52', .05, -.12); prop.add(new THREE.TorusGeometry(.17, .025, 6, 18), at(.38, 1.05, .55, -.5), dk);
  glass.add(new THREE.PlaneGeometry(1.34, .84), at(0, 1.36, .78, -.41), C('#ffffff')); glass.add(new THREE.PlaneGeometry(1.34, .82), at(0, 1.36, -1.27, .2, Math.PI), C('#ffffff')); if (taxi) for (const s of [-1, 1]) { b(prop, s * .885, .68, -.2, .015, .09, 2.2, '#2f62d9', 0); }
}
// Normales adoucies entre facettes proches : une tôle courbe reflète la lumière sans se découper en bandes
const lisse = (g, max = .75) => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, m = new Map(), k = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 500)).join(); for (let i = 0; i < P.count; i++) { const q = k(i); m.has(q) ? m.get(q).push(i) : m.set(q, [i]); } const out = new Float32Array(P.count * 3), c = Math.cos(max); for (const l of m.values()) for (const a of l) { let x = 0, y = 0, z = 0; for (const b of l) if (N.getX(a) * N.getX(b) + N.getY(a) * N.getY(b) + N.getZ(a) * N.getZ(b) > c) { x += N.getX(b); y += N.getY(b); z += N.getZ(b); } const d = Math.hypot(x, y, z) || 1; out.set([x / d, y / d, z / d], a * 3); } g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g; };
// Le taxi noir de Giusy : un van de voyageurs moderne, dessiné pour le jeu, sans marque ni logo. Il reste classique (demande de Santo). +z = avant
const VD = [.44, .47, .7], VH_ = [-.44, .43, .7]; // places de la conductrice et du passager
const tole = (f, w, r) => { const s = new THREE.Shape(); f(s); return new THREE.ExtrudeGeometry(s, { depth: w - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 5, curveSegments: 14 }).translate(0, 0, r - w / 2).rotateY(-Math.PI / 2); }; // un profil de côté, tiré sur toute la largeur, aux arêtes rondes
function makeTaxi(x, z, h, y) {
  const g = new THREE.Group(), K = new Build(), D = new Build(), G = new Build(), at = (...a) => M4(...a), bk = '#1b1e27', dk = '#0f1116', cr = '#c9d0da', vit = '#0b0f18', b = (B, X, Y, Z, w, hh, d, c, r = .04, ...rot) => B.add(r ? rboxHi(w, hh, d, r) : new THREE.BoxGeometry(w, hh, d), at(X, Y, Z, ...rot), C(c));
  // caisse : le profil de côté, tiré sur toute la largeur, aux arêtes rondes
  K.add(lisse(tole(s => { s.moveTo(-2.28, .34); s.lineTo(-2.37, .46); s.lineTo(-2.37, 1.08); s.quadraticCurveTo(-2.37, 1.24, -2.24, 1.24); s.lineTo(1.5, 1.24); s.bezierCurveTo(1.86, 1.22, 2.12, 1.14, 2.27, 1); s.quadraticCurveTo(2.42, .86, 2.44, .66); s.lineTo(2.46, .5); s.quadraticCurveTo(2.45, .33, 2.28, .32); s.lineTo(1.87, .32); s.absarc(1.42, .38, .455, 0, Math.PI, false); s.lineTo(.96, .32); s.lineTo(-.96, .32); s.absarc(-1.42, .38, .455, 0, Math.PI, false); s.lineTo(-1.88, .32); }, 1.98, .11)), null, C(bk));
  { const u = tole(s => { s.moveTo(-2.36, 1.12); s.quadraticCurveTo(-2.34, 1.7, -2.25, 1.98); s.quadraticCurveTo(-2.18, 2.18, -1.96, 2.19); s.lineTo(.5, 2.19); s.quadraticCurveTo(.88, 2.17, 1.02, 2.05); s.lineTo(.96, 2.02); s.lineTo(.2, 2.06); s.lineTo(.2, 1.12); }, 1.94, .1), P = u.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) * (1 - Math.max(0, P.getY(i) - 1.15) * .1)); K.add(lisse(u), null, C(bk)); }
  b(D, 0, .42, -.05, 1.8, .24, 4.4, dk, .06);
  const pil = (s, a, c, w = .1) => { const A = new V3(s * a[0], a[1], a[2]), E = new V3(s * c[0], c[1], c[2]).sub(A), l = E.length(), q = rboxHi(w, l, w, .03); q.translate(0, l / 2, 0); K.add(q, new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), E.normalize()), new V3(1, 1, 1)), C(bk)); };
  const pen = .098, cote = y => .97 * (1 - Math.max(0, y - 1.15) * .1); // les flancs rentrent un peu vers le toit
  for (const s of [-1, 1]) { pil(s, [.9, 1.2, 1.72], [.81, 2.1, .92], .09); pil(s, [.92, 1.2, .24], [.84, 2.08, .24], .12);
    // vitres arrière teintées, d'un seul bandeau, avec un reflet
    b(D, s * (cote(1.66) + .002), 1.66, -1.02, .02, .6, 2.36, dk, .02, 0, 0, s * pen); for (const [q, l] of [[-.37, 1.04], [-1.55, 1.14]]) b(D, s * (cote(1.66) + .01), 1.66, q, .02, .53, l, vit, .02, 0, 0, s * pen); for (const [q, l] of [[-.2, .5], [-1.35, .62]]) b(D, s * (cote(1.78) + .021), 1.78, q, .004, .07, l, '#3a4a63', 0, .42, 0, s * pen);
    // flancs : jonc chromé, poignées, rail de la porte coulissante, bas de caisse, plis
    b(D, s * .985, 1.27, -.35, .02, .028, 3.86, cr, .008); b(D, s * .992, 1.13, -1.42, .014, .022, 1.62, '#07080c', 0); for (const q of [.24, -.86]) b(D, s * .992, .84, q, .008, .8, .014, '#07080c', 0); b(D, s * .992, .84, 1.12, .008, .5, .014, '#07080c', 0); for (const q of [.42, -.7]) { b(D, s * .996, 1.04, q, .03, .06, .24, dk, .02); b(D, s * 1.012, 1.045, q, .03, .035, .2, cr, .014); } b(D, s * .985, .4, -.02, .05, .13, 1.86, '#2b2f3a', .03); b(D, s * .995, .66, 0, .02, .05, 1.88, '#2b2f3a', .01); D.add(cyl(.075, .075, .01, 18), at(s * .99, .98, -2.02, 0, 0, Math.PI / 2), C('#101218'));
    // rétroviseurs avec clignotant
    b(K, s * 1.03, 1.3, 1.36, .14, .05, .08, bk, .02); b(K, s * 1.16, 1.4, 1.36, .2, .28, .14, bk, .06); b(D, s * 1.16, 1.41, 1.285, .15, .21, .015, '#8fb0c8', .01); b(D, s * 1.17, 1.33, 1.432, .14, .022, .012, '#ffa63a', .005);
    // roues : pneu, jante claire à dix branches, moyeu
    for (const q of [1.42, -1.42]) { D.add(new THREE.TorusGeometry(.295, .095, 14, 40), at(s * .9, .38, q, 0, Math.PI / 2, 0, 1, 1, 1.35), C('#17181d')); D.add(cyl(.3, .3, .12, 30), at(s * .87, .38, q, 0, 0, Math.PI / 2), C('#2a2d35')); D.add(new THREE.TorusGeometry(.262, .02, 8, 36), at(s * .965, .38, q, 0, Math.PI / 2), C('#e4e8ee')); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; D.add(rboxHi(.03, .24, .034, .01), at(s * .955, .38, q).multiply(M4(0, 0, 0, a)).multiply(M4(0, .14, 0, 0, 0, -s * .08)), C('#dfe4eb')); } D.add(cyl(.05, .062, .06, 18), at(s * .955, .38, q, 0, 0, -s * Math.PI / 2), C('#eef1f5')); }
    // phares : une lame claire qui file sur l'aile, un trait de lumière dessous ; antibrouillard
    { const m = (...a) => at(s * .7, .945, 2.265, -.42, s * .42, -s * .1).multiply(M4(...a)); D.add(rboxHi(.5, .17, .09, .045), m(), C('#20242e')); for (const q of [-.12, .06]) { D.add(sph(.062, 18, 12), m(s * q, .012, .035, 0, 0, 0, 1, 1, .55), C('#f4f9ff')); D.add(new THREE.TorusGeometry(.066, .009, 8, 24), m(s * q, .012, .045), C('#aab4c2')); } D.add(rboxHi(.46, .022, .04, .01), m(0, -.068, .04), C('#ffffff')); D.add(rboxHi(.022, .13, .04, .01), m(s * .225, 0, .035), C('#ffffff')); } b(D, s * .76, .5, 2.4, .26, .13, .1, dk, .04, 0, s * .22); D.add(sph(.042, 14, 10), at(s * .76, .5, 2.45, 0, 0, 0, 1, 1, .5), C('#eef6ff'));
    // feux arrière verticaux
    b(D, s * .87, 1.5, -2.335, .12, .74, .05, '#3a1216', .03, .07); b(D, s * .87, 1.64, -2.335, .09, .3, .07, '#d8322a', .02, .07); b(D, s * .87, 1.36, -2.352, .09, .13, .07, '#ffb04a', .02, .07); b(D, s * .87, 1.22, -2.362, .09, .1, .07, '#f4f4f0', .02, .07); }
  // face avant : calandre sombre à deux lames, prise d'air, plaque ; hayon
  b(D, 0, .8, 2.43, .86, .2, .07, dk, .05, -.12); for (const q of [.755, .845]) b(D, 0, q, 2.468 - (q - .75) * .12, .8, .02, .02, cr, .008); b(D, 0, .43, 2.42, 1.06, .11, .09, dk, .04); b(D, 0, .36, 2.42, 1.5, .03, .1, '#2b2f3a', .015); b(D, 0, 1.68, -2.335, 1.42, .52, .03, vit, .03, .1); b(D, -.2, 1.78, -2.345, .6, .07, .01, '#3a4a63', 0, .1, 0, .3); b(D, 0, 1.1, -2.385, .5, .05, .03, cr, .012); b(D, 0, .46, -2.35, 1.7, .2, .12, '#2b2f3a', .05);
  // tableau de bord, essuie-glaces, barres de toit
  b(D, 0, 1.24, 1.38, 1.6, .1, .56, '#2b2e38', .04); for (const s of [-.34, .4]) b(D, s, 1.3, 1.735, .58, .016, .018, '#0b0c10', .006, -.72, 0, .1); for (const s of [-1, 1]) b(D, s * .76, 2.225, -.75, .035, .035, 2.5, '#3a3f4b', .014);
  for (const s of [-1, 1]) { b(D, s * .44, 1.36, .4, .56, .72, .14, '#8a7462', .06, -.08); b(D, s * .44, 1.36, .478, .4, .6, .012, '#a08a76', .01, -.08); b(D, s * .44, 1.8, .36, .3, .2, .1, '#8a7462', .04); } D.add(new THREE.TorusGeometry(.18, .025, 8, 26), at(.44, 1.36, 1.12, -.55), C('#16181e')); D.add(sph(.05, 12, 8), at(.44, 1.36, 1.12, -.55, 0, 0, 1, 1, .5), C('#2b2e38')); b(D, .44, 1.36, 1.12, .32, .03, .02, '#16181e', .01, -.55); G.add(new THREE.PlaneGeometry(1.62, 1.2), at(0, 1.66, 1.34, -.72), C('#ffffff'));
  const mk = MAT.van || (MAT.van = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .17, metalness: .3, envMapIntensity: 2.4 })); g.add(K.mesh(mk), D.mesh(MAT.toy)); const gl = G.mesh(MAT.carGlass || (MAT.carGlass = new THREE.MeshStandardMaterial({ color: '#bfe0ee', transparent: true, opacity: .09, roughness: .05, depthWrite: false })), false, false); gl.renderOrder = 3; g.add(gl);
  // enseigne et plaque « GIUSY »
  const enseigne = MAT.taxi || (MAT.taxi = new THREE.MeshStandardMaterial({ roughness: .3, emissive: '#ffffff', emissiveIntensity: .25, map: canvasTex(384, 128, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); c.fillStyle = '#14161c'; c.font = '800 96px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TAXI', W / 2, H / 2 + 6); }) })); enseigne.emissiveMap = enseigne.map;
  const socle = new Build(); socle.add(rboxHi(.74, .25, .15, .05), at(0, 2.35, .42), C('#fffaf0')); socle.add(rboxHi(.5, .05, .2, .02), at(0, 2.21, .42), C('#1b1e27')); g.add(socle.mesh(MAT.toy)); for (const q of [1, -1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(.68, .2), enseigne); e.position.set(0, 2.35, .42 + q * .077); if (q < 0) e.rotation.y = Math.PI; g.add(e); }
  const plaque = MAT.plaque || (MAT.plaque = new THREE.MeshStandardMaterial({ roughness: .4, map: canvasTex(256, 60, (c, W, H) => { c.fillStyle = '#f7f7f2'; c.fillRect(0, 0, W, H); c.fillStyle = '#1f4fa8'; c.fillRect(0, 0, 20, H); c.fillRect(W - 20, 0, 20, H); c.fillStyle = '#14161c'; c.font = '800 46px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GIUSY', W / 2, H / 2 + 4); }) })), pq = new THREE.Mesh(new THREE.PlaneGeometry(.52, .12), plaque); pq.position.set(0, .56, 2.475); g.add(pq); const pr = new THREE.Mesh(pq.geometry, plaque); pr.position.set(0, .82, -2.39); pr.rotation.y = Math.PI; g.add(pr);
  g.position.set(x, y, z); g.rotation.y = h; scene.add(g);
  const d = makePerson({ skin: '#f6cfae', hair: '#c4481f', style: 'long', top: '#3f8f7c', legs: '#2f3444', sleeve: 'short', scarf: '#f3e6d0', scale: .9, cut: 'long' }); g.add(d.g); d.g.position.set(...VD); d.asked = new Set(); d.car = true;
  return { g, d, x, y, z, h, pos: new V3(x, y, z), go: 0, side: 1 };
}

// ───────── L'intérieur de la Chiesa del Rosario : murs blancs, filets dorés, plafond à caissons peint, abside et autel de marbre
function buildChiesa() {
  const g = new THREE.Group(), had = new Set(scene.children), X = 10.6, Y = 3, Z0 = -89.2, Z1 = -108, HW = 5.4, H = 8.6, B = new Build(), Mt = new Build(), G = new Build(), at = (...a) => M4(X, Y, 0).multiply(M4(...a));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), W = C('#fbf6ea'), go = C('#dcc494'), cr = C('#f3ead2'), S = RA_.solids, wd = '#8a4f2c', b = (x, y, z, w, h, d, c, r = .02, ...rot) => B.add(r ? rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d), at(x, y, z, ...rot), typeof c === 'string' ? C(c) : c);
  const surf = (w, h, m, tex, o = {}) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, color: o.c || '#fff', roughness: o.r ?? .85 })); q.applyMatrix4(m); q.castShadow = q.receiveShadow = true; scene.add(q); return q; }, L = Z0 - Z1, zc = (Z0 + Z1) / 2;
  // sol de marbre, allée centrale verte et crème
  surf(HW * 2, L, at(0, 0, zc, -Math.PI / 2), canvasTex(1024, 1784, (c, w, h) => { const s = w / 10.8; for (let j = 0; j * s * .6 < h; j++) for (let i = 0; i < 18; i++) { const v = (i * 7 + j * 13) % 5 * 3; c.fillStyle = (i + j) % 2 ? `rgb(${232 - v},${222 - v},${204 - v})` : `rgb(${214 - v},${200 - v},${178 - v})`; c.fillRect(i * s * .6, j * s * .6, s * .6 - 1, s * .6 - 1); } c.fillStyle = '#e9dfc8'; c.fillRect(w / 2 - s * 1.05, 0, s * 2.1, h); for (const q of [-1.05, .9]) { c.fillStyle = '#4f7a68'; c.fillRect(w / 2 + q * s, 0, s * .15, h); } for (let y = 0; y < h; y += s * 1.4) { c.fillStyle = '#b9876a'; c.save(); c.translate(w / 2, y + s * .7); c.rotate(.785); c.fillRect(-s * .28, -s * .28, s * .56, s * .56); c.restore(); } }), { r: .35 });
  surf(60, 60, at(0, -.06, Z0 + 20, -Math.PI / 2), canvasTex(8, 8, c => { c.fillStyle = '#cbbd9f'; c.fillRect(0, 0, 8, 8); }));
  // plafond à caissons, vert, rouge et or, avec un ciel peint au centre
  surf(HW * 2, L, at(0, H, zc, Math.PI / 2), canvasTex(1024, 1784, (c, w, h) => { c.fillStyle = '#b5533f'; c.fillRect(0, 0, w, h); const fr = (x, y, a, d, cols) => cols.forEach(([k, e]) => { c.fillStyle = k; c.fillRect(x + e, y + e, a - 2 * e, d - 2 * e); }); fr(0, 0, w, h, [['#e6c98a', 0], ['#4f7a5c', 14], ['#d8b56a', 60], ['#b5533f', 72]]); for (const [y0, y1] of [[90, h * .34], [h * .66, h - 90]]) { fr(76, y0, w - 152, y1 - y0, [['#e9d29a', 0], ['#3f6a54', 10]]); const n = 9, m = 5, a = (w - 200) / n, d = (y1 - y0 - 48) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = 100 + i * a, y = y0 + 24 + j * d; fr(x + 4, y + 4, a - 8, d - 8, [['#e6c98a', 0], ['#8a4a36', 7], ['#5f8a6c', 16]]); c.fillStyle = '#f0d68c'; c.beginPath(); for (let k = 0; k < 8; k++) c.ellipse(x + a / 2 + Math.cos(k * .785) * 9, y + d / 2 + Math.sin(k * .785) * 9, 7, 5, k * .785, 0, 7); c.fill(); c.fillStyle = '#b5533f'; c.beginPath(); c.arc(x + a / 2, y + d / 2, 5, 0, 7); c.fill(); } }
    const px = 110, py = h * .37, pw = w - 220, ph = h * .26; fr(px - 34, py - 34, pw + 68, ph + 68, [['#e9d29a', 0], ['#4f7a5c', 12], ['#e6b95c', 26]]); const q = c.createRadialGradient(w / 2, py + ph * .4, 10, w / 2, py + ph / 2, pw * .55); q.addColorStop(0, '#fbf0d2'); q.addColorStop(.3, '#e6cf9f'); q.addColorStop(.62, '#b9a694'); q.addColorStop(1, '#74859c'); c.fillStyle = q; c.fillRect(px, py, pw, ph); for (let i = 0; i < 70; i++) { c.globalAlpha = .22; c.fillStyle = i % 3 ? '#f3e2c0' : '#a98a7c'; c.beginPath(); c.ellipse(px + 40 + rnd(pw - 80), py + ph * .62 + rnd(-30, ph * .3), rnd(20, 60), rnd(10, 26), 0, 0, 7); c.fill(); } c.globalAlpha = 1; const fig = (x, y, s, r, k) => { c.fillStyle = r; c.beginPath(); c.moveTo(x, y - 34 * s); c.quadraticCurveTo(x + 34 * s, y + 10 * s, x + 40 * s, y + 62 * s); c.lineTo(x - 40 * s, y + 62 * s); c.quadraticCurveTo(x - 34 * s, y + 10 * s, x, y - 34 * s); c.fill(); for (let i = 0; i < 9; i++) { c.globalAlpha = .28; c.strokeStyle = i % 2 ? '#2b2622' : '#fff6e0'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x + (i - 4) * 2.5 * s, y - 22 * s); c.quadraticCurveTo(x + (i - 4) * 7 * s, y + 10 * s, x + (i - 4) * 9 * s + 4, y + 60 * s); c.stroke(); } c.globalAlpha = 1; c.strokeStyle = r; c.lineCap = 'round'; c.lineWidth = 13 * s; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(x + q * 13 * s, y - 14 * s); c.quadraticCurveTo(x + q * 34 * s, y - 2 * s, x + q * 20 * s, y + 13 * s); c.stroke(); c.fillStyle = k; c.beginPath(); c.arc(x + q * 17 * s, y + 14 * s, 6 * s, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,240,190,.55)'; c.beginPath(); c.arc(x, y - 42 * s, 23 * s, 0, 7); c.fill(); c.fillStyle = '#5a4030'; c.beginPath(); c.arc(x, y - 43 * s, 16.5 * s, 0, 7); c.fill(); c.fillStyle = k; c.beginPath(); c.ellipse(x, y - 38 * s, 12 * s, 14 * s, 0, 0, 7); c.fill(); c.fillStyle = '#4a342a'; for (const q of [-1, 1]) c.fillRect(x + q * 5 * s - 1.5 * s, y - 40 * s, 3 * s, 2.4 * s); c.fillRect(x - 3 * s, y - 31 * s, 6 * s, 1.6 * s); }; for (let i = 0; i < 40; i++) { c.globalAlpha = .3; c.fillStyle = i % 2 ? '#fff8ea' : '#c4b8ae'; c.beginPath(); c.ellipse(w / 2 + rnd(-150, 150), py + ph * .62 + rnd(-24, 24), rnd(20, 54), rnd(12, 24), 0, 0, 7); c.fill(); } c.globalAlpha = 1; fig(w / 2, py + ph * .4, 1.5, '#3f62a8', '#e9c09a'); for (const [x, r] of [[-250, '#7a5a48'], [-170, '#efe6d2'], [170, '#a8483c'], [255, '#4f5f4a']]) fig(w / 2 + x, py + ph * .66, 1.05, r, '#d9a880'); c.strokeStyle = '#ffe9a0'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, py + ph * .4 - 60, 34, 0, 7); c.stroke(); }));
  // murs, pilastres, corniches, fenêtres hautes
  const wallT = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, w, h); const n = 4, a = w / n; for (let i = 0; i < n; i++) { const x = i * a; c.fillStyle = '#f5ecd2'; c.fillRect(x + a * .2, h * .3, a * .6, h * .62); c.strokeStyle = '#e0b558'; c.lineWidth = 3; c.strokeRect(x + a * .2, h * .3, a * .6, h * .62); c.fillStyle = '#fffdf6'; c.fillRect(x + a * .24, h * .33, a * .52, h * .56); } c.fillStyle = '#e8dcc2'; c.fillRect(0, h * .94, w, h * .06); });
  for (const s of [-1, 1]) { surf(L, H, at(s * HW, H / 2, zc, 0, -s * Math.PI / 2), wallT); for (let i = 0; i <= 4; i++) { const z = Z0 - i * L / 4; b(s * (HW - .1), 3, z, .3, 6, .75, W, .03); b(s * (HW - .16), 5.85, z, .42, .4, .95, go, .04); b(s * (HW - .14), .3, z, .4, .6, .9, cr, .03); } b(s * (HW - .2), 6.2, zc, .5, .28, L, W, .04); b(s * (HW - .28), 6.42, zc, .66, .12, L, go, .02); b(s * (HW - .12), 8.4, zc, .34, .3, L, cr, .03);
    for (let i = 0; i < 4; i++) { const z = Z0 - (i + .5) * L / 4; G.add(new THREE.PlaneGeometry(1.1, 1.35), at(s * (HW - .04), 7.4, z, 0, -s * Math.PI / 2), C('#ffffff')); b(s * (HW - .08), 6.68, z, .16, .1, 1.35, go, .02); b(s * (HW - .08), 8.1, z, .16, .1, 1.35, go, .02); for (const q of [-.62, 0, .62]) b(s * (HW - .07), 7.4, z + q, .08, 1.4, .06, '#7a5a3c', 0);
      b(s * (HW - .08), 3.3, z, .1, 1.5, 1.05, '#c9973f', .04); b(s * (HW - .14), 3.3, z, .06, 1.3, .86, ['#5b6f8a', '#7a5a48', '#6b7a5a', '#8a5548'][i], .02); B.add(sph(.2, 10, 8), at(s * (HW - .19), 3.55, z, 0, 0, 0, .15, 1, .9), C('#e9c09a')); B.add(sph(.3, 10, 8), at(s * (HW - .18), 3.05, z, 0, 0, 0, .12, 1, 1), C(['#efe6d2', '#3f62a8', '#a8483c', '#efe6d2'][i])); b(s * (HW - .3), 1.75, z, .45, .06, .5, go, .02); G.add(sph(.07, 8, 6), at(s * (HW - .45), 5, z + L / 8), C('#ffffff')); G.add(sph(.07, 8, 6), at(s * (HW - .45), 5, z + L / 8 - .22), C('#ffffff')); } }
  // mur d'entrée, arc triomphal et abside
  { const fr = new THREE.Shape([[-HW, 0], [HW, 0], [HW, H], [-HW, H]].map(p => new THREE.Vector2(...p))), dh = new THREE.Path(); dh.moveTo(-.95, 0); dh.lineTo(-.95, 2.9); dh.absarc(0, 2.9, .95, Math.PI, 0, true); dh.lineTo(.95, 0); fr.holes.push(dh); const q = new THREE.Mesh(new THREE.ShapeGeometry(fr, 14), new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: .85 })); q.applyMatrix4(at(0, 0, Z0, 0, Math.PI)); q.castShadow = q.receiveShadow = true; scene.add(q); G.add(new THREE.PlaneGeometry(1.9, 3.8), at(0, 1.9, Z0 + .25, 0, Math.PI), C('#ffffff')); b(0, 4.6, Z0 - .5, HW * 2 - .6, .3, 1.1, W, .04); b(0, 4.8, Z0 - 1, HW * 2 - .6, .12, .16, go, .02); for (let i = 0; i < 15; i++) Mt.add(cyl(.12, .12, 1.4 + Math.abs(i - 7) * .18, 10), at(-2.1 + i * .3, 5.7 + Math.abs(i - 7) * .09, Z0 - .35), C('#cfd3d6')); b(0, 5, Z0 - .4, 5, .5, .6, wd, .04);
    const A = new THREE.Shape([[-HW, 0], [HW, 0], [HW, H], [-HW, H]].map(p => new THREE.Vector2(...p))), ah = new THREE.Path(), r = 3.5; ah.moveTo(-r, 0); ah.lineTo(-r, 4.4); ah.absarc(0, 4.4, r, Math.PI, 0, true); ah.lineTo(r, 0); A.holes.push(ah); B.add(new THREE.ExtrudeGeometry(A, { depth: .6, bevelEnabled: false, curveSegments: 26 }), at(0, 0, Z1), W); B.add(new THREE.TorusGeometry(r + .12, .13, 8, 36, Math.PI), at(0, 4.4, Z1 + .62), go); B.add(new THREE.TorusGeometry(r + .42, .06, 6, 36, Math.PI), at(0, 4.4, Z1 + .62), go); for (const s of [-1, 1]) { b(s * (r + .45), 2.2, Z1 + .66, .7, 4.4, .25, cr, .03); b(s * (r + .4), 4.45, Z1 + .68, 1, .3, .4, go, .03); }
    const ap = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 4.4, 30, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ side: THREE.BackSide, roughness: .85, map: canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const x = i * w / 6; c.fillStyle = '#f1e6c8'; c.fillRect(x + 26, h * .12, w / 6 - 52, h * .72); c.strokeStyle = '#dcb052'; c.lineWidth = 4; c.strokeRect(x + 26, h * .12, w / 6 - 52, h * .72); c.fillStyle = '#dcc494'; c.fillRect(x - 5, 0, 10, h); } }) })); ap.applyMatrix4(at(0, 2.2, Z1)); ap.receiveShadow = true; scene.add(ap);
    const dm = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, Math.PI, Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ side: THREE.BackSide, roughness: .85, map: canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#f9f1dc'; c.fillRect(0, 0, w, h); for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) { c.fillStyle = '#eadbb0'; c.fillRect(i * w / 12 + 8, 60 + j * 90, w / 12 - 16, 72); c.fillStyle = '#fffaf0'; c.fillRect(i * w / 12 + 18, 70 + j * 90, w / 12 - 36, 52); c.fillStyle = '#d9a94a'; c.beginPath(); c.arc((i + .5) * w / 12, 96 + j * 90, 11, 0, 7); c.fill(); } }) })); dm.applyMatrix4(at(0, 4.4, Z1)); scene.add(dm); surf(r * 2, r, at(0, .01, Z1 - r / 2, -Math.PI / 2), canvasTex(64, 64, c => { c.fillStyle = '#e2d6bc'; c.fillRect(0, 0, 64, 64); }), { r: .4 }); }
  // autel de marbre rouge, Madone dans sa niche, cierges et fleurs
  for (let i = 0; i < 3; i++) b(0, .08 + i * .15, Z1 + .15 - i * .4, 6 - i * .7, .16, 3 - i * .55, i % 2 ? '#d9cdb4' : '#7f9a88', .02); b(0, .95, Z1 - .5, 2.6, .95, .8, '#a8483c', .04); b(0, .95, Z1 - .08, 2.1, .66, .05, '#f4ead4', .02); b(0, .95, Z1 - .04, .5, .5, .04, go, .02); b(0, 1.47, Z1 - .5, 2.9, .12, 1, '#fbf6ea', .03); b(0, 1.75, Z1 - 1.5, 3.4, 2.6, .7, '#efe2c6', .05); b(0, 1.9, Z1 - 1.12, 1.6, .5, .1, '#b5533f', .03); for (const s of [-1, 1]) { Mt.add(cyl(.17, .19, 2.4, 16), at(s * 1.2, 4.15, Z1 - 1.4), C('#b0605a')); b(s * 1.2, 5.45, Z1 - 1.4, .5, .22, .5, go, .04); } b(0, 5.68, Z1 - 1.45, 3.3, .24, .7, '#fbf6ea', .04); B.add(new THREE.TorusGeometry(1.05, .14, 8, 26, Math.PI), at(0, 5.75, Z1 - 1.4), go); b(0, 4.2, Z1 - 1.72, 1.9, 2.5, .1, '#3f5f9a', .02);
  { const M = (...a) => at(0, 3.05, Z1 - 1.35).multiply(M4(...a)); B.add(new THREE.LatheGeometry([[0, 0], [.42, 0], [.4, .1], [.3, .7], [.24, 1.05], [.12, 1.25], [0, 1.27]].map(p => new THREE.Vector2(...p)), 22), M(0, .1, 0), C('#4a74c4')); B.add(new THREE.LatheGeometry([[0, 0], [.3, 0], [.26, .5], [.16, 1.1], [0, 1.15]].map(p => new THREE.Vector2(...p)), 18), M(0, .12, .13), C('#fbf3e6')); B.add(sph(.17, 18, 12), M(0, 1.5, .02), C('#f0c8a4')); B.add(sph(.205, 18, 12, 0, 6.283, 0, 1.9), M(0, 1.52, -.03, -.35), C('#4a74c4')); Mt.add(cyl(.17, .12, .13, 12), M(0, 1.72, 0), C('#e8bf52')); Mt.add(new THREE.TorusGeometry(.36, .02, 6, 30), M(0, 1.62, -.1), C('#e8bf52')); B.add(caps(.075, .13, 4, 10), M(.17, .98, .2, .3, 0, -.3), C('#f7e3cc')); B.add(sph(.075, 10, 8), M(.2, 1.17, .22), C('#f0c8a4')); }
  const candle = (x, y, z, h, lit = true) => { B.add(cyl(.028, .03, h, 8), at(x, y + h / 2, z), C('#fbf3df')); if (lit) G.add(sph(.034, 8, 6), at(x, y + h + .045, z, 0, 0, 0, .8, 1.7, .8), C('#ffffff')); }; for (const x of [-1.2, -.95, -.7, .7, .95, 1.2]) { Mt.add(cyl(.05, .08, .22, 10), at(x, 1.64, Z1 - .75), C('#e0b558')); candle(x, 1.75, Z1 - .75, .42); }
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) B.add(sph(.1, 7, 5), at(s * 1.9 + rnd(-.25, .25), .75 + rnd(.4), Z1 + .3 + rnd(-.2, .2)), C(pick(['#ffffff', '#f6d5dd', '#6f9a50', '#5f8f46', '#e2486a']))); for (const s of [-1, 1]) { B.add(cyl(.2, .14, .4, 14), at(s * 1.9, .5, Z1 + .3), C('#c9973f')); S.push({ x: X + s * 1.9, z: Z1 + .3, r: .3 }); }
  // bancs de bois
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = -92.6 - i * 1.3, x = s * 2.95; b(x, .46, z, 3.3, .06, .42, '#8a6248', .02); b(x, .78, z + .22, 3.3, .5, .05, '#7c553d', .02, -.1); b(x, .98, z + .27, 3.36, .06, .12, '#654330', .02); for (const q of [-1, 1]) b(x + q * 1.62, .48, z + .04, .07, .96, .52, '#654330', .03); S.push({ x: X + x, z: z + .05, w: 1.72, d: .3 }); if (i % 2 === 0) RA_.seats.push({ p: new V3(X + s * 1.75, Y, z), h: Math.PI, y: .07, in: true }); }
  // lustre, porte-cierges où l'on peut allumer une bougie
  for (const z of [-94.5, -102]) { Mt.add(cyl(.015, .015, 2.2, 6), at(0, H - 1.1, z), C('#c9973f')); Mt.add(new THREE.TorusGeometry(.62, .03, 6, 26).rotateX(Math.PI / 2), at(0, 6.2, z), C('#e0b558')); Mt.add(sph(.12, 12, 8), at(0, 6.3, z), C('#e0b558')); for (let i = 0; i < 10; i++) { const a = i * .628; G.add(sph(.055, 8, 6), at(Math.cos(a) * .62, 6.38, z + Math.sin(a) * .62), C('#ffffff')); } }
  const vx = 4.3, vz = -105.6; for (let j = 0; j < 3; j++) { b(vx, .75 + j * .2, vz - j * .24, 1.5, .05, .22, '#4a4038', .01); for (let i = 0; i < 6; i++) if (j !== 1 || i !== 3) candle(vx - .6 + i * .24, .78 + j * .2, vz - j * .24, .16 + h2(i, j) * .14, h2(i + 3, j) > .3); } for (const s of [-1, 1]) b(vx + s * .7, .45, vz - .25, .05, .95, .6, '#4a4038', .01); S.push({ x: X + vx, z: vz - .2, w: .8, d: .4 }); S.push({ x: X, z: Z1 - .5, w: 1.6, d: .6 }); B.add(cyl(.028, .03, .3, 8), at(vx + .12, 1.13, vz - .24), C('#fbf3df'));
  const mine = RA_.mine = new THREE.Mesh(sph(.045, 10, 8), lampGlobe.clone()); mine.material.emissiveIntensity = 3.4; mine.applyMatrix4(at(vx + .12, 1.35, vz - .24, 0, 0, 0, .8, 1.8, .8)); mine.visible = false; scene.add(mine);
  for (const s of [-1, 1]) { B.add(cyl(.32, .16, .3, 18), at(s * 2.4, 1, Z0 - 1.3), C('#e9e2d2')); B.add(cyl(.08, .2, .85, 14), at(s * 2.4, .43, Z0 - 1.3), C('#d9cfba')); S.push({ x: X + s * 2.4, z: Z0 - 1.3, r: .35 }); }
  { const p = { x: X - 4.1, z: -105.4, t: 'U tettu', f: 'Le plafond peint', d: 'La patronne d’Aragona est la Madonna del Rosario. Pendant une restauration, on a retrouvé les peintures anciennes du plafond de bois : elles sont exposées dans la crypte.', in: true, cam: [[X, Y + 1.1, -93.5], [X, Y + 8, -100.5]] }; RA_.signs.push(p); b(-4.1, .55, -105.4, .1, 1.1, .1, '#654330'); b(-4.1, 1.15, -105.35, .8, .55, .06, wd, .02, -.35); b(-4.1, 1.17, -105.31, .68, .44, .02, '#fff4dd', .01, -.35); S.push({ x: X - 4.1, z: -105.4, r: .35 }); }
  scene.add(B.mesh(mat)); scene.add(Mt.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .4 }))); const gm = lampGlobe.clone(); gm.emissiveIntensity = 2.4; RA_.churchGlow = gm; scene.add(G.mesh(gm, false, false));
  const d = { id: 'angilu', name: 'Patri Àngilu', role: 'Curé du Rosario', at: [X + 1.9, -104.9], face: 0, pitch: .74, in: true, look: { skin: '#e2ac80', hair: '#cfc8c4', top: '#2b2a30', dress: true, glasses: true, old: true, scarf: '#ffffff', shoes: '#1f1d20', robe: true, cut: 'court', frame: '#2a2a30' }, open: ['Trasi, trasi. Talìa u tettu: è tuttu di lignu.', 'Entre, entre. Regarde le plafond : il est tout en bois.'],
    ask: [['Quant’anni havi sta chiesa?', 'Quel âge a cette église ?', 'È d’u milli e sicentu ottantanovi.', 'Elle est de 1689.'], ['Cu è ddra Madonna?', 'Qui est cette Madone ?', 'A Madonna d’u Rusariu, a patrona di Raona.', 'La Madone du Rosaire, la patronne d’Aragona.'], ['Pozzu addrumari na cannila?', 'Je peux allumer un cierge ?', 'Certu! Addrumala pi cu voi beni.', 'Bien sûr ! Allume-le pour ceux que tu aimes.', null, null, () => { RA_.mine.visible = true; snd.ui(1); }]] };
  const p = makePerson(d.look); p.d = d; p.pos.set(d.at[0], 0, d.at[1]); p.h = p.home = 0; p.wp = 1; p.wait = 0; p.asked = new Set(); RA_.npcs.push(p);
  for (const c of [...scene.children]) if (!had.has(c)) g.add(c); g.visible = false; scene.add(g); RA_.church = g;
}

// ───────── Le taxi au bout de la Vallée des Temples, puis tout ce qui appartient à la vallée dans un seul groupe
const talkGiusy = (T, to, sc, fr) => ({ car: true, name: 'Giusy', role: 'Elle conduit le van', pitch: 1.18, open: ['Salutamu! Unni ti portu?', 'Salut ! Où est-ce que je t’emmène ?'], ask: [[sc, fr, 'Amunì! Tèniti forti.', 'C’est parti ! Accroche-toi.', null, null, () => { T.to = to; }], ['Comu ti chiami?', 'Comment tu t’appelles ?', 'Giusy! E canusciu tutti i strati.', 'Giusy ! Et je connais toutes les routes.']], bye: ['Scinnu ccà.', 'Je descends ici.'] });
const valVans = [[0.1, 88.2, 3.35], [3.2, -181.5, 2.6]].map(([x, z, h]) => { const T = makeTaxi(x, z, h, terrain(x, z)); for (const q of [-1.5, -.5, .5, 1.5]) circle(x + Math.sin(h) * q, z + Math.cos(h) * q, 1.05); T.d.d = talkGiusy(T, 'raona', 'Vogliu turnari a la casa.', 'Retourner à la maison.'); return T; }); let valTaxi = valVans[1]; // un van au départ, un au bout de la vallée
const valley = new THREE.Group(); for (const c of [...scene.children]) if (c !== sea && c !== sky && c !== clouds) valley.add(c); scene.add(valley);
const hero = makePerson({ hero: true, skin: '#f2c49b', hair: '#3a2723', style: 'messy', top: '#2f7fd1', stripes: '#f4f8ff', legs: '#e7d2a4', shorts: true, sleeve: 'short', pack: '#e0563c', scarf: '#e0563c', shoes: '#ffffff', cut: 'bataille' });
hero.pos.set(pathX(81), 0, 81); hero.h = Math.PI + .5; // regard vers Junon, premier temple du parcours

// ───────────────────────── 4. Lumière, rendu façon maquette, caméra, commandes, dialogues ─────────────────────────
const $ = id => document.getElementById(id), stage = $('stage'), canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
const cam = new THREE.PerspectiveCamera(50, 1, .25, 2200);
const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 }); scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), torch = new THREE.PointLight('#ffb870', 0, 9, 1.4); scene.add(hemi, torch);
scene.fog = new THREE.Fog('#fff', 60, 900);
{ const e = new THREE.Scene(), g = new THREE.Mesh(sph(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 v=normalize(d);vec3 c=mix(vec3(.62,.5,.34),vec3(.62,.8,1.),smoothstep(-.1,.25,v.y));c+=vec3(3.2,2.9,2.4)*smoothstep(.9,.97,dot(v,normalize(vec3(-.5,.75,.4))));gl_FragColor=vec4(c,1.);}' })); e.add(g); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, .03).texture; }

// Trois ambiances
const MOODS = [
  { n: 'jour', dirA: [.6, .72, .38], dir: [-.52, .74, .36], sun: '#fff0d2', si: 3.7, sky: '#a9d2ff', gr: '#d8b070', hi: .72, top: '#2f8fe0', hz: '#b9dff0', env: .34, ex: .8, night: 0, a: '#1f86b4', b: '#54cdcf', cl: '#ffffff', fog: [110, 1700] },
  { n: 'soir', dirA: [-.66, .34, .5], dir: [-.66, .26, -.62], sun: '#ff9468', si: 3.5, sky: '#c79ad0', gr: '#c9805c', hi: 1.3, top: '#5a6fc0', hz: '#ffb27a', env: .42, ex: .95, night: .3, a: '#3b6a9c', b: '#e79a7c', cl: '#ffc3a0', fog: [60, 850] },
  { n: 'nuit', dirA: [.42, .66, .4], dir: [.42, .66, .4], sun: '#8fb0ff', si: .8, sky: '#4a66c0', gr: '#2a3160', hi: .5, top: '#050b26', hz: '#1a2a5c', env: .06, ex: 1, night: 1, a: '#0f2a55', b: '#2a5a86', cl: '#4a5c94', fog: [50, 750] },
];
let mood = 0, slow = 0, inChurch = false, inCasa = null; const M = { dir: new V3(), sun: C('#fff'), sky: C('#fff'), gr: C('#fff'), top: C('#fff'), hz: C('#fff'), a: C('#fff'), b: C('#fff'), cl: C('#fff'), si: 0, hi: 0, env: 0, ex: 1, night: 0, f0: 80, f1: 900 };
const tmpC = new THREE.Color(), tmpV = new V3();
function light(k) {
  const m = MOODS[mood]; M.dir.lerp(tmpV.fromArray(AR ? m.dirA : m.dir).normalize(), k).normalize(); for (const q of ['sun', 'sky', 'gr', 'top', 'hz', 'a', 'b', 'cl']) M[q].lerp(tmpC.set(m[q]), k);
  for (const q of ['si', 'hi', 'env', 'ex', 'night']) M[q] = lerp(M[q], m[q], k); M.f0 = lerp(M.f0, m.fog[0], k); M.f1 = lerp(M.f1, m.fog[1], k);
  sun.color.copy(M.sun); sun.intensity = M.si; hemi.color.copy(M.sky); hemi.groundColor.copy(M.gr); hemi.intensity = M.hi; scene.environmentIntensity = M.env; horizon.value.copy(M.hz); scene.fog.color.copy(M.hz); scene.fog.near = M.f0; scene.fog.far = M.f1;
  sky.material.uniforms.uTop.value.copy(M.top); sunDir.value.copy(M.dir); sunCol.value.copy(M.sun); sea.material.uniforms.uA.value.copy(M.a); sea.material.uniforms.uB.value.copy(M.b); cloudMat.color.copy(M.cl); U.uNight.value = M.night; lampGlobe.emissiveIntensity = M.night * 3.2; cityMat.emissiveIntensity = M.night * 1.3; torch.intensity = Math.max(0, M.night - .35) * 3.2; paneMat.emissiveIntensity = ss(.15, .8, M.night) * 1.5; if (RA_.pools) RA_.pools.opacity = M.night * .8; if (inChurch) { hemi.color.set('#fff3df'); hemi.groundColor.set('#d9b98a'); hemi.intensity = lerp(2.5, 1.15, M.night); torch.intensity = lerp(26, 34, M.night); scene.environmentIntensity = lerp(.3, .12, M.night); RA_.churchGlow.emissiveIntensity = lerp(2.2, 2.8, M.night); }
  if (inCasa) { hemi.color.set('#fff4e2'); hemi.groundColor.set('#d9b996'); hemi.intensity = lerp(1.45, .75, M.night); sun.intensity = M.si * .55; torch.intensity = lerp(2.5, 17, M.night); scene.environmentIntensity = lerp(.3, .1, M.night); RA_.casaGlow.emissiveIntensity = lerp(1.1, 3, M.night); RA_.casaDay.color.copy(M.hz).lerp(tmpC.set('#fff'), .55).multiplyScalar(lerp(1.15, .16, M.night)); }
}
light(1);

// Rendu : profondeur de champ « maquette » (Link's Awakening), léger halo, étalonnage
const rt = (s = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, depthBuffer: s > 0 || s === -1 });
const R0 = rt(4), RA = rt(), RB = rt(), RC = rt(), RD = rt();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene().add(quad), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const blurM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: vs, fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=min(texture2D(t,v).rgb,6.)*.227;
  c+=(min(texture2D(t,v+d*1.385).rgb,6.)+min(texture2D(t,v-d*1.385).rgb,6.))*.316;c+=(min(texture2D(t,v+d*3.23).rgb,6.)+min(texture2D(t,v-d*3.23).rgb,6.))*.0703;gl_FragColor=vec4(c,1.);}` });
const finM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t0: { value: R0.texture }, t1: { value: RB.texture }, t2: { value: RD.texture }, fy: { value: .45 }, amt: { value: 1 }, top: { value: 1 }, ex: { value: 1 }, calm: { value: 0 }, veil: { value: 0 }, night: U.uNight }, vertexShader: vs,
  fragmentShader: `varying vec2 v;uniform sampler2D t0,t1,t2;uniform float fy,amt,top,ex,calm,veil,night;
  vec3 tm(vec3 x){x*=ex;vec3 a=x*(2.2*x+.12),b=x*(1.95*x+.62)+.1;return clamp(a/b*1.02,0.,1.);}
  void main(){vec3 a=texture2D(t0,v).rgb,b=texture2D(t1,v).rgb,c=texture2D(t2,v).rgb;float e=v.y-fy;float k=amt*(e>0.?smoothstep(.2,.62,e)*top:smoothstep(.16,.44,-e)*1.15);float cz=calm*smoothstep(.27,.6,length((v-vec2(.5,fy))*vec2(1.15,1.)));k=max(k,cz*1.1);
    vec3 r=mix(a,b,smoothstep(0.,.5,k));r=mix(r,c,smoothstep(.45,1.1,k));r+=max(c-1.05,0.)*.32+c*night*.12;
    r=tm(r);float l=dot(r,vec3(.3,.59,.11));r=mix(vec3(l),r,1.16);r=mix(r,r*r*(3.-2.*r),.22);
    vec2 q=v-.5;r*=1.-dot(q,q)*.32;r=mix(r,vec3(.02,.035,.09),max(cz*.72,veil));gl_FragColor=vec4(pow(clamp(r,0.,1.),vec3(1./2.2)),1.);}` });
let W = 0, H = 0, ratio = Math.min(devicePixelRatio || 1, 2);
function resize() {
  const w = stage.clientWidth || 390, h = stage.clientHeight || 780; W = w; H = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); const a = Math.round(w * ratio), b = Math.round(h * ratio);
  R0.setSize(a, b); RA.setSize(a >> 1, b >> 1); RB.setSize(a >> 1, b >> 1); RC.setSize(a >> 2, b >> 2); RD.setSize(a >> 2, b >> 2); cam.aspect = w / h; cam.fov = w < h ? 50 : 36; cam.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage); resize();
function pass(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); }
let OUV = null; // l'accueil et l'ouverture (ouverture.js) : une petite scène à part, dessinée à la place du monde tant que `OUV.vue` existe
function render() {
  const V = OUV && OUV.vue; if (V) OUV.reglages(); renderer.setRenderTarget(R0); renderer.render(V ? V.S : scene, V ? V.cam : cam); const px = 1 / (R0.width >> 1), py = 1 / (R0.height >> 1), k = R0.height / 1100;
  const bl = (s, d, x, y) => { blurM.uniforms.t.value = s.texture; blurM.uniforms.d.value.set(x, y); pass(blurM, d); };
  bl(R0, RA, px * k, 0); bl(RA, RB, 0, py * k); bl(RB, RC, px * 2.4 * k, 0); bl(RC, RD, 0, py * 2.4 * k); finM.uniforms.ex.value = M.ex; pass(finM, null);
}

// ── Particules de poussière, mouettes et papillons
const puffs = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(sph(.12, 8, 6), new THREE.MeshStandardMaterial({ color: '#f3e2bd', transparent: true, roughness: 1 })); m.visible = false; m.life = 0; scene.add(m); return m; }); let pi = 0;
const puff = (x, y, z) => { const m = puffs[pi++ % 16]; m.position.set(x + rnd(-.1, .1), y + .06, z + rnd(-.1, .1)); m.life = 1; m.visible = true; };
const wing = (w, l, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, l, 0, 0, -l, w, 0, -l * .4], 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: .7 })); };
const flyers = []; const addFly = (n, w, l, cols, f) => { for (let i = 0; i < n; i++) { const g = new THREE.Group(), c = cols[i % cols.length], a = wing(w, l, c), b = wing(w, l, c); b.scale.x = -1; g.add(a, b); scene.add(g); flyers.push({ g, a, b, i, f }); } };
addFly(7, 1.1, .22, ['#ffffff'], (o, t) => { const a = t * .16 + o.i * .9; o.g.position.set(-34 + Math.cos(a) * (18 + o.i * 2), 11 + o.i % 3 * 2 + Math.sin(t * .5 + o.i), hero.pos.z - 14 + Math.sin(a) * 24); o.g.rotation.y = -a; o.a.rotation.z = Math.sin(t * 5 + o.i) * .4 + .15; });
addFly(9, .13, .1, ['#ffffff', '#ff9a5c', '#8fc4ff'], (o, t) => { const s = o.i * 7.3, z = Math.round((hero.pos.z - 4) / 12) * 12 + (o.i % 5 - 2) * 4; const x = pathX(z) + (o.i % 2 ? 1 : -1) * (3 + o.i % 3) + Math.sin(t * .7 + s) * 1.4; o.g.position.set(x, terrain(x, z) + .8 + Math.sin(t * 1.9 + s) * .4, z + Math.cos(t * .5 + s) * 1.6); o.g.rotation.y = t * .6 + s; o.a.rotation.z = Math.sin(t * 17 + s) * 1.1; o.g.visible = M.night < .6; });
const flies = new THREE.InstancedMesh(sph(.035, 6, 5), new THREE.MeshBasicMaterial({ color: C('#d8ff8a').multiplyScalar(3), fog: false }), 40); flies.frustumCulled = false; scene.add(flies);

// ── Musiques : compositions originales. Hauteurs en demi-tons au-dessus du la (440 Hz) ; null = la note précédente se prolonge.
const _ = null, MUSIC = {
  // Tarentelle légère : balancement « longue-brève » du 6/8, sons ronds, beaucoup d'air. R = respiration, accompagnement seul
  leggera: {
    A: { ch: ['Am', 'Am', 'E', 'Am', 'C', 'Dm', 'E', 'Am'], m: [7, _, 8, 7, _, 3, 5, _, 7, 3, _, _, 3, _, 5, 2, _, -1, 0, _, 2, 3, _, _, 7, _, 8, 10, _, 8, 7, _, 5, 8, _, _, 7, _, 5, 2, _, 5, 3, _, _, _, _, _] },
    a: { ch: ['Am', 'Am', 'E', 'Am', 'C', 'Dm', 'E', 'Am'], m: [7, _, 8, 7, _, 3, 5, _, 7, 3, _, _, 3, _, 5, 2, _, -1, 0, _, 2, 3, _, _, 10, _, 12, 10, _, 7, 8, _, 7, 5, _, _, 3, _, 5, 2, _, -1, 0, _, _, _, _, _] },
    B: { ch: ['C', 'F', 'G', 'C', 'F', 'C', 'E', 'Am'], m: [10, _, 12, 10, _, 7, 8, _, 10, 8, _, _, 10, _, 8, 5, _, 2, 7, _, _, _, _, 7, 8, _, 10, 12, _, 8, 10, _, 7, 3, _, _, 2, _, 3, 5, _, 2, 0, _, _, _, _, _] },
    C: { ch: ['Am', 'Dm', 'G', 'C', 'F', 'Dm', 'E', 'Am'], m: [12, _, 10, 7, _, _, 8, _, 7, 5, _, _, 10, _, 8, 5, _, _, 7, _, 5, 3, _, _, 8, 7, 5, 3, _, _, 5, _, 3, 5, _, 8, 7, _, 5, 2, _, -1, 0, _, _, _, _, _] },
    R: { ch: ['Am', 'Dm', 'E', 'Am', 'F', 'C', 'E', 'Am'], m: Array(48).fill(null) },
    form: 'AaBaCBARC',
  },
  // Premier air de la démo (6/8 calme), gardé en réserve : mettre CURRENT = 'primoAria' pour le rejouer
  primoAria: { ch: [[0, 3, 7], [0, 3, 7], [5, 8, 12], [0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2], [0, 3, 7]], m: [12, _, 10, 8, _, 7, 8, _, 10, 7, _, _, 5, _, 7, 8, _, 5, 7, _, _, _, 3, 5, 3, _, 0, 3, _, 7, 5, _, 3, 2, _, 5, 2, _, -1, 2, _, 5, 3, _, _, _, _, _] },
}, CURRENT = 'leggera', CHORD = { Am: [0, 3, 7], Dm: [5, 8, 12], E: [-5, -1, 2], C: [3, 7, 10], G: [-2, 2, 5], F: [-4, 0, 3] };

// ── Son : tout est synthétisé, démarre au premier toucher
const snd = (() => {
  let ac, master, bus, cic, lg, on = true, step = 0, next = 0;
  const init = ctx => {
    if (ac) return; try { ac = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ac.createGain(); master.gain.value = on ? .5 : 0; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; master.connect(lim).connect(ac.destination); bus = ac.createGain(); bus.gain.value = 1; bus.connect(master);
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const nz = (f, q, g, type = 'bandpass') => { const s = ac.createBufferSource(), F = ac.createBiquadFilter(), G = ac.createGain(); s.buffer = b; s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; G.gain.value = g; G.tone = F.frequency; s.connect(F).connect(G).connect(master); s.start(); return G; };
    nz(420, .5, .035, 'lowpass'); cic = nz(5200, 7, .035); const l = ac.createOscillator(); lg = ac.createGain(); l.frequency.value = 27; l.type = 'square'; lg.gain.value = .018; l.connect(lg).connect(cic.gain); l.start(); next = ac.currentTime + .8;
  };
  const note = (f, t, v, d, type = 'triangle', out = master) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); };
  // Sons ronds et feutrés, comme le premier air : ni percussion, ni corde pincée
  const soft = (n, t, v, d) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** (n / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .018); g.gain.exponentialRampToValueAtTime(v * .45, t + d * .55); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + .02); };
  const beat = t => {
    if (CURRENT === 'primoAria') { const T = MUSIC.primoAria, s = step % 96, c = T.ch[Math.floor(s / 6) % 8], k = s % 6, m = T.m[s % 48]; if (k === 0) note(220 * 2 ** ((c[0] - 12) / 12), t, .06, .9, 'triangle', bus); if (k === 2 || k === 3 || k === 5) note(220 * 2 ** (c[(k + 1) % 3] / 12), t, .022, .4, 'triangle', bus); if (m !== _ && (s < 48 || k !== 1)) note(220 * 2 ** ((m + 12) / 12), t, .038, .55, 'triangle', bus); step++; return .19; }
    const T = MUSIC.leggera, L = T.form.length * 48, s = step % L, S = T[T.form[Math.floor(s / 48)]], i = s % 48, k = i % 6, c = CHORD[S.ch[Math.floor(i / 6)]], night = M.night > .6, e = night ? .215 : .188, m = S.m[i], calm = night ? .8 : 1;
    if (m !== _) { let d = 1; while (i + d < 48 && S.m[i + d] === _ && d < 5) d++; soft(m, t, (k === 0 ? .042 : .034) * calm, Math.max(.4, d * e * 1.15)); }
    if (k === 0) soft(c[0] - 24, t, .05 * calm, .85); if (k === 2) soft(c[1] - 12, t, .017 * calm, .38); if (k === 5) soft(c[2] - 12, t, .017 * calm, .38);
    step++; return e;
  };
  // Grillons : le son d'origine le jour ; la nuit le même, mais plus grave et plus doux
  const tick0 = now => { const n = ss(.35, .9, M.night); cic.tone.setTargetAtTime(lerp(5200, 2300, n), now, .4); lg.gain.setTargetAtTime(lerp(.018, .009, n), now, .4); cic.gain.setTargetAtTime(lerp(.035, .016, n) * (.6 + .4 * Math.sin(U.uT.value * .3)), now, .4); };
  return {
    init, beat, tick0, get ac() { return ac; }, get sortie() { return master; }, resume: () => ac && ac.state === 'suspended' && ac.resume(), get on() { return on; }, toggle() { on = !on; init(); if (master) master.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .05); return on; },
    foot(run) { if (!ac || !on) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(150 + Math.random() * 50, t); o.frequency.exponentialRampToValueAtTime(60, t + .07); g.gain.setValueAtTime(run ? .09 : .05, t); g.gain.exponentialRampToValueAtTime(.001, t + .08); o.connect(g).connect(master); o.start(t); o.stop(t + .1); },
    voice(p) { if (!ac || !on) return; const t = ac.currentTime, f = 250 * p * (1 + (Math.random() - .5) * .3); note(f, t, .07, .09, 'triangle'); note(f * 2, t, .02, .06, 'square'); },
    ui(k = 0) { if (!ac || !on) return; note([660, 880, 520][k], ac.currentTime, .07, .16); note([990, 1320, 390][k], ac.currentTime + .06, .05, .2); },
    motor() { if (!ac || !on) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), F = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.setValueAtTime(62, t); o.frequency.linearRampToValueAtTime(120, t + 1.1); o.frequency.linearRampToValueAtTime(92, t + 2.6); F.type = 'lowpass'; F.frequency.value = 420; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .25); g.gain.linearRampToValueAtTime(.05, t + 2); g.gain.linearRampToValueAtTime(.0001, t + 3.4); o.connect(F).connect(g).connect(master); o.start(t); o.stop(t + 3.5); },
    bark() { if (!ac || !on) return; for (const [d, f] of [[0, 330], [.27, 300]]) { const t = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain(), F = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .7, t); o.frequency.linearRampToValueAtTime(f, t + .03); o.frequency.exponentialRampToValueAtTime(f * .42, t + .16); F.type = 'lowpass'; F.frequency.setValueAtTime(1100, t); F.frequency.linearRampToValueAtTime(350, t + .17); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(F).connect(g).connect(master); o.start(t); o.stop(t + .22); } },
    bleat() { if (!ac || !on) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), F = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(430, t); o.frequency.linearRampToValueAtTime(360, t + .6); l.frequency.value = 13; lg.gain.value = 38; l.connect(lg).connect(o.frequency); F.type = 'bandpass'; F.frequency.value = 1100; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .65); o.connect(F).connect(g).connect(master); o.start(t); l.start(t); o.stop(t + .7); l.stop(t + .7); },
    tick() { if (!ac || ac.state !== 'running') return; const now = ac.currentTime; tick0(now); musiques.init(ac, master); musiques.tic(lieu(), !!dialog); bus.gain.setTargetAtTime(!musiques.leggera ? 0 : dialog ? .7 : 1.4, now, musiques.leggera ? .25 : .4); if (!musiques.leggera) { next = now + .1; step = 0; return; }
      if (next < now - 1) next = now + .05; while (next < now + .3) next += beat(next); },
  };
})();

// L'endroit où l'on se trouve, pour choisir la musique (programmes dans musique.js)
const lieu = () => { if (RIDE.on) return 'voyage'; if (!AR) return 'vallee'; if (inCasa) return 'casa'; if (inChurch) return 'eglise'; const k = regAt(hero.pos.x, hero.pos.z); return k === 'bar' ? 'bar' : k === 'piazza' ? 'place' : k === 'gemma' || k === 'roma' && hero.pos.z > 66 ? 'fete' : 'rues'; };

// ── Mode confort, contre le mal des transports (éteint au départ, choix gardé sur le téléphone).
// La vue ne tourne jamais seule, la caméra suit sans balancer, les bords se calment pendant les mouvements, des points fixes servent de repère, et les grands
// mouvements de caméra deviennent un court fondu. Pas de rotation par crans : ajoutée aux bords calmés, elle peut annuler le bénéfice (Kelly et al., 2025).
const CF = { on: false, move: 0, veil: 0, cut: false, key: null, y: null, px: 0, pz: 0, a: 0 };

// ── Commandes : glisser en bas à gauche = marcher, glisser ailleurs = tourner la caméra, toucher = aller / parler
const joy = { x: 0, y: 0, run: 0, id: null, ox: 0, oy: 0 }, look = { id: null }, keys = {}; let yaw = .5, pitchU = 0, zoom = 1, started = false, dialog = null, goal = null, manual = 0, intro = 0;
const joyEl = $('joy'), knob = $('knob'), RJ = 46, touches = new Map(); let pinch = 0;
const pos = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
canvas.addEventListener('pointerdown', e => {
  if (trip) return; if (!started || dialog) { if (dialog) advance(); return; } e.preventDefault(); showMap(false); try { canvas.setPointerCapture(e.pointerId); } catch {} const [x, y] = pos(e); touches.set(e.pointerId, { x, y, x0: x, y0: y, t: performance.now() });
  if (joy.id === null && x < W * .62 && y > H * .42 && e.pointerType !== 'mouse') { joy.id = e.pointerId; joy.ox = x; joy.oy = y; } else if (look.id === null) look.id = e.pointerId; else if (look.id !== null && touches.size === 2) pinch = 0;
});
canvas.addEventListener('pointermove', e => {
  const q = touches.get(e.pointerId); if (!q) return; const [x, y] = pos(e), dx = x - q.x, dy = y - q.y; q.x = x; q.y = y;
  if (joy.id === e.pointerId) { let a = x - joy.ox, b = y - joy.oy; const l = Math.hypot(a, b); if (l > 9) { goal = null; joyEl.style.transform = `translate(${joy.ox - 62}px,${joy.oy - 62}px)`; joyEl.classList.add('on'); } if (l > RJ) { a *= RJ / l; b *= RJ / l; } joy.run = ss(RJ * 1.45, RJ * 2.3, l); joyEl.classList.toggle('run', joy.run > .5); joy.x = l > 9 ? a / RJ : 0; joy.y = l > 9 ? b / RJ : 0; { const e = 1 + joy.run * .42; knob.style.transform = `translate(${a * e}px,${b * e}px)`; } }
  else if (look.id === e.pointerId && Math.hypot(x - q.x0, y - q.y0) > 8) { yaw -= dx * (CF.on ? .0046 : .0062); pitchU = clamp(pitchU + dy * (CF.on ? .0026 : .0042), -.32, .75); manual = 2.2; }
  if (touches.size === 2 && joy.id === null) { const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom = clamp(zoom * pinch / d, .6, 1.6); pinch = d; }
});
const up = e => {
  const q = touches.get(e.pointerId); touches.delete(e.pointerId); if (joy.id === e.pointerId) { joy.id = null; joy.x = joy.y = joy.run = 0; joyEl.classList.remove('run'); knob.style.transform = ''; joyEl.classList.remove('on'); joyEl.style.transform = ''; } if (look.id === e.pointerId) look.id = null; pinch = 0;
  if (q && e.type === 'pointerup' && Math.hypot(q.x - q.x0, q.y - q.y0) < 10 && performance.now() - q.t < 450) tap(q.x, q.y);
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * (1 + e.deltaY * .001), .6, 1.6); }, { passive: false });
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!started && (k === 'enter' || k === ' ')) { e.preventDefault(); return start(); } keys[k] = 1; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (e.repeat || e.target.tagName === 'BUTTON' && (k === 'enter' || k === ' ')) return; if (k === 'e' || k === 'enter' || k === ' ') dialog ? advance() : act(); if (k === 'escape') { showMap(false); if (dialog && !CH.scene) closeDialog(); } if (k === 'm' && started && !dialog) showMap(mapEl.hidden); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const project = (p, y) => { tmpV.set(p.x, p.y + y, p.z).project(cam); return [(tmpV.x + 1) / 2 * W, (1 - tmpV.y) / 2 * H, tmpV.z]; };
let NP = npcs, GO = goats, SI = signs, taxi = valTaxi, riding = null, sit = null; const here = o => inCasa ? o.in === 'casa' && o.room === inCasa : o.in !== 'casa' && !!o.in === inChurch; // inCasa : pièce de la maison où l'on est
const things = () => AR ? [...doorThings(), ...NP.filter(n => here(n.d) && !n.hors).map(n => ({ p: n.pos, y: .85, n, w: 'Parler' })), ...SI.filter(here).map(s => ({ p: s.pos || (s.pos = new V3(s.x, terrain(s.x, s.z), s.z)), y: s.y || .9, s, w: s.w || 'Lire' })), ...RA_.seats.filter(c => here(c) && !sit && !NP.some(n => n.d.sit && Math.hypot(n.pos.x - c.p.x, n.pos.z - c.p.z) < .5)).map(c => ({ p: c.p, y: .5, c, w: 'S’asseoir' })), ...(inChurch ? [] : [...GO.map(g => ({ p: g.pos, y: .5, g, w: 'Parler' })), { p: taxi.pos, y: 1.2, x: taxi, w: 'Monter' }])] : [...valVans.map(T => ({ p: T.pos, y: 1.2, x: T, w: 'Monter' })), ...npcs.filter(n => !n.hors).map(n => ({ p: n.pos, y: .85, n, w: 'Parler' })), ...goats.map(g => ({ p: g.pos, y: .8, g, w: 'Caresser' })), ...signs.map(s => ({ p: s.pos || (s.pos = new V3(s.x, terrain(s.x, s.z), s.z)), y: .9, s, w: 'Lire' }))];
function tap(x, y) {
  let best = null, bd = 1e9; for (const o of things()) { const d3 = o.p.distanceTo(cam.position); if (d3 > 42) continue; const [a, b, z] = project(o.p, o.y); if (z > 1) continue; const d = Math.hypot(a - x, b - y), lim = clamp(620 / d3, 30, 78); if (d < lim && d < bd) { bd = d; best = o; } }
  if (best) { goal = { o: best, t: 0 }; snd.ui(0); if (near(best)) act(best); return; }
  ndc.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ndc, cam); const o = ray.ray.origin, d = ray.ray.direction; // marche vers le point touché
  for (let t = 1; t < 70; t += .25) { const X = o.x + d.x * t, Z = o.z + d.z * t; if (o.y + d.y * t < ground(X, Z)) { goal = AR ? { x: X, z: Z, t: 0 } : { x: clamp(X, BOUND.x0, BOUND.x1), z: clamp(Z, BOUND.z0, BOUND.z1), t: 0 }; ping.position.set(goal.x, ground(goal.x, goal.z) + .05, goal.z); ping.life = 1; break; } }
}
const ping = new THREE.Mesh(new THREE.RingGeometry(.3, .4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false })); ping.life = 0; scene.add(ping);
const reach = o => o.e ? o.e.r : o.x ? 3 : o.c ? 1.15 : o.n ? o.n.d.far || (o.n.d.balc ? 2.9 : 2) : o.g ? 1.7 : 1.7, near = o => Math.hypot(o.p.x - hero.pos.x, o.p.z - hero.pos.z) < reach(o);
let target = null;
function act(o = target) {
  if (!o || dialog || CH.scene) return; showMap(false); goal = null; joy.x = joy.y = 0; hero.want = Math.atan2(o.p.x - hero.pos.x, o.p.z - hero.pos.z);
  if (o.g) { o.g.hop = 1; o.g.t = 3; o.g.h = Math.atan2(hero.pos.x - o.p.x, hero.pos.z - o.p.z); if (o.g.dog) { snd.bark(); say(o.g, 'Woif woif!'); return; } snd.bleat(); say(o.g, 'Mèèè!'); return; }
  snd.ui(1); if (o.s && o.s.fn) return o.s.fn(o.s); if (o.e && o.e.casa) return o.e.out ? casaOut() : casaIn(); if (o.e) { const [x, z] = o.e.p, [X, Z] = o.e.i; goal = { x, z, t: 0, next: { x: X, z: Z, t: 0 } }; return; } if (o.x) return boardTaxi(o.x); if (o.c) { sit = o.c; sit.t = 0; return; } if (o.s) openSign(o.s); else openTalk(o.n);
}

// ── Dialogues
const dlg = $('dlg'), dN = $('dn'), dR = $('dr'), dS = $('ds'), dF = $('df'), dC = $('dc'); let typing = null;
const nb = s => s.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); // pas de « ! » seul à la ligne
function line(sc, fr, pitch, who, then) {
  const geste = fr[0] === '*'; fr = geste ? nb(fr.slice(1)) : CH.muet && !(dialog && dialog.s) ? '' : nb(fr); dF.classList.toggle('geste', geste); dlg.classList.remove('suite');
  dC.replaceChildren(); dF.textContent = ''; dS.textContent = ''; dF.classList.remove('in'); const chars = [...sc]; dS.setAttribute('aria-label', sc);
  const ghost = document.createElement('span'), shown = document.createElement('span'); ghost.className = 'gh'; ghost.textContent = sc; dS.append(shown, ghost);
  typing = { i: 0, t: 0, chars, shown, ghost, done() { shown.textContent = sc; ghost.textContent = ''; dF.textContent = fr; dF.classList.add('in'); typing = null; if (who) { who.talk = .25; who.smile = 1.5; } then && then(); }, step(dt) { this.t += dt; if (who) who.talk = .2; while (this.t > .034 && this.i < chars.length) { this.t -= .034; const c = chars[this.i++]; if (pitch && /[aeiouàèìòù]/i.test(c)) snd.voice(pitch); } shown.textContent = chars.slice(0, this.i).join(''); ghost.textContent = chars.slice(this.i).join(''); if (this.i >= chars.length) this.done(); } };
}
const advance = () => { if (typing) return typing.done(); const f = CH.suite; if (f) { CH.suite = null; dlg.classList.remove('suite'); snd.ui(0); f(); } }; dlg.addEventListener('click', e => { if (!e.target.closest('button')) advance(); });
const btn = (sc, fr, fn, cls = '') => { const b = document.createElement('button'), s = document.createElement('b'), f = document.createElement('span'); b.type = 'button'; b.className = 'ch ' + cls; s.textContent = nb(sc); f.textContent = nb(fr); b.append(s, f); if (!fr) f.remove(); b.addEventListener('click', fn); dC.append(b); return b; };
function openTalk(n) {
  if (CH.parler && CH.parler(n)) return;
  dialog = { n }; stage.classList.add('talk'); dlg.hidden = false; dN.textContent = n.d.name; dR.textContent = n.d.role; const d = n.d; n.met = true;
  const menu = () => { if (n.car && taxi.to) return setTimeout(depart, 650); d.ask.forEach(([s, f, rs, rf, ice, kind, fn], i) => { btn(s, f, () => { n.asked.add(i); snd.ui(0); if (ice) giveIce(n, ice, kind); if (fn) fn(); line(rs, rf, d.pitch, n, menu); }, n.asked.has(i) ? 'seen' : ''); }); btn(...(d.bye || BYE), closeDialog, 'bye'); };
  line(d.open[0], CH.muet ? '*Tu ne comprends pas encore. Un sourire, et tu continues.' : d.open[1], d.pitch, n, CH.muet ? () => btn('Euh… merci !', '', closeDialog, 'bye') : menu);
}
function openSign(s) { dialog = { s }; stage.classList.add('talk'); dlg.hidden = false; dN.textContent = s.n || 'Panneau'; dR.textContent = s.f; line(s.t, s.d, 0, null, () => btn('Amunì!', 'On continue !', closeDialog, 'bye')); }
function closeDialog() { if (!dialog) return; if (dialog.n) dialog.n.wait = 1.2; if (riding && !taxi.to) leaveTaxi(); dialog = null; typing = null; dlg.hidden = true; stage.classList.remove('talk'); snd.ui(2); canvas.focus({ preventScroll: true }); }

// ── La glace : Pippinu la tend, le joueur la prend, se balade avec, la mange et elle finit par disparaître
const cone = new THREE.Group(), scoop = new THREE.Mesh(), ICE = { on: false, t: 0, eat: 0, hold: 0, from: null }, EAT = 15; {
  const B = new Build(); const g = new THREE.ConeGeometry(.078, .23, 18); B.add(g, M4(0, .115, 0, Math.PI), C('#d99a55')); for (let i = 0; i < 3; i++) B.add(new THREE.TorusGeometry(.03 + i * .02, .006, 6, 18), M4(0, .09 + i * .055, 0, Math.PI / 2), C('#b87638')); cone.add(B.mesh(MAT.toy));
  const S = new Build(), w = C('#ffffff'); S.add(sph(.1, 18, 12), M4(0, .045, 0, 0, 0, 0, 1, .92, 1), w); S.add(sph(.078, 16, 11), M4(.008, .16, 0), w); S.add(new THREE.ConeGeometry(.035, .07, 10), M4(.012, .25, 0, 0, 0, -.2), w); for (let i = 0; i < 6; i++) S.add(sph(.03, 8, 6), M4(Math.cos(i * 1.05) * .08, -.005, Math.sin(i * 1.05) * .08, 0, 0, 0, 1, 1.4 - (i % 3) * .3, 1), w);
  scoop.geometry = S.geo(); scoop.material = new THREE.MeshStandardMaterial({ roughness: .3 }); scoop.castShadow = true; scoop.position.y = .235; cone.add(scoop); cone.visible = false; scene.add(cone); }
// Au bar Europa : une petite tasse de café et un verre de granité, tenus et bus comme la glace
const drink = (kind) => { const g = new THREE.Group(), B = new Build(), f = new THREE.Mesh(), W = C('#ffffff'); if (kind === 'cafe') { B.add(new THREE.LatheGeometry([[0, 0], [.05, 0], [.085, .05], [.095, .12], [.085, .12], [.075, .05], [0, .02]].map(p => new THREE.Vector2(...p)), 20), M4(0, .02, 0), W); B.add(new THREE.TorusGeometry(.035, .01, 6, 14), M4(.11, .09, 0), W); B.add(cyl(.13, .09, .015, 22), M4(0, .01, 0), W); f.geometry = cyl(.082, .06, .06, 18).translate(0, .03, 0); f.position.y = .06; g.add(B.mesh(MAT.toy)); } else { const m = new THREE.Mesh(new THREE.CylinderGeometry(.095, .07, .24, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#dff2f7', transparent: true, opacity: .45, roughness: .1, side: THREE.DoubleSide })); m.position.y = .12; B.add(cyl(.072, .072, .02, 18), M4(0, .01, 0), C('#e9f4f7')); B.add(cyl(.012, .012, .3, 6), M4(.03, .25, 0, 0, 0, -.2), C('#e0563c')); const G = new Build(); G.add(cyl(.088, .068, .2, 18), M4(0, .1, 0), W); for (let i = 0; i < 9; i++) G.add(sph(.035, 7, 5), M4(Math.cos(i * 2.4) * .05, .2, Math.sin(i * 2.4) * .05), W); f.geometry = G.geo(); f.position.y = .02; g.add(B.mesh(MAT.toy), m); } f.material = new THREE.MeshStandardMaterial({ roughness: .3 }); g.add(f); g.visible = false; scene.add(g); return [g, f]; };
const sweet = (() => { const g = new THREE.Group(), B = new Build(), f = new THREE.Mesh(), G = new Build(); B.add(cyl(.05, .05, .2, 14), M4(0, .12, 0), C('#c9853f')); for (let i = 0; i < 26; i++) B.add(sph(.017, 5, 4), M4(Math.cos(i * 2.4) * .05, .04 + i * .0066, Math.sin(i * 2.4) * .05, 0, 0, 0, 1, .7, 1), C(i % 3 ? '#e2b06a' : '#f3dcae')); for (const y of [.02, .225]) { G.add(sph(.05, 12, 8), M4(0, y, 0, 0, 0, 0, 1, .7, 1), C('#ffffff')); for (let i = 0; i < 9; i++) G.add(sph(.013, 5, 4), M4(Math.cos(i * 2.4) * .038, y + (y > .1 ? .025 : -.02), Math.sin(i * 2.4) * .038), C('#dfe8c8')); } f.geometry = G.geo(); f.material = new THREE.MeshStandardMaterial({ roughness: .5, vertexColors: true }); g.add(B.mesh(MAT.toy), f); g.visible = false; scene.add(g); return [g, f]; })();
const HELD = { dolce: sweet, cone: [cone, scoop], cafe: drink('cafe'), granita: drink('granita') };
const giveIce = (n, c, kind = 'cone') => { for (const k in HELD) HELD[k][0].visible = false; ICE.kind = kind; HELD[kind][1].material.color.set(c); Object.assign(ICE, { on: true, t: 0, eat: 0, bites: 0, from: n }); };
const hand = (p, out) => { p.g.updateWorldMatrix(true, true); return p.parts.aR.localToWorld(out.set(0, -.36, .02)); }, hA = new V3(), hB = new V3();
function iceCream(dt, t) {
  ICE.hold = lerp(ICE.hold, ICE.on && ICE.t > .55 ? 1 : 0, 1 - Math.exp(-dt * 8)); const aR = hero.parts.aR, k = ICE.hold; let lick = 0;
  if (ICE.on) { ICE.t += dt; if (!dialog && ICE.t > 1.5) ICE.eat += dt; const cyc = (ICE.t - 1.9) % 2.9; lick = ICE.t > 1.9 ? ss(0, .35, cyc) * ss(1.25, .85, cyc) : 0; const b = Math.floor((ICE.t - 1.9) / 2.9); if (ICE.t > 1.9 && cyc > .5 && b >= ICE.bites) { ICE.bites = b + 1; snd.foot(false); } }
  if (k > .01) { aR.rotation.x = lerp(aR.rotation.x, lerp(-1.42 + Math.sin(hero.phase) * .05, -1.62, lick), k); aR.rotation.z = lerp(aR.rotation.z, lerp(-.62, .62, lick), k); hero.parts.head.rotation.x = lerp(0, .2 + Math.sin(t * 16) * .045, lick * k); hero.parts.head.rotation.y = lerp(hero.parts.head.rotation.y, 0, lick); }
  const [obj, fill] = HELD[ICE.kind || 'cone'], dr = obj !== cone; obj.visible = ICE.on; if (!ICE.on) return; hand(hero, hB); const f = ss(.45, 1.1, ICE.t); if (f < 1) { hand(ICE.from, hA); hB.lerp(hA, 1 - f); hB.y += Math.sin(f * Math.PI) * .12; } obj.position.copy(hB); obj.rotation.set(lick * (dr ? -.55 : .22), hero.h, 0, 'YXZ'); const q = clamp(ICE.eat / EAT); obj.scale.setScalar(1.3 * ss(0, .35, ICE.t) * (1 - ss(.9, 1, q))); fill.scale.set(lerp(1, .72, q), lerp(1, .12, ss(0, .88, q)), lerp(1, .72, q));
  if (q >= 1) { ICE.on = false; for (let i = 0; i < 3; i++) puff(hB.x, hB.y - .06, hB.z); snd.ui(1); }
}

// ── Les entrées : une lumière chaude qui déborde de la porte, des paillettes qui montent, un nom et un bouton « Entrer »
const DOORS = [ // calm : passage à ciel ouvert, sans lumière ni paillettes ; p : devant la porte ; i : juste derrière ; l : milieu du seuil ; o : vers la rue ; w, h : ouverture
  { t: 'U bar Europa', f: 'bar', p: [3.75, 41.8], i: [6.3, 41.8], l: [4.42, 41.85], o: [-1, 0], w: 1.7, h: 2.3, r: 2.3 },
  { t: 'A chiesa', f: 'chiesa', p: [10.6, -87.3], i: [10.6, -89.6], l: [10.6, -88], o: [0, 1], w: 1.5, h: 2.9, r: 2.5, c: .32 },
  DOOR_IN, DOOR_OUT, ...PASSAGES, // la maison des arrière-grands-parents (casa.js)
  { t: 'A casa', calm: true, home: true, loin: 30, f: 'lane', p: [-24.45, -12], i: [-24.45, -15.4], l: [-24.45, -13.1], o: [0, 1], w: 2.4, h: 0, r: 1.9 },
  { t: 'A chiazza', w: 1.3, h: 0, out: true, f: 'in', p: [10.6, -90.9], i: [10.6, -88], l: [10.6, -90.2], o: [0, -1], r: 1.3 }];
let doorG = null, spark = null; const doorOn = d => d.room ? inCasa === d.room : d.out ? inChurch && !inCasa : !inChurch && regAt(hero.pos.x, hero.pos.z) !== d.f;
const INDOOR = new Set(['chiesa', 'bar', ...CASA_KEYS]), street = (x, z, e = 0) => { for (const q of REG) if (!INDOOR.has(q.k) && inR(q, x, z, e)) return true; return false; }; // vrai si le point est dans une rue, à plus de e mètres des murs
const seen = d => { if (inCasa || inChurch) return true; const dx = d.p[0] - hero.pos.x, dz = d.p[1] - hero.pos.z, n = Math.ceil(Math.hypot(dx, dz) / .6); for (let i = 1; i < n; i++) if (!street(hero.pos.x + dx * i / n, hero.pos.z + dz * i / n, -.45)) return false; return true; };
// depuis la rue, une seule étiquette pour la maison : à l'entrée de la ruelle ; une fois dans la ruelle, sur la vraie porte
const doorThings = () => DOORS.filter(d => doorOn(d) && seen(d) && !(d === DOOR_IN && regAt(hero.pos.x, hero.pos.z) !== 'lane')).map(d => ({ p: d.pos || (d.pos = new V3(d.p[0], groundA(...d.p), d.p[1])), y: 1, e: d, w: d.out || d.room && d.room !== 'hall' ? 'Sortir' : 'Entrer' }));
function makeDoors() {
  doorG = new THREE.Group(); scene.add(doorG);
  const beam = canvasTex(64, 128, (g, W, H) => { const im = g.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = Math.abs(i / (W - 1) * 2 - 1), v = j / (H - 1), k = (j * W + i) * 4; im.data[k] = 255; im.data[k + 1] = 238; im.data[k + 2] = 196; im.data[k + 3] = 255 * ss(1, .5, u) * (1 - v) ** 1.5 * ss(0, .07, v); } g.putImageData(im, 0, 0); });
  const arrow = new THREE.ShapeGeometry(new THREE.Shape([[-.17, -.06], [0, .1], [.17, -.06], [.17, -.13], [0, .03], [-.17, -.13]].map(p => new THREE.Vector2(...p)))).rotateX(Math.PI / 2), arrowM = new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: .8, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5 }); // petit chevron clair posé sur le seuil, visible de tout près
  for (const d of DOORS) { const [ox, oz] = d.o, mt = c => new THREE.MeshBasicMaterial({ map: beam, color: C(c), transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
    const L = 2.9, g = new THREE.PlaneGeometry(1, 1, 8, 14), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const u = P.getX(k), v = .5 - P.getY(k), a = v * L - .25, s = u * d.w * (1 + v * .75), x = d.l[0] + ox * a + oz * s, z = d.l[1] + oz * a - ox * s; P.setXYZ(k, x, groundA(x, z) + .035, z); }
    d.g = new THREE.Group(); d.m = [new THREE.Mesh(g, mt('#ffdf96'))]; if (d.h) { const c = new THREE.Mesh(new THREE.PlaneGeometry(d.w * 1.15, d.h).rotateZ(Math.PI), mt('#ffe2a0')); c.position.set(d.l[0] + ox * (d.c || -.12), groundA(d.l[0], d.l[1]) + d.h / 2, d.l[1] + oz * (d.c || -.12)); c.rotation.y = Math.atan2(ox, oz); d.m.push(c); } for (const m of d.m) { m.renderOrder = 4; d.g.add(m); } if (d.room) { d.a = new THREE.Mesh(arrow, arrowM.clone()); d.a.rotation.y = Math.atan2(-ox, -oz); d.a.renderOrder = 5; d.g.add(d.a); } doorG.add(d.g); }
  const star = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? .3 : 1; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  spark = new THREE.InstancedMesh(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({ color: C('#ffdf8a').multiplyScalar(2), transparent: true, opacity: .95, depthWrite: false, fog: false }), 26); spark.frustumCulled = false; spark.renderOrder = 5; doorG.add(spark);
}
const sm = new THREE.Matrix4(), sq = new THREE.Quaternion(), sp = new V3(), sS = new V3();
function doorsStep(dt, t) {
  if (!AR) { if (doorG) doorG.visible = false; return; } if (!doorG) makeDoors(); doorG.visible = true; let best = null, bd = 34;
  for (const d of DOORS) { const D = Math.hypot(hero.pos.x - d.p[0], hero.pos.z - d.p[1]), on = doorOn(d) && !dialog && !d.calm && seen(d); d.k = lerp(d.k || 0, on ? 1 : 0, 1 - Math.exp(-dt * 5)); d.g.visible = d.k > .02 && (d.room ? inCasa === d.room : !inCasa && !d.out === !inChurch); const b = d.k * (.86 + Math.sin(t * 1.7) * .14); d.m[0].material.opacity = b * lerp(.66, .5, M.night); if (d.m[1]) d.m[1].material.opacity = b * lerp(.62, .5, M.night); if (d.a && d.g.visible) { d.a.position.set(d.l[0] + d.o[0] * .3, .045, d.l[1] + d.o[1] * .3); d.a.material.opacity = .75 * ss(2.4, 1.2, D); d.m[0].material.opacity *= .55; } if (!d.room && d.g.visible && D < bd) { bd = D; best = d; } }
  spark.visible = !!best; if (!best) return; const d = best, y = groundA(d.l[0], d.l[1]), far = 1 + ss(7, 24, bd) * 1.1;
  for (let i = 0; i < 26; i++) { const a = h2(i, 3), b = h2(i, 7), c = h2(i, 11), l = (t * (.16 + a * .13) + b) % 1, s = (c - .5) * d.w * 1.35 + Math.sin(t * .8 + i) * .1, f = -.1 + a * 1.25 + Math.sin(t * .6 + i * 2) * .1; sp.set(d.l[0] + d.o[0] * f + d.o[1] * s, y + .08 + l * (1.5 + c), d.l[1] + d.o[1] * f - d.o[0] * s); const q = (.045 + .055 * b) * Math.sin(l * Math.PI) * (.6 + .4 * Math.sin(t * 5 + i * 2.3)) * d.k * far; spark.setMatrixAt(i, sm.compose(sp, sq.copy(cam.quaternion), sS.setScalar(Math.max(q, .0001)))); } spark.instanceMatrix.needsUpdate = true;
}

// ── Étiquettes au-dessus des personnages proches
const tags = $('tags'), pool = Array.from({ length: 4 }, () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tag'; b.hidden = true; b.addEventListener('click', () => { if (b.o) { if (near(b.o)) act(b.o); else goal = { o: b.o, t: 0 }; } }); tags.append(b); return b; });
let bubble = null; const say = (g, t) => { bubble = { g, t, l: 1.6 }; };
// la petite flèche sous « A casa » : le côté où il faut tourner, vu de l'écran (0 droite, 180 gauche, -90 tout droit)
const vA = new V3(), vB = new V3(); function versLa(o, x, hw) { if (x < hw - 20) return 180; if (x > W - hw + 20) return 0; const d = o.e; vA.set(d.l[0] + d.o[0], o.p.y, d.l[1] + d.o[1]); vB.set(d.l[0] - d.o[0] * 2, o.p.y, d.l[1] - d.o[1] * 2); const [ax, ay] = project(vA, 0), [bx, by] = project(vB, 0), u = bx - ax; return Math.abs(u) > Math.abs(by - ay) * .45 ? (u > 0 ? 0 : 180) : -90; }
function labels(dt) {
  let list = dialog || CH.scene || trip || !started || intro > .4 ? [] : things().filter(o => !o.g && !o.c && !o.n && (!inCasa || Math.hypot(o.p.x - hero.pos.x, o.p.z - hero.pos.z) < 1.7)).map(o => ({ o, d: Math.hypot(o.p.x - hero.pos.x, o.p.z - hero.pos.z) })).filter(q => q.d < (q.o.e ? q.o.e.loin || 16 : 9)).sort((a, b) => a.d - b.d).slice(0, inCasa ? 1 : 3); if (bubble) { bubble.l -= dt; if (bubble.l < 0) bubble = null; else list.unshift({ o: { p: bubble.g.pos, y: 1, bub: bubble.t, up: bubble.g.dog ? 1.35 : 2.1 }, d: 0 }); }
  pool.forEach((b, i) => { const q = list[i]; if (!q) { if (!b.hidden) b.hidden = true; return; } const [x, y, z] = project(q.o.p, q.o.n ? 1.72 * (q.o.n.o.scale || 1) + .1 : q.o.bub ? q.o.up : q.o.e ? (inCasa && cam.position.distanceTo(q.o.p) < cam.position.distanceTo(hero.pos) + 1 ? .2 : 2.55) : q.o.x ? 2.6 : 1.5), back = q.o.e && !inCasa && cam.position.distanceTo(q.o.p) < cam.position.distanceTo(hero.pos) + .6; if (z > 1 || back || x < (q.o.e ? -W * .3 : 10) || x > (q.o.e ? W * 1.3 : W - 10) || (q.o.e ? y < -H * .3 : y < 40)) { b.hidden = true; return; } b.hidden = false; b.o = q.o.bub ? null : q.o; const t = q.o.bub || (q.o.n ? q.o.n.d.name : q.o.e ? q.o.e.t : q.o.x ? 'Taxi' : q.o.s.n || q.o.s.t); b.classList.toggle('door', !!q.o.e); b.classList.toggle('home', !!(q.o.e && (q.o.e.home || q.o.e === DOOR_IN))); if (b.textContent !== t) b.textContent = t; b.classList.toggle('still', CF.on); b.classList.toggle('far', q.d > 5.5); const hw = b.offsetWidth / 2 + 8, X = clamp(x, hw, W - hw); if (q.o.e && (q.o.e.home || q.o.e === DOOR_IN)) b.style.setProperty('--a', versLa(q.o, x, hw) + 'deg'); b.style.transform = `translate(${X.toFixed(1)}px,${(q.o.e ? Math.max(y, 48) : y).toFixed(1)}px) translate(-50%,-100%)`; });
}
const actB = $('act'); actB.addEventListener('click', () => act());

// ── Nom du lieu à l'entrée d'une zone
const ZONES = [[92, 36, 'Tempiu di Giunoni', 'Temple de Junon'], [36, 9, 'L’arcusoli', 'La muraille et ses niches'], [9, -50, 'Tempiu d’a Cuncordia', 'Temple de la Concorde'], [-50, -106, 'Tempiu d’Èrculi', 'Temple d’Hercule'], [-106, -138, 'U campu d’i Giganti', 'Le champ des géants'], [-138, -200, 'Càstori e Pulluci', 'Temple des Dioscures']];
const ZONES_A = [['gemma', 'A chiazzetta', 'Jumelage Aragona et La Louvière'], ['roma', 'Via Roma', 'La rue principale'], ['bar', 'U bar Europa', 'Via Roma, 187'], ['col', 'Via Vittoria Colonna', 'La rue des arrière-grands-parents'], ['gar', 'Via Garibaldi', 'Vers la place'], ['piazza', 'A chiazza', 'Piazza Umberto I'], ['costa', 'Via Andrea Costa', 'La longue rue'], ['manara', 'Via Luciano Manara', 'En haut du village'], ['crispi', 'Via Francesco Crispi', 'Une vieille rue qui monte'], ['ind', 'Via Indipendenza', 'Les vieux escaliers'], ['chiesa', 'A chiesa d’u Rusariu', 'Chiesa del Rosario'], ['hall', 'A casa d’i catananni', 'La maison des arrière-grands-parents'], ['bagnu', 'U bagnu', 'La salle de bain'], ['cucina', 'A cucina', 'La cuisine'], ['sala', 'A càmmira di manciari', 'La salle à manger']];
let zone = -1; const zEl = $('zone'); function checkZone() { if (AR) { let k = regAt(hero.pos.x, hero.pos.z); if (k === 'lane') k = 'col'; if (k === 'varcu') return; const i = ZONES_A.findIndex(q => q[0] === k); if (i === zone) { zT = 0; return; } if ((zT += 1) < 12) return; zone = i; zEl.classList.toggle('dedans', INDOOR.has(k)); return toast(ZONES_A[i][1], ZONES_A[i][2]); } zEl.classList.remove('dedans'); const i = ZONES.findIndex(q => hero.pos.z <= q[0] && hero.pos.z > q[1]); if (i < 0 || i === zone) return; const e = zone < 0 ? null : ZONES[zone]; if (e && Math.min(Math.abs(hero.pos.z - e[0]), Math.abs(hero.pos.z - e[1])) < 1) return; zone = i; toast(ZONES[i][2], ZONES[i][3]); }
let zT = 0; function toast(a, b) { $('zs').textContent = a; $('zf').textContent = b; zEl.classList.remove('go'); void zEl.offsetWidth; zEl.classList.add('go'); }

// ── Boutons du haut
$('time').addEventListener('click', () => { mood = (mood + 1) % 3; document.documentElement.dataset.mode = mood === 2 ? 'nuit' : 'jour'; setTime(); snd.ui(0); });
// ── Plan en pixel art : la vallée vue du dessus aux trois quarts, à partir des vraies positions du jeu
// 160 × 252 pixels ; l'ouest en haut, la mer à gauche, la ville à droite.
const MW = 160, MH = 252, mxV = x => Math.round(44 + (x + 26) * 1.5), myV = z => Math.round((z + 196) * .88), mxA = x => Math.round(14 + (x + 66) * 1.36), myA = z => Math.round(8 + (z + 121) * 1.15), pcv = $('plan'), pg = pcv.getContext('2d'); pcv.width = MW; pcv.height = MH;
let mx = mxV, my = myV, PLA = null; const PX = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
// Dessine un petit motif texte : chaque lettre est une couleur de la palette
const art = (g, x, y, rows, pal, flip) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) PX(g, c, x + (flip ? r.length - 1 - i : i), y + j); } });
const INK = '#4a3524', ST = { l: '#fbe3ae', m: '#e9bf7c', d: '#bd8747', k: '#7a5230' };
const pcol = (g, x, y, h, top = true) => { PX(g, ST.k, x - 1, y - h, 5, h); PX(g, ST.l, x, y - h, 1, h); PX(g, ST.m, x + 1, y - h, 1, h); PX(g, ST.d, x + 2, y - h, 1, h); if (top) { PX(g, ST.k, x - 1, y - h - 1, 5, 1); PX(g, ST.l, x - 1, y - h, 5, 1); } };
const pbase = (g, x, y, w, h) => { PX(g, 'rgba(70,50,20,.28)', x - w / 2 + 2, y - h + 3, w + 2, h); PX(g, ST.k, x - w / 2 - 1, y - h - 1, w + 2, h + 2); PX(g, ST.m, x - w / 2, y - h, w, h); PX(g, '#f3d398', x - w / 2 + 2, y - h + 1, w - 4, h - 5); for (let i = 0; i < 3; i++) { PX(g, i % 2 ? ST.m : ST.l, x - w / 2, y - 4 + i + (i > 1 ? 1 : 0), w, 1); } PX(g, ST.d, x - w / 2, y - 3, w, 1); PX(g, ST.d, x - w / 2, y - 1, w, 1); };
const SPR = {
  concordia(g, x, y) { pbase(g, x, y, 38, 24); PX(g, ST.k, x - 16, y - 32, 33, 14); PX(g, ST.d, x - 15, y - 31, 31, 13); PX(g, '#d9a964', x - 11, y - 29, 23, 11); PX(g, '#8f6236', x - 7, y - 27, 15, 9); PX(g, ST.l, x - 15, y - 31, 31, 1); PX(g, ST.l, x - 15, y - 31, 2, 13); PX(g, ST.m, x + 13, y - 31, 3, 13); PX(g, '#6b4526', x - 14, y - 16, 29, 12); for (let i = 0; i < 6; i++) pcol(g, x - 15 + i * 5.6 + .5, y - 4, 11); PX(g, ST.k, x - 17, y - 20, 36, 5); PX(g, ST.l, x - 16, y - 19, 34, 1); PX(g, ST.m, x - 16, y - 18, 34, 2); for (let i = 0; i < 9; i++) PX(g, ST.d, x - 15 + i * 4, y - 18, 1, 2); for (let i = 0; i < 8; i++) { PX(g, ST.k, x - 17 + i * 2.3, y - 21 - i, 36 - i * 4.6, 1); PX(g, i > 5 ? ST.l : ST.m, x - 15 + i * 2.3, y - 21 - i, 32 - i * 4.6, 1); PX(g, ST.l, x - 16 + i * 2.3, y - 21 - i, 2, 1); PX(g, ST.d, x + 15 - i * 2.3, y - 21 - i, 2, 1); } PX(g, ST.d, x - 6, y - 22, 14, 1); },
  giunone(g, x, y) { pbase(g, x, y, 36, 32); PX(g, '#d98f63', x - 8, y - 27, 2, 17); PX(g, '#d98f63', x + 7, y - 27, 2, 17); PX(g, '#a9643f', x - 6, y - 27, 1, 17); PX(g, '#a9643f', x + 9, y - 27, 1, 17); [5, 9, 4, 8, 6].forEach((h, i) => pcol(g, x - 16, y - 24 + i * 5, h, h > 7)); for (let i = 0; i < 5; i++) pcol(g, x + 13, y - 24 + i * 5, 9); PX(g, ST.k, x + 11, y - 35, 7, 22); PX(g, ST.l, x + 12, y - 34, 2, 20); PX(g, ST.m, x + 14, y - 34, 3, 20); [7, 5, 11, 11].forEach((h, i) => pcol(g, x - 15 + i * 7, y - 4, h, h > 10)); pcol(g, x + 13, y - 4, 11); PX(g, ST.k, x + 5, y - 18, 13, 4); PX(g, ST.l, x + 6, y - 17, 11, 1); PX(g, ST.m, x + 6, y - 16, 11, 1); },
  ercole(g, x, y) { pbase(g, x, y, 38, 34); for (let i = 0; i < 8; i++) pcol(g, x - 16, y - 19 + i * 2.1, 12); PX(g, ST.k, x - 18, y - 33, 7, 3); PX(g, ST.l, x - 17, y - 32, 5, 1); for (const [a, b] of [[-6, -25], [2, -27], [10, -24], [-3, -17], [6, -18], [13, -14], [-7, -10], [2, -9], [10, -7]]) { PX(g, ST.k, x + a - 1, y + b - 1, 7, 5); PX(g, ST.m, x + a, y + b, 5, 3); PX(g, ST.l, x + a, y + b, 4, 1); } },
  dioscuri(g, x, y) { pbase(g, x, y, 32, 24); for (const [a, b] of [[-12, -18], [-3, -19], [-10, -9]]) { PX(g, ST.k, x + a - 1, y + b - 1, 6, 4); PX(g, ST.l, x + a, y + b, 4, 1); PX(g, ST.m, x + a, y + b + 1, 4, 1); } pcol(g, x + 11, y - 12, 13); pcol(g, x + 11, y - 8, 13); pcol(g, x + 3, y - 4, 13); pcol(g, x + 11, y - 4, 13); PX(g, ST.k, x + 1, y - 22, 15, 6); PX(g, ST.l, x + 2, y - 21, 13, 1); PX(g, ST.m, x + 2, y - 20, 13, 3); PX(g, ST.k, x + 9, y - 28, 7, 7); PX(g, ST.m, x + 10, y - 27, 5, 6); PX(g, ST.l, x + 5, y - 24, 10, 2); PX(g, ST.l, x + 10, y - 27, 5, 1); },
  giganti(g, x, y) { for (const [a, b] of [[-14, -22], [10, -24], [12, -12], [-15, -8], [11, -2]]) { PX(g, ST.k, x + a - 1, y + b - 1, 8, 6); PX(g, ST.m, x + a, y + b, 6, 4); PX(g, ST.l, x + a, y + b, 6, 1); } PX(g, ST.k, x - 4, y - 29, 9, 8); PX(g, ST.m, x - 3, y - 28, 7, 6); PX(g, ST.l, x - 3, y - 28, 6, 1); PX(g, ST.k, x - 1, y - 25, 1, 1); PX(g, ST.k, x + 2, y - 25, 1, 1); PX(g, ST.k, x - 8, y - 23, 17, 9); PX(g, ST.l, x - 7, y - 22, 15, 1); PX(g, ST.m, x - 7, y - 21, 15, 6); PX(g, ST.d, x - 1, y - 20, 2, 5); PX(g, ST.k, x - 5, y - 14, 11, 14); PX(g, ST.m, x - 4, y - 14, 4, 13); PX(g, ST.m, x + 1, y - 14, 4, 13); PX(g, ST.l, x - 4, y - 14, 1, 13); PX(g, ST.l, x + 1, y - 14, 1, 13); PX(g, ST.d, x - 4, y - 8, 4, 1); PX(g, ST.d, x + 1, y - 8, 4, 1); },
  olive(g, x, y) { art(g, x - 6, y - 12, ['...kkkkkk...', '.kklhhllmkk.', 'klhhllmllmmk', 'klhllmmlmmdk', 'klllmmmmmddk', 'kmlmmdmmdddk', '.kmmdkkdddk.', '..kkkbbkkk..', '....kbbk....', '...kbbtk....', '...kkkkkk...'], { k: '#3f4a24', h: '#cfd894', l: '#a8b768', m: '#84964c', d: '#647539', b: '#8d6442', t: '#6b4930' }); },
  almond(g, x, y) { art(g, x - 5, y - 11, ['..kkkkkk..', '.klhhllmk.', 'klhllomlmk', 'kllmlmmodk', 'kmolmmdddk', '.kmmdddkk.', '..kkbbkk..', '...kbbk...', '...kbbk...', '...kkkk...'], { k: '#35521f', h: '#c4e07c', l: '#9ac457', m: '#74a43f', d: '#54812f', o: '#d8a466', b: '#8d6442' }); },
  cypress(g, x, y) { art(g, x - 3, y - 15, ['..kk..', '.klmk.', '.klmk.', 'kllmdk', 'klmmdk', 'kllmdk', 'klmmdk', 'kllmdk', 'klmmdk', 'klmddk', 'klmmdk', '.kmdk.', '..bb..', '..kk..'], { k: '#1f3d2a', l: '#5f9a5c', m: '#3f7a48', d: '#2d5c38', b: '#7a5230' }); },
  pine(g, x, y) { art(g, x - 7, y - 14, ['....kkkkkk....', '..kklhhllmkk..', '.klhhlllmmmmk.', 'klllllmmmmmddk', 'kmmmmmmddddddk', '.kkkkkkkkkkkk.', '....kb..bk....', '.....kbbk.....', '......bb......', '......bb......', '......bb......', '.....kbbk.....'], { k: '#294a20', h: '#b4d968', l: '#8cbb4e', m: '#659a3c', d: '#4a7a2e', b: '#a8704a' }); },
  cactus(g, x, y) { art(g, x - 4, y - 9, ['.r..kk.r', 'kkkkllkk', 'kllkldlk', 'klmkkmdk', '.kkllmk.', '..klmmk.', '..klmdk.', '...kkk..'], { k: '#2f5a2c', l: '#93c566', m: '#6fa64c', d: '#54863c', r: '#e8503c' }); },
  bush(g, x, y) { art(g, x - 4, y - 6, ['..kkkk..', '.kphphk.', 'kphpphpk', 'klpllpmk', 'kllmlmmk', '.kkkkkk.'], { k: '#3a5a2a', p: '#ec6fa8', h: '#ffb3d2', l: '#8dbb58', m: '#659a3c' }); },
  cart(g, x, y) { art(g, x - 7, y - 16, ['......kk......', '...kkrwwrkk...', '.kkrrwwwwrrkk.', 'krrrwwwwwwrrrk', 'krkkwwkkwwkkrk', '.k...kwwk...k.', '......ss......', '......ss......', 'kkkkkkkkkkkk..', 'kyybyyrybyyk..', 'kybbbyrbbbykkk', 'kkkkkkkkkkkrrr', '..krrk.krrk...', '..krrk.krrk...', '...kk...kk....'], { k: INK, r: '#e0432f', w: '#fff6e4', s: '#a98a6a', y: '#f7c843', b: '#3f86d0' }); },
  statue(g, x, y) { art(g, x - 6, y - 13, ['.......kk...', '.......bk.kk', '..kkbbkbkkgk', '.kgkbbkbkgk.', 'kggkbbbbggk.', 'kgkkbbbkgk..', '.k..kbbk....', '...kbkbbk...', '..kkkkkkkk..', '.kllllllllk.', '.kmmmmmmmmk.', '.kkkkkkkkkk.'], { k: INK, b: '#c08a4a', g: '#5f9a86', l: ST.l, m: ST.m }); },
  arc(g, x, y) { art(g, x - 5, y - 8, ['.kkkkkkkk.', 'kllllllllk', 'klmmmmmmdk', 'kmkkmmkkdk', 'kmookkoodk', 'kmookkoodk', 'kkkkkkkkkk'], { k: '#7a5230', l: ST.l, m: ST.m, d: ST.d, o: '#5c3a20' }); },
  sign(g, x, y) { art(g, x - 3, y - 6, ['kkkkkk', 'kwbbwk', 'kwwwwk', 'kkkkkk', '.k..k.'], { k: '#7a4a2a', w: '#fff4dd', b: '#4a78d8' }); },
  rock(g, x, y) { art(g, x - 3, y - 4, ['.kkkk.', 'kllmmk', 'klmmdk', 'kkkkkk'], { k: '#8a6a44', l: '#f3e2bd', m: '#dcc08a', d: '#b99660' }); },
};
// Petit personnage 8 × 12, de face ou de dos, aux couleurs du modèle 3D
const FRONT = ['..hhhh..', '.hhhhhh.', 'hhhhhhhh', 'hsssssshh'.slice(0, 8), 'hskssksh', '.ssssss.', '.kttttk.', 'sttttttS', 'sttttttS', '.kllllk.'], BACK = ['..hhhh..', '.hhhhhh.', 'hhhhhhhh', 'hhhhhhhh', 'hhhhhhhh', '.hhhhhh.', '.kppppk.', 'sppppppS', 'sppppppS', '.kllllk.'];
function person(g, x, y, o, back, walk, f) { const top = o.hat && o.hat !== 'scarf' ? o.hatCol : o.hat === 'scarf' ? o.hatCol : o.hair, pal = { h: o.hair || '#33262a', s: o.skin, S: o.skin, k: '#33241c', t: o.top, p: o.pack || o.top, l: o.dress ? o.top : o.legs || '#4a5a86' }; const Y = y - 12 + (walk && f ? -1 : 0); PX(g, 'rgba(50,35,15,.35)', x - 3, y - 1, 7, 2); art(g, x - 4, Y, back ? BACK : FRONT, pal); if (o.hat) { PX(g, top, x - 3, Y, 6, 2); PX(g, top, x - (o.hat === 'straw' ? 5 : 4), Y + 2, o.hat === 'straw' ? 10 : 8, 1); } const a = walk ? f : 0, b = walk ? 1 - f : 0; PX(g, o.shoes || '#6b4432', x - 3, Y + 10, 2, 2 - a); PX(g, o.shoes || '#6b4432', x + 1, Y + 10, 2, 2 - b); }

const PLACES = [
  { k: 'dioscuri', x: temples.dioscuri.x, z: temples.dioscuri.z + 12, n: 'Dioscures', s: 'Càstori e Pulluci' }, { k: 'giganti', x: giant.x + 2, z: giant.z + 14, n: 'Zeus', s: 'U campu d’i Giganti' }, { k: 'ercole', x: temples.ercole.x, z: temples.ercole.z + 16, n: 'Hercule', s: 'Tempiu d’Èrculi' },
  { k: 'concordia', x: temples.concordia.x, z: temples.concordia.z + 12, n: 'Concorde', s: 'Tempiu d’a Cuncordia' }, { k: 'giunone', x: temples.giunone.x, z: temples.giunone.z + 16, n: 'Junon', s: 'Tempiu di Giunoni' } ];
let layer = document.createElement('canvas'), wins = []; layer.width = MW; layer.height = MH;
(() => {
  const g = layer.getContext('2d'), R = (a, b) => h2(a * 1.7 + 3.1, b * 2.3 + 7.7), zAt = y => y / .88 - 196, xAt = x => (x - 44) / 1.5 - 26;
  const shore = y => 17 + Math.round(3 * Math.sin(y * .045) + 1.6 * Math.sin(y * .13)), hill = y => 139 + Math.round(4 * Math.sin(y * .05 + 1) + 2 * Math.sin(y * .17));
  for (let y = 0; y < MH; y += 2) for (let x = 0; x < MW; x += 2) { // sol en tuiles de 2 pixels
    const sh = shore(y), v = fbm(xAt(x) * .09 + 3, zAt(y) * .09) + (R(x, y) - .5) * .05; let c;
    if (x < sh) c = x < sh - 9 ? '#3f86cf' : x < sh - 3 ? '#58a6de' : '#86cdea'; else if (x < sh + 4) c = (x + y) % 4 ? '#f6e4ae' : '#ecd594'; else if (x < 43) c = v > .5 ? '#a9c25c' : '#97b450'; else if (x > hill(y)) c = v > .5 ? '#b2c862' : '#9dba54'; else c = v > .56 ? '#ecd27c' : v > .46 ? '#e0c76e' : v > .4 ? '#c9c464' : '#aebf5c';
    PX(g, c, x, y, 2, 2);
  }
  for (let i = 0; i < 520; i++) { const x = 24 + Math.floor(R(i, 1) * 134), y = Math.floor(R(i, 2) * MH), q = R(i, 3); if (x < shore(y) + 6) continue; if (q > .22) { PX(g, '#b59f4c', x, y, 1, 2); PX(g, '#b59f4c', x + 2, y, 1, 2); PX(g, '#f6e39a', x + 1, y + 1); } else { PX(g, q > .11 ? '#e8503c' : '#ffffff', x, y, 2, 2); PX(g, '#6f9a44', x, y + 2, 1, 1); } }
  const dirt = (x, y, a, b) => { for (let j = -b; j <= b; j += 2) for (let i = -a; i <= a; i += 2) if ((i / a) ** 2 + (j / b) ** 2 < 1 - R(i, j) * .25) PX(g, (i + j) % 8 ? '#ecd49c' : '#e2c68a', x + i, y + j, 2, 2); };
  for (const p of PLACES) dirt(mx(p.x), my(p.z) - 10, 25, 20); dirt(mx(-10), my(-3), 22, 9); dirt(mx(8), my(-17), 10, 7);
  for (const [w, c] of [[5, '#b98f52'], [4, '#f7e6b8']]) for (let y = 4; y < MH - 3; y++) PX(g, c, mx(pathX(zAt(y))) - w, y, w * 2, 1); // Via Sacra
  for (let i = 0; i < 190; i++) { const y = 5 + Math.floor(R(i, 8) * (MH - 10)); PX(g, i % 3 ? '#e2c68a' : '#fffaf0', mx(pathX(zAt(y))) - 3 + Math.floor(R(i, 9) * 6), y, 2, 1); }
  for (let y = 2; y < MH; y += 4) for (const x of [mx(-26), mx(27)]) { const z = zAt(y); if (x < 80 && z < 41 && z > 2) continue; PX(g, '#8a6a44', x - 2, y, 5, 4); PX(g, '#f3e2bd', x - 1, y, 3, 1); PX(g, '#dcc08a', x - 1, y + 1, 3, 2); }
  const L = [], add = (k, x, z) => L.push([k, mx(x), my(z)]); PLACES.forEach(p => add(p.k, p.x, p.z));
  oliveSpots.forEach(([x, z]) => add('olive', x, z)); almonds[0].forEach(([x, z]) => add('almond', x, z)); cypress.forEach(([x, z]) => add('cypress', x, z)); pines.forEach(([x, z]) => add('pine', x, z));
  for (const [x, z] of [[-3.2, 37], [9.4, 45], [12.4, 24], [-17, 11.5], [-23.4, -4], [8.6, -23], [14, -66], [-4.6, -64], [23, -119], [-3, -146], [18, -186]]) add('cactus', x, z); for (const [x, z] of [[6.2, 72], [13.5, 52], [-3.4, 10], [7.4, -52], [19.6, 21], [22, -70], [10, -134]]) add('bush', x, z);
  for (let i = 0; i < 6; i++) add('arc', -21.4, 39 - i * 6.6); add('cart', cart.x, cart.z); add('statue', icaro.x, icaro.z + 3); signs.forEach(s => add('sign', s.x, s.z)); for (const [x, z] of [[19, 30], [16, -60], [4, -174], [-22, -84]]) add('rock', x, z);
  for (let i = 0; i < 26; i++) { const y = 14 + Math.floor(i / 2) * 19 + (i % 2) * 8, x = 29 + (i % 2) * 8; L.push([R(i, 5) > .3 ? 'olive' : 'almond', x, y]); }
  for (let r = 0; r < 24; r++) for (let q = 0; q < 3; q++) { const y = 22 + r * 7.4 + (q % 2) * 3, x = 146 + q * 8 + (r % 2) * 3; if (R(r, q + 20) > .12 && x - 4 > hill(y)) L.push(['house', x, Math.round(y), r * 3 + q]); } for (const y of [4, 214, 232, 248]) { L.push(['olive', 150, y + 6]); L.push(['cypress', 140, y + 3]); }
  L.sort((a, b) => a[2] - b[2]); for (const [k, x, y, n] of L) { if (k !== 'house') { if (k !== 'arc' && !PLACES.some(p => p.k === k)) PX(g, 'rgba(70,60,20,.3)', x - 4, y - 1, 9, 2); SPR[k](g, x, y); continue; } const h = 6 + (R(n, 31) > .75 ? 5 : 0), c = ['#fdeccb', '#f6d3a2', '#f9dfc0', '#eebf90'][n % 4]; PX(g, INK, x - 4, y - h - 3, 9, h + 3); PX(g, c, x - 3, y - h, 7, h - 1); PX(g, '#dd7a4c', x - 3, y - h - 2, 7, 2); PX(g, '#f09a68', x - 3, y - h - 2, 7, 1); for (let v = y - h + 1; v < y - 2; v += 4) for (const u of [-2, 1]) { PX(g, '#6d6a86', x + u, v, 2, 2); if (R(u + n, v) > .4) wins.push([x + u, v]); } }
})();

const mapEl = $('map'), mapB = $('mapb'), mN = $('mn'), mS = $('ms'), mHere = $('mh'); let mapT = 0, picked = null;
const mkTags = L => L.map(p => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ml'; b.textContent = p.n; b.style.left = (mx(p.x) - (p.k === 'concordia' ? 17 : 0)) / MW * 100 + '%'; b.style.top = (my(p.z) + 1) / MH * 100 + '%'; b.addEventListener('click', e => { e.stopPropagation(); picked = p; snd.ui(0); caption(); }); $('screen').append(b); return b; }), tagsV = mkTags(PLACES); let tagsM = tagsV, tagsA = null, PL = PLACES; const layV = [layer, wins];
const hereNow = () => PL.reduce((a, p) => { const d = Math.hypot(p.x - hero.pos.x, (p.z - (AR ? 0 : 13) - hero.pos.z) * (AR ? 1 : .7)); return d < a.d ? { d, p } : a; }, { d: 1e9 }).p;
function caption() { const h = hereNow(), p = picked || h; mHere.textContent = p === h ? 'Tu es près de' : 'Sur le plan'; mN.textContent = p.n; mS.textContent = p.s; tagsM.forEach((b, i) => b.classList.toggle('on', PL[i] === p)); }
function drawMap() {
  const t = Math.floor(U.uT.value * 5); if (t === mapT) return; mapT = t; const g = pg, f = t >> 1 & 1; g.globalAlpha = 1; g.drawImage(layer, 0, 0);
  if (!AR) for (let i = 0; i < 34; i++) { const x = (i * 7 + (i % 3) * 2 + (t >> 2)) % 13, y = (i * 23) % MH; PX(g, i % 2 ? '#a9e0f4' : '#6db4e4', x, y, 3, 1); } if (!AR) for (let y = 0; y < MH; y += 3) PX(g, '#e9fbff', 16 + Math.round(3 * Math.sin(y * .045) + 1.6 * Math.sin(y * .13)) + ((t >> 2) + (y >> 3) & 1), y, 1, 2);
  const L = [...GO.map(o => ({ y: o.pos.z, d() { const x = mx(o.pos.x), y = my(o.pos.z); PX(g, 'rgba(50,35,15,.3)', x - 3, y, 7, 1); art(g, x - 4, y - 6, ['.b......', 'wkw.....', 'wwwwwwwk', '.kwwwwwk', '.kwwwwwk', '..k.k.k.'], { w: '#fffdf4', k: '#8a7560', b: '#7a5a40' }, Math.sin(o.h) > 0); } })), ...(AR ? [RA_.taxi] : valVans).map(T => ({ y: T.pos.z, d() { vanPix(g, mx(T.pos.x), my(T.pos.z) + 4, T === RA_.taxi || T.h > 2 ? 1.57 : -1.57, 0); } })), ...NP.filter(o => !o.d.in).map(o => ({ y: o.pos.z, d() { person(g, mx(o.pos.x), my(o.pos.z), o.o, Math.cos(o.h) < -.3, o.speed > .3, f); } })), { y: hero.pos.z, d() { person(g, mx(hero.pos.x), my(hero.pos.z), hero.o, Math.cos(hero.h) < -.3, hero.speed > .3, f); } }].sort((a, b) => a.y - b.y); L.forEach(o => o.d());
  const n = M.night, soir = ss(0, .3, n) * ss(1, .5, n); // la carte suit l'heure du jeu
  if (n > .02) { g.globalCompositeOperation = 'multiply'; g.fillStyle = soir > .3 ? `rgba(255,176,130,${(soir * .75).toFixed(2)})` : `rgba(74,92,176,${(ss(.4, 1, n) * .92).toFixed(2)})`; g.fillRect(0, 0, MW, MH); g.globalCompositeOperation = 'source-over'; if (n > .6) { for (const [x, y] of wins) PX(g, '#ffcf7a', x, y, 2, 2); g.globalCompositeOperation = 'lighter'; for (const p of PL) for (const [a, b, c] of [[24, 18, .1], [18, 13, .14], [12, 9, .14]]) { g.fillStyle = `rgba(255,150,60,${c})`; g.fillRect(mx(p.x) - a, my(p.z) - (AR ? 4 : 13) - b, a * 2, b * 2); } g.globalCompositeOperation = 'source-over'; } }
  const x = clamp(mx(hero.pos.x), 6, MW - 6), y = my(hero.pos.z) - 21 + (t >> 1 & 1); art(g, x - 5, Math.max(1, y), ['kkkkkkkkkk', 'kwwwwwwwwk', 'kwbbbbbbwk', '.kwbbbbwk.', '..kwbbwk..', '...kwwk...', '....kk....'], { k: '#0b1a4a', w: '#ffffff', b: '#3f78ff' }); if (n > .6) person(g, mx(hero.pos.x), my(hero.pos.z), hero.o, Math.cos(hero.h) < -.3, hero.speed > .3, f);
  if (!picked) caption();
}
// Plan d'Aragona : mêmes pixels, vraies rues
const PLACES_A = [{ k: 'bar', x: 9, z: 43, n: 'Bar Europa', s: 'U bar Europa' }, { k: 'casa', x: -24, z: -5, n: 'V. Colonna', s: 'I catananni' }, { k: 'chiazza', x: 14, z: -61, n: 'Piazza', s: 'A chiazza' }, { k: 'gemma', x: -8, z: 75, n: 'Jumelage', s: 'A chiazzetta' }, { k: 'crispi', x: -30, z: -36, n: 'V. F. Crispi', s: 'A strata vecchia' }, { k: 'scala', x: -1, z: -104, n: 'Indipendenza', s: 'I scaluna' }, { k: 'roma', x: 0, z: 12, n: 'Via Roma', s: 'A strata granni' }];
function mapTown() {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), w = [], R = (a, b) => h2(a * 1.7 + 3.1, b * 2.3 + 7.7); cv.width = MW; cv.height = MH; for (let y = 0; y < MH; y += 2) for (let x = 0; x < MW; x += 2) { const v = fbm(x * .05, y * .05) + (R(x, y) - .5) * .06; PX(g, v > .55 ? '#ecd27c' : v > .47 ? '#e0c76e' : v > .4 ? '#c9c464' : '#aebf5c', x, y, 2, 2); }
  const road = (x0, x1, z0, z1, c, e) => { const a = mxA(x0), b = myA(z0), W = mxA(x1) - a, H = myA(z1) - b; PX(g, '#7a5230', a - 1, b - 1, W + 2, H + 2); PX(g, c, a, b, W, H); for (let i = 0; i < W * H / 22; i++) PX(g, e, a + 1 + R(i, W) * (W - 2), b + 1 + R(i, H) * (H - 2), 2, 1); };
  const H = (x, y, n, big) => { const h = 6 + (R(n, 31) > .6 ? 3 : 0) + (big || 0), c = ['#fdeccb', '#f6d3a2', '#f9dfc0', '#eebf90'][n % 4]; PX(g, INK, x - 4, y - h - 3, 9, h + 3); PX(g, c, x - 3, y - h, 7, h - 1); PX(g, '#dd7a4c', x - 3, y - h - 2, 7, 2); PX(g, '#f09a68', x - 3, y - h - 2, 7, 1); for (let v = y - h + 1; v < y - 2; v += 4) for (const u of [-2, 1]) { PX(g, '#6d6a86', x + u, v, 2, 2); if (R(u + n, v) > .4) w.push([x + u, v]); } };
  const roads = () => { road(-12, -4, 69.5, 80.3, '#d8c0b2', '#c4ac9c'); road(-4.5, 4.5, -8, 85, '#b9b3aa', '#d3cec4'); road(-9.6, -2.5, -39.3, -31.4, '#e6d5ae', '#c9b48c'); road(-3, 3, -50, -8, '#c4bcae', '#ded6c8'); road(-63.5, 33, -53, -47, '#c4bcae', '#ded6c8'); road(-63.5, -57.5, -53, -5.5, '#c4bcae', '#ded6c8'); road(-58, -2.6, CZ[0], CZ[1], '#c4bcae', '#ded6c8'); road(-3.5, 2.5, -120, -87, '#e2d4b6', '#b9ab8c'); road(-4, 33, -88, -53, '#f1e6cf', '#d9ccb0'); road(BELV[0], BELV[1], BELV[2], BELV[3], '#eccdb4', '#d9ccb0'); road(-26, -22.6, -23, -12, '#dcc8a8', '#c4ac88'); road(-62, -4, -13, -5.5, '#cf7f74', '#e9b0a4'); for (let x = mxA(-62); x < mxA(-47); x += 2) PX(g, '#e2d4b6', x, myA(-13), 1, 9); for (let y = myA(-111); y < myA(-88); y += 2) PX(g, '#a3937a', mxA(-3.4), y, 8, 1); }; roads();
  let n = 0; const L = []; for (let z = -118; z < 90; z += 6.6) for (let x = -63; x < 40; x += 6.4) { n++; const X = x + (n % 3) - 1; if (REG.some(r => X > r.b[0] - 4 && X < r.b[1] + 4 && z > r.b[2] - 2 && z < r.b[3] + 7.5) || X > 33 && z < -40) continue; L.push([mxA(X), myA(z), n]); } L.sort((a, b) => a[1] - b[1]).forEach(q => H(...q));
  const X = mxA, Y = myA; { const x = X(10.6), y = Y(-86); PX(g, INK, x - 10, y - 19, 21, 19); PX(g, '#f3e4c6', x - 9, y - 14, 19, 13); PX(g, '#eebca4', x - 7, y - 12, 4, 9); PX(g, '#eebca4', x + 4, y - 12, 4, 9); PX(g, '#6b4026', x - 1, y - 7, 3, 6); PX(g, '#f3e4c6', x - 5, y - 18, 11, 4); for (const u of [-3, 0, 3]) PX(g, '#5f7a68', x + u, y - 17, 2, 2); PX(g, INK, x + 9, y - 24, 7, 24); PX(g, '#f3e4c6', x + 10, y - 23, 5, 22); PX(g, '#5f7a68', x + 11, y - 22, 3, 2); PX(g, '#ffffff', x + 11, y - 17, 3, 3); }
  { const x = X(-10), y = Y(-52); PX(g, INK, x - 9, y - 14, 18, 15); PX(g, '#e9d3a4', x - 8, y - 13, 16, 13); PX(g, '#f8eed8', x + 4, y - 13, 4, 13); PX(g, INK, x + 3, y - 19, 6, 6); PX(g, '#f8eed8', x + 4, y - 18, 4, 5); } { const x = X(38), y = Y(-60); PX(g, INK, x - 6, y - 33, 14, 35); PX(g, '#dcbf8a', x - 5, y - 32, 12, 33); PX(g, '#c9774f', x - 5, y - 32, 12, 5); for (let i = 0; i < 6; i++) for (const u of [-3, 1, 5]) PX(g, '#6b5a44', x + u, y - 24 + i * 4, 1, 2); } { const x = X(13), y = Y(-73); PX(g, INK, x - 5, y - 2, 11, 5); PX(g, '#e3d3b0', x - 4, y - 1, 9, 3); PX(g, '#6f9a50', x - 3, y - 1, 7, 1); PX(g, INK, x - 1, y - 9, 3, 8); PX(g, '#f3eee0', x, y - 8, 1, 7); PX(g, '#5f7a68', x, y - 12, 1, 3); } for (const [x, z] of [[4, -56], [17, -56], [25, -56], [29, -63], [29, -73], [29, -83]]) SPR.olive(g, X(x), Y(z) + 3);
  { const x = X(-29), y = Y(-12.5); PX(g, INK, x - 5, y - 17, 13, 17); PX(g, '#b5ac90', x - 4, y - 16, 7, 6); PX(g, '#cf7448', x + 1, y - 14, 2, 3); PX(g, '#f3cf8c', x - 4, y - 10, 11, 9); PX(g, '#fbe8c0', x + 3, y - 10, 4, 9); PX(g, '#a89c8c', x - 4, y - 3, 11, 2); PX(g, '#5a3626', x - 2, y - 5, 2, 4); PX(g, '#8a4038', x - 2, y - 9, 2, 2); PX(g, '#5a3f35', x - 4, y - 7, 6, 1); for (const u of [8, 10, 12, 14]) { PX(g, '#5f9a44', x + u, y - 2, 1, 2); PX(g, '#8fc45a', x + u + 1, y - 1, 1, 1); } }
  { const x = X(10), y = Y(45); PX(g, INK, x - 7, y - 13, 15, 13); PX(g, '#f0bc58', x - 6, y - 12, 13, 11); PX(g, '#c9774f', x - 6, y - 12, 13, 2); PX(g, '#3a3a44', x - 5, y - 6, 4, 5); PX(g, '#3a3a44', x + 2, y - 6, 4, 5); PX(g, '#ffffff', x - 2, y - 10, 4, 3); PX(g, '#ffffff', x + 2, y - 9, 1, 1); } 
  layA = [cv, w];
}
let layA = null; function useMap() { [layer, wins] = AR ? layA : layV; mx = AR ? mxA : mxV; my = AR ? myA : myV; PL = AR ? PLACES_A : PLACES; if (AR && !tagsA) tagsA = mkTags(PLACES_A); tagsM = AR ? tagsA : tagsV; tagsV.forEach(b => b.hidden = AR); if (tagsA) tagsA.forEach(b => b.hidden = !AR); mapT = -1; picked = null; }
const showMap = v => { mapEl.hidden = !v; stage.classList.toggle('mapo', v); mapB.setAttribute('aria-expanded', String(v)); if (v) { picked = null; mapT = -1; caption(); drawMap(); $('hint').classList.remove('in'); } };
mapB.addEventListener('click', () => { showMap(mapEl.hidden); snd.ui(0); }); mapEl.addEventListener('click', () => showMap(false));
const setTime = () => { $('time').dataset.m = MOODS[mood].n; $('time').setAttribute('aria-label', ['Il fait jour. Passer au coucher du soleil', 'Coucher du soleil. Passer à la nuit', 'Il fait nuit. Revenir au jour'][mood]); }; setTime();
let noteT = 0; function setComfort(v, tell) {
  CF.on = v; stage.classList.toggle('calm', v); $('cf').setAttribute('aria-pressed', String(v)); try { localStorage.setItem('nostra-confort', v ? '1' : '0'); } catch {}
  if (!tell) return; showMap(false); snd.ui(v ? 1 : 2); $('hint').classList.remove('in'); $('nt').textContent = nb(v ? 'Mode confort activé' : 'Mode confort désactivé'); $('nd').textContent = nb(v ? 'La vue ne tourne plus toute seule : glisse à droite pour la tourner. Au moindre malaise, fais une pause.' : 'La vue suit de nouveau tes pas.'); $('note').classList.add('in'); clearTimeout(noteT); noteT = setTimeout(() => $('note').classList.remove('in'), v ? 6000 : 2600);
}
$('cf').addEventListener('click', () => setComfort(!CF.on, true)); { let v = false; try { v = localStorage.getItem('nostra-confort') === '1'; } catch {} if (v) setComfort(true); }
$('snd').addEventListener('click', () => { $('snd').dataset.on = snd.toggle() ? 1 : 0; $('snd').setAttribute('aria-label', snd.on ? 'Couper le son' : 'Activer le son'); });
function start() { if (started) return; if (CH.depart && !window.__direct) { const f = CH.depart; return f(); } started = true; if (window.__direct) OUV.quitter(); if (document.fonts) document.fonts.load('16px VT323').catch(() => {}); intro = 1; snd.init(); snd.resume(); snd.ui(1); stage.classList.add('play'); setTimeout(() => { if (!$('note').classList.contains('in')) $('hint').classList.add('in'); }, 1800); setTimeout(() => $('hint').classList.remove('in'), 9500); }
$('go').addEventListener('click', () => start()); addEventListener('pointerdown', () => snd.resume());

// ───────── Voyager : monter dans le taxi, choisir, rouler, arriver
const rideEl = $('ride'), rideS = $('rs'), rideF = $('rf'); let trip = false;
// ───────── La carte de la Sicile pendant les trajets : pixels fins façon Nintendo DS. L'île entière, puis un zoom sur la province où roule le van
const RIDE = { on: false, t: 0, k: 1, from: 'valle', to: 'raona', job: null, done: false, isle: null, reg: null, bank: 0 }, rcv = $('sicilia'), rg = rcv.getContext('2d');
const ISLE = [15.65,38.27,15.55,38.19,15.48,38.05,15.29,37.85,15.21,37.75,15.17,37.6,15.09,37.5,15.09,37.36,15.13,37.31,15.23,37.26,15.2,37.18,15.22,37.12,15.29,37.07,15.33,37,15.24,36.95,15.16,36.91,15.1,36.8,15.13,36.67,14.97,36.71,14.85,36.73,14.73,36.73,14.49,36.79,14.44,36.88,14.34,36.98,14.25,37.06,14.1,37.11,13.94,37.1,13.8,37.14,13.72,37.17,13.6,37.26,13.53,37.28,13.42,37.3,13.27,37.38,13.08,37.5,12.95,37.56,12.66,37.56,12.59,37.64,12.44,37.79,12.48,37.9,12.51,38.02,12.6,38.08,12.73,38.18,12.8,38.12,12.87,38.03,13.05,38.08,13.1,38.18,13.22,38.2,13.32,38.22,13.37,38.13,13.53,38.11,13.7,37.99,13.86,38.02,14.02,38.04,14.23,38.02,14.4,38.04,14.6,38.08,14.74,38.16,14.9,38.17,14.98,38.15,15.1,38.13,15.22,38.2,15.24,38.27,15.27,38.2,15.4,38.22,15.52,38.29];
// nom, longitude, latitude, puis place du nom : à la verticale (2 valeurs), à l'horizontale (décalage x, y ; vrai = nom à droite de la ville)
const CITIES = [['Palermu', 13.36, 38.08, 0, 1, 0, -26], ['Catania', 15.05, 37.52, 1, 1, 12, -10, true], ['Missina', 15.52, 38.17, 1, 0, -20, -26], ['Tràpani', 12.56, 37.99, 0, 1, -46, 3], ['Sarausa', 15.24, 37.09, 1, 1, 12, -10, true], ['Nissa', 14.06, 37.49, 0, 1, 1, 5], ['Rausa', 14.72, 36.93, 0, 1, -30, 6], ['Girgenti', 13.58, 37.32, 0, 1, -14, 8]];
const ROAD = [[206, 347], [236, 340], [262, 318], [258, 292], [226, 272], [206, 246], [226, 222], [262, 212], [286, 190], [276, 168], [262, 150]], VAN = {
  side: ['....kkkkkkkkkkk.....', '..kkllllllllllkkk...', '.kdlddddddddlddwhk..', '.kdgggkgggkddkgwwhk.', '.kdgggkgggkrskggwwk.', '.kdddddddddddddddddk', '.krdddddddddddddddyk', '.krddddddddddddsddyk', '.kddkkkdddddddkkkddk', '..kkwwwkkkkkkkwwwkk.', '...kwwwk.....kwwwk..', '....kkk.......kkk...'],
  up: ['..kkkkkkkkk..', '.kllllllllkk.'.slice(0, 13), '.klddddddddk.', 'kdgggggggggdk', 'kdghgggggggdk', 'kdgggggggggdk', 'kdddddddddddk', 'krdddddddddrk', 'krddwwwwwddrk', 'kdddddddddddk', 'kkkkkkkkkkkkk', '.kwk.....kwk.', '..k.......k..'],
  down: ['..kkkkkkkkk..', '.klllllllllk.', 'kdgggggrrrgdk', 'kdghggrsssrdk', 'kdhgggrsssrdk', 'kdgggggtttgdk', 'kdllllllllldk', 'kyydcccccdyyk', 'kyydkkkkkdyyk', 'kddcccccccddk', 'kkkkkkkkkkkkk', '.kwk.....kwk.', '..k.......k..'] };
const VPAL = { k: '#0a0c14', l: '#565d70', d: '#262a36', g: '#58799c', h: '#a9cdea', w: '#d3e4f2', r: '#c8502a', s: '#f3c8a6', t: '#4f9a86', y: '#ffe7a0', c: '#aab3c2' };
const vanPix = (g, x, y, a, f) => { const c = Math.cos(a), s = Math.sin(a); PX(g, 'rgba(20,25,40,.32)', x - 9, y - 1, Math.abs(c) > .6 ? 20 : 15, 3); if (Math.abs(c) > .6) art(g, x - 10, y - 11 - f, VAN.side, VPAL, c < 0); else art(g, x - 6, y - 12 - f, s < 0 ? VAN.up : VAN.down, VPAL); };
const txt = (g, t, x, y, o = {}) => { g.font = `${o.s || 16}px VT323, monospace`; const w = Math.ceil(g.measureText(t).width) + 8, h = (o.s || 16) - 2; x = Math.round(x - (o.r ? 0 : w / 2)); y = Math.round(y); if (o.hi) { g.fillStyle = '#fff8ec'; g.beginPath(); g.roundRect(x - 1.2, y - 1.2, w + 2.4, h + 2.4, 4.2); g.fill(); g.fillStyle = o.c || '#1f4fa8'; g.beginPath(); g.roundRect(x, y, w, h, 3); g.fill(); } else { PX(g, '#fff8ec', x - 1, y - 1, w + 2, h + 2); PX(g, o.c || '#1f4fa8', x, y, w, h); } g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(t, x + 4, y + h / 2 - .5); };
const hexs = l => l.map(h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; });
function pixels(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const q = f(x, y); d.data[o] = q[0]; d.data[o + 1] = q[1]; d.data[o + 2] = q[2]; d.data[o + 3] = 255; } g.putImageData(d, 0, 0); return [c, g]; }
// À l'horizontale (q = 2), la carte est dessinée deux fois plus fin : relief lissé, routes en courbes, dessins affinés par epx, camion et repère agrandis sans gros pixels
const ramp = (G, T, e) => { let n = 0; while (e >= T[n]) n++; const lo = n ? T[n - 1] : T[0] - .15, hi = n < G.length - 1 ? T[n] : lo + 1, f = ss(.3, 1, clamp((e - lo) / (hi - lo))), a = G[n], b = G[Math.min(n + 1, G.length - 1)]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };
function epx(c) { const w = c.width, h = c.height, S = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer), o = document.createElement('canvas'); o.width = w * 2; o.height = h * 2; const g = o.getContext('2d'), im = g.createImageData(w * 2, h * 2), D = new Uint32Array(im.data.buffer);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, P = S[i], A = y ? S[i - w] : P, B = x < w - 1 ? S[i + 1] : P, L = x ? S[i - 1] : P, E = y < h - 1 ? S[i + w] : P, k = (y * 2) * w * 2 + x * 2; D[k] = L === A && L !== E && A !== B ? A : P; D[k + 1] = A === B && A !== L && B !== E ? B : P; D[k + w * 2] = E === L && E !== B && L !== A ? L : P; D[k + w * 2 + 1] = B === E && B !== A && E !== L ? E : P; } g.putImageData(im, 0, 0); return o; }
const sheet = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true })); return c; };
const HDS = {}, hd = (key, w, h, f) => HDS[key] || (HDS[key] = epx(epx(sheet(w, h, f)))), PIN = ['kkkkkkkkkk', 'kwwwwwwwwk', 'kwbbbbbbwk', '.kwbbbbwk.', '..kwbbwk..', '...kwwk...', '....kk....'], PINC = { k: '#0b1a4a', w: '#ffffff', b: '#3f78ff' };
const vanHD = (g, x, y, a, f, s) => { const c = Math.cos(a), k = Math.abs(c) > .6 ? (c < 0 ? 'g' : 'd') : Math.sin(a) < 0 ? 'h' : 'b'; g.drawImage(hd('van' + k + f, 26, 20, q => vanPix(q, 12, 15, a, f)), x - 12 * s, y - 15 * s, 26 * s, 20 * s); };
const pinHD = (g, x, y, s) => g.drawImage(hd('pin', 12, 9, q => art(q, 1, 1, PIN, PINC)), x - 6 * s, y - 8 * s, 12 * s, 9 * s);
function boat(g, x, y, d, t, i) { const b = Math.sin(t * 2 + i) * .8; g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = .9; g.beginPath(); g.moveTo(x - d * 7, y + 2.6); g.lineTo(x - d * 19, y + 3.4); g.moveTo(x - d * 8, y + 4.6); g.lineTo(x - d * 15, y + 5.6); g.stroke(); y += b; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, y - 13); g.quadraticCurveTo(x + d * 8, y - 5, x + d * 7, y - 1); g.lineTo(x, y - 1); g.fill(); g.fillStyle = '#ff8a5c'; g.beginPath(); g.moveTo(x - d, y - 11); g.lineTo(x - d * 6, y - 1); g.lineTo(x - d, y - 1); g.fill(); g.fillStyle = '#8a4a34'; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 8, y); g.quadraticCurveTo(x + 5, y + 4.5, x, y + 4.5); g.quadraticCurveTo(x - 5, y + 4.5, x - 7, y); g.fill(); }
function gulls(g, x, y, t, n) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.3; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const X = x + i * 13 - (i % 2) * 5, Y = y + (i % 3) * 8 + Math.sin(t * 1.3 + i) * 2, w = Math.sin(t * 7 + i * 1.7) * 2.4; g.beginPath(); g.moveTo(X - 5, Y - w); g.quadraticCurveTo(X - 2, Y - 2, X, Y); g.quadraticCurveTo(X + 2, Y - 2, X + 5, Y - w); g.stroke(); } }
// Rideau de nuages : v = 1, tout est couvert ; on passe alors de l'île à la province
function cloudVeil(g, W, H, v, t) { if (v <= .01) return; g.fillStyle = `rgba(232,241,252,${ss(.72, .97, v).toFixed(3)})`; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 64; i++) { const s = i % 2 ? 1 : -1, r = 40 + h2(i, 61) * 38, u = 1.12 - (i >> 1) / 31, y = h2(i, 62) * (H + 50) - 15, x = W / 2 + s * (W * .5 * u + (1 - v) * (W * .56 + 90)) + Math.sin(t * .8 + i) * 4; g.fillStyle = '#c9dbf1'; g.beginPath(); g.arc(x, y + 5, r, 0, 7); g.arc(x + r * .8, y + 13, r * .62, 0, 7); g.arc(x - r * .8, y + 14, r * .58, 0, 7); g.fill(); g.fillStyle = i % 3 ? '#ffffff' : '#f3f8ff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x + r * .8, y + 9, r * .6, 0, 7); g.arc(x - r * .8, y + 10, r * .56, 0, 7); g.fill(); } }
const isleXY = (I, lon, lat) => { const x = I.x + (lon - 12.3) * .793 * I.k, y = I.y + (38.45 - lat) * I.k; return I.q > 1 ? [x, y] : [Math.round(x), Math.round(y)]; };
function paintIsle(UW, UH, q = 1) { // UW, UH : taille en unités ; q : finesse
  const hi = q > 1, W = UW * q, H = UH * q, k = hi ? Math.min(UW * .62 / 2.62, UH * .74 / 1.65) : Math.min(UW * .95 / 2.72, UH * .62 / 1.95), I = { k, q, W: UW, H: UH, x: hi ? UW * .53 - 1.39 * k : (UW - 2.72 * k) / 2, y: hi ? UH * .5 - .98 * k : UH * .54 - .95 * k }, m = document.createElement('canvas'), mg = m.getContext('2d', { willReadFrequently: true }); m.width = W; m.height = H; mg.scale(q, q); mg.fillStyle = '#fff';
  const jag = (a, b, i, n) => { const t = i / n; return [lerp(a[0], b[0], t) + (noise(i * 1.7 + a[0], a[1]) - .5) * 2.4 * (i % n ? 1 : 0), lerp(a[1], b[1], t) + (noise(i * 1.3 + a[1], a[0]) - .5) * 2.4 * (i % n ? 1 : 0)]; };
  mg.beginPath(); for (let i = 0; i < ISLE.length; i += 2) { const j = (i + 2) % ISLE.length, a = isleXY(I, ISLE[i], ISLE[i + 1]), b = isleXY(I, ISLE[j], ISLE[j + 1]); for (let q = 0; q < 4; q++) mg.lineTo(...jag(a, b, q, 4)); } mg.fill();
  for (const [a, b, r] of [[14.95, 38.48, 2.2], [14.96, 38.4, 1.6], [14.85, 38.56, 1.6], [15.21, 38.79, 1.6], [12.32, 37.93, 2], [12.33, 37.99, 1.2], [12.07, 37.97, 1.6], [13.18, 38.71, 1.6], [11.99, 36.8, 2.2]]) { const [x, y] = isleXY(I, a, b); mg.beginPath(); mg.ellipse(x, y, r * k / 80, r * k / 110, 0, 0, 7); mg.fill(); }
  mg.beginPath(); for (const [a, b] of [[15.68, 37.93], [15.64, 38.05], [15.65, 38.2], [15.78, 38.3], [15.85, 38.42], [15.84, 38.6], ...(hi ? [[15.98, 38.72], [16.2, 38.78], [16.18, 38.95], [16.06, 39.1], [16, 39.6], [19, 39.6], [19, 38.9], [17.2, 38.95], [17.05, 38.8], [16.6, 38.72], [16.56, 38.4], [16.3, 38.24], [16.14, 38]] : [[16.6, 38.7], [16.6, 37.9]]), [16.06, 37.92]]) mg.lineTo(...isleXY(I, a, b)); mg.fill();
  mg.setTransform(1, 0, 0, 1, 0, 0); const px = mg.getImageData(0, 0, W, H).data, L = new Uint8Array(W * H), D = new Float32Array(W * H).fill(99); for (let i = 0; i < W * H; i++) L[i] = px[i * 4 + 3] > 128 ? 1 : 0;
  for (let i = 0; i < W * H; i++) { const x = i % W; if (x && L[i] !== L[i - 1]) D[i] = D[i - 1] = 0; if (i >= W && L[i] !== L[i - W]) D[i] = D[i - W] = 0; } for (let i = W + 1; i < W * H; i++) D[i] = Math.min(D[i], D[i - 1] + 1, D[i - W] + 1, D[i - W - 1] + 1.4); for (let i = W * H - W - 2; i >= 0; i--) D[i] = Math.min(D[i], D[i + 1] + 1, D[i + W] + 1, D[i + W + 1] + 1.4);
  const R = [[14.99, 37.75, .16, .8], [14.98, 37.95, .3, .42], [14.6, 37.93, .3, .5], [14.2, 37.88, .22, .58], [13.95, 37.86, .18, .5], [13.4, 37.68, .28, .4], [13.33, 37.98, .16, .45], [14.35, 37.55, .3, .3], [14.8, 37.1, .3, .38], [15.38, 38.1, .14, .5], [12.8, 37.92, .16, .3]].map(([a, b, r, h]) => { const [x, y] = isleXY(I, a, b); return [x, y, r * k, h]; });
  const el = (x, y) => { let e = .1 + (fbm(x * .06, y * .06) - .5) * .34 + (noise(x * .33, y * .33) - .5) * .14; for (const [a, b, r, h] of R) { const d = ((x - a) ** 2 + (y - b) ** 2) / (r * r); if (d < 6) e += h * Math.exp(-d); } return e; };
  const G = hexs(['#b9d668', '#a5c95a', '#d8cf72', '#cdb45e', '#b58f55', '#94704c', '#7d6a62', hi ? '#857268' : '#f7fbff']), T = [.08, .2, .34, .5, .72, .95, 1.22, 9], S = hexs(['#bff0ec', '#8fdce8', '#62c0e2', '#45a4d8', '#3a8fcb', '#337fbf']);
  const seaT = [2.4, 5.5, 11, 24, 50, 999]; const [c, g] = pixels(W, H, (X, Y) => { const i = Y * W + X, x = X / q, y = Y / q, d = D[i] / q, chk = hi ? 0 : (X + Y) & 1; if (hi) { if (!L[i]) { const w = d + noise(x * .08, y * .08) * 5 - 1; return d < .9 ? [240, 252, 250] : ramp(S, seaT, w); } if (d < .8) return [122, 98, 74]; if (d < 2) return [252, 236, 190]; const e = el(x, y), b = ramp(G, T, e), s = clamp((el(x + .9, y + .9) - e) * -5.5 + 1, .74, 1.2); return [Math.min(255, b[0] * s), Math.min(255, b[1] * s), Math.min(255, b[2] * s)]; } if (!L[i]) { const q = d + (chk ? .9 : 0) + noise(x * .08, y * .08) * 5; return S[q < 2.4 ? 0 : q < 5.5 ? 1 : q < 11 ? 2 : q < 24 ? 3 : q < 50 ? 4 : 5]; } if (d < 1) return [92, 74, 58]; if (d < 2.2) return [250, 232, 180]; const e = el(x, y), n = T.findIndex(t => e + (chk ? .025 : 0) < t), s = clamp((el(x + 1, y + 1) - e) * -7 + 1, .72, 1.22), b = G[n]; return [Math.min(255, b[0] * s), Math.min(255, b[1] * s), Math.min(255, b[2] * s)]; });
  const draw = g => { for (let i = 0; i < (hi ? 900 : 300); i++) { const x = Math.floor(h2(i, 3) * UW), y = Math.floor(h2(i, 7) * UH), j = y * q * W + x * q; if (!L[j] || D[j] / q < 5) continue; const e = el(x, y); if (e > .5) continue; PX(g, '#4f7f3a', x, y - 1, 3, 2); PX(g, '#7fae4c', x, y - 2, 2, 1); PX(g, 'rgba(50,60,30,.4)', x, y + 1, 3, 1); }
  if (hi) I.etna = isleXY(I, 14.99, 37.86); else { const [x, y] = isleXY(I, 14.99, 37.75), z = k / 90; for (let j = 0; j < 13 * z; j++) { const w = 1 + j * 1.25; PX(g, '#5c4c4e', x - w, y - 12 * z + j, w * 2, 1); PX(g, '#86727a', x - w, y - 12 * z + j, w * .7, 1); if (j < 5 * z) PX(g, '#ffffff', x - w + 1, y - 12 * z + j, w * 2 - 2 - (j % 2), 1); } PX(g, '#ff7a3a', x - 1, y - 12 * z - 1, 2, 2); I.etna = [x, y - 12 * z]; }
  for (const [, a, b] of CITIES) { const [x, y] = isleXY(I, a, b).map(Math.round); for (const [u, h, cc] of [[-4, 4, '#fdeccb'], [0, 6, '#f6d3a2'], [3, 4, '#fff6e4']]) { PX(g, INK, x + u - 1, y - h - 2, 5, h + 3); PX(g, cc, x + u, y - h, 3, h); PX(g, '#dd7a4c', x + u, y - h - 1, 3, 1); } } }; if (hi) g.drawImage(epx(sheet(UW, UH, draw)), 0, 0); else draw(g);
  g.setTransform(q, 0, 0, q, 0, 0); if (hi) { const [x, y] = I.etna, w = k * .19, h = k * .17, cone = (a, b, c, d) => { g.fillStyle = d; g.beginPath(); g.moveTo(x - 3, y); g.quadraticCurveTo(x - 3 - a * .28, y + b * .72, x - a, y + b); g.quadraticCurveTo(x + (c - a) * .5, y + b * 1.22, x + c, y + b); g.quadraticCurveTo(x + 3 + c * .28, y + b * .72, x + 3, y); g.quadraticCurveTo(x, y + 2.4, x - 3, y); g.fill(); };
    const s = g.createLinearGradient(0, y, 0, y + h * 1.1); s.addColorStop(0, '#6a5858'); s.addColorStop(.6, '#7d6656'); s.addColorStop(1, 'rgba(133,110,84,0)'); cone(w, h, w, s); const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, 'rgba(255,236,214,.5)'); l.addColorStop(1, 'rgba(255,236,214,0)'); cone(w, h, 0, l);
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 8, y + 9); g.lineTo(x - 4.5, y + 7.5); g.lineTo(x - 2.5, y + 12); g.lineTo(x + .5, y + 8); g.lineTo(x + 4, y + 12.5); g.lineTo(x + 5, y + 7.5); g.lineTo(x + 8.5, y + 9.5); g.lineTo(x + 3, y); g.quadraticCurveTo(x, y + 2.4, x - 3, y); g.fill(); g.fillStyle = '#ff7a3a'; g.beginPath(); g.ellipse(x, y + .6, 2.4, .9, 0, 0, 7); g.fill(); }
  for (const [t, a, b, r, dn, u, v, side] of CITIES) { const [x, y] = isleXY(I, a, b); if (hi) txt(g, t, x + u, y + v, { s: 15, r: side, hi }); else txt(g, t, x + (r ? -10 : 2), y + (dn ? 4 : -22), { s: 15 }); } I.c = c; return I;
}
function paintRegion(VW, VH, q = 1) {
  const hi = q > 1, W = Math.max(460, VW + (hi ? 110 : 80)), H = Math.max(560, VH + 40), ox = (W - 460) >> 1, oy = (H - 560) >> 1, coast = x => 412 + (x - 200) * .24 + Math.sin(x * .045) * 7 + Math.sin(x * .13) * 3, el = (x, y) => fbm(x * .016 + 3, y * .02 + 1) + (fbm(x * .07, y * .07) - .5) * .3 + ss(330, 60, y) * .22;
  const G = hexs(['#a3c95a', '#b7d466', '#d9d078', '#e6cf74', '#d1b560', '#bd9a58', '#a68250']), T = [.36, .45, .55, .66, .77, .88, 9], S = hexs(['#d5f6f0', '#a0e3ea', '#6cc8e4', '#4aabdb', '#3b93cd']);
  const FC = hexs(['#c98f5a', '#e6cf74', '#8fb84c', '#d9d078', '#b9d668', '#dcb45c']);
  let ez = el; if (hi) { const E = new Float32Array((W + 4) * (H + 4)); for (let j = 0; j < H + 4; j++) for (let i = 0; i < W + 4; i++) E[j * (W + 4) + i] = el(i - ox, j - oy); ez = (x, y) => { x += ox; y += oy; const i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * (W + 4) + i; return (E[k] * (1 - a) + E[k + 1] * a) * (1 - b) + (E[k + W + 4] * (1 - a) + E[k + W + 5] * a) * b; }; }
  const [c, g] = pixels(W * q, H * q, (X, Y) => { const x = X / q - ox, y = Y / q - oy, d = y - coast(x), chk = hi ? 0 : (X + Y) & 1; if (hi) { if (d > 0) return d < 1 ? [250, 255, 252] : ramp(S, [4, 12, 30, 64, 999], d + noise(x * .07, y * .07) * 10 - 3); if (d > -5) return [lerp(238, 252, -d / 5), lerp(214, 236, -d / 5), lerp(156, 188, -d / 5)]; } if (d > 0) { const q = d + (chk ? 2 : 0) + noise(x * .07, y * .07) * 10; return S[q < 4 ? 0 : q < 12 ? 1 : q < 30 ? 2 : q < 64 ? 3 : 4]; } if (d > -5) return chk ? [250, 232, 180] : [240, 218, 160]; const fx = Math.floor((x + y * .3) / 34), fy = Math.floor((y - x * .22) / 24), fe = h2(fx, fy), e = ez(x, y), s = clamp((ez(x + 2, y + 2) - e) * -9 + 1, .76, 1.18); if (fe > .62 && e < .7) { const b = FC[Math.floor(h2(fy, fx) * 6)], u = (x + y * .3) - fx * 34, v = (y - x * .22) - fy * 24, l = u < 1.5 || v < 1.5 ? .8 : Math.floor(y - x * .22) % 4 === 0 ? .9 : 1; return [b[0] * s * l, b[1] * s * l, b[2] * s * l]; } const b = hi ? ramp(G, T, e) : G[T.findIndex(t => e + (chk ? .02 : 0) < t)]; return [Math.min(255, b[0] * s), Math.min(255, b[1] * s), Math.min(255, b[2] * s)]; });
  g.setTransform(q, 0, 0, q, ox * q, oy * q); const cv = new THREE.CatmullRomCurve3(ROAD.map(p => new V3(p[0], p[1], 0))), P = cv.getSpacedPoints(160).map(p => [p.x, p.y]), nearRoad = (x, y, r) => P.some(p => Math.hypot(p[0] - x, p[1] - y) < r);
  const path = (pts, w, c) => { if (hi) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const p of pts) g.lineTo(...p); g.stroke(); return; } for (const [x, y] of pts) PX(g, c, Math.round(x - w / 2), Math.round(y - w / 2), w, w); }, other = l => new THREE.CatmullRomCurve3(l.map(p => new V3(p[0], p[1], 0))).getSpacedPoints(190).map(p => [p.x, p.y]);
  const riv = other([[330, -20], [312, 60], [340, 130], [326, 210], [300, 262], [292, 330], [262, 372], [258, hi ? 415 : 428]]); path(riv, 6, '#4f8fb8'); path(riv, 4, '#7fd0ea'); for (const l of [[...(hi ? [[-240, 236], [-150, 262], [-80, 312]] : []), [-20, 330], [60, 322], [130, 318], [206, 347]], [[262, 318], [330, 318], [400, 340], [480, 350], ...(hi ? [[570, 322], [680, 340]] : [])], [[262, 150], [220, 100], [200, 40], [210, -30]], [[286, 190], [350, 176], [480, 150], ...(hi ? [[560, 168], [690, 130]] : [])], ...(hi ? [[[206, 246], [140, 224], [40, 210], [-60, 180], [-240, 150]]] : [])]) { const q = other(l); path(q, 5, '#9a7a50'); path(q, 3, '#f1dcae'); }
  path(P, 9, '#5a4a3e'); path(P, 7, '#d9d3c8'); path(P, 5, '#a7a39c'); if (hi) { g.setLineDash([3, 4]); path(P, .9, '#fff8e0'); g.setLineDash([]); } else P.forEach((p, i) => { if (i % 6 < 3) PX(g, '#fff8e0', Math.round(p[0]), Math.round(p[1]), 1, 1); });
  const vil = hi ? [[-48, 176, 'Raffadali', 15], [500, 150, 'Racarmutu', 14], [516, 322, 'Canicattì', 17]] : [];
  const paint = g => { const L = [], home = (x, y, n, big) => L.push([y, () => { const h = 7 + big + (n % 3), cc = ['#fdeccb', '#f6d3a2', '#f9dfc0', '#eebf90'][n % 4]; PX(g, INK, x - 5, y - h - 4, 11, h + 5); PX(g, cc, x - 4, y - h, 9, h); PX(g, 'rgba(120,80,50,.3)', x + 2, y - h, 3, h); PX(g, '#c9683e', x - 4, y - h - 3, 9, 3); PX(g, '#ee9466', x - 4, y - h - 3, 9, 1); for (let v = y - h + 2; v < y - 3; v += 4) for (const u of [-2, 2]) PX(g, '#5f6a8a', x + u, v, 2, 2); PX(g, '#7a4a30', x - 1, y - 3, 2, 3); }]);
  for (let i = 0; i < 40; i++) home(Math.round(150 + (h2(i, 1) - .5) * 88), Math.round(302 - (h2(i, 2) - .2) * 44), i, i % 4 === 0 ? 5 : 1); for (let i = 0; i < 26; i++) home(Math.round(264 + (h2(i, 4) - .5) * 66), Math.round(140 - (h2(i, 5) - .1) * 34), i, 0); for (let i = 0; i < 9; i++) { home(Math.round(384 + (h2(i, 6) - .5) * 44), Math.round(262 + (h2(i, 8) - .5) * 24), i, 0); home(Math.round(72 + (h2(i, 9) - .5) * 40), Math.round(364 + (h2(i, 10) - .5) * 12), i, 0); }
  vil.forEach(([x, y, , n], v) => { for (let i = 0; i < n; i++) home(Math.round(x + (h2(i, 71 + v) - .5) * 56), Math.round(y - (h2(i, 81 + v) - .2) * 24), i, i % 5 ? 0 : 3); });
  L.push([264, () => { const x = 150, y = 264; PX(g, INK, x - 8, y - 20, 17, 21); PX(g, '#ecc890', x - 7, y - 16, 15, 16); PX(g, '#c9683e', x - 7, y - 19, 15, 4); PX(g, INK, x + 6, y - 31, 8, 32); PX(g, '#e6bd82', x + 7, y - 30, 6, 30); PX(g, '#5f4a3a', x + 9, y - 26, 2, 4); }], [143, () => { const x = 268, y = 143; PX(g, INK, x - 9, y - 18, 19, 19); PX(g, '#f6e8cc', x - 8, y - 14, 17, 14); PX(g, '#eebca4', x - 6, y - 10, 4, 8); PX(g, '#eebca4', x + 3, y - 10, 4, 8); PX(g, '#f6e8cc', x - 4, y - 17, 9, 4); for (const u of [-3, 0, 3]) PX(g, '#5f7a68', x + u, y - 16, 2, 2); PX(g, '#6b4026', x - 1, y - 5, 3, 5); PX(g, INK, x + 8, y - 24, 6, 25); PX(g, '#f6e8cc', x + 9, y - 23, 4, 23); PX(g, '#ffffff', x + 9, y - 17, 3, 3); }], [160, () => { const x = 238, y = 160; PX(g, INK, x - 6, y - 15, 13, 16); PX(g, '#b5ac90', x - 5, y - 14, 6, 6); PX(g, '#f3cf8c', x - 5, y - 9, 11, 9); PX(g, '#fbe8c0', x + 2, y - 9, 4, 9); PX(g, '#8a4038', x - 3, y - 8, 2, 3); PX(g, '#5a3626', x - 3, y - 4, 2, 4); }]);
  L.push([372, () => SPR.concordia(g, 176, 372)], [356, () => SPR.dioscuri(g, 124, 368)], [386, () => SPR.giunone(g, 232, 390)]);
  for (let i = 0; i < 6; i++) L.push([104 + (i % 3) * 7, () => { const x = 168 + (i * 13) % 34, y = 104 + (i % 3) * 7; PX(g, '#8f8678', x - 5, y - 2, 11, 4); PX(g, '#c4bcab', x - 4, y - 4, 9, 4); PX(g, '#a39a88', x - 2, y - 5, 5, 2); PX(g, '#6f675a', x - 1, y - 5, 2, 1); }]); // les petits volcans de boue des Macalube
  const KT = ['olive', 'olive', 'almond', 'cypress', 'cactus', 'bush', 'pine']; for (let i = 0; i < (hi ? 620 : 330); i++) { const x = Math.floor(h2(i, 21) * (W + 20)) - ox - 10, y = Math.floor(h2(i, 22) * (H + 10)) - oy; if (y > coast(x) - 9 || nearRoad(x, y - 3, 13) || riv.some(p => Math.hypot(p[0] - x, p[1] - y) < 9) || Math.hypot((x - 150) / 58, (y - 290) / 40) < 1 || Math.hypot((x - 264) / 48, (y - 128) / 36) < 1 || Math.hypot((x - 178) / 86, (y - 372) / 24) < 1 || Math.hypot(x - 184, y - 108) < 26 || Math.hypot(x - 384, y - 256) < 32 || vil.some(v => Math.hypot((x - v[0]) / 40, (y - v[1] + 6) / 28) < 1)) continue; L.push([y, () => { PX(g, 'rgba(50,60,20,.28)', x - 4, y - 1, 10, 2); SPR[KT[i % 7]](g, x, y); }]); }
  L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); };
  if (hi) { const o = epx(sheet(W, H, l => { l.translate(ox, oy); paint(l); })); g.drawImage(o, -ox, -oy, W, H); } else paint(g);
  for (const [t, x, y] of [['Girgenti', 150, 308], ['A Marina', hi ? 14 : 70, hi ? 349 : 374], ['I Maccalubbi', 168, 80], ['Favara', 386, 278], ...vil.map(v => [v[2], v[0], v[1] + 9])]) txt(g, t, x, y, { hi }); g.setTransform(1, 0, 0, 1, 0, 0);
  const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { c, W, H, ox, oy, P, coast };
}
function rideSize() { // choisit la finesse selon le sens du téléphone ; redessine si on le tourne pendant le trajet
  const cw = stage.clientWidth, ch = stage.clientHeight, key = cw + 'x' + ch; if (RIDE.size === key && RIDE.isle) return; RIDE.size = key; const q = cw > ch ? 2 : 1; let VW, VH;
  if (q > 1) { VH = Math.round(clamp(ch / 1.2, 270, 340)); VW = Math.round(VH * cw / ch); } else { VW = Math.round(Math.max(230, cw / Math.max(1.4, cw / 300))); VH = Math.round(VW * ch / cw); }
  RIDE.q = q; rcv.width = VW * q; rcv.height = VH * q; rcv.classList.toggle('fine', q > 1); RIDE.isle = paintIsle(VW, VH, q); RIDE.reg = paintRegion(VW, VH, q); RIDE.dust = [];
}
function rideOpen(to) { // prépare la carte, puis la construction d'Aragona se fait par morceaux pendant que le van roule
  rideEl.hidden = false; const go = () => { rideSize();
  Object.assign(RIDE, { on: true, t: 0, k: 1, from: to === 'raona' ? 'valle' : 'raona', to, done: false, dust: [], job: to === 'raona' && !RA_.group ? (AR = true, buildRaona()) : null }); rcv.style.opacity = 1; rideDraw(); }; if (window.__test) go(); else { rcv.style.opacity = 0; const w = ms => new Promise(r => setTimeout(r, ms)); Promise.all([w(470), Promise.race([w(1500), document.fonts ? document.fonts.load('16px VT323').catch(() => {}) : 0])]).then(go); } // le fond bleu apparaît d'abord, le dessin de la carte prend un instant
}
const T_ISLE = 1.5, T_ZOOM = .9, T_ROAD = 3.4;
function rideTick(dt) {
  const R = RIDE; rideSize(); R.t += dt * R.k; if (R.job && R.t > .5) { const t0 = performance.now(); let q; do q = R.job.next(); while (!q.done && performance.now() - t0 < 14); if (q.done) R.job = null; }
  const end = T_ISLE + T_ZOOM + T_ROAD; if (R.job) R.t = Math.min(R.t, end - .25); rideDraw(); snd.tick();
  if (R.t > end + .55 && !R.done) { R.done = true; arrive(R.to); if (CH.arrivee) CH.arrivee(); step(.016); render(); rideEl.classList.add('out'); trip = false; R.on = false; setTimeout(() => { rideEl.hidden = true; rideEl.classList.remove('out'); }, 520); }
}
function rideDraw() {
  const g = rg, R = RIDE, q0 = R.q, hi = q0 > 1, W = rcv.width / q0, H = rcv.height / q0, t = R.t, I = R.isle, Q = R.reg, f = Math.floor(t * 8), home = isleXY(I, 13.6, 37.35); g.setTransform(q0, 0, 0, q0, 0, 0); g.imageSmoothingEnabled = hi; g.imageSmoothingQuality = 'high'; const thin = hi ? .7 : 1; g.globalAlpha = 1;
  const z = ss(T_ISLE, T_ISLE + T_ZOOM, t), u0 = clamp((t - T_ISLE - T_ZOOM + .15) / T_ROAD), u = u0 * u0 * (3 - 2 * u0), n = Q.P.length - 1, s = R.to === 'raona' ? u : 1 - u, i = clamp(Math.floor(s * n), 0, n - 1), fr = s * n - i, cx = lerp(Q.P[i][0], Q.P[i + 1][0], fr) + Q.ox, cy = lerp(Q.P[i][1], Q.P[i + 1][1], fr) + Q.oy;
  if (hi ? CF.on ? z < 1 : z < .5 : z < 1) { const k = CF.on ? 1 : hi ? 1 + z * z * 6 : 1 + z * z * 7, zm = CF.on ? 0 : Math.min(1, z * 1.6), x = lerp(W / 2, home[0], zm), y = lerp(H / 2, home[1], zm); g.fillStyle = '#337fbf'; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-x, -y); g.drawImage(I.c, 0, 0, W, H);
    for (let q = 0; q < 46; q++) { const a = Math.floor(h2(q, 41) * W), b = Math.floor(h2(q, 42) * H), d = g; if ((q + f) % 7 > 2) continue; if (b < I.y + I.k * .1 || b > I.y + 1.95 * I.k || a < I.x) PX(d, 'rgba(255,255,255,.55)', a, b, hi ? 6 : 4, thin); }
    if (hi) { [[.1, .8, 1], [.9, .64, -1], [.4, .1, 1], [.72, .9, -1]].forEach(([a, b, d], i) => boat(g, W * a + d * t * 5, H * b, d, t, i)); gulls(g, W * .24 + t * 16, H * .74, t, 4); }
    for (let q = 0; q < 4; q++) { const a = (t * .5 + q / 4) % 1; g.globalAlpha = .8 * (1 - a); if (hi) { g.fillStyle = '#f4f0ee'; g.beginPath(); g.arc(I.etna[0] + a * 20, I.etna[1] - 3 - a * 24, 2 + a * 6, 0, 7); g.fill(); } else PX(g, '#f4f0ee', I.etna[0] - 2 + Math.round(a * 13), I.etna[1] - 4 - Math.round(a * 16), 3 + a * 5, 3 + a * 4); } g.globalAlpha = 1;
    const by = Math.round(Math.abs(Math.sin(t * 5)) * 4), [hx, hy] = home; if (z < .4 && hi) { vanHD(g, hx, hy - 9 - by * .6, 0, 0, 1.5); pinHD(g, hx, hy - 31 - by * .6, 1.5); } else if (z < .4) { vanPix(g, hx, hy - 8 - by, 0, 0); art(g, hx - 5, hy - 32 - by, ['kkkkkkkkkk', 'kwwwwwwwwk', 'kwbbbbbbwk', '.kwbbbbwk.', '..kwbbwk..', '...kwwk...', '....kk....'], { k: '#0b1a4a', w: '#ffffff', b: '#3f78ff' }); } g.restore(); }
  if (hi ? CF.on ? z > 0 : z >= .5 : z > .45) { const a = hi ? CF.on ? z : 1 : ss(.45, .95, z), k = CF.on ? 1 : hi ? lerp(.9, 1, ss(.5, 1, z)) : lerp(.55, 1, ss(.3, 1, z)), sn = v => Math.round(v * q0) / q0, vx = sn(clamp(cx, W / 2 / (hi ? k : 1), Q.W - W / 2 / (hi ? k : 1))), vy = sn(clamp(cy - 6, H / 2 / (hi ? k : 1), Q.H - H / 2 / (hi ? k : 1))); g.save(); g.globalAlpha = a; if (hi) g.translate(W / 2, H / 2); else g.translate(W >> 1, H >> 1); if (hi) g.scale(k, k); else if (k < 1) g.scale(k + (1 - k) * .3, k + (1 - k) * .3); g.translate(-vx, -vy); g.drawImage(Q.c, 0, 0, Q.W, Q.H);
    for (let q = 0; q < 60; q++) { const X = Math.floor(h2(q, 51) * Q.W), Y = Q.oy + Q.coast(X - Q.ox) + 8 + h2(q, 52) * 170; if ((q + f) % 6 < 3) PX(g, q % 3 ? 'rgba(255,255,255,.7)' : '#bdf0f4', X + (f + q) % 4, Y, hi ? 7 : 5, thin); } if (hi) { g.strokeStyle = 'rgba(255,255,255,.85)'; for (const o of [0, .5]) { const e = (t * .22 + o) % 1; g.globalAlpha = a * Math.sin(e * Math.PI) * .8; g.lineWidth = 1.2; g.beginPath(); for (let X = 0; X <= Q.W; X += 4) g.lineTo(X, Q.oy + Q.coast(X - Q.ox) + 9 - e * 8 + Math.sin(X * .11) * 1.1); g.stroke(); } g.globalAlpha = a; [[-120, 74, 1], [40, 46, 1], [330, 62, -1]].forEach(([x, y, d], i) => { x += d * t * 6; boat(g, x + Q.ox, Q.oy + Q.coast(x) + y, d, t, i); }); } else for (let X = 0; X < Q.W; X += 3) PX(g, '#ffffff', X, Q.oy + Q.coast(X - Q.ox) + 1 + ((f >> 2) + (X >> 4) & 1), 2, 1);
    const at = p => [p[0] + Q.ox, p[1] + Q.oy], tgt = at(R.to === 'raona' ? Q.P[n] : Q.P[0]), bob = Math.round(Math.abs(Math.sin(t * 4)) * 4); txt(g, 'A Valli', Q.P[0][0] + Q.ox - 32, Q.P[0][1] + Q.oy + 45, { hi, c: R.to === 'raona' ? '#1f4fa8' : '#e2503f' }); txt(g, 'Raona', Q.P[n][0] + Q.ox - 2, Q.P[n][1] + Q.oy - 56, { hi, c: R.to === 'raona' ? '#e2503f' : '#1f4fa8' });
    if (hi) { const L = (A, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const p of A) g.lineTo(...p); g.stroke(); }, done = R.to === 'raona' ? [...Q.P.slice(0, i + 1).map(at), [cx, cy]] : [[cx, cy], ...Q.P.slice(i + 1).map(at)], rest = R.to === 'raona' ? [[cx, cy], ...Q.P.slice(i + 1).map(at)] : [[cx, cy], ...Q.P.slice(0, i + 1).reverse().map(at)]; g.setLineDash([.1, 7]); g.lineDashOffset = -t * 10; L(rest, 3.6, '#ffffff'); L(rest, 2.2, '#2f62f0'); g.setLineDash([]); L(done, 4.6, '#ffffff'); L(done, 2.8, '#2f62f0'); }
    if (u < .96 && hi) pinHD(g, tgt[0], tgt[1] - 26 - Math.abs(Math.sin(t * 4)) * 4, 1.5); else if (u < .96) art(g, tgt[0] - 5, tgt[1] - 24 - bob, ['kkkkkkkkkk', 'kwwwwwwwwk', 'kwbbbbbbwk', '.kwbbbbwk.', '..kwbbwk..', '...kwwk...', '....kk....'], { k: '#0b1a4a', w: '#ffffff', b: '#3f78ff' });
    const j = R.to === 'raona' ? Math.min(n, i + 3) : Math.max(0, i - 2), dx = Q.P[j][0] + Q.ox - cx, dy = Q.P[j][1] + Q.oy - cy, mv = u > 0 && u < 1; if (mv || R.ang === undefined) R.ang = Math.atan2(dy, dx); if (t < T_ISLE + .1) R.ang = undefined; const an = R.ang ?? 0;
    if (mv && f !== R.lf) { R.lf = f; R.dust.push([cx - Math.cos(an) * 9, cy - Math.sin(an) * 5, t]); } for (const [X, Y, q] of R.dust) { const e = (t - q) * 1.7; if (e < 1 && hi) { g.fillStyle = `rgba(255,248,228,${(.85 * (1 - e)).toFixed(2)})`; g.beginPath(); g.arc(X, Y - e * 6, 2 + e * 3, 0, 7); g.fill(); } else if (e < 1) { PX(g, `rgba(255,248,228,${(.85 * (1 - e)).toFixed(2)})`, Math.round(X - 2), Math.round(Y - 2 - e * 6), 3 + e * 3, 3 + e * 2); } } if (hi) vanHD(g, cx, cy + 3, an, mv && f % 2 ? 1 : 0, 1.6); else vanPix(g, Math.round(cx), Math.round(cy + 2), an, mv && f % 2 ? 1 : 0); if (hi) gulls(g, 30 + t * 22, Q.oy + 372, t, 5);
    for (let q = 0; q < 3; q++) { const X = ((t * 9 + q * 230) % (Q.W + 160)) - 90, Y = 40 + q * 170; if (hi) { g.fillStyle = 'rgba(40,60,110,.12)'; g.beginPath(); for (const [a2, b2, r2] of [[0, 8, 17], [24, 0, 25], [52, 5, 20], [74, 10, 13]]) { g.moveTo(X + a2 + r2, Y + b2); g.ellipse(X + a2, Y + b2, r2, r2 * .62, 0, 0, 7); } g.fill(); } else for (const [a2, b2, w2, h3] of [[0, 6, 60, 12], [12, 0, 34, 24], [30, 3, 40, 16]]) PX(g, 'rgba(40,60,110,.13)', X + a2, Y + b2, w2, h3); } g.restore(); }
  g.globalAlpha = 1; if (hi && !CF.on && z > 0 && z < 1) cloudVeil(g, W, H, ss(0, .42, z) * ss(1, .58, z), t); const N = M.night, soir = ss(0, .3, N) * ss(1, .5, N); if (N > .02) { g.globalCompositeOperation = 'multiply'; g.fillStyle = soir > .3 ? `rgba(255,186,146,${(soir * .8).toFixed(2)})` : `rgba(86,104,190,${(ss(.4, 1, N) * .88).toFixed(2)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
}
rideEl.addEventListener('pointerdown', () => { RIDE.k = 2.6; });

function boardTaxi(T) { taxi = T; if (!AR) valTaxi = T; sit = null; riding = T; hero.want = null; T.to = null; const p = tmpV.set(...VH_).applyMatrix4(M4(T.pos.x, T.y, T.pos.z, 0, T.h)); hero.pos.set(p.x, 0, p.z); hero.h = T.h; openTalk(T.d); }
function leaveTaxi() { const T = riding; riding = null; const s = 2.15; hero.pos.set(T.pos.x - Math.cos(T.h) * -s * T.side, 0, T.pos.z + Math.sin(T.h) * -s * T.side); hy = null; hero.pos.y = ground(hero.pos.x, hero.pos.z); }
function taxiStep(dt, t) { for (const T of AR ? [RA_.taxi] : valVans) { const me = riding === T; T.d.pos.set(...VD); T.d.speed = 0; T.d.look = me ? -.8 : 0; T.g.visible = Math.hypot(T.pos.x - hero.pos.x, T.pos.z - hero.pos.z) < 70; if (!T.g.visible) continue; animPerson(T.d, dt, t); seated(T.d); T.d.parts.aL.rotation.x = Math.min(T.d.parts.aL.rotation.x, -1.05); T.d.g.position.set(...VD); if (!me) continue; hero.pos.y = T.y + VH_[1]; if (T.go > 0) { T.go += dt; const v = T.go * T.go * 2.2; T.g.position.set(T.x + Math.sin(T.h) * v, T.y + Math.abs(Math.sin(t * 22)) * .015, T.z + Math.cos(T.h) * v); const p = tmpV.set(...VH_).applyMatrix4(M4(T.g.position.x, T.y, T.g.position.z, 0, T.h)); hero.pos.set(p.x, p.y, p.z); } hero.g.rotation.y = T.h; } }
function depart() { if (trip) return; const T = taxi, to = T.to; trip = true; closeDialog(); T.go = .001; snd.motor(); rideS.textContent = to === 'raona' ? 'A Raona' : 'A Valli d’i Tempii'; rideF.textContent = to === 'raona' ? 'En route vers Aragona' : 'En route vers la Vallée des Temples'; setTimeout(() => rideOpen(to), 800); }
function arrive(to) {
  const T = taxi; T.go = 0; T.to = null; T.g.position.set(T.x, T.y, T.z); riding = null; sit = null; goal = null; AR = to === 'raona'; if (AR && !RA_.group) for (const b = buildRaona(); !b.next().done;); if (AR && !layA) { RA_.taxi.d.d = talkGiusy(RA_.taxi, 'valle', 'A Valli d’i Tempii.', 'À la Vallée des Temples.'); mapTown(); }
  valley.visible = !AR; sea.visible = !AR; if (RA_.group) RA_.group.visible = AR; inChurch = false; if (RA_.church) RA_.church.visible = false; inCasa = null; if (RA_.casa) RA_.casa.visible = false; NP = AR ? RA_.npcs : npcs; GO = AR ? RA_.dogs : goats; SI = AR ? RA_.signs : signs; taxi = AR ? RA_.taxi : valTaxi; if (AR) { hero.pos.set(-.7, 0, 55); yaw = .12; hero.h = Math.PI; } else { const T = valTaxi, st = T === valVans[0]; hero.pos.set(st ? pathX(81) : T.x - 2.6, 0, st ? 81 : T.z + 1.6); yaw = st ? .5 : Math.PI; hero.h = st ? Math.PI : 0; } hy = null; camReady = false; zone = -1; pitchU = 0; useMap(); light(1); if (hero.want != null) hero.want = null; canvas.setAttribute('aria-label', AR ? 'Aragona en 3D' : 'La Vallée des Temples en 3D');
}
const regAt0 = () => AR && (inChurch || regAt(hero.pos.x, hero.pos.z) === 'bar'); // on ne court jamais à l'intérieur : église, bar, maison (règle de Santo)
// Entrer et sortir de la maison : l'image s'éteint un instant, le décor change. Une pièce à la fois ; la manette garde son sens jusqu'à ce qu'on la relâche.
let yawC = null; const l0 = () => Math.hypot(joy.x, joy.y) > .12 || 'zqsdaw'.split('').some(k => keys[k]) || keys.arrowup || keys.arrowdown || keys.arrowleft || keys.arrowright, veilCut = () => { CF.veil = 1; camReady = false; hy = null; goal = null; };
function casaRoom(k) { yawC = yawC ?? yaw; inCasa = k; for (const q in RA_.rooms) RA_.rooms[q].visible = q === k; yaw = ROOMS[k].yaw; pitchU = 0; zoom = 1; veilCut(); light(1); }
function casaIn() { inChurch = true; RA_.group.visible = false; RA_.church.visible = false; RA_.casa.visible = true; hero.pos.set(OX - .75, 0, OZ + .7); hero.h = -Math.PI / 2; hero.want = null; hero.speed = 0; sit = null; casaRoom('hall'); zone = -1; }
function casaOut() { inChurch = false; inCasa = null; RA_.casa.visible = false; RA_.group.visible = true; hero.pos.set(DOOR_IN.p[0] + .1, 0, DOOR_IN.p[1]); hero.h = Math.PI / 2; hero.want = null; hero.speed = 0; sit = null; yawC = yawC ?? yaw; yaw = .25; pitchU = 0; zone = -1; veilCut(); light(1); }
// On entre et on sort en marchant vers la porte, sans toucher de bouton : il suffit de pousser vers elle un court instant
let push = 0; function pushDoor(dt) {
  if (hero.speed > .5) for (const d of [...PASSAGES, DOOR_OUT, DOOR_IN]) { if (inCasa ? d.room !== inCasa : d.room || inChurch) continue; const [ox, oz] = d.o, dx = hero.pos.x - d.l[0], dz = hero.pos.z - d.l[1], side = dx * oz - dz * ox, to = -(Math.sin(hero.h) * ox + Math.cos(hero.h) * oz); if (dx * ox + dz * oz < 1 && Math.hypot(dx, dz) < 2 && Math.abs(side) < 1.1 && to > .45) { const m = clamp(-side, -dt * 3.2, dt * 3.2); hero.pos.x += oz * m; hero.pos.z -= ox * m; } } // légèrement guidé vers le milieu du passage
  const d = inCasa ? inCasa === 'hall' && DOOR_OUT : !inChurch && DOOR_IN; if (!d) return; const [x, z] = d.l, on = hero.speed > .5 && Math.abs(hero.pos.z - z) < .5 && Math.abs(hero.pos.x - x) < .62 && Math.sin(hero.h) * d.o[0] < -.45; push = on ? push + dt : 0; if (push > .1) { push = 0; snd.ui(1); inCasa ? casaOut() : casaIn(); } }
let barOpen = null; function insideTown(dt) { if (!dialog && !sit && !CH.scene) pushDoor(dt); const k = regAt(hero.pos.x, hero.pos.z); if (CASA_KEYS.has(k)) { if (!inCasa) casaIn(); else if (k !== 'varcu' && k !== inCasa) casaRoom(k); manual = 1; return; } const c = k === 'chiesa' && hero.pos.z < -88.7, o = k === 'bar' && hero.pos.x > 4.4; if (o !== barOpen) { barOpen = o; RA_.hide.visible = !o; } if (c !== inChurch) { inChurch = c; RA_.church.visible = c; RA_.group.visible = !c; camReady = false; yaw = c ? 0 : Math.PI; if (goal) goal = null; if (c && hero.pos.z > -92.5) hero.pos.z = -92.6; if (!c && hero.pos.z < -84.5) hero.pos.z = -84.4; hy = null; light(1); } }

// ───────────────────────── Boucle de jeu ─────────────────────────
const turn = (p, h, k) => { p.h += wrap(h - p.h) * k; }, look3 = new V3(), camP = new V3(), focus = new V3(); let bump = 0, bumpT = 0, stuck = 0, stepAcc = 0, hy = null, camReady = false;
function moveHero(dt) {
  if (riding) { hero.speed = 0; return; } let x = 0, z = 0, m = 0; if (!dialog && !CH.scene && !trip && started && intro < .5) {
    if (AR && !inChurch && regAt(hero.pos.x, hero.pos.z) === 'bar') { const y = -Math.PI / 2 + clamp(wrap(yaw + Math.PI / 2), -1.05, 1.05); if (Math.abs(wrap(y - yaw)) > .02) { if (Math.abs(wrap(y - yaw)) > .3 && l0()) yawC = yawC ?? yaw; yaw = y; } } // au bar la vue est bornée : la manette suit la vue, sinon on pousse d'un côté et on part de l'autre
    let jx = joy.x + ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.q || keys.a || keys.arrowleft) ? 1 : 0), jy = joy.y + ((keys.s || keys.arrowdown) ? 1 : 0) - ((keys.z || keys.w || keys.arrowup) ? 1 : 0); const l = Math.hypot(jx, jy);
    if (l <= .12) yawC = null; if (l > .12) { goal = null; m = Math.min(1, l); jx /= l; jy /= l; const yw = yawC ?? yaw + (U.uTown.value ? slide : 0); x = jx * Math.cos(yw) + jy * Math.sin(yw); z = -jx * Math.sin(yw) + jy * Math.cos(yw); if (!manual && !CF.on) yaw += -jx * dt * .95 * m; if (keys.shift) joy.run = 1; else if (joy.id === null) joy.run = 0; }
    else if (goal) { const gx = goal.o ? goal.o.p.x : goal.x, gz = goal.o ? goal.o.p.z : goal.z, dx = gx - hero.pos.x, dz = gz - hero.pos.z, d = Math.hypot(dx, dz); goal.t += dt; if (goal.o ? d < reach(goal.o) - .15 : d < .2) { const o = goal.o; goal = goal.next || null; if (o) act(o); } else if (goal.t > 14 || stuck > .7) goal = null; else { m = goal.o && d < 3 ? .6 : clamp(d / 1.2, .3, 1) * .95; x = dx / d; z = dz / d; if (!manual && !CF.on) yaw += wrap(Math.atan2(x, z) + Math.PI - yaw) * dt * .5; } } }
  if (sit) { sit.t += dt; if (m > .12 && sit.t > .35) { hero.pos.x += Math.sin(sit.h) * .55; hero.pos.z += Math.cos(sit.h) * .55; sit = null; } else { const k = 1 - Math.exp(-dt * 10); hero.pos.x = lerp(hero.pos.x, sit.p.x, k); hero.pos.z = lerp(hero.pos.z, sit.p.z, k); hero.speed = 0; if (!dialog) turn(hero, sit.h, k); return; } }
  const v = m > .12 ? lerp(1.2, inCasa ? 2.6 : AR && regAt0() ? 3.1 : AR ? 5 : 5.6, ss(.2, .95, m)) + (regAt0() ? 0 : joy.run * 3.2 * ss(.6, .95, m)) : 0; hero.speed = lerp(hero.speed, v, 1 - Math.exp(-dt * 11)); const ox = hero.pos.x, oz = hero.pos.z;
  if (v) { turn(hero, Math.atan2(x, z), 1 - Math.exp(-dt * 13)); hero.want = null; } else if (hero.want != null) turn(hero, hero.want, 1 - Math.exp(-dt * 9));
  if (dialog && dialog.n && !dialog.n.car) { const o = dialog.n.pos, dx = hero.pos.x - o.x, dz = hero.pos.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < 1.55) { hero.pos.x += dx / d * dt * 2; hero.pos.z += dz / d * dt * 2; } }
  hero.pos.x += Math.sin(hero.h) * hero.speed * dt; hero.pos.z += Math.cos(hero.h) * hero.speed * dt; { const b = AR && !inChurch && regAt(hero.pos.x, hero.pos.z) === 'bar'; collide(hero.pos, b ? .25 : .32); if (b && v && hero.pos.x < 7.6 && hero.pos.z > 40.3 && Math.sin(hero.h) < -.45) hero.pos.z += clamp(41.85 - hero.pos.z, -1, 1) * dt * 2.6; } // vers la sortie du bar, on glisse vers la porte au lieu de buter sur la vitrine
  for (const o of [...NP, ...GO]) { if (o.d && o.d.balc) continue; const dx = hero.pos.x - o.pos.x, dz = hero.pos.z - o.pos.z, d = Math.hypot(dx, dz), r = .3 + o.r; if (d < r && d > .001) { hero.pos.x = o.pos.x + dx / d * r; hero.pos.z = o.pos.z + dz / d * r; } }
  const mv = Math.hypot(hero.pos.x - ox, hero.pos.z - oz); if (AR && !inChurch && !CF.on && !manual && !goal && v && hero.speed > 1 && mv < hero.speed * dt * .72) { const f = a => { let q = 0; while (q < 7 && street(hero.pos.x + Math.sin(a) * q, hero.pos.z + Math.cos(a) * q, .1)) q += .5; return q; }; bump = bump || (f(hero.h + 1) + f(hero.h + 1.5) >= f(hero.h - 1) + f(hero.h - 1.5) ? 1 : -1); bumpT = Math.min(1, bumpT + dt * 3); } else { bumpT = Math.max(0, bumpT - dt * 3); if (!bumpT) bump = 0; } yaw += bump * bumpT * dt * .4; stuck = v && mv < v * dt * .25 ? stuck + dt : 0; stepAcc += mv; if (stepAcc > 1.05) { stepAcc = 0; snd.foot(v > 4); if (hero.speed > 3.6) puff(hero.pos.x, hero.pos.y, hero.pos.z); }
}
function movers(dt, t) {
  for (const n of NP) {
    if (n.hors) { n.g.visible = false; continue; }
    if (AR && !here(n.d)) { n.g.visible = false; continue; }
    const d = n.d, dx = hero.pos.x - n.pos.x, dz = hero.pos.z - n.pos.z, dist = Math.hypot(dx, dz), me = dialog && dialog.n === n; n.g.visible = dist < 50 && !(d.balc && cutAway(n.pos)); let v = 0; const toHero = Math.atan2(dx, dz); n.wait -= dt; n.look = 0;
    if (n.va) v = n.va(dt, dist); else if (d.sit) { n.look = dist < 5 ? clamp(wrap(toHero - n.h), -.9, .9) : 0; } else if (me || (dist < 2.6 && started)) turn(n, toHero, 1 - Math.exp(-dt * 7));
    else if (dist < 6 && started && !d.walk) { const a = wrap(toHero - n.h); if (Math.abs(a) < 1.2) n.look = clamp(a, -.8, .8); }
    else if (d.walk && n.wait < 0) { const [wx, wz] = d.walk[n.wp], ex = wx - n.pos.x, ez = wz - n.pos.z, q = Math.hypot(ex, ez); if (q < .5 || n.st > 1.2) { n.wp = (n.wp + 1) % d.walk.length; n.wait = rnd(.4, 2.6); n.st = 0; } else { v = d.v; turn(n, Math.atan2(ex, ez), 1 - Math.exp(-dt * 4)); const ax = n.pos.x, az = n.pos.z; n.pos.x += Math.sin(n.h) * v * dt; n.pos.z += Math.cos(n.h) * v * dt; collide(n.pos, .32); n.st = Math.hypot(n.pos.x - ax, n.pos.z - az) < v * dt * .3 ? (n.st || 0) + dt : 0; } }
    else if (!d.walk) turn(n, n.home, 1 - Math.exp(-dt * 2));
    n.speed = lerp(n.speed, v, 1 - Math.exp(-dt * 8)); const gy = ground(n.pos.x, n.pos.z); n.pos.y = n.y0 === undefined ? gy : lerp(n.pos.y, gy, 1 - Math.exp(-dt * 14)); n.y0 = 1; if (n.fixY !== undefined) n.pos.y = n.fixY; n.g.rotation.y = n.h; if (n.g.visible) { detail(n, dist > (n.far ? 13 : 15)); animPerson(n, dt, t); if (d.sit) seated(n); }
  }
  if (AR && RA_.ball) { const k = NP.find(n => n.d.id === 'nzulu'), b = RA_.ball, f = .75 + Math.abs(Math.sin(t * 2.3)) * .5; b.position.set(k.pos.x + Math.sin(k.h) * f, k.pos.y + .16 + Math.abs(Math.sin(t * 4.6)) * .1, k.pos.z + Math.cos(k.h) * f); b.rotation.x += k.speed * dt * 4; }
  for (const g of GO) { if (g.dog) { dogStep(g, dt, t); continue; } g.t -= dt; const ex = g.tx - g.pos.x, ez = g.tz - g.pos.z, q = Math.hypot(ex, ez); let v = 0; if (g.t < 0) { if (q < .4) { g.t = rnd(3, 8); g.tx = g.hx + rnd(-3, 3); g.tz = g.hz + rnd(-2.6, 2.6); } else { v = .75; turn(g, Math.atan2(ex, ez), dt * 2); g.pos.x += Math.sin(g.h) * v * dt; g.pos.z += Math.cos(g.h) * v * dt; const a = g.pos.x, b = g.pos.z; collide(g.pos, g.r); if (Math.hypot(a - g.pos.x, b - g.pos.z) > .002) { g.tx = g.pos.x; g.tz = g.pos.z; } } }
    g.speed = lerp(g.speed, v, dt * 6); g.phase += dt * 9 * g.speed; g.graze = lerp(g.graze, v || g.hop > 0 || Math.sin(t * .4 + g.hx) < -.2 ? 0 : 1, dt * 2.5); g.head.rotation.x = g.graze * 1.05 + Math.sin(t * 5 + g.hx) * .05 * g.graze; g.head.position.set(0, 1.2 - g.graze * .62, .66 + g.graze * .16); g.legs.forEach((l, i) => l.rotation.x = Math.sin(g.phase + (i % 3 ? Math.PI : 0)) * .5 * clamp(g.speed * 1.5)); g.hop = Math.max(0, g.hop - dt * 2.2); g.pos.y = terrain(g.pos.x, g.pos.z) + Math.abs(Math.sin(g.hop * Math.PI * 2)) * .28 * g.hop; g.g.rotation.y = g.h; }
}
// Les chiens trottent, s'assoient, et s'arrêtent en remuant la queue quand on approche
function dogStep(g, dt, t) {
  const dx = hero.pos.x - g.pos.x, dz = hero.pos.z - g.pos.z, D = Math.hypot(dx, dz), near3 = D < 3.4 && started; g.g.visible = !inChurch && D < 50; g.t -= dt; let v = 0;
  if (near3) { turn(g, Math.atan2(dx, dz), 1 - Math.exp(-dt * 6)); g.t = Math.max(g.t, 1); }
  else if (g.t < 0) { const ex = g.tx - g.pos.x, ez = g.tz - g.pos.z; if (Math.hypot(ex, ez) < .35) { const [a, b, c, d] = g.home; g.t = rnd(2.5, 7); g.lazy = rnd() < .6; g.tx = rnd(a, b); g.tz = rnd(c, d); } else { v = 1.5; turn(g, Math.atan2(ex, ez), 1 - Math.exp(-dt * 4)); g.pos.x += Math.sin(g.h) * v * dt; g.pos.z += Math.cos(g.h) * v * dt; const a = g.pos.x, b = g.pos.z; collide(g.pos, g.r); if (Math.hypot(a - g.pos.x, b - g.pos.z) > .002) { g.tx = g.pos.x; g.tz = g.pos.z; } } }
  g.speed = lerp(g.speed, v, 1 - Math.exp(-dt * 7)); g.phase += dt * 8 * g.speed; g.hop = Math.max(0, g.hop - dt * 1.7); g.sit = lerp(g.sit, g.lazy && !v && !near3 && g.t > .5 ? 1 : 0, 1 - Math.exp(-dt * 6));
  const k = g.sit, bark = g.hop > 0 ? Math.abs(Math.sin((1 - g.hop) * Math.PI * 2)) * ss(0, .1, g.hop) : 0; g.body.position.set(0, g.hip.y - k * .24, g.hip.z); g.body.rotation.x = -.62 * k - bark * .1; g.head.rotation.set(.62 * k - bark * .45, near3 ? Math.sin(t * 1.1) * .08 : Math.sin(t * .7 + g.home[0]) * .45 * (1 - clamp(g.speed)), near3 ? .16 : 0); g.tail.rotation.set(-.35 * k, 0, Math.sin(t * (near3 ? 17 : 5)) * (near3 ? .7 : .22));
  g.legs.forEach((l, i) => { l.rotation.x = Math.sin(g.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * .55 * clamp(g.speed) - (i > 1 ? 1.35 * k : 0); l.position.y = .44 - (i > 1 ? .37 * k : 0); l.position.z = i > 1 ? -.26 + .04 * k : .2 - .05 * k; });
  g.pos.y = ground(g.pos.x, g.pos.z) + bark * .1; g.g.rotation.y = g.h;
}
// Dans les rues étroites : la caméra se rapproche et monte plutôt que d'entrer dans les maisons
// Caméra des rues, simple et calme (demande de Santo) : toujours à la même distance et à la même hauteur, jamais de zoom.
// Quand on regarde dans le sens de la rue, elle reste entre les façades. Quand on regarde en travers, la maison qui la gênerait s'efface d'un bloc.
let slide = 0; const CUT = { x: 0, z: 0, d: 0, k: 0 };
// Règle de Santo : seul ce qui est entre la caméra et le joueur peut s'effacer. Rien de ce qui est devant lui, ou à côté, ne disparaît.
const openLine = (x, z, X, Z, m = 0) => { const n = Math.ceil(Math.hypot(X - x, Z - z) / .35); for (let i = 1; i <= n; i++) if (!street(x + (X - x) * i / n, z + (Z - z) * i / n, i > 2 ? m : Math.min(m, 0))) return false; return true; };
function streetCam(p, d, y, dt) {
  const h = d * Math.cos(p), X = look3.x, Z = look3.z, free = (a, m) => openLine(X, Z, X + Math.sin(a) * h, Z + Math.cos(a) * h, m);
  // la vue se décale un peu, du côté le plus proche, pour passer à côté des murs
  // où la ligne joueur → caméra sort-elle vraiment des rues ? Si elle y revient ensuite, ce n'est qu'un coin de maison (corner) : la maison reste debout, petit rond autour du joueur, et la vue contourne le coin.
  // Sinon c'est la maison où se trouve la caméra : elle s'efface à partir de ce mur-là (c), et de lui seul.
  const sight = a => { const hx = hero.pos.x, hz = hero.pos.z, ux = X + Math.sin(a) * h - hx, uz = Z + Math.cos(a) * h - hz, L = Math.hypot(ux, uz), n = Math.ceil(L / .12); let px = hx, pz = hz, out = 0, back = 0, corner = false, c = null;
    const wall = () => { let best = -1, w = null; for (const t of REG) { if (INDOOR.has(t.k) || !inR(t, px, pz)) continue; const tx = ux > 0 ? (t.b[1] - hx) / ux : ux < 0 ? (t.b[0] - hx) / ux : 9, tz = uz > 0 ? (t.b[3] - hz) / uz : uz < 0 ? (t.b[2] - hz) / uz : 9, q = Math.min(tx, tz); if (q > best) { const ax = tx < tz ? 0 : 1, s = (ax ? uz : ux) < 0 ? -1 : 1; best = q; w = { ax, s, edge: t.b[ax * 2 + (s < 0 ? 0 : 1)] }; } } return w; };
    for (let i = 1; i <= n; i++) { const x = hx + ux * i / n, z = hz + uz * i / n; if (street(x, z)) { px = x; pz = z; if (out && ++back > 7) { corner = true; out = 0; c = null; } } else { if (!out) c = wall(); out++; back = 0; } }
    return { corner, c: out > 3 ? c : null }; };
  const corner = sight(y).corner || sight(y + .3).corner && !free(y, 0) || sight(y - .3).corner && !free(y, 0);
  let to = 0; if (!CF.on && !dialog && !free(y, .3)) { const sg = slide < 0 ? -1 : 1; find: for (let q = .06; q < (corner ? 1.4 : 1); q += .06) for (const e of [sg, -sg]) if (free(y + e * q, .3)) { to = e * q * (1 - (corner ? ss(1.25, 1.5, q) : ss(.55, .95, q))); break find; } }
  slide = camReady ? slide + clamp((to - slide) * (1 - Math.exp(-dt * 3)), -dt * (corner ? .8 : .4), dt * (corner ? .8 : .4)) : to; y += slide;
  const sg2 = sight(y), hole = sg2.corner; let c = sg2.c; U.uHole.value = camReady ? clamp(U.uHole.value + (hole ? 1 : -1) * dt * 5) : hole ? 1 : 0;
  const same = c && (c.ax ? CUT.z : CUT.x) === c.s && Math.abs(CUT.d - c.edge * c.s) < .3; if (c && !same && CUT.k > .05 && camReady) c = null; // on referme l'ancien mur avant d'ouvrir l'autre
  if (c) { CUT.x = c.ax ? 0 : c.s; CUT.z = c.ax ? c.s : 0; CUT.d = c.edge * c.s; }
  { const t = REG.find(q => !INDOOR.has(q.k) && inR(q, hero.pos.x, hero.pos.z)); if (t) U.uRue.value.set(t.b[0] + .1, t.b[1] - .1, t.b[2] + .1, t.b[3] - .1); } // ce qui dépasse dans la rue (balcon, fil, plante) et passe entre la caméra et le joueur
  CUT.k = lerp(CUT.k, c ? 1 : 0, camReady ? 1 - Math.exp(-dt * 8) : 1); U.uCut.value.set(CUT.x, CUT.z, CUT.d, CUT.k < .02 ? 0 : CUT.k > .97 ? 1 : CUT.k); camP.set(X + Math.sin(y) * h, look3.y + Math.sin(p) * d, Z + Math.cos(y) * h);
}
// un habitant à son balcon s'efface avec la façade, il ne flotte jamais
const cutAway = q => { if (CUT.k < .5 || !U.uTown.value) return false; const hx = hero.pos.x - cam.position.x, hz = hero.pos.z - cam.position.z, l = Math.hypot(hx, hz); return q.x * CUT.x + q.z * CUT.z - CUT.d > -1.7 && ((q.x - cam.position.x) * hx + (q.z - cam.position.z) * hz) / l < l - .12; };
// Au bord du village, tourné vers la campagne : la vue se redresse un peu et le lointain n'est plus flou
let vue = 0; const vueAt = y => { let b = 0; if (!dialog) for (const [x0, x1, z0, z1, dx, dz] of VUES) if (hero.pos.x > x0 - .5 && hero.pos.x < x1 + .5 && hero.pos.z > z0 - .5 && hero.pos.z < z1 + .5) b = Math.max(b, ss(.35, .8, -Math.sin(y) * dx - Math.cos(y) * dz)); return b; };
function camTown(p, d, y, dt) {
  const k = regAt(hero.pos.x, hero.pos.z); if (k === 'bar') { look3.x += 1; look3.y += .1; return [.4 + pitchU * .5, 8.2 * zoom, -Math.PI / 2 + clamp(wrap(yaw + Math.PI / 2), -1.05, 1.05)]; }
  if (inCasa) { const R = ROOMS[inCasa], q = W < H ? 0 : 1; look3.set(lerp(OX + R.c[0], hero.pos.x, .45), q ? .75 : .85, lerp(OZ + R.c[1], hero.pos.z, .45)); return [clamp(R.p + pitchU, .12, 1.2), R.d[q] * zoom, y]; }
  if (inChurch) { look3.y += .5; return [clamp(.2 + pitchU, -.12, .8), 8.4 * zoom, y]; }
  look3.y += .35; const to = vueAt(y); vue = CF.on ? to : lerp(vue, to, 1 - Math.exp(-dt * 1.6)); if (!CF.on) p = lerp(p, Math.min(p, .15 + pitchU), vue); look3.y += vue * .35; return [clamp(p + .02, .05, 1.15), d * .92, y];
}
// À l'horizontale, l'image glisse vers le haut pour que les personnages restent visibles au-dessus du dialogue
let shift = 0, shiftKey = ''; function viewShift(dt, port) { const to = dialog && !port ? Math.min(dlg.offsetHeight + 12, H * .62) / 2 : 0; shift = Math.abs(to - shift) < .5 ? to : lerp(shift, to, 1 - Math.exp(-dt * 6)); const k = [W, H, shift.toFixed(1)].join(); if (k === shiftKey) return; shiftKey = k; if (shift) cam.setViewOffset(W, H, 0, shift, W, H); else cam.clearViewOffset(); }
// Mode confort : renvoie vrai tant que l'image s'éteint avant un changement de plan (la caméra ne bouge pas pendant ce temps)
function comfort(dt) {
  const key = !started ? 'titre' : dialog ? dialog.n || dialog.s : 'jeu', u = finM.uniforms; if (CF.on && CF.key !== null && key !== CF.key) CF.cut = true; CF.key = key; if (!CF.on) CF.cut = false;
  if (CF.cut) { CF.veil = Math.min(1, CF.veil + dt * 7); if (CF.veil === 1) { CF.cut = false; camReady = false; if (started) intro = 0; } } else CF.veil = Math.max(0, CF.veil - dt * 3.6);
  u.veil.value = ss(0, 1, CF.veil); return CF.cut;
}
function calmEdges(dt) { // vitesse de la caméra (déplacement et rotation) : plus elle bouge, plus les bords se calment
  const a = Math.atan2(cam.position.x - focus.x, cam.position.z - focus.z), v = Math.hypot(focus.x - CF.px, focus.z - CF.pz) / dt, w = Math.abs(wrap(a - CF.a)) / dt; CF.px = focus.x; CF.pz = focus.z; CF.a = a;
  const to = CF.on && started && !dialog && v < 30 ? clamp(v / 6.5 + w / 1.1) : 0; CF.move = lerp(CF.move, to, 1 - Math.exp(-dt * (to > CF.move ? 7 : 2.2))); finM.uniforms.calm.value = CF.move * .9; const o = (.5 + CF.move * .5).toFixed(2); if (CF.on && o !== CF.o) $('dots').style.opacity = CF.o = o;
}
let camFixe = null; // photo du décor d'un duel
function camera(dt, t) {
  if (camFixe) { const [x, z, a, h] = camFixe, y = ground(x, z) + h, T = Math.tan(14 * Math.PI / 180); cam.fov = 52; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.position.set(x, y, z); cam.lookAt(x - Math.sin(a) * 10, y - T * 10, z - Math.cos(a) * 10); cam.updateMatrixWorld(); U.uFocus.value.set(0, -99, 0); U.uFade.value = U.uTown.value = U.uHole.value = U.uCut.value.w = 0; Object.assign(finM.uniforms.fy, { value: .5 }); finM.uniforms.amt.value = .75; finM.uniforms.top.value = .3; finM.uniforms.veil.value = finM.uniforms.calm.value = 0; return; }
  if (comfort(dt)) return; const cutNow = CF.on && !camReady; const k = camReady ? 1 - Math.exp(-dt * (CF.on ? 9 : dialog ? 5 : 6.5)) : 1; manual = Math.max(0, manual - dt); if (started) intro = Math.max(0, intro - dt * .55); const port = W < H; viewShift(cutNow ? 9 : dt, port); { const gy = hy ?? hero.pos.y; CF.y = CF.y === null || !camReady ? gy : lerp(CF.y, gy, 1 - Math.exp(-dt * 3.5)); }
  let near2 = 0, side = 0; for (const o of AR ? [] : Object.values(temples)) { const q = ss(24, 6, Math.max(Math.abs(hero.pos.x - o.x) - o.hw, Math.abs(hero.pos.z - o.z) - o.hd)); if (q > near2) { near2 = q; side = o.x - hero.pos.x; } } if (CF.on) near2 = .5;
  const inside = !AR && !CF.on && Object.values(temples).some(o => Math.abs(hero.pos.x - o.x) < o.hw && Math.abs(hero.pos.z - o.z) < o.hd);
  let p = clamp(lerp(.36, .27, near2) + pitchU, .05, 1.15), d = (port ? lerp(10.4, 12, near2) : 11.5) * zoom, y = yaw; look3.set(hero.pos.x, (CF.on ? CF.y : hy ?? hero.pos.y) + lerp(1.3, 2.1, near2), hero.pos.z); if (inside) d *= .82; if (AR) [p, d, y] = camTown(p, d, y, dt); if (!port && !inside && !(AR && regAt0())) { p = Math.max(.05, p * .8); look3.y += .7; } // à l'horizontale : on regarde plus loin devant
  if (dialog) { const o = dialog.n ? dialog.n.pos : dialog.s.pos, a = Math.atan2(o.x - hero.pos.x, o.z - hero.pos.z), s1 = a + Math.PI + .95, s2 = a + Math.PI - .95; y = (dialog.n && (dialog.n.d.id === 'pippinu' || dialog.n.d.give)) || Math.abs(wrap(s1 - yaw)) < Math.abs(wrap(s2 - yaw)) ? s1 : s2; /* côté main droite, pour voir la glace */ look3.set(lerp(hero.pos.x, o.x, .56), lerp(hero.pos.y, o.y, .6) + (port ? -.02 : .75), lerp(hero.pos.z, o.z, .56)); d = port ? 6 : 4.9; p = .17; if (dialog.n && dialog.n.d.balc) { d = port ? 7.5 : 6; p = -.02; look3.y += .5; } if (AR && regAt(hero.pos.x, hero.pos.z) === 'bar') { const n = dialog.n; y = n && n.d.give ? Math.PI + .5 : 2.5; if (n && !n.d.give) d = port ? 4.6 : 4.2; p = .27; if (n && n.d.give) { look3.x += .15; look3.y += .12; } } if (dialog.n && dialog.n.car) { const T = taxi; look3.set(T.pos.x + Math.sin(T.h) * .7, T.y + (port ? .95 : 1.45), T.pos.z + Math.cos(T.h) * .7); y = T.h + (AR ? .5 : -.5); d = port ? 7 : 6; p = .13; }
    if (dialog.s && dialog.s.cam) { const [c, l] = dialog.s.cam; look3.set(...l); camP.set(...c).sub(look3); d = camP.length(); y = Math.atan2(camP.x, camP.z); p = Math.asin(camP.y / d); }
    if (dialog.s && dialog.s.view) { const w = dialog.s.view; look3.set(w.x + .4, terrain(w.x, w.z) + (port ? .9 : 1.9), w.z); y = .42; d = port ? 10.5 : 9; p = .13; } }
  if (dialog && !port && !CH.cam && !(dialog.s && (dialog.s.cam || dialog.s.view))) { d *= 1.24; look3.y += dialog.n && dialog.n.d.balc ? .5 : .2; } if (dialog && !port && dialog.s && dialog.s.view) { d *= 1.45; look3.y += .55; }
  if (CH.cam) { const [c, l] = CH.cam; look3.set(...l); camP.set(...c).sub(look3); d = camP.length(); y = Math.atan2(camP.x, camP.z); p = Math.asin(camP.y / d); }
  if (!started || intro > 0) { const e = started ? ss(0, 1, intro) : 1, a = -.42 + (CF.on ? 0 : Math.sin(t * .05) * .16); const T = temples.concordia; look3.lerp(tmpV.set(T.x + 1.5, port ? 4.3 : 4, T.z + 8), e); d = lerp(d, port ? 33 : 26, e); p = lerp(p, .15, e); y = lerp(y, y + wrap(a * -1 - y), e); }
  camP.set(look3.x + Math.sin(y) * Math.cos(p) * d, look3.y + Math.sin(p) * d, look3.z + Math.cos(y) * Math.cos(p) * d); camP.y = Math.max(camP.y, ground(camP.x, camP.z) + .7); const town = AR && !inChurch && regAt(hero.pos.x, hero.pos.z) !== 'bar'; U.uTown.value = town ? 1 : 0; if (town) streetCam(p, d, y, dt); else { slide = CUT.k = 0; U.uCut.value.w = U.uHole.value = 0; } if (riding && riding.go > 0) camP.copy(cam.position);
  cam.position.lerp(camP, k); focus.lerp(look3, camReady ? 1 - Math.exp(-dt * 9) : 1); cam.lookAt(focus); cam.updateMatrixWorld(); camReady = true; if (inCasa) casaWalls(RA_, cam); calmEdges(dt);
  U.uFocus.value.copy(started && intro < .3 ? hero.pos : tmpV.set(0, -99, 0)); U.uFade.value = started && intro < .3 && !(CH.cam || dialog && dialog.s && dialog.s.cam) ? 1 : 0;
  const f = project(dialog ? look3 : hero.pos, .9); finM.uniforms.fy.value = started ? clamp(1 - f[1] / H, .25, .75) : .46; finM.uniforms.amt.value = lerp(finM.uniforms.amt.value, CH.cam || dialog && dialog.s && dialog.s.cam ? .25 : dialog ? 1.05 : inCasa ? .35 : AR && !inChurch ? 1 - .85 * vue : 1, .1); finM.uniforms.top.value = dialog ? 1.5 : started ? lerp(.45, .95, ss(.25, .6, p)) : .25;
}
let tAcc = 0, sf = 0;
function step(dt) {
  const t = U.uT.value += dt; tAcc += dt; light(1 - Math.exp(-dt * 1.7)); moveHero(dt); if (AR) insideTown(dt); const gy = ground(hero.pos.x, hero.pos.z) + (sit ? sit.y : 0); hy = hy === null ? gy : lerp(hy, gy, 1 - Math.exp(-dt * 15)); hero.pos.y = hy; hero.g.rotation.y = hero.h; hero.g.visible = !(inCasa && dialog && dialog.s); animPerson(hero, dt, t); hero.body.scale.setScalar(riding ? .98 : 1.18); if (sit || riding) seated(hero); else hero.parts.lL.rotation.z = hero.parts.lR.rotation.z = 0; taxiStep(dt, t); movers(dt, t); iceCream(dt, t); camera(dt, t); doorsStep(dt, t); if (typing) typing.step(dt); if (started) checkZone(); if (!mapEl.hidden) drawMap();
  target = null; let bd = 9; if (!dialog && !CH.scene && !trip && !riding && started) for (const o of things()) { const d = Math.hypot(o.p.x - hero.pos.x, o.p.z - hero.pos.z); if (d < reach(o) + .25 && d + (o.c ? 1.5 : 0) < bd) { bd = d + (o.c ? 1.5 : 0); target = o; } } const lab = target ? target.w : ''; if (actB.dataset.k !== lab) { actB.dataset.k = lab; if (lab) $('actl').textContent = lab; actB.classList.toggle('in', lab === 'Entrer' || lab === 'Sortir'); actB.classList.toggle('on', !!lab); actB.tabIndex = lab ? 0 : -1; } labels(dt);
  const f = started && intro < .5 ? hero.pos : tmpV.set(temples.concordia.x + 4, 1, temples.concordia.z + 8), ex = started && intro < .5 ? 24 : 32, q = ex * 2 / 2048, sx = Math.round((f.x - (started ? Math.sin(yaw) * 5 : 0)) / q) * q, sz = Math.round((f.z - (started ? Math.cos(yaw) * 7 : 0)) / q) * q; if (sun.shadow.camera.right !== ex) { Object.assign(sun.shadow.camera, { left: -ex, right: ex, top: ex, bottom: -ex }); sun.shadow.camera.updateProjectionMatrix(); } sun.target.position.set(sx, 0, sz); sun.position.set(sx, 0, sz).addScaledVector(M.dir, 70); torch.position.set(hero.pos.x, hero.pos.y + 2, hero.pos.z); if (inCasa) { const R = ROOMS[inCasa]; torch.position.set(OX + R.c[0], 2.3, OZ + R.c[1]); torch.distance = 12; } else if (inChurch) { torch.position.set(10.6, 7.6, -99); torch.distance = 26; } else torch.distance = 9;
  for (const m of puffs) if (m.visible) { m.life -= dt * 2.2; if (m.life <= 0) m.visible = false; else { m.scale.setScalar(1 + (1 - m.life) * 1.6); m.position.y += dt * .5; m.material.opacity = m.life * .7; } }
  ping.life = Math.max(0, ping.life - dt * 1.6); ping.visible = ping.life > 0; ping.scale.setScalar(1.7 - ping.life); ping.material.opacity = ping.life;
  for (const o of flyers) { o.g.visible = !inChurch; o.f(o, t); if (AR && o.g.children[0].geometry.attributes.position.getX(2) < .5) o.g.visible = false; o.b.rotation.z = -o.a.rotation.z; } flies.visible = M.night > .5 && !inChurch; if (flies.visible) { for (let i = 0; i < 40; i++) { const z = hero.pos.z + ((i * 7.7) % 30) - 21, x = hero.pos.x + ((i * 13.3) % 24) - 12, a = t * .5 + i; flies.setMatrixAt(i, M4(x + Math.sin(a) * 1.2, terrain(x, z) + .7 + Math.sin(a * 1.7) * .5, z + Math.cos(a * .8) * 1.2, 0, 0, 0, Math.max(0.01, Math.sin(t * 2 + i * 2.1)))); } flies.instanceMatrix.needsUpdate = true; }
  for (const m of grassBands) m.visible = Math.abs(m.boundingSphere.center.z - (started ? hero.pos.z : -26)) < 74;
  if (slow > 1) { sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = (sf ^= 1) === 1; }
  if (CH.pas) CH.pas(dt, t);
  clouds.rotation.y = t * .0016; sky.position.copy(cam.position); snd.tick();
}
// Qualité adaptative : si le téléphone peine, on baisse la définition avant la fluidité
let last = 0, fr = 0, frT = 0; const loop = now => { const ms = now - last; last = now; const dt = Math.min(.05, ms / 1000 || .016); if (RIDE.on) return rideTick(dt); if (OUV.vue) { OUV.image(dt); render(); snd.tick(); return; } if (CH.duel) { CH.duel(dt); snd.tick(); return; } if (ms < 400) { fr++; frT += ms; if (fr === 50) { const a = frT / fr; fr = frT = 0; if (a > 25 && slow < 4) { slow++; if (slow === 3) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map && sun.shadow.map.dispose(); sun.shadow.map = null; } ratio = Math.max(.75, ratio * .82); resize(); } } } step(dt); render(); };
// Reprise exacte après une mise à jour de la page
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) try { hot.snapshot(() => ({ x: hero.pos.x, z: hero.pos.z, yaw, mood, started, place: AR ? 'raona' : 'valle' })); } catch {}
const boot = d => { if (d && d.started) { if (d.place === 'raona') arrive('raona'); hero.pos.set(d.x, 0, d.z); yaw = d.yaw || 0; mood = d.mood || 0; document.documentElement.dataset.mode = mood === 2 ? 'nuit' : 'jour'; setTime(); light(1); start(); intro = 0; } step(.016); render(); /* prépare aussi la vallée */ if (!started) { OUV.accueil(); OUV.image(.016); render(); } stage.classList.add('ready'); $('go').disabled = false; $('go').focus({ preventScroll: true }); if (!window.__test) renderer.setAnimationLoop(loop); };
window.nostra = { collide, assis: c => { sit = c; sit.t = 0; }, street, finM, casaIn, casaOut, casaRoom, ROOMS, OX, OZ, get room() { return inCasa; }, get CUT() { return CUT; }, get yawNow() { return yawC ?? yaw + (U.uTown.value ? slide : 0); }, GENS, readyA, cam, U, CF, setComfort, RIDE, rideTick, rideOpen, rideDraw, get riding() { return riding; }, close: closeDialog, go: p => { closeDialog(); arrive(p); }, RA_, regAt, get trip() { return trip; }, get place() { return AR ? 'raona' : 'valle'; }, get target() { return target; }, board: () => boardTaxi(taxi), scene, ICE, snd, step, render, start, hero, npcs, goats, get dialog() { return dialog; }, set(o) { sit = null; if (o.x !== undefined) hero.pos.set(o.x, 0, o.z); if (o.yaw !== undefined) yaw = o.yaw; if (o.mood !== undefined) { mood = o.mood; document.documentElement.dataset.mode = mood === 2 ? 'nuit' : 'jour'; setTime(); light(1); } if (o.pitch !== undefined) pitchU = o.pitch; intro = 0; hy = null; camReady = false; }, act, joy, renderer, things };
// ───────── L'histoire (chapitre.js) et les duels (duel.js) : ce que le jeu leur prête
const SPOTS = { tanu: [1.5, 21, .42, 2.2], ninu: [2.5, -133, -.6, 2.2] }; // photo du décor : x, z, direction, hauteur
let dtDuel = .016; const petit = () => { for (const r of [R0, RA, RB, RC, RD]) r.setSize(4, 4); }, copier = F => { F.width = canvas.width; F.height = canvas.height; F.getContext('2d').drawImage(canvas, 0, 0); };
window.nostra.SPOTS = SPOTS; window.nostra.decorT = (k, F) => decorDuel(k, F); const decorDuel = (id, F) => { const S = SPOTS[id], sauf = [hero.pos.x, hero.pos.y, hero.pos.z], m = mood, pas = CH.pas, vis = []; CH.pas = null; resize(); camFixe = S; mood = id === 'ninu' ? 1 : 0; hero.pos.set(S[0] - Math.sin(S[2]) * 5, 0, S[1] - Math.cos(S[2]) * 5); hy = null; light(1); step(.0001); for (const o of [hero, ...npcs, ...valVans]) { vis.push([o.g, o.g.visible]); o.g.visible = false; } render(); copier(F); for (const [o, v] of vis) o.visible = v; camFixe = null; mood = m; hero.pos.set(...sauf); hy = null; camReady = false; light(1); CH.pas = pas; petit(); };
const ouvrir = n => { const s = !n.d; dialog = s ? { s: n } : { n }; if (s && !n.pos) n.pos = hero.pos; stage.classList.add('talk'); dlg.hidden = false; dN.textContent = s ? n.name : n.d.name; dR.textContent = s ? n.role : n.d.role; };
const partir = (T, to) => { taxi = T; T.to = to; if (to === 'valle') valTaxi = valVans[0]; if (!riding) { riding = T; hero.h = T.h; } depart(); };
const { default: ouverture } = await import('./ouverture.js');
OUV = ouverture({ THREE, stage, C, M4, Build, rbox, rboxHi, sph, cyl, canvasTex, renderer, GENS, snd, U, finM, M, seaMat: sea.material, skyMat: sky.material, cloudMat, env: () => scene.environment, taille: () => [W, H], confort: () => CF.on, monde: dt => CHAP.D.monde(dt), lookHero: hero.o, lisse, tole, look: id => PEOPLE.find(p => p.id === id).look, ...Object.fromEntries(Object.entries({ makeTaxi, makeGoat }).map(([k, f]) => [k, (...a) => { const s = seed, q = f(...a); seed = s; return q; }])) }); // le village se construit pendant l'ouverture : on ne touche pas à la suite du hasard
window.nostra.OUV = OUV;
const { default: chapitre } = await import('./chapitre.js');
const CHAP = chapitre({ $, stage, OUV, THREE, renderer, GENS, hero, lookHero: hero.o, CH, RA_, PEOPLE, npcs, snd, musiques, line, btn, project, setFace, terrain, pathX, valley, collide, OX, OZ, ouvrir, partir, tourner: turn, bulle: (n, t) => say(n, t),
  get raona() { return AR; }, get inCasa() { return inCasa; }, get yaw() { return yaw; }, get mood() { return mood; }, get dialog() { return dialog; }, get trip() { return trip; }, get started() { return started; }, get riding() { return riding; }, get dt() { return dtDuel; }, voile: () => veilCut(), versCam: q => Math.atan2(cam.position.x - q.x, cam.position.z - q.z), port: () => W < H,
  vans: () => AR ? [RA_.taxi] : valVans, vanDe: n => (AR ? [RA_.taxi] : valVans).find(T => T.d === n), confort: () => CF.on, muet: () => $('snd').click(),
  arret() { goal = null; joy.id = null; joy.x = joy.y = joy.run = 0; joyEl.classList.remove('on', 'run'); joyEl.style.transform = knob.style.transform = ''; showMap(false); sit = null; }, finir: () => typing && typing.done(),
  fermer() { if (!dialog) return; if (dialog.n) dialog.n.wait = 1.2; if (riding && !taxi.to) leaveTaxi(); dialog = null; typing = null; CH.suite = null; dlg.hidden = true; dlg.classList.remove('suite'); stage.classList.remove('talk'); }, masquer() { dlg.hidden = true; }, regarder(n) { hero.want = Math.atan2(n.pos.x - hero.pos.x, n.pos.z - hero.pos.z); },
  figer(F) { render(); copier(F); petit(); CH.duel = dt => { dtDuel = dt; CHAP.D.dessiner(); }; }, photoMonde(F) { const pas = CH.pas; CH.pas = null; resize(); for (let i = 0; i < 8; i++) step(1 / 30); render(); copier(F); CH.pas = pas; }, reprendre() { resize(); last = performance.now(); CH.duel = null; }, decor: decorDuel, redecor(id, F) { if (id) decorDuel(id, F); },
  lancer() { start(); intro = 0; camReady = false; }, libreCam() { intro = 0; camReady = false; }, arriver(to) { arrive(to); if (to === 'raona') { boardIn(RA_.taxi); } }, placer(x, z, a) { riding = null; hero.pos.set(x, 0, z); if (a !== undefined) yaw = a; hy = null; camReady = false; }, ambiance(m) { mood = m; document.documentElement.dataset.mode = m === 2 ? 'nuit' : 'jour'; setTime(); light(1); },
  // Aragona se construit par morceaux pendant que le joueur lit la lettre
  async construire() { await readyA; if (RA_.group) return; AR = true; CH.duel = dt => CHAP.D.monde(dt); const J = buildRaona(); for (;;) { const t = performance.now(); let q; do q = J.next(); while (!q.done && performance.now() - t < 14); if (q.done) break; await new Promise(r => setTimeout(r, 0)); } RA_.group.visible = false; CH.duel = null; AR = false; } });
function boardIn(T) { taxi = T; riding = T; hero.want = null; hero.h = T.h; const p = tmpV.set(...VH_).applyMatrix4(M4(T.pos.x, T.y, T.pos.z, 0, T.h)); hero.pos.set(p.x, 0, p.z); }
boot(null); if (hot && hot.data && hot.data.started) { if (hot.data.libre) { hero.pos.set(hot.data.x, 0, hot.data.z); } start(); }

