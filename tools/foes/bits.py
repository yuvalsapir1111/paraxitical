"""PARAXITICAL: what the three zones' foes are made of (sea, flesh, church). On top of the great ones' workshop (tools/bosses/studio.py)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bosses'))
from studio import *
from cast import nude, wings, chain, claws, coat_rag, fur, bughead, chit, cross, straps, candle
import crowd

IRON = 0x4c4640
_add = Sculpt.add
def _add2(self, t, **o):
    if t == 'ell' and not hasattr(o['r'], '__len__'): o['r'] = (o['r'],) * 3
    return _add(self, t, **o)
Sculpt.add = _add2
rnd = np.random.RandomState


def spline(pts, n=24):
    """a smooth way through a few points"""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for t in np.linspace(0, len(P) - 3 - 1e-6, n):
        i = int(t); u = t - i; a, b, c, d = P[i:i + 4]; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


def spots(S, n, seed=0, keep=None, res=.016, gap=0.):
    """n points on a sculpt's skin with the way out: (point, normal)"""
    lo, hi = S.bounds(); ax = [np.arange(a, b + res, res, dtype=np.float32) for a, b in zip(lo - res * 3, hi + res * 3)]; q = Sculpt(); q.ops = [o for o in S.ops if not o.get('tint')]
    D = q.grid(*ax, False)[0]; V, F, _, _ = kit_nets(D); V = V * res + (lo - res * 3); N = normals(dict(v=V, f=F)); r = rnd(seed); idx = r.permutation(len(V)); out = []
    for i in idx:
        if keep and not keep(V[i], N[i]): continue
        if gap and any(np.linalg.norm(V[i] - p) < gap for p, _ in out): continue
        out.append((V[i].astype(float), N[i].astype(float)))
        if len(out) >= n: break
    return out
kit_nets = sys.modules['skimage.measure'].marching_cubes


def barnacles(P, pts, seed=0, s=1.):
    r = rnd(seed); K = dict(pat='bone', k=.004)
    for p, n in pts:
        h = (.012 + .012 * r.rand()) * s; w = (.012 + .008 * r.rand()) * s; n = unit(n + .25 * r.randn(3)); c = mix(0xb9ae94, 0x77705f, r.rand()); P.cap(p - n * .006, p + n * h, w, w * .62, c=c, disp=lambda X, Y, Z: .0014 * np.sin(np.arctan2(Z - p[2], X - p[0]) * 7), **K).sub('ell', at=p + n * (h + w * .5), r=w * .5, c=0x14110d, k=.002)


def marbled(c, seed=0, vein=0x4b4a5e, amt=.55, blot=0x5a5560):
    """dead, waterlogged skin: patches, and the veins that show through it"""
    a = skinc(c, seed); v, b = rgb(vein), rgb(blot)
    def f(X, Y, Z):
        q = a(X, Y, Z); n = np.abs(noise(X * 13 + seed, Y * 9, Z * 13) + .45 * noise(X * 31, Y * 24 + seed, Z * 31)); w = (1 - smooth(.015, .07, n))[..., None] * amt; t = smooth(.15, .6, fbm(X * 6 + seed * 3, Y * 6, Z * 6))[..., None] * .5
        q = q * (1 - t) + b * t; return q * (1 - w) + v * w
    return f


def meat(c=0x8a3a30, seed=0, fat=0xc9a27e):
    """skinned: strings of red muscle, streaks of fat"""
    a, d, e = rgb(c), mix(c, 0x2a0a0a, .6), rgb(fat)
    def f(X, Y, Z):
        s = np.sin((X * .6 + Z) * 130 + 6 * noise(X * 12, Y * 5 + seed, Z * 12) + Y * 25); t = smooth(-.9, .9, s)[..., None]; g = smooth(.35, .7, noise(X * 16, Y * 10 + seed, Z * 16))[..., None] * .55
        return np.clip((d * (1 - t) + a * t) * (1 - g) + e * g, 0, 1)
    return f
