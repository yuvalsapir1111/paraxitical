"""PARAXITICAL, The Cursed Reliquary: the tiling close-up surfaces (rings of mail, wool, cracked skin, rust...).
Writes assets/models/surfaces.webp: 15 tiles of 256 x 256 in a column, in the order of kit.PAT.
red, green: the slope of the surface; blue: how light or dark the paint is there (half = unchanged)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from kit import PAT
N = 256; u = (np.arange(N) + .5) / N; X, Y = np.meshgrid(u, u)


def tn(f, seed=0, fy=None):  # tiling value noise, f cells across
    fy = fy or f; g = np.random.RandomState(seed).rand(fy, f); x, y = X * f, Y * fy; i, j = np.floor(x).astype(int), np.floor(y).astype(int); a, b = x - i, y - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    G = lambda p, q: g[(j + q) % fy, (i + p) % f]; return (G(0, 0) * (1 - a) + G(1, 0) * a) * (1 - b) + (G(0, 1) * (1 - a) + G(1, 1) * a) * b
def tf(f, seed=0, o=4, fy=None): return sum(tn(f * 2 ** i, seed + i, (fy or f) * 2 ** i) * .5 ** i for i in range(o)) / sum(.5 ** i for i in range(o))
def cells(n, seed):  # tiling Worley: nearest and second distances
    p = np.random.RandomState(seed).rand(n, 2); d = np.full((2, N, N), 9.)
    for q in p: dx = np.abs(X - q[0]); dy = np.abs(Y - q[1]); e = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)); d[1] = np.minimum(d[1], np.maximum(e, d[0])); d[0] = np.minimum(d[0], e)
    return d * np.sqrt(n)
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
H, A = {}, {}
H['none'] = .25 * tf(8, 1); A['none'] = .46 + .1 * tf(6, 2)
# mail: real rings, each through its neighbours
n = 8; h = np.zeros((N, N))
for r in range(-1, 2 * n + 1):
    for c in range(-1, n + 1):
        cx, cy = (c + .5 * (r % 2) + .5) / n, (r + .5) / (2 * n) ; dx, dy = (X - cx) * n, (Y - cy) * n; q = np.hypot(dx, dy * 1.05); t = np.clip(1 - ((q - .44) / .14) ** 2, 0, 1) ** .5; h = np.maximum(h, t * (.62 + .38 * np.sin(np.arctan2(dy, dx) + (.6 if r % 2 else 2.5))))
H['mail'] = h * 1.5; A['mail'] = .16 + .42 * h + .06 * tf(6, 4)
wv = lambda k: np.where((np.floor(X * k) + np.floor(Y * k)) % 2 > 0, np.abs(np.sin(np.pi * X * k)) * (.6 + .4 * np.abs(np.sin(np.pi * Y * k))), np.abs(np.sin(np.pi * Y * k)) * (.6 + .4 * np.abs(np.sin(np.pi * X * k))))
w = wv(48); H['quilt'] = .35 * w + .8 * tf(5, 6); A['quilt'] = .36 + .12 * w + .16 * tf(5, 7)
g = tf(18, 8, 4, 3); k = S(.42, .5, np.abs(((tf(9, 9, 2, 2) * 7) % 1) - .5)); H['wood'] = 1.6 * g + .7 * k; A['wood'] = .27 + .3 * g + .1 * k  # the grain runs along y
p = tf(10, 11); d = cells(60, 12)[0]; H['metal'] = .9 * p - .5 * S(.35, .1, d) + .12 * tf(60, 13, 1, 8); A['metal'] = .36 + .24 * p - .1 * S(.35, .1, d)
d = cells(420, 14); H['skin'] = .5 * S(0, .3, d[1] - d[0]) + .5 * tf(10, 15); A['skin'] = .4 + .07 * S(0, .25, d[1] - d[0]) + .1 * tf(7, 16)
w = wv(36); fz = tf(40, 17, 2); H['cloth'] = .6 * w + .7 * fz + .8 * tf(4, 18); A['cloth'] = .3 + .13 * w + .12 * fz + .12 * tf(4, 18)
d = cells(22, 19); H['stone'] = 2.2 * tf(7, 20, 5) + .35 * S(0, .2, d[1] - d[0]); A['stone'] = .24 + .4 * tf(7, 20, 5) + .04 * S(0, .1, d[1] - d[0])
d = cells(150, 21); H['leather'] = .9 * S(0, .4, d[1] - d[0]) + .7 * tf(6, 22); A['leather'] = .34 + .12 * S(0, .35, d[1] - d[0]) + .14 * tf(6, 22)
s = tf(70, 23, 2, 3); H['hair'] = 1.5 * s; A['hair'] = .22 + .52 * s
d = cells(90, 24); H['chitin'] = -.6 * S(.35, .1, d[0]) + .5 * tf(5, 25) + .25 * tf(50, 26, 1, 6); A['chitin'] = .4 + .16 * tf(5, 25) - .08 * S(.35, .1, d[0])
s = tf(30, 27, 3, 5); H['bone'] = .8 * s + .5 * tf(7, 28); A['bone'] = .3 + .22 * s + .14 * tf(7, 28)
s = tf(48, 29, 2, 6); H['fur'] = 2 * s; A['fur'] = .16 + .62 * s
d = cells(70, 30); H['wet'] = .8 * tf(9, 31, 3) + .3 * S(0, .3, d[1] - d[0]); A['wet'] = .4 + .18 * tf(6, 32)
H['gold'] = .8 * tf(9, 33) + .3 * tf(40, 34, 2); A['gold'] = .34 + .3 * tf(9, 33)
AMP = dict(mail=9, metal=7, stone=12, wood=9, hair=9, fur=9, cloth=7, quilt=6, leather=7, bone=6)
out = np.zeros((N * 15, N, 3), np.uint8)
for name, i in PAT.items():
    h = H[name] * AMP.get(name, 6) / 256 * 4; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 4; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 4
    a = A[name]; a = np.clip(a * .5 / a.mean(), 0, 1); out[i * N:(i + 1) * N] = np.stack([np.clip(.5 + gx * .5, 0, 1), np.clip(.5 + gy * .5, 0, 1), a], -1) * 255
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models/surfaces.webp'); Image.fromarray(out).save(p, quality=88, method=6); Image.fromarray(out).save('/tmp/w/surf.png'); print(os.path.getsize(p))
