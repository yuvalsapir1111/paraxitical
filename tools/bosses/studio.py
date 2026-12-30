"""The boss workshop: PARAXITICAL's own sculpting kit (tools/blender, read only) without Blender.
Adds what the great ones need: stamps (a sculpt used as a brush: faces, hands, whole monks), hands, drapery, and soft shadows."""
import os, sys, types, json, time
import numpy as np
GAME = os.environ.get('GAME') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.dont_write_bytecode = True  # nothing is written next to the game's own tools
sys.path.insert(0, os.path.join(GAME, 'tools', 'blender'))
from scipy.ndimage import map_coordinates

# ---- the one thing the kit takes from scikit-image: the surface of a voxel grid (here: surface nets)
def _nets(D, level=0.):
    I = D < level; n = I.shape; c = [(a, b, d) for a in (0, 1) for b in (0, 1) for d in (0, 1)]
    cnt = sum(I[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d].astype(np.uint8) for a, b, d in c)
    q = np.argwhere((cnt > 0) & (cnt < 8)); vid = np.full(n, -1, np.int32); vid[q[:, 0], q[:, 1], q[:, 2]] = np.arange(len(q))
    v = {k: D[q[:, 0] + k[0], q[:, 1] + k[1], q[:, 2] + k[2]] - level for k in c}; s = np.zeros((len(q), 3), np.float32); m = np.zeros(len(q), np.float32)
    for k in c:
        for ax in range(3):
            if k[ax]: continue
            j = tuple(1 if i == ax else k[i] for i in range(3)); a, b = v[k], v[j]; x = (a < 0) != (b < 0); t = np.where(x, a / np.where(x, a - b, 1), 0)
            p = np.tile(np.array(k, np.float32), (len(q), 1)); p[:, ax] = t; s += p * x[:, None]; m += x
    V = q + s / m[:, None]; F = []
    for ax in range(3):
        u, w = (ax + 1) % 3, (ax + 2) % 3; sl = [slice(None)] * 3; sl[ax] = slice(0, n[ax] - 1); A = I[tuple(sl)]; sl[ax] = slice(1, n[ax]); B = I[tuple(sl)]
        e = np.argwhere(A != B); e = e[(e[:, u] > 0) & (e[:, w] > 0)]; ins = I[e[:, 0], e[:, 1], e[:, 2]]
        def at(du, dw): k = e.copy(); k[:, u] -= du; k[:, w] -= dw; return vid[k[:, 0], k[:, 1], k[:, 2]]
        a, b, c2, d = at(1, 1), at(0, 1), at(0, 0), at(1, 0); f = np.where(ins[:, None], np.stack([a, b, c2, d], 1), np.stack([a, d, c2, b], 1)); f = f[(f >= 0).all(1)]
        F += [f[:, [0, 1, 2]], f[:, [0, 2, 3]]]
    return V.astype(np.float32), np.concatenate(F), None, None
sk = types.ModuleType('skimage'); sk.measure = types.ModuleType('skimage.measure'); sk.measure.marching_cubes = _nets; sys.modules['skimage'] = sk; sys.modules['skimage.measure'] = sk.measure

import kit
_T = np.random.RandomState(7).rand(1 << 16).astype(np.float32)
def _noise(x, y, z):
    x, y, z = np.broadcast_arrays(np.asarray(x, np.float32), np.asarray(y, np.float32), np.asarray(z, np.float32))
    fl = [np.floor(q) for q in (x, y, z)]; f = [q - w for q, w in zip((x, y, z), fl)]; u, v, w = (q * q * (3 - 2 * q) for q in f)
    a, b, c = (q.astype(np.int32) * np.int32(m) for q, m in zip(fl, (12011, 7919, 27191))); h = lambda i, j, k: _T.take((a + i * 12011 + b + j * 7919 + c + k * 27191) & 0xffff)
    L = lambda j, k: (lambda p: p + (h(1, j, k) - p) * u)(h(0, j, k)); p = L(0, 0); p = p + (L(1, 0) - p) * v; q = L(0, 1); q = q + (L(1, 1) - q) * v; return (p + (q - p) * w) * 2 - 1
kit.noise = _noise
import people
from kit import Sculpt, rgb, mix, noise, fbm, smooth, loft, normals, join, PAT, CAP
from people import *