strings = lambda a=.004, seed=0: (lambda X, Y, Z: a * np.sin((X * .6 + Z) * 130 + 6 * noise(X * 12, Y * 5 + seed, Z * 12) + Y * 25))


def scaled(c, belly, f=34, seed=0):
    """fish scales: (colour, relief)"""
    a, b = rgb(c), rgb(belly)
    def cell(X, Y, Z):
        u = np.arctan2(Z, X) * 3.2 * f / 34 * 2.6; v = Y * f; r = np.floor(v); u = u + .5 * (r % 2); return np.sqrt(((u % 1) - .5) ** 2 * 1.7 + ((v % 1) - .05) ** 2)
    def col(X, Y, Z):
        q = cell(X, Y, Z); w = smooth(.0, .16, X + .05 * noise(X * 9, Y * 9, Z * 9))[..., None]; s = a * (1 - w) + b * w; t = smooth(.1, .55, fbm(X * 7 + seed, Y * 7, Z * 7))[..., None] * .4
        return np.clip(s * (1 - t * .8) * (1.18 - .75 * smooth(.42, .85, q))[..., None], 0, 1)
    return col, lambda X, Y, Z: .006 * (1 - smooth(.25, .9, cell(X, Y, Z)))


def recolour(B, parts, c, pat='skin', disp=None):
    """paint what is already there anew"""
    for n in parts:
        for o in B.p(n).ops:
            if not o.get('tint') and not o.get('sub'): o['c'] = c; o['pat'] = pat; (o.update(disp=disp) if disp else None)


def shackle(P, y, r, c=None, at=(0, 0), seed=0, s=1):
    m = c or metalc(IRON, .55, seed); x, z = at; P.tor((x, y, z), r, .010, w=.024, c=m, pat='metal', k=.003, soft=False, rough=(.002, 40)).tor((x, y + .026, z), r + .004, .006, c=m, pat='metal', k=.002).tor((x, y - .026, z), r + .004, .006, c=m, pat='metal', k=.002)
    P.box((x + (r + .016), y, z), (.012, .024, .018), e=.004, c=m, pat='metal', k=.002).ell((x + r + .029, y, z), .008, c=C['bronze'], pat='gold', k=.001)


def hooksign(P, at, n, s=.1, c=0x5a1410, pat='wet', r=.0055, up=(0, 1, 0), k=.004, **o):
    """the Mother's sign: a hook hung through a ring"""
    R = frame(n, up); at = np.asarray(at, float); f = lambda y, z, x=0.: tuple(at + R @ np.array([x, y, z]) * s); K = dict(c=c, pat=pat, k=k, **o)
    P.line([f(np.sin(a) * .42 + .42, np.cos(a) * .42) for a in np.linspace(0, 2 * np.pi, 25)], r, **K); P.line([f(1.12, 0), f(.42, 0), f(-.42, 0)] + [f(-.42 - .34 * np.sin(a), .34 - .34 * np.cos(a)) for a in np.linspace(.2, 3.7, 14)], [r * 1.25] * 3 + [r * (1.25 - .9 * i / 13) for i in range(14)], **K); P.line([f(.8, -.3), f(.8, .3)], r, **K)


def icross(P, at, n, s=.1, c=0x9c7a3c, pat='gold', r=.1, up=(0, 1, 0), deep=.05, k=.003, flare=0., **o):
    """the cross turned on its head: the Abbot's sign. at: where the arms meet"""
    R = frame(n, up); at = np.asarray(at, float); K = dict(c=c, pat=pat, k=k, **o)
    def bar(a, b):
        a, b = np.array([0, *a]), np.array([0, *b]); m = 9
        for i in range(m): t0, t1 = i / m, (i + 1) / m; w = lambda t: r * s * (1 + flare * abs(2 * t - 1) ** 3); P.cap(at + R @ (a + (b - a) * t0) * s, at + R @ (a + (b - a) * t1) * s, w(t0), w(t1), flat=None, **K)
    bar((1.05, 0), (-.5, 0)); bar((0, -.5), (0, .5))


