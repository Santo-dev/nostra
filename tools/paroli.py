"""Les photos de U Vocabbulariu, prises dans le vrai jeu 3D : foto/ et foto/nica/. À relancer quand un décor ou un personnage change.
python3 tools/paroli.py [mots…]      ex. : python3 tools/paroli.py strata casa
Chaque photo est décrite dans tools/paroli/fotografii.js (lieu, heure, cadrage, objets ajoutés devant l'appareil). Changer CACHE dans sw.js ensuite."""
import functools, http.server, pathlib, sys, tempfile, threading, time
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = pathlib.Path(tempfile.mkdtemp()); SEL = sys.argv[1:]
ICI = ROOT / 'tools' / 'paroli'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, p):
        return str(ICI / p.split('?')[0].split('/')[-1]) if p.startswith('/_r2/') else super().translate_path(p)
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(lieu):
        g = b.new_page(viewport={'width': 960, 'height': 720}, device_scale_factor=1, has_touch=True, is_mobile=True); g.on('pageerror', lambda e: print('ERREUR', e)); g.on('console', lambda m: m.type == 'log' and m.text.startswith('##') and print(m.text))
        g.add_init_script('window.__test=1;' + ('' if lieu == 'ouv' else 'window.__direct=1')); g.goto(f'http://127.0.0.1:{s.server_port}/'); g.wait_for_selector('#stage.ready', timeout=240000)
        if lieu == 'raona': g.evaluate("nostra.readyA.then(()=>{window.N=nostra;window.C=N.CHAP;window.E=C.E;N.start();N.go('raona');E.etape='pars';E.st={tia:1};C.placer()})")
        elif lieu == 'ouv': g.evaluate("window.N=nostra;window.C=N.CHAP;window.E=C.E;Promise.all(['700 60px Caveat','54px \"Lilita One\"','800 24px \"Baloo 2\"'].map(f=>document.fonts.load(f)))")
        else: g.evaluate("window.N=nostra;window.C=N.CHAP;window.E=C.E;N.start();E.libre=true")
        g.wait_for_timeout(600); g.add_style_tag(content='#stage>:not(#c){visibility:hidden!important}')
        g.evaluate("import('/_r2/fotografii.js').then(m=>{window.R2=m.default(nostra)})"); g.wait_for_function('window.R2'); return g
    pages = {}
    tous = None
    for lieu in ('valle', 'raona', 'ouv'):
        g = None
        if tous is None:
            g = pages['valle'] = page('valle'); tous = g.evaluate('R2.liste()')
        noms = [n for n, l in tous if l == lieu and n != 'sfondo' and (not SEL or n in SEL)]
        if not noms: continue
        g = pages.get(lieu) or page(lieu)
        for n in noms:
            t = time.time()
            try: 
                g.evaluate('n=>R2.prendre(n)', n); g.screenshot(path=str(OUT / f'{n}.png'))
            except Exception as e: print('RATE', n, str(e)[:300]); continue
            g.evaluate('R2.ranger()'); print(n, round(time.time() - t, 1), 's', flush=True)
        g.close(); pages.pop(lieu, None)
    b.close()
X = {'notti': .85, 'mari': .75, 'hiuri': .9, 'aspettu': .55, 'pensu': .6, 'cori': .45, 'luna': .3, 'manu': .6, 'ventu': .62, 'amuri': .25, 'suli': .3, 'chiavi': .7, 'celu': .75, 'matri': .35, 'casa': .3, 'crapa': .35, 'figliu': .55, 'pani': .5, 'terra': .5, 'vuci': .5, 'porta': .6, 'tia': .5, 'petra': .4} # où couper la vignette carrée, de gauche (0) à droite (1)
for f in sorted(OUT.glob('*.png')):
    a = Image.open(f).convert('RGB'); k = f.stem; (ROOT / 'foto' / 'nica').mkdir(parents=True, exist_ok=True)
    a.resize((840, 630), Image.LANCZOS).save(ROOT / 'foto' / f'{k}.webp', quality=82, method=6); x = int((a.width - 720) * X.get(k, .5)); a.crop((x, 0, x + 720, 720)).resize((264, 264), Image.LANCZOS).save(ROOT / 'foto' / 'nica' / f'{k}.webp', quality=80, method=6)