# a shape may carry a pattern per point (a stamp of a hooded monk is part cloth, part skin)
_grid0 = Sculpt.grid
def _grid(self, xs, ys, zs, colour=True, band=None):
    if not colour: return _grid0(self, xs, ys, zs, False)
    sh = (len(xs), len(ys), len(zs)); D = np.full(sh, CAP, np.float32); band = band or 3.3 * float(xs[1] - xs[0]); st = np.array([sh[1] * sh[2], sh[2], 1]); jobs = []; later = [bool(o.get('sub') and 'c' not in o) for o in self.ops]; later = [any(later[i:]) for i in range(len(later))]
    for o, deep in zip(self.ops, later):
        lo, hi = self._box(o); k = max(o.get('k', .01), 1e-4); m = CAP if not (o.get('sub') or o.get('tint')) else k + .02
        sl = tuple(slice(*np.searchsorted(v, (a, b))) for v, a, b in zip((xs, ys, zs), lo - m, hi + m))
        if any(s.stop <= s.start for s in sl): continue
        ax = (xs[sl[0]], ys[sl[1]], zs[sl[2]]); X, Y, Z = np.meshgrid(*ax, indexing='ij'); di = self._dist(o, X, Y, Z, *ax); d = D[sl]; keep = False
        if o.get('tint'):
            w = (di < 0) * o['tint'] if o.get('hard') else smooth(0, 1, -di / (min(np.atleast_1d(o.get('r', .02))) * .8)) * o['tint']; keep = 'pat' not in o; n = d
        elif o.get('sub'):
            h = np.clip(.5 - .5 * (d + di) / k, 0, 1); n = d * (1 - h) - di * h + k * h * (1 - h); D[sl] = n; keep = 'pat' not in o
            if 'c' not in o: continue
            w = smooth(.25, .75, h)
        else: h = np.clip(.5 + .5 * (d - di) / k, 0, 1); n = np.minimum(d * (1 - h) + di * h - k * h * (1 - h), CAP); D[sl] = n; w = smooth(.3, .7, h) if o.get('soft', True) else h > .5
        q = np.argwhere((w > .004) & (n < band + .02) & ((n > -band - .012) | deep)); jobs.append((o, (q[:, 0] + sl[0].start) * st[0] + (q[:, 1] + sl[1].start) * st[1] + q[:, 2] + sl[2].start, w[q[:, 0], q[:, 1], q[:, 2]].astype(np.float32), keep))
    near = np.abs(D).ravel() < band; C = np.zeros((D.size, 3), np.float32); A = np.zeros(D.size, np.uint8)
    for o, i, w, keep in jobs:
        s = near[i]; i, w = i[s], w[s]
        if not len(i): continue
        X, Y, Z = xs[i // st[0]], ys[i // sh[2] % sh[1]], zs[i % sh[2]]; c = o.get('c', 0x808080); c = np.asarray(c(X, Y, Z) if callable(c) else rgb(c), np.float32); C[i] = C[i] * (1 - w[:, None]) + c * w[:, None]
        if not keep: p = o.get('pat', 'none'); A[i] = np.where(w > .5, p(X, Y, Z) if callable(p) else PAT[p], A[i])
    return D, C.reshape(sh + (3,)), A.reshape(sh)
Sculpt.grid = _grid

V3 = lambda *a: np.array(a, float)
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-9)
def frame(fwd, up=(0, 1, 0), roll=0.):
    """a turn that points local x at fwd, local y as near to up as it can"""
    x = unit(fwd); y = np.asarray(up, float); y = y - x * (x @ y)
    if np.linalg.norm(y) < 1e-3: y = np.array([1., 0, 0]) - x * x[0]
    y = unit(y); z = np.cross(x, y); c, s = np.cos(roll), np.sin(roll); return np.stack([x, y * c + z * s, z * c - y * s], 1)


def kept(key, make):
    """a slow thing made once: kept on disk between runs and between workers"""
    import pickle; f = 'raw/kept-%s.pkl' % key
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    v = make(); os.makedirs('raw', exist_ok=True); g = f + '.%d' % os.getpid(); pickle.dump(v, open(g, 'wb')); os.replace(g, f); return v


