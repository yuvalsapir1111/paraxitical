"""PARAXITICAL, The Cursed Reliquary: the film sets. Every place is a small stage inside a gilded relic box: a floor to fight
on, crooked scenery behind it, candles along the front and a painted sky (backdrops.py) at the back.
The places of the three great ones' lands are in lairs.py; they are made with the same command.
  python tools/blender/sets.py [names...] [--shot] [--save]
The light is baked by Cycles into the vertex colours: warm candles in front, cold moon and fog behind.
Set space (same as the game): x right, y up, z toward the camera, metres. The fight uses x -14..14, z -4.5..4.5."""
import sys, os, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import kit
from kit import PAT, rgb, mix, noise, fbm, smooth, rotm, loft, join
STAGE_X, STAGE_Z = 14, 4.5
COL = dict(iron=0x4a4844, rust=0x6b3f28, brass=0xa8803c, gold=0xb88f45, wood=0x4f3a28, oldwood=0x5d5042, bark=0x4a4038, bone=0xb5a585, wax=0xd2bf94, stone=0x716d64, moss=0x4a4c32,
           cloth=0x6a5a48, blood=0x5e1a16, earth=0x3f3226, mud=0x2e251c, leaf=0x57432a, straw=0x8a7444, slate=0x40403e, plaster=0x9a8768, water=0x1c2528, snow=0x9aa0a2, ash=0x4b4642)


class Set:
    def __init__(self, seed=1):
        self.m, self.lights, self.flames, self.glass, self.r = [], [], [], [], np.random.default_rng(seed)

    def u(self, a=0., b=1.): return float(self.r.uniform(a, b))

    def put(self, M, at=(0, 0, 0), rot=(0, 0, 0), s=1.):
        """place a mesh (or a list of them) into the set"""
        M = join(M) if isinstance(M, list) else M; self.m.append({**M, 'v': (M['v'] * s) @ rotm(rot).T.astype(np.float32) + np.asarray(at, np.float32)}); return self

    def flame(self, at, s=1., light=1., col=(1, .55, .22)):
        """a candle flame: the game draws and flickers it, Blender only takes its light"""
        self.flames.append([*map(float, at), float(s)])
        if light: self.lights.append((at, light, col, .06))


def _tone(c, v, amt=.22, f=1.3):
    """uneven old paint: big stains and small speckle"""
    col = c(v[:, 0], v[:, 1], v[:, 2]) if callable(c) else np.tile(rgb(c), (len(v), 1)); k = 1 + amt * fbm(*(v * f + 5).T, 3) + amt * .5 * noise(*(v * 9).T)
    return np.clip(col * k[:, None], 0, 1).astype(np.float32)


def slab(size, c, pat='stone', at=(0, 0, 0), rot=(0, 0, 0), res=.3, wob=.02, wear=.35, taper=0.):
    """a box with hand-cut faces: worn bright edges, a little out of true. taper pulls the top in"""
    sx, sy, sz = size; vs, fs, es, o = [], [], [], 0
    for ax in range(3):
        a, b = [(1, 2), (2, 0), (0, 1)][ax]; na, nb = max(2, int(size[a] / res) + 2), max(2, int(size[b] / res) + 2)
        A, B = np.meshgrid(np.linspace(-.5, .5, na), np.linspace(-.5, .5, nb), indexing='ij'); idx = np.arange(na * nb).reshape(na, nb)
        q = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4)
        for s in (-.5, .5):
            p = np.zeros((na * nb, 3), np.float32); p[:, ax] = s; p[:, a], p[:, b] = A.ravel(), B.ravel(); p *= (sx, sy, sz)
            vs.append(p); t = q if s > 0 else q[:, ::-1]; fs.append(np.r_[t[:, [0, 1, 2]], t[:, [0, 2, 3]]] + o); o += na * nb
            d = np.minimum((.5 - np.abs(p[:, a] / size[a])) * size[a], (.5 - np.abs(p[:, b] / size[b])) * size[b]); es.append(np.exp(-d / .035))
    v = np.concatenate(vs); e = np.concatenate(es)
    if taper: k = 1 - taper * (v[:, 1] / sy + .5); v[:, 0] *= k; v[:, 2] *= k
    v = v @ rotm(rot).T.astype(np.float32) + np.asarray(at, np.float32)
    v += wob * np.stack([noise(*(v * 1.7 + 11).T), noise(*(v * 1.7 + 31).T), noise(*(v * 1.7 + 57).T)], 1)
    col = _tone(c, v); col = np.clip(col * (1 + wear * e[:, None]), 0, 1)
    return dict(v=v.astype(np.float32), f=np.concatenate(fs), c=col, p=np.full(len(v), PAT[pat], np.uint8))