def flatcross(P, at, n, s, c, pat='gold', w=.16, th=.12, up=(0, 1, 0), inverted=True, k=.003, **o):
    """a heavy, flat cross as a solid thing (local x is thickness)"""
    R = frame(n, up); at = np.asarray(at, float); g = 1.25 * s; sg = -1 if inverted else 1
    def f(X, Y, Z):
        q = np.stack([X - at[0], Y - at[1], Z - at[2]], -1) @ R / s; x, y, z = q[..., 0], q[..., 1] * -sg, q[..., 2]
        a = np.maximum(np.abs(z) - w * (1 + .5 * smooth(.3, 1.1, np.abs(y))), np.abs(y - .3) - .78); b = np.maximum(np.abs(y) - w * (1 + .5 * smooth(.2, .55, np.abs(z))), np.abs(z) - .52)
        return np.maximum(np.minimum(a, b), np.abs(x) - th) * s * .85
    P.fn(at - g, at + g, f, c=c, pat=pat, k=k, soft=False, **o)


def tentacle(P, pts, r0, r1, c, under, inner=(1, 0, 0), n=26, suck=11, k=.012, pat='wet', seed=0):
    """a squid's arm, suckers along the inside"""
    q = spline(pts, n); rr = [r1 + (r0 - r1) * (1 - i / (n - 1)) ** .8 for i in range(n)]; P.line(q, rr, c=c, pat=pat, k=k)
    for j in range(suck):
        t = .12 + .82 * j / max(1, suck - 1); i = min(n - 2, int(t * (n - 1))); d = unit(q[i + 1] - q[i]); m = np.asarray(inner, float); m = unit(m - d * (d @ m)); sd = np.cross(d, m); r = rr[i]
        for s in (1, -1): o = q[i] + m * r * .82 + sd * r * .42 * s; P.ell(o, r * .34, c=under, pat='wet', k=.002).sub('ell', at=o + m * r * .3, r=r * .17, c=mix(under, 0x2a1418, .7), k=.0015)


def wound(P, at, n, r=(.05, .07), deep=.03, ribs=0, c=0x5e1512, lip=0xa58f86, seed=0, up=(0, 1, 0)):
    """skin torn open: a ragged lip, wet meat, sometimes bone"""
    R = frame(n, up); at = np.asarray(at, float); a0 = np.linspace(0, 2 * np.pi, 27); j = lambda a: 1 + .22 * noise(np.cos(a) * 2 + seed, np.sin(a) * 2, seed) + .12 * noise(np.cos(a) * 6, np.sin(a) * 6 + seed, 1)
    P.line([at + R @ np.array([.002, np.sin(a) * r[1] * j(a) * 1.05, np.cos(a) * r[0] * j(a) * 1.05]) for a in a0], .0075, c=lip, pat='skin', k=.012)
    for i in range(5): u = (i - 2) / 2.6; w = r[0] * (.62 - .35 * abs(u)); P.sub('cap', a=at + R @ np.array([.012, u * r[1] * .85, -w]), b=at + R @ np.array([.012, u * r[1] * .85, w]), r1=deep, r2=deep * .9, c=meat(c, seed), pat='wet', k=.008)
    for i in range(ribs): y = (i - (ribs - 1) / 2) * r[1] * 1.7 / ribs; P.line([at + R @ np.array([-.010 - .02 * z * z, y - .02 * z * z, z * r[0] * 1.15]) for z in np.linspace(-1, 1, 7)], .0088, c=0xb9a983, pat='bone', k=.003)


