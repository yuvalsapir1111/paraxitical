"""PARAXITICAL, The Cursed Reliquary: the rocks and powder kegs of every land, made of what that land is made of (lairs.py).
  sea: black wet stone with barnacles and weed, a cask that was under water    flesh: meat grown over abbey stone, a cask hooped with ribs
  church: fallen masonry and a saint's head, a gilded cask with his cross       wild: boulders of the open country, the old skull keg
Each land is one file that comes down with its arena (js/world/set25.js):   python tools/blender/build_gear.py props_sea|props_flesh|props_church|props_wild"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bosses'))
import numpy as np
import kit, gear
from kit import Sculpt, rgb, mix, noise, fbm, smooth
from people import metalc
import studio, crowd
frame = studio.frame
rnd = np.random.RandomState
RAW, FAT, DEEP = 0x74413a, 0xab8a70, 0x32140f


# ---- stone ----
def crag(size, seed=0, planes=15, bite=.24, y0=.0, k=.028, fine=.018, floor=-9.):
    """a stone broken along flat faces: the way in or out of it, as a distance"""
    r = rnd(seed * 7 + 1); N = r.randn(planes, 3); N[:6] = np.vstack([np.eye(3), -np.eye(3)]) + .28 * r.randn(6, 3); N /= np.linalg.norm(N, axis=1, keepdims=True); O = 1 - bite * r.rand(planes); s = np.array(size, float); m = float(s.min())
    def f(X, Y, Z):
        p = np.stack([X / s[0], (Y - y0) / s[1], Z / s[2]], -1); q = np.sort(p @ N.T.astype(np.float32) - O, -1)[..., -2:] * m; e = (np.linalg.norm(p, axis=-1) - 1.12) * m  # flat faces, their edges a little worn
        d = np.maximum(q[..., 1] + k * .35 * np.exp(-(q[..., 1] - q[..., 0]) / k), np.maximum(e, floor - Y)); c = np.abs(fbm(X * 2.3 + seed, Y * 2.3, Z * 2.3))
        return (d - fine * fbm(X * 7, Y * 7 + seed, Z * 7) + .03 * np.exp(-(c / .022) ** 2)) * .85
    return f


def stonec(a, b, foot, seed=0, top=None, f=3.2):
    """two greys, darker at the foot, something lighter lying on top"""
    A, B, F = rgb(a), rgb(b), rgb(foot)
    def g(X, Y, Z):
        t = smooth(-.35, .4, fbm(X * f + seed, Y * f * 1.6, Z * f))[..., None]; c = A * (1 - t) + B * t; w = smooth(.3, -.02, Y + .08 * noise(X * 6, 0, Z * 6 + seed))[..., None]; c = c * (1 - .75 * w) + F * .75 * w
        if top is not None: u = (smooth(.3, .6, Y) * smooth(-.1, .3, fbm(X * 5, Y * 2 + seed, Z * 5)))[..., None] * .6; c = c * (1 - u) + rgb(top) * u
        return np.clip(c * (1 + .16 * noise(X * 34, Y * 34, Z * 34))[..., None], 0, 1)
    return g


def boulder(size, seed, c, **k):
    S = Sculpt(); a, b, d = size; S.fn((-a * 1.1, -.12, -d * 1.1), (a * 1.1, b * 2.05, d * 1.1), crag((a, b, d), seed, y0=b * .82, floor=-.03, **k), c=c, pat='stone', k=.02); return S


def skin_points(S, n, seed=0, keep=None, res=.05, gap=0.):
    """points on a sculpt with the way out"""
    M = S.mesh(res); N = kit.normals(M); r = rnd(seed); out = []
    for i in r.permutation(len(M['v'])):
        p, q = M['v'][i].astype(float), N[i].astype(float)
        if (keep and not keep(p, q)) or any(np.linalg.norm(p - o[0]) < gap for o in out): continue
        out.append((p, q))
        if len(out) >= n: break
    return out


# ---- the sea ----
def barnacles(S, pts, seed=0, s=1.):
    r = rnd(seed)
    for p, n in pts:
        h, w = (.03 + .025 * r.rand()) * s, (.034 + .022 * r.rand()) * s; c = mix(0x9c947c, 0x5f5a4c, r.rand()); S.cap(p - n * .012, p + n * h, w, w * .55, c=c, pat='bone', k=.008).sub('ell', at=p + n * (h + w * .5), r=(w * .36,) * 3, c=0x14120f, k=.004)


def weed(S, at, n=6, l=.5, seed=0, spread=.14, out=(0, 0, 1), c=(0x272f1f, 0x3b3b22), w=1.):
    """wrack hanging down the side of a thing"""
    r = rnd(seed); at, out = np.array(at, float), np.array(out, float)
    for i in range(n):
        q = at + np.array((r.uniform(-1, 1) * spread, r.uniform(-.03, .04), 0)); L = l * r.uniform(.55, 1.1); g = w; e = r.uniform(-.1, .1); P = [q + out * .012 * np.sin(t * 9 + i) + (e * t + .03 * np.sin(t * 7 + i * 2), -L * t, 0) + out * (.05 * g * np.sin(t * 2.6)) for t in np.linspace(0, 1, 7)]
        S.line(P, [g * v for v in (.02, .024, .022, .02, .018, .014, .007)], c=mix(*c, r.rand()), pat='wet' if i % 3 == 0 else 'cloth', k=.006)


def hooksign(S, R, y, s=.1):
    """her sign, a hook hanging in a ring, nailed to the front of a round cask"""
    on = lambda u, v, o=.012: (u * s, y + v * s, np.sqrt(max(0., (R(y + v * s) + o) ** 2 - (u * s) ** 2))); K = dict(c=metalc(0x6a4630, .9, 5), pat='metal', k=.003)
    S.line([on(np.cos(a), np.sin(a)) for a in np.linspace(0, 6.283, 22)], .0125, **K); q = [(.0, 1.), (.02, .5), (.05, .05), (.02, -.3), (-.16, -.48), (-.38, -.42), (-.48, -.16), (-.42, .06)]; S.line([on(*p, .02) for p in q], [.0125, .0135, .0145, .015, .0145, .0125, .009, .004], **K)


def sea_rock(i):
    size = [(.6, .42, .5), (.66, .36, .52), (.5, .5, .47)][i]; S = boulder(size, 11 + i * 5, stonec(0x3b4245, 0x24292c, 0x15181a, i, 0x4d5450), planes=13, bite=.3)
    barnacles(S, skin_points(S, [26, 34, 22][i], i, lambda p, n: p[1] > .06 and n[1] < .85 and p[2] > -.2 and fbm(np.float32(p[0] * 3 + i), np.float32(p[1] * 3), np.float32(p[2] * 3)) > -.05, gap=.06), i, 1.05)
    for j, (p, n) in enumerate(skin_points(S, 3, i + 4, lambda p, n: n[1] > .25 and p[1] > size[1] * 1.05 and p[2] > .02, gap=.22)): weed(S, p + n * .01, 6, size[1] * 1.5, i * 9 + j, .11, out=(0, 0, 1))
    if i == 1:  # a mooring ring nobody will use again
        S.tor((-.1, .5, .43), .11, .02, rot=(1.35, 0, .2), c=metalc(0x4b4038, .75), pat='metal', k=.004).cap((-.1, .6, .3), (-.1, .61, .46), .03, .026, c=metalc(0x4b4038, .75), pat='metal', k=.006)
    return S


def cask(c, R=None):
    """staves, closed at both ends; c(X, Y, Z, i): i is the stave"""
    S = Sculpt(); R = R or (lambda y: .215 + .055 * (1 - ((y - .34) / .34) ** 2)); st = lambda X, Z: np.floor(np.arctan2(Z, X) * 2.86)
    S.fn((-.3, 0, -.3), (.3, .7, .3), lambda X, Y, Z: np.maximum(np.maximum(np.hypot(X, Z) - R(Y) + .007 * (np.abs(np.sin(np.arctan2(Z, X) * 9)) < .13), np.abs(Y - .34) - .335), -np.maximum(np.hypot(X, Z) - .18, .652 - Y)) * .95, c=lambda X, Y, Z: c(X, Y, Z, st(X, Z)), pat='wood', k=.004); return S, R


def sea_keg():
    def c(X, Y, Z, i):
        a = rgb(0x575248) * (.8 + .3 * noise(i * 3.1, 0, 0) + .16 * noise(X * 30, Y * 5, Z * 30))[..., None]; w = smooth(.34, .12, Y + .05 * noise(X * 9, 0, Z * 9))[..., None]; a = a * (1 - .8 * w) + rgb(0x23251f) * .8 * w
        t = (smooth(.03, .0, np.abs(Y - .33 - .05 * noise(X * 9, 0, Z * 9))) * .45)[..., None]; return a * (1 - t) + rgb(0x8f8b7c) * t
    S, R = cask(c); hooksign(S, R, .44, .115)
    for y in (.06, .63): S.tor((0, y, 0), R(y) + .003, .007, w=.022, c=metalc(0x4b3c30, .95, 3), pat='metal', k=.002, soft=False)
    for y in (.19, .215, .24): S.tor((0, y, 0), R(y) + .006, .0125, c=lambda X, Y, Z: rgb(0x6d5f45) * (.8 + .3 * np.sin(np.arctan2(Z, X) * 60 + Y * 200))[..., None], pat='cloth', k=.003, rot=(.03, 0, .04))
    S.line([(.1, .24, .25), (.13, .2, .28), (.1, .13, .285), (.12, .06, .27)], .012, c=0x6d5f45, pat='cloth', k=.004)
    barnacles(S, skin_points(S, 30, 3, lambda p, n: .03 < p[1] < .3 and abs(n[1]) < .4 and p[2] > -.12 and (p[0] < -.02 or p[1] < .12), res=.02, gap=.03), 3, .5); weed(S, (-.17, .65, .175), 6, .3, 2, .05, w=.55); weed(S, (.18, .65, .16), 4, .2, 5, .035, w=.5)
    S.line([(.04, .64, 0), (.05, .72, .01), (.09, .77, .02), (.1, .82, .02)], [.014, .013, .011, .006], c=0x4a4234, pat='cloth', k=.004); return S


# ---- the flesh ----
def flesh(seed=0, a=RAW, b=FAT, deep=DEEP, f=1.):
    A, B, D = rgb(a), rgb(b), rgb(deep)
    def g(X, Y, Z):
        X, Y, Z = X * f, Y * f, Z * f; t = smooth(.02, .45, fbm(X * 2.6 + seed, Y * 2.6, Z * 2.6))[..., None]; v = smooth(.05, 0., np.abs(fbm(X * 3.4 + 7, Y * 3.4 + seed, Z * 3.4)))[..., None]; c = A * (1 - .6 * t) + B * .6 * t; c = c * (1 - .6 * v) + D * .6 * v
        w = smooth(.28, -.02, Y / f)[..., None] * .6; c = c * (1 - w) + D * w; return np.clip(c * (1 + .14 * noise(X * 16, Y * 16, Z * 16))[..., None], 0, 1)
    return g


def lump(S, at, r, seed=0, amp=.07, c=None, k=.09, pat='skin'): at = np.array(at, float); S.ell(at, r, c=c or flesh(seed), pat=pat, k=k, disp=lambda X, Y, Z: amp * fbm(X * 3 + seed, Y * 3, Z * 3, 2) + amp * .3 * fbm(X * 9, Y * 9 + seed, Z * 9, 2))


def mouth(S, at, r, fwd=(0, 0, 1), roll=0., teeth=13, seed=0):
    F = frame(fwd, roll=roll); at = np.array(at, float); u, v = F[:, 2], F[:, 1]; n = F[:, 0]; R = rnd(seed); ang = [i / teeth * 6.283 for i in range(teeth)]
    S.sub('ell', at=at + n * r * .1, r=(r * .82,) * 3, c=0x1a0605, k=.05); S.line([at + (u * np.cos(a) + v * np.sin(a) * .66) * r * 1.02 + n * r * .12 for a in ang + [0]], r * .17, c=0x8c4338, pat='skin', k=.03)
    for a in ang: d = u * np.cos(a) + v * np.sin(a) * .66; S.cap(at + d * r * .95 + n * r * .16, at + d * r * (.5 + .14 * R.rand()) + n * r * (.34 + .1 * R.rand()), r * .105, .006, c=0xa8987a, pat='bone', k=.006)


def eye(S, at, r, fwd=(0, .1, 1), look=(0, 0)):
    F = frame(fwd); at = np.array(at, float); n = F[:, 0]; g = n + F[:, 2] * look[0] + F[:, 1] * look[1]; g /= np.linalg.norm(g)
    S.ell(at - n * r * .2, r * 1.4, c=flesh(3), pat='skin', k=.03).sub('ell', at=at + n * r * .9, r=(r * .98,) * 3, k=.012, c=0x3a1210).ell(at + n * r * .1, r * .94, c=0xa89c7c, pat='wet', k=.003).tint(at + g * r * 1.04, (r * .52,) * 3, 0x6a4a1a, 1.).tint(at + g * r * 1.08, (r * .27,) * 3, 0x080504, 1.)


def rib(S, pts, r=.03, c=0xa1917a): S.line(pts, [r * q for q in np.linspace(1.1, .55, len(pts))], c=lambda X, Y, Z: rgb(c) * (.75 + .4 * noise(X * 14, Y * 14, Z * 14))[..., None], pat='bone', k=.012)


def flesh_rock(i):
    S = Sculpt()
    if i == 0:  # a stone of the abbey, half eaten
        S = boulder((.56, .4, .48), 4, stonec(0x5a5048, 0x3b332d, 0x1d1512, 2), planes=9, bite=.34)
        lump(S, (-.3, .2, .16), (.36, .26, .34), 1); lump(S, (.12, .12, .36), (.34, .17, .2), 2); lump(S, (-.16, .66, .06), (.24, .13, .22), 5, .05)
        for j, q in enumerate([[(-.3, .4, .4), (-.05, .5, .46), (.2, .47, .42), (.4, .32, .32)], [(-.1, .7, .2), (.12, .7, .28), (.3, .55, .34), (.36, .36, .36)], [(-.2, .3, .5), (.05, .28, .5), (.3, .2, .44)]]): S.line(q, [.06, .036, .026, .012][:len(q)], c=flesh(j, deep=0x2a0f0c), pat='skin', k=.04)
        eye(S, (-.3, .42, .4), .075, (-.25, .2, 1), (.3, 0))
    elif i == 1:  # somebody who is not finished being swallowed
        lump(S, (0, .34, 0), (.52, .38, .44), 7, .1); lump(S, (.34, .2, .1), (.27, .22, .3), 9); lump(S, (-.36, .17, .06), (.24, .19, .28), 3)
        crowd.monk_face(0).put(S, (-.03, .38, .37), frame((.12, .24, 1), roll=.42), 2.3, k=.06, tone=lambda q: np.clip(q * [.72, .53, .45], 0, 1)); lump(S, (.02, .08, .3), (.34, .14, .22), 16, .05); rib(S, [(.36, .42, .12), (.46, .5, .24), (.44, .4, .38), (.34, .26, .43)], .034); rib(S, [(.26, .54, .1), (.36, .63, .24), (.34, .54, .38)], .03)
    else:  # a mouth that nobody feeds
        lump(S, (0, .36, 0), (.46, .4, .42), 12, .09); lump(S, (-.3, .14, .16), (.28, .18, .26), 14); lump(S, (.32, .16, .04), (.26, .2, .28), 15); mouth(S, (.02, .4, .37), .2, (.05, .16, 1), .25, 14, 2); eye(S, (-.3, .56, .24), .06, (-.4, .4, 1), (.4, -.1)); eye(S, (.32, .6, .2), .045, (.4, .4, 1), (-.3, -.2))
        for j, q in enumerate([[(-.4, .2, .3), (-.3, .4, .34), (-.16, .6, .32), (-.02, .74, .2)], [(.4, .26, .2), (.32, .4, .3), (.26, .56, .28)]]): S.line(q, .022, c=0x3a1016, pat='skin', k=.03)
    return S


def flesh_keg():
    C = flesh(4, f=1.8); g = lambda X, Y, Z: smooth(-.05, .12, .3 - Y + .3 * fbm(X * 4 + 2, Y * 3, Z * 4))
    def c(X, Y, Z, i): a = rgb(0x3e2b20) * (.72 + .34 * noise(i * 3.1, 0, 0) + .18 * noise(X * 30, Y * 5, Z * 30))[..., None]; w = g(X, Y, Z)[..., None] * .7; return a * (1 - w) + rgb(0x3a1512) * w
    S, R = cask(c); on = lambda a, y, o=.0: np.array((np.sin(a) * (R(y) + o), y, np.cos(a) * (R(y) + o)))
    for y, a0 in ((.13, .3), (.29, -.2), (.46, .15), (.6, -.1)):  # ribs for hoops, their ends hooked together in front
        for s in (1, -1): rib(S, [on(a0 + s * q, y + .02 * np.sin(q * 2), .012) for q in np.linspace(3.1, .16, 11)], .0175)
    for j, (a, h) in enumerate(((-2.6, .5), (-1.75, .34), (-.95, .6), (-.42, .2), (.02, .15), (.5, .24), (1.0, .5), (1.8, .3), (2.5, .46))): q = np.linspace(0, 1, 9); S.line([on(a + (.5 if abs(a) > .8 else .12) * t * (1 if a > 0 else -1) + .1 * np.sin(t * 6 + j), .02 + h * t, .004) for t in q], [.056 * (1 - .8 * t) + .006 for t in q], c=C, pat='skin', k=.03)
    S.cyl((0, .668, 0), .205, .012, c=lambda X, Y, Z: rgb(0xa07a62) * (.7 + .35 * fbm(X * 14, Y, Z * 14) - .35 * smooth(.05, 0., np.abs(fbm(X * 9, 2, Z * 9))))[..., None], pat='skin', k=.012, disp=lambda X, Y, Z: -.02 * smooth(.2, 0, np.hypot(X, Z)))  # somebody's skin for a lid
    for j in range(16): a = j / 16 * 6.283; S.cap((np.sin(a) * .19, .68, np.cos(a) * .19), on(a + .05, .625, .006), .006, .005, c=0x2a1512, pat='leather', k=.003)
    mouth(S, on(.0, .385, -.01), .088, (.0, 0, 1), .12, 12, 5); S.line([(.0, .67, 0), (.01, .73, .01), (.05, .78, .0), (.04, .83, .02)], [.022, .016, .011, .006], c=flesh(8), pat='skin', k=.012); return S


# ---- the church ----
MARBLE = lambda s=0: stonec(0x7a7365, 0x5a5449, 0x2b2621, s, 0x8b8474, 4.)
def gilt(seed=0): return metalc(0x9c7a3c, .3, seed)


def church_rock(i):
    S = Sculpt(); c = MARBLE(i)
    if i == 0:  # a drum of a fallen column
        r, T = .37, kit.rotm((.0, .5, 1.42)); f0 = crag((.62, .62, .62), 3, 11, .3, fine=.0)
        def d(X, Y, Z): p = np.stack([X, Y - .36, Z], -1) @ T.astype(np.float32); a = np.arctan2(p[..., 2], p[..., 0]); q = np.hypot(p[..., 0], p[..., 2]); R = r - .03 * np.abs(np.cos(a * 7)) ** .5 * 1.6 * (np.abs(p[..., 1] + .06) < .32); return np.maximum(np.maximum(q - R, np.abs(p[..., 1]) - .47 + .05 * noise(X * 6, Y * 6, Z * 6)), f0(X, Y - .36, Z)) * .8 - .006 * fbm(X * 12, Y * 12, Z * 12)
        S.fn((-.66, -.06, -.62), (.66, .86, .62), d, c=c, pat='stone', k=.01); ax = T @ np.array((0, 1, 0)); S.tor(np.array((0, .36, 0)) + ax * .33, .37, .04, rot=(0, .5, 1.42), c=c, pat='stone', k=.02); S.ell((.3, .03, .3), (.2, .11, .15), c=c, pat='stone', k=.02, rough=(.05, 8)).ell((-.42, .03, .34), (.11, .08, .1), c=c, pat='stone', k=.02, rough=(.04, 9))
    elif i == 1:  # the head of a saint; he had them all struck off
        s = 3.1; tone = lambda q: rgb(0x8a8272) * (.35 + 1.05 * q.mean(-1, keepdims=True)); S.ell((-.02, .36, -.1), (.36, .37, .36), c=c, pat='stone', k=.02, rough=(.02, 7)); crowd.monk_face(4).put(S, (0, .36, .04), frame((.3, .12, 1), roll=.42), s, k=.03, tone=tone)
        for o in S.ops: o['pat'] = 'stone'
        S.tor((-.08, .42, -.2), .43, .028, rot=(1.25, .1, .4), c=gilt(4), pat='gold', k=.004, clip=lambda X, Y, Z: X - .3 + .05 * noise(X * 20, Y * 20, Z * 20)); S.ell((.1, .03, -.02), (.32, .12, .28), c=c, pat='stone', k=.05, rough=(.05, 6))
    else:  # a corner of the altar, with his cross cut into it
        T = kit.rotm((-.12, .2, .1)); h = (.45, .33, .35); cuts = [((.8, .56, .2), .47), ((-.62, .72, -.3), .5), ((.75, -.1, -.65), .47), ((-.5, .3, .81), .53)]; L = lambda X, Y, Z: np.stack([X, Y - .33, Z], -1) @ T.astype(np.float32)
        def d(X, Y, Z): p = np.abs(L(X, Y, Z)); q = np.maximum(p - np.array(h, np.float32) + .02, 0); r = L(X, Y, Z); w = .03 * fbm(X * 9, Y * 9, Z * 9); return np.maximum(np.linalg.norm(q, axis=-1) - .02, np.max([(r @ np.array(n, np.float32)) / np.linalg.norm(n) - o + w for n, o in cuts], 0)) * .8 - .006 * fbm(X * 12, Y * 12, Z * 12)
        S.fn((-.68, -.12, -.64), (.68, .84, .64), d, c=c, pat='stone', k=.01); at = lambda x, y, z: T @ np.array((x, y, z)) + (0, .33, 0)
        for a, b in (((-.05, .23, .352), (-.05, -.17, .352)), ((-.18, -.06, .352), (.08, -.06, .352))): S.sub('cap', a=at(*a), b=at(*b), r1=.045, r2=.045, c=0x2b2017, k=.008); S.cap(at(*a), at(*b), .04, c=gilt(6), pat='gold', k=.003)
    return S


def church_keg():
    c = lambda X, Y, Z, i: rgb(0x3c281a) * (.82 + .3 * noise(i * 3.1, 0, 0) + .2 * noise(X * 30, Y * 5, Z * 30))[..., None]; S, R = cask(c)
    for y in (.05, .17, .52, .63): S.tor((0, y, 0), R(y) + .003, .007, w=.017, c=gilt(int(y * 50)), pat='gold', k=.002, soft=False)
    z = lambda y: R(y) + .004  # his cross, the wrong way up
    for a, b in (((0, .485), (0, .2)), ((-.075, .275), (.075, .275))): S.cap((a[0], a[1], np.sqrt(z(a[1]) ** 2 - a[0] ** 2)), (b[0], b[1], np.sqrt(z(b[1]) ** 2 - b[0] ** 2)), .0185, c=gilt(1), pat='gold', k=.002)
    for x, y in ((0, .5), (0, .185), (-.09, .275), (.09, .275)): S.ell((x, y, np.sqrt(z(y) ** 2 - x * x)), .026, c=gilt(1), pat='gold', k=.004)
    for a in (-1.05, 1.0): x, q = np.sin(a) * (R(.4) + .004), np.cos(a) * (R(.4) + .004); S.cap((x, .46, q * .98), (x * 1.0, .26, q * 1.02), .03, .026, flat=(2, .3), c=lambda X, Y, Z: rgb(0xa8946c) * (1 - .55 * (np.abs(np.sin(Y * 190)) < .25) * (noise(X * 50, Y * 90, Z * 50) > -.3))[..., None], pat='cloth', k=.002).ell((x * 1.03, .46, q * 1.03), (.03, .03, .024), c=0x6e1814, pat='wet', k=.004)
    wax = lambda X, Y, Z: rgb(0xb09c74) * (.8 + .22 * noise(X * 30, Y * 14, Z * 30))[..., None]
    for x, q, h in ((.0, .02, .13), (.085, .06, .075), (-.08, .07, .055), (-.03, -.09, .09)):
        S.cyl((x, .655 + h / 2, q), .034, h / 2 + .01, e=.008, c=wax, pat='none', k=.014).cap((x, .665 + h, q), (x + .004, .69 + h, q), .005, c=0x1a1410, k=.002)
        for j in range(3): a = j * 2.1 + x * 20; S.cap((x + np.cos(a) * .032, .65 + h * .8, q + np.sin(a) * .032), (x + np.cos(a) * .046, .655, q + np.sin(a) * .046), .009, .014, c=wax, pat='none', k=.01)
    for x, h in ((-.05, .1), (.06, .07), (.12, .12)): y = .63; S.line([(x, .665, .19), (x, .64, z(.63) + .004), (x + .004, .64 - h, z(.6) + .008)], [.016, .017, .011], c=wax, pat='none', k=.01)
    return S


# ---- the open country ----
def wild_rock(i): size = [(.6, .42, .52), (.68, .34, .54), (.5, .46, .48), (.62, .38, .46)][i]; return boulder(size, 31 + i * 3, stonec(0x4a463f, 0x312e29, 0x1b1815, i, 0x5a5546), planes=[12, 16, 11, 14][i], bite=.3)


def wild_keg():  # the skull somebody painted in haste, turned to us
    S = gear.keg(); T = lambda f: (lambda X, Y, Z: f(Z, Y, -X))
    for o in S.ops:
        if o['t'] == 'fn': o['f'], o['c'] = T(o['f']), T(o['c'])
    return S


LANDS = dict(sea=(sea_keg, sea_rock, 3), flesh=(flesh_keg, flesh_rock, 3), church=(church_keg, church_rock, 3), wild=(wild_keg, wild_rock, 4))
def pieces(land): k, r, n = LANDS[land]; yield 'keg', k(), .0085; yield from ((f'rock{i}', r(i), .02) for i in range(n))
