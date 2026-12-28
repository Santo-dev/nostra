"""Ronde de contrôle : une photo tous les 3 mètres environ, dans quatre directions, partout où l'on marche, rangées en planches par zone.
python3 tests/ronde.py [dossier] [zones séparées par des virgules]      ex. : python3 tests/ronde.py /tmp/ronde roma,piazza
Chaque vignette porte sa position (x, z) et sa direction. À faire regarder par quelqu'un qui n'a pas construit la zone."""
import base64, functools, http.server, io, pathlib, sys, threading
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ronde'); OUT.mkdir(parents=True, exist_ok=True); SEULES = sys.argv[2].split(',') if len(sys.argv) > 2 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
PAS, W, H, COL = 3, 360, 300, 8
# points où l'on peut se tenir, un par case de 3 m, avec le nom de la zone
POINTS = r"""([lieu,pas])=>{const n=nostra,R=[];if(lieu==='valle'){pas*=2;const Z=[[36,'valle-1-junon'],[9,'valle-2-muraille'],[-50,'valle-3-concorde'],[-106,'valle-4-hercule'],[-138,'valle-5-geants'],[-999,'valle-6-dioscures']];for(let z=87;z>-186;z-=pas)for(let x=-24;x<=25;x+=pas){const p={x,z};n.collide(p,.32);if(Math.hypot(p.x-x,p.z-z)<1)R.push([Z.find(q=>z>q[0])[1],p.x,p.z])}return R}
for(let x=-66;x<44;x+=pas/2)for(let z=-122;z<72;z+=pas/2){if(!n.street(x,z))continue;const k=n.regAt(x,z);if(!k)continue;const p={x,z};n.collide(p,.32);if(Math.hypot(p.x-x,p.z-z)>.05)continue;if(R.some(q=>q[0]===k&&Math.hypot(q[1]-x,q[2]-z)<pas*.95))continue;R.push([k,x,z])}return R}"""
PHOTO = r"""([x,z,yaw])=>{const n=nostra;n.set({x,z,yaw});for(let i=0;i<3;i++)n.step(1/30);n.render();return document.getElementById('c').toDataURL('image/jpeg',.8)}"""
def planche(zone, vues):
    for n in range(0, len(vues), 48):
        lot = vues[n:n + 48]; im = Image.new('RGB', (COL * W, -(-len(lot) // COL) * H)); d = ImageDraw.Draw(im)
        for i, (x, z, a, data) in enumerate(lot):
            q = Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).resize((W, H)); X, Y = i % COL * W, i // COL * H; im.paste(q, (X, Y)); d.rectangle((X, Y, X + 118, Y + 14), fill='black'); d.text((X + 3, Y + 1), f'{x:.1f} {z:.1f} {a}', fill='white')
        im.save(OUT / f'{zone}-{n // 48 + 1}.jpg', quality=82)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME") or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for lieu in ('raona', 'valle'):
        if SEULES and not any(s.startswith('valle') == (lieu == 'valle') for s in SEULES): continue
        g = b.new_page(viewport={'width': W, 'height': H}); g.on('pageerror', lambda e: print('ERREUR', e)); g.add_init_script('window.__test=1;window.__direct=1'); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.evaluate(f"nostra.readyA.then(()=>{{nostra.start();nostra.go('{lieu}')}})"); g.wait_for_timeout(300)
        zones = {}
        for k, x, z in g.evaluate(POINTS, [lieu, PAS]): zones.setdefault(k, []).append((x, z))
        for k, pts in zones.items():
            if SEULES and k not in SEULES: continue
            vues = [(x, z, nom, g.evaluate(PHOTO, [x, z, a])) for x, z in pts for nom, a in (('N', 0), ('O', 1.571), ('S', 3.142), ('E', -1.571))]; planche(k, vues); print(k, len(pts), 'points', len(vues), 'photos', flush=True)
        g.close()
    b.close()
