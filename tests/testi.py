"""Les textes : rien n'est écrit en dur dans le code, aucune clé ne manque, toutes les langues se valent, et on peut changer de langue en pleine partie.
python3 tests/testi.py           tout (environ deux minutes)
python3 tests/testi.py --vite    seulement le contrôle des fichiers, sans navigateur (il faut node)"""
import functools, http.server, json, os, pathlib, re, subprocess, sys, threading
ROOT = pathlib.Path(__file__).resolve().parent.parent; err = []
OUTILS = {'sw.js', 'parole.js'}  # parole.js : seulement les noms des langues
CODE = [f for f in sorted(ROOT.glob('*.js')) if f.name not in OUTILS]
lis = lambda p: json.loads(subprocess.run(['node', '--input-type=module', '-e', f"console.log(JSON.stringify((await import({json.dumps(p.as_uri())})).default))"], capture_output=True, text=True, check=True).stdout)
FR, AG = lis(ROOT / 'testi/fr.js'), lis(ROOT / 'scn/agrigentu.js')

# ── 1. Aucune phrase dans le code. On lit les chaînes de caractères, sans les commentaires
def chaines(s):
    """Toutes les chaînes d'un fichier JavaScript, morceaux de modèles `…${…}…` compris, avec leur ligne"""
    out, i, n, pile, avant = [], 0, len(s), [], ''
    def modele(i):
        d = i
        while i < n:
            if s[i] == '\\': i += 2; continue
            if s[i] == '`': out.append((d, s[d:i])); return i + 1, False
            if s.startswith('${', i): out.append((d, s[d:i])); return i + 2, True
            i += 1
        return i, False
    while i < n:
        c = s[i]
        if s.startswith('//', i): i = s.find('\n', i); i = n if i < 0 else i; continue
        if s.startswith('/*', i): i = s.find('*/', i) + 2; continue
        if c in '\'"':
            j = i + 1
            while s[j] != c: j += 2 if s[j] == '\\' else 1
            out.append((i, s[i + 1:j])); i = j + 1; avant = c; continue
        if c == '`':
            i, ouvre = modele(i + 1); avant = '`'
            if ouvre: pile.append(0); avant = '{'
            continue
        if c == '/' and (avant in '(,=:[!&|?{};+-*%~^<>' or re.search(r'(return|typeof|case)\s*$', s[max(0, i - 8):i])):
            j, cl = i + 1, False
            while s[j] != '/' or cl:
                if s[j] == '\\': j += 1
                elif s[j] == '[': cl = True
                elif s[j] == ']': cl = False
                j += 1
            i = j + 1; avant = '/'; continue
        if pile and c == '{': pile[-1] += 1
        elif pile and c == '}':
            if pile[-1] == 0:
                pile.pop(); i, ouvre = modele(i + 1); avant = '`'
                if ouvre: pile.append(0); avant = '{'
                continue
            pile[-1] -= 1
        if not c.isspace(): avant = c if not (c.isalnum() or c in '_$') else 'a'
        i += 1
    return out
# Ce qui a le droit de rester : les vraies enseignes et plaques de rue (elles sont en italien, dans la réalité aussi), et les messages pour les développeurs
ENSEIGNES = {'pétra', 'àrbulu', 'àrvulu', 'tali’a', 'Padre Pio', 'Via Francesco Crispi', 'Francesco Crispi', 'Via Vittoria Colonna', 'Via Indipendenza', 'Via Roma', 'Piazza Umberto I', 'Via Andrea Costa', 'Via Luciano Manara', 'LA LOUVIÈRE', 'AI MINATORI', 'partiti da Aragona', 'per le miniere del Belgio', 'Valle dei Templi', 'di Sicilia', 'A U R O R A', 'SAGRA DELLA SALSICCIA', 'G E L A T E R I A   ·   W I N E   B A R', 'Aragona', 'Nonna', 'Raona', 'Via', 'Via Vittoria Colonna<br>Aragona<small>'} # et quatre mots anciens ou adresses de dictionnaire (paroli.js)
DEV = {'oui choix', 'mots mazzu', 'blé', 'écart trop grand', 'plus de nouvelles', 'fichier incomplet', 'fichier '}
FRANCAIS = r"[éèêëàâùûôîïçœ’…«»]|\b(le|la|les|une|des|du|est|tu|je|il|elle|ton|ta|tes|mon|ma|que|qui|pour|avec|dans|sur|sous|pas|et|vous|nous|cette|ce|ces|merci|bravo|bonjour|oui|encore|plus|mot|mots|jouer|parler|passer|retour|continuer|voix|cahier|langue)\b"
def propre(t): # on retire les balises, les styles et le reste du code pour ne garder que ce qu'un joueur lirait
    t = re.sub(r'(alt|title|aria-label)="([^"]*)"', r'> \2 <', t); t = re.sub(r'<[^<>]*(>|$)', ' ', t); return re.sub(r'^[^<>]*>', ' ', t) if '>' in t and '<' not in t else t
