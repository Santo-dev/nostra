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
    c = b.new_context(viewport={'width': 390, 'height': 844}); g = c.new_page(); g.add_init_script('window.__test=1'); g.goto(URL); g.wait_for_selector('#stage.ready', timeout=120000)
    g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); srv.shutdown(); srv.server_close(); c.set_offline(True)
    g.reload(); g.wait_for_selector('#stage.ready', timeout=120000); print('hors connexion : ok', g.evaluate("[...document.fonts].filter(f=>f.status==='loaded').length"), 'polices'); b.close()
assert not errors, errors
print('tout est bon')
