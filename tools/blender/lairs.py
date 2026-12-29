"""PARAXITICAL, The Cursed Reliquary: the lands of the great ones. Each of them has jobs' places of its own and a lair.
  sea (the Mother of Hooks): wreck, hooks    flesh (the Flesh Colossus): cloister, orchard, maw    church (the Bell Abbot): gate, belfry
Built, lit and written by sets.py like every other place:   python tools/blender/sets.py wreck hooks cloister orchard maw gate belfry
The people in them are the game's own: faces and arms from tools/bosses/crowd.py, statues from cast.py."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bosses'))
import numpy as np
import kit, people, cast
from kit import PAT, rgb, mix, noise, fbm, smooth, rotm, join, Sculpt
from sets import COL, Set, _tone, slab, tube, lathe, rock, cloth, candles, candle, tree, hanged, fence, column, arch, arch_pts, window, wall, tomb, pew, skulls, reeds, banner, brazier, ground, flags, earth, wetter
import studio, crowd
frame = studio.frame
SEA = dict(iron=0x4b4a48, rust=0x59402f, rope=0x7a6a4c, hull=0x4a3e33, hull2=0x2f2a26, tar=0x1e1b1a, sail=0x83796a, weed=0x36402f, shell=0x9a9484)
RAW, FAT, DEEP = 0x74413a, 0xab8a70, 0x32140f


# ---- shared ----
def flesh(seed=0, a=RAW, b=FAT, deep=DEEP):
    """meat: raw red, marbled with fat, dark in the folds"""
    A, B, D = rgb(a), rgb(b), rgb(deep)
    def f(X, Y, Z):
        t = smooth(.02, .4, fbm(X * 1.5 + seed, Y * 1.5, Z * 1.5))[..., None]; v = smooth(.05, .0, np.abs(fbm(X * 2.3 + 7, Y * 2.3 + seed, Z * 2.3)))[..., None]; k = smooth(.0, .5, fbm(X * .9, Y * .9 + 30, Z * .9 + seed))[..., None]
        c = A * (1 - .6 * t) + B * .6 * t; c = c * (1 - .55 * v) + D * .55 * v; return np.clip((c * (1 - .5 * k) + D * .5 * k) * (1 + .16 * noise(X * 9, Y * 9, Z * 9))[..., None], 0, 1)
    return f


def paint(M, a, b=None, f=2.5, amt=.35, pat=None, keep=0.):
    """a finished mesh in another material; keep: how much of its own light and dark stays"""
    v = M['v']; c = mix(a, b if b is not None else a, smooth(-.3, .4, fbm(*(v * f).T))[:, None]) * (1 + amt * noise(*(v * 7).T))[:, None]
    if keep: g = M['c'].mean(1, keepdims=True); c = c * (1 - keep + keep * g / max(.05, float(g.mean())))
    return {**M, 'c': np.clip(c, 0, 1).astype(np.float32), 'p': np.full(len(v), PAT[pat], np.uint8) if pat else M['p']}


def curve(pts, n=15):
    """a smooth way through a few points"""
    from scipy.interpolate import CubicSpline
    P = np.asarray(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return CubicSpline(d, P)(np.linspace(0, d[-1], n))


KEPT = {}
def brush(kind, i): return crowd.monk_face(i) if kind == 'monk' else crowd.drowned_face(i)
def face(kind, i, s=1., res=.011):
    """a loose face, looking along +z"""
    k = (kind, i, res)
    if k not in KEPT: P = Sculpt(); brush(kind, i).put(P, (0, 0, 0), frame((0, 0, 1)), 1.); KEPT[k] = P.mesh(res)
    M = KEPT[k]; return {**M, 'v': M['v'] * s}


def figure(make, res=.02, arms=None, lift=True):
    """one of the game's own people, standing in the rest pose, facing +z, its feet on the ground. arms: turns of (upper, lower) arm for both sides"""
    B = make(); sp = B.sp; out = []; J = {'pelvis': ((0, sp['hipY'], 0), np.eye(3))}
    def j(n, par, at, rot=(0, 0, 0)): p, R = J[par]; J[n] = (np.asarray(p) + R @ np.array(at, float), R @ rotm(rot))
    j('torso', 'pelvis', (0, .06, 0)); j('head', 'torso', (.03, .55, 0))
    for n, (u, f, s) in enumerate(people.ARMS): a = arms[n] if arms else ((-.16 * s, 0, .05), (0, 0, .35)); j(u, 'torso', (-.01, .4, s * sp['sw']), a[0]); j(f, u, (0, -sp['ua'], 0), a[1])
    for t, h, s in people.LEGS: j(t, 'pelvis', (0, -.03, s * sp['hw']), (-.04 * s, 0, 0)); j(h, t, (0, -sp['th'], 0), (0, 0, -.08))
    for k in set(B.S) | set(B.X):
        if k not in J: continue
        ms = ([B.S[k].mesh(res * (.7 if k == 'head' else 1))] if k in B.S else []) + list(B.X.get(k, [])); p, R = J[k]
        for m in ms: out.append({**m, 'v': ((m['v'] * (sp['head'] if k == 'head' else 1)) @ R.T + p).astype(np.float32)})
    M = join(out); v = M['v'] * sp['scale']; v = np.stack([-v[:, 2], v[:, 1], v[:, 0]], 1)
    if lift: v[:, 1] -= v[:, 1].min()
    return {**M, 'v': v.astype(np.float32)}


def chain(S, a, b, sag=.5, r=.075, c=None, th=.018):
    """links of iron from one point to another"""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a) + sag * .6; n = max(2, int(L / (r * 1.75))); P = [a + (b - a) * t - np.array((0, sag * 4 * t * (1 - t), 0)) for t in np.linspace(0, 1, n + 1)]; M = []; q = np.linspace(0, 2 * np.pi, 10)
    for i in range(n):
        m, d = (P[i] + P[i + 1]) / 2, P[i + 1] - P[i]; d /= np.linalg.norm(d) + 1e-9; u = np.cross(d, (0, 0, 1.) if abs(d[2]) < .9 else (1., 0, 0)); u /= np.linalg.norm(u); u = u if i % 2 else np.cross(d, u); M.append(tube([m + d * np.cos(t) * r * 1.15 + u * np.sin(t) * r * .62 for t in q], th, c or SEA['rust'], 'metal', 5, 0, False))
    S.put(M); return P[-1]


def hookpts(R, shank=1.5, turn=3.9, n=16):
    """a hook hanging down from the origin, its point curling up on +x"""
    return [(0, 0, 0), (0, -R * shank * .5, 0)] + [(R - R * math.cos(t), -R * shank - R * math.sin(t), 0) for t in np.linspace(0, turn, n)]


def hook(S, x, y, z, R=.3, ry=0., th=.16, c=None, rope=0., barb=True, tilt=0.):
    P = hookpts(R); n = len(P); rr = [R * th * (1.1 if i < n * .6 else 1.1 - 1.02 * ((i - n * .6) / (n * .4)) ** 1.6) for i in range(n)]; c = c or SEA['iron']; M = [tube(P, rr, c, 'metal', 8, .05)]
    if barb: e, d = np.array(P[-4]), np.array(P[-1]) - np.array(P[-4]); d /= np.linalg.norm(d); M.append(tube([e, e - d * R * .34 + np.array((-d[1], d[0], 0)) * R * .3], [R * th * .6, .004], c, 'metal', 6, 0))
    a = np.linspace(0, 2 * np.pi, 13); M.append(tube(np.stack([R * .28 * np.sin(a), R * .28 * np.cos(a) + R * .24, 0 * a], 1), R * th * .7, c, 'metal', 6, 0, False)); S.put(M, (x, y, z), (0, ry, tilt))
    if rope: S.put(tube([(x, y + R * .5, z), (x + .02, y + rope * .5, z), (x, y + rope, z)], .028, SEA['rope'], 'cloth', 6, .1))


def seasign(S, x, y, z, R=1., ry=0., c=None):
    """her sign: a hook hung through a ring"""
    c = c or SEA['rust']; a = np.linspace(0, 2 * np.pi, 33); th = R * .075; T = Set(3); T.put(tube(np.stack([R * np.cos(a), R * np.sin(a), 0 * a], 1), th, c, 'metal', 9, .12, False)); hook(T, 0, R * .95, .05, R * .52, 0, .17, SEA['iron'])
    for m in T.m: S.put(m, (x, y, z), (0, ry, 0))


def icross(S, x, y, z, h=3., c=COL['gold'], w=.16, ry=0., pat='gold', rays=0, th=.14, tilt=0.):
    """a cross turned on its head: y is its foot, the short arm hangs low. rays: a sunburst behind it"""
    T = Set(9); yb = h * .3; W = h * w * .5
    T.put([slab((W, h, th), c, pat, (0, h / 2, 0), res=.12, wob=.012), slab((h * .56, W, th), c, pat, (0, yb, 0), res=.12, wob=.012)]); T.put([slab((W * .5, h * .94, th * .4), COL['brass'], pat, (0, h / 2, th * .62), res=.2), slab((h * .5, W * .5, th * .4), COL['brass'], pat, (0, yb, th * .62), res=.2)])
    for px, py in ((0, 0), (0, h), (-h * .28, yb), (h * .28, yb)): T.put(lathe([(.004, -W), (W * .72, -W * .3), (W * .8, 0), (W * .72, W * .3), (.004, W)], c, pat, 9), (px, py, 0))
    if rays:
        for i in range(rays): a = i / rays * 6.283; r0, r1 = h * .1, h * (.34 if i % 2 else .25); T.put(tube([(math.cos(a) * r0, yb + math.sin(a) * r0, -.05), (math.cos(a) * r1, yb + math.sin(a) * r1, -.05)], [h * .012, .004], COL['brass'], pat, 5, 0))
        a = np.linspace(0, 6.283, 37); T.put(tube(np.stack([np.cos(a) * h * .2, yb + np.sin(a) * h * .2, 0 * a - .04], 1), h * .013, c, pat, 7, .05, False))
    for m in T.m: S.put(m, (x, y, z), (0, ry, tilt))