class Stamp:
    """a finished sculpt used as a brush"""
    def __init__(self, S, res=.006, centre=(0, 0, 0), pad=.04):
        lo, hi = S.bounds(); self.lo = lo - pad; self.res = res; ax = [np.arange(a, b + res, res, dtype=np.float32) for a, b in zip(lo - pad, hi + pad)]
        self.D, self.C, self.A = S.grid(*ax, band=.036); self.C = self.C.astype(np.float16); self.n = np.array(self.D.shape); self.hi = self.lo + (self.n - 1) * res; self.c = np.asarray(centre, float)
    def put(self, P, at, R=np.eye(3), s=1., k=.02, tone=None, **o):
        R = np.asarray(R) @ np.diag([1., 1, 1]); at = np.asarray(at, float) - R @ (self.c * s); cor = np.array([[a[i] for i, a in zip(j, (np.stack([self.lo, self.hi], 1)))] for j in np.ndindex(2, 2, 2)]) * s @ R.T + at
        def loc(X, Y, Z): p = (np.stack([X - at[0], Y - at[1], Z - at[2]], -1) @ (R / s)).astype(np.float32); return (p - self.lo) / self.res
        def f(X, Y, Z):
            q = loc(X, Y, Z); c = np.clip(q, 0, self.n - 1); return (map_coordinates(self.D, np.moveaxis(c, -1, 0), order=1, mode='nearest') + np.linalg.norm(q - c, axis=-1) * self.res) * s
        near = lambda X, Y, Z: tuple(np.moveaxis(np.clip(np.rint(loc(X, Y, Z)), 0, self.n - 1).astype(int), -1, 0))
        def col(X, Y, Z): c = self.C[near(X, Y, Z)].astype(np.float32); return tone(c) if tone else c
        P.fn(cor.min(0), cor.max(0), f, c=col, pat=lambda X, Y, Z: self.A[near(X, Y, Z)], k=k, **o); return self


def hand_open(P, w, d, n, h, c, curl=.5, spread=.5, nail=0x2a221c, side=1, bony=1., pat='skin', long=1., nl=1., seed=0):
    """an open hand: wrist w, fingers along d, the palm looks along n. side: +1 a left hand, -1 a right one"""
    w = np.asarray(w, float); d = unit(d); n = np.asarray(n, float); n = unit(n - d * (d @ n)); u = np.cross(d, n) * side; K = dict(c=c, pat=pat); rs = np.random.RandomState(seed)
    P.cap(w, w + d * .045 * h, .021 * h, .027 * h, k=.02, **K)
    for i in range(4): x = (i - 1.5) * .0175; P.cap(w + d * .03 * h + u * x * .5 * h, w + d * .092 * h + u * x * h, .0145 * h, .0125 * h, k=.014, **K)
    for i in range(4):
        x = (i - 1.5); cu = curl * (.8 + .5 * rs.rand()); a = unit(d + u * x * .16 * spread); p = w + d * .092 * h + u * x * .0178 * h; L = np.array([.046, .034, .028]) * h * long * (1 - .09 * abs(x - .3)); r = .0098 * h; P.ell(p, r * 1.28 * bony, k=.005, **K); an = cu * .35
        for j in range(3):
            q = p + (a * np.cos(an) + n * np.sin(an)) * L[j]; P.cap(p, q, r, r * .86, k=.004, **K); P.ell(q, r * (1. + .1 * bony), k=.003, **K) if j < 2 else None; r *= .87; p = q; an += cu * .75
        t = a * np.cos(an) + n * np.sin(an); P.cap(p - t * .004, p + t * .026 * h * nl, r * .92, .0009, c=nail, pat='bone', k=.002)
    b = w + d * .03 * h - u * .024 * h; e = b + (d * .5 - u * .8 + n * .35) * .042 * h; g = e + (d * .85 - u * .2 + n * (.25 + .5 * curl)) * .036 * h; P.cap(b, e, .0155 * h, .0115 * h, k=.012, **K).cap(e, g, .0112 * h, .009 * h, k=.004, **K).cap(g, g + (g - e) * .6 * nl, .0085 * h, .0009, c=nail, pat='bone', k=.002)
    for i in range(4): x = (i - 1.5) * .0165; P.cap(w + d * .035 * h + u * x * .6 * h - n * .019 * h, w + d * .09 * h + u * x * h - n * .013 * h, .0035 * h, k=.007, **K)  # sinews