def tube(pts, r, c, pat='wood', n=9, lump=.12, caps=True):
    """a limb through points, lumpy like carved wood"""
    P = np.asarray(pts, float); R = np.broadcast_to(np.asarray(r, float), len(P)).copy(); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    u = np.cross(T[0], (.3, .2, 1.)); u /= np.linalg.norm(u); rings = []; a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    for p, t, q in zip(P, T, R): u = u - t * (u @ t); u /= np.linalg.norm(u) + 1e-9; w = np.cross(t, u); rings.append(p + q * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    if caps: rings = [np.tile(P[0], (n, 1)) + (rings[0] - P[0]) * .02] + rings + [np.tile(P[-1], (n, 1)) + (rings[-1] - P[-1]) * .02]
    M = loft(rings, 0x808080, pat, flip=False); v = M['v']; N = kit.normals(M)
    if np.mean(np.sum(N[n:2 * n] * (v[n:2 * n] - P[0]), 1)) < 0: M['f'] = M['f'][:, ::-1]; N = -N
    if lump: v = v + N * (np.repeat(np.r_[R[0], R, R[-1]] if caps else R, n) * lump * noise(*(v * 5).T))[:, None]
    M['v'] = v.astype(np.float32); M['c'] = _tone(c, v); return M


def lathe(prof, c, pat='stone', n=16, squash=1.):
    """a turned shape: prof is (radius, height) from the bottom up"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); M = loft([np.stack([r * np.cos(a), np.full(n, y), r * np.sin(a) * squash], 1) for r, y in prof], 0x808080, pat, flip=True); M['c'] = _tone(c, M['v']); return M


def rock(r, c, seed=0, n=14, flat=.7, pat='stone'):
    th = np.linspace(0, np.pi, n); a = np.linspace(0, 2 * np.pi, n * 2, endpoint=False); rings = []
    for t in th: d = np.stack([np.sin(t) * np.cos(a), np.full_like(a, -np.cos(t)), np.sin(t) * np.sin(a)], 1); k = 1 + .35 * fbm(*(d * 1.4 + seed * 7.7).T, 3) + .12 * np.abs(noise(*(d * 3.1 + seed).T)); rings.append(d * k[:, None] * r * (1, flat, 1))
    M = loft(rings, 0x808080, pat, flip=True); M['c'] = _tone(c, M['v'] + seed); return M


def cloth(w, h, c, sag=.12, torn=.5, seed=0, n=12):
    """a hanging rag: folds, a torn lower edge"""
    m = int(h / w * n) + 3; X, Y = np.meshgrid(np.linspace(-.5, .5, n), np.linspace(0, 1, m)); low = 1 - torn * .35 * (noise(X[0] * 7 + seed * 3.1, seed, 0) * .5 + .5) - torn * .2 * (noise(X[0] * 21 + seed, 1, 3) * .5 + .5); y = -Y * low * h
    P = np.stack([X * w * (1 - .15 * Y), y, sag * np.sin(X * 14 + seed) * (.2 + Y) + .08 * noise(X * 3, Y * 4, seed)], -1); M = loft(P, 0x808080, 'cloth', closed=False, thick=.015); M['c'] = _tone(c, M['v'], .35, 2.5); return M


# ---- things ----
def candle(S, x, y, z, h=.3, r=.055, light=.0, lit=True):
    """a wax stump with its spill; most only glow, a few carry real light"""
    M = [lathe([(r * 1.9, 0), (r * 1.7, .015), (r * 1.15, .05), (r, .1), (r * .97, h * .8), (r * .9, h), (r * .5, h - .015), (.004, h - .02)], COL['wax'], 'skin', 9)]
    for _ in range(3): a, q = S.u(0, 6.28), S.u(.3, .8); M.append(tube([(math.cos(a) * r * .95, h * .98, math.sin(a) * r * .95), (math.cos(a) * r * 1.12, h * (1 - q * .5), math.sin(a) * r * 1.12), (math.cos(a) * r * 1.15, h * (1 - q), math.sin(a) * r * 1.15)], [.012, .015, .02], COL['wax'], 'skin', 5, 0))
    S.put(M, (x, y, z), (S.u(-.05, .05), S.u(0, 6), S.u(-.05, .05)))
    if lit: S.flame((x, y + h + .07, z), S.u(.8, 1.15), light)


def candles(S, x, z, n=6, y=0, spread=.45, light=1.):
    """a huddle of stumps; one light stands for the lot, so the bake stays clean"""
    for i in range(n): a = i * 2.4; q = spread * math.sqrt(i / max(1, n)); candle(S, x + math.cos(a) * q, y, z + math.sin(a) * q * .7, S.u(.12, .5) * (1 - .4 * i / n), S.u(.045, .075), 0, S.u() < .85)
    S.lights.append(((x, y + .75, z), light * (.6 + n * .1), (1, .55, .22), .15))


def limb(r, p, d, L, w, depth, out, c, twist=.55, droop=0.):
    """one bough and all that grows from it"""
    n = max(4, int(L / .28)); P, R = [np.array(p, float)], [w]; d = np.array(d, float)
    for i in range(n): d = d + r.normal(0, twist / math.sqrt(n) * .8, 3) + (0, -droop / n, 0); d /= np.linalg.norm(d); P.append(P[-1] + d * L / n); R.append(w * (1 - .72 * (i + 1) / n))
    out.append(tube(P, R, c, 'wood', 10 if w > .16 else 7 if w > .06 else 5, .2 if w > .1 else .08))
    if depth: 
        for k in range(int(r.integers(2, 5))): i = int(r.integers(n // 3, n + 1)); e = r.normal(0, 1, 3); e = d * .55 + e / np.linalg.norm(e) * .8 + (0, .12, 0); limb(r, P[i], e / np.linalg.norm(e), L * r.uniform(.42, .7), R[i] * .72, depth - 1, out, c, twist * 1.15, droop)
    return P


def tree(S, x, z, h=6., w=.38, depth=3, lean=0., c=None, roots=5, droop=.25):
    c = c or COL['bark']; out = []; P = limb(S.r, (0, 0, 0), (lean, 1, S.u(-.1, .1)), h * .62, w, depth, out, c, .5, droop)
    for i in range(roots): a = i / roots * 6.28 + S.u(-.4, .4); L = S.u(.7, 1.5) * w * 2.6; d = np.array([math.cos(a), 0, math.sin(a)]); out.append(tube([d * 0 + (0, w * 1.4, 0), d * w * .9 + (0, w * .6, 0), d * L * .7 + (0, .05, 0), d * L * 1.2 + (0, -.12, 0)], [w * .6, w * .45, w * .26, w * .1], c, 'wood', 7, .2))
    S.put(out, (x, 0, z), (0, S.u(0, 6.28) if not lean else 0, 0)); return P


def hanged(S, x, y, z, L=1.2, kind='cage'):
    """what hangs from the boughs: an iron cage, a shroud, a noose or a bundle of bones"""
    M = [tube([(0, 0, 0), (.01, -L / 2, .01), (0, -L, 0)], .018, 0x6b5c42, 'cloth', 5, 0)]
    if kind == 'cage':
        for i in range(8): a = i / 8 * 6.28; M.append(tube([(0, -L, 0), (.26 * math.cos(a), -L - .18, .26 * math.sin(a)), (.3 * math.cos(a), -L - .8, .3 * math.sin(a)), (.2 * math.cos(a), -L - 1.15, .2 * math.sin(a))], .016, COL['rust'], 'metal', 5, 0))
        for q, Y in ((.27, .2), (.3, .75), (.2, 1.15)): a = np.linspace(0, 6.28, 17); M.append(tube(np.stack([q * np.cos(a), np.full(17, -L - Y), q * np.sin(a)], 1), .02, COL['rust'], 'metal', 5, 0))
        M += [rock(.1, COL['bone'], 3, 8, 1, 'bone'), ]; M[-1]['v'] += (0, -L - .98, .02); M += [slab((.05, .4, .05), COL['bone'], 'bone', (.08, -L - .85, 0), (0, 0, .4), .2)]
    elif kind == 'shroud':
        q = [(.03, 0), (.12, .08), (.15, .2), (.1, .33), (.2, .48), (.23, .75), (.2, 1.1), (.15, 1.45), (.1, 1.62), (.02, 1.66)]; b = lathe([(a, -L - y) for a, y in q[::-1]], COL['cloth'], 'cloth', 12, .75); b['v'] += .03 * noise(*(b['v'] * 6).T)[:, None]; M.append(b)
        for Y in (.33, .8, 1.3): a = np.linspace(0, 6.28, 13); M.append(tube(np.stack([.2 * np.cos(a), -L - Y + .02 * np.sin(a * 2), .16 * np.sin(a)], 1), .018, 0x6b5c42, 'cloth', 5, 0))
    elif kind == 'noose': a = np.linspace(-1.57, 4.71, 15); M.append(tube(np.stack([.13 * np.cos(a), -L - .16 - .18 * np.sin(-a), 0 * a], 1), .02, 0x6b5c42, 'cloth', 6, 0))
    else:
        for i in range(5): M.append(tube([(0, -L, 0), (S.u(-.1, .1), -L - .3, S.u(-.1, .1)), (S.u(-.14, .14), -L - S.u(.4, .7), 0)], [.02, .018, .03], COL['bone'], 'bone', 6, .1))
    S.put(M, (x, y, z), (S.u(-.05, .05), S.u(0, 3), S.u(-.06, .06)))


def gallows(S, x, z, h=4.2, ry=0.):
    M = [slab((.3, h, .3), COL['oldwood'], 'wood', (0, h / 2, 0), (0, 0, .03)), slab((2.3, .26, .26), COL['oldwood'], 'wood', (.85, h - .15, 0), (0, 0, -.03)), slab((1.3, .18, .18), COL['oldwood'], 'wood', (.42, h - .6, 0), (0, 0, .78)), slab((1.7, .16, 1.7), COL['oldwood'], 'wood', (0, .1, 0), (0, .1, 0))]
    S.put(M, (x, 0, z), (0, ry, 0)); hanged(S, x + 1.6 * math.cos(ry), h - .25, z - 1.6 * math.sin(ry), .8, 'noose')


def fence(S, x0, x1, z, h=1.5, kind='iron'):
    n = int(abs(x1 - x0) / .32); M = []
    for i in range(n + 1):
        if S.u() < .1: continue
        x = x0 + (x1 - x0) * i / n; H = h * S.u(.85, 1.12); t = S.u(-.07, .07)
        if kind == 'iron': M += [tube([(x, 0, z), (x + t, H * .8, z), (x + t * 1.3, H, z)], [.022, .022, .02], COL['rust'], 'metal', 5, 0), lathe([(.045, 0), (.05, .05), (.02, .1), (.002, .2)], COL['rust'], 'metal', 6)]; M[-1]['v'] += (x + t * 1.3, H - .02, z)
        else: M.append(slab((.16, H, .05), COL['oldwood'], 'wood', (x, H / 2, z), (S.u(-.08, .08), 0, t * 1.5), .3))
    for y in (.3, .8): M.append(tube([(x0, h * y, z), ((x0 + x1) / 2, h * y - .05, z + .02), (x1, h * y, z)], .025, COL['rust'], 'metal', 5, 0) if kind == 'iron' else slab((abs(x1 - x0), .1, .06), COL['oldwood'], 'wood', ((x0 + x1) / 2, h * y, z - .05), (0, 0, S.u(-.02, .02))))
    S.put(M)


def grave(S, x, z, kind=0, h=1.1, c=None):
    c = c or COL['stone']; r = (S.u(-.14, .1), S.u(-.4, .4), S.u(-.16, .16))
    if kind == 0: M = [slab((.75, h, .18), c, at=(0, h / 2, 0), res=.12), lathe([(.375, 0), (.375, .18)], c, n=20)]; q = M[1]['v']; M[1]['v'] = np.stack([q[:, 0], np.maximum(q[:, 2], 0) + h, q[:, 1] - .09], 1); M[1]['f'] = M[1]['f']; M.append(rock(.36, c, 5, 10, 1)); M[-1]['v'] = M[-1]['v'] * (1, .95, .22) + np.float32((0, h, 0))
    elif kind == 1: M = [slab((.17, h * 1.5, .15), c, at=(0, h * .75, 0), res=.15), slab((.8, .17, .15), c, at=(0, h * 1.1, 0), res=.15), slab((.6, .22, .4), c, at=(0, .1, 0), res=.2)]
    else: M = [slab((.13, h * 1.4, .1), COL['oldwood'], 'wood', (0, h * .7, 0), res=.2), slab((.7, .12, .08), COL['oldwood'], 'wood', (0, h * 1.05, .05), (0, 0, .12), .2)]
    S.put(M, (x, -.03, z), r)


def column(S, x, z, h=7., r=.42, c=None, broken=False):
    c = c or COL['stone']; M = [slab((r * 3, .4, r * 3), c, at=(0, .2, 0), res=.25), lathe([(r * 1.4, .4), (r * 1.45, .55), (r * 1.1, .7), (r * 1.2, .8), (r, .95)], c, n=20)]
    for i in range(8): a = i / 8 * 6.283; M.append(tube([(math.cos(a) * r * .72, y, math.sin(a) * r * .72) for y in np.linspace(.85, h, max(4, int(h / .5)))], r * .36, c, 'stone', 8, .06))
    if broken: M.append(rock(r * 1.05, c, x, 10, .6)); M[-1]['v'] += np.float32((0, h - .05, 0))
    else: M += [lathe([(r, h - .1), (r * 1.15, h), (r * 1.1, h + .1), (r * 1.6, h + .45), (r * 1.7, h + .55)], c, n=16), slab((r * 3.4, .25, r * 3.4), c, at=(0, h + .67, 0), res=.25)]
    S.put(M, (x, 0, z), (0, .39, S.u(-.025, .025)))


def arch_pts(w, h, n=11):
    """a pointed arch from the left foot over the top to the right foot; h is where it springs, its point is ~.85 w above"""
    P = [(-w / 2, 0.)]; 
    for t in np.linspace(0, 1.05, n): P.append((w / 2 - w * math.cos(t), h + w * math.sin(t)))
    k = [p for p in P if p[0] <= 0]; k.append((0, h + w * .866)); return k + [(-x, y) for x, y in k[:-1][::-1]]


def arch(S, x, z, w=3., h=3., t=.35, c=None, ry=0., ruin=1.):
    """a gothic arch of ribbed stone; ruin < 1 leaves part of it standing"""
    c = c or COL['stone']; P = arch_pts(w, h); P = [(0 + p[0], p[1], 0) for p in P]; Q = []
    for a, b in zip(P[:-1], P[1:]): n = max(1, int(np.hypot(b[0] - a[0], b[1] - a[1]) / .4)); Q += [np.array(a) + (np.array(b) - a) * i / n for i in range(n)]
    Q = Q[:int(len(Q) * ruin)] + ([np.array(P[-1])] if ruin >= 1 else []); M = []
    for dz, dr, rr in ((0, 0, t), (.8 * t, .25 * t, t * .45), (-.8 * t, .25 * t, t * .45)): M.append(tube([q * (1 - dr / w, 1, 1) + (0, 0, dz) for q in Q], rr, c, 'stone', 9, .1))
    S.put(M, (x, 0, z), (0, ry, 0))


def window(S, x, y, z, w=1.6, h=2.4, cols=(0x8a3a22, 0xb07a34, 0x3a5a78, 0x6e2a2a), light=1., c=None, ry=0.):
    """a leaded stained-glass window: the glass is lit from behind"""
    c = c or COL['stone']; P = arch_pts(w, h); M = [tube([(a, b, 0) for a, b in P] + [(-w / 2, 0, 0)], .13, c, 'stone', 8, .08)]; top = h + w * .866; nx, ny = 5, int(top / .3); G = []
    inside = lambda X, Y: abs(X) < w / 2 if Y < h else (abs(X) + w / 2) ** 2 + (Y - h) ** 2 < w * w
    for j in range(ny):
        for i in range(nx):
            X, Y = (i + .5) / nx * w - w / 2, (j + .5) / ny * top
            if inside(X, Y): k = rgb(cols[int(S.r.integers(len(cols)))]) * S.u(.7, 1.35); q = slab((w / nx * .96, top / ny * .96, .03), 0xffffff, 'none', (X + S.u(-.02, .02), Y, 0), (0, 0, S.u(-.08, .08)), 1, 0, 0); q['c'][:] = np.clip(k, 0, 1); G.append(q)
    for i in range(1, nx): X = i / nx * w - w / 2; M.append(tube([(X, 0, .02), (X, h + math.sqrt(max(.01, w * w - (abs(X) + w / 2) ** 2)), .02)], .018, 0x2a2826, 'metal', 4, 0))
    R = rotm((0, ry, 0)); S.put(M, (x, y, z), (0, ry, 0)); g = join(G); g['v'] = (g['v'] @ R.T + (x, y, z)).astype(np.float32); S.glass.append(g)
    if light: S.lights.append((np.array((x, y + h * .7, z)) + R @ (0, 0, .8), light, tuple(np.clip(rgb(cols[1]) * 1.4, 0, 1)), .7))


def wall(S, x0, x1, z, h=3., c=None, t=.5, ruin=.4, ry=0., brick=.62):
    """courses of rough blocks; the top is broken away"""
    c = c or COL['stone']; M = []; y = 0; row = 0
    while y < h:
        H = S.u(.32, .44); x = x0 - S.u(0, brick)
        while x < x1:
            W = S.u(.7, 1.3) * brick; a, b = max(x, x0), min(x + W, x1); x += W
            if b - a < .12: continue
            if y > h * (1 - ruin * (.5 + .5 * float(noise((a + b) / 2 * .5 + z, 3.3, h)))): continue
            M.append(slab((b - a - .03, H - .03, t * S.u(.85, 1.1)), mix(c, 0x3c3a34, S.u(0, .35)), 'stone', ((a + b) / 2, y + H / 2, S.u(-.03, .03)), (0, S.u(-.03, .03), S.u(-.015, .015)), .3, .015))
        y += H; row += 1
    if M: S.put(M, (0, 0, z), (0, ry, 0))


def chapel(S, x, z, s=1., ry=0., c=None, lit=True):
    """a crooked little chapel: leaning walls, a steep roof, a bent spire"""
    c = c or COL['stone']; R = rotm((0, ry, 0)); at = lambda p: tuple(np.array((x, 0, z)) + R @ (np.array(p) * s)); T = Set(int(abs(x * 31 + z * 7)) + 3)
    wall(T, -1.7, 1.7, 1.4, 3., c, .4, 0); T.put(slab((.4, 3., 2.8), c, at=(-1.7, 1.5, 0))); T.put(slab((.4, 3., 2.8), c, at=(1.7, 1.5, 0)))
    for sd in (-1, 1):
        for i in range(6): T.put(slab((.52, .07, 3.4), mix(COL['slate'], COL['wood'], T.u(0, .5)), 'wood', (sd * (1.95 - i * .345), 2.75 + i * .5, 0), (0, 0, -sd * .96), .35, .03))
    T.put(slab((3.3, 1.7, .3), c, at=(0, 3.7, 1.35), taper=.9)); T.put(slab((.95, 2.6, .95), c, at=(0, 6., .4), rot=(0, 0, .04), taper=.12)); T.put(lathe([(.85, 0), (.45, 1.1), (.18, 2.3), (.02, 3.4)], COL['slate'], 'wood', 7), (.02, 7.2, .4), (.03, 0, .09))
    T.put([slab((.06, .8, .06), COL['rust'], 'metal', (0, .4, 0)), slab((.42, .06, .06), COL['rust'], 'metal', (0, .5, 0))], (-.28, 10.4, .5)); T.put(slab((1.1, 2., .12), COL['oldwood'], 'wood', (0, 1., 1.66))); T.put(tube([(a, b, 1.7) for a, b in arch_pts(1.2, 1.7)], .12, c, 'stone', 7))
    if lit: window(T, 0, 3.05, 1.62, .7, .7, light=0)
    for m in T.m: S.put(m, (x, 0, z), (0, ry, 0), s)
    for g in T.glass: g['v'] = ((g['v'] * s) @ R.T + (x, 0, z)).astype(np.float32); S.glass.append(g)
    if lit: S.lights.append((at((0, 3.4, 2.6)), 2.2 * s, (1, .5, .2), .3))


def tomb(S, x, z, ry=0., c=None, lid=True, L=2.2):
    c = c or COL['stone']; M = [slab((L + .3, .22, 1.25), c, at=(0, .11, 0)), slab((L, .75, .95), c, at=(0, .58, 0), res=.15)]
    for i in range(5):
        for s in (-1, 1): M.append(slab((.12, .7, .07), c, at=(-L / 2 + .15 + i * (L - .3) / 4, .58, s * .5), res=.2))
    if lid:  # a sleeping knight carved on the lid
        M += [slab((L + .2, .16, 1.1), c, at=(.12, 1.03, .05), rot=(0, .09, .02), res=.2)]; k = kit.Sculpt(); k.cap((-.15, 1.2, 0), (.35, 1.2, 0), .2, .17, c=c, pat='stone', k=.05).cap((-.2, 1.2, 0), (-.9, 1.16, 0), .17, .1, c=c, pat='stone', k=.06).ell((.62, 1.22, 0), (.14, .13, .12), c=c, pat='stone', k=.04).cap((.3, 1.3, .16), (.0, 1.36, .02), .06, .05, c=c, pat='stone', k=.03).cap((.3, 1.3, -.16), (.0, 1.36, -.02), .06, .05, c=c, pat='stone', k=.03).box((.62, 1.13, 0), (.2, .05, .22), c=c, pat='stone', k=.02); m = k.mesh(.03); m['c'] = _tone(c, m['v']); M.append(m)
    S.put(M, (x, 0, z), (0, ry, 0))


def pew(S, x, z, ry=0., L=2.6, fallen=False):
    w = COL['wood']; M = [slab((L, .08, .42), w, 'wood', (0, .48, 0)), slab((L, .62, .07), w, 'wood', (0, .85, -.24), (-.14, 0, 0))] + [slab((.09, 1.1, .55), w, 'wood', (s * L / 2, .55, -.05), res=.2) for s in (-1, 1)]
    S.put(M, (x, .55 if fallen else 0, z), (1.45 if fallen else 0, ry, 0))


SKULLS = {}


def skulls(S, x, z, n=9, y=0., res=.013):
    for i in range(n):
        a, q = S.u(0, 6.28), .12 * math.sqrt(i) * S.u(.8, 1.1); k = kit.Sculpt(); k.ell((0, .1, 0), (.1, .095, .085), c=COL['bone'], pat='bone').box((.055, .035, 0), (.045, .04, .05), c=COL['bone'], pat='bone', k=.04).ell((.095, .085, .035), .024, c=0x15100c, sub=True, k=.01).ell((.095, .085, -.035), .024, c=0x15100c, sub=True, k=.01).ell((.105, .055, 0), (.012, .02, .012), c=0x15100c, sub=True, k=.01)
        if res not in SKULLS: SKULLS[res] = k.mesh(res)
        S.put(SKULLS[res], (x + math.cos(a) * q, y + (.13 if i < n // 3 and n > 6 else 0), z + math.sin(a) * q), (S.u(-.4, .4), S.u(-3.1, .6), S.u(-.4, .4)), S.u(.95, 1.2))


def reeds(S, x, z, n=14, h=1.6, c=COL['straw'], spread=.6):
    M = []
    for i in range(n): a, b = S.u(-spread, spread), S.u(-spread, spread) * .6; l, k = S.u(-.35, .35), h * S.u(.5, 1.1); M.append(tube([(a, -.05, b), (a + l * .3, k * .55, b), (a + l, k, b + l * .3)], [.014, .011, .003], c, 'hair', 4, 0))
    for i in range(n // 4): a, b = S.u(-spread, spread), S.u(-spread, spread) * .5; k = h * S.u(.8, 1.1); M += [tube([(a, -.05, b), (a + .05, k, b)], .012, c, 'hair', 4, 0), tube([(a + .05, k - .05, b), (a + .06, k + .22, b)], .035, COL['wood'], 'fur', 6)]
    S.put(M, (x, 0, z))


def banner(S, x, z, h=4.6, c=COL['blood'], w=1.1, lean=0.):
    M = [tube([(0, 0, 0), (lean * .5, h / 2, 0), (lean, h, 0)], .05, COL['oldwood'], 'wood', 7), tube([(lean - w * .6, h - .25, .05), (lean + w * .6, h - .2, .05)], .035, COL['oldwood'], 'wood', 6), lathe([(.02, 0), (.09, .08), (.05, .2), (.004, .45)], COL['brass'], 'gold', 8)]; M[2]['v'] += np.float32((lean, h - .05, 0)); q = cloth(w, h * .55, c, seed=x); q['v'] += np.float32((lean, h - .25, .07)); S.put(M + [q], (x, 0, z), (0, S.u(-.3, .3), 0))


def brazier(S, x, z, h=1.25, light=5.):
    M = [lathe([(.1, h - .28), (.34, h - .12), (.4, h + .06), (.36, h + .06), (.28, h - .06), (.01, h - .1)], COL['rust'], 'metal', 14)] + [tube([(.28 * math.cos(a), h - .1, .28 * math.sin(a)), (.1 * math.cos(a), h * .5, .1 * math.sin(a)), (.36 * math.cos(a), 0, .36 * math.sin(a))], .028, COL['iron'], 'metal', 6, 0) for a in (.4, 2.5, 4.6)] + [rock(.1, 0x1c1512, i, 7) for i in range(6)]
    for i, m in enumerate(M[-6:]): m['v'] += np.float32((.17 * math.cos(i), h + .02, .17 * math.sin(i)))
    S.put(M, (x, 0, z)); S.flames += [[x, h + .28, z, 3.4], [x + .1, h + .18, z + .08, 2.2], [x - .12, h + .16, z + .02, 2.]]; S.lights.append(((x, h + .55, z), light, (1, .45, .16), .2))


def spike(S, x, z, h=2.2, head=True):
    S.put(tube([(0, 0, 0), (.04, h * .6, 0), (.02, h, .02)], [.06, .05, .012], COL['oldwood'], 'wood', 6), (x, 0, z), (S.u(-.1, .1), 0, S.u(-.12, .12)))
    if head: skulls(S, x, z, 1, h - .2)


# ---- the box itself ----
def reliquary(S):
    """the gilded front lip with its relief and candles, and the open doors at the sides"""
    g, b = COL['gold'], COL['brass']; Z = 6.05; L = 21.
    S.put([slab((L * 2, .16, .5), g, 'gold', (0, .06, Z), res=.35, wob=.012), slab((L * 2, .9, .34), b, 'gold', (0, -.45, Z + .02), res=.35, wob=.02), tube([(x, .17, Z + .2) for x in np.arange(-L, L + .1, .6)], .07, g, 'gold', 8, .15), tube([(x, .17, Z - .2) for x in np.arange(-L, L + .1, .6)], .05, g, 'gold', 8, .15)])
    for i, x in enumerate(np.arange(-15.6, 15.7, 1.3)):  # bosses and little garnets along it
        S.put(lathe([(.16, 0), (.15, .05), (.09, .09), (.01, .1)], g, 'gold', 10), (x, .14, Z)); 
        if i % 2: S.put(rock(.075, 0x6a1512, i, 8, .8, 'wet'), (x, .24, Z))
    for x, n in ((-13.2, 9), (-9.2, 5), (-4.9, 4), (4.6, 4), (9., 6), (13.3, 9)): candles(S, x, Z - .02, n, .14, .42, 1.5)
    for s in (-1, 1):  # the doors: tall gilded leaves with a painted saint worn to a ghost
        T = Set(5 + s); w, h = 3.4, 6.6; P = arch_pts(w, h * .62); T.put(slab((w, h * .62, .16), 0x3a2016, 'wood', (0, h * .31, 0), res=.3)); 
        T.put([tube([(a, c, .12) for a, c in P] + [(-w / 2, 0, .12)], .15, g, 'gold', 9, .1), tube([(a * .8, .3 + c * .86, .12) for a, c in P] + [(-w * .4, .3, .12)], .06, g, 'gold', 7, .1)])
        q = kit.Sculpt(); q.ell((0, 4., .1), (.34, .42, .13), c=0x9a7c58, pat='skin').tor((0, 4.05, .06), .62, .05, rot=(1.57, 0, 0), c=g, pat='gold').cap((0, 3.4, .06), (0, 1., .06), .5, .85, flat=(2, .25), c=0x5a2018, pat='cloth', k=.1).cap((-.4, 2.9, .2), (.05, 2.5, .3), .13, .1, c=0x6a5030, pat='cloth', k=.05).cap((.4, 2.9, .2), (-.05, 2.55, .3), .13, .1, c=0x6a5030, pat='cloth', k=.05).ell((0, 2.62, .33), (.12, .2, .09), c=0x9a7c58, pat='skin', k=.04); m = q.mesh(.045); m['c'] = _tone(lambda X, Y, Zz: m['c'], m['v'], .35, 2); T.put(m)
        for m in T.m: S.put(m, (s * 16.6, 0, 1.2), (0, -s * 1.12, 0))


def wetter(w, base='stone'):
    """pattern bytes for a floor with puddles: how wet it is, 0..1, on top of stone (128+) or grass (64+), so the water's edge is smooth in the game"""
    return np.rint((128 + np.clip(w, 0, 1) * 127) if base == 'stone' else (64 + np.clip(w, 0, 1) * 63)).astype(np.uint8)


def ground(S, fn, x=22., z0=-15., z1=5.95, res=.17, h=None, pat='stone'):
    """the floor: fn(x, z) -> colour and pattern per point; h(x, z) its bumps (kept flat where the fight is)"""
    def side(lim, r0, grow): p = [0.]; 
    xs = np.r_[-x:-15:.4, -15:15.01:res, 15.4:x:.4]; zs = np.r_[z0:-6:.3, -6:z1 + .01:res]; X, Z = np.meshgrid(xs, zs); quiet = smooth(4.6, 7.5, -Z); H = h(X, Z, quiet) if h else .05 * fbm(X * .8, 0, Z * .8) * (0.3 + quiet)
    P = np.stack([X, H, Z], -1).astype(np.float32); M = loft(P, 0x808080, pat, closed=False); n = kit.normals(M)
    if n[:, 1].mean() < 0: M['f'] = M['f'][:, ::-1]
    c, p = fn(M['v'][:, 0], M['v'][:, 2], M['v'][:, 1]); M['c'] = np.clip(c, 0, 1).astype(np.float32); M['p'] = np.broadcast_to(p, len(M['v'])).astype(np.uint8); S.put(M)


def flags(x, z, a, b, sx=1.5, sz=1.1, moss=.5):
    """worn flagstones with dark joints"""
    r = np.floor(z / sz); xx = x + (r % 2) * sx * .5 + .1 * noise(x, 0, z); c0 = np.floor(xx / sx); fx, fz = np.abs(xx / sx - c0 - .5) * 2, np.abs(z / sz - r - .5) * 2; j = np.maximum(smooth(.86, .98, fx), smooth(.84, .98, fz)); t = kit._hash(c0.astype(int), r.astype(int), c0.astype(int) * 0)
    c = mix(a, b, t[:, None]) * (1 + .22 * fbm(x * 1.2, 1, z * 1.2))[:, None]; m = np.clip(moss * (fbm(x * .5, 4, z * .5) + .15) * 2 + j * .4 * moss, 0, .8)[:, None]; return (c * (1 - m) + rgb(COL['moss']) * m) * (1 - .6 * j)[:, None]


def earth(x, z, a=COL['earth'], b=COL['mud'], leaves=.5, blood=True):
    c = mix(a, b, smooth(-.3, .4, fbm(x * .45, 2, z * .45))[:, None]) * (1 + .25 * noise(x * 6, 0, z * 6))[:, None]; l = (smooth(.25, .55, noise(x * 4.3, 3, z * 4.3)) * smooth(-.2, .4, fbm(x * .6, 9, z * .6)) * leaves)[:, None]; c = c * (1 - l) + rgb(COL['leaf']) * l * (1 + .3 * noise(x * 11, 1, z * 11))[:, None]
    if blood: k = (smooth(.42, .6, fbm(x * .55 + 20, 0, z * .55)) * .5)[:, None]; c = c * (1 - k) + rgb(0x2e100c) * k
    return c


# ---- the places ----
def woods(S):
    ground(S, lambda x, z, y: (earth(x, z), np.where(noise(x * 4.3, 3, z * 4.3) > .35, PAT['fur'], PAT['stone'])), h=lambda x, z, q: .06 * fbm(x * .9, 0, z * .9) + q * (.35 + .35 * fbm(x * .3, 0, z * .3)))
    for x, z, h, w, l in ((-12.6, -6.4, 9, .62, .12), (-7.4, -8.2, 8, .42, -.05), (-3.2, -6.3, 8.5, .5, -.16), (5.6, -7., 9, .6, .1), (11.4, -6.1, 8.5, .55, -.12), (15., -8.8, 9, .5, 0), (2., -10.5, 9, .4, .06), (-15.5, -9.8, 9, .5, .05), (8.6, -11., 9, .42, 0)): tree(S, x, z, h, w, 3, l)
    for x, y, z, L, k in ((-10.6, 5.6, -5.7, 1., 'cage'), (-4.6, 5.8, -5.6, 1.3, 'shroud'), (-1.6, 5.7, -6., .9, 'noose'), (4.2, 5.7, -6.2, 1.5, 'shroud'), (7.2, 5.5, -6., 1., 'cage'), (12.8, 5.4, -5.4, 1.2, 'bones'), (-13.6, 5.4, -5.5, 1.5, 'bones')): hanged(S, x, y, z, L, k)
    gallows(S, .4, -5.9, 4.3, .15); chapel(S, 9.6, -9.6, .82, -.25); fence(S, -12.4, -5.4, -5.35, 1.3)
    for i, (x, z) in enumerate(((-9.3, -5.9), (-7.6, -6.6), (-6.2, -5.8), (3.3, -5.5), (13.4, -5.), (-14.2, -3.8))): grave(S, x, z, i % 3)
    for i in range(9): x = S.u(-15, 15); S.put(rock(S.u(.2, .5), COL['stone'], i), (x, .02, S.u(-6.4, -5.1) if abs(x) < 13.5 else S.u(-4, 4)))
    candles(S, -8.4, -5.5, 7, 0, .5, 3.4); candles(S, 1.9, -5.3, 6, 0, .4, 3.); candles(S, 13.2, -4.4, 7, 0, .5, 3.); skulls(S, 2.6, -5.2, 7); skulls(S, -5., -5.2, 9)


def spires(S):
    a, b = 0x7b766c, 0x5d5a55; ground(S, lambda x, z, y: (flags(x, z, a, b, moss=.35) * (1 - .0 * y[:, None]) + (smooth(.1, .5, fbm(x * .4, 6, z * .4)) * .4)[:, None] * (rgb(COL['snow']) - flags(x, z, a, b, moss=.35)), PAT['stone']))
    for x in (-13, -6.6, 0, 6.6, 13): column(S, x, -6.6, 6.2 if x not in (6.6,) else 3.1, .42, broken=x == 6.6)
    for x, r in ((-9.8, 1), (-3.3, 1), (3.3, .62), (9.8, 1)): arch(S, x, -6.6, 5.6, 4.2, .3, ruin=r)
    wall(S, -15, -10.5, -7.6, 3.4); wall(S, 3, 9, -7.7, 2.4, ruin=.7); chapel(S, -3.4, -11, 1.05, .1, 0x68645c); chapel(S, 10, -11.6, .95, -.2, 0x68645c); 
    for x, z in ((-13.6, -4.6), (4.6, -5.6), (13.2, -5.)): brazier(S, x, z, light=6)
    for i in range(14): S.put(rock(S.u(.18, .5), a, i), (S.u(-14, 14), 0, S.u(-6.2, -5.2)))
    banner(S, -8, -5.7, 5.2); banner(S, 8.6, -5.8, 5., COL['cloth']); candles(S, -1.2, -5.4, 7, 0, .5, 3.); tomb(S, .8, -5.7, .1)


def marsh(S):
    pool = lambda x, z: smooth(-.05, .2, fbm(x * .33 + 4, 0, z * .5))
    ground(S, lambda x, z, y: (earth(x, z, 0x3f3a28, 0x2a2a20, .3) * (1 - pool(x, z))[:, None] + rgb(COL['water']) * pool(x, z)[:, None], wetter(pool(x, z), 'fur')), h=lambda x, z, q: .09 * (1 - pool(x, z)) * (1 + .5 * fbm(x * 2, 0, z * 2)) + q * .1)
    for x, z, h, w, l in ((-13.5, -6.5, 8, .5, .2), (-6, -8.4, 8, .4, -.2), (4.6, -7.2, 8.5, .5, .24), (12.6, -7, 8, .5, -.2), (0, -11, 8, .35, 0)): tree(S, x, z, h, w, 3, l, 0x4b4738, 7, .6)
    for i in range(16): S_x = S.u(-15.5, 15.5); reeds(S, S_x, S.u(-7, -5.1), 14, S.u(1.1, 2.1))
    reeds(S, -15, 1, 16, 1.7); reeds(S, 15, -1, 16, 1.7)
    for x, y, z, L, k in ((-11.6, 5.4, -6, 1.2, 'cage'), (6.6, 5.4, -6.4, 1.3, 'shroud'), (10.6, 5.2, -6, 1., 'bones')): hanged(S, x, y, z, L, k)
    k = COL['oldwood']; S.put([slab((.7, .1, 2.2), k, 'wood', (-3 + i * .8, .5 + .03 * (i % 2), -6.4), (0, S.u(-.08, .08), S.u(-.05, .05))) for i in range(9)] + [slab((.16, 1.7, .16), k, 'wood', (-3 + i * 1.6, .5, -5.3 - (i % 2) * 2.1)) for i in range(5)])
    chapel(S, 9.4, -11, .85, -.2, 0x5b594c); wall(S, -10.4, -7, -7, 2.2, 0x5e5c50, ruin=.6)
    for x, z in ((-1, -5.6), (7.9, -5.4), (-9.2, -5.5)): spike(S, x, z); 
    candles(S, -9, -5.3, 6, .05, .4, 3.2); candles(S, 3.8, -5.4, 7, .05, .5, 3.4); candles(S, 13, -5, 6, .05, .4, 3.); skulls(S, .4, -5.3, 8, .05)


def cathedral(S):
    a, b = 0x7a6450, 0x4a4038; rug = lambda x, z: (np.abs(z - .2) < 1.25) & (np.abs(x) < 16)
    def f(x, z, y): c = flags(x, z, a, b, 1.2, 1.2, .1); r = rug(x, z)[:, None]; e = (np.abs(np.abs(z - .2) - 1.08) < .09)[:, None]; k = rgb(0x5e1a16) * (.8 + .25 * fbm(x * 2, 0, z * 2))[:, None]; k = np.where(e, rgb(COL['brass']) * .8, k); return np.where(r, k, c), np.where(rug(x, z), PAT['cloth'], PAT['stone'])
    ground(S, f, h=lambda x, z, q: .015 * fbm(x, 0, z)); c = 0x857866
    for x in (-14, -8.4, -2.8, 2.8, 8.4, 14): column(S, x, -6.8, 6.4, .46, c)
    for x in (-11.2, -5.6, 5.6, 11.2): arch(S, x, -6.8, 4.9, 5, .3, c); wall(S, x - 2.8, x + 2.8, -9.4, 7, c, ruin=0); window(S, x, 1.5, -9.1, 2.1, 2.5, light=9)
    arch(S, 0, -6.8, 4.9, 5, .3, c); wall(S, -2.8, 2.8, -11.4, 7, c, ruin=0); window(S, 0, 1.9, -11.1, 2.6, 2.3, (0x7a1e18, 0xc08a3a, 0x8a3a22, 0x3a4a68), 14)
    S.put([slab((3.2, .22, 2.2), c, at=(0, .11, -8.4)), slab((2.3, 1.05, .9), c, at=(0, .72, -8.8)), slab((2.6, .12, 1.1), c, at=(0, 1.3, -8.8))]); q = cloth(2., .9, COL['blood'], .04, .5, 3); S.put(q, (0, 1.38, -8.2)); candles(S, -.8, -8.8, 5, 1.36, .3, 3); candles(S, .8, -8.8, 5, 1.36, .3, 3)
    for i, x in enumerate((-11.6, -7.9, -4.4, 4.4, 7.9, 11.6)): pew(S, x, -5.4 - (i % 2) * .3, S.u(-.12, .12), fallen=i == 3)
    for x in (-9.8, 9.9): brazier(S, x, -5.3, 1.5, 6)
    for x in (-14.2, 14.2): banner(S, x, -5.2, 5.6, COL['blood'], 1.3); tomb(S, x * 1.03, -2.4, 1.5 * np.sign(x), c)
    candles(S, -2.7, -5.6, 7, 0, .5, 3.); candles(S, 2.8, -5.6, 7, 0, .5, 3.)


def steppe(S):
    ground(S, lambda x, z, y: (earth(x, z, 0x6a4a30, 0x43301f, .6), np.where(noise(x * 3, 3, z * 3) > .3, PAT['fur'], PAT['stone'])), h=lambda x, z, q: .05 * fbm(x * .9, 0, z * .9) + q * (.3 + .5 * fbm(x * .22, 0, z * .3)))
    M = [];  # the ribs of something that died here
    for i in range(8):
        x = -5.5 + i * 1.25; k = 1 - abs(i - 3.4) * .11
        for s in (-1, 1): M.append(tube([(x, .3, -7), (x + .1, 1.4 * k, -7 + s * 1.7 * k), (x + .3, 3.2 * k, -7 + s * 1.9 * k), (x + .6, 4.7 * k, -7 + s * .8 * k)], [.2, .17, .13, .05], COL['bone'], 'bone', 9, .15))
        M.append(rock(.36 * k + .1, COL['bone'], i, 9, .9, 'bone')); M[-1]['v'] += np.float32((x, .3, -7))
    k = kit.Sculpt(); k.ell((0, .9, 0), (1.1, .8, .75), c=COL['bone'], pat='bone').cap((.6, .7, 0), (2., .35, 0), .55, .3, c=COL['bone'], pat='bone', k=.2).ell((.75, 1., .55), .3, c=0x1a130d, sub=True, k=.05).ell((.75, 1., -.55), .3, c=0x1a130d, sub=True, k=.05).cap((-.4, 1.4, .5), (-1.3, 2.3, 1.3), .2, .04, c=COL['bone'], pat='bone', k=.1).cap((-.4, 1.4, -.5), (-1.3, 2.3, -1.3), .2, .04, c=COL['bone'], pat='bone', k=.1); m = k.mesh(.07); m['c'] = _tone(COL['bone'], m['v'], .3) * np.where(m['c'][:, :1] < .2, .15, 1); S.put(m, (5.8, 0, -6.4), (0, -.7, .05)); S.put(M)
    for x, z, c in ((-13, -5.8, COL['blood']), (-9.4, -7.4, COL['cloth']), (9.9, -6, COL['blood']), (13.4, -7.6, 0x8a6a3a)): banner(S, x, z, S.u(4.4, 5.6), c, 1.2, S.u(-.4, .4))
    for x in (-11.4, -8., -6.6, 8.4, 11.6, 12.6, 3.6): spike(S, x, S.u(-6, -5.1), S.u(1.8, 2.6))
    for x, w in ((-11, 1.7), (11.6, 1.9)):  # torn tents
        for s in (-1, 1): q = cloth(3., 3.6 * w / 1.7, COL['cloth'], .1, .3, x + s); S.put(q, (x, 3.1 * w / 1.7, -8.6 + s * .1), (s * -.62, .2, 0))
        S.put(tube([(x, 0, -8.6), (x, 3.4 * w / 1.7, -8.6)], .06, COL['oldwood'], 'wood', 7))
    for x, z in ((-7.6, -5.3), (1.6, -5.4), (13.2, -4.7)): brazier(S, x, z, 1.1, 7)
    for i in range(12): S.put(rock(S.u(.2, .6), 0x6b5a48, i), (S.u(-15, 15), 0, S.u(-9, -5.3)))
    for i in range(12): reeds(S, S.u(-15, 15), S.u(-8, -5.2), 12, .8, 0x8f7a48)
    skulls(S, -3.4, -5.3, 11); skulls(S, 9., -5.2, 9)


def abbey(S):
    a, b = 0x55605f, 0x3d4645; w = lambda x, z: smooth(-.3, .12, fbm(x * .28 + 2, 0, z * .4))
    ground(S, lambda x, z, y: (flags(x, z, a, b, 1.6, 1.2, .5) * (1 - .72 * w(x, z))[:, None] + rgb(COL['water']) * .5 * w(x, z)[:, None], wetter(w(x, z) + .05)), h=lambda x, z, q: .03 * fbm(x, 0, z) * (1 - w(x, z))); c = 0x6a706a
    for x, h, br in ((-13.4, 6.4, 0), (-7.8, 6.4, 0), (-2.2, 2.6, 1), (3.4, 6.4, 0), (9., 4., 1), (14.4, 6.4, 0)): column(S, x, -6.6, h, .45, c, bool(br))
    for x, r in ((-10.6, 1), (-5., .55), (6.2, .58), (11.7, .8)): arch(S, x, -6.6, 4.9, 4.6, .3, c, ruin=r)
    for x in (-10.6, 6.2): wall(S, x - 2.6, x + 2.6, -9, 6, c, ruin=.35); window(S, x, 1.6, -8.7, 1.9, 2.3, (0x3a5a70, 0x6a7a6a, 0x8a6a3a, 0x4a3a4a), 8)
    wall(S, -3, 2.6, -9.6, 4, c, ruin=.7); 
    # a drowned bell, and the saint that kept it
    bell = [(.02, 1.42), (.5, 1.36), (.62, .9), (.76, .4), (1.04, .06), (1.16, 0), (1.22, .06), (1.2, .16), (1.1, .22), (.94, .42), (.96, .46), (.96, .52), (.88, .55), (.78, .9), (.72, 1.2), (.75, 1.23), (.75, 1.3), (.7, 1.33), (.6, 1.52), (.3, 1.62), (.16, 1.64), (.16, 1.78), (.24, 1.84), (.2, 1.96), (.02, 1.98)]
    S.put(lathe(bell, 0x5c5638, 'metal', 28), (1.2, .5, -6.), (-.7, 0, .85)); tomb(S, -8.6, -5.4, .15, c); tomb(S, 11.6, -5.3, -.2, c)
    for i in range(10): reeds(S, S.u(-15, 15), S.u(-7.6, -5.2), 10, 1.3, 0x5f6a4a)
    for i in range(12): S.put(rock(S.u(.2, .55), c, i), (S.u(-15, 15), 0, S.u(-6.4, -5.2)))
    for x, z in ((-12.4, -5.), (-4.4, -5.4), (4., -5.3), (14., -4.8)): candles(S, x, z, 7, .02, .5, 3.4)
    skulls(S, 7.9, -5.2, 7); hanged(S, -10.6, 6.6, -6.5, 1.4, 'cage')


def tombs(S):
    a, b = 0x6e6252, 0x4c4439; ground(S, lambda x, z, y: (flags(x, z, a, b, 1.7, 1.3, .1), PAT['stone']), h=lambda x, z, q: .02 * fbm(x, 0, z)); c = 0x786a58
    wall(S, -16.5, 16.5, -8, 6.6, c, .8, 0, 0, .9)
    for x in np.arange(-14, 14.1, 4):  # vaulted niches full of the dead
        arch(S, x, -7.3, 2.9, 2.4, .26, c); S.put(slab((2.5, 4.4, .2), 0x120e0b, 'none', (x, 2.2, -7.5), wear=0))
        for y in (.75, 1.75, 2.75): S.put(slab((2.7, .12, .7), c, at=(x, y, -7.3))); skulls(S, x - .7, -7.2, 5, y + .06, .026); skulls(S, x + .1, -7.2, 5, y + .06, .026); skulls(S, x + .85, -7.2, 4, y + .06, .026)
    for x in (-12, -4, 4, 12): column(S, x, -6.4, 5.6, .4, c)
    for x, r in ((-9.5, .1), (-1.6, -.12), (6.2, .1), (13.6, .3)): tomb(S, x, -5.5, r, c)
    for x in (-13.6, 8.6): brazier(S, x, -5.2, 1.3, 7)
    for x, z in ((-6.6, -5.3), (1.4, -5.3), (3.2, -5.6), (11., -5.)): candles(S, x, z, 8, 0, .5, 3.6)
    for x in (-8, 0, 8): hanged(S, x, 6., -5.8, .9, 'cage' if x else 'bones')
    skulls(S, 10.1, -5.2, 12); skulls(S, -11.4, -5.3, 10); S.put(slab((1.6, .1, .8), c, at=(-3.4, .1, -5.), rot=(0, .5, .06)))


def void(S):
    """the menu: the inside of the relic box, an altar, and the great window the Lord looks through"""
    ground(S, lambda x, z, y: (flags(x, z, 0x5a5048, 0x3c3630, 1.6, 1.3, .15), PAT['stone']), h=lambda x, z, q: .02 * fbm(x, 0, z)); c = 0x6a6056
    for x in (-13.4, -8.6, 8.6, 13.4): column(S, x, -7, 6.4, .5, c)
    for x in (-11, 11): arch(S, x, -7, 4.2, 5, .3, c); wall(S, x - 2.4, x + 2.4, -9, 7, c, ruin=0); window(S, x, 1.6, -8.7, 1.8, 2.4, (0x7a1e18, 0xb07a34, 0x3a4a68, 0x5a3a2a), 6)
    arch(S, 0, -7.6, 9.6, 1.6, .5, c)
    for x in (-5.8, 5.8): tomb(S, x, -5.6, .12 * np.sign(x), c)
    for x, z, n in ((-9.6, -5.4, 10), (-3.2, -5.8, 8), (3.4, -5.8, 8), (9.6, -5.4, 10), (0, -6.4, 6)): candles(S, x, z, n, 0, .6, 3.6)
    skulls(S, -1.8, -5.6, 11); skulls(S, 2., -5.7, 9); brazier(S, -13.6, -4.6, 1.4, 6); brazier(S, 13.6, -4.6, 1.4, 6)


SETS = dict(oruth=(spires, 11), vhal=(marsh, 23), celest=(cathedral, 5), kharn=(steppe, 7), ysmere=(abbey, 31), gallow=(woods, 4), sepulch=(tombs, 9), void=(void, 2))
# cold air and moon of each place: (ambient, moon), linear light
AIR = dict(oruth=((.05, .065, .1), (.4, .55, .9)), vhal=((.045, .06, .07), (.35, .5, .6)), celest=((.05, .045, .05), (.4, .42, .6)), kharn=((.09, .06, .05), (.8, .5, .4)), ysmere=((.04, .06, .085), (.32, .5, .8)), gallow=((.045, .06, .09), (.36, .5, .85)), sepulch=((.04, .038, .042), (.35, .38, .55)), void=((.035, .035, .045), (.3, .36, .55)), town=((.05, .06, .085), (.4, .5, .8)))


def light(S, name, B):
    import bpy
    from mathutils import Vector
    sc = bpy.context.scene; W = lambda p: Vector((p[0], -p[2], p[1])); amb, moon = AIR[name]; sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (*amb, 1)
    def lamp(kind, at, to, col, e, size):
        L = bpy.data.lights.new('l', kind); L.energy, L.color = e, col
        if kind == 'AREA': L.size = size
        elif kind == 'SUN': L.angle = size
        else: L.shadow_soft_size = size
        o = bpy.data.objects.new('l', L); sc.collection.objects.link(o); o.location = W(at); o.rotation_euler = (W(to) - W(at)).to_track_quat('-Z', 'Y').to_euler()
    lamp('SUN', (9, 14, -18), (0, 0, 0), moon, .9, .12)  # the moon, behind
    lamp('AREA', (-9, 13, 14), (0, 0, -1), (1, .68, .42), 1500, 5)  # the candle the watcher holds: same side as the game's own key light
    lamp('AREA', (0, 5, -12.5), (0, 0, -4), moon, 160, 14)  # lit fog between the scenery and the sky
    for at, e, col, r in S.lights: lamp('POINT', at, (0, 0, 0), col, e * 22, r)


def bake(name, S, B, samples=192, round=None):
    """combined light into the vertex colours"""
    import bpy
    M = join(S.m); o = B.obj(name, M); o.matrix_world = B.TURN
    if round is not None: B.obj('round', round).matrix_world = B.TURN  # what already stands there: it throws its shadow and its light, and is not painted again
    g = B.obj(name + '_glass', join(S.glass)) if S.glass else None
    if g:
        g.matrix_world = B.TURN; m = bpy.data.materials.new('glass'); m.use_nodes = True; n = m.node_tree.nodes; e = n.new('ShaderNodeEmission'); a = n.new('ShaderNodeAttribute'); a.attribute_name = 'Col'; m.node_tree.links.new(a.outputs['Color'], e.inputs[0]); e.inputs[1].default_value = 1.6; m.node_tree.links.new(e.outputs[0], n['Material Output'].inputs[0]); g.data.materials.clear(); g.data.materials.append(m)
    b = B.material().node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85
    for l in list(b.inputs['Metallic'].links): B.material().node_tree.links.remove(l)
    b.inputs['Metallic'].default_value = 0; light(S, name, B); s = bpy.context.scene; s.cycles.samples = samples; s.cycles.use_denoising = False; s.cycles.max_bounces = 3; s.render.bake.target = 'VERTEX_COLORS'; s.render.bake.use_pass_glossy = False; s.cycles.sample_clamp_indirect = 3
    at = o.data.color_attributes.new('Bake', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='COMBINED')
    v = np.zeros(len(M['v']) * 4, np.float32); at.data.foreach_get('color', v); L = np.nan_to_num(v.reshape(-1, 4)[:, :3]); L = np.clip(L, 0, 4); M['c'] = (np.clip(L / 2, 0, 1) ** (1 / 2.2)).astype(np.float32)  # half scale: flames may burn brighter than white
    return M


if __name__ == '__main__':
    sys.modules['sets'] = sys.modules['__main__']  # (lairs.py builds with the pieces above)
    import bpy, json, build as B
    want = [a for a in sys.argv[1:] if a[:2] != '--']; os.makedirs(B.OUT + '/raw', exist_ok=True)
    if not want or 'town' in want:
        import hamlet; SETS['town'] = (hamlet.town, 77)
    if not want or set(want) - set(SETS): import lairs; SETS.update(lairs.LAIRS); AIR.update(lairs.LAIR_AIR)
    if 'townup' in want:  # what the sellers build (hamlet.py GROWN): all in one file, a part for each step, in the town's own light
        want.remove('townup'); AIR['townup'] = AIR['town']; import hamlet; t = time.time(); base = Set(77); hamlet.town(base); parts, meta, seed = {}, {}, 5
        for who, steps in hamlet.GROWN.items():
            B.fresh(); U = [Set(seed + i) for i in range(len(steps))]; seed += 9
            for f, u in zip(steps, U): f(u)
            for i, u in enumerate(U):  # (the first step is seen without the second)
                B.fresh(); L = Set(1); L.m, L.glass = u.m, u.glass; L.lights = base.lights + sum((v.lights for v in U[:i + 1]), []); M = bake('townup', L, B, 32 if '--quick' in sys.argv else 128, join(base.m + sum((v.m for v in U[:i]), [])))
                parts[who + str(i + 1)] = M
                if u.glass: g = join(u.glass); g['c'] = np.clip(g['c'] * .9, 0, 1); parts[who + str(i + 1) + ':glass'] = g
                meta[who + str(i + 1)] = [[round(q, 3) for q in f] for f in u.flames]
                print(who, i + 1, 'verts', len(M['v']), 'time %.0f' % (time.time() - t), flush=True)
        B.dump('set_townup', parts, dict(flames=meta)); want = want or [None]
    for n in [w for w in want if w] if want else SETS:
        t = time.time(); B.fresh(); f, seed = SETS[n]; S = Set(seed); f(S)
        if n != 'town': reliquary(S)
        M = bake(n, S, B, 48 if '--quick' in sys.argv else 192); parts = dict(set=M)
        if S.glass: g = join(S.glass); g['c'] = np.clip(g['c'] * .9, 0, 1) ; parts['glass'] = g
        B.dump('set_' + n, parts, dict(flames=[[round(q, 3) for q in f] for f in S.flames], **getattr(S, 'meta', {}))); print(n, 'verts', len(M['v']), 'flames', len(S.flames), 'time %.0f' % (time.time() - t), flush=True)
        if '--save' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=B.OUT + f'/blend/set_{n}.blend', compress=True)
        if '--shot' in sys.argv:
            from mathutils import Vector
            s = bpy.context.scene; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(27); cam.location = (0, -21, 11.4); cam.rotation_euler = (Vector((0, 0, 2)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = 1100, 620; s.cycles.samples = 24; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.render.filepath = B.OUT + f'/shots/set_{n}.png'; bpy.ops.render.render(write_still=True)
