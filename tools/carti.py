"""Photographie les cartes siciliennes en volume : python3 tools/carti.py → ui/carta_*.webp et ui/mazzu.webp (l'éventail de Zu Ninu)"""
import base64, functools, http.server, io, os, pathlib, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start()
CARTI = ['coppe', 'bastoni', 'spade', 'denari', 'sette', 'dos']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(); g.goto(f'http://127.0.0.1:{s.server_port}/tools/carti/page.html'); g.wait_for_function('window.ok')
    def photo(nom, l, w, h, o, large):
        d = g.evaluate('a => rendu(...a)', [l, w, h, o]); im = Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA'); im = im.crop(im.getbbox()); k = large / im.width; im.resize((large, round(im.height * k)), Image.LANCZOS).save(ROOT / f'ui/{nom}.webp', quality=88)
    for n in CARTI: photo('carta_' + n, [[n, 0, 0, 0, -.05, .1, 0]], 900, 1360, {'d': 5}, 400)
    photo('mazzu', [[n, (i - 2) * .7, -.13 * (i - 2) ** 2 * .62, -.2 * i, -.14, .06, -(i - 2) * .19] for i, n in enumerate(['sette', 'bastoni', 'spade', 'denari', 'coppe'])], 2000, 1125, {'d': 7, 'y': -.14}, 1100)
    b.close()