def bony_arm(P, a, b, r1, r2, c, seed=0, **o):
    """a starved limb: two bones and a string of muscle, knobs at the ends"""
    a, b = np.asarray(a, float), np.asarray(b, float); t = unit(b - a); u = unit(np.cross(t, (.3, .2, 1))); K = dict(c=c, pat='skin'); L = np.linalg.norm(b - a)
    P.cap(a, b, r1 * .78, r2 * .82, k=.02, **K).ell(a, r1 * 1.12, k=.02, **K).ell(b, r2 * 1.2, k=.014, **K); m = a + t * L * .33; P.cap(m - t * L * .2 + u * r1 * .35, m + t * L * .2 + u * r1 * .2, r1 * .72, r1 * .5, k=.02, **K)
    for i in range(3): v = np.cross(t, u) * (i - 1) * r2 * .8 - u * r2 * .55; P.cap(a + t * L * .3 + v * 1.2, b - t * L * .02 + v, r2 * .2, k=.008, **K)


def arms2(B, c=None, near='open', far='grip', a=None, curl=.55, long=1.15, gaunt=False, nail=0x2a221c, spread=.6, nl=1.2):
    """both arms; near: the free hand, far: the one that holds the weapon"""
    sp = B.sp; sk = c or skinc(sp['skin'], 3); q = a or sp['arm']; K = dict(c=sk, pat='skin'); h = sp['hand']
    for u, f, s in ARMS:
        U, F = B.p(u), B.p(f); L, l = sp['ua'], sp['fa']
        if gaunt: bony_arm(U, (0, 0, 0), (0, -L, 0), q[0], q[1], sk); bony_arm(F, (0, 0, 0), (0, -l, 0), q[2], q[3], sk)
        else:
            U.cap((0, 0, 0), (0, -L, 0), q[0] * .92, q[1], k=.03, **K).ell((.004, -.045, .008 * s), (q[0] * 1.02, q[0] * 1.4, q[0] * 1.02), k=.03, **K).ell((.026, -L * .55, 0), (q[1] * .72, L * .3, q[1] * .85), k=.03, **K).ell((-.026, -L * .5, 0), (q[1] * .66, L * .34, q[1] * .8), k=.03, **K)
            F.cap((0, .005, 0), (0, -l, 0), q[2] * .92, q[3], k=.03, **K).ell((.01, -l * .27, .012 * s), (q[2] * .98, l * .33, q[2] * .95), k=.03, **K).ell((-.03, .0, 0), q[2] * .55, k=.02, **K)
        if (near if s > 0 else far) == 'grip': hand(B, F, s, sk, 'skin')
        elif (near if s > 0 else far) == 'open': hand_open(F, (0, -l, 0), (.32, -1, .06 * s), (.25, .1, -s), h, sk, curl, spread, nail, s, long=long, nl=nl, seed=4 + s)