def parchment(P, at, n, l=.13, w=.026, seed=0, up=(0, 1, 0), wax=True):
    """a strip of scripture under a seal of red wax"""
    R = frame(n, up); at = np.asarray(at, float); r = rnd(seed); a, b = rgb(0xb7a67f), rgb(0x3a2a1e); cv = .012 + .02 * r.rand()
    def f(X, Y, Z):
        q = np.stack([X - at[0], Y - at[1], Z - at[2]], -1) @ R; x, y, z = q[..., 0], q[..., 1], q[..., 2]; t = np.clip(-y / l, 0, 1.2); return np.maximum(np.maximum(np.abs(x - .004 - cv * np.sin(t * 3.2 + seed)) - .0045, np.abs(z - .008 * np.sin(t * 4 + seed)) - w * .5), np.maximum(y, -y - l + .008 * noise(z * 200, seed, 0))) * .8
    def col(X, Y, Z):
        q = np.stack([X - at[0], Y - at[1], Z - at[2]], -1) @ R; y, z = q[..., 1], q[..., 2]; ink = (np.abs((y * 105) % 1 - .5) < .22) & (np.abs(z) < w * .36) & (noise(z * 330, np.floor(y * 105) * 3.7, seed) > -.35); return a * (1 - .8 * ink[..., None]) + b * .8 * ink[..., None]
    P.fn(at - l * 1.15, at + l * 1.15, f, c=col, pat='cloth', k=.001, soft=False)
    if wax: P.ell(at + R @ np.array([.012, -.004, 0]), (.012, .016, .016), c=0x7a1512, pat='wet', k=.002)


def nethang(S, base, puff=.014, f=30, r=.0045, c=0x6d6148, seed=0, **o):
    """a fishing net drawn tight over a sculpt"""
    def g(X, Y, Z):
        a = np.arctan2(Z, X) * 5.6 * f / 34; v = Y * f * .62 + .3 * noise(X * 7, Y * 7 + seed, Z * 7); p, q = (a + v) % 1 - .5, (a - v) % 1 - .5; return np.minimum(np.abs(p), np.abs(q)) / f * 1.15 - r
    old = o.pop('clip', None); S.shell(base, puff, c=blotch(c, mix(c, 0, .5), 20, seed=seed), pat='leather', k=.003, soft=False, clip=(lambda X, Y, Z: np.maximum(g(X, Y, Z), old(X, Y, Z))) if old else g, **o)


def nude2(B, sk, near='open', far='grip', **k):
    """torso, hips, legs and arms in one skin (sk: colour function)"""
    torso(B, sk); pelvis(B, sk); legs(B, sk); arms2(B, c=sk, near=near, far=far, **k); return B


def face(B, sk=None, mouth=1., eyesc=None, **k):
    H = head(B, **k); sk = sk or skinc(B.sp['skin'])
    if mouth: crowd.scream(H, sk, mouth, 0xa99c80)
    if eyesc is not None: crowd.eyes(H, eyesc)
    return H


def loose(M, B, part): B.x(part, M); return B
def light(B, name, joint='head', gain=1.1):
    """a part drawn as light, on a joint"""
    B.opts.setdefault('lit', {})[name] = [joint, [0, 0, 0], gain]; return B.p(name)
def glow(B, joint, at, c, s): B.opts.setdefault('glow', []).append([joint, *[float(v) for v in at], c, s])
def ember(B, name, joint, at, r=.012, c=0xff9a3a, s=.1, gain=1.2): light(B, name, joint, gain).ell(at, r, c=c, k=.002); glow(B, joint, at, 0xff7a2a if c == 0xff9a3a else c, s)
def candlelit(B, P, part, joint, x, y, z, h, r=.018, seed=0):
    candle(P, x, y, z, h, r, seed); flame(light(B, part, joint), (x, y + h + .012, z), .05, seed); glow(B, joint, (x, y + h + .04, z), 0xff8a30, .11)
