"""Vérifie que le jeu démarre, marche hors connexion, et qu'aucun dialogue ne demande de défiler."""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/'
DIALOGS = """()=>{const n=nostra,D=document.getElementById('dlg'),bad=[];let count=0;n.start();n.set({x:0,z:80});n.go('raona');
const chk=w=>{count++;const r=D.getBoundingClientRect();if(D.scrollHeight>D.clientHeight+1||r.top<0)bad.push(w)};
for(const q of [...n.npcs,...n.RA_.npcs]){n.close();n.act({n:q,p:q.pos});D.click();chk(q.d.id);const k=D.querySelectorAll('.ch:not(.bye)').length;for(let i=0;i<k;i++){D.querySelectorAll('.ch')[i].click();D.click();chk(q.d.id+i)}}n.close();return {count,bad}}"""
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for w, h in [(390, 844), (375, 620), (844, 390), (667, 320)]:
        c = b.new_context(viewport={'width': w, 'height': h}); g = c.new_page(); g.on('pageerror', lambda e: errors.append(str(e))); g.add_init_script('window.__test=1')
        g.goto(URL); g.wait_for_selector('#stage.ready', timeout=120000); g.add_style_tag(content='*{animation:none!important;transition:none!important}'); r = g.evaluate(DIALOGS); print(w, h, r); errors += r['bad']; assert r['count'] > 60; c.close()
    # Mode confort : éteint au départ, puis la vue ne doit jamais tourner seule, et le choix est retenu
    c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); g = c.new_page(); g.on('pageerror', lambda e: errors.append(str(e))); g.add_init_script('window.__test=1')
    g.goto(URL); g.wait_for_selector('#stage.ready', timeout=120000); assert not g.evaluate('nostra.CF.on'); g.click('#go'); g.click('#cf'); g.wait_for_timeout(700); g.screenshot(path='/tmp/nostra-confort.png')
    turn = "(()=>{const n=nostra,A=()=>{const e=n.cam.matrixWorld.elements;return Math.atan2(e[8],e[10])};n.set({x:3,z:20,yaw:.5});for(let i=0;i<30;i++)n.step(1/60);const a=A();for(let i=0;i<120;i++){n.joy.x=.8;n.joy.y=-.6;n.step(1/60)}n.joy.x=n.joy.y=0;return Math.abs(A()-a)*57.3})()"
    r = g.evaluate(turn); g.reload(); g.wait_for_selector('#stage.ready', timeout=120000); keep = g.evaluate('nostra.CF.on'); print('mode confort : rotation', round(r, 2), 'retenu', keep)
    if r > .5 or not keep: errors.append('mode confort')
    c.close()
    # Écran d'accueil de l'iPhone : fenêtre (w, h) face à l'écran réel de 402 x 874, encoche de `top` ; la page doit faire `want` de haut
    for app, w, h, top, want in [(True, 402, 812, 62, 874), (True, 402, 874, 62, 874), (True, 874, 402, 0, 402), (True, 402, 812, 0, 812), (False, 402, 740, 0, 740)]:
        c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': 402, 'height': 874}, has_touch=True, is_mobile=True); g = c.new_page()
        g.add_init_script("window.__test=1;Object.defineProperty(screen,'width',{get:()=>402});Object.defineProperty(screen,'height',{get:()=>874});" + ("Object.defineProperty(navigator,'standalone',{get:()=>true})" if app else ''))
        c.new_cdp_session(g).send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': top, 'bottom': 34 if top else 0}})
        g.goto(URL); g.wait_for_selector('#stage.ready', timeout=120000); g.wait_for_timeout(1500)
        r = g.evaluate("[document.getElementById('stage').offsetHeight,document.getElementById('c').getBoundingClientRect().bottom,document.documentElement.offsetHeight,scrollY]"); print('plein écran', app, w, h, r)
        if r != [want, want, want, 0]: errors.append(f'plein écran {app} {w}x{h} : {r}')
        c.close()
    c = b.new_context(viewport={'width': 390, 'height': 844}); g = c.new_page(); g.add_init_script('window.__test=1'); g.goto(URL); g.wait_for_selector('#stage.ready', timeout=120000)
    g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); srv.shutdown(); srv.server_close(); c.set_offline(True)
    g.reload(); g.wait_for_selector('#stage.ready', timeout=120000); print('hors connexion : ok', g.evaluate("[...document.fonts].filter(f=>f.status==='loaded').length"), 'polices'); b.close()
assert not errors, errors
print('tout est bon')
