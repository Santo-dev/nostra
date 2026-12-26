// Le plateau 3D du duel : personnages en temps réel devant une photo du vrai décor, plus un calque de dessins (projectiles, étincelles, pétales).
// Il utilise le moteur du jeu (R3), pour ne garder qu'un seul contexte 3D en mémoire sur le téléphone.
import objets from './objets.js';
import carreaux from './carreaux.js';
const lerp = (a, b, t) => a + (b - a) * t;
// Même cadrage que les images de décor : distance, hauteur, plongée
export const VUES = { duel: { d: 4.7, h: 2.2 }, via: { d: 6, h: 2.9 } }, TILT = Math.tan(14 * Math.PI / 180);
const MOODS = { jour: { dir: [-.52, .74, .56], sun: '#fff0d2', si: 3.7, sky: '#a9d2ff', gr: '#d8b070', hi: .8, env: .34, ex: .82 }, soir: { dir: [-.7, .42, .4], sun: '#ffbf98', si: 3.2, sky: '#d9bcd0', gr: '#c9805c', hi: 1.25, env: .4, ex: .92 } };

export default function plateau({ THREE, R3, fabrique, allures, calque, calme }) {
  const { makePerson, animPerson, setFace } = fabrique, V3 = THREE.Vector3;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, .3, 40), sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight();
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 22 }); scene.add(sun, sun.target, hemi);
  { const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 v=normalize(d);gl_FragColor=vec4(mix(vec3(.62,.5,.34),vec3(.62,.8,1.),smoothstep(-.1,.25,v.y)),1.);}' }))); scene.environment = new THREE.PMREMGenerator(R3).fromScene(e, .03).texture; }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .34, color: '#4a2a18' })); sol.receiveShadow = true; scene.add(sol);
  // Touffes d'herbe au premier plan, qui bougent avec le vent
  const herbe = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: '#b9b54a', roughness: 1, side: THREE.DoubleSide }), G = new THREE.ConeGeometry(.022, .5, 4).translate(0, .25, 0); for (let i = 0; i < 9; i++) { const t = new THREE.Group(), a = i * 2.4; t.position.set((i % 2 ? 1 : -1) * (2.9 + (i * .37 % 1) * .8), 0, -1.2 - (i * .53 % 1) * 5); for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(G, m); b.rotation.set(Math.sin(a + k) * .4, 0, Math.cos(a * 2 + k * 1.7) * .5); b.scale.setScalar(.55 + (k * .31 % 1) * .6); b.castShadow = true; t.add(b); } t.a = a; herbe.add(t); } scene.add(herbe); }
  const forme = objets(THREE), mur = carreaux(THREE, scene, cam), signes = {};
  // Signe au-dessus d'une tête : un objet de céramique qui flotte et tourne doucement
  const signe = (id, n) => { if (signes[id]) { scene.remove(signes[id].m); delete signes[id]; } if (n) { const m = forme(n), g = new THREE.Group(); g.add(m); scene.add(g); signes[id] = { m: g, n, k: 1, t: 0 }; } }, eveil = id => { if (signes[id]) signes[id].t = 1; };
  const objet = (n, k) => { const m = forme(n), g = new THREE.Group(); m.scale.multiplyScalar(k); g.add(m); scene.add(g); return { g, m, fin: () => scene.remove(g) }; };
  let ex = .82; const mood = n => { const m = MOODS[n]; sun.color.set(m.sun); sun.intensity = m.si; sun.position.set(...m.dir).normalize().multiplyScalar(10); sun.target.position.set(0, .5, -.5); hemi.color.set(m.sky); hemi.groundColor.set(m.gr); hemi.intensity = m.hi; scene.environmentIntensity = m.env; ex = m.ex; }; mood('jour');
  const RT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene();
  const fin = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending, uniforms: { t0: { value: RT.texture }, ex: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D t0;uniform float ex;vec3 tm(vec3 x){x*=ex;vec3 a=x*(2.2*x+.12),b=x*(1.95*x+.62)+.1;return clamp(a/b*1.02,0.,1.);}
    void main(){vec4 s=texture2D(t0,v);vec3 r=tm(s.rgb/max(s.a,.001));float l=dot(r,vec3(.3,.59,.11));r=mix(vec3(l),r,1.16);r=mix(r,r*r*(3.-2.*r),.22);r=pow(clamp(r,0.,1.),vec3(1./2.2));gl_FragColor=vec4(r*s.a,s.a);}` });
  { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fin); q.frustumCulled = false; qs.add(q); }

  let W = 0, H = 0, D = 1, KM = 1.6, vue = 'duel'; const P = {}, g2 = calque.getContext('2d');
  // toile : seulement le calque de dessins (dans le monde) ; size : aussi le moteur (en duel)
  function toile(w, h) { W = w; H = h; D = Math.min(2, devicePixelRatio || 1); const a = w * D | 0, b = h * D | 0; if (calque.width !== a || calque.height !== b) { calque.width = a; calque.height = b; } frame(); }
  function size(w, h) { toile(w, h); const k = Math.min(D, KM); R3.setPixelRatio(1); R3.setSize(w * k | 0, h * k | 0, false); RT.setSize(w * k | 0, h * k | 0); }
  function frame() { const v = VUES[vue]; cam.aspect = W / H; decaler(); cam.position.set(0, v.h, v.d); cam.lookAt(0, v.h - TILT * 10, v.d - 10); cam.updateMatrixWorld(); }
  // À l'horizontale, les personnages glissent vers la gauche : l'interface est à droite. Jamais pendant que le mur de faïence couvre l'écran
  let dec = 0; const decaler = (v = dec) => { dec = v; if (dec) cam.setViewOffset(W, H, W * .2 * dec, -H * .1 * dec, W, H); else { cam.clearViewOffset(); cam.updateProjectionMatrix(); } };
  // x, z : place ; h : direction ; fx : décalages d'animation ajoutés par-dessus la pose
  const acteur = id => { if (P[id]) return P[id]; const p = makePerson(allures[id]); p.id = id; p.x = p.z = 0; p.fx = { x: 0, y: 0, z: 0, rx: 0, rz: 0, ry: 0, s: 0, arm: 0, sq: 1 }; p.g.visible = false; scene.add(p.g); return P[id] = p; };
  const poser = (v, liste) => { vue = v; frame(); sol.position.y = v === 'duel' ? -.06 : 0; for (const k of Object.keys(signes)) signe(k, null); for (const k in P) P[k].g.visible = false; for (const [id, x, z, h] of liste) { const p = acteur(id); Object.assign(p, { x, z, h, speed: 0 }); Object.assign(p.fx, { x: 0, y: 0, z: 0, rx: 0, rz: 0, ry: 0, s: 0, arm: 0, sq: 1 }); p.g.visible = true; setFace(p, 'neutre'); } };
  const tmp = new V3(), ou = (id, h = 1) => { const p = P[id]; tmp.set(p.g.position.x, p.g.position.y + h * 1.18 * (p.o.scale || 1), p.g.position.z).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };
  const place = (x, y, z) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };

  // ── Animations pilotées par le temps
  const sin2 = t => t > 0 ? Math.sin(Math.min(1, t) * Math.PI) : 0; let T = 0, gel = 0, tw = []; const doux = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  const anim = (s, f, e = doux) => new Promise(ok => { f(0); tw.push({ t: 0, s, f, e, ok }); });
  const wait = s => new Promise(ok => tw.push({ t: 0, s, f() {}, e: x => x, ok }));

  // ── Dessins : étincelles, pétales, mots qui volent
  let LF = '"Lilita One"', LI = '#2b1d2e', LB = '#1f4fa8'; const police = k => { const m = LF.match(/^(.*?)(".*)$/); return `${m[1] || '400 '}${k}px ${m[2]},sans-serif`; };
  const parts = [], shows = new Set(), img = {}; const sprite = (n, svg) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); img[n] = i; };
  const add = o => { if (parts.length < 260) parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, life: 1, s: 6, r: 0, vr: 0, c: '#fff', k: 'o' }, o)); };
  const burst = (x, y, n, cols, v = 260, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (.35 + Math.random() * .75); add({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * .25, g: 520, life: .45 + Math.random() * .5, s: 3 + Math.random() * 6, r: a, vr: 9 * (Math.random() - .5), c: cols[i % cols.length], k: i % 3 ? 'o' : 'e', ...o }); } };
  const show = f => { shows.add(f); return () => shows.delete(f); };
  let braise = false, vent = 0, petales = false;
  const ambiance = dt => { vent -= dt; if (vent < 0 && !calme()) { vent = braise ? .09 : .55; if (braise) add({ x: Math.random() * W, y: H * .75, vx: 20 * (Math.random() - .3), vy: -60 - Math.random() * 70, life: 2.6, s: 2 + Math.random() * 3, c: Math.random() < .5 ? '#ff7a4a' : '#ffd0b0', amb: 1 }); else add({ x: -10, y: H * (.12 + Math.random() * .4), vx: 38 + Math.random() * 34, vy: 12 + Math.random() * 14, life: 11, s: 5 + Math.random() * 3, r: Math.random() * 6, vr: 1.6, c: ['#f4a3b4', '#fff', '#e96a86'][Math.random() * 3 | 0], k: 'p', amb: 1 }); } };
  const dess = (g, p) => { const a = Math.min(1, (1 - p.t / p.life) * 2.5); g.globalAlpha = a; g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.r);
    if (p.k === 'o') { g.beginPath(); g.arc(0, 0, p.s, 0, 7); g.fill(); } else if (p.k === 'e') { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? p.s * .45 : p.s * 1.7; g.lineTo(Math.cos(i * .785) * r, Math.sin(i * .785) * r); } g.fill(); } else if (p.k === 'p') { g.scale(1, .5 + .4 * Math.sin(p.t * 3 + p.s)); g.beginPath(); g.ellipse(0, 0, p.s, p.s * .6, 0, 0, 7); g.fill(); } else if (p.k === 'c') { g.scale(1, Math.sin(p.t * 9 + p.s)); g.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2); } else if (p.k === 't') { g.font = police(p.s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = p.s * .24; g.lineJoin = 'round'; g.strokeStyle = p.b || LI; g.strokeText(p.txt, 0, 0); g.fillText(p.txt, 0, 0); } g.restore(); g.globalAlpha = 1; };
  const mot = (g, s, x, y, k, c = '#fff', b = LB, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.font = police(k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = k * .3; g.strokeStyle = LI; g.strokeText(s, 0, k * .05); g.lineWidth = k * .18; g.strokeStyle = b; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
  const dessin = (g, n, x, y, s, r = 0) => { const i = img[n]; if (!i || !i.complete) return; g.save(); g.translate(x, y); g.rotate(r); g.drawImage(i, -s / 2, -s / 2, s, s); g.restore(); };

  function step(dt) { // dt déjà borné
    if (gel > 0) { gel -= dt; dt *= .04; } T += dt;
    for (const w of tw.slice()) { w.t += dt; const u = Math.min(1, w.t / w.s); w.f(w.e(u)); if (u === 1) { tw.splice(tw.indexOf(w), 1); w.ok(); } }
    for (const k in P) { const p = P[k]; if (!p.g.visible) continue; const f = p.fx, sh = f.s ? Math.sin(T * 62 + p.beat) * f.s : 0; animPerson(p, dt, T); p.g.position.set(p.x + f.x + sh, f.y, p.z + f.z); p.g.rotation.y = p.h + f.ry; p.body.rotation.x += f.rx; p.body.rotation.z += f.rz; const b = 1.18 * (p.o.scale || 1); p.body.scale.set(b * (2 - f.sq), b * f.sq, b * (2 - f.sq)); if (f.arm) { p.parts.aR.rotation.x = lerp(p.parts.aR.rotation.x, -2.9, f.arm); if (!p.o.stick) p.parts.aL.rotation.x = lerp(p.parts.aL.rotation.x, -2.6, f.arm * (f.two || 0)); } }
    for (const k in signes) { const s = signes[k], p = P[k], e = 1.18 * (p.o.scale || 1), b = s.n === 'bang'; s.t = Math.max(0, s.t - dt * .9); const kk = (b ? .52 : .6) * (1 + .75 * sin2(s.t)); s.m.position.set(p.g.position.x, p.g.position.y + 1.5 * e + (b ? .34 : .3) * (1 + .5 * sin2(s.t)) + Math.sin(T * 2.4 + p.x) * .045, p.g.position.z); s.m.scale.setScalar(kk); s.m.rotation.set(b ? 0 : .16, b ? Math.sin(T * 1.6) * .55 : T * .8, b ? Math.sin(T * 2.1) * .07 : 0); }
    mur.step(dt);  herbe.visible = vue === 'duel'; const v = calme() ? .02 : .09; for (const t of herbe.children) t.rotation.set(Math.sin(T * 1.7 + t.a) * v, 0, Math.sin(T * 1.3 + t.a * 2) * v);
    if (petales) ambiance(dt); for (let i = parts.length; i--;) { const p = parts[i]; p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.t > p.life || p.x > W + 30) parts.splice(i, 1); }
  }
  function draw() { fin.uniforms.ex.value = ex; R3.setClearColor(0, 0); R3.setRenderTarget(RT); R3.clear(); R3.render(scene, cam); R3.setRenderTarget(null); R3.clear(); R3.render(qs, qc); dessins(); }
  function dessins() { g2.setTransform(D, 0, 0, D, 0, 0); g2.clearRect(0, 0, W, H); for (const f of shows) f(g2, W, H, T); for (const p of parts) dess(g2, p); }
  // Téléphone trop lent : on baisse la finesse, un cran à la fois
  const leger = () => { if (KM > .85) { KM = KM > 1.2 ? 1.1 : .8; sun.shadow.mapSize.set(512, 512); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } size(W, H); } };
  const proj = v => { tmp.copy(v).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };
  return { size, toile, dessins, decaler, get vide() { return !parts.length && !shows.size && !tw.length; }, libere: () => { RT.setSize(4, 4); }, forme, leger, mur, signe, eveil, objet, proj, V3, lettres: (f, i, b) => { LF = f; LI = i; LB = b; }, step, draw, acteur, poser, ou, place, anim, wait, burst, add, show, mot, dessin, sprite, setFace, mood, P, stop: s => { gel = s; }, braise: b => { braise = b; }, petales: b => { petales = b; }, talk: (id, s) => { P[id].talk = s; }, vider: () => { parts.length = 0; }, get W() { return W; }, get H() { return H; } };
}