def texte(t):
    if t in ENSEIGNES or t in DEV or re.search(r'#include|gl_|vec\d|texture2D|uniform |smoothstep|rgba?\(|[;{}]|\.js|px |: mélodie', t) and not re.search(r'\{\w+(:[^}|]+)?\|', t): return None
    if t in FR or t in AG or re.fullmatch(r'[a-z0-9_./#\-]+', t) or t[:1] == '.': return None
    p = propre(t).strip()
    if p in ENSEIGNES or not re.search('[A-Za-zÀ-ÿ]{2}', p): return None
    mots = re.findall(r'[A-Za-zÀ-ÿ’]+', p)
    if re.search(FRANCAIS, p if len(mots) > 1 or re.search('[À-ÿ’…«»]', p) or p[:1].isupper() else '', re.I) or len(mots) > 2 and p[:1].isupper() or re.search(r'[a-zà-ÿ] ?[!?…]$', p): return p
for f in CODE:
    s = f.read_text()
    for i, t in chaines(s):
        avant = s[max(0, i - 24):i]
        if re.search(r'(TX|SC|import|from|replace|test|match|load|check)\s*\(?$', avant) or re.search(r"(from|import) $", avant) or f.name in ('airs.js', 'moteur.js', 'culline.js') or f.name == 'oreille.js' and t.startswith(' c'): continue
        p = texte(t)
        if p: err.append(f'{f.name}:{s.count(chr(10), 0, i) + 1} : texte écrit dans le code : « {p[:80]} »')
# la page elle-même : hors du titre et de la description, aucun texte
h = re.sub(r'<!--.*?-->|<(script|style|svg|title)\b.*?</\1>|<meta[^>]*>', ' ', (ROOT / 'index.html').read_text(), flags=re.S)
for m in re.findall(r'>([^<>]+)<', h) + re.findall(r'(?:aria-label|alt|title|placeholder)="([^"]+)"', h):
    if re.search('[A-Za-zÀ-ÿ]{2}', m) and m.strip() not in ('Nostra',): err.append(f'index.html : texte écrit dans la page : « {m.strip()[:80]} »')
print('code :', len(CODE), 'fichiers,', len(err), 'textes oubliés')

# ── 2. Les clés : chacune existe, et aucune ne dort
utiles = {'TX': set(), 'SC': set()}; pref = {'TX': set(), 'SC': set()}; n0 = len(err)
for f in CODE:
    s = f.read_text()
    for a, k in re.findall(r"\b(TX|SC)\('([^']+)'(?=[,)])", s): utiles[a].add(k)
    for k in re.findall(r"etichetta\([^,]+, (?:[^'()]*\? )?'([^']+)'(?: : '([^']+)')?", s): utiles['TX'] |= {q for q in k if q}
    for a, k in re.findall(r"\b(TX|SC|SCsi)\('([^']+\.)' \+", s) + [(a, k) for a, k in re.findall(r"\b(TX|SC)\(`([a-z]+\.)", s)]: pref[a[:2]].add(k)
    utiles['TX'] |= set(re.findall(r"dataset\.tx = '([^']+)'", s))
p = (ROOT / 'index.html').read_text(); utiles['TX'] |= set(re.findall(r'data-txl?="([^"]+)"', p)); utiles['SC'] |= set(re.findall(r'data-sc="([^"]+)"', p))
for a, D, nom in (('TX', FR, 'testi/fr.js'), ('SC', AG, 'scn/agrigentu.js')):
    for k in sorted(utiles[a] - set(D)): err.append(f'{nom} : clé manquante : {k}')
    for k in sorted(set(D) - utiles[a]):
        if not k.startswith(tuple(pref[a])): err.append(f'{nom} : clé qui ne sert plus : {k}')