def bell(S, x, y, z, s=1., c=0x7a6230, rope=2., tilt=0., clap=True):
    """a bell hanging from (x, y + 2 s, z)"""
    P = [(.02, 1.5), (.5, 1.42), (.62, .95), (.76, .45), (1.04, .1), (1.16, .02), (1.22, .08), (1.2, .18), (1.1, .25), (.94, .45), (.97, .5), (.96, .55), (.88, .58), (.78, .92), (.73, 1.2), (.76, 1.23), (.76, 1.31), (.71, 1.34), (.6, 1.52), (.3, 1.64), (.16, 1.66), (.16, 1.8), (.25, 1.86), (.2, 1.98), (.02, 2.)]
    T = Set(4); m = lathe(P, c, 'metal', 34); v = m['v']; g = smooth(.1, .5, fbm(*(v * 2.4).T))[:, None]; m['c'] = np.clip(m['c'] * (1 - .55 * g) + rgb(0x3c4038) * .55 * g, 0, 1); T.put(m)
    if clap: T.put([tube([(0, 1.45, 0), (.03, .6, 0), (.05, .02, 0)], [.05, .05, .07], COL['iron'], 'metal', 7, 0), rock(.17, COL['iron'], 2, 9, 1., 'metal')]); T.m[-1]['v'][-9 * 18:] += np.float32((.05, 0, 0))
    a = np.linspace(0, 6.283, 13); T.put(tube(np.stack([.2 * np.cos(a), 2.12 + .2 * np.sin(a), 0 * a], 1), .055, COL['rust'], 'metal', 7, 0, False))
    for q in T.m: S.put({**q, 'v': q['v'] - np.float32((0, 2.1, 0))}, (x, y + 2.1 * s, z), (0, 0, tilt), s)
    if rope: chain(S, (x, y + 2.2 * s, z), (x, y + 2.2 * s + rope, z), 0, .11 * s ** .5, COL['rust'], .028)


# ---- the sea ----
def barrel(S, x, z, h=1., down=False, ry=0.):
    P = [(.01, 0), (.3, 0), (.34, .12), (.4, .5), (.34, .88), (.3, 1), (.27, 1), (.27, .95), (.01, .95)]; M = [lathe([(a * h, b * h) for a, b in P], SEA['hull'], 'wood', 18)] + [lathe([(r * h, (y - .035) * h), (r * h * 1.05, y * h), (r * h, (y + .035) * h)], SEA['rust'], 'metal', 18) for y, r in ((.14, .352), (.34, .387), (.66, .387), (.86, .352))]
    S.put(M, (x, .34 * h if down else 0, z), (0, ry, 1.57 if down else S.u(-.05, .05)))


def anchor(S, x, y, z, h=3., rot=(0, 0, 0), c=None):
    c = c or SEA['rust']; r = h * .034; a = np.linspace(-2.62, -.52, 15); R = h * .36; T = Set(8)
    T.put([tube([(0, h, 0), (0, h * .5, 0), (0, .0, 0)], [r, r * 1.15, r * 1.6], c, 'metal', 9, .12), tube([(R * math.cos(t), R + R * math.sin(t) - .02, 0) for t in a], [r * (.55 + 1. * math.sin((i + .6) / 15.2 * 3.14)) for i in range(15)], c, 'metal', 9, .1), tube([(-h * .26, h * .86, 0), (h * .26, h * .86, 0)], [r * .85, r * .85], SEA['hull'], 'wood', 8, .1)])
    for s in (-1, 1): e = np.array((s * R * .87, R * .5, 0)); T.put(slab((h * .13, h * .17, .05), c, 'metal', tuple(e + (0, .02, 0)), (0, 0, -s * .62), .2, taper=.75))
    q = np.linspace(0, 6.283, 17); T.put(tube(np.stack([h * .075 * np.cos(q), h * 1.06 + h * .075 * np.sin(q), 0 * q], 1), r * .6, c, 'metal', 7, 0, False))
    for m in T.m: S.put(m, (x, y, z), rot)


def net(S, pts, nu=14, nv=9, sag=.35, r=.011, c=None, seed=0, torn=.12):
    """a fishing net hung between four corners: top left, top right, bottom right, bottom left"""
    A, B_, C, D = (np.array(p, float) for p in pts); c = c or SEA['rope']
    def at(u, v): p = (A * (1 - u) + B_ * u) * (1 - v) + (D * (1 - u) + C * u) * v; return p + np.array((.05 * noise(np.float32(u * 7), np.float32(v * 5), np.float32(seed)), -sag * 4 * u * (1 - u) * (1 - v * .4), .22 * noise(np.float32(u * 3 + seed), np.float32(v * 3), np.float32(5.)) + .1 * math.sin(u * 9 + seed)))
    M = []; hole = lambda u, v: float(noise(np.float32(u * 4.1 + seed), np.float32(v * 3.3), np.float32(2.))) > .62 - torn
    for i in range(-nv, nu + 1):
        for s in (1, -1):
            run = []
            for j in range(nv + 1):
                u = (i + j) / nu if s > 0 else 1 - (i + j) / nu
                if -1e-6 <= u <= 1 + 1e-6 and not hole(u, j / nv): run.append(at(u, j / nv))
                else:
                    if len(run) > 1: M.append(tube(run, r, c, 'cloth', 4, 0, False))
                    run = []
            if len(run) > 1: M.append(tube(run, r, c, 'cloth', 4, 0, False))
    M.append(tube([at(u, 0) for u in np.linspace(0, 1, 13)], r * 2.6, c, 'cloth', 6, .1)); S.put(M)
    for u in np.linspace(.1, .9, 5): S.put(rock(.075, 0x9a7a4a, int(u * 20), 7, .8, 'wood'), tuple(at(u, 0)))


def fish(L=.6, c=0x6d7a80, seed=0):
    P = Sculpt(); P.ell((0, 0, 0), (L * .16, L * .42, L * .07), c=c, pat='skin').ell((0, -L * .4, 0), (L * .11, L * .13, L * .06), c=mix_c(c, .8), pat='skin', k=.04).cap((0, L * .36, 0), (0, L * .5, 0), L * .035, L * .02, c=c, pat='skin', k=.03)
    for s in (-1, 1): P.cap((0, L * .46, 0), (s * L * .13, L * .64, 0), L * .025, L * .035, c=mix_c(c, .7), pat='skin', k=.02, flat=(2, .4)).ell((s * L * .055, -L * .42, L * .045), L * .024, c=0xd8d4b8, pat='wet', k=.002)
    M = P.mesh(.022); M['c'] = np.clip(M['c'] * (1 + .3 * noise(*(M['v'] * 30).T))[:, None], 0, 1); return M


def mix_c(c, k): r = np.clip(rgb(c) * k * 255, 0, 255).astype(int); return int(r[0]) << 16 | int(r[1]) << 8 | int(r[2])


def weed(S, x, y, z, w=1., h=.9, n=9):
    M = []
    for i in range(n): a = x + (i / (n - 1) - .5) * w; l = h * S.u(.4, 1.); M.append(tube([(a, y, z), (a + S.u(-.05, .05), y - l * .5, z + .04), (a + S.u(-.1, .1), y - l, z + .02)], [.03, .035, .006], SEA['weed'], 'wet', 5, .3))
    S.put(M)


def drowned_man(k=0):
    """one of her catch, sculpted in one piece: head sunk on his chest, wet hair over the face, a torn shirt, bare feet pointing down"""
    if ('dm', k) in KEPT: return KEPT[('dm', k)]
    r = np.random.default_rng(k + 5); P = Sculpt(); m = -1 if k % 2 else 1; e = lambda a=.03: float(r.uniform(-a, a)); f0 = np.float32(k * 4.7)
    skin = lambda X, Y, Z: mix(0x77878a, 0x3f4f58, smooth(-.25, .4, fbm(X * 7 + f0, Y * 5, Z * 7))[..., None]) * (1 + .12 * noise(X * 40, Y * 40, Z * 40))[..., None]
    wet = lambda a, b: (lambda X, Y, Z: mix(a, b, smooth(-.35, .35, fbm(X * 16 + f0, Y * 2.2, Z * 16))[..., None]) * (1 - .35 * smooth(1.2, .7, Y))[..., None])
    K = dict(c=skin, pat='skin', k=.03); dx = .03 * m
    for s in (1, -1):
        q = [(.085 * s, .9, 0), (.095 * s + e(), .5, .05 + e()), (.08 * s + e(), .12, -.02 + e())]; P.cap(q[0], q[1], .078, .052, c=wet(0x2c302f, 0x1b1f20), pat='cloth', k=.03).cap(q[1], q[2], .05, .034, **K); a = np.array(q[2]); P.cap(a, a + (.012 * s, -.09, .05), .034, .03, **K).cap(a + (.012 * s, -.09, .05), a + (.02 * s, -.18, .1), .032, .018, **K)
        b = [(.185 * s, 1.35, -.02), (.245 * s + e(.02), 1.08, .02 + e()), (.225 * s + e(), .84, .07 + e(.04))]; P.cap(b[0], b[1], .052, .04, c=wet(0x4c5653, 0x2c3535), pat='cloth', k=.03).cap(b[1], b[2], .034, .023, **K); h = np.array(b[2]); P.ell(h + (0, -.05, .01), (.022, .05, .036), **K)
        for i in range(4): P.cap(h + (0, -.08, -.022 + i * .017), h + (.006 * s, -.16 - .012 * (i in (1, 2)), -.014 + i * .016), .0095, .006, **{**K, 'k': .008})
    P.ell((0, .93, 0), (.15, .13, .105), c=wet(0x2c302f, 0x1b1f20), pat='cloth', k=.04).cap((-.15, 1.37, -.02), (.15, 1.37, -.02), .068, c=wet(0x4c5653, 0x2c3535), pat='cloth', k=.05)
    def shirt(X, Y, Z): t = np.clip((1.4 - Y) / .7, 0, 1); fold = .013 * np.sin(np.arctan2(Z, X) * 9 + 3 * noise(X * 3, Y * 3, Z * 3)) * t; return np.maximum((np.hypot(X / (.165 + .05 * t), Z / (.108 + .065 * t)) - 1) * .11 - fold, (Y - 1.455 + .55 * np.abs(X) + .3 * np.abs(Z)) * .8)
    P.fn((-.27, .5, -.24), (.27, 1.5, .24), shirt, c=wet(0x4c5653, 0x2c3535), pat='cloth', k=.03, rag=(.74, .2, 9)); P.sub('ell', at=(.05 * m, 1.12, .17), r=(.05, .1, .07), c=0x39474c, k=.02)
    P.cap((0, 1.38, 0), (dx, 1.47, .06), .05, .046, **K).ell((dx, 1.53, .1), (.082, .108, .1), **K)
    for i in range(26):
        a = i / 26 * 6.283; o = np.array((dx + .066 * np.cos(a), 1.615 + .015 * np.sin(a * 3), .1 + .085 * np.sin(a))); l = float(r.uniform(.18, .34)) * (1.15 if np.sin(a) > 0 else .8); P.line([o + (-.3 * (o[0] - dx), .035, -.02), o + (.012 * np.cos(a), -.06, .024 * np.sin(a)), o + (.01 * np.cos(a) + e(.012), -l * .6, .03 * np.sin(a)), o + (e(.03), -l, .02 * np.sin(a))], [.026, .024, .015, .004], c=0x14171a, pat='hair', k=.01)
    P.tor((0, 1.2, 0), .197, .015, s=.72, rot=(.08, 0, .12 * m), c=SEA['rope'], pat='cloth', k=.004)
    for i in range(5): o = (.17 * m + e(.05), 1.4, .04 + e(.05)); P.line([o, (o[0] + .03 * m, 1.2, .13), (o[0] + e(.05), 1.02 - .1 * (i % 3), .15)], [.013, .015, .004], c=SEA['weed'], pat='cloth', k=.006)
    KEPT[('dm', k)] = P.mesh(.0135); return KEPT[('dm', k)]


