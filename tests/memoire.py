"""Mesure la mémoire d'image du jeu dans chaque lieu, pour que l'iPhone ne tue plus la page (29 décembre 2026).
Compte ce que le jeu demande à la carte graphique et les toiles gardées. Ce n'est pas la mémoire exacte d'un iPhone : le contrôle définitif reste un vrai téléphone.
Vérifie aussi que chaque image vidée est repeinte exactement comme la première fois."""
import functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent)
LIMITE = {'vallee': 430, 'retour': 580, 'raona': 700}  # Mo, écran d'iPhone à la verticale
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
INIT = r"""window.__test=1;window.__direct=1;(()=>{const P=WebGL2RenderingContext.prototype,B=new Map(),T=new Map(),R=new Map(),pic={v:0};
const oct={34842:8,33189:2,33321:1,33323:2,33325:2,34836:16},wrap=(n,f)=>{const o=P[n];P[n]=function(...a){const r=o.apply(this,a);f.call(this,a);return r}},tex=(g,t)=>g.getParameter(t===3553?32873:t===34067||t>=34069&&t<=34074?34068:t===35866?35869:32874),o=f=>oct[f]||4;
wrap('bufferData',function(a){const v=a[1];B.set(this.getParameter(a[0]===34963?34965:34964),typeof v==='number'?v:v.byteLength)});wrap('deleteBuffer',a=>B.delete(a[0]));
wrap('texStorage2D',function(a){T.set(tex(this,a[0]),a[3]*a[4]*o(a[2])*(a[0]===34067?6:1)*(a[1]>1?4/3:1))});
wrap('texImage2D',function(a){if(a[1])return;const [w,h]=a.length>8?[a[3],a[4]]:[a[5].width,a[5].height];T.set(tex(this,a[0]),w*h*o(a[2])*(a[0]===3553?1:6))});const emp=new WeakMap(),faux=window.__faux=new Map(),sub=P.texSubImage2D,H=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=0;for(let i=0;i<d.length;i++)a=Math.imul(a,31)+d[i]|0;return c.width+'x'+c.height+' '+a};window.__envois=0;P.texSubImage2D=function(...a){const c=a[a.length-1];if(c instanceof HTMLCanvasElement){const h=H(c);__envois++;if(!emp.has(c))emp.set(c,h);else if(emp.get(c)!==h)faux.set(c,emp.get(c)+' puis '+h)}return sub.apply(this,a)};
wrap('deleteTexture',a=>T.delete(a[0]));
wrap('renderbufferStorageMultisample',function(a){R.set(this.getParameter(36007),a[1]*a[3]*a[4]*o(a[2]))});wrap('renderbufferStorage',function(a){R.set(this.getParameter(36007),a[2]*a[3]*o(a[1]))});wrap('deleteRenderbuffer',a=>R.delete(a[0]));
const cs=[],vu=new WeakSet(),gc0=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){if(!vu.has(this)){vu.add(this);cs.push(new WeakRef(this))}return gc0.apply(this,a)};
const som=m=>[...m.values()].reduce((a,b)=>a+b,0)/1048576,toiles=()=>cs.reduce((s,w)=>{const c=w.deref();return s+(c?c.width*c.height*4:0)},0)/1048576;
window.__mem=()=>{gc();gc();const f={formes:som(B),images:som(T),tampons:som(R),toiles:toiles(),programme:performance.memory.usedJSHeapSize/1048576};
 const b=new Set();nostra.scene.traverse(q=>{const g=q.geometry;if(g){for(const k in g.attributes)b.add((g.attributes[k].array||g.attributes[k].data.array).buffer);g.index&&b.add(g.index.array.buffer)}if(q.instanceMatrix)b.add(q.instanceMatrix.array.buffer)});f.modeles=[...b].reduce((s,x)=>s+x.byteLength,0)/1048576;f.total=Object.values(f).reduce((a,x)=>a+x,0);for(const k in f)f[k]=Math.round(f[k]);return f};
window.__va=to=>{let haut=0;nostra.rideOpen(to);for(let i=0;i<9000&&nostra.RIDE.on;i++){nostra.rideTick(.05);haut=Math.max(haut,som(B)+som(T)+som(R)+toiles())}return Math.round(haut)};
window.__tour=(L,ys=[0,1.6,3.1,4.7])=>{for(const [x,z] of L){nostra.set({x,z});for(const yaw of ys){nostra.set({yaw});nostra.step(1/60);nostra.render()}}};
window.__pareil=()=>{const n=nostra,h=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=0;for(let i=0;i<d.length;i++)a=Math.imul(a,31)+d[i]|0;return a},vus=new Set(),bad=[];let nb=0,pire=0,tot=0;
 for(const t of n.texturesDe([n.scene])){const S=t.source;if(!S.vider||vus.has(S))continue;vus.add(S);const a=[];for(let k=0;k<2;k++){S.vider();const t0=performance.now(),c=S.data,ms=performance.now()-t0;tot+=ms/2;pire=Math.max(pire,ms);a.push(h(c),c.width+'x'+c.height)}S.vider();nb++;if(a[0]!==a[2]||a[1]!==a[3])bad.push(a.join(' '))}return {nb,bad,tot:Math.round(tot),pire:Math.round(pire)}};
})()"""
PREMIER = r"""()=>{const n=nostra,bad=[];let nb=0;for(const t of n.texturesDe([n.scene])){const S=t.source;if(!S.vider||S.repeint||!S.data.width)continue;const c=S.data,h=()=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=0;for(let i=0;i<d.length;i++)a=Math.imul(a,31)+d[i]|0;return a},a=h(),w=c.width;S.vider();S.data;nb++;if(h()!==a||c.width!==w)bad.push(w+'x'+c.height)}return {nb,bad}}"""
err = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__('os').environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'])
    g = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=3).new_page(); g.on('pageerror', lambda e: err.append(str(e))); g.add_init_script(INIT)
    g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.evaluate('nostra.start();nostra.readyA.then(()=>1)')
    def mesure(nom, cle):
        f = g.evaluate('__mem()'); print(f'{nom:28}', f, flush=True)
        if f['total'] > LIMITE[cle]: err.append(f"{nom} : {f['total']} Mo, plus de {LIMITE[cle]}")
    r = g.evaluate(PREMIER); print('Vallée, images repeintes pareil', r); err += r['bad']
    V = '__tour([[0,80],[0,40],[0,0],[0,-60],[0,-120],[0,-180]])'; A = '__tour([[0,60],[0,40],[0,20],[0,0],[0,-20],[0,-60]])'
    g.evaluate(V); mesure('Vallée', 'vallee')
    haut = g.evaluate("__va('raona')"); print('  plus haut pendant le trajet (sans le programme)', haut); mesure('arrivée à Aragona', 'raona')
    g.evaluate(A); mesure('Aragona', 'raona')
    g.evaluate("nostra.casaIn();for(const k of Object.keys(nostra.ROOMS)){nostra.casaRoom(k);nostra.step(1/60);nostra.render()}"); mesure('maison', 'raona'); g.evaluate('nostra.casaOut();nostra.step(1/60);nostra.render()')
    for to, pas, cle in [('valle', V, 'retour'), ('raona', A, 'raona'), ('valle', V, 'retour')]: g.evaluate(f"__va('{to}')"); g.evaluate(pas); mesure('de nouveau : ' + to, cle)
    r = g.evaluate("(()=>{const v=new Set([...nostra.texturesDe([nostra.scene])].map(t=>t.source).filter(S=>S.visage).map(S=>S.toile));return {envois:__envois,faux:[...__faux].filter(([c])=>!v.has(c)).map(x=>x[1])}})()"); print('images renvoyées, identiques à la première fois', r); err += r['faux']
    r = g.evaluate('__pareil()'); print('tout, repeint deux fois pareil', r); err += r['bad']
    b.close()
if err: print('PROBLÈMES', err); sys.exit(1)
print('mémoire : tout est bon')
