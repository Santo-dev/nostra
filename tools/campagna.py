"""Peint la campagne lointaine de la Vallée : parcelles irrégulières, haies, murets, oliveraies, garrigue. python3 tools/campagna.py
→ decor/campagna.webp (carré de 600 m qui se répète sans raccord) et culline.js (les arbres et les fermes des collines)."""
import json, pathlib, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
ROOT = pathlib.Path(__file__).resolve().parent.parent; T = 600.; N = 1024; R = np.random.default_rng(12)
def bruit(l, s, p=1.1):  # bruit sans raccord, taille moyenne l mètres, écart type 1
    f = np.fft.fftfreq(N, T / N); k = np.hypot(*np.meshgrid(f, f)); a = np.exp(-(k * l) ** 2 * .9) * np.minimum(1, (k * l * 2.2) ** p); q = np.random.default_rng(s); r = np.fft.ifft2(np.fft.fft2(q.normal(size=(N, N))) * a).real; return (r - r.mean()) / r.std()
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); H = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)
g = (np.arange(N) + .5) * T / N; X, Z = np.meshgrid(g, g)
# parcelles : cellules irrégulières, plus larges que hautes, bords tordus par le relief
nx, nz = 9, 13; P = np.array([[(i + .5 * (j % 2) + R.uniform(-.36, .36)) * T / nx, (j + R.uniform(-.38, .38) + .5) * T / nz] for j in range(nz) for i in range(nx)]); M = len(P); P = P % T
W = 13 * bruit(70, 1), 13 * bruit(70, 2); w = 2.2 * bruit(12, 3), 2.2 * bruit(12, 4); E = np.array([1, 1.45]); C3 = np.concatenate([P + [a * T, b * T] for a in (-1, 0, 1) for b in (-1, 0, 1)]); tree = cKDTree(C3 * E)
def cel(x, z): d, i = tree.query(np.stack([x, z], -1) * E, k=2); return d, i % M, i
d, I, J = cel(X + W[0] + w[0], Z + W[1] + w[1]); a, b = C3[J[..., 0]] * E, C3[J[..., 1]] * E; bord = (d[..., 1] ** 2 - d[..., 0] ** 2) / (2 * np.linalg.norm(a - b, axis=-1)) / 1.2
PAL = [H(c) for c in ('#cbae64', '#bfa257', '#c8b071', '#a9a052', '#98994e', '#b6a35c', '#8d9450', '#c4a06a')]; kind = R.choice(8, M, p=[.2, .17, .15, .13, .11, .12, .07, .05]); ver = kind_v = np.isin(kind, (3, 4, 6)) & (R.random(M) < .75)
col = np.array([PAL[k] * R.uniform(.95, 1.05) for k in kind]); c = mix(col[I[..., 0]], (col[I[..., 0]] + col[I[..., 1]]) / 2, 1 - ss(0, 5, bord + 1.6 * bruit(5, 5)))
# à l'intérieur : sillons, touffes, taches
an = R.uniform(0, np.pi, M)[I[..., 0]]; s = np.sin((X * np.cos(an) + Z * np.sin(an) + W[0] * .8) * 2 * np.pi / 4.6); c *= (1 + .035 * s * ss(2, 7, bord) * (~ver)[I[..., 0]])[..., None]; c *= (1 + .045 * bruit(28, 6) + .04 * bruit(6, 7) + .035 * bruit(1.6, 8))[..., None]
# la garrigue : là où le terrain n'est pas cultivé, les parcelles se perdent
ga = ss(.35, 1.25, bruit(95, 9) + .35 * bruit(22, 10)); mg = mix(H('#b9a55f'), H('#8f934f'), ss(-1, 1.2, bruit(16, 11))); mg = mix(mg, H('#6f7a40'), .75 * ss(.9, 1.5, bruit(5, 12))); mg = mix(mg, H('#d6c08c'), .6 * ss(1.5, 2.2, bruit(9, 13))); c = mix(c, mg * (1 + .05 * bruit(2, 14))[..., None], ga * .92)
# haies et murets de pierre sèche, jamais continus
lien = (np.minimum(I[..., 0], I[..., 1]) * 37 + np.maximum(I[..., 0], I[..., 1]) * 17) % 10; ha = (lien < 5) * ss(2.6, 1., bord + .5 * bruit(4, 15)) * ss(-.7, .2, bruit(9, 16)) * (1 - ga * .7); mu = (lien > 7) * ss(1., .4, bord) * ss(-.9, -.2, bruit(14, 17)) * (1 - ga)
ombre = np.roll(np.roll(ha, 2, 0), 2, 1); c = c * (1 - .22 * ombre)[..., None]; c = mix(c, H('#68743d') * (1 + .16 * bruit(2.4, 18))[..., None], ha * .9); c = mix(c, H('#dcc9a0'), mu * .7)
# oliveraies : un quadrillage souple, chaque arbre avec son ombre
im = c; px = N / T; yy, xx = np.mgrid[-9:10, -9:10]
for j in range(int(T / 8.5)):
    for i in range(int(T / 8.5)):
        x, z = (i + .5) * 8.57 + R.uniform(-1.1, 1.1), (j + .5) * 8.57 + R.uniform(-1.1, 1.1); q, r = int(z * px) % N, int(x * px) % N
        if not ver[I[q, r, 0]] or bord[q, r] < 5 or ga[q, r] > .5 or R.random() < .12: continue
        rr = R.uniform(1.7, 2.6) * px
        for ox, oz, t, k in ((1.6, 1.3, H('#5c5a30'), .42), (0, 0, H(['#7f8a4c', '#8b9558', '#747f45'][R.integers(3)]), .92)):
            m = ss(1.15, .75, np.hypot(xx - ox, yy - oz) / rr) * k; u = (q + yy) % N, (r + xx) % N; im[u] = mix(im[u], t, m)