def drape(y0, y1, r0, r1, c, pat='cloth', n=11, amp=.03, seed=0, rag=.03, rows=54, seg=260, th=.009, arc=None, sx=1., sz=1.1, train=0., puddle=.0, bell=1., cx=0., col=None, pats=None, lean=0., gather=.35, wind=0.):
    """hanging cloth with real folds: deep and sharp at the hem, melting together where it is gathered.
    arc=(a0, a1): only part of the way round (a cloak), angles in radians, 0 = front. col(t, u, X, Y, Z) -> colours; pats(t, u) -> patterns"""
    cl = arc is None; a = np.linspace(0, 2 * np.pi, seg, endpoint=False) if cl else np.linspace(arc[0], arc[1], seg); R = []; TT, UU = [], []; per = 2 * np.pi
    nz = lambda f, s: noise(np.cos(a) * f + s, np.sin(a) * f, seed * 3.7 + s)  # same on both ends of the circle
    for i in range(rows):
        t = i / (rows - 1); ph = n * a + 2.2 * nz(1.3, 1) + (1.1 * nz(1.1, 2) + wind) * t; big = np.abs(np.sin(ph / 2 + .3)) ** .75; sm = np.abs(np.sin(ph * 1.5 + 4 * nz(2, 5))) ** .8; fold = (big - .62) + .28 * (sm - .6) * (1 - t * .5)
        w = (gather * .35 + (1 - gather * .35) * t ** .75); r = r0 + (r1 - r0) * t ** bell + amp * w * fold * (.75 + .5 * nz(.9, 9)); r = r + .018 * t * nz(1.7, 7)
        y = y0 + (y1 - y0) * t; y = y - rag * smooth(.35, 1, np.full(seg, t)) * (.7 * nz(3.1, 3) + .5 * nz(9, 4))
        if puddle: q = np.clip((t - .9) / .1, 0, 1); r = r + puddle * q ** 1.5 * (1 + .5 * nz(2, 8)); y = np.maximum(y, y1 + .012 + .012 * nz(5, 6))
        X = np.cos(a) * r * sx + cx + lean * t; X = X - train * smooth(.25, 1, np.full(seg, t)) * np.clip(-np.cos(a), 0, 1) ** 1.2; Z = np.sin(a) * r * sz
        R.append(np.stack([X, y, Z], 1)); TT.append(np.full(seg, t)); UU.append(np.linspace(0, 1, seg))
    t, u = np.concatenate(TT), np.concatenate(UU); base = clothc(c, seed) if not callable(c) else c
    cf = (lambda X, Y, Z: col(t, u, X, Y, Z, base(X, Y, Z))) if col else base
    M = loft(R, cf, pat, closed=cl, thick=th, flip=True)
    if pats is not None: p = pats(t, u); M['p'] = np.tile(p, 2)[:len(M['v'])].astype(np.uint8)
    return M


def weave(kind, seed=0):
    """gold thread patterns on (a, b) coordinates in units of one repeat"""
    def dia(a, b): x, y = a % 1 - .5, b % 1 - .5; d = np.abs(x) + np.abs(y); return (np.abs(d - .42) < .07) | (d < .13)
    def crosses(a, b): x, y = np.abs(a % 1 - .5), b % 1 - .5; return ((x < .07) & (np.abs(y) < .33)) | ((np.abs(y - .1) < .07) & (x < .24))
    def vine(a, b): x, y = a % 1 - .5, b % 1 - .5; return (np.abs(y - .22 * np.sin(a * 6.283)) < .06) | (np.hypot(x - .25, y + .2) < .1) | (np.hypot(x + .25, y - .2) < .1)
    return dict(dia=dia, cross=crosses, vine=vine)[kind]


def bellshape(P, top, h, r, c, th=.012, pat='gold', k=.004, axis=(0, -1, 0), clap=None):
    """a small bell hanging from `top`"""
    top = np.asarray(top, float); R = frame(-np.asarray(axis, float), (1, 0, 0))
    def f(X, Y, Z):
        p = np.stack([X - top[0], Y - top[1], Z - top[2]], -1) @ R; y = -p[..., 0]; q = np.hypot(p[..., 1], p[..., 2]); t = np.clip(y / h, 0, 1); rr = r * (.42 + .22 * np.sqrt(t) + .36 * t ** 3.2)
        return np.maximum(np.maximum(q - rr, -(q - rr + th) - 9 * (y < h * .12)), np.maximum(-y, y - h)) * .75
    m = max(h, r) * 1.05; P.fn(top - m, top + m, f, c=c, pat=pat, k=k); a = top + np.asarray(axis, float) * h; P.tor(top - np.asarray(axis) * r * .12, r * .16, r * .06, c=c, pat=pat, k=.003, rot=(1.57, 0, 0))
    P.ell(a, r * .2, c=C['iron'], pat='metal', k=.002).cap(a - np.asarray(axis) * -0 + np.asarray(axis) * -h * .6, a, r * .06, c=C['iron'], pat='metal', k=.002)


def flame(P, at, h=.05, seed=0):
    """a candle's flame (drawn as light, not as a surface)"""
    x, y, z = at; rs = np.random.RandomState(seed); dx, dz = rs.randn(2) * .006
    P.cap((x, y, z), (x + dx * .4, y + h * .35, z + dz * .4), h * .16, h * .19, k=.004, c=0xffd070).cap((x + dx * .4, y + h * .35, z + dz * .4), (x + dx, y + h, z + dz), h * .18, h * .02, k=.004, c=0xffb040)


