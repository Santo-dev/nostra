"""Photographie un objet d'objets.js en icône d'interface : python3 tools/icone.py livre → ui/livre.webp"""
import base64, functools, http.server, io, pathlib, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; NOM = sys.argv[1]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start()
JS = """async nom => { const T = await import('/vendor/three.module.min.js'), F = (await import('/objets.js')).default(T), o = (typeof F === 'function' ? F(nom) : F[nom]()), r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(768, 768); r.toneMapping = T.NoToneMapping; const sc = new T.Scene(), c = new T.PerspectiveCamera(24, 1, .1, 20); c.position.set(0, .1, 3.15); c.lookAt(0, 0, 0); o.rotation.set(.06, .5, -.03); const g = new T.Group(); g.add(o); sc.add(g, new T.HemisphereLight('#fff6e6', '#b98a6a', 2.1)); const d = new T.DirectionalLight('#fff', 2.4); d.position.set(-1.5, 2.5, 3); sc.add(d); r.render(sc, c); return r.domElement.toDataURL('image/png'); }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME") or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(); g.goto(f'http://127.0.0.1:{s.server_port}/ui/livre.webp'); d = g.evaluate(JS, NOM); b.close()
im = Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA'); x = im.getbbox(); im = im.crop(x); k = 330 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); o = Image.new('RGBA', (384, 384)); o.paste(im, ((384 - im.width) // 2, (384 - im.height) // 2)); o.save(ROOT / f'ui/{NOM}.webp', quality=88)