def hung(S, x, y, z, L=1.2, ry=0., s=1.):
    """a drowned man on a hook by the back of his shirt. y: where the chain begins"""
    chain(S, (x, y, z), (x, y - L, z), 0, .07); hook(S, x, y - L - .1, z - .03, .2, ry + 1.57, .17); S.hangs = getattr(S, 'hangs', -1) + 1; m = drowned_man(S.hangs % 3); v = m['v']; v = v - np.float32((0, v[:, 1].max() - .22, 0)); S.put({**m, 'v': v}, (x, y - L - .62, z + .06), (.12, ry, S.u(-.08, .08)), s)


def hull(x, z, H, W, L, keel=1.7, dip=0.):
    """the shape of a bow: at(how high on it 0..1, how far back 0..1, side)"""
    return lambda u, t, sd: np.array((x + sd * (W * (1 - (1 - t) ** 2.3) * (.28 + .72 * u ** .7) + .06), u * H * (1 + .13 * (1 - t) ** 2) - .3 - dip, z - t * L - keel * (1 - u) * (1 - t) ** 2))


def beside(at, H, dip):
    """how near a point of the water is to a hull lying in it: 1 under it and against it, 0 a metre and a half away"""
    P = np.array([at(min(1., dip / (H * (1 + .13 * (1 - t) ** 2))), t, sd) for sd in (-1, 1) for t in np.linspace(0, 1, 40)])[:, (0, 2)]; mid = P[:, 0].mean()
    def f(x, z):
        d = np.min(np.hypot(x[:, None] - P[None, :, 0], z[:, None] - P[None, :, 1]), 1); q = P[40:]; w = np.interp(-z, -q[:, 1], q[:, 0] - mid, left=-1., right=q[-1, 0] - mid); return np.where(np.abs(x - mid) < w, 1., smooth(1.5, .15, d + .25 * noise(x * 2.2, 0, z * 5)))
    return f


def bow(S, x, z, H=7., W=4.6, L=8.5, holes=.12, c=None, keel=1.7, dip=0., sea=-.3):
    """the front half of a great ship, its stem toward us. dip: how deep it lies in the water, whose top is at sea"""
    c = c or SEA['hull']; nu, nt = 17, 14
    at = hull(x, z, H, W, L, keel, dip)
    M = []
    for sd in (-1, 1):
        for i in range(nu):
            u0, u1 = i / nu, (i + 1.01) / nu; k = 0
            while k < nt:
                n = int(S.r.integers(3, 7)); t0, t1 = k / nt, min(1, (k + n - .06) / nt); k += n
                if S.u() < holes and 2 < i < nu - 1: continue
                col = kit.mix(c, SEA['hull2'], S.u(0, .8)); d = S.u(-.03, .03); rows = []
                for t in np.linspace(t0, t1, max(3, n + 1)): a, b = at(u0, t, sd), at(u1, t, sd); o = np.array((sd * (.09 + d), 0, .05)); rows.append(np.array([a, a + o, b + o, b]))
                m = kit.loft(rows, 0x808080, 'wood', True, flip=sd < 0); m['c'] = _tone(col, m['v'], .3, 2.) * (1 - .45 * smooth(1.6, .2, m['v'][:, 1:2])); g = (smooth(.75, .1, m['v'][:, 1:2] - sea + .22 * fbm(*(m['v'] * 1.6).T)[:, None]) * (.8 if dip else 0)); m['c'] = m['c'] * (1 - g) + rgb(0x1f2a22) * g * (1 + .3 * noise(*(m['v'] * 8).T))[:, None]  # wet and green where the tide reaches
                if np.mean(kit.normals(m)[:, 0] * sd) < 0: m['f'] = m['f'][:, ::-1]
                M.append(m)
        for t in np.linspace(.12, .95, 8): M.append(tube([at(u, t, sd) - (sd * .14, 0, 0) for u in np.linspace(.02, 1.04, 9)], .12, SEA['hull2'], 'wood', 6, .1))
        M.append(tube([at(1.02, t, sd) for t in np.linspace(0, 1, 9)], .15, c, 'wood', 7, .1)); M.append(tube([at(.8, t, sd) + (sd * .1, 0, .03) for t in np.linspace(0, 1, 9)], .09, SEA['tar'], 'wood', 6, .1))
    M.append(tube([at(u, 0, 0) + (0, 0, .12) for u in np.linspace(0, 1.12, 10)], [.26] * 8 + [.22, .16], SEA['hull2'], 'wood', 10, .12)); S.put(M)
    if dip:  # the water closes round it: a broken line of foam along the hull, and rings going out from it
        def ring(off, w, gap, seed):
            for sd in (-1, 1):
                rows = []
                for t in np.linspace(0, .97, 46):
                    u = min(1., dip / (H * (1 + .13 * (1 - t) ** 2))); p = at(u, t, sd); q = p + (sd * off * min(1, .25 + t * 6), 0, off * max(0, 1 - t * 3)); q[1] = sea + .025; b = float(noise(np.array([t * 9 + seed]), np.array([sd * 3.]), np.array([off]))[0]); rows.append((q, max(0., w * (1 + .8 * b) if b > gap else 0.)))
                run = []
                for q, k in rows + [(None, 0)]:
                    if k > .01: run.append((q, k)); continue
                    if len(run) > 2: n = len(run); S.put(loft_flat([a for a, _ in run], [k_ * math.sin(math.pi * (i + .5) / n) ** .5 for i, (_, k_) in enumerate(run)], 0xa3b4b4 if off < .3 else 0x74888c))
                    run = []
        ring(.09, .15, -.6, 1); ring(.62, .06, -.15, 5); ring(1.3, .055, 0., 9)
    return at


def loft_flat(P, w, c):
    """a thin flat ribbon lying on the water"""
    P = np.asarray(P, float); d = np.gradient(P, axis=0); n = np.stack([-d[:, 2], 0 * d[:, 0], d[:, 0]], 1); n /= np.maximum(1e-6, np.linalg.norm(n, axis=1, keepdims=True)); w = np.asarray(w)[:, None]
    m = kit.loft(np.stack([P - n * w / 2, P + n * w / 2], 1).astype(np.float32), c, 'stone', closed=False)
    if kit.normals(m)[:, 1].mean() < 0: m['f'] = m['f'][:, ::-1]
    return m


def ribs(S, x0, x1, z, h=3.6, n=11, lean=0., c=None, planks=5):
    """the skeleton of a ship on its keel, seen from the side"""
    c = c or SEA['hull']; M = [tube([(x, .22 + .5 * abs((x - (x0 + x1) / 2) / (x1 - x0)) ** 3 * 8, z) for x in np.linspace(x0 - .6, x1 + .6, 13)], .24, SEA['hull2'], 'wood', 9, .15)]; f = []
    for i in range(n):
        t = i / (n - 1); x = x0 + (x1 - x0) * t; k = (.55 + .45 * math.sin(t * 3.14)) * S.u(.82, 1.08); W = 1.75 * math.sin(.35 + t * 2.4); f.append((x, k, W))
        for s in (-1, 1):
            cut = S.u(.45, 1.) if S.u() < .35 else 1.; P = [(x, .25, z), (x + .02, .55 * k, z + s * W * .62), (x + .05 + lean * .3, 1.5 * k, z + s * W), (x + .1 + lean * .7, 2.7 * k, z + s * W * .98), (x + .12 + lean, h * k, z + s * W * .8)]; m = max(3, int(len(P) * cut + .5)); M.append(tube(curve(P[:m], 11), np.linspace(.18, .1, 11), c, 'wood', 8, .16))
    for j in range(planks):
        for s in (-1, 1):
            a = 0
            while a < n - 1:
                b = min(n - 1, a + int(S.r.integers(2, 5)))
                if S.u() < (.8 if s < 0 else .62) - j * .1: y = lambda q: .5 + j * .38 * q[1]; M.append(tube([(q[0], y(q), z + s * (q[2] * (.62 + .1 * min(j, 4)) + .15)) for q in f[a:b + 1]], [.15] * (b - a + 1), kit.mix(c, SEA['hull2'], S.u(0, .7)), 'wood', 4, .1))
                a = b
    S.put(M)


def shore(S, water=1.1, a=0x4c4a46, b=0x33342f, pool=.02, dark=lambda x, z: 0.):
    """black sand with the tide in its hollows; far out it is all sea"""
    w = lambda x, z: np.clip(smooth(pool, pool + .22, fbm(x * .3 + 14, 0, z * .55)) + smooth(-7.2, -10.5, z) * water, 0, 1)
    def f(x, z, y): rip = .5 + .5 * np.sin(z * 9 + 2.5 * fbm(x * .7, 0, z * .7) * 3 + x * .6); c = mix(a, b, smooth(-.3, .4, fbm(x * .5, 2, z * .5))[:, None]) * (.86 + .22 * rip + .2 * noise(x * 8, 0, z * 8))[:, None]; q = (smooth(.45, .7, noise(x * 5.5, 8, z * 5.5)) * .5)[:, None]; c = c * (1 - q) + rgb(SEA['shell']) * .8 * q; k = w(x, z)[:, None]; return c * (1 - k) + rgb(0x18242a) * k, wetter(w(x, z) * (1 - dark(x, z)), 'fur')
    ground(S, f, h=lambda x, z, q: .08 * (1 - w(x, z)) * (1 + .5 * fbm(x * 1.6, 0, z * 1.6)) - .05 * w(x, z))


