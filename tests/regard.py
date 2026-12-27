"""Regard neuf : photographie chaque plan de l'ouverture, SANS légende, pour les faire regarder par quelqu'un (un agent neuf) qui ne sait pas ce qu'on a voulu dessiner.
python3 tests/regard.py [dossier]
1. L'agent reçoit seulement le dossier d'images. Pour chacune : ce qu'il reconnaît, ce qu'il n'arrive pas à nommer, ce qui ne ressemble pas à la réalité (forme, proportions, matière), ce qui flotte, se traverse ou est coupé.
2. On compare ses réponses à ATTENDU, ci-dessous, qu'il ne voit jamais. Un objet important non reconnu, ou reconnu pour autre chose, est un défaut : on le refait d'après une vraie photo, puis on repasse.
Une nouvelle scène = une ligne de plus dans PLANS."""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/regard'); OUT.mkdir(parents=True, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
F = lambda n: f'for(let i=0;i<{round(n * 20)};i++)O.image(.05);'
PLANS = [ # (geste, ce que l'image est censée montrer)
    ("O.essai('terrasse');" + F(3), "accueil : terrasse sicilienne en carreaux, citronniers, mer, Etna au fond"),
    ("O.essai('chambre');" + F(2), "vue par une fenêtre, un jour de pluie, dans une ville du nord"),
    ("O.vue.versBureau();" + F(3.2), "un bureau en bois vu de dessus : enveloppe par avion, lampe, tasse, biscuits, crayons, livres, lunettes"),
    ("O.vue.sort=.01;O.vue.versLettre();" + F(3.4), "la même enveloppe ouverte : une lettre avec une adresse, une vieille clé"),
    ("O.vue.cle();" + F(3.4), "un garçon devant la fenêtre qui regarde une vieille clé dans sa main"),
    ("O.vue.photo();" + F(3), "au mur, une vieille photo encadrée d'un couple d'autrefois"),
    ("O.vue.valise();" + F(2.6), "une valise ouverte sur un lit, vêtements et guide de Sicile dedans"),
    ("O.vue.ferme=.01;" + F(1.2), "la valise fermée"),
    ("O.essai('avion');" + F(2), "à bord d'un avion : hublot, l'aile dehors"),
    (F(6), "le garçon assis côté hublot, rangées de sièges, tablette"),
    ("O.essai('ile');" + F(5), "la Sicile vue du ciel, l'Etna, le bout de l'Italie derrière, l'aile et le réacteur de l'avion"),
    ("O.essai('taxi');" + F(5), "un taxi noir de face, conduit par une femme au foulard, un garçon à côté avec un gâteau de mariage ; cagettes d'agrumes sur le toit ; campagne sicilienne"),
    ("O.vue.lance('scooter');O.vue.cadre('route');" + F(3.6), "un scooter arrive en face ; au bord de la route, un marchand de poisson et son triporteur"),
    (F(3) + "O.vue.lance('rosa');O.vue.cadre('double');" + F(6.6), "une petite voiture ancienne vert d'eau, conduite par une vieille dame, double le taxi"),
    (F(6) + "O.vue.cadre('chevre');O.vue.chevres=0;O.vue.baisse=true;" + F(.6) + "O.vue.v=0;" + F(2), "le taxi arrêté, une chèvre debout sur le capot renifle le gâteau"),
    ("O.vue.saute=O.vue.chevres;O.vue.cadre('toit');O.vue.v=1;" + F(3.4), "la chèvre est sur le toit et mange le bouquet ; un berger court derrière"),
    ("O.vue.arrivee();" + F(5), "le taxi, de dos, arrive devant Aragona, village en terrasses sur une colline"),
    ("O.essai('porte');" + F(4), "un garçon, une vieille clé à la main, devant une porte à rideau de fils"),
    ("O.vue.pres();O.vue.ecart=O.vue.ecartV=1;" + F(.6), "de près : la clé approche d'une vieille serrure de laiton"),
    ("O.vue.entre=1;" + F(1.5), "la main tient la clé enfoncée dans la serrure"),
    ("O.vue.cranV=3.14;O.vue.lueurV=.3;O.vue.essor=0;" + F(1.2), "la clé a tourné, une lumière d'or jaillit de la serrure"),
    ("O.vue.recule();O.vue.lueurV=1;" + F(3), "la porte entière, bordée de lumière"),
    ("O.vue.dedans();O.vue.ouvreV=1;" + F(1.6), "vu de l'intérieur, sombre : la porte s'ouvre, le soleil entre"),
    ("O.vue.ecartV=1;" + F(3), "le garçon sur le seuil, dans la lumière"),
]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME") or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for sens, (w, h) in {'v': (430, 860), 'h': (1000, 480)}.items():
        g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1.5); g.on('pageerror', lambda e: print('ERREUR', e)); g.add_init_script('window.__test=1'); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000)
        g.evaluate("window.O=nostra.OUV;for(const c of ['.title','.top'])document.querySelector(c).style.display='none';Promise.all(['700 60px Caveat','54px \"Lilita One\"','800 24px \"Baloo 2\"'].map(f=>document.fonts.load(f)))"); g.wait_for_timeout(1500)
        for i, (geste, _) in enumerate(PLANS, 1): g.evaluate('void 0;' + geste + 'nostra.render()'); g.screenshot(path=str(OUT / f'{i:02d}{sens}.jpg'), type='jpeg', quality=88)
        g.close()
    b.close()
if '--attendu' in sys.argv:
    for i, (_, t) in enumerate(PLANS, 1): print(f'{i:02d}', t)
print('regard :', 2 * len(PLANS), 'photos dans', OUT)