mots = re.findall(r"'(\w+)'", re.search(r'export const K = \[(.*?)\]', (ROOT / 'cahier.js').read_text())[1])
for k in mots:
    for q in ('mot', 'phrase', 'pieges', 'formes'): err += [f'scn/agrigentu.js : il manque {q}.{k}'] if f'{q}.{k}' not in AG else []
    for q in ('mot', 'phrase', 'sens'): err += [f'testi/fr.js : il manque {q}.{k}'] if f'{q}.{k}' not in FR else []
    if AG[f'phrase.{k}'].count('_') != 1: err.append(f'phrase.{k} : il faut exactement un trou « _ »')
    if AG[f'mot.{k}'] in AG[f'pieges.{k}'] or len(set(AG[f'pieges.{k}'])) != 3: err.append(f'pieges.{k} : trois pièges différents, sans la bonne réponse')
    if len(set(FR[f'sens.{k}'])) != 3 or FR[f'phrase.{k}'] in FR[f'sens.{k}']: err.append(f'sens.{k} : trois mauvais sens différents, sans le bon')
print('clés :', len(FR), 'dans la langue du joueur,', len(AG), 'en sicilien,', len(err) - n0, 'problèmes')

# ── 3. Chaque langue prête a les mêmes clés, les mêmes cases à remplir, les mêmes balises que le modèle
def forme(v):
    v = '\n'.join(v) if isinstance(v, list) else v
    return {'cases': sorted(set(re.findall(r'\[\[(\w+)', v)) - {'io', 'nome'}), 'mots du cahier': sorted(re.findall(r'\{(\w+)[:|}]', v)), 'étoile': v[:1] == '*', 'balises': sorted(re.findall(r'</?\w+', v)), 'trou': v.count('_')}
def verifie(nom, D):
    global err
    for k, v in D.items():
        for t in (v if isinstance(v, list) else [v]):
            if not isinstance(t, str) or not t.strip(): err.append(f'{nom} : {k} est vide')
            for c in re.findall(r'\[\[io:([^\]]*)\]\]', t): err += [] if c.count('|') == 2 else [f'{nom} : {k} : [[io:…]] attend trois formes : homme|femme|neutre']
            if t.count('[[') != t.count(']]') or t.count('{') != t.count('}'): err.append(f'{nom} : {k} : accolades ou crochets mal fermés')
            for m in re.findall(r'\{(\w+)[:|}]', t): err += [] if m in mots else [f'{nom} : {k} : « {m} » n’est pas un mot du cahier']
src = (ROOT / 'parole.js').read_text(); pretes = lambda b: re.findall(r"(\w+): \{[^\n]*?pronta: true", re.search(b + r' = \{(.*?)\};?\n(?:\}|//|export)', src, re.S)[1])
L, P = pretes('LINGUE'), pretes('PARLATI'); verifie('testi/fr.js', FR); verifie('scn/agrigentu.js', AG)
for dossier, codes, modele in (('testi', L, FR), ('scn', P, AG)):
    for c in codes:
        D = lis(ROOT / dossier / f'{c}.js'); nom = f'{dossier}/{c}.js'
        if D == modele: continue
        verifie(nom, D); facultatif = ('autres.', 'ordres.', 'italien.', 'bleu.')
        err += [f'{nom} : clé manquante : {k}' for k in modele if k not in D and not k.startswith(facultatif)] + [f'{nom} : clé inconnue : {k}' for k in D if k not in modele and not k.startswith(facultatif)]
        for k in D:
            if k in modele and not k.startswith(facultatif):
                a, b = forme(modele[k]), forme(D[k]); err += [f'{nom} : {k} : {q} différents du modèle ({a[q]} / {b[q]})' for q in a if a[q] != b[q]]
att = (ROOT / 'testi/attesa.js').read_text()
for c in L + P: err += [] if re.search(rf'\b{c}: ', att) else [f'testi/attesa.js : il manque la ligne {c}']
sw = (ROOT / 'sw.js').read_text()
for f in ['parole.js', 'testi/attesa.js', *(f'testi/{c}.js' for c in L), *(f'scn/{c}.js' for c in P)]: err += [] if f"'{f}'" in sw else [f'sw.js : il manque {f}, le jeu ne marcherait pas hors connexion']
print('langues prêtes :', *L, '; siciliens prêts :', *P)
if err: print(*err, sep='\n')
if '--vite' in sys.argv: sys.exit(bool(err))

