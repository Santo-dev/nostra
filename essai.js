// Bouton « Tester la Vallée », demandé par Santo aussi en ligne tant qu'il est le seul joueur (29 décembre 2026). À RETIRER AVANT L'OUVERTURE AU PUBLIC : ce fichier, sa ligne dans index.html et dans sw.js.
// Il commence à l'arrivée dans la Vallée, comme si Aragona était terminée.
// La partie en cours est mise de côté, et un bouton permet de la retrouver.
import { TX } from './parole.js';
const CLE = 'nostra-ch1', COTE = 'nostra-ch1-avant-essai';
const DEPART = {"v": 1, "E": {"etape": "rosa", "st": {"tia": 2, "casa": 1, "chiavi": 1, "matri": 1, "acqua": 2, "pensu": 3, "cori": 1, "manu": 3, "nomu": 2, "pani": 3, "strata": 1, "duci": 3, "luci": 1, "jornu": 1, "amuri": 1, "suli": 1}, "s": 46, "won": {"nzulu": true}, "rec": {}, "lv": 0, "miss": [], "rad": true, "deja": true, "voix": false, "libre": false, "lunettes": true, "vent": true, "pages": {"l1": 1, "l2": 1, "l3": 1}, "lues": {"l1": 1, "l2": 1, "l3": 1}, "vus": {"tia": 5, "casa": 7, "chiavi": 11, "matri": 5, "acqua": 9, "pensu": 5, "cori": 5, "manu": 4, "nomu": 7, "pani": 6, "strata": 6, "duci": 6, "luci": 6, "jornu": 2, "amuri": 4, "suli": 1}, "pip": 3, "bar": 2, "rev": {"vicenza": 1, "pe": 1, "cicciu": 1, "pippina": 1, "carmelina": 1, "tanina": 1, "rusalia": 1}, "vrai": false, "valli": 0, "vuValli": 0, "avant": {}, "regles": {}, "vusDuel": {"casa": 1, "acqua": 1, "tia": 1, "nomu": 1, "manu": 1, "pensu": 1, "duci": 1, "pani": 1}, "chutes": {}, "lesQuatre": 0, "essai": 1}, "lieu": "valle", "x": 1.42, "z": 81, "yaw": 0.5, "mood": 0};
const lis = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const ecris = (k, d) => { try { localStorage.setItem(k, JSON.stringify(d)); } catch {} };
const bouton = (id, texte, fn) => { const b = document.createElement('button'); b.id = id; b.type = 'button'; b.className = 'essai'; b.textContent = texte; b.disabled = true; b.addEventListener('click', fn); return b; };
const css = document.createElement('style'); css.textContent = `
.essai{pointer-events:auto;background:none;border:1px solid transparent;border-image:url(ui/carte_vert.webp) 93 93 120 fill/31px 31px 40px/9px stretch;font-family:"Lilita One",sans-serif;font-weight:400;font-size:18px;color:#fff8ec;text-shadow:0 1.5px 0 rgba(30,10,30,.35);min-height:58px;padding:0 26px 7px}
.essai:disabled{filter:grayscale(.8)}#ancienne{border-image-source:url(ui/carte_gris.webp);font-size:16px;min-height:52px}
@media(orientation:landscape) and (max-height:560px){.essai,#ancienne{font-size:15px;line-height:1.15;padding:0 16px 7px;min-height:56px}}`; document.head.append(css);
const lancer = d => { const C = window.nostra.CHAP; C.CH.depart = null; barre.remove(); C.reprendre(d); };
const barre = document.createElement('div'); barre.style.display = 'contents';
barre.append(bouton('arrivee', TX('essai.valle'), () => {
  const d = lis(CLE); if (d && d.E && !d.E.essai && d.E.etape !== 'cle') ecris(COTE, d);
  const n = structuredClone(DEPART); if (d && d.E && d.E.voix) n.E.voix = true;
  ecris(CLE, n); lancer(n);
}));
if (lis(COTE)?.E && lis(CLE)?.E?.essai) barre.append(bouton('ancienne', TX('essai.retour'), () => { const d = lis(COTE); ecris(CLE, d); lancer(d); }));
const go = document.getElementById('go'); go.after(barre);
const pret = () => { if (go.disabled) return; for (const b of barre.children) b.disabled = false; };
new MutationObserver(pret).observe(go, { attributes: true, attributeFilter: ['disabled'] }); pret();
for (const id of ['go', 're', 'li']) document.getElementById(id).addEventListener('click', () => barre.remove());