def wreck(S):
    """jobs on her shore: the bones of ships, nets, gaffs and what the tide brought"""
    B = (9.6, -8.1, 6.6, 3.2, 5.2); shore(S, dark=beside(hull(*B, dip=1.5), B[2], 1.5)); ribs(S, -11.8, -2.6, -7.2, 4.6, 12, .25); bow(S, *B, .1, dip=1.5, sea=-.05)
    M = [tube([(1.2, -.3, -8.6), (.4, 3., -8.4), (-.6, 6.9, -8.2)], [.26, .22, .15], SEA['hull'], 'wood', 10, .08), tube([(-2.6, 5.0, -8.1), (-.2, 5.35, -8.15), (2.2, 5.9, -8.2)], [.09, .12, .08], SEA['hull'], 'wood', 8, .1)]; S.put(M)  # a mast that fell
    q = cloth(3.6, 3.2, SEA['sail'], .22, 1.1, 4, 18); S.put(q, (-.2, 5.35, -8.), (0, .04, .09)); net(S, [(2.1, 5.8, -8.1), (5.6, 3.1, -7.2), (5.2, .3, -6.9), (2.4, .2, -7.4)], 15, 11, .5, seed=2)
    seasign(S, 3.4, 2.5, -6., .92, -.12); S.put(tube([(3.4, -.2, -6.08), (3.42, 1., -6.08), (3.4, 1.62, -6.05)], .1, SEA['hull'], 'wood', 8, .12))
    anchor(S, -4.7, -.35, -5.4, 2.7, (-.12, .5, -.5)); chain(S, (-5.9, 2.1, -5.7), (-8.6, .07, -5.1), .3, .09)
    for x, h, k in ((-13.6, 4.4, -1), (13.4, 4.7, 1), (6.3, 3.9, 1)):  # poles that fish for the dead
        S.put([tube([(x, -.2, -5.9), (x + .05, h * .6, -5.9), (x + .16 * k, h, -5.9)], [.12, .1, .08], SEA['hull'], 'wood', 8, .12), tube([(x - .9, h - .25, -5.85), (x + .9, h - .18, -5.85)], .065, SEA['hull'], 'wood', 7, .1)])
        for s in (-1, 1): hook(S, x + s * .72, h - .75, -5.8, .2, S.u(-.6, .6), .16, rope=.52)
    hung(S, 13.4, 4.45, -5.72, .55, -.2); F = fish(); S.put([slab((.12, 2., .12), SEA['hull'], 'wood', (x, .95, -5.3)) for x in (-11.6, -8.9)] + [slab((3., .1, .1), SEA['hull'], 'wood', (-10.25, 1.85, -5.3), (0, 0, .02))])
    for i in range(8): S.put(F, (-11.4 + i * .33, 1.5, -5.25), (0, S.u(-1.2, 1.2), S.u(-.1, .1)), S.u(.75, 1.05))
    for x, z, h, d, r in ((-.6, -5.7, 1., False, 0), (.3, -5.4, .85, True, .5), (11.6, -5.3, 1.05, False, 0), (7.4, -5.5, .9, True, -.4), (-14.2, -4.5, 1., False, 0)): barrel(S, x, z, h, d, r)
    S.put([slab((.9, .7, .8), SEA['hull'], 'wood', (1.5, .33, -5.9), (0, .4, 0)), slab((.7, .6, .7), SEA['hull'], 'wood', (12.7, .28, -5.), (0, -.3, .05))])
    for i in range(12): S.put(rock(S.u(.2, .6), 0x4a4c4a, i, 11), (S.u(-15, 15), -.05, S.u(-7, -5.2)))
    weed(S, 9.6, 3.2, -7.35, 1.2, 1.4)
    for x, z in ((-7.2, -5.1), (2.4, -5.1), (9.2, -5.1), (-12.9, -4.6)): candles(S, x, z, 7, .03, .45, 3.4)
    for i in range(6): reeds(S, S.u(-15, 15), S.u(-7, -5.4), 8, 1., 0x5f6048)
    skulls(S, 5.3, -5.1, 7, .02); S.lights.append(((9.6, 2.6, -4.6), 4.5, (1, .55, .25), .5)); S.lights.append(((-7, 2.4, -4.9), 2.2, (1, .55, .25), .5))


def hooks(S):
    """the lair of the Mother of Hooks: under the bow of the ship she was hung from"""
    w = lambda x, z: np.clip(smooth(.05, .3, fbm(x * .35 + 3, 0, z * .5)) * smooth(-2.5, -5.5, z) + smooth(-6.6, -8.4, z), 0, 1)
    def deck(x, z, y):  # wet boards laid over the water
        r = np.floor(z / .62); xx = x + r * 2.3 + .05 * noise(x, 0, z); n = np.floor(xx / 4.2); fz = np.abs(z / .62 - r - .5) * 2; j = np.maximum(smooth(.86, .97, fz), smooth(.985, 1., np.abs(xx / 4.2 - n - .5) * 2)); t = kit._hash(n.astype(int), r.astype(int), (n * 0).astype(int)); c = mix(0x5a5146, 0x37332e, t[:, None]) * (1 + .18 * np.sin(z * 26 + 3 * noise(x * .8, 0, z * 3)) * 1. + .18 * noise(x * 1.4, 1, z * 14))[:, None] * (1 - .85 * j)[:, None]; b = (smooth(.38, .6, fbm(x * .5 + 9, 0, z * .5)) * .55)[:, None]; c = c * (1 - b) + rgb(0x2c1412) * b; k = w(x, z)[:, None]; return c * (1 - k) + rgb(0x141f26) * k, wetter(w(x, z) * (1 - dark(x, z)))
    B = (0, -6.9, 9.3, 5.4, 7.6); dark = beside(hull(*B, dip=2.1), B[2], 2.1)
    ground(S, deck, h=lambda x, z, q: .012 * noise(x * 2, 0, z * 2) - .3 * smooth(-6.4, -7.6, z))
    bow(S, *B, .07, dip=2.1); seasign(S, 0, 4.55, -6.0, 1.75); chain(S, (-1.2, 6.9, -6.4), (-1.1, 5.9, -6.05), .02, .1); chain(S, (1.2, 6.9, -6.4), (1.1, 5.9, -6.05), .02, .1)
    for i, a in enumerate(np.linspace(-2.2, 2.2, 11)):  # gaffs round the ring, like her halo
        R = 1.78; T = Set(2); P = [(0, 0, 0), (0, .45, 0)] + [(.24 - .24 * math.cos(t), .5 + .24 * math.sin(t), 0) for t in np.linspace(0, 3.5, 11)]; T.put(tube(P, [.055] * 6 + [.05, .046, .04, .034, .026, .016, .004], SEA['iron'], 'metal', 7, .05), (0, 0, 0), (0, 0 if a <= 0 else 3.14, 0)); S.put(T.m, (math.sin(a) * R, 4.55 + math.cos(a) * R, -6.), (0, 0, -a))
    for x, y, L in ((-3.6, 7.4, 1.6), (3.7, 7.4, 1.9), (-6.6, 7.4, 1.2), (6.9, 7.4, 1.35)): S.put(tube([(x, y - .1, -9.), (x, y + .1, -7.2), (x, y, -5.7)], [.17, .15, .11], SEA['hull2'], 'wood', 8, .1)); hung(S, x, y, -5.75, L, S.u(-.5, .5))
    for x in (-9.4, 9.5):  # the harbour cranes
        k = np.sign(x); S.put([slab((.42, 7., .42), SEA['hull'], 'wood', (x, 3.4, -6.6)), slab((4., .3, .3), SEA['hull'], 'wood', (x + k * 1.4, 6.2, -6.5), (0, 0, k * .1)), slab((2.4, .2, .2), SEA['hull'], 'wood', (x + k * .75, 5.3, -6.5), (0, 0, k * .85))]); chain(S, (x + k * 3., 6.3, -6.4), (x + k * 3., 3.5, -6.4), 0, .12, None, .03); hook(S, x + k * 3., 3.2, -6.4, .62, .3 * k, .17); net(S, [(x - k * .2, 5.2, -6.2), (x + k * 2.6, 5.6, -6.3), (x + k * 2.2, 1.2, -6.), (x + k * .1, .8, -6.)] if k > 0 else [(x - 2.6, 5.6, -6.3), (x + .2, 5.2, -6.2), (x - .1, .8, -6.), (x - 2.2, 1.2, -6.)], 12, 13, .3, seed=int(x))
    for x, y, z, R, L in ((-5.1, 4.9, -5.3, .26, 3.), (5.3, 5.2, -5.3, .3, 3.), (-7.9, 5.4, -5.2, .3, 2.6), (8.1, 5., -5.2, .24, 3.), (-2.4, 5.3, -5.4, .2, 2.4), (2.5, 5.5, -5.4, .22, 2.3), (-12.9, 4.4, -4.8, .34, 4.), (13., 4.6, -4.8, .34, 4.)): chain(S, (x, y + L, z), (x, y + .1, z), 0, .075); hook(S, x, y, z, R, S.u(-.7, .7), .17)
    lump = Sculpt(); lump.ell((0, .25, 0), (1.5, .8, .75), c=0x343f42, pat='skin', k=.2, disp=lambda X, Y, Z: .1 * fbm(X * 3, Y * 3, Z * 3)); r = S.r  # the catch: a heap of the drowned
    for i in range(11): a = -1.4 + i * .28; y = .25 + .62 * abs(math.sin(i * 1.7)); crowd.drowned_face(i % 5).put(lump, (a, y, .62 - .32 * y - .1 * abs(a)), frame((.25 * a, .25, 1), (0, 1, 0), r.uniform(-.7, .7)), 1.25, k=.05, tone=lambda c: c * [.62, .7, .72])
    for i, (x, y, dx) in enumerate(((-1., .8, -.5), (.4, .95, .2), (1.2, .5, .7), (-.3, .6, -.1))): crowd.reach(0x8e9694, i, (.17, .17), 1.05, .6, (.4, 0), side=1 if i % 2 else -1).put(lump, (x, y, .3), frame((dx, .5, .8), (0, 1, 0)), 1.35, k=.05, tone=lambda c: c * [.68, .76, .78])
    H = lump.mesh(.03)
    for x, s, ry in ((-11.5, 1.1, .35), (10.9, 1., -.35)): S.put(H, (x, 0, -5.4), (0, ry, 0), s); net(S, [(x - 1.9, 1.5, -5.6), (x + 1.7, 1.45, -5.6), (x + 1.8, .05, -4.5), (x - 1.9, .05, -4.5)], 12, 7, -.1, seed=3)
    anchor(S, -2.9, -.2, -5.3, 2.5, (-.1, -.4, .42)); anchor(S, 7.1, -.2, -5.4, 2.8, (-.1, .4, -.38)); weed(S, 0, 2.9, -6.3, 1.5, 1.3, 15)
    for x in (-13.4, -7.6, 4.4, 13.5): S.put(slab((.34, 1.5, .34), SEA['hull2'], 'wood', (x, .5, -5.9 if abs(x) < 13 else -3.8))); S.put(tube([(x + .24 * math.cos(a), .95 + a * .012, (-5.9 if abs(x) < 13 else -3.8) + .24 * math.sin(a)) for a in np.linspace(0, 18, 40)], .035, SEA['rope'], 'cloth', 5, 0))
    for x, z, n in ((-4.7, -5.3, 9), (-1.1, -5.6, 7), (1.6, -5.5, 8), (5.2, -5.2, 9), (12.7, -4.7, 6), (-13.4, -4.8, 6)): candles(S, x, z, n, .02, .5, 4.2)
    S.lights += [((-2.2, 3.2, -4.4), 6.5, (1, .55, .25), .6), ((2.2, 3.2, -4.4), 6.5, (1, .55, .25), .6), ((-10.6, 3., -4.4), 2.6, (1, .55, .25), .5), ((10.6, 3., -4.4), 2.6, (1, .55, .25), .5)]