def wet_locks(H, n, c, ln=(.12, .3), seed=1, front=.35, r=.0105, skull=True):
    """long hair plastered down by water"""
    rs = rnd(seed); L = []
    if skull: H.fn((-.16, .04, -.13), (.13, .3, .13), lambda X, Y, Z: people._hell(X, Y, Z) - .003, k=.004, c=c, pat='hair', disp=lambda X, Y, Z: .004 * np.sin(np.arctan2(Z, X + .02) * 38 + 7 * noise(X * 14, Y * 14, Z * 14)), clip=lambda X, Y, Z: (.135 + .95 * np.maximum(X + .01, 0) - np.where(X < -.02, .06, 0)) - Y)
    for i in range(n):
        an = np.radians(44 + 272 * (i + .5 * rs.rand()) / n); d = V3(np.cos(an), 0, np.sin(an)); l = ln[0] + (ln[1] - ln[0]) * rs.rand(); o = V3(-.012, .147, 0); w = .02 * rs.randn(); L.append([o + [d[0] * .055, .1, d[2] * .05], o + [d[0] * .112, .035, d[2] * .102], o + [d[0] * .12, -.07, d[2] * .115 + w * .4], o + [d[0] * .125, -.12 - l * .5, d[2] * .125 + w], o + [d[0] * .12 + .01, -.12 - l, d[2] * .125 + w]])
    if front:
        for z, w in ((.012, .03), (-.02, -.03), (.0, .008)): L.append([(.05, .262, z * .5), (.112, .222, z), (.1385, .16, w), (.149 - abs(w) * .4, .08, w * 1.15), (.14, .08 - front * .3, w * 1.25)])
    locks(H, L, c, r, .0035, seed)


# ---------------------------------------------------------------- the sea's skin
def fishskin(c, R=.16, size=.034, seed=0, cover=.8, belly=0x829fae, blue=0x142f49):
    """blue skin grown over with overlapping scales: (colour, relief). R: how thick the limb is, size: one scale"""
    n = max(6, round(2 * np.pi * R / size)); a, b, k = rgb(c), rgb(belly), rgb(blue)
    def cell(X, Y, Z):
        u = np.arctan2(Z, X) / (2 * np.pi) * n; v = Y / size / .72; r = np.floor(v); u = u + .5 * (r % 2); du = np.abs((u % 1) - .5); dv = v % 1; e = .62 * (2 * du) ** 2; e2 = .62 * (2 * (.5 - du)) ** 2; return np.where(dv > e, dv - e, dv + 1 - e2) / 1.4
    def mask(X, Y, Z): return smooth(.62 - cover, .82 - cover, fbm(X * 6 + seed, Y * 5, Z * 6) + .45 - .5 * smooth(.02, .14, X) * (1.15 - cover))
    def col(X, Y, Z):
        d = cell(X, Y, Z)[..., None]; m = mask(X, Y, Z)[..., None]; f = smooth(.02, .15, X + .04 * noise(X * 9, Y * 9, Z * 9))[..., None] * .45; t = smooth(-.1, .5, fbm(X * 7 + seed, Y * 7, Z * 7))[..., None]
        s = (a * (1 - t * .55) + k * t * .55) * (1 - f) + b * f; v = (1 - smooth(.015, .07, np.abs(noise(X * 13 + seed, Y * 9, Z * 13) + .45 * noise(X * 31, Y * 24 + seed, Z * 31))))[..., None] * .4 * (1 - m)
        sc = s * (.38 + .88 * (1 - smooth(.25, .95, d))) + .12 * (1 - smooth(.0, .16, d)) * b; return np.clip((s * (1 - v) + k * v) * (1 - m) + sc * m, 0, 1)
    return col, lambda X, Y, Z: .0062 * (1 - smooth(.0, .95, cell(X, Y, Z))) * mask(X, Y, Z)


