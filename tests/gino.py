"""Zio Gino ne se perd jamais entre chez lui et le bar : le joueur court devant, prend une autre rue, revient en arrière. python3 tests/gino.py
Vérifie aussi que Carmilina marche loin des murs."""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = r"""([route,v,recul])=>{const n=nostra,C=n.CHAP,h=n.hero,N=C.N,g=C.npc('gino');C.E.etape='suis';C.E.libre=false;g.va=null;g.pret=false;g.pos.set(g.d.at[0],0,g.d.at[1]);h.pos.set(-33,0,-33.5);for(let i=0;i<30;i++)n.step(1/30);
let t=0,max=0,perdu=0,r=route.map(k=>N[k]),i=0,rx=0,rz=0,dv=0,k=0;for(;t<150;t+=1/30){const b=r[i];if(b){const x=b[0]-h.pos.x,z=b[1]-h.pos.z,d=Math.hypot(x,z);if(d<(i===r.length-1?1.3:.6))i++;else{if(++k%12===0){dv=Math.hypot(h.pos.x-rx,h.pos.z-rz)<v*.12?Math.sin(k*7.7)*2:0;rx=h.pos.x;rz=h.pos.z}const a=Math.atan2(x,z)+dv;h.h=a;h.want=null;h.speed=v*Math.exp(11/30)}}else h.speed=0;n.step(1/30);const q=Math.hypot(h.pos.x-g.pos.x,h.pos.z-g.pos.z);if(t>2){max=Math.max(max,q);perdu=q>14&&!g.pret?perdu+1/30:0;if(perdu>4)return ['PERDU',t.toFixed(1),q.toFixed(1),h.pos.x.toFixed(1),h.pos.z.toFixed(1),g.pos.x.toFixed(1),g.pos.z.toFixed(1)]}if(C.CH.scene||n.dialog||g.pret&&!b)break;if(!b&&q<6.3&&route.at(-1)!=='barI')return ['rejoint',t.toFixed(1),'écart max',max.toFixed(1)]}
return [C.CH.scene||g.pret?'au bar':'FIN',t.toFixed(1),'écart max',max.toFixed(1),'joueur',i,h.pos.x.toFixed(1),h.pos.z.toFixed(1),'gino',g.pos.x.toFixed(1),g.pos.z.toFixed(1)]}"""
MUR = r"""()=>{const n=nostra,c=n.RA_.npcs.find(q=>q.d.id==='carmelina');let m=9;for(let i=1;i<c.d.walk.length;i++){const[a,b]=[c.d.walk[i-1],c.d.walk[i]];for(let u=0;u<=1;u+=.1){const x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;for(let r=.3;r<2;r+=.1){let ko=0;for(let k=0;k<8;k++){const q={x:x+Math.cos(k*.785)*r,z:z+Math.sin(k*.785)*r},p={...q};n.collide(q,.05);if(Math.hypot(p.x-q.x,p.z-q.z)>.01)ko=1}if(ko){if(r<m){m=r;window.__m=[x,z]}break}}}}return m}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME") or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); mal = []
    for nom, route, v in [('devant, en courant', ['cr1', 'g1', 'g0', 'c0', 'r2', 'r1', 'bar', 'barI'], 8.2), ('devant, en marchant', ['cr1', 'g1', 'g0', 'c0', 'r2', 'r1', 'bar', 'barI'], 5), ('par l’autre côté', ['cr3', 'm1', 'm0', 'c2', 'vic', 'lane', 'c1', 'c0', 'r2', 'r1', 'bar', 'barI'], 8.2), ('à la place d’abord', ['cr1', 'g1', 'co', 'pz'], 8.2), ('demi-tour', ['cr1', 'g1', 'g0', 'g1', 'cr1', 'g59'], 8.2), ('en promenade lente', ['cr1', 'g1', 'g0', 'c0', 'r2', 'r1', 'bar', 'barI'], 2)]:
        g = b.new_page(viewport={'width': 390, 'height': 660}); g.add_init_script("window.__test=1;localStorage.setItem('nostra-ch1',JSON.stringify({v:1,lieu:'raona',x:-33,z:-33.5,yaw:0,mood:0,E:{etape:'suis',st:{},s:15,won:{},rec:{},lv:0,miss:[],rad:false,deja:false,voix:false,libre:false,lunettes:true}}))"); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.click('#go'); g.wait_for_function("nostra.place==='raona'&&nostra.CHAP.npc('gino')&&nostra.hero.pos.x<-20", timeout=90000); g.wait_for_timeout(300)
        r = g.evaluate(JS, [route, v, 0]); print(nom, r); mal += [nom] if r[0] in ('PERDU', 'FIN') else []
        if nom.startswith('en prom'): m = g.evaluate(MUR); print('Carmilina, distance au mur', round(m, 2), g.evaluate('window.__m'), g.evaluate('nostra.RA_.solids.filter(o=>Math.hypot(o.x-__m[0],o.z-__m[1])<2.5).map(o=>JSON.stringify(o))')); mal += ['carmilina'] if m < .9 else []
        g.close()
    b.close(); assert not mal, mal
print('zio Gino : il suit toujours')