# ---- the flesh ----
def bulge(S, at, size, faces=(), arms=(), seed=0, res=.045, holes=(), fs=2.2, c=None, amp=.16):
    """a heap of meat with people in it. at: its place; faces: (x, y, which, size) on its front, holes: (x, y, r) mouths"""
    sx, sy, sz = size; P = Sculpt(); C = c or flesh(seed); r = np.random.default_rng(seed + 50); f0 = np.float32(seed * 3.1)
    P.fn((-sx * 1.3, -.4, -sz * 1.4), (sx * 1.3, sy * 1.4, sz * 1.5), lambda X, Y, Z: (np.sqrt((X / sx) ** 2 + (np.maximum(Y, 0) / sy) ** 2 + (Z / sz) ** 2) - 1) * min(sx, sy, sz) * .8 - amp * 1.6 * fbm(X * .9 + f0, Y * .9, Z * .9, 2) - amp * .6 * fbm(X * 2.6, Y * 2.6 + f0, Z * 2.6, 2), c=C, pat='skin', k=.1)
    front = lambda x, y: sz * math.sqrt(max(.03, 1 - (x / sx) ** 2 - (max(y, 0) / sy) ** 2))
    for x, y, rr in holes:
        z = front(x, y); P.sub('ell', at=(x, y, z + .02), r=(rr, rr * .72, rr * .9), c=0x1c0605, k=.12); P.tor((x, y, z + .02), rr * 1.02, rr * .16, s=.74, rot=(1.57, 0, 0), c=0x9a4a3c, pat='wet', k=.1)
        for i in range(11): a = i / 11 * 6.28; P.cap((x + math.cos(a) * rr * .98, y + math.sin(a) * rr * .72, z + .04), (x + math.cos(a) * rr * .62, y + math.sin(a) * rr * .42, z + .1), rr * .1, .008, c=COL['bone'], pat='bone', k=.012)
    for x, y, i, s in faces: z = front(x, y); crowd.monk_face(i).put(P, (x, y, z + .02 * s), frame((x / sx * .6, .1 + y / sy * .3, 1), (0, 1, 0), r.uniform(-.45, .45)), s * fs, k=.09, tone=lambda q: np.clip(q * [1.08, .9, .8], 0, 1))
    for x, y, dx, dy, s in arms: z = front(x, y) * .8; crowd.reach(0xa8705c, int(abs(x) * 10) % 5, (.17, .17), 1.05, .6, (.35, 0), side=1 if dx > 0 else -1).put(P, (x, y, z), frame((dx, dy, .8), (0, 1, 0)), s * fs * .8, k=.08)
    m = P.mesh(res); S.put(m, at); return m


def sinew(S, a, b, r=.07, sag=.4, seed=0, forks=2):
    """a cord of flesh stretched between two walls, thin in the middle"""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); n = max(7, int(L / .3)); t = np.linspace(0, 1, n); P = [a + (b - a) * q - np.array((0, sag * 4 * q * (1 - q), 0)) + .1 * np.array((0, float(noise(np.float32(q * 5), np.float32(seed), np.float32(1.))), float(noise(np.float32(q * 5), np.float32(seed), np.float32(4.))))) for q in t]; R = r * (1 + 2.6 * np.abs(t - .5) ** 2.2 * 4); C = flesh(seed); col = lambda x, y, z: C(x, y, z); M = [tube(P, R, col, 'skin', 8, .35)]
    for _ in range(forks): i = int(S.r.integers(1, n - 1)); e = P[i] + np.array((S.u(-.9, .9), -S.u(.4, 1.3), S.u(-.15, .15))); M.append(tube([P[i], (P[i] + e) / 2 + (S.u(-.1, .1), 0, 0), e], [r * .8, r * .45, r * .6], lambda x, y, z: C(x, y, z) * .7, 'skin', 6, .4))
    S.put(M)


def crept(S, x, z, h, r=.5, seed=0, y0=0.):
    """flesh that climbs a pillar"""
    C = flesh(seed); M = []
    for k in range(4): a0 = S.u(0, 6.28); H = h * S.u(.55, 1.); q = np.linspace(0, 1, 13); w = S.u(1.2, 2.8) * (1 if k % 2 else -1); M.append(tube([(x + math.cos(a0 + w * t) * r * 1.03, y0 + H * t, z + math.sin(a0 + w * t) * r * 1.03) for t in q], [S.u(.13, .24) * (1 - .8 * t) + .02 for t in q], C, 'skin', 8, .45))
    S.put(M); S.put(rock(r * 1.55, C, seed, 13, .6, 'skin'), (x, .02, z))


def eyeballs(S, pts):
    for x, y, z, r in pts:
        P = Sculpt(); P.ell((0, 0, 0), r * 1.25, c=flesh(int(x * 9)), pat='skin').sub('ell', at=(0, 0, r * .8), r=(r * 1.02, r * .62, r * .8), k=r * .2, c=0x3a1210).ell((0, 0, r * .12), r, c=0xb8ab88, pat='wet', k=.004).tint((0, 0, r * 1.1), (r * .5, r * .5, r * .35), 0x5a3a12, 1.).tint((0, 0, r * 1.12), (r * .24, r * .24, r * .3), 0x080504, 1.); S.put(P.mesh(max(.018, r / 11)), (x, y, z), (S.u(-.2, .2), S.u(-.35, .35), 0))


def meatfloor(S, a=0x6a5a4c, b=0x463a32, grow=.0, tiles=True):
    g = lambda x, z: np.clip(smooth(.02 - grow, .2 - grow, fbm(x * .42 + 5, 0, z * .6)) * smooth(-1.5, -4.6, z) + smooth(-5.6, -7.2, z) * (.5 + grow * 3) + .8 * smooth(.3 - grow * .4, .42 - grow * .4, fbm(x * .5 + 30, 0, z * .8)), 0, 1); C = flesh(5)
    def f(x, z, y): base = flags(x, z, a, b, 1.35, 1.1, .05) if tiles else earth(x, z, a, b, .15); k = g(x, z); edge = np.clip(k * (1 - k) * 4, 0, 1)[:, None]; c = base * (1 - k[:, None]) + C(x, y * 0, z) * k[:, None]; c = c * (1 - .45 * edge) + rgb(DEEP) * .45 * edge; bl = np.clip(smooth(.25, .5, fbm(x * .7 + 60, 0, z * 1.1)) * smooth(.5, .9, k), 0, 1); return c * (1 - .6 * bl[:, None]) + rgb(0x3a0c0a) * .6 * bl[:, None], np.full(len(x), PAT['stone'], np.uint8)
    ground(S, f, h=lambda x, z, q: .02 * fbm(x, 0, z) + g(x, z) * (.05 + .05 * fbm(x * 1.6, 0, z * 1.6)) + q * g(x, z) * .25)


def cloister(S):
    """jobs in the swallowed monastery: its arches still stand, he grows over them"""
    meatfloor(S); c = 0x7a6a58
    for x in (-13.8, -9.2, -4.6, 0, 4.6, 9.2, 13.8): column(S, x, -6.7, 4.6, .36, c); crept(S, x, -6.7, S.u(2.6, 5.), .42, int(x * 3) + 60)
    for x in (-11.5, -6.9, -2.3, 2.3, 6.9, 11.5): arch(S, x, -6.7, 4., 3.6, .26, c)
    wall(S, -16.5, -3.6, -9.6, 6.4, c, ruin=.1); wall(S, 4., 16.5, -9.6, 6.4, c, ruin=.2)
    for x in (-11.5, 11.5): window(S, x, 1.5, -9.3, 1.9, 2.1, (0x7a1e18, 0xa8602c, 0x5a1a18, 0x3a2030), 8)
    bulge(S, (.2, -.2, -9.2), (3.5, 4.6, 1.7), ((-1.7, 2.2, 0, 1.3), (1.5, 2.9, 2, 1.45), (0, 3.5, 1, .9), (-.2, .9, 4, 1.), (2.1, 1.1, 5, .9), (-2.2, .8, 3, .8)), ((-1., 1.4, -.5, .1, 1.4), (1.0, 1.9, .4, .3, 1.3), (-2.2, 3., -.6, .4, 1.2)), 3, .055, ((.0, 2.25, .62),))
    bulge(S, (-6.9, -.2, -8.6), (1.5, 2.2, .9), ((-.4, 1.2, 1, .9), (.6, .7, 0, .75)), ((.4, 1.6, .4, .5, 1.1),), 8); bulge(S, (7.1, -.2, -8.4), (1.7, 1.9, .9), ((.3, 1.1, 2, 1.), (-.9, .5, 4, .7)), ((-.6, 1.3, -.4, .4, 1.1),), 12)
    for i, (a, b, s) in enumerate((((-9.2, 5.2, -6.5), (-4.6, 4.7, -6.4), .8), ((-4.6, 4.9, -6.4), (0, 5.4, -6.4), .7), ((0, 5., -6.4), (4.6, 5.5, -6.5), .9), ((4.6, 4.6, -6.4), (9.2, 5.2, -6.5), .6), ((-13.8, 4.6, -6.4), (-9.2, 5., -6.4), .5), ((9.2, 5., -6.4), (13.8, 4.4, -6.4), .7), ((-11.2, 0, -5.8), (-9.2, 3.4, -6.4), -.1), ((6.2, 0, -5.7), (4.7, 3.6, -6.3), -.1))): sinew(S, a, b, .075, s, i, 3)
    for i, x in enumerate((-11.8, -3.1, 6.7, 11.9)): pew(S, x, -5.5, S.u(-.3, .3), 2.2, fallen=i == 1)
    icross(S, -2.4, .0, -5.6, 2.3, 0x8a6a34, tilt=3.05); eyeballs(S, ((-1.5, 3.9, -7.75, .26), (1.0, 4.1, -7.75, .2), (2.7, 2.4, -7.95, .24), (-9.2, 3.1, -6.25, .17), (4.7, 2.4, -6.25, .19), (13.6, 2.8, -6.25, .18)))
    for x, z, n in ((-10., -5.2, 8), (-5.6, -5.5, 7), (1.3, -5.6, 8), (5., -5.2, 6), (9.8, -5.4, 8), (14.2, -4.6, 6)): candles(S, x, z, n, .02, .5, 3.8)
    for x in (-13.9, 8.2): brazier(S, x, -5.1, 1.3, 5)
    skulls(S, 3.3, -5.3, 8); S.lights += [((0, 2.4, -6.9), 5., (1, .56, .34), .7), ((-6.9, 2., -7.2), 1.6, (1, .56, .34), .5), ((7.1, 2., -7.2), 1.6, (1, .56, .34), .5)]


