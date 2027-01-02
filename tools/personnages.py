"""Prépare les formes des personnages : personnages/vallee.bin et personnages/aragona.bin.
À relancer après tout changement dans personnages.js ou dans un `look` de game.js, puis changer CACHE dans sw.js.
Le jeu tourne une fois dans un navigateur, dit quels personnages il demande, et leurs formes sont calculées puis rangées."""
import base64, functools, gzip, http.server, os, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
PACK = """([a,b])=>{const u=new Uint8Array(nostra.GENS.pack(nostra.GENS.wanted.slice(a,b)));let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    g = b.new_page(viewport={'width': 390, 'height': 844}); g.on('pageerror', lambda e: print('ERREUR', e)); g.add_init_script('window.__test=1;window.__direct=1;window.__bake=1')
    g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=300000)
    g.evaluate("void nostra.GENS.makePerson({...nostra.hero.o,pack:null})")  # le héros sans sac à dos (chambre et avion de l'ouverture), que ce passage direct ne voit pas
    # Les doublons (Giusy est dans chaque van) ne sont rangés qu'une fois
    uniq = "(()=>{const w=nostra.GENS.wanted,s=new Set();for(let i=0;i<w.length;){const k=JSON.stringify(w[i]);s.has(k)?w.splice(i,1):(s.add(k),i++)}return w.length})()"
    n = g.evaluate(uniq); g.evaluate("nostra.start();nostra.go('raona')"); m = g.evaluate(uniq)
    (ROOT / 'personnages').mkdir(exist_ok=True)
    for name, r in (('vallee', [0, n]), ('aragona', [n, m])):
        raw = base64.b64decode(g.evaluate(PACK, r)); z = gzip.compress(raw, 9, mtime=0); (ROOT / 'personnages' / f'{name}.bin').write_bytes(z); print(name, r[1] - r[0], 'personnages', len(raw) // 1024, 'Ko ->', len(z) // 1024, 'Ko')
    b.close()
