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
    ("O.essai('terrasse');" + F(3), "accueil : terrasse sicilienne en carreaux, citronniers, mer, Etna au fond ; hirondelles, bateau de pêche ; sur le muret, une photo encadrée et une clé"),
    ("O.essai('chambre');" + F(2), "vue par une fenêtre, un jour de pluie, dans une ville du nord"),
    ("O.vue.versCaisse();" + F(3.4), "une vieille caisse en bois fermée, sur un bureau, une étiquette « Nonna » sur le couvercle"),
    ("O.vue.ouvrir();" + F(5.4), "la caisse ouverte vue de dessus : casquette, foulard plié, boîte en fer, toupie, cafetière, photo encadrée, deux clés et une étiquette, sur un linge à dentelle"),
    ("O.vue.versPhoto();" + F(4), "la photo ancienne d'un couple, dans un petit cadre de bois"),
    ("O.vue.versCles();" + F(3.6), "une grande et une petite clé nouées par un fil rouge à une étiquette qui porte une adresse"),
    ("O.vue.cle();" + F(3.4), "un garçon devant la fenêtre qui regarde une vieille clé dans sa main"),
    ("O.vue.valise();" + F(2.6), "une valise ouverte sur un lit, vêtements, guide de Sicile et la petite photo encadrée dedans"),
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
T = lambda n: f'for(let i=0;i<{round(n * 20)};i++)N.step(.05);'
SV = "C.CH.passe=true;C.CH.scene=true;st.classList.add('passe');"
RAONA = [ # les scènes d'Aragona (raona.js), jouées dans le vrai village
    ("go(-34,-9);C.CH.scene=true;C.RN.vent();window.V0=1;" , "", ""), # lancement du vent, pas de photo
    (T(1.1), "des feuilles manuscrites s'envolent d'un cahier, un garçon surpris, une vieille dame assise", "x"),
    (T(1), "les feuilles montent au-dessus des toits", "x"),
    (T(3) + "C.CH.scene=false;C.CH.cam=null;E.vent=true;E.pages={};go(35.6,-86.2,-.5);" + T(1), "une page lumineuse, par terre, sur une terrasse carrelée face à la campagne", "x"),
    ("go(-.9,-107.4,.1);" + T(1), "une page lumineuse dans une rue en escalier", "x"),
    ("go(-4.4,76.4,.8);" + T(1), "une page lumineuse sur une petite place, près de la statue d'un mineur", "x"),
    (SV + "window.S=C.RN.monter();Object.assign(S,{mode:'boit',t:0});S.fM.visible=S.fR.visible=S.fC.visible=false;C.RN.cadre('place');" + T(1), "autrefois : une fontaine qui coule devant une église, une jeune femme boit, un jeune homme écrit sur une chaise, un enfant regarde", "x"),
    ("S.mode='ecrit';C.RN.cadre('ecrit');" + T(1), "un jeune homme à casquette écrit dans un cahier, assis", "x"),
    ("S.mode='boit';S.t=2.4;C.RN.cadre('boit');" + T(.3), "une jeune femme boit de l'eau dans ses mains", "x"),
    ("S.mode='fleur';S.fM.visible=true;S.gi.h=Math.PI+1.75;C.RN.cadre('deux');" + T(1), "il cache une fleur, elle se retourne", "x"),
    ("S.fM.visible=false;S.fR.visible=true;C.RN.cadre('fleur');" + T(1), "une fleur posée au bord de la fontaine", "x"),
    ("S.fR.visible=false;S.fC.visible=true;S.mode='rit';S.gi.h=-.5;C.RN.cadre('cheveux');" + T(1), "la jeune femme porte la fleur dans ses cheveux", "x"),
    ("S.mode='part';S.gi.pos.set(17.3,3,-67.3);S.gi.h=1.3;S.gi.va=()=>1.5;S.fr.pos.set(15.3,3,-67.6);S.fr.h=1.5;S.fr.va=()=>2.2;C.RN.cadre('part');" + T(1), "elle s'en va, il la suit avec son cahier", "x"),
    ("C.RN.demonter();C.CH.passe=C.CH.scene=false;C.CH.cam=null;st.classList.remove('passe');go(.45,-26.6);E.pip=2;C.CH.cam=C.npc('pippina').d.vue[port];C.CH.scene=true;N.hero.want=-2.1;C.RN.glisser(.12);" + T(2.6), "une femme à son balcon descend un panier au bout d'une corde", "x"),
    ("C.CH.scene=false;C.CH.cam=null;go(11.2,-103.1);N.hero.h=2.6;C.CH.cam=C.npc('angilu').d.vue[port];C.CH.scene=true;" + T(1), "un garçon parle à un curé, dans une église", "x"),
    ("go(13.45,-104.5);N.hero.h=2.26;C.RN.geste=1;N.RA_.mine.visible=true;C.CH.cam=port?[[14.4,4.9,-100.6],[14,4.05,-104.9]]:[[14.4,5.4,-99.6],[14,4,-104.9]];" + T(1), "il regarde des cierges allumés", "x"),
]
_V = "const s=C.VL.SV,X=9.1,Z=-161.4;"
VALLI = [ # la Vallée (valli.js) : l'arrivée, le rendez-vous sous l'olivier, puis quelques endroits de jeu
    *[(f"C.CH.sansHeros=true;C.CH.passe=false;{{const v=C.VL.VUES[{i}][port];C.CH.cam=[v[1],v[3]];N.set({{mood:0}})}}" + "for(let i=0;i<4;i++)N.step(1/30);", t) for i, t in enumerate(('un temple grec en partie écroulé, au bord de la mer', 'un temple grec presque intact', 'quatre colonnes d’angle avec un morceau de fronton'))],
    *[("{" + ("C.CH.sansHeros=false;C.CH.passe=true;N.set({x:7,z:-158,mood:1});C.VL.monter();" if m == 'attend' and c == 'seul' else '') + _V + ex + f"s.mode='{m}';C.CH.cam=C.VL.PL()['{c}'][port];N.set({{}});for(let i=0;i<25;i++)N.step(1/30)}}", t) for m, c, ex, t in (
        ('attend', 'seul', '', 'autrefois, un jeune homme attend assis sur une pierre, sous un vieil olivier, une fleur à la main'), ('attend', 'attend', '', 'le même, de près ; un cahier posé à côté de lui'), ('voit', 'vient', 's.gi.pos.set(-.2,0,-166.6);s.gi.h=.9;s.gi.va=()=>1.35;', 'une jeune femme arrive de loin, il la voit'),
        ('offre', 'offre', 's.gi.va=null;s.fr.pos.x=X-.95;s.fr.pos.z=Z-.1;s.fr.h=-1.9;s.gi.pos.x=X-2;s.gi.pos.z=Z-.5;s.gi.h=1.22;', 'il lui offre la fleur'), ('livre', 'livre', '', 'il lui donne le cahier ; elle a la fleur dans les cheveux'), ('cle', 'cle', '', 'il lui tend une clé'), ('deux', 'deux', '', 'ils sont assis côte à côte, le cahier entre eux'))],
    *[(f"C.VL.SV&&C.VL.SV.G.removeFromParent();C.CH.passe=false;C.CH.sansHeros=false;C.CH.cam=null;N.set({{x:{x},z:{z},yaw:{a},mood:{m}}});for(let i=0;i<20;i++)N.step(1/30);", t) for x, z, a, m, t in ((-9, 78.5, .9, 0, 'une dame près d’un autel de pierre, un panier de fleurs, un temple'), (-10, 34, 1.3, 0, 'une petite fille fait voler un cerf-volant devant une muraille antique'), (-8, 19, 1.2, 0, 'un chevrier, ses chèvres, un abreuvoir, du foin'), (-22.6, -15, .1, 0, 'un pêcheur derrière un temple, tabouret, seau, canne'), (-6, -50, .9, 0, 'un chantier de fouilles archéologiques'), (7.6, -104, -.6, 0, 'un jeune homme attend à un arrêt de bus, avec une valise'), (17, -103, -1, 0, 'une dame cueille des olives : échelle, filet, cagettes'), (3, -116, .7, 0, 'un marchand de glaces et sa charrette'), (8.5, -116, -.5, 0, 'un géant de pierre couché, en morceaux'), (4.5, -157, -1, 0, 'un vieux monsieur sous un énorme olivier'))],
]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME") or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for sens, (w, h) in {'v': (430, 860), 'h': (1000, 480)}.items():
        g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1.5); g.on('pageerror', lambda e: print('ERREUR', e)); g.add_init_script('window.__test=1'); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000)
        g.evaluate("window.O=nostra.OUV;for(const c of ['.title','.top'])document.querySelector(c).style.display='none';Promise.all(['700 60px Caveat','54px \"Lilita One\"','800 24px \"Baloo 2\"'].map(f=>document.fonts.load(f)))"); g.wait_for_timeout(1500)
        for i, (geste, _) in enumerate([] if '--raona' in sys.argv or '--valli' in sys.argv else PLANS, 1): g.evaluate('void 0;' + geste + 'nostra.render()'); g.screenshot(path=str(OUT / f'{i:02d}{sens}.jpg'), type='jpeg', quality=88)
        g.close()
        g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1.5); g.on('pageerror', lambda e: print('ERREUR', e)); g.add_init_script('window.__test=1;window.__direct=1')
        if '--valli' in sys.argv:
            g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.evaluate("window.N=nostra;window.C=N.CHAP;window.port=innerWidth<innerHeight?0:1;N.start();C.E.libre=true"); g.add_style_tag(content='#stage>:not(#c){visibility:hidden!important}')
            for i, (geste, _) in enumerate(VALLI): g.evaluate('void 0;' + geste + 'N.render()'); g.screenshot(path=str(OUT / f'v{i:02d}{sens}.jpg'), type='jpeg', quality=88)
            g.close(); continue
        g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000)
        g.evaluate("nostra.readyA.then(()=>{window.N=nostra;window.C=N.CHAP;window.E=C.E;window.st=document.getElementById('stage');window.port=innerWidth<innerHeight?0:1;N.start();N.go('raona');E.etape='pars';E.st={tia:1};C.placer();window.go=(x,z,a)=>{N.hero.want=null;C.RN.geste=0;N.set({x,z,yaw:a??N.yawNow})}})"); g.wait_for_timeout(500); g.add_style_tag(content='#stage>:not(#c){visibility:hidden!important}')
        for i, (geste, _, photo) in enumerate(RAONA):
            g.evaluate('void 0;' + geste + 'N.render()')
            if i == 0: g.wait_for_timeout(650)
            if photo: g.screenshot(path=str(OUT / f'r{i:02d}{sens}.jpg'), type='jpeg', quality=88)
        g.close()
    b.close()
if '--attendu' in sys.argv:
    for i, (_, t) in enumerate(PLANS, 1): print(f'{i:02d}', t)
    for i, (_, t) in enumerate(VALLI): print(f'v{i:02d}', t)
    for i, (_, t, x) in enumerate(RAONA): x and print(f'r{i:02d}', t)
print('regard :', 2 * len(PLANS), 'photos dans', OUT)
