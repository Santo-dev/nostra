"""Dans la maison, on circule sans lâcher la manette. python3 tests/casa.py
1. De partout, dans chaque pièce, une manette poussée vers le passage tel qu'on le voit mène à la pièce voisine, même si on vise de travers.
2. En changeant de pièce, le doigt garde son sens ; dès qu'il tourne vers ce qu'on voit, le héros suit, au lieu de pousser contre un mur (Santo, 1er janvier 2027).
3. En sortant d'un bâtiment ou du taxi, on ne court pas pendant 1,2 seconde, puis on accélère doucement.
4. Aucun habitant n'a un pied plus haut que l'autre, et personne n'est assis dans le vide."""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
POINTS = r"""k=>{const n=nostra,b={hall:[-4.3,-.05,-2.2,2.2],bagnu:[-7.4,-4.55,-2.7,.9],cucina:[-5.4,0,-7.8,-2.45],sala:[-5.4,0,2.45,8]}[k],ok=new Map(),st=.15,cle=(i,j)=>i+','+j,W=Math.round((b[1]-b[0])/st),D=Math.round((b[3]-b[2])/st);
for(let i=1;i<W;i++)for(let j=1;j<D;j++){const p={x:n.OX+b[0]+i*st,z:n.OZ+b[2]+j*st},q={...p};n.collide(q,.25);if(Math.hypot(q.x-p.x,q.z-p.z)<.01)ok.set(cle(i,j),[i,j,p.x,p.z])}
const vu=new Set(),zones=[];for(const c of ok.keys())if(!vu.has(c)){const Z=[],Q=[c];vu.add(c);while(Q.length){const q=ok.get(Q.pop());Z.push(q);for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const t=cle(q[0]+u,q[1]+v);if(ok.has(t)&&!vu.has(t)){vu.add(t);Q.push(t)}}}zones.push(Z)}
zones.sort((a,b)=>b.length-a.length);return [zones.map(z=>z.length),zones[0].filter(q=>q[0]%3===0&&q[1]%3===0).map(q=>[q[2],q[3]])]}"""
# manette tenue vers la porte telle qu'elle apparaît à l'écran, corrigée toutes les 0,4 s avec `biais` d'erreur ; quand le héros n'avance plus, le joueur essaie de côté
PASSER = r"""([k,va,x,z,biais])=>{const n=nostra,h=n.hero;n.casaIn();h.pos.x=x;h.pos.z=z;n.casaRoom(k);h.speed=0;h.h=0;n.joy.x=n.joy.y=0;n.step(1/30);const b={'hall>cucina':[-1.3,-2.3],'cucina>hall':[-1.3,-2.3],'hall>sala':[-1.3,2.3],'sala>hall':[-1.3,2.3],'hall>bagnu':[-4.45,.1],'bagnu>hall':[-4.45,.1]}[k+'>'+va];
let t=0,ref=[x,z],dev=0,tenir=0,sens=1,i=0;for(;t<9&&n.room!==va;t+=1/30,i++){if(i%12===0){const m=Math.hypot(h.pos.x-ref[0],h.pos.z-ref[1]);if(i&&m<.12){sens=-sens;tenir=3}dev=tenir-->0?sens*1.2:0;ref=[h.pos.x,h.pos.z];const dx=n.OX+b[0]-h.pos.x,dz=n.OZ+b[1]-h.pos.z,a=Math.atan2(dx,dz)+dev+biais,c=n.cam.position,vue=n.ROOMS[n.room].yaw;n.joy.id=1;n.joy.x=Math.sin(a-vue);n.joy.y=Math.cos(a-vue)}n.step(1/30);if(n.room!==k&&n.room!==va)break}
n.joy.id=null;n.joy.x=n.joy.y=0;n.step(1/30);return [n.room===va,+t.toFixed(1),n.room,+(h.pos.x-n.OX).toFixed(2),+(h.pos.z-n.OZ).toFixed(2)]}"""
# du couloir à la pièce voisine sans lâcher, puis le doigt tourne en une demi-seconde vers le fond de la pièce que l'on voit : le héros doit y aller
TOURNER = r"""([va,jx,jy])=>{const n=nostra,h=n.hero;n.casaIn();h.pos.x=n.OX-1.3;h.pos.z=n.OZ;n.casaRoom('hall');n.joy.x=n.joy.y=0;n.step(1/30);n.joy.id=1;n.joy.x=jx;n.joy.y=jy;let t=0;for(;t<5&&n.room!==va;t+=1/30)n.step(1/30);for(let i=0;i<6;i++)n.step(1/30);const a0=Math.atan2(jy,jx);let d=-Math.PI/2-a0;d=Math.atan2(Math.sin(d),Math.cos(d));const o=[h.pos.x,h.pos.z],s=va==='cucina'?-1:1;for(let i=0;i<15;i++){const a=a0+d*(i+1)/15;n.joy.x=Math.cos(a);n.joy.y=Math.sin(a);n.step(1/30)}for(let i=0;i<24;i++)n.step(1/30);n.joy.id=null;n.joy.x=n.joy.y=0;n.step(1/30);return [n.room,+((h.pos.z-o[1])*s).toFixed(2),+(h.pos.x-o[0]).toFixed(2)]}"""
COURSE = r"""quoi=>{const n=nostra,h=n.hero,V=[];n.close();n.go('raona');h.speed=0;n.joy.x=n.joy.y=0;n.step(1/30);n.joy.id=1;if(quoi==='maison'){n.casaIn();n.step(1/30);n.casaOut()}else if(quoi==='bar'){n.set({x:5.4,z:41.8,yaw:-Math.PI/2});for(let i=0;i<5;i++)n.step(1/30)}else if(quoi==='eglise'){n.set({x:10.6,z:-90});for(let i=0;i<5;i++)n.step(1/30)}
n.joy.y=quoi==='taxi'?-1:1;const dedans=()=>quoi==='bar'?h.pos.x>4.4:quoi==='eglise'?h.pos.z<-88.7:false;for(let i=0;i<150&&dedans();i++){n.joy.run=1;n.step(1/30)}for(let i=0;i<90;i++){n.joy.run=1;n.step(1/30);V.push(h.speed)}n.joy.id=null;n.joy.x=n.joy.y=n.joy.run=0;n.step(1/30);let saut=0;for(let i=12;i<90;i++)saut=Math.max(saut,V[i]-V[i-1]);return {avant:+Math.max(...V.slice(0,30)).toFixed(2),fin:+Math.max(...V.slice(70)).toFixed(2),saut:+saut.toFixed(2),ou:[+h.pos.x.toFixed(1),+h.pos.z.toFixed(1)]}}"""
PIEDS = r"""()=>{const n=nostra,R=[];for(const q of n.RA_.npcs){if(q.fixY!==undefined||q.d.in||q.d.sit)continue;const pts=q.d.walk?[]:[[q.pos.x,q.pos.z]];for(const[x,z]of pts){const H=[];for(let a=0;a<8;a++)H.push(n.ground(x+Math.cos(a*.785)*.24,z+Math.sin(a*.785)*.24));const e=Math.max(...H)-Math.min(...H);if(e>.09)R.push([q.d.id,+e.toFixed(2)])}}
for(const q of n.RA_.npcs)if(q.d.sit&&q.o.dress&&!q.assise)R.push([q.d.id,'robe debout sur une chaise']);return R}"""
if __name__ == '__main__':
    mal = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME") or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 390, 'height': 660}); g.add_init_script('window.__test=1;window.__direct=1'); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.evaluate("nostra.start();nostra.go('raona')"); g.wait_for_timeout(300)
        for k, vers in (('hall', ('cucina', 'sala', 'bagnu')), ('cucina', ('hall',)), ('sala', ('hall',)), ('bagnu', ('hall',))):
            z, pts = g.evaluate(POINTS, k); print(k, 'zones', z[:4], len(pts), 'départs')
            for va in vers:
                T = []; rate = []; loin = 0
                for x, y in pts:
                    for biais in ((-.7, -.35, 0, .35, .7) if k == 'bagnu' else (-.35, 0, .35)):
                        r = g.evaluate(PASSER, [k, va, x, y, biais]); T.append(r[1]); loin += not r[0] and r[1] < 9; rate += [] if r[0] or r[1] < 9 else [(round(x - 400, 2), round(y - 400, 2), biais, r)]
                T.sort(); print(f'  {k} → {va} : {len(T)} essais, {len(rate)} bloqués, {loin} partis dans une autre pièce, {T[len(T) // 2]} s en moyenne, {T[-1]} s au pire', rate[:5]); mal += [(k, va, len(rate))] if rate else []
        for va, jx, jy in (('sala', -1, 0), ('cucina', 1, 0)):
            r = g.evaluate(TOURNER, [va, jx, jy]); print('on tourne le doigt en entrant :', r); mal += [r] if r[0] != va or r[1] < .8 else []
        for q in ('maison', 'bar', 'eglise', 'taxi'):
            r = g.evaluate(COURSE, q); print('sortie', q, r); mal += [(q, r)] if r['avant'] > 3.3 or r['fin'] < 6.5 or r['saut'] > .6 else []
        r = g.evaluate(PIEDS); print('pieds et chaises', r or 'rien à signaler'); mal += r
        b.close()
    assert not mal, mal
    print('maison : on circule partout')
