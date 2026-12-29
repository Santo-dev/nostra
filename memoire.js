// Mémoire du téléphone. L'iPhone tue la page quand le jeu en prend trop (29 décembre 2026, au retour de la Vallée vers Aragona).
// 1. Une image peinte existe deux fois : dans sa toile et dans la carte graphique. La toile est vidée dès l'envoi.
// 2. Les images du lieu qu'on quitte sont rendues ; elles reviennent pendant le trajet suivant.
// Si three.js redemande une toile vidée, elle est repeinte à l'identique (`refaire`). Contrôle : tests/memoire.py.
export function economie(THREE, t, c, refaire, garder = false) {
  const S = t.source; let peint = false; Object.assign(S, { toile: c, visage: garder, repeint: 0 }); S.vider = () => { if (!peint) c.width = c.height = 0; };
  Object.defineProperty(S, 'data', { configurable: true, get() { if (!c.width && !peint) { peint = true; try { S.repeint++; refaire(); } finally { peint = false; } } return c; }, set() {} });
  if (garder) return t; // visage d'un personnage : repeint sans cesse, sa toile n'est vidée qu'en quittant le lieu
  const suivre = u => { u.onUpdate = () => S.vider(); const clone = u.clone; u.clone = function () { return suivre(clone.call(this)); }; return u; };
  return suivre(t);
}
// Toutes les images dont se servent ces objets
export function texturesDe(objets) {
  const T = new Set(), voir = m => { if (!m) return; for (const v of Object.values(m)) if (v && v.isTexture) T.add(v); if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) T.add(u.value); };
  for (const g of objets) g && g.traverse(o => { for (const m of [o.material, o.customDepthMaterial, o.customDistanceMaterial].flat()) voir(m); });
  return T;
}
// Rend les images de ces objets, sauf celles dont le reste du monde se sert encore
export function liberer(renderer, scene, objets, enPlus = []) {
  const partis = objets.filter(Boolean); if (!partis.length) return; const reste = texturesDe(scene.children.filter(o => !partis.includes(o))), sources = new Set([...reste].map(t => t.source));
  for (const t of [...texturesDe(partis), ...enPlus]) if (!reste.has(t)) { t.dispose(); if (!sources.has(t.source)) t.source.vider?.(); }
}