# ── 4. Dans le vrai jeu : une langue et un sicilien inventés, où chaque texte porte une marque. Tout ce qui s'affiche sans marque est un texte oublié
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
TEMOIN = r"""window.__vus=new Map();(()=>{const note=(t,ou)=>{t=(t||'').trim();if(t&&!__vus.has(t))__vus.set(t,ou)},voir=n=>{if(n.nodeType===3)return n.parentElement&&!/^(SCRIPT|STYLE|TITLE)$/.test(n.parentElement.tagName)&&note(n.textContent,n.parentElement.id||n.parentElement.className||n.parentElement.tagName);if(n.nodeType!==1)return;for(const a of['aria-label','title','alt'])if(n.hasAttribute(a))note(n.getAttribute(a),a);n.childNodes.forEach(voir)};
new MutationObserver(l=>l.forEach(m=>{if(m.type==='childList')m.addedNodes.forEach(voir);else voir(m.target)})).observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','alt']})})();"""
INVENTE = r"""async()=>{const P=nostra.parole,bout=(t,a,b)=>t.split(/(<[^>]+>)/).map(q=>!q.trim()||q[0]==='<'?q:q[0]==='*'?'*'+a+q.slice(1)+b:a+q+b).join(''),m=(D,a,b)=>Object.fromEntries(Object.entries(D).map(([k,v])=>[k,/^(formes|italien|bleu|ordres|autres)\./.test(k)?v:Array.isArray(v)?v.map(t=>bout(t,a,b)):bout(v,a,b)]));
 const fr=(await import('/testi/fr.js')).default,ag=(await import('/scn/agrigentu.js')).default;P.prova('xx',m(fr,'⟦','⟧'),null);P.prova('yy',null,m(ag,'⟪','⟫'));await P.lingua('xx');await P.parlata('yy')}"""
