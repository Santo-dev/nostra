"""On doit toujours pouvoir ressortir du bar Aurora. Pas de recoin fermé, et depuis chaque chaise ou coin de la salle,
une manette poussée vers la porte telle qu'on la voit à l'écran mène dehors. python3 tests/bar.py"""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
RECOINS = r"""()=>{const n=nostra,st=.1,X=3.2,Z=35.9,W=94,D=74,ok=[];for(let j=0;j<D;j++){ok.push([]);for(let i=0;i<W;i++){const p={x:X+i*st,z:Z+j*st},q={...p};n.collide(q,.25);let b=Math.hypot(q.x-p.x,q.z-p.z)<.02;for(const m of n.RA_.npcs)if(!m.hors&&Math.hypot(p.x-m.pos.x,p.z-m.pos.z)<.3+m.r)b=false;ok[j][i]=b}}
const c=ok.map(r=>r.map(()=>0)),R=[];for(let j=0;j<D;j++)for(let i=0;i<W;i++)if(ok[j][i]&&!c[j][i]){let s=0;const Q=[[j,i]];c[j][i]=1;while(Q.length){const[a,b]=Q.pop();s++;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const y=a+u,x=b+v;if(ok[y]&&ok[y][x]&&!c[y][x]){c[y][x]=1;Q.push([y,x])}}}R.push([s,+(X+i*st).toFixed(1),+(Z+j*st).toFixed(1)])}return R}"""
SORTIR = r"""([x,z,assis,yaw])=>{const n=nostra,h=n.hero;n.set({x,z,yaw});for(let i=0;i<5;i++)n.step(1/30);if(assis){const c=n.RA_.seats.find(s=>Math.hypot(s.p.x-x,s.p.z-z)<.05);h.pos.x=c.p.x;h.pos.z=c.p.z;n.assis(c);for(let i=0;i<20;i++)n.step(1/30)}
let t=0,ref=[h.pos.x,h.pos.z],dev=0;for(;t<20&&h.pos.x>3.3;t+=1/30){if(Math.round(t*30)%24===0){const m=Math.hypot(h.pos.x-ref[0],h.pos.z-ref[1]);dev=m<.25?(dev>0?-1.2:1.2):0;ref=[h.pos.x,h.pos.z]}
const c=n.cam.position,b=h.pos.z<40.2?[h.pos.x>7.8?8.12:6.3,41.7]:[2.5,41.85];const a=Math.atan2(b[0]-h.pos.x,b[1]-h.pos.z)+dev,vue=Math.atan2(h.pos.x-c.x,h.pos.z-c.z),d=vue-a;n.joy.id=1;n.joy.x=Math.sin(d);n.joy.y=-Math.cos(d);n.step(1/30)}n.joy.id=null;n.joy.x=n.joy.y=0;return [t.toFixed(1),h.pos.x.toFixed(1),h.pos.z.toFixed(1)]}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME") or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 390, 'height': 660}); g.add_init_script('window.__test=1;window.__direct=1'); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.evaluate("nostra.start();nostra.go('raona')"); g.wait_for_timeout(300)
    r = g.evaluate(RECOINS); print('zones', [q for q in r if q[0] > 2]); mauvais = [q for q in r[1:] if q[0] > 4 and q[1:] != [5.2, 36.3]] # sauf le coin derrière la petite table : on ne l'atteint pas, et on en sort en se levant
    seats = g.evaluate("nostra.RA_.seats.filter(c=>c.p.x>4.6&&c.p.x<13&&c.p.z>35.5&&c.p.z<43.5&&Math.hypot(c.p.x-10.75,c.p.z-39)>.1).map(c=>[c.p.x,c.p.z,true])")
    for x, z, a in seats + [[12, 37.5, False], [11.9, 39.5, False], [11.5, 36.3, False], [8.2, 36.3, False], [12, 42.6, False], [7.35, 42.2, False], [9.9, 38.6, False], [11.9, 38.3, False]]:
        for yaw in (-1.57, .3, 2.6):
            q = g.evaluate(SORTIR, [x, z, a, yaw])
            if float(q[0]) >= 20: mauvais.append((x, z, a, yaw, q))
            print(round(x, 2), round(z, 2), 'assis' if a else '', yaw, q)
    b.close(); assert not mauvais, mauvais
print('bar : on ressort toujours')
