"""U Vocabbulariu : aucune fiche ne déborde, dans toutes les tailles d'écran ; rangement, fiches, voisins, entraînement, fermé pendant un duel ; trois grandes photos en mémoire au plus.
python3 tests/paroli.py [dossier pour les images]"""
import functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; O = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
if O: O.mkdir(parents=True, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def handle_one_request(self):
        try: super().handle_one_request()
        except (BrokenPipeError, ConnectionResetError): self.close_connection = True
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
TAILLES = {'iphone': (390, 844), 'petit': (360, 640), 'mini': (320, 568), 'couche': (844, 390), 'couche-petit': (667, 375), 'ordi': (1280, 800)}
MOTS = 'suli mari hiuri arvulu tia occhi pensu aspettu beddru matri stiddra petra casa chiavi acqua cori manu nomu strata pani luci duci jornu amuri ventu crapa porta celu luna notti terra aliva vuci focu figliu'.split()
PARTIE = {'v': 1, 'E': {'etape': 'calo', 'st': {k: 1 + i % 5 for i, k in enumerate(MOTS)}, 's': 42, 'won': {'nzulu': True, 'carmela': True}, 'valli': 1, 'vent': True, 'pages': {'l1': 1}, 'lues': {}, 'vus': {}, 'rec': {}, 'miss': [], 'rad': True, 'vuValli': 1}, 'lieu': 'valle', 'x': 0, 'z': 30, 'yaw': 0, 'mood': 0}
MESURE = r"""async()=>{const o=[],C=nostra.CHAP.voc;C.ouvrir('casa');await new Promise(r=>setTimeout(r,400));const A=[...document.querySelectorAll('.cz-sch')];if(A.length!==35)o.push('fiches : '+A.length);for(const a of A){const k=a.dataset.k,F=a.querySelector('.cz-foglia').getBoundingClientRect(),t=a.querySelector('.cz-testu'),b=a.querySelector('.cz-foglia>.cz-gb').getBoundingClientRect(),f=a.querySelector('figure').getBoundingClientRect(),n=a.querySelector('.cz-nomu').getBoundingClientRect(),T=t.getBoundingClientRect();
if(b.bottom>F.bottom||T.bottom>F.bottom||n.bottom>T.top+2&&n.right>T.left+2)o.push(k+' sort de la carte');if(f.height<60)o.push(k+' photo '+Math.round(f.height));for(const q of a.querySelectorAll('p,b,span,button'))if(q.offsetWidth&&q.getBoundingClientRect().right>F.right-8)o.push(k+' trop large : '+q.textContent.slice(0,20));if(t.scrollHeight-t.clientHeight>T.height*1.2)o.push(k+' trop à défiler')}
const g=document.querySelectorAll('.cz-sch figure img[src]').length;if(g>3)o.push('photos chargées : '+g);const vide=document.querySelector('#cz').textContent.match(/undefined|\[\[|\{\w|null/);if(vide)o.push('texte : '+vide[0]);C.fermer();return o}"""
mal = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__('os').environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    g = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True); g.on('pageerror', lambda e: mal.append('erreur : ' + str(e))); g.on('response', lambda r: r.status >= 400 and '/voix/' not in r.url and mal.append('introuvable : ' + r.url))
    g.add_init_script("window.__test=1;if(!localStorage.getItem('nostra-ch1'))localStorage.setItem('nostra-ch1'," + json.dumps(json.dumps(PARTIE)) + ")"); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.click('#go'); g.wait_for_function("nostra.place==='valle'&&!nostra.CHAP.CH.scene", timeout=60000); g.evaluate('for(let i=0;i<40;i++)nostra.step(1/30)'); g.wait_for_timeout(400)
    n = 0
    def foto(q, dt=350):
        global n
        if O: g.wait_for_timeout(dt); n += 1; g.screenshot(path=str(O / f'{q}.png'))
    for t, (w, h) in TAILLES.items():
        g.set_viewport_size({'width': w, 'height': h}); g.wait_for_timeout(300); foto(f'{t}-0jeu')
        r = g.evaluate(MESURE); print(t, w, h, r or 'rien ne déborde'); mal += [f'{t} {q}' for q in r]
        if O:
            g.evaluate("nostra.render()"); g.click('#pv'); foto(f'{t}-1liste'); g.click('#cz [data-z=fermer]')
            for k in ('casa', 'beddru', 'strata'): g.evaluate('k=>nostra.CHAP.voc.ouvrir(k)', k); foto(f'{t}-2{k}', 700); g.evaluate('nostra.CHAP.voc.fermer()')
    g.set_viewport_size({'width': 390, 'height': 844}); g.wait_for_timeout(300)
    g.click('#pv'); assert g.evaluate("nostra.CHAP.CH.scene&&nostra.CHAP.voc.ouvert"), 'ouverture'
    g.click('[data-o=littra]'); L = g.evaluate("[...document.querySelectorAll('.cz-ma')].map(e=>e.dataset.k)"); print('de A à Z :', L[:4], '…', L[-1]); mal += [] if L[0] == 'acqua' and len(L) == 35 else ['ordre alphabétique']; foto('az')
    g.click('.cz-ma[data-k=mari]'); g.wait_for_timeout(300); g.click('.cz-sch:not([inert]) .cz-vicinu'); foto('voisin'); g.click('[data-z=zittu]'); g.click('.cz-sch:not([inert]) [data-z=fonti]'); foto('source')
    g.evaluate("nostra.CHAP.voc.ouvrir('hiuri')"); g.wait_for_timeout(300); g.click('.cz-sch:not([inert]) button.cz-ail'); foto('ailleurs'); g.click('[data-z=zittu]')
    avant = g.evaluate("nostra.CHAP.E.st.beddru"); g.evaluate("nostra.CHAP.voc.ouvrir('beddru')"); g.wait_for_timeout(300); g.click('.cz-sch:not([inert]) [data-z=prova]'); foto('entrainement1'); g.click('.cz-car:text-is("beau")'); g.click('[data-z=dopupruva]'); g.click('.cz-car:text-is("bonu")'); foto('entrainement2'); g.click('[data-z=dopupruva]')
    for c in 'beddu': g.click(f'[data-t={c}]')
    g.click('[data-z=valida]'); mal += [] if 'ailleurs' in g.inner_text('.cz-esitu') else ['« beddu » refusé']; foto('entrainement3'); g.click('[data-z=dopupruva]')
    for c in 'beddra': g.click(f'[data-t={c}]')
    g.click('[data-z=valida]'); g.click('[data-z=dopupruva]'); g.click('.cz-car:text-is("beddru")'); g.click('[data-z=dopupruva]'); foto('entrainement4')
    r = g.evaluate("[nostra.CHAP.E.st.beddru,nostra.CHAP.E.ripassu.beddru,JSON.parse(localStorage.getItem('nostra-ch1')).E.ripassu.beddru]"); print('révision :', r); mal += [] if r == [avant, 4, 4] else ['révision']
    g.click('#cz [data-z=fermer]'); g.wait_for_timeout(200); mal += [] if not g.evaluate("nostra.CHAP.CH.scene") else ['le jeu ne reprend pas']
    g.click('#pl'); g.wait_for_timeout(300); foto('cahier'); mal += ['la liste est encore dans le cahier'] if 'I me paroli' in g.inner_text('#jeu') else []; g.click('#jeu .pan .gb'); g.wait_for_timeout(200)
    g.evaluate("void nostra.CHAP.D.duel('calo')"); g.wait_for_function("nostra.CHAP.D.scene", timeout=60000); mal += ['ouvert pendant un duel'] if g.evaluate("nostra.CHAP.voc.ouvrir('casa')||nostra.CHAP.voc.ouvrir()") else []; print('pendant un duel : fermé')
    b.close()
assert not mal, mal
print('U Vocabbulariu : tout est bon')