import importlib.util, types
t = (ROOT / 'tests/chapitre.py').read_text(); ch = types.ModuleType('ch'); exec(compile(t[t.index('PILOTE = '):t.index('with sync_playwright()')], 'chapitre', 'exec'), ch.__dict__)
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
with sync_playwright() as p:
    def page(w=390, h=844, init='window.__test=1;window.__vite=1;'):
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=ARGS); g = b.new_page(viewport={'width': w, 'height': h}); g.on('pageerror', lambda e: err.append('erreur : ' + str(e))); g.add_init_script(init + TEMOIN); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); return b, g
    # a. toute l'histoire, avec la voix simulée, dans la langue inventée
    b, g = page(init='window.__test=1;window.__vite=1;' + ch.VOIX); g.evaluate(INVENTE); g.evaluate('__vus.clear()'); g.click('#go'); g.evaluate(ch.PILOTE); r = g.evaluate(ch.JOUE.replace("s.w==='Allumer'", "s.w===nostra.parole.TX('geste.allume')").replace("s.w==='Ramasser'", "s.w===nostra.parole.TX('geste.ramasse')"))
    if r['L'][-1] != 'fin': err.append(f"langue inventée : l'histoire s'arrête à {r['L'][-3:]}")
    g.evaluate("(()=>{const n=nostra;n.CHAP.E.libre=true;n.close();for(const q of [...n.npcs,...n.RA_.npcs]){n.close();n.act({n:q,p:q.pos});document.getElementById('dlg').click()}n.close();for(const s of [...n.RA_.signs,...n.signs||[]].filter(s=>!s.fn)){n.act({s,p:n.hero.pos});document.getElementById('dlg').click();n.close()}})()")
    vus = g.evaluate('[...__vus]'); man = g.evaluate('[...nostra.parole.manquants]'); b.close()
    def oubli(s): # reste-t-il un mot hors des marques ?
        s = re.sub(r'⟦[^⟦⟧]*⟧|⟪[^⟪⟫]*⟫', ' ', s)
        while re.search(r'⟦[^⟦⟧]*⟧|⟪[^⟪⟫]*⟫', s): s = re.sub(r'⟦[^⟦⟧]*⟧|⟪[^⟪⟫]*⟫', ' ', s)
        return re.search(r'[a-zà-ÿ]{3}', s, re.I)
    marque = lambda s: any(c in s for c in '⟦⟧⟪⟫'); reste = [(s, ou) for s, ou in vus if not marque(s) and oubli(s) and s not in ('Nostra', 'Via Vittoria Colonna')]
    # les lettres qui s'écrivent une à une, les lignes coupées par un mot du cahier et les mots de Pippinu, n'ont pas toute leur marque : on les laisse de côté
    reste = [(s, ou) for s, ou in reste if ou not in ('ds', 'sc', 'df', 'tr', 'gh', 'su', 'f', 'nv', 'onde gros', 'mot', 'P', 'SPAN', 'sc brouille', 'car pt')]
    print('langue inventée :', len(vus), 'textes vus,', len(reste), 'sans marque'); err += [f'affiché sans passer par les textes : « {s[:80]} » ({ou})' for s, ou in reste]; err += [f'clé introuvable pendant la partie : {k}' for k in man]
    # b. changer de langue en pleine partie : la partie ne bouge pas, l'écran suit, et le choix est retenu
    b, g = page(); g.evaluate("localStorage.setItem('nostra-ch1',JSON.stringify({v:1,E:{etape:'calo',st:{suli:3,casa:2,chiavi:1},s:42,won:{nzulu:true,carmela:true},valli:1,vent:true,pages:{l1:1},lues:{},vus:{suli:4},rec:{},miss:[],vuValli:1},lieu:'valle',x:0,z:40,yaw:0,mood:0}))"); g.reload(); g.wait_for_selector('#stage.ready', timeout=180000)
    if g.inner_text('#go') and g.evaluate("document.getElementById('go').textContent") != FR['continuer']: err.append('une ancienne partie ne se retrouve plus')
    g.click('#go'); voir = "(()=>{for(let i=0;i<20;i++)nostra.step(1/30);return [document.querySelector('#quete span').textContent,JSON.stringify(nostra.CHAP.E),[nostra.hero.pos.x,nostra.hero.pos.z].map(v=>v.toFixed(1)).join()]})()"
    a = g.evaluate(voir); g.evaluate(INVENTE); c = g.evaluate(voir); g.evaluate("nostra.parole.lingua('fr').then(()=>nostra.parole.parlata('agrigentu'))"); d = g.evaluate(voir)
    if not (a[0] == FR['but.calo.1'] and c[0] == '⟦' + a[0] + '⟧' and d[0] == a[0]): err.append(f'le but ne suit pas la langue : {a[0]} / {c[0]} / {d[0]}')
    if not a[1:] == c[1:] == d[1:]: err.append('changer de langue a changé la partie')
    # c. le nom, les trois formes, les pluriels, et la protection du nom
    r = g.evaluate("""async()=>{const P=nostra.parole,o=[];P.prova('zz',{a:'Salut, [[nome|toi]] !',b:'Tu es [[io:venu|venue|arrivé là]].',c:'[[n]] [[n:mot|mots]]',d:['x [[nome]]']});await P.lingua('zz');const t=()=>[P.TX('a'),P.TX('b'),P.TX('c',{n:1}),P.TX('c',{n:3}),P.TX('d')[0],P.TX('continuer')].join(' / ');o.push(t());P.eroe({nome:'<b>Tina</b>[[x]]',forma:'fimmina'});o.push(t());P.eroe({nome:'Alex',forma:'neutru'});o.push(t());P.eroe({nome:'',forma:'omu'});await P.lingua('fr');o.push(String(await P.lingua('de')),JSON.stringify(P.scelte()));return o}""")
    att = ['Salut, toi ! / Tu es venu. / 1 mot / 3 mots / x  / Continuer', 'Salut, bTina/bx ! / Tu es venue. / 1 mot / 3 mots / x bTina/bx / Continuer', 'Salut, Alex ! / Tu es arrivé là. / 1 mot / 3 mots / x Alex / Continuer', 'false', '{"lingua":"fr","parlata":"agrigentu","nome":"","forma":"omu"}']
    print('nom, formes, pluriels :', r)
    if r != att: err.append(f'nom, formes ou pluriels : {r}')
    g.evaluate("nostra.parole.eroe({nome:'Tina',forma:'fimmina'})"); g.reload(); g.wait_for_selector('#stage.ready', timeout=180000); s = g.evaluate('nostra.parole.scelte()'); b.close()
    if s != {'lingua': 'fr', 'parlata': 'agrigentu', 'nome': 'Tina', 'forma': 'fimmina'}: err.append(f'les choix ne sont pas retenus : {s}')
if err: print('PROBLÈMES', *dict.fromkeys(err), sep='\n'); sys.exit(1)
print('textes : tout est bon')