def orchard(S):
    """jobs in the monks' orchard: nothing grows here but people"""
    meatfloor(S, 0x54402f, 0x35281e, .02, False); r = S.r; bark = lambda x, y, z: np.clip(flesh(4, 0x74382c, 0x9a6a50)(x, y, z) * (.75 + .25 * smooth(0, 4, y))[..., None], 0, 1)
    for x, z, h, w, l in ((-11.2, -6.6, 7.6, .55, .16), (-4.6, -7.4, 7.2, .46, -.12), (4.4, -6.8, 7.8, .56, .1), (11.6, -7., 7.4, .5, -.18), (.2, -10.6, 7.4, .4, .05), (-15.4, -9.4, 8, .45, 0), (8., -10.8, 7.6, .4, .06)): tree(S, x, z, h, w, 3, l, bark, 7, .3)
    B = np.concatenate([m['v'] for m in S.m[-7:-2]]); B = B[(B[:, 1] > 3.4) & (B[:, 1] < 6.2) & (B[:, 2] > -8.2) & (B[:, 2] < -5.) & (np.abs(B[:, 0]) < 15)]; got = []
    for q in B[r.permutation(len(B))]:  # their faces hang from the boughs like fruit
        if len(got) > 17 or any(abs(q[0] - g[0]) < .95 for g in got): continue
        got.append(q); i = len(got); x, z = float(q[0]), float(q[2]); y = max(2.5, float(q[1]) - S.u(.9, 2.)); s = S.u(1.35, 1.8); S.put(tube([(x, q[1], z), (x + .04, (y + q[1]) / 2, z), (x, y + .13 * s, z - .02)], [.03, .024, .05], bark, 'skin', 6, .3)); m = face('monk', i % 6, s); S.put({**m, 'c': np.clip(m['c'] * np.float32([1.05, .9, .8]), 0, 1)}, (x, y, z), (S.u(.0, .25), S.u(-.4, .4), S.u(-.2, .2)))
    for i in range(17):  # and their hands come up in rows
        x = -14 + i * 1.72 + S.u(-.3, .3); z = -5.3 - .75 * (i % 3); P = Sculpt(); s = S.u(1.5, 2.2); crowd.reach(0xa07060, i % 6, (.2, .19), 1.1, S.u(.3, .8), (S.u(-.2, .5), 0), side=1 if i % 2 else -1).put(P, (0, -.12, 0), frame((S.u(-.25, .25), 1, S.u(0, .35)), (0, 0, 1), S.u(0, 6)), s, k=.02); S.put(P.mesh(.024), (x, 0, z)); S.put(rock(.26, 0x3a2a20, i, 9, .45), (x, 0, z))
    bulge(S, (.1, -.25, -8.6), (2.3, 2.1, 1.1), ((-1.1, 1., 2, .9), (1., 1.3, 0, 1.), (.0, .5, 5, .7)), ((-.4, 1.6, -.3, .7, 1.2), (1.6, .8, .7, .3, 1.)), 21, .05, ((0, 1.35, .42),)); wall(S, -16, -6.6, -9.8, 2.5, 0x6a5c4c, ruin=.6); wall(S, 6.4, 16, -9.8, 2.7, 0x6a5c4c, ruin=.6); arch(S, -8.6, -9.4, 2.8, 2.2, .26, 0x6a5c4c)
    S.put(lathe([(.95, 0), (.98, .15), (.9, .75), (1., .9), (.98, 1.), (.72, 1.), (.7, .55), (.01, .5)], 0x6a5c4c, 'stone', 22), (8.2, 0, -5.9)); S.put(rock(.72, flesh(9), 4, 12, .4, 'skin'), (8.2, .78, -5.9)); sinew(S, (8.8, .95, -5.5), (9.9, .0, -5.2), .09, -.25, 3, 1)  # the well has filled with him
    eyeballs(S, ((8.05, 1.08, -5.6, .16), (8.5, 1.02, -5.55, .12), (-11.1, 2.1, -6.05, .18), (4.6, 1.8, -6.2, .2)))
    for x, z in ((-7.6, -6.), (2.2, -6.1), (12.9, -5.6)): S.put([slab((.13, 1.7, .1), COL['oldwood'], 'wood', (x, .8, z), (0, 0, S.u(-.1, .1))), slab((.8, .12, .08), COL['oldwood'], 'wood', (x, 1.2, z + .06), (0, 0, S.u(-.15, .15)))])
    for x, z, n in ((-9.3, -5.2, 8), (-2.4, -5.2, 7), (3.5, -5.2, 7), (6.6, -5.2, 6), (13.5, -4.6, 7), (-13.8, -4.4, 6)): candles(S, x, z, n, .02, .45, 3.8)
    skulls(S, -5.8, -5.2, 9); S.lights += [((-3, 3., -4.9), 1.8, (1, .5, .28), .6), ((6, 3., -4.9), 1.8, (1, .5, .28), .6), ((-10.5, 3., -4.9), 1.6, (1, .5, .28), .6), ((12.4, 3., -4.9), 1.4, (1, .5, .28), .6)]


def maw(S):
    """the lair of the Flesh Colossus: the monks' church from the inside of him. The altar is a mouth"""
    meatfloor(S, 0x5e4c40, 0x3c2f28, .09); C = flesh(2); X0, Y0, Z0, RX, RY = 0, 3.15, -8.9, 2.75, 2.5; P = Sculpt()
    P.fn((-6.2, -.6, -2.4), (6.2, 8., 1.8), lambda X, Y, Z: (np.sqrt((X / 5.6) ** 2 + ((Y - 2.6) / 4.8) ** 2 + (Z / 1.5) ** 2) - 1) * 1.3 - .3 * fbm(X * .8, Y * .8, Z * .8, 2) - .1 * fbm(X * 2.5, Y * 2.5, Z * 2.5, 2), c=C, pat='skin', k=.2)
    P.sub('fn', lo=(-3.4, .2, -1.6), hi=(3.4, 6.2, 2.4), f=lambda X, Y, Z: np.maximum((np.sqrt((X / RX) ** 2 + ((Y - Y0) / RY) ** 2) - 1) * 2., -1.25 - Z), c=0x240807, k=.35)
    for i, (rr, w, z) in enumerate(((1.1, .34, 1.0), (1.02, .24, .55))): a = np.linspace(0, 6.283, 41); P.line([(math.cos(t) * RX * rr, Y0 + math.sin(t) * RY * rr, z + .1 * math.sin(t * 5)) for t in a], [w * (1 + .25 * math.sin(t * 7 + i)) for t in a], c=flesh(6, 0xa0493c, 0xb87a62), pat='wet' if i else 'skin', k=.2)
    for i in range(10): a = .3 + i / 10 * 6.283; q = (math.cos(a) * 4.35, Y0 - .2 + math.sin(a) * 3.65); (crowd.monk_face(i % 6).put(P, (q[0], q[1], 1.12 - .035 * (q[0] ** 2 * .55 + (q[1] - 2.6) ** 2 * .5)), frame((q[0] * .09, (q[1] - 2.6) * .06, 1), (0, 1, 0), S.u(-.5, .5)), 2.9 * S.u(.8, 1.15), k=.13, tone=lambda c: np.clip(c * [1.06, .87, .77], 0, 1)) if .4 < q[1] < 6.6 else None)
    S.put(P.mesh(.06), (X0, 0, Z0)); T = []
    for row, n, L, zz, kk in ((0, 26, .95, .95, .96), (1, 22, .7, .35, .9)):  # two rows of teeth, all round
        for i in range(n):
            a = (i + .5 * row) / n * 6.283; l = L * S.u(.65, 1.15) * (1.25 if math.sin(a) > .5 or math.sin(a) < -.5 else .8); o = np.array((math.cos(a) * RX * kk, Y0 + math.sin(a) * RY * kk, Z0 + zz)); d = np.array((-math.cos(a), -math.sin(a), .22)); T.append(tube([o - d * .2, o + d * l * .5 + (0, 0, .05), o + d * l], [.15, .115, .012], COL['bone'], 'bone', 7, .12))
    S.put(T); icross(S, 0, 1.55, Z0 - .62, 3.4, COL['gold'], .15, rays=24, tilt=0.); S.m[-1] = S.m[-1]
    G = lathe([(3.1, .9), (2.75, .2), (2.2, -.45), (1.7, -.6), (1.6, -.95), (1.05, -1.1), (.95, -1.4), (.4, -1.55), (.01, -1.6)], flesh(14, 0x4c1a16, 0x6e3a30, 0x1c0806), 'skin', 36); v = G['v']; k = smooth(-1.5, .6, v[:, 1])[:, None]; G['c'] = G['c'] * (.12 + .88 * k); G['v'] = np.stack([v[:, 0], v[:, 2] * .92, v[:, 1]], 1).astype(np.float32)
    if np.sum(kit.normals(G)[:, 2]) < 0: G['f'] = G['f'][:, ::-1]
    S.put(G, (0, Y0, Z0 - .5))  # the throat
    Q = Sculpt(); W = curve([(0, 1.0, -.7), (.05, 1.02, .35), (.05, .62, 1.35), (-.1, .12, 2.2), (-.05, .02, 3.1)], 22); wd = [.95 * (1 - .55 * (i / 21) ** 2.6) for i in range(22)]; nz = lambda X, Y, Z: .035 * noise(X * 9, Y * 9, Z * 9)
    for i in range(21): Q.cap(W[i], W[i + 1], wd[i], wd[i + 1], flat=(1, .34), c=flesh(11, 0x7e3d3a, 0xa06a5c, 0x401816), pat='skin', k=.12, disp=nz)
    Q.line([p + (0, .33 * w + .02, .1 * w) for p, w in zip(W[:15], wd)], [.07 * min(1, (15 - i) / 6) for i in range(15)], sub=True, k=.16, c=0x4a1a18); S.put(Q.mesh(.045), (0, 0, Z0))
    for x in (-13.6, -8.9, 8.9, 13.6): column(S, x, -6.9, 6., .42, 0x6e5e50); crept(S, x, -6.9, 6., .5, int(x) + 90)
    for s in (-1, 1): arch(S, s * 11.25, -6.9, 4.1, 5., .28, 0x6e5e50)
    for i in range(6):  # ribs overhead and at the sides
        for s in (-1, 1): z = -9.4 + i * .75; S.put(tube(curve([(s * (6.3 + .25 * i), -.1, z), (s * (6.9 + .2 * i), 2.6, z), (s * (6.2 + .2 * i), 5.2, z), (s * (4.2 + .1 * i), 7.2, z), (s * 1.6, 8.1, z)], 19), np.linspace(.25, .08, 19), COL['bone'], 'bone', 9, .16)) if i % 2 == 0 else None
    for x, k in ((-11.2, 0), (11.3, 1)): bulge(S, (x, -.2, -9.), (2.3, 3.9, 1.1), ((-.9, 2.6, k, 1.2), (.8, 1.8, 2 + k, 1.3), (-.5, .9, 4, .9), (.7, 3.2, 5, .8)), ((.1, 1.5, .1, .1, 1.4), (-1.4, 1.8, -.5, .5, 1.2), (1.4, .9, .6, .2, 1.1)), 31 + k, .055, ((-.2, 1.75, .36),))
    for i, (a, b, s) in enumerate((((-8.9, 5.6, -6.7), (-5., 6.4, -7.8), .5), ((8.9, 5.4, -6.7), (5., 6.5, -7.8), .6), ((-13.6, 5.4, -6.6), (-8.9, 4.6, -6.6), .7), ((13.6, 5., -6.6), (8.9, 5.8, -6.6), .7), ((-8.8, 2.8, -6.5), (-5.6, 1.2, -7.4), .2), ((8.8, 3.1, -6.5), (5.6, 1.4, -7.4), .2))): sinew(S, a, b, .1, s, 20 + i, 4)
    eyeballs(S, ((-4.9, 4.9, -7.75, .34), (4.8, 5.1, -7.7, .3), (-5., 2.1, -7.75, .26), (5.1, 2.3, -7.7, .32), (-2.6, 6.55, -7.65, .28), (2.4, 6.7, -7.65, .24), (0, 6.75, -7.6, .34), (-9., 3.6, -6.35, .2), (9., 2.5, -6.35, .2)))
    for x, z, n in ((-9.9, -5.3, 9), (-6.7, -5.6, 8), (-3.3, -5.7, 8), (3.4, -5.7, 8), (6.8, -5.5, 8), (10.1, -5.2, 9), (-14.2, -4., 6), (14.2, -4., 6)): candles(S, x, z, n, .03, .55, 4.2)
    skulls(S, -5., -5.2, 9); skulls(S, 5., -5.3, 9); S.lights += [((0, 3.2, Z0 + .35), 9., (1, .5, .2), .5), ((-3.4, 4.6, -6.2), 3.4, (1, .56, .34), .7), ((3.4, 4.6, -6.2), 3.4, (1, .56, .34), .7), ((-11.2, 3., -7.1), 2.6, (1, .56, .34), .6), ((11.2, 3., -7.1), 2.6, (1, .56, .34), .6)]