# ---------------------------------------------------------------- from the game's build.py, without Blender
def finish(M, part):
    c, p, v = M['c'].copy(), M['p'], M['v']; k = kit.curvature(M, 2); met = (p == PAT['metal']) | (p == PAT['gold']); lea = (p == PAT['leather']) | (p == PAT['wood']); bone = (p == PAT['bone']) | (p == PAT['skin'])
    s = .0011; cav = smooth(0, -s, k)[:, None]; edge = smooth(s * .5, s * 1.8, k)[:, None]
    c = c * (1 - .46 * cav); c = np.where(met[:, None], c * (1 - .55 * edge) + np.array([.78, .74, .66]) * .55 * edge, c); c = np.where(lea[:, None], c * (1 + .35 * edge), c); c = np.where(bone[:, None], c * (1 + .1 * edge), c)
    return {**M, 'c': np.clip(c, 0, 1).astype(np.float32)}


def place(B):
    """where each part stands in the resting pose: name -> 4x4"""
    sp = B.sp; J = {}
    def j(n, par, at, rot=(0, 0, 0), s=1.):
        a, b, c = rot; ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
        m = np.eye(4); m[:3, :3] = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]) @ np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]) @ np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]) * s; m[:3, 3] = at; J[n] = (J[par] if par else np.eye(4)) @ m
    j('pelvis', None, (0, sp['hipY'], 0)); j('torso', 'pelvis', (0, .06, 0)); j('head', 'torso', (.03, .55, 0), s=sp['head'])
    for u, f, s in ARMS: j(u, 'torso', (-.01, .4, s * sp['sw']), (-.16 * s, 0, .05)); j(f, u, (0, -sp['ua'], 0), (0, 0, .35))
    for t, h, s in LEGS: j(t, 'pelvis', (0, -.03, s * sp['hw']), (-.04 * s, 0, 0)); j(h, t, (0, -sp['th'], 0), (0, 0, -.08))
    for k, (a, at) in B.opts.get('attach', {}).items(): j(k, a, at)
    for i, k in enumerate(B.opts.get('loose', [])): J[k] = np.eye(4); J[k][:3, 3] = (3 + 1.6 * (i // 3), 1.2, (i % 3 - 1) * 1.6)  # not on the body: each in a light of its own
    return J


def shadows(parts, J, dist=.22, rays=28, g=.012, skip=()):
    """how open each vertex is to the light around it (0..1), over the whole body"""
    W = {}; pts = []
    for n, M in parts.items():
        if n in skip: continue
        m = J[n]; v = M['v'] @ m[:3, :3].T + m[:3, 3]; N = kit.normals(M) @ m[:3, :3].T; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; W[n] = (v, N)
        if n in skip: continue
        a, b, c = (v[M['f'][:, i]] for i in range(3)); e = np.maximum(np.linalg.norm(b - a, axis=1), np.maximum(np.linalg.norm(c - b, axis=1), np.linalg.norm(a - c, axis=1))); pts.append(v)
        for lo, hi, k in ((g * .9, g * 2.5, 3), (g * 2.5, 1e9, 8)):
            s = (e > lo) & (e <= hi)
            for i in range(k + 1):
                for j in range(k + 1 - i): u, w = i / k, j / k; pts.append(a[s] * (1 - u - w) + b[s] * u + c[s] * w)
    P = np.concatenate(pts); lo = P.min(0) - .3; n = np.ceil((P.max(0) + .3 - lo) / g).astype(int); O = np.zeros(n, bool); i = ((P - lo) / g).astype(int); O[i[:, 0], i[:, 1], i[:, 2]] = True
    O[:, :max(0, int((0 - lo[1]) / g)), :] = True  # the ground
    rs = np.random.RandomState(1); k = np.arange(rays) + .5; ph = k * 2.39996; r = np.sqrt(k / rays); D = np.stack([r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - r * r)], 1); out = {}
    flat = O.ravel(); s1, s2 = np.int32(n[1] * n[2]), np.int32(n[2]); top = (n - 1).astype(np.float32); hop = np.arange(.6, dist / g, 1.15, dtype=np.float32)
    for nme, (v, N) in W.items():
        N = N.astype(np.float32); t = np.where(np.abs(N[:, :1]) < .8, np.array([[1., 0, 0]], np.float32), np.array([[0, 1., 0]], np.float32)); T = np.cross(N, t); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; Bt = np.cross(N, T); op = np.zeros(len(v), np.float32); s0 = ((v - lo) / g).astype(np.float32) + N * 1.7
        for d in D.astype(np.float32):
            w = T * d[0] + Bt * d[1] + N * d[2]; idx = np.arange(len(v)); p, q = s0, w
            for h in hop:
                c = p + q * h; np.clip(c, 0, top, out=c); c = c.astype(np.int32); hit = flat.take(c[:, 0] * s1 + c[:, 1] * s2 + c[:, 2])
                if hit.any(): k = ~hit; idx = idx[k]; p = p[k]; q = q[k]
            op[idx] += 1
        out[nme] = op / rays
    return out


def carve(B, names, res, z, lit):
    parts = {}
    for n in names:
        ms = []
        if n in B.S and any(not (o.get('sub') or o.get('tint')) for o in B.S[n].ops):
            q = getattr(B, 'res', {}).get(n) or (.0052 if n == 'head' else .0062 if n[:2] == 'fa' or n in lit else res); ms.append(kit.relax(B.S[n].mesh(q * z), 2))
        ms += B.X.get(n, []); M = kit.join(ms); parts[n] = M if n in lit else finish(M, n)
    return parts


def share(B, k, of):
    """parts for worker k: the big ones first, each to the least busy"""
    allp = list(B.S) + [n for n in B.X if n not in B.S]
    def w(n): lo, hi = B.S[n].bounds() if n in B.S and any(not (o.get('sub') or o.get('tint')) for o in B.S[n].ops) else (np.zeros(3), np.zeros(3)); return float(np.prod(np.maximum(hi - lo, 0))) + .02 * len(B.X.get(n, []))
    load = [0.] * of; mine = [[] for _ in range(of)]
    for n in sorted(allp, key=w, reverse=True): i = int(np.argmin(load)); load[i] += w(n) + .01; mine[i].append(n)
    return mine[k]


def build(name, fn, out, res=.0076, lite=False, workers=3):
    import subprocess, pickle
    t = time.time(); z = 1.9 if lite else 1.; B = fn(); lit = set(B.opts.get('lit', {})); parts = {}; os.makedirs(out, exist_ok=True)
    ps = [subprocess.Popen([sys.executable, sys.argv[0], name, '--worker=%d/%d' % (k, workers)] + (['--lite'] if lite else [])) for k in range(1, workers)]
    parts.update(carve(B, share(B, 0, workers), res, z, lit))
    for k, p in enumerate(ps, 1):
        if p.wait(): raise SystemExit('a worker failed')
        f = out + '/%s.part%d' % (name, k); parts.update(pickle.load(open(f, 'rb'))); os.remove(f)
    t1 = time.time(); J = place(B); ao = shadows(parts, J, skip=lit, rays=12 if lite else 24, g=.015 if lite else .012)
    for n, M in parts.items():
        lo = np.where((M['p'] == PAT['skin']) & (n == 'head'), B.opts.get('face', .3), .24)
        if n not in lit: M['c'] = np.clip(M['c'] * (lo + (1 - lo) * np.clip(ao[n], 0, 1) ** .9)[:, None], 0, 1)
    sp = {**B.sp, 'skin': int(B.sp['skin'])}; os.makedirs(out, exist_ok=True); h = dict(meta=dict(sp=sp, opts={**B.opts, **({'weapon': B.weapon} if B.weapon else {})}), parts={})
    with open(out + '/' + name + '.bin', 'wb') as f:
        for n, M in parts.items():
            h['parts'][n] = dict(n=len(M['v']), t=len(M['f']), o=f.tell())
            for a in (M['v'].astype('<f4'), kit.normals(M).astype('<f4'), M['c'].astype('<f4'), M['p'].astype('<f4'), M['f'].astype('<u4')): f.write(a.tobytes())
    json.dump(h, open(out + '/' + name + '.json', 'w'), default=float); print(name, {n: len(M['v']) for n, M in parts.items()}, 'sculpt %.0fs, shadows %.0fs' % (t1 - t, time.time() - t1), flush=True)
