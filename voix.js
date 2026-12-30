// La voix du joueur. Tout reste sur l'appareil : oreille.js écoute dans un worker, rien n'est envoyé.
// Le modèle (223 Mo) n'est téléchargé que si le joueur le demande, puis gardé par le navigateur.
import { W, K, BLEU, FORMES, ITALIEN, simple } from './cahier.js';
export const POIDS = 223, DOUTE = .7; // zone de doute du son, de -0,7 à 0,7 : on fait répéter (mesurée avec Santo le 26 décembre 2026)
const OUI = -1, NET = 5; // OUI : le mot attendu peut être battu d'un point ; NET : écart à partir duquel un autre mot est sûr
export default function voix(contexte, taire = () => {}) { // contexte() : l'AudioContext du jeu ; taire(v) : tout le son du jeu s'éteint tant que le micro est ouvert
  const att = {}; let w = null, st = null, n = 0, sons = null, arret = null, demande = null, garde = 0;
  // iPhone : micro ouvert, le téléphone passe en « appel » et baisse tout le son ; il y restait parfois après. On le dit donc nous-mêmes :
  // « play-and-record » pendant l'écoute, « ambient » (son normal, bouton silence respecté) dès qu'elle est finie, et on relance la sortie du son.
  const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch {} };
  const rendre = () => { session('ambient'); if (!navigator.audioSession) return; const ac = contexte(); if (ac && ac.state !== 'closed') setTimeout(() => { if (!st) { session('ambient'); ac.suspend().then(() => ac.resume()).catch(() => {}); } }, 60); };
  const temoin = v => { try { v ? localStorage.setItem('nostra-voix', '1') : localStorage.removeItem('nostra-voix'); } catch {} };
  const V = { pret: false, ecoute: false,
    possible: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.Worker),
    // Les fichiers de la voix sont-ils en ligne ? Ils ne sont pas dans le dépôt GitHub : sans eux, on ne propose rien et le jeu se joue au clavier.
    fichiers: async () => { try { return (await fetch(new URL('./voix/m08.wasm', import.meta.url), { method: 'HEAD' })).status !== 404; } catch { return true; } },
    // déjà téléchargé lors d'une partie précédente ?
    enCache: async () => { try { const c = await caches.open('nostra-oreille-2'); return (await c.keys()).length >= 9; } catch { return false; } },
    // Un seul nouvel essai automatique si le modèle ne démarre pas (mémoire du téléphone). Le témoin reste si la page meurt en route : on ne relance alors plus tout seul.
    charger: async av => { if (V.pret) return; temoin(1); try { try { await V.lancer(av); } catch (e) { console.warn(e); V.abandonner(); await new Promise(r => setTimeout(r, 900)); await V.lancer(av); } } finally { temoin(0); } },
    interrompu: () => { try { return !!localStorage.getItem('nostra-voix'); } catch { return false; } }, oublier: () => temoin(0),
    lancer: av => new Promise((ok, non) => { let garde = 0; const veille = s => { clearTimeout(garde); garde = setTimeout(() => non(Error('plus de nouvelles')), s * 1000); }, bon = () => { clearTimeout(garde); ok(); }, mal = e => { clearTimeout(garde); non(e); }; veille(45);
      w = new Worker(new URL('./oreille.js', import.meta.url), { type: 'module' }); w.onerror = e => mal(Error(e.message || 'worker')); w.onmessage = ({ data: d }) => { if ('av' in d) { veille(d.prep ? 120 : 45); return av(d.av, d.prep, d.reprise); } if (d.pret) return fetch(new URL('./sons.json', import.meta.url)).then(r => r.json()).then(s => { sons = s; V.pret = true; bon(); }, mal); if (att[d.id]) { att[d.id](d); delete att[d.id]; } else if (d.err) mal(Error(d.err)); }; w.postMessage({ charger: true }); }),
    abandonner: () => { if (w) w.terminate(); w = null; V.pret = false; },
    // Le jeu se tait AVANT l'ouverture : sur iPhone, le micro change le niveau de sortie, et les cigales et la musique semblaient monter (Santo, 30 décembre 2026).
    // Plus d'annulation d'écho : le jeu est muet, elle ne sert à rien, et c'est elle qui fait passer l'iPhone en mode « appel » (volume changé, micro plus lent à démarrer).
    ouvrir: () => demande ??= (async () => { clearTimeout(garde); if (st && st.getAudioTracks()[0].readyState === 'live') return st; taire(true); session('play-and-record'); try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); } catch (e) { st = null; rendre(); taire(false); throw e; } return st; })().finally(() => { demande = null; }),
    // Dès que le doigt touche le bouton, sans attendre qu'il se relève. S'il ne se passe rien ensuite, le micro se referme seul
    chauffer: () => { if (window.__son || V.ecoute) return; V.ouvrir().then(() => V.garder(4), () => {}); },
    garder: s => { clearTimeout(garde); garde = setTimeout(() => { if (!V.ecoute) V.fermer(); }, s * 1000); },
    fermer: () => { clearTimeout(garde); if (!st) return; st.getTracks().forEach(t => t.stop()); st = null; rendre(); taire(false); },
    stop: () => arret && arret(),
    // Enregistre jusqu'au silence ; rend le mot découpé, à 16 kHz, ou null si rien n'a été dit
    // reste : garder le micro ouvert quelques secondes de plus, pour un nouvel essai sans attente
    capter: async (niveau, reste) => { if (window.__son) return window.__son(); V.ecoute = true; try { return await V.saisir(niveau); } finally { V.ecoute = false; if (st) reste ? V.garder(6) : V.fermer(); } },
    saisir: async niveau => { await V.ouvrir(); const ac = contexte(); if (ac.state !== 'running') await ac.resume(); const src = ac.createMediaStreamSource(st), N = 1024, pr = ac.createScriptProcessor(N, 1, 1), sr = ac.sampleRate, L = N / sr, B = [], E = []; let fond = 1, a = -1, z = -1;
      await new Promise(ok => { arret = ok; pr.onaudioprocess = e => { const x = new Float32Array(e.inputBuffer.getChannelData(0)); B.push(x); let s = 0; for (const v of x) s += v * v; const r = Math.sqrt(s / x.length), i = B.length - 1, t = i * L; E.push(r); if (t >= .1 && r > 1e-5) fond = Math.min(fond, r); niveau(Math.min(1, r * 9)); /* on relit tout depuis le début : un mot dit aussitôt n'est plus perdu */ const seuil = Math.max(.006, fond * 3); if (t < .1) return; a = E.findIndex((q, j) => q > seuil && E[j + 1] > seuil && E[j + 2] > seuil); /* trois de suite : le « clac » du micro qui s'ouvre ne compte pas */ z = E.findLastIndex(q => q > seuil); if ((a >= 0 && (i - z) * L > .5) || (a < 0 && t > 4) || t > 5) ok(); }; src.connect(pr); pr.connect(ac.destination); });
      arret = null; pr.onaudioprocess = null; src.disconnect(); pr.disconnect(); if (a < 0 || (z - a) * L < .05) return null; const d = Math.max(0, a - Math.ceil(.22 / L)), f = Math.min(B.length, z + 1 + Math.ceil(.25 / L)), y = new Float32Array((f - d) * N); for (let i = d; i < f; i++) y.set(B[i], (i - d) * N);
      const m = Math.round(y.length * 16000 / sr), o = new OfflineAudioContext(1, m, 16000), b = o.createBuffer(1, y.length, sr); b.copyToChannel(y, 0); const q = o.createBufferSource(); q.buffer = b; q.connect(o.destination); q.start(); return new Float32Array((await o.startRendering()).getChannelData(0)); },
    // k : mot attendu ; choix4 : les quatre mots affichés, sinon null. Rend { v: 'oui' | 'choix' | 'italien' | 'doute' | 'non', m: mot compris, son: note du ddr ou du tr, ou null }
    comprendre: async (x, k, choix4) => { const c = {}; if (choix4) for (const m of choix4) { const e = K.find(q => W[q][0] === m); c[m] = e ? FORMES[e].split(' ') : [simple(m)]; } else { for (const q of K) c[W[q][0]] = FORMES[q].split(' '); for (const m of W[k][4]) c[m] ??= [simple(m)]; } if (ITALIEN[k]) c['§'] = ITALIEN[k].split(' ');
      const b = BLEU[k], r = window.__oreille ? window.__oreille(k, c) : await new Promise((ok, non) => { const id = ++n; att[id] = d => d.err ? non(Error(d.err)) : ok(d); w.postMessage({ id, x, mots: c, tr: b && b.slice(1) }); });
      const vise = W[k][0], l = Object.entries(r.sc).sort((p, q) => q[1] - p[1]), [m, s] = l[0], ec = r.sc[vise] - Math.max(...l.filter(e => e[0] !== vise).map(e => e[1])); let d;
      if (choix4) { const q = l.filter(e => e[0] !== '§'); d = { m: q[0][0], v: q[0][1] - q[1][1] < 1 ? 'doute' : 'choix' }; } else d = { m, v: ec >= OUI ? 'oui' : m === '§' ? 'italien' : s - r.sc[vise] >= NET ? 'non' : 'doute' };
      if (m === '§' && d.v !== 'choix') d.it = ITALIEN[k].split(' ')[0]; if (d.v === 'oui') d.m = vise; d.son = b && d.m === vise ? r.note ?? V.noter(b[0], r.f) : null; d.ms = r.ms; return d; },
    noter: (g, f) => { const s = sons[g]; let r = s.b; for (let i = 0; i < f.length; i++) r += (f[i] - s.mu[i]) * s.is[i] * s.w[i]; return r; },
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { V.stop(); V.fermer(); } });
  return V;
}
