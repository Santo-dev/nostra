"""La Vallée : chaque habitant est dégagé, chaque conversation se voit (deux visages, rien devant), les murets finissent contre quelque chose, et aucun duel ne demande un mot jamais vu.
python3 tests/valli.py [dossier]   Avec un dossier : une photo de chaque conversation, à la verticale et à l'horizontale."""
import base64, functools, http.server, io, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = r"""()=>{const n=nostra,bad=[],dit=x=>bad.push(x);
 for(const q of n.npcs){const p={x:q.pos.x,z:q.pos.z};n.collide(p,.5);if(Math.hypot(p.x-q.pos.x,p.z-q.pos.z)>.02)dit(q.d.id+' touche un mur ou un arbre')}
 for(const q of n.npcs){let ok=0,tot=0;for(let i=0;i<8;i++){const a=i*Math.PI/4,x=q.pos.x+Math.sin(a)*1.7,z=q.pos.z+Math.cos(a)*1.7,p={x,z};n.collide(p,.32);if(Math.hypot(p.x-x,p.z-z)>.3)continue;tot++;n.set({x:p.x,z:p.z,yaw:a});n.act({n:q,p:q.pos});for(let k=0;k<3;k++)n.step(1/30);const f=n.vueLibreV();if(f&&f.ok)ok++;else dit(q.d.id+' : pas de vue libre depuis '+i);n.close()}if(!tot)dit(q.d.id+' : inaccessible')}
 return bad}"""
MOTS = r"""()=>{const C=nostra.CHAP,D=C.D,E=C.E,bad=[],W=Object.keys(D.W);let min=99;for(let t=0;t<400;t++){E.st={};E.vus={};E.miss=[];const s=W.filter(()=>Math.random()<.5);for(const k of s)E.st[k]=1+(Math.random()*3|0);for(const id of ['carmela','calo','tanu','ciccina','pippinu','ninu']){const r=D.RV[id],l=D.panier(r.q,r.mode==='frasi');for(const k of l)if(!E.st[k])bad.push(id+' demande '+k)}}return bad.slice(0,9)}"""
PHOTO = r"""(id)=>{const n=nostra,q=n.npcs.find(q=>q.d.id===id);let b=null;for(let i=0;i<12;i++){const a=(q.d.face||0)+[0,1,-1,2,-2,3,-3,4,-4,5,-5,6][i]*.52,x=q.pos.x+Math.sin(a)*1.7,z=q.pos.z+Math.cos(a)*1.7,p={x,z};n.collide(p,.32);if(Math.hypot(p.x-x,p.z-z)<.05){b=p;break}}n.set({x:b.x,z:b.z,yaw:q.d.face||0});n.act({n:q,p:q.pos});for(let k=0;k<50;k++)n.step(1/30);n.render();const d=document.getElementById('c').toDataURL('image/jpeg',.85);n.close();return d}"""
PASSE = r"""async(q)=>{ // à vitesse réelle : en accéléré, le travelling finit avant la séquence et le défaut du 29 décembre 2026 (caméra bloquée après « Passer ») ne se voit pas
 const n=nostra,C=n.CHAP;n.set({x:1.42,z:81,yaw:.5});C.scene(C.VL.arrivee);const tic=async s=>{let t=performance.now();const f=t+s*1000;while(t<f){await new Promise(r=>setTimeout(r,16));const u=performance.now();n.step(Math.min(.05,(u-t)/1000));t=u}};
 while(!document.querySelector('.passeseq'))await tic(.02);await tic(q);document.querySelector('.passeseq')?.click();while(C.CH.scene)await tic(.05);n.joy.x=-.6;n.joy.y=.8;await tic(1.2);n.joy.x=n.joy.y=0;await tic(6);
 const p=n.hero.pos.clone();p.y+=.8;p.project(n.cam);return C.CH.cam||Math.abs(p.x)>.35||Math.abs(p.y)>.8?['arrivée passée après '+q+' s : la caméra ne suit plus le héros']:[]}"""
CASE = r"""async()=>{ // aucune maison du lointain sur une route (Santo, 29 décembre 2026)
 const S=await import('/strada.js'),T=await import('/vendor/three.module.min.js'),F=(await import('/culline.js')).FERMES,R=S.routes(T,()=>0,(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)},(a,b,t)=>a+(b-a)*t),l=[...window.__case,...F.map(f=>[f[0],f[1],15])],P=[...R.EST.P,...R.OUEST.P];
 return [l.length,l.filter(([x,z,r])=>P.some(p=>Math.hypot(p.x-x,p.z-z)<r+R.DEMI)).map(q=>'maison sur la route : '+q.map(v=>v.toFixed(0)))]}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); err = []
    for nom, w, h in (('vertical', 390, 844), ('horizontal', 844, 390)):
        g = b.new_page(viewport={'width': w, 'height': h}); g.on('pageerror', lambda e: err.append(str(e))); g.add_init_script('window.__test=1;window.__direct=1'); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.evaluate('nostra.start()'); g.evaluate('nostra.CHAP.E.libre=true')
        r = g.evaluate(JS); print(nom, len(r), 'défauts', r); err += r; m = g.evaluate(MOTS); print('mots jamais vus demandés en duel :', m); err += m
        n, r = g.evaluate(CASE); print('maisons du lointain', n, r or 'bon'); err += r
        g.evaluate('nostra.CHAP.E.libre=false')
        for q in (.3, 2.5): r = g.evaluate(PASSE, q); print('arrivée passée', q, r or 'bon'); err += r
        g.evaluate('nostra.CHAP.E.libre=true')
        if OUT:
            from PIL import Image, ImageDraw
            OUT.mkdir(parents=True, exist_ok=True); L = []
            for i in g.evaluate('nostra.npcs.map(q=>q.d.id)'): im = Image.open(io.BytesIO(base64.b64decode(g.evaluate(PHOTO, i).split(',')[1]))); ImageDraw.Draw(im).text((6, 6), i, fill='red'); L.append(im)
            c = 7 if w < h else 3; W, H = L[0].size; S = Image.new('RGB', (c * W, -(-len(L) // c) * H))
            for k, im in enumerate(L): S.paste(im, (k % c * W, k // c * H))
            S.resize((S.width * 2 // 3, S.height * 2 // 3)).save(OUT / f'conversations-{nom}.jpg', quality=85)
        g.close()
    b.close()
assert not err, err
print('la Vallée : tout est bon')