# ---- the church ----
def templar(c=0x8a8272, sword=True):
    """a stone knight, both hands on the pommel of his sword"""
    if 'kn' not in KEPT:
        M = figure(cast.knight, .022, [((-.3, .5, .55), (0, -.7, .9)), ((.3, -.5, .55), (0, .7, .9))]); KEPT['kn'] = M
    M = paint(KEPT['kn'], c, mix_c(c, .72), 2.2, .25, 'stone', .55); T = [M]
    if sword: T += [slab((.12, 1.35, .05), c, 'stone', (0, .72, .47), res=.2, taper=-.12), slab((.52, .08, .08), c, 'stone', (0, 1.36, .47), res=.15), slab((.07, .3, .07), c, 'stone', (0, 1.5, .47), res=.1), rock(.07, c, 1, 7, 1)]; T[-1]['v'] += np.float32((0, 1.68, .47))
    return join(T)


def statue(S, x, z, ry=0., s=1.35, base=1.1, c=0x8a8272):
    S.put([slab((1.5, .25, 1.4), c, at=(0, .12, 0)), slab((1.15, base - .4, 1.05), c, at=(0, base / 2 + .02, 0)), slab((1.35, .16, 1.25), c, at=(0, base - .08, 0))], (x, 0, z), (0, ry, 0)); S.put(templar(c), (x, base, z), (0, ry, 0), s); icross(S, x + math.sin(ry) * .56, .28, z + math.cos(ry) * .56, .62, COL['gold'], .2, ry, th=.05)


def crossbanner(S, x, y, z, w=1.5, h=3.6, c=0x6a1a16, g=0xb08a44, seed=0, pole=True):
    """a long banner with the cross turned on its head"""
    a, b = rgb(c), rgb(g)
    def col(X, Y, Z): u, v = X / w, -Y / h; k = ((np.abs(u) < .055) & (v > .16) & (v < .78)) | ((np.abs(u) < .26) & (np.abs(v - .58) < .03)); e = (np.abs(np.abs(u) - .43) < .02); return np.where((k | e)[:, None], b, a)
    m = cloth(w, h, c, .07, .45, seed, 34); v = m['v']; flat = _tone(col, v, .25, 2.5); S.put({**m, 'c': flat}, (x, y, z)); S.put([tube([(x - w * .6, y + .03, z), (x + w * .6, y + .03, z)], .05, COL['brass'], 'gold', 7, 0)] + [rock(.09, COL['brass'], 1, 7, 1, 'gold'), rock(.09, COL['brass'], 2, 7, 1, 'gold')]); q = S.m[-1]['v']; n = len(rock(.09, 0, 1, 7, 1)['v']); q[-2 * n:-n] += np.float32((x - w * .62, y + .03, z)); q[-n:] += np.float32((x + w * .62, y + .03, z))


def rose(S, x, y, z, R=1.8, cols=(0x8a2218, 0xc08a3a, 0x9a3a22, 0x3a4a78, 0xd8b060), light=12., c=0x857866):
    """a round window: stone petals, glass lit from behind"""
    a = np.linspace(0, 6.283, 49); M = [tube(np.stack([np.cos(a) * R * k, np.sin(a) * R * k, 0 * a], 1), t, c, 'stone', 9, .06, False) for k, t in ((1.04, .2), (.62, .07), (.24, .08))]; n = 12; G = []
    for i in range(n):
        t = i / n * 6.283; M.append(tube([(math.cos(t) * R * .24, math.sin(t) * R * .24, 0), (math.cos(t) * R, math.sin(t) * R, 0)], .06, c, 'stone', 7, .06)); b = t + 3.1416 / n; q = np.linspace(0, 6.283, 13); M.append(tube(np.stack([math.cos(b) * R * .8 + np.cos(q) * R * .15, math.sin(b) * R * .8 + np.sin(q) * R * .15, 0 * q], 1), .035, c, 'stone', 6, 0, False))
        for k0, k1, m in ((.0, .24, 1), (.24, .62, 2), (.62, 1., 3)):
            for j in range(m):
                r0, r1 = R * (k0 + (k1 - k0) * j / m), R * (k0 + (k1 - k0) * (j + .94) / m); w = 6.283 / n * .97; p = np.array([(math.cos(t + w * f) * r, math.sin(t + w * f) * r, -.06) for r in (r0, r1) for f in (0, .5, 1)], np.float32); f = np.array([(0, 3, 4), (0, 4, 1), (1, 4, 5), (1, 5, 2)]); G.append(dict(v=p, f=f, c=np.tile(rgb(cols[int(S.r.integers(len(cols)))]) * S.u(.7, 1.35), (6, 1)).clip(0, 1).astype(np.float32), p=np.zeros(6, np.uint8)))
    S.put(M, (x, y, z)); g = join(G); g['v'] = g['v'] + np.float32((x, y, z)); S.glass.append(g); S.lights.append(((x, y, z + .9), light, (1, .62, .32), .8))


def stand(S, x, z, h=2.2, n=7, light=3.):
    """a tall church candlestick with a ring of candles"""
    S.put([lathe([(.36, 0), (.34, .06), (.12, .16), (.07, .3), (.06, h * .5), (.11, h * .54), (.06, h * .58), (.05, h - .15), (.12, h - .05), (.44, h), (.46, h + .05), (.01, h + .04)], COL['gold'], 'gold', 16)], (x, 0, z))
    for i in range(n): a = i / max(1, n - 1) * 6.283; q = .36 if i else 0; candle(S, x + math.cos(a) * q, h + .03, z + math.sin(a) * q, S.u(.2, .36) if i else .46, .05)
    S.lights.append(((x, h + .7, z), light, (1, .58, .26), .2))


def steps(S, x, z, w, n=4, c=0x857866, d=.42, rise=.17):
    for i in range(n): S.put(slab((w - i * d * 1.6, rise, d * (n - i) + .2), c, at=(x, rise * (i + .5), z - d * i * .5), res=.35))


