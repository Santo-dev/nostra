"""Joue toute l'histoire du chapitre 1 en accéléré, sans dessiner : une fois au clavier, une fois avec une voix simulée.
À lancer après tout changement dans chapitre.js ou duel.js : python3 tests/chapitre.py"""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
PILOTE = r"""// pilote : fait tourner le jeu sans dessiner, dessine seulement pour une capture
window.PIL=(()=>{const n=nostra,C=n.CHAP,CH=C.CH;let on=true,dt=1/30;const tic=()=>{if(!on)return;for(let i=0;i<2;i++){if(n.RIDE.on){n.rideTick(.1);continue}if(CH.duel){CH.duel.length;C.D.P.step(dt);continue}n.step(dt)}};setInterval(tic,12);
const w=ms=>new Promise(r=>setTimeout(r,ms));
return {shot(){if(n.RIDE.on)return;if(CH.duel&&C.D.scene){C.D.P.draw()}else if(!CH.duel)n.render()},w,
 async dlg(max=60){// avance les dialogues jusqu'à un choix ou la fin
  for(let i=0;i<max;i++){const d=document.getElementById('dlg');if(d.hidden)return 'fermé';if(document.querySelector('#dc .ch'))return 'choix';d.click();await w(30)}return 'max'},
 choix(i=0){const b=document.querySelectorAll('#dc .ch')[i];b&&b.click();return b&&b.textContent},
 gb(i=0){const b=[...document.querySelectorAll('#jeu .pan .gb')].filter(x=>!x.hidden)[i];b&&b.click();return b&&b.textContent},
 etat(){return {e:C.E.etape,st:Object.keys(C.E.st).join(),scene:CH.scene,dlg:!document.getElementById('dlg').hidden,ds:document.getElementById('ds').textContent,pan:(document.querySelector('#jeu .pan')||{}).className,q:document.querySelector('#quete span').textContent,qon:document.getElementById('quete').className,pos:[n.hero.pos.x.toFixed(1),n.hero.pos.z.toFixed(1)],room:n.room,air:C.musiques.air}},
 async jusque(f,ms=20000){const t=Date.now();while(Date.now()-t<ms){if(eval(f))return true;await w(30)}return false}}})();
"""
VOIX = r"""window.__son=async()=>new Float32Array(1600);window.__n=0;window.__oreille=(k,c)=>{const sc={};for(const m in c)sc[m]=-20;window.__n++;const v=nostra.CHAP.D.G?nostra.CHAP.E:null;sc[nostra.CHAP.D.W[k][0]]=-1;return {sc,note:[2,2,.1,-2,2][window.__n%5],ms:1000}};"""
JOUE = r"""(async()=>{const n=nostra,C=n.CHAP,L=[],D=C.D,log=x=>{if(L.at(-1)!==x)L.push(x)};const W=Object.fromEntries(D.W?Object.keys(D.W).map(k=>[k,D.W[k][0].normalize('NFD').replace(/[\u0300-\u036f]/g,'')]):[]);let t0=Date.now(),der='',vu=Date.now(),duels=0,pts=[];
    const go=(x,z)=>{n.hero.pos.x=x;n.hero.pos.z=z};let occ=0,mode=0,k0=null;const S=id=>nostra.CHAP.RN.pages[id]&&nostra.CHAP.RN.pages[id].s,BON=['l5','l6','pitrinu','vastianu','nicuzza','mena','mena','carmela','turiddu','calo','tanu','rusidda','ciccina','lucas','pippinu','pitrinu','vastianu','nicuzza','mena','carmela'];const LIBRE=['pippina','carmelina','pippina','tanina','calorio','rusalia',1,1,'vicenza','pe','cicciu','pippina','carmelina','tanina','rusalia','nzulu','nzulu'];
    while(Date.now()-t0<260000){await PIL.w(25);const E=C.E,G=D.G,U=document.querySelector('#jeu .ui');log(E.etape+(C.CH.scene?'*':''));if(E.etape==='fin')break;
      if(E.etape+JSON.stringify(E.st)+(G?G.i:'')!==der){der=E.etape+JSON.stringify(E.st)+(G?G.i:'');vu=Date.now()} if(Date.now()-vu>14000){L.push('BLOQUÉ');break}
      if(D.scene){ if(C.voc.ouvrir()){L.push('U VOCABBULARIU OUVERT EN PLEIN DUEL');break} if(!G){const c=U.querySelector('[data-y]');if(c)c.click();continue} const q=U.querySelector('.att');
        if(q){[...q.querySelectorAll('.carte:not([disabled])')].at(-1).click();continue}
        {const c=[...U.querySelectorAll('.rep .car:not([disabled])')].find(c=>c.dataset.a===D.W[G.k][G.m==='capisci'?3:0]);if(c&&!U.querySelector('.micro')){c.click();continue}}
        if(U.querySelector('.rad:not(.off) .int')){U.querySelector('.rad .int').click();continue}
        const m=U.querySelector('.micro');if(m&&!G.occ&&!m.classList.contains('on')){m.click();continue}
        const cl=U.querySelector('.cla');if(cl&&G.txt===''){for(const c of W[G.k])D.taper(c);D.taper('!');pts.push(G.id[0]+G.g);continue}
        continue}
      if(C.CH.scene||n.dialog||n.trip)continue; const N=i=>C.npc(i);
      if(E.etape==='cherche'||E.etape==='montre'){if(n.room){n.casaOut();continue}go(-34,-9);C.parler('vicenza')}
      else if(E.etape==='entre')C.CH.clef(); else if(E.etape==='fouille'){if(n.room!=='sala'){n.casaRoom('sala');go(395.4,405.5);continue}C.trouver()}
      else if(E.etape==='gino'){go(-34,-34);C.parler('gino')} else if(E.etape==='suis'){const q=N('gino');const d=Math.hypot(q.pos.x-n.hero.pos.x,q.pos.z-n.hero.pos.z);if(d>3)go(q.pos.x-1,q.pos.z);}
      else if(E.etape==='visite'){go(-34,-9);C.parler('vicenza')} else if(E.etape==='place'){go(6.6,-57);C.parler('pe')} else if(E.etape==='chiesa'){go(12,-103);C.parler('angilu')} else if(E.etape==='cannila'){go(14.4,-103.6);n.RA_.signs.find(s=>s.w==='Allumer').fn()} else if(E.etape==='foglia'){go(37,-88.6);n.RA_.signs.find(s=>s.w==='Ramasser'&&s.x>30).fn()} else if(E.etape==='nzulu'){const q=N('nzulu');go(q.pos.x-1.5,q.pos.z)}
      else if(E.etape==='pars'&&LIBRE.length){const f=LIBRE.shift();if(typeof f==='string'){const q=N(f);go(q.pos.x+(f==='pippina'?1.6:1),q.pos.z+.6);C.parler(f)}else{const s=n.RA_.signs.find(s=>s.w==='Ramasser');if(s){go(s.x,s.z+1);s.fn()}}}
      else if(E.etape==='pars'){go(.6,57);n.board()} else if(n.place!=='valle'&&E.etape!=='retour')continue;
      else if(E.etape==='rosa'){go(.8,72);C.parler('rosa')} else if(E.etape==='v4'||E.etape==='v7'){const id=E.etape==='v4'?'l4':'l7',s=S(id);if(s){go(s.x+1,s.z);s.fn()}}
      else if(E.etape==='ninu'&&BON.length){const f=BON.shift();if(f[0]==='l'){const s=S(f);if(s){go(s.x+1,s.z);s.fn()}}else{const q=N(f);go(q.pos.x+1,q.pos.z+.6);C.parler(f)}}
      else if(N(E.etape)){const q=N(E.etape);go(q.pos.x+1.2,q.pos.z+.8);C.parler(E.etape)} else if(E.etape==='retour'){if(n.place!=='raona'){n.go('raona');continue}go(-34,-34);C.parler('gino')}
    } return {L,ms:Date.now()-t0,st:C.E.st,pages:C.E.pages,lues:C.E.lues,vus:C.E.vus,rev:C.E.rev,pip:C.E.pip,bar:C.E.bar,s:C.E.s,won:C.E.won,pts,lunettes:n.RA_.gino.map(q=>q.hors),air:C.musiques.air,n:window.__n,imp:1}})()"""
with sync_playwright() as p:
    for nom, init in (('clavier', ''), ('voix', VOIX)):
        b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME") or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        g.add_init_script('window.__test=1;window.__vite=1;' + init); g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_selector('#stage.ready', timeout=180000); g.click('#go'); g.evaluate(PILOTE); r = g.evaluate(JOUE); b.close()
        print(nom, r['ms'], 'ms', r['L']); assert not err and r['L'][-1] == 'fin' and len(r['st']) == 35 and len(r['lues']) == 7 and all(r['won'].get(k) for k in ('carmela', 'calo', 'tanu', 'ciccina', 'pippinu', 'ninu')) and r['pip'] == 3 and r['bar'] == 2, (err, r); print('mots croisés', sorted(r['vus'].items(), key=lambda q: q[1]), 'questions', list(r['rev']))
print('chapitre 1 : tout est bon')
