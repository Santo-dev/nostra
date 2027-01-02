// Les deux lignes de l'écran de chargement, écrites avant tout le reste. Une ligne par langue du joueur et par sicilien (mêmes codes que dans parole.js).
(() => {
  const TESTI = { fr: ['On arrive…', 'Le jeu se charge'] }, SCN = { agrigentu: 'Stamu arrivannu…' };
  let d = {}; try { d = JSON.parse(localStorage.getItem('nostra-parole')) || {}; } catch {}
  const [f, l] = TESTI[d.lingua] || TESTI.fr, a = document.getElementById('attesa'), p = a.querySelector('p'); document.documentElement.lang = TESTI[d.lingua] ? d.lingua : 'fr';
  a.setAttribute('aria-label', l); p.querySelector('b').textContent = SCN[d.parlata] || SCN.agrigentu; p.querySelector('span').textContent = f;
  window.__attisa = { TESTI, SCN }; // pour tests/testi.py
})();