def gate(S):
    """jobs before the Abbot's cathedral: his square, his knights in stone, his banners"""
    a, b = 0x8a8274, 0x635d54; mark = lambda x, z: np.maximum(np.maximum(smooth(.34, .1, np.abs(x)) * smooth(3.4, 3.1, np.abs(z + .3)), smooth(.34, .1, np.abs(z - 1.2)) * smooth(2.2, 1.9, np.abs(x))), smooth(.34, .12, np.abs(np.hypot(x * .72, z + .3) - 3.9)))  # the turned cross in its ring, painted on the stones
    def fl(x, z, y): c = flags(x, z, a, b, 1.5, 1.2, .12); k = mark(x, z)[:, None] * .7; c = c * (1 - k) + rgb(0x7a2a1c) * (.75 + .3 * noise(x * 5, 0, z * 5))[:, None] * k; q = (smooth(.1, .5, fbm(x * .4, 6, z * .4)) * .32)[:, None]; return c * (1 - q) + rgb(COL['snow']) * q * .9, PAT['stone']
    ground(S, fl, h=lambda x, z, q: .015 * fbm(x, 0, z)); c = 0x8c8272; Z = -9.6
    wall(S, -8.2, -1.75, Z, 7.2, c, .7, 0); wall(S, 1.75, 8.2, Z, 7.2, c, .7, 0)
    steps(S, 0, Z + 1.7, 9.6, 4, c); S.put(slab((3.3, 4.6, .2), 0x1a120d, 'wood', (0, 2.6, Z - .15), wear=0)); S.put([slab((1.45, 4.4, .16), COL['wood'], 'wood', (s * .78, 2.6, Z), res=.3) for s in (-1, 1)] + [slab((1.4, .1, .06), COL['rust'], 'metal', (s * .78, y, Z + .12)) for s in (-1, 1) for y in (1.3, 2.5, 3.7)])
    for k, t in ((3.3, .22), (3.9, .2), (4.5, .24)): S.put(tube([(p[0], p[1] + .65, 0) for p in arch_pts(k, 2.5)], t, c, 'stone', 9, .08), (0, 0, Z + .25 + (k - 3.3) * .35))
    S.put(slab((4.6, 2.9, .7), c, at=(0, 5.9, Z)), (0, 0, 0)); rose(S, 0, 6.2, Z + .42, 1.35, light=10); icross(S, 0, 1.95, Z + .3, 2.7, COL['gold'], .15, rays=16)
    for s in (-1, 1):
        x = s * 6.4; S.put([slab((2.9, 9., 2.2), c, at=(x, 4.5, Z + .2), res=.5), slab((3.2, .3, 2.5), c, at=(x, 4.9, Z + .2)), slab((3.2, .3, 2.5), c, at=(x, 7.4, Z + .2))]); window(S, x, 5.3, Z + 1.35, .95, .9, light=2.5, c=c); S.put([tube([(x + p[0], p[1] + .5, Z + 1.36) for p in arch_pts(1.6, 2.)], .13, c, 'stone', 8, .06)]); S.put(slab((1.45, 3.3, .1), 0x15100d, 'none', (x, 2., Z + 1.3), wear=0)); statue(S, x, Z + 2.1, 0, 1.15, .8, c)
        crossbanner(S, s * 3.15, 6.6, Z + .62, 1.25, 3.9, seed=2 + s); wall(S, *(sorted((s * 8.2, s * 16.5))), Z - .4, 4.6, c, .5, .15)
        for x2 in (s * 10.2, s * 13.6): S.put(tube([(x2, 0, -7.8), (x2, 5.6, -7.8)], .07, COL['oldwood'], 'wood', 7)); crossbanner(S, x2, 5.5, -7.7, 1.25, 3.3, [0x6a1a16, 0x8a7a5c][int(abs(x2) > 12)], [0xb08a44, 0x4a1512][int(abs(x2) > 12)], int(x2) + 20)
        statue(S, s * 11.9, -6., -s * .25, 1.35, 1.1, c); statue(S, s * 14.9, -3.4, -s * .9, 1.35, 1.1, c); stand(S, s * 2.9, -6.3, 2., 7, 4.); stand(S, s * 9.1, -5.4, 2.2, 7, 4.)
    for x, z, n in ((-4.4, -5.8, 9), (4.5, -5.8, 9), (-11.9, -4.9, 7), (11.9, -4.9, 7), (-1., -7., 5), (1.1, -7., 5)): candles(S, x, z, n, .02, .5, 3.4)
    for i in range(7): S.put(rock(S.u(.14, .3), a, i), (S.u(-13, 13), 0, S.u(-5.8, -5.2)))
    S.lights += [((0, 2.2, Z + 1.6), 3.4, (1, .6, .3), .5), ((-6.4, 2.4, Z + 3.6), 2.2, (1, .58, .28), .5), ((6.4, 2.4, Z + 3.6), 2.2, (1, .58, .28), .5)]


def belfry(S):
    """the lair of the Bell Abbot: the throne of the Pope, under the great bell he wears for a head"""
    a, b = 0x7c7266, 0x4e463e; rug = lambda x, z: np.abs(x) < 2.1
    def fl(x, z, y): c = flags(x, z, a, b, 1.25, 1.25, .04); r = np.floor(z / 1.25); q = ((np.floor((x + (r % 2) * .62) / 1.25) + r) % 2 == 0)[:, None]; c = np.where(q, c * .72, c); k = rug(x, z)[:, None]; e = (np.abs(np.abs(x) - 1.85) < .09)[:, None]; cr = ((np.abs(x) < .12) & (z > -4.6) & (z < .9) | (np.abs(x) < .95) & (np.abs(z + .5) < .12))[:, None]; red = rgb(0x661a16) * (.8 + .25 * fbm(x * 2, 0, z * 2))[:, None]; return np.where(k, np.where(e | cr, rgb(COL['brass']) * .85, red), c), np.where(rug(x, z), PAT['cloth'], PAT['stone'])
    ground(S, fl, h=lambda x, z, q: .012 * fbm(x, 0, z)); c = 0x7d766c; Z = -9.7
    wall(S, -16.5, 16.5, Z, 8.4, c, .6, 0, 0, .8); rose(S, 0, 5.15, Z + .45, 2.25, light=16)
    for x in (-13.4, -9.2, -5., 5., 9.2, 13.4): column(S, x, -7., 6.6, .46, c)
    for x in (-11.3, -7.1, 7.1, 11.3): arch(S, x, -7., 3.7, 5.6, .28, c); window(S, x, 1.7, Z + .4, 1.7, 2.5, (0x8a2218, 0xc08a3a, 0x9a3a22, 0x3a4a78), 7, c)
    steps(S, 0, -7.7, 7.2, 4, c, .5, .2); T = Set(6); g = COL['gold']; T.put([slab((1.9, .22, 1.3), g, 'gold', (0, .75, 0)), slab((1.8, .7, 1.2), COL['wood'], 'wood', (0, .36, 0)), slab((1.75, 2.6, .18), 0x5e1a16, 'cloth', (0, 2., -.55)), slab((1.6, .2, 1.1), 0x6a1c18, 'cloth', (0, .92, .06))])  # the throne
    for s in (-1, 1): T.put([slab((.2, 3.7, .24), g, 'gold', (s * .95, 1.85, -.55), res=.15), slab((.2, .16, 1.2), g, 'gold', (s * .95, 1.45, .05)), slab((.18, .8, .18), g, 'gold', (s * .95, 1.05, .56)), rock(.2, g, 3, 9, 1, 'gold')]); T.m[-1]['v'][-9 * 18:] += np.float32((s * .95, 3.85, -.55))
    T.put(tube([(p[0], p[1] + 2.6, -.55) for p in arch_pts(1.95, .6)], .12, g, 'gold', 8, .06)); [S.put(m, (0, .8, -8.4)) for m in T.m]; icross(S, 0, 4.3, -8.55, 2.5, g, .15, rays=28)
    bell(S, -7.1, 4.5, -5.9, .78, tilt=.08, rope=3.); bell(S, 7.1, 4.2, -5.9, .85, tilt=-.06, rope=3.); bell(S, -11.4, 3.6, -5.8, 1., tilt=-.05, rope=4.); bell(S, 11.4, 3.9, -5.8, .95, tilt=.07, rope=4.); bell(S, -3.3, 6.1, -6.2, .55, rope=2.); bell(S, 3.4, 5.9, -6.2, .6, rope=2.)
    S.put([slab((33, .4, .42), COL['oldwood'], 'wood', (0, 8.2, -6.), res=.5), slab((33, .3, .3), COL['oldwood'], 'wood', (0, 7.5, -7.), res=.5)])
    S.put({**lathe([(.02, 1.5), (.5, 1.42), (.62, .95), (.76, .45), (1.04, .1), (1.16, .02), (1.22, .08), (1.2, .18), (1.1, .25), (.94, .45), (.97, .5), (.88, .58), (.78, .92), (.73, 1.2), (.76, 1.31), (.6, 1.52), (.3, 1.64), (.02, 1.7)], 0x7a6230, 'metal', 34)}, (8.5, .82, -5.6), (-1.28, 0, .5), .82)  # one that fell, cracked
    for s in (-1, 1):
        statue(S, s * 4.05, -7.2, -s * .12, 1.25, .75, c); statue(S, s * 14.6, -3.6, -s * 1., 1.4, 1.1, c); crossbanner(S, s * 9.2, 6.3, -6.42, 1.15, 3.8, seed=5 + s); crossbanner(S, s * 13.4, 6.3, -6.42, 1.15, 3.8, 0x8a7a5c, 0x4a1512, 8 + s); stand(S, s * 2.55, -6., 2., 7, 4.); stand(S, s * 5.6, -5.4, 2.3, 7, 4.)
        M = figure(cast.host_monk, .028) if 'mk' not in KEPT else KEPT['mk']; KEPT['mk'] = M
    for x, z, n in ((-10.6, -5.3, 10), (-3.9, -5.5, 7), (4., -5.4, 7), (10.9, -5.2, 10), (-13.2, -5., 7), (13.2, -5., 7), (-1.7, -7.2, 4), (1.7, -7.2, 4)): candles(S, x, z, n, .02 if z > -7 else .3, .5, 3.6)
    pew(S, -8.3, -5.4, .2); S.lights += [((0, 2.6, -6.6), 4.6, (1, .7, .46), .6), ((-7.1, 3.2, -5.2), 1.6, (1, .68, .44), .5), ((7.1, 3.2, -5.2), 1.6, (1, .68, .44), .5)]


LAIRS = dict(wreck=(wreck, 41), hooks=(hooks, 42), cloister=(cloister, 43), orchard=(orchard, 44), maw=(maw, 45), gate=(gate, 46), belfry=(belfry, 47))
LAIR_AIR = dict(wreck=((.04, .06, .085), (.32, .5, .8)), hooks=((.034, .055, .08), (.28, .48, .82)), cloister=((.06, .042, .042), (.6, .38, .36)), orchard=((.07, .044, .04), (.75, .42, .34)), maw=((.055, .032, .03), (.6, .3, .26)), gate=((.055, .062, .085), (.5, .56, .75)), belfry=((.05, .046, .05), (.42, .42, .55)))
