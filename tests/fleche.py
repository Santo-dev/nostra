"""Suit la flèche à la lettre, comme un joueur pressé : de partout dans Aragona et dans la Vallée, elle doit mener au but sans tourner en rond. python3 tests/fleche.py"""
import functools, http.server, os, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = r"""()=>{const n=nostra,C=n.CHAP,pire=[];let ko=0,tot=0;
 window.TC=performance.now();const D=[[-34,-9],[-55,-9],[-60,-20],[-50,-34],[-20,-34],[0,-15],[0,-44],[-.5,-88],[-.5,-100],[-.5,-116],[2,-87.3],[36,-92],[34,-86],[20,-60],[0,20],[0,50],[-6,75],[-24.4,-14],[-50,-50],[20,-50],[2,-84],[30,-60],[6,-66]],B=[['pe',[6.6,-57.3]],['ch',[10.6,-87]],['pag',[37,-90]],['van',[1.5,56]],['c0',[.4,-26.6]],['esb',[-.5,-110]],['gem',[-6,77]]];
 for(const d of D)for(const [k,b] of B){tot++;n.set({x:d[0],z:d[1]});const p=n.hero.pos;let t=0,L=0,ox=p.x,oz=p.z,vu=0;
  while(t<130){const q=C.route([p.x,p.z],k==='pe'||k==='c0'?C.pres(b):k,b);if(Math.hypot(b[0]-p.x,b[1]-p.z)<2.2)break;const a=Math.atan2(q[0]-p.x,q[1]-p.z);p.x+=Math.sin(a)*.12;p.z+=Math.cos(a)*.12;n.collide(p,.3);L+=Math.hypot(p.x-ox,p.z-oz);ox=p.x;oz=p.z;t+=.03}
  if(t>=130){ko++;pire.push([d,k,[p.x.toFixed(1),p.z.toFixed(1)]])}}
 return {tot,ko,pire}}"""
# La Vallée : de l'entrée, de la sortie, de derrière chaque temple et de chaque détour, vers chaque habitant, chaque page et les deux taxis
VALLI = r"""()=>{const n=nostra,C=n.CHAP,pire=[];let ko=0,tot=0,longs=[];
 const D=[[1,82],[-13,83],[-23,60],[-13.5,47.3],[-23,43],[-23,37],[-18.6,20],[-14,30],[6,20],[24,10],[-23,-8],[-22.7,-30],[-12.5,-14],[-12.5,-26],[-12.5,-43],[20,-40],[-20,-50],[-9,-60],[-22.7,-90],[-13,-84],[-13,-105],[24,-110],[19,-128],[-20,-130],[-22,-160],[-12,-160],[-12,-176],[23,-165],[0,-186],[15,-160]],B=[...n.npcs.map(q=>[q.d.id,[q.pos.x,q.pos.z]]),...Object.entries(C.RN.OU).filter(([k,v])=>v[3]).map(([k,v])=>[k,[v[0],v[1]]]),['van0',[.1,88.2]],['van1',[3.2,-181.5]]];
 for(const [k,b] of B){for(const d of D){tot++;n.set({x:d[0],z:d[1]});const p=n.hero.pos;n.collide(p,.32);let t=0,L=0,ox=p.x,oz=p.z;const dr=Math.hypot(b[0]-p.x,b[1]-p.z);
  while(L<700&&t<9000){t++;const r=k.startsWith('van')?3.1:2.3;if(Math.hypot(b[0]-p.x,b[1]-p.z)<r)break;const q=C.routeV([p.x,p.z],b),a=Math.atan2(q[0]-p.x,q[1]-p.z);p.x+=Math.sin(a)*.14;p.z+=Math.cos(a)*.14;n.collide(p,.32);L+=Math.hypot(p.x-ox,p.z-oz);ox=p.x;oz=p.z}
  if(L>=700||t>=9000){ko++;pire.push([d,k,[p.x.toFixed(1),p.z.toFixed(1)]])}else if(L>dr*2.2+22)longs.push([d,k,Math.round(L),Math.round(dr)])}}
 return {tot,ko,pire,longs}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    g = b.new_page(); g.add_init_script('window.__test=1;window.__direct=1'); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.evaluate("nostra.readyA.then(()=>{nostra.start();nostra.go('raona')})"); g.wait_for_timeout(300)
    v = g.evaluate("nostra.go('valle')") or g.evaluate(VALLI); g.evaluate("nostra.go('raona')"); r = g.evaluate(JS); b.close()
print('Vallée :', v['tot'], 'trajets,', v['ko'], 'perdus ; détours inutiles :', v['longs'][:20])
for x in v['pire'][:40]: print(x)
print(r['tot'], 'trajets,', r['ko'], 'perdus')
for x in r['pire'][:40]: print(x)
assert not r['ko'] and not v['ko'] and not v['longs']; print('flèche : elle mène toujours au but')
