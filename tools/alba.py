"""Photographie la terrasse de l'accueil avant l'aube puis à l'aube, pour l'écran de chargement : python3 tools/alba.py → ui/alba_{notti,matina}_{v,o}.webp
Même caméra que l'accueil, champ vertical fixe : centrée et étirée en hauteur, l'image tombe exactement sur le vrai décor."""
import base64, functools, http.server, io, os, pathlib, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start()
JS = r"""async n => { const T = await import('/vendor/three.module.min.js'), N = nostra, O = N.OUV, P = O.vue, S = O.S, nuit = n === 'notti', C = c => new T.Color(c);
  N.set({ mood: nuit ? 2 : 1 }); if (!S.userData.g) { S.userData.g = 1; S.traverse(o => { if (o.isMesh && o.material.emissiveIntensity) o.material.userData.e ??= o.material.emissiveIntensity; if (o.isMesh && o.material.envMap) o.material.userData.r ??= o.material.envMapIntensity; });
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.12, 'rgba(255,255,255,.75)'); q.addColorStop(.35, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const tx = new T.CanvasTexture(c); S.userData.lu = [];
    const lueur = (x, y, z, w, h, col, o) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, color: C(col), transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, y, z); m.userData.o = o; S.add(m); S.userData.lu.push(m); }; let k = 7; const al = (a, b) => (k = (k * 16807) % 2147483647, a + (b - a) * k / 2147483647);
    lueur(64, 150, -1120, 150, 90, '#ff5a22', .6); lueur(62, 140, -1115, 60, 34, '#ffb070', .9); // le cratère rougeoie
    for (let i = 0; i < 70; i++) { const u = al(0, 1), x = (214 + u * 150) * .52, z = -640 * .52 + u * 30 + 22, y = -34 + (4 + u * u * 12 + al(0, 6)) * .52, w = al(2.2, 4.6); lueur(x, y, z, w, w, ['#ffc070', '#ffd9a0', '#ff9f50'][i % 3], .95); if (i % 3 === 0) lueur(x, -35.5, z + 16, 1.6, 9, '#ffb060', .35); }
    for (let i = 0; i < 64; i++) { const x = i < 40 ? al(-115, 120) : al(-330, 330), w = al(3, 6.5); lueur(x, -31.5 + al(0, 1) ** 2 * 12, -478, w, w, i % 4 ? '#ffc880' : '#fff0cf', .95); if (i % 2) lueur(x, -35, -455, 2.4, 9, '#ffb060', .4); } }
  const L = []; S.traverse(o => { if (o.isLight) L.push(o); }); const v = nuit ? [[.42, '#9db6ff', [9, 13, -4]], [.16, '#5f7fd0'], [.4, '#8fb0ff'], [.62, '#ff9d4a'], [.7, '#ffa858']] : [[1.35, '#ffb692', [13, 5, -9]], [.62, '#c7b4e0'], [1.5, '#ffa877'], [.8, '#ffb478'], [.9, '#ffb880']];
  L.forEach((l, i) => { l.intensity = v[i][0]; l.color.set(v[i][1]); if (v[i][2]) l.position.set(...v[i][2]); }); S.environmentIntensity = nuit ? .03 : .14; P.mer.uniforms.uA.value = C(nuit ? '#0d1f4e' : '#6f84b8'); P.mer.uniforms.uB.value = C(nuit ? '#1a3a78' : '#c79fb0'); S.traverse(o => { if (o.isMesh && o.material.userData.e) o.material.emissiveIntensity = o.material.userData.e * (nuit ? .04 : .4); if (o.isMesh && o.material.userData.r) o.material.envMapIntensity = o.material.userData.r * (nuit ? .1 : .5); }); P.nuages.visible = !nuit; P.oiseaux.forEach(o => { o.visible = false; });
  for (const m of S.userData.lu) m.material.opacity = m.userData.o * (nuit ? 1 : .34);
  const fin = () => S.traverse(o => { if (o.isMesh && o.material.type === 'MeshBasicMaterial' && !S.userData.lu.includes(o)) { const g = o.geometry.type; if (g === 'BufferGeometry' && o.geometry.attributes.position.count === 3) o.visible = false; else if (o.geometry.attributes.position.count > 60 && o.material.transparent && !o.isInstancedMesh) o.material.color.set(nuit ? '#2c2b52' : '#d9b4b4'); else if (o.isInstancedMesh) o.material.opacity = nuit ? .22 : .5; } });
  P.t = 0; for (let i = 0; i < 4; i++) { O.image(.05); fin(); N.render(); } fin(); N.render(); const V = new T.Vector3(66, 146, -1140).project(O.cam); return [document.getElementById('c').toDataURL('image/png'), V.x * O.cam.aspect * 50, 50 - V.y * 50]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for k, w, h in (('v', 1050, 1400), ('o', 1800, 820)):
        g = b.new_page(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True); g.on('pageerror', lambda e: print(e)); g.add_init_script('window.__test=1'); g.goto(f'http://127.0.0.1:{s.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000)
        for n in ('notti', 'matina'): d, x, y = g.evaluate(JS, n); f = ROOT / f'ui/alba_{n}_{k}.webp'; im = Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB'); im.save(f, quality=80); print(f.name, im.size, f.stat().st_size // 1024, 'Ko ; cratère à', round(x, 1), 'cqh du centre,', round(y, 1), 'cqh du haut')
        g.close()
    b.close()