(ROOT / 'decor').mkdir(exist_ok=True); Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save(ROOT / 'decor/campagna.webp', quality=80); print('texture', (ROOT / 'decor/campagna.webp').stat().st_size // 1024, 'Ko')
# les arbres en relief, posés sur les mêmes haies et les mêmes oliveraies : [x, z, taille, sorte] (0 olivier, 1 cyprès, 2 buisson)
L = []
def seme(x0, x1, z0, z1, n):
    for _ in range(n * 60):
        if n <= 0: break
        x, z = R.uniform(x0, x1), R.uniform(z0, z1); q, r = int((z % T) * px) % N, int((x % T) * px) % N
        if ha[q, r] > .45: k = 2 if R.random() < .55 else 0; t = R.uniform(.9, 1.5)
        elif ver[I[q, r, 0]] and bord[q, r] > 5 and ga[q, r] < .5: k = 0; t = R.uniform(1.1, 1.7); x, z = round(x / 8.57 - .5) * 8.57 + 4.28, round(z / 8.57 - .5) * 8.57 + 4.28
        elif ga[q, r] > .8 and R.random() < .3: k = 2; t = R.uniform(.7, 1.6)
        else: continue
        if any((x - a) ** 2 + (z - b) ** 2 < 20 for a, b, *_ in L): continue
        L.append([round(x, 1), round(z, 1), round(t, 2), k]); n -= 1
seme(-150, 230, -470, -268, 430); seme(-120, 200, 150, 330, 170)
F = [[58, -352, .5], [-38, -402, -.3], [128, -318, .9], [92, 236, 2.7]]
for x, z, a in F: L += [[round(x + 9 + i * 4.2, 1), round(z + 7 + i * 1.6, 1), round(R.uniform(1., 1.35), 2), 1] for i in range(4)]
L = [l for l in L if l[3] == 1 or all((l[0] - x) ** 2 + (l[1] - z) ** 2 > 150 for x, z, _ in F)]
(ROOT / 'culline.js').write_text('// Écrit par tools/campagna.py : arbres des collines [x, z, taille, sorte] et fermes [x, z, angle]\nexport const ARBRES = ' + json.dumps(L, separators=(',', ':')) + ';\nexport const FERMES = ' + json.dumps(F) + ';\n'); print(len(L), 'arbres')