def fishy(B, c=0x4d7d98, size=.034, seed=0, cover=.8, parts=None, relief=1., **k):
    """turn the bare skin of a body into fish"""
    sp = B.sp; Rr = dict(torso=sp['chest'][2] * .95, pelvis=sp['pelvis'][2], head=.105, uaN=sp['arm'][0], uaF=sp['arm'][0], faN=sp['arm'][2], faF=sp['arm'][2], thN=sp['leg'][0], thF=sp['leg'][0], shN=sp['leg'][2], shF=sp['leg'][2])
    for n in parts or Rr:
        if n not in B.S: continue
        s = size * 1.45 * (.6 if n == 'head' else .82 if n[:2] in ('fa', 'ua', 'sh') else 1); col, rel = fishskin(c, Rr[n], s, seed + len(n), cover, **k); rl = (lambda rel: lambda X, Y, Z: rel(X, Y, Z) * relief * (.55 if n == 'head' else 1))(rel) if n != 'head' else (lambda rel: lambda X, Y, Z: rel(X, Y, Z) * relief * .5 * smooth(.09, .02, X))(rel)
        for o in B.S[n].ops:
            if o.get('tint') or o.get('sub') or o.get('pat') != 'skin': continue
            o['c'] = col; o['pat'] = 'wet'; q = [o.get('r'), o.get('r1'), o.get('r2')]; q = max(np.max(v) for v in q if v is not None) if any(v is not None for v in q) else 1
            if q > .028 and not o.get('disp'): o['disp'] = rl


# ---------------------------------------------------------------- cloth and church goods
def habit(B, c, ln=-.78, r1=.33, seed=0, rag=.1, n=11, amp=.05, sleeves=True, top=.49, arc=None, puff=.02, train=.05, hem=.5):
    """a monk's or a priest's robe: body, skirt with real folds, wide sleeves"""
    rc = c if callable(c) else (lambda X, Y, Z: clothc(c, seed)(X, Y, Z) * (.74 + .34 * smooth(-.35, .4, noise(X * 10 + seed, Y * 5, Z * 10)))[..., None]); coat(B, 0, 'cloth', puff, creases(.008, 14), sleeves=.0, top=top, col=rc); r = B.sp['pelvis'][2] + .015
    loose(drape(.1, ln, r, r1, rc, n=n, amp=amp, seed=seed, rag=rag, rows=46, seg=190, train=train, th=.009, arc=arc, bell=.72, col=lambda t, u, X, Y, Z, k: k * (1 - hem * smooth(.45, 1, t))[:, None]), B, 'pelvis'); a = B.sp['arm']
    if sleeves:
        for u, f, s in ARMS: U, F = B.p(u), B.p(f); L, l = B.sp['ua'], B.sp['fa']; U.cap((0, 0, 0), (0, -L, 0), a[0] + .02, a[1] + .024, c=rc, pat='cloth', k=.01, disp=creases(.01, 16), soft=False); loose(drape(.03, -l * .7, a[2] + .02, a[2] + .062, rc, n=6, amp=.022, seed=seed + 3 + s, rag=rag * .5, rows=16, seg=70, th=.008, sz=1., lean=-.02), B, f)
    underrobe(B, rc); return rc


def underrobe(B, c, shins=False):
    for n in ('thN', 'thF') + (('shN', 'shF') if shins else ()):
        for o in B.S[n].ops:
            if not o.get('tint') and not o.get('sub') and o.get('pat') in ('skin', 'wet'): o['c'] = c; o['pat'] = 'cloth'; o.pop('disp', None)

def armoured(B, c, pat='mail', parts=('torso', 'pelvis', 'uaN', 'uaF')):
    """no bare skin between the plates"""
    for n in parts:
        for o in B.S[n].ops:
            if not o.get('tint') and o.get('pat') == 'skin': o['c'] = c; o['pat'] = pat


def stole(B, c, trim=0x9c7a3c, ln=-.34, sign='icross', s=.055, x=.19, z=.075, w=.036):
    """the long band of office, a sign at each end"""
    T, P = B.p('torso'), B.p('pelvis'); cc = lambda X, Y, Z: np.where((np.abs(np.abs(np.abs(Z) - z) - w * .8) < .005)[..., None], rgb(trim), clothc(c, 2)(X, Y, Z)); T.shell(snapshot(T), .01, c=cc, pat='cloth', k=.003, soft=False, below=.5, clip=lambda X, Y, Z: np.maximum(np.abs(np.abs(Z) - z * (1 - .15 * smooth(.3, .5, Y))) - w, -X - .02))
    for q in (1, -1):
        panel(B, 'pelvis', x, .1, ln, w, w * 1.35, clothc(c, 2), out=.075, rag=.03, amp=.004, z0=z * q, seed=2 + q, curve=.1); y = ln + .1; o = (x + .075 * .82 + .012, y, z * q)
        if sign == 'icross': flatcross(P, o, (1, .12, 0), s, trim, th=.1)
        else: P.box((o[0], y + .01, o[2]), (.006, s * .7, s * .16), e=.003, c=trim, pat='gold', k=.002).box((o[0], y + .02, o[2]), (.006, s * .16, s * .45), e=.003, c=trim, pat='gold', k=.002)


def icrosscol(c, g, w=.03, y=(.06, .45), bar=.16, half=.1, x0=.03, both=True):
    """cloth with the turned cross painted on it"""
    a, b = c if callable(c) else clothc(c, 1), rgb(g)
    def f(X, Y, Z):
        m = ((np.abs(X) if both else X) > x0) & (((np.abs(Z) < w) & (Y > y[0]) & (Y < y[1])) | ((np.abs(Y - bar) < w) & (np.abs(Z) < half))); t = (m * (.45 + .55 * smooth(-.6, -.2, noise(X * 45, Y * 45, Z * 45))))[..., None]; return a(X, Y, Z) * (1 - t) + b * t
    return f


def halo(H, at=(-.1, .17, 0), R=.2, c=0x9c7a3c, rays=16, ln=.06, r=.0085, plate=False, rust=.0, pat='gold', seed=0):
    m = metalc(c, rust) if rust else blotch(c, mix(c, 0x2a1c0c, .6), 14); at = np.asarray(at, float); H.tor(at, R, r, w=r * .6, c=m, pat=pat, k=.003, rot=(0, 0, 1.45)); H.tor(at, R * .82, r * .6, c=m, pat=pat, k=.003, rot=(0, 0, 1.45)); t = V3(np.sin(-.12), np.cos(-.12), 0)
    for i in range(rays): a = i / rays * 2 * np.pi + .001; d = t * np.cos(a) + V3(0, 0, 1) * np.sin(a); l = ln * (1.6 if i % 2 == 0 else 1); H.cap(at + d * R * .82, at + d * (R + l), r * .95, .0012, c=m, pat=pat, k=.002)
    H.cap(at, V3(-.02, .14, 0), .012, .012, c=m, pat=pat, k=.004)


def blade(F, o, ln=1.1, w=.05, d=(1, 0, 0), c=0x6a6764, guard=.17, gc=0x9c7a3c, grip=.13, rust=.5):
    """a great sword held in the fist; its guard and blade make the turned cross"""
    d = unit(d); R = frame(d, (0, 1, 0)); o = np.asarray(o, float); a = o + d * grip; m = metalc(c, rust, 3); g = blotch(gc, 0x4a3414, 16); lw = ln + .1
    def f(X, Y, Z):
        q = np.stack([X - a[0], Y - a[1], Z - a[2]], -1) @ R; x, y, z = q[..., 0], q[..., 1], q[..., 2]; ww = w * (1 - .3 * np.clip(x / ln, 0, 1)) * np.clip((ln - x) / (w * 2.2), 0, 1) + .002 + .004 * noise(x * 24, 1, 2) * (noise(x * 9, 4, 1) > .2); return np.maximum((np.abs(y) / ww + np.maximum(np.abs(z) - .003, 0) / .012 - 1) * .0105, np.maximum(-x, x - ln)) * .8
    F.fn(np.minimum(a, a + d * lw) - w * 1.5, np.maximum(a, a + d * lw) + w * 1.5, f, c=m, pat='metal', k=.002, soft=False); y = R @ V3(0, 1, 0)
    F.line([a - y * guard, a - y * guard * .4, a + y * guard * .4, a + y * guard], [.024, .015, .015, .024], c=g, pat='gold', k=.004); F.cap(o - d * .13, a, .0145, c=blotch(C['leatherD'], 0x1a100a, 20), pat='leather', k=.003, disp=lambda X, Y, Z: .002 * np.sin((X * d[0] + Y * d[1]) * 260)); F.ell(o - d * .155, .03, c=g, pat='gold', k=.004)
    flatcross(F, a + d * .02 + R @ V3(0, 0, .014), R @ V3(0, 0, 1), .035, gc, up=-d) ; return a


def monstrance(P, at, n, s=.1, c=0x9c7a3c, r=.006, bone=0xb7a988, up=(0, 1, 0), k=.003, rays=12):
    """the Choir's sign: a mouth with a cross for a tongue, in a ring of rays"""
    R = frame(n, up); at = np.asarray(at, float); f = lambda y, z, x=0.: tuple(at + R @ np.array([x, y, z]) * s); K = dict(c=blotch(c, mix(c, 0x2a1c0c, .6), 20), pat='gold', k=k)
    P.line([f(np.sin(a) * .5, np.cos(a) * .5) for a in np.linspace(0, 2 * np.pi, 33)], r * 1.3, **K); P.line([f(.38, 0), f(-.42, 0)], r, **K).line([f(.12, -.24), f(.12, .24)], r, **K)
    for i in range(rays): a = i / rays * 2 * np.pi; q = 1 if i % 2 else 1.25; P.cap(f(np.sin(a) * .5, np.cos(a) * .5), f(np.sin(a) * .78 * q, np.cos(a) * .78 * q), r, .001, **K)
    for i in range(16): a = (i + .5) / 16 * 2 * np.pi; P.cap(f(np.sin(a) * .47, np.cos(a) * .47, .02), f(np.sin(a) * .3, np.cos(a) * .3, .03), r * .95, .0008, c=bone, pat='bone', k=.001)


def rosary(P, pts, c=0x3a2014, r=.013, n=26, tail=None, pat='wood', cr=0x9c7a3c, s=.05):
    q = spline(pts, n * 3); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); m = max(4, int(L[-1] / (r * 2.15)))
    for i in range(m): t = L[-1] * i / (m - 1); p = np.array([np.interp(t, L, q[:, j]) for j in range(3)]); P.ell(p, r * (1.35 if i % 9 == 4 else 1), c=blotch(c, mix(c, 0, .5), 40), pat=pat, k=.001)
    if tail is not None: a, e = np.asarray(tail[0], float), np.asarray(tail[1], float); [P.ell(a + (e - a) * t, r * .95, c=c, pat=pat, k=.001) for t in np.linspace(.05, .8, max(2, int(np.linalg.norm(e - a) / r / 2.4)))]; flatcross(P, e, (1, .1, 0), s, cr, inverted=False)


def damp(seed=0, amt=.12):
    """wet in runs, dull between: raw meat, not lacquer"""
    return lambda X, Y, Z: np.where(noise(X * 15 + seed, Y * 6, Z * 15) + .4 * noise(X * 40, Y * 20, Z * 40 + seed) > amt, PAT['wet'], PAT['skin'])


def veins(P, on, n=9, seed=0, r=.009, c=0x2a0a12, steps=14, step=.13):
    """raised veins wandering over a round thing. on(lat, long) -> point"""
    rs = rnd(seed)
    for i in range(n):
        la, lo, d = .9 * rs.randn() * .7, rs.uniform(-1.4, 1.4), rs.uniform(0, 6.28); q = []
        for j in range(steps): q.append(on(la, lo)); d += .75 * rs.randn(); la = np.clip(la + np.sin(d) * step, -1.1, 1.3); lo = np.clip(lo + np.cos(d) * step, -1.6, 1.6)
        P.line(spline(q, steps * 2), [r * (1 - .75 * k / (steps * 2)) for k in range(steps * 2)], c=c, pat='wet', k=.008)
