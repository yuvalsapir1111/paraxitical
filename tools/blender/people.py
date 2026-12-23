"""PARAXITICAL, The Cursed Reliquary: the puppet maker. Bodies, faces, clothes and armour, from the kit's shapes.
Every body is a set of parts hung on joints (js/sculpt/dress25.js), so limbs can still be cut off and gear still fits."""
import numpy as np
from kit import Sculpt, rgb, mix, noise, fbm, smooth, loft, normals

C = dict(skin=0xb08c72, pale=0xb7a592, ghoul=0x7d8578, brute=0x8f8a7c, linen=0x9c8f78, wool=0x544a40, wool2=0x3c352e, sack=0x7a6850,
         red=0x6e1f1a, redD=0x4c1512, gold=0x9c7a3c, mail=0x6b6c6a, steel=0x868684, dark=0x4a4a4a, iron=0x3e3c3a, rust=0x6b3e24,
         leather=0x54392a, leatherD=0x33241b, wood=0x5e4531, bone=0xcabd9f, black=0x1f1c1b, bronze=0x77592f, wax=0xd8c79c, meat=0x7a1c18,
         hair=0x2c211a, grey=0x8b857b, mud=0x352a20, stone=0x77736a)
PARTS = ['pelvis', 'torso', 'head', 'uaN', 'uaF', 'faN', 'faF', 'thN', 'thF', 'shN', 'shF']
BASE = dict(hipY=.94, th=.44, sh=.42, ua=.3, fa=.27, sw=.215, hw=.095, chest=[.15, .17, .2], belly=[.13, .15, .15], pelvis=[.13, .11, .16], neck=.056,
            arm=[.072, .056, .058, .043], leg=[.092, .068, .066, .046], hand=1.25, foot=1.12, head=1.1, skin=C['skin'], eyes=0xffe9a8, eyeGlow=False, scale=1)
ARMS = [('uaN', 'faN', 1), ('uaF', 'faF', -1)]; LEGS = [('thN', 'shN', 1), ('thF', 'shF', -1)]


class Body:
    """parts: name -> Sculpt; extra: name -> loose meshes (cloth, straps) on the same joint"""
    def __init__(s, **spec):
        s.sp = {**BASE, **spec}; s.S = {}; s.X = {}; s.opts = {}; s.weapon = None

    def p(s, n): return s.S.setdefault(n, Sculpt())
    def x(s, n, m): s.X.setdefault(n, []).append(m); return s


def blotch(c, c2, f=9, lo=.1, hi=.6, seed=0):
    a, b = rgb(c), rgb(c2)
    return lambda x, y, z: a + (b - a) * smooth(lo, hi, fbm(x * f + seed, y * f, z * f))[..., None]


def skinc(c, seed=0):
    """skin is never one colour: warm and sallow patches, fine mottling"""
    a = rgb(c); warm = a * [1.06, .9, .84]; sal = a * [.95, .97, .86]
    def f(x, y, z):
        t = smooth(-.4, .5, fbm(x * 11 + seed, y * 11, z * 11))[..., None]; m = 1 + .07 * noise(x * 70, y * 70, z * 70)[..., None]
        return np.clip((warm * t + sal * (1 - t)) * m, 0, 1)
    return f


def metalc(c, rust=.35, seed=0):
    a, r = rgb(c), rgb(C['rust'])
    def f(x, y, z):
        t = smooth(.15, .6, fbm(x * 14 + seed, y * 14, z * 14) + rust - .35)[..., None] * .75; m = 1 + .12 * noise(x * 40, y * 40, z * 40)[..., None]
        return np.clip((a * (1 - t) + r * t) * m, 0, 1)
    return f


def clothc(c, seed=0, f=6, amt=.28):
    a = rgb(c)
    return lambda x, y, z: np.clip(a * (1 + amt * fbm(x * f + seed, y * f, z * f)[..., None]) * [1, .99, .97], 0, 1)


def creases(a=.005, fy=34, fx=9):
    """cloth bunched round a limb"""
    return lambda x, y, z: a * (1 - 2 * np.abs(noise(x * fx + y * 6, y * fy, z * fx))) 


def drapes(a=.008, n=9, tw=3):
    return lambda x, y, z: a * np.sin(np.arctan2(z, x) * n + tw * y + 1.5 * noise(x * 6, y * 4, z * 6))


def quilted(a=.006, step=.045):
    """a padded coat: stuffed channels, stitched down"""
    return lambda x, y, z: a * (np.sqrt(np.abs(np.sin(np.arctan2(z, x) * 3.1416 * .16 / step))) - .5) + .0015 * noise(x * 40, y * 25, z * 40)


# ---------------------------------------------------------------- anatomy
def torso(B, c=None):
    sp = B.sp; sk = c or skinc(sp['skin']); T = B.p('torso'); K = dict(c=sk, pat='skin'); ch, be = sp['chest'], sp['belly']; sw = sp['sw']; a = sp['arm'][0] / .072
    T.ell((0, .1, 0), be, k=.05, **K).ell((.0, .3, 0), ch, k=.07, **K)
    for s in (1, -1):
        T.ell((ch[0] * .62, .335, ch[2] * .43 * s), (ch[0] * .42, .062, ch[2] * .43), k=.03, **K)  # chest muscles
        T.ell((-.01, .4, (sw - .03) * s), .082 * a, k=.05, **K).cap((-.03, .5, .05 * s), (-.02, .425, (sw - .01) * s), .05 * a, .05 * a, k=.05, **K)
        T.ell((-ch[0] * .62, .32, ch[2] * .45 * s), (.05, .12, ch[2] * .35), k=.05, **K)  # shoulder blades
        T.cap((.035, .52, .032 * s), (ch[0] * .8, .425, .012 * s), .013, .01, k=.02, **K).cap((ch[0] * .72, .435, .02 * s), (.02, .455, (sw - .04) * s), .012, k=.02, **K)  # neck cords, collar bones
    T.cap((-.01, .42, 0), (.03, .575, 0), sp['neck'] * 1.12, sp['neck'], k=.04, **K)
    return T


def pelvis(B, c=None):
    B.p('pelvis').ell((0, 0, 0), B.sp['pelvis'], k=.04, c=c or skinc(B.sp['skin']), pat='skin')


def arms(B, c=None, gloves=None, bare=True, knuck=True):
    sp = B.sp; sk = c or skinc(sp['skin'], 3); a = sp['arm']; K = dict(c=sk, pat='skin')
    for u, f, s in ARMS:
        U, F = B.p(u), B.p(f); L, l = sp['ua'], sp['fa']
        U.cap((0, 0, 0), (0, -L, 0), a[0] * .92, a[1], k=.03, **K).ell((.004, -.045, .008 * s), (a[0] * 1.02, a[0] * 1.4, a[0] * 1.02), k=.03, **K)
        U.ell((.026, -L * .55, 0), (a[1] * .72, L * .3, a[1] * .85), k=.03, **K).ell((-.026, -L * .5, 0), (a[1] * .66, L * .34, a[1] * .8), k=.03, **K)
        F.cap((0, .005, 0), (0, -l, 0), a[2] * .92, a[3], k=.03, **K).ell((.01, -l * .27, .012 * s), (a[2] * .98, l * .33, a[2] * .95), k=.03, **K).ell((-.03, .0, 0), a[2] * .55, k=.02, **K)
        hand(B, F, s, gloves or sk, 'metal' if gloves else 'skin', knuck)


def hand(B, F, s, c, pat, tint=True):
    """a big fist closed round a grip that runs along x"""
    sp = B.sp; h = sp['hand']; o = np.array([.012, -sp['fa'] - .055 * h, 0]); K = dict(c=c, pat=pat)
    P = lambda x, y, z: tuple(o + np.array([x, y, z * s]) * h)
    F.ell(P(0, .026, .014), (.046 * h, .036 * h, .022 * h), k=.014, **K).cap((.004, -sp['fa'] + .03, 0), P(-.002, .02, .008), sp['arm'][3] * .9, .026 * h, k=.02, **K)
    for i in range(4):
        x = -.034 + .0225 * i; r = .0122 - .001 * abs(i - 1.6); pts = []
        for j, an in enumerate((68, 15, -45, -105, -165)):
            t = np.radians(an); R = .0305; pts.append(P(x + .003 * j * (.4 if i > 1 else -.4), R * np.sin(t) - .002, R * np.cos(t)))
        F.line(pts, np.array([r * 1.12, r * 1.05, r, r, r * .85]) * h, k=.0035, **K); F.ell(pts[0], r * 1.25 * h, k=.004, **K)
        if tint and pat == 'skin': F.tint(pts[1], .02 * h, mix(sp['skin'], 0x8a4638, .55), .5)
    F.line([P(.03, .03, .0), P(.052, .012, -.018), P(.046, -.014, -.03), P(.03, -.024, -.024)], np.array([.018, .0155, .014, .011]) * h, k=.006, **K)
    if tint and pat == 'skin': F.tint(P(0, -.01, 0), .06 * h, mix(sp['skin'], C['mud'], .6), .35)


def legs(B, c=None, feet=True):
    sp = B.sp; sk = c or skinc(sp['skin'], 5); g = sp['leg']; K = dict(c=sk, pat='skin')
    for t, h, s in LEGS:
        T, H = B.p(t), B.p(h); L, l = sp['th'], sp['sh']
        T.cap((0, 0, 0), (0, -L, 0), g[0], g[1], k=.03, **K).ell((.025, -L * .36, .005 * s), (g[0] * .85, L * .4, g[0] * .92), k=.04, **K)
        H.cap((0, 0, 0), (0, -l, 0), g[2], g[3], k=.03, **K).ell((-.024, -l * .28, .006 * s), (g[2] * .82, l * .3, g[2] * .9), k=.04, **K).ell((.04, .002, 0), (g[2] * .5, .042, g[2] * .62), k=.02, **K)
        if feet: foot(B, H, s, sk)


def foot(B, H, s, c):
    sp = B.sp; f = sp['foot']; y = -sp['sh']; K = dict(c=c, pat='skin')
    H.ell((-.022, y - .022, 0), (.036, .034, .036), k=.03, **K).cap((-.01, y - .008, 0), (.1 * f, y - .036, .006 * s), .036, .026, k=.03, flat=(1, .9), **K)
    for i in range(5): z = (-.032 + .016 * i) * s * f; r = .0145 if i == 0 else .0105; H.cap((.09 * f, y - .036, z), ((.142 - .009 * i) * f, y - .043, z * 1.1), r, r * .9, k=.006, **K)


def boots(B, c=C['leatherD'], h=.2, fold=True):
    sp = B.sp; f = sp['foot']; col = blotch(c, mix(c, C['mud'], .7), 14, .0, .5); K = dict(c=col, pat='leather')
    for _, n, s in LEGS:
        H = B.p(n); y = -sp['sh']; r = sp['leg'][3]
        H.cap((-.004, y + h, 0), (-.004, y - .01, 0), r * 1.42, r * 1.12, k=.02, disp=creases(.006, 45, 14), **K)
        H.ell((-.03, y - .02, 0), (.044, .042, .043), k=.02, **K).cap((.0, y - .01, 0), (.098 * f, y - .026, .007 * s), .048, .036, k=.03, flat=(2, 1.12), disp=creases(.003, 20, 60), **K)
        H.box((.045 * f, y - .054, .003 * s), (.106 * f, .011, .046 * f), e=.01, k=.006, c=mix(c, 0, .5), pat='leather', clip=lambda X, Y, Z, f=f, s=s: np.sqrt(((X - .04 * f) / (.115 * f)) ** 2 + (Z / (.05 * f)) ** 2) * .05 - .05)
        if fold: H.tor((-.004, y + h - .006, 0), r * 1.4, .013, k=.006, rough=(.004, 30), **K)
        for yy in (.03, .075): H.tor((-.002, y + yy, 0), r * 1.2 + .004, .0065, k=.002, c=mix(c, 0, .4), pat='leather', rot=(0, 0, .15 if yy < .05 else -.1))


def wraps(B, c=0x7a6d58, top=.2):
    """strips of rag wound round the shins and feet"""
    sp = B.sp
    for _, n, s in LEGS:
        H = B.p(n); y = -sp['sh']; r = sp['leg'][3]
        d = lambda X, Y, Z: .0045 * (1 - 2 * np.abs(((Y * 26 + np.arctan2(Z, X) * .22) % 1) - .5))
        H.cap((-.004, y + top, 0), (0, y, 0), r * 1.32, r * 1.12, k=.01, c=clothc(c, 2, 20), pat='cloth', disp=d, rough=(.002, 40))
        H.ell((-.024, y - .018, 0), (.04, .037, .04), k=.02, c=clothc(c, 3), pat='cloth').cap((0, y - .006, 0), (.095, y - .028, .006 * s), .042, .034, k=.02, c=clothc(c, 5, 20), pat='cloth', disp=lambda X, Y, Z: .004 * (1 - 2 * np.abs(((X * 34 + Y * 10) % 1) - .5)))
        H.box((.04, y - .052, .003 * s), (.1, .007, .046), e=.006, c=C['leatherD'], pat='leather', k=.004)


# ---------------------------------------------------------------- faces
def head(B, jaw=1., nose=1., brow=1., cheek=1., age=.4, gaunt=.3, lips=1., ears=True, seed=0, red=1., mouth=0.):
    """a tired, carved-looking face"""
    sp = B.sp; H = B.p('head'); c = sp['skin']; sk = skinc(c, seed); K = dict(c=sk, pat='skin'); dk = mix(c, 0x2c1712, .75); rd = mix(c, 0x96392c, .6)
    H.ell((-.012, .147, 0), (.112, .116, .095), k=.03, **K).ell((.045, .1, 0), (.07, .088, .074), k=.04, **K).cap((-.03, .06, 0), (-.05, -.02, 0), .062, .055, k=.03, **K)
    H.ell((.092 + .012 * jaw, .012 - .004 * jaw, 0), (.021 * jaw, .02 * jaw, .025 * jaw), k=.022, **K)
    H.cap((.092, .155, -.03), (.092, .155, .03), .017 * brow, k=.03, **K)
    for s in (1, -1):
        H.line([(-.012, .075, .072 * s), (.02, .032, .064 * s), (.09, .006, .02 * s)], [.026 * jaw, .025 * jaw, .022 * jaw], k=.03, **K)  # jaw
        H.ell((.08, .1, .056 * s), (.028, .0155 * cheek, .023 * cheek), k=.018, **K)  # cheekbone
        H.cap((.108, .15, .014 * s), (.082, .158, .066 * s), .0135 * brow, .011 * brow, k=.014, **K)  # brow
    H.cap((.11, .146, 0), (.142 + .01 * nose, .1, 0), .0105, .0135 * nose, k=.013, **K).ell((.147 + .012 * nose, .0935, 0), (.0165 * nose, .0145 * nose, .0155 * nose), k=.009, **K)
    for s in (1, -1):
        H.ell((.134 + .006 * nose, .089, .0155 * s * nose), (.0125, .0098, .0088), k=.006, **K).sub('ell', at=(.146 + .008 * nose, .083, .0085 * s * nose), r=(.007, .005, .0042), c=dk, k=.003)
        H.sub('ell', at=(.126, .1255, .042 * s), r=(.028, .0165, .0235), c=mix(c, dk, .35), k=.012)
        lid = [(.113, .126, .021 * s), (.1205, .1365, .032 * s), (.1205, .1385, .044 * s), (.105, .131, .064 * s)]
        H.line(lid, [.004, .0056, .0056, .004], k=.003, c=mix(c, dk, .22), pat='skin')
        bag = [(.112, .121, .022 * s), (.119, .1125, .034 * s), (.116, .1115, .048 * s), (.102, .12, .064 * s)]
        H.line(bag, [.0035, .0048 + .0025 * age, .0048 + .0025 * age, .0035], k=.004, c=mix(c, dk, .3), pat='skin')
        H.sub('ell', at=(.082, .056, .082 * s), r=(.034, .032, .022 * (.4 + gaunt)), k=.03)
        g = .0028 + .0034 * age
        for i in range(3): H.sub('cap', a=(.136 - .008 * i, .09 - .017 * i, (.022 + .008 * i) * s), b=(.128 - .008 * i, .073 - .017 * i, (.03 + .008 * i) * s), r1=g, r2=g, k=.007, c=mix(c, dk, .4))
        if age > .3:
            for i in range(3): H.sub('cap', a=(.098, .13 + .008 * (i - 1), .066 * s), b=(.08, .134 + .013 * (i - 1), .078 * s), r1=.0022 * age + .001, r2=.001, k=.004)
        if ears:
            H.ell((-.012, .118, .098 * s), (.024, .036, .012), k=.006, rot=(0, .35 * s, .15), **K).sub('ell', at=(-.004, .121, .111 * s), r=(.013, .023, .008), k=.005, c=mix(c, dk, .5)).ell((-.004, .09, .097 * s), (.009, .01, .007), k=.006, **K)
            H.tint((-.012, .12, .105 * s), .04, rd, .45 * red)
        H.tint((.105, .085, .05 * s), (.045, .035, .035), rd, .42 * red).tint((.115, .125, .042 * s), (.03, .026, .032), mix(c, 0x3a2028, .7), .55 + .2 * age)
    for i in range(3 if age > .2 else 1):  # the lines of the forehead
        x = .099 - .0045 * i; y = .178 + .0135 * i; r = .0014 + .0016 * age
        for s in (1, -1): H.sub('cap', a=(x, y, 0), b=(x - .012, y + .002, .036 * s), r1=r, r2=r * .6, k=.005, c=mix(c, dk, .25))
    for s in (1, -1): H.sub('cap', a=(.124, .148, .008 * s), b=(.118, .166, .0095 * s), r1=.002 + .002 * age, r2=.001, k=.005, c=mix(c, dk, .3))
    # the mouth
    H.ell((.112, .052, 0), (.022, .026, .034), k=.02, **K)
    lipc = mix(c, 0x7a3a34, .5 * lips)
    for s in (1, -1): H.cap((.136, .0585, 0), (.12, .053, .027 * s), .0062, .0036, k=.005, c=lipc, pat='skin').cap((.134, .0435, 0), (.12, .049, .025 * s), .0074, .004, k=.005, c=lipc, pat='skin')
    if mouth: H.sub('ell', at=(.14, .045, 0), r=(.034, .010 + .014 * mouth, .024), c=0x210a08, k=.006)
    for s in (1, -1): H.sub('cap', a=(.141, .051, 0), b=(.121, .049, .029 * s), r1=.0032, r2=.0028, c=0x2a100d, k=.004)
    H.tint((.155, .095, 0), (.03, .026, .03), rd, .55 * red).tint((0, .0, 0), (.1, .05, .09), mix(c, C['mud'], .5), .35)
    return H


def locks(H, roots, c, r=.012, k=.004, seed=1, pat='hair'):
    """hair as carved locks; roots: list of point lists"""
    rs = np.random.RandomState(seed); a = rgb(c)
    for pts in roots:
        m = .8 + .45 * rs.rand(); n = len(pts); H.line(pts, [r * m * (1 - .8 * (i / (n - 1)) ** 2) for i in range(n)], k=k, c=np.clip(a * (.75 + .55 * rs.rand()), 0, 1), pat=pat)


def hair(H, c, style='short', grey=0., seed=1):
    rs = np.random.RandomState(seed); c = mix(c, C['grey'], grey); L = []; cc = np.array([-.012, .147, 0])
    groove = lambda x, y, z: .003 * np.sin(np.arctan2(z, x + .02) * 34 + 9 * noise(x * 14, y * 14, z * 14)) + .002 * noise(x * 90, y * 25, z * 90)
    col = lambda x, y, z: np.clip(rgb(c) * (1 + .35 * np.sin(np.arctan2(z, x + .02) * 34 + 9 * noise(x * 14, y * 14, z * 14)))[..., None], 0, 1)
    line = lambda X, Y, Z: (.118 + 1.0 * np.maximum(X + .02, 0) * 1.05 - .02 * noise(Z * 60, 0, seed) - np.where(X < -.03, .06, 0)) - Y  # the hairline
    if style == 'tonsure':
        H.fn((-.14, .1, -.12), (.12, .235, .12), lambda X, Y, Z: _hell(X, Y, Z), k=.004, c=col, pat='hair', disp=groove, clip=lambda X, Y, Z: np.maximum(line(X, Y, Z), Y - .205 - .02 * noise(X * 40, 0, Z * 40)))
        return
    H.fn((-.15, .05, -.12), (.13, .29, .12), lambda X, Y, Z: _hell(X, Y, Z), k=.004, c=col, pat='hair', disp=groove, clip=line)
    if style == 'crop': return
    n = {'short': 26, 'long': 34, 'shag': 34}[style]; ln = {'short': .055, 'long': .24, 'shag': .11}[style]
    for i in range(n):
        an = np.radians(62 + 236 * (i + .5) / n); d = np.array([np.cos(an), 0, np.sin(an)]); p0 = cc + [d[0] * .06, .095, d[2] * .055]; p1 = cc + [d[0] * .108, .035, d[2] * .1]; l = ln * (.75 + .5 * rs.rand())
        p2 = cc + [d[0] * .125, -.01 - l * .35, d[2] * .112]; p3 = cc + [d[0] * (.118 + .03 * rs.rand()) - .008, -.03 - l, d[2] * (.105 + .02 * rs.rand())]
        L.append([p0, p1, p2, p3])
    for i in range(6 if style != 'short' else 9):
        z = (i / (5 if style != 'short' else 8) - .5) * .13; L.append([(.03, .252, z * .6), (.078, .238, z * .9), (.102, .2 + .012 * rs.rand(), z * 1.05 + .01 * rs.randn())])
    locks(H, L, c, .0165, .004, seed)


def _hell(X, Y, Z):
    x, y, z = X + .014, Y - .15, Z; k0 = np.sqrt((x / .118) ** 2 + (y / .122) ** 2 + (z / .102) ** 2); k1 = np.sqrt((x / .118 ** 2) ** 2 + (y / .122 ** 2) ** 2 + (z / .102 ** 2) ** 2) + 1e-6
    return k0 * (k0 - 1) / k1


def beard(H, c, ln=.05, grey=0., seed=2, mous=True, full=True):
    rs = np.random.RandomState(seed); c = mix(c, C['grey'], grey); L = []; n = 21 if full else 9
    for row in range(4):
        for i in range(n):
            t = ((i + .5 * (row % 2) + .4 * rs.rand()) / n - .5) * 2; an = t * (1.3 if full else .6); y0 = .056 - .02 * row + .05 * abs(t) ** 2.5 * full
            d = np.array([np.cos(an), 0, np.sin(an)]); r0 = .083 + .03 * np.cos(an) - .007 * row; p0 = np.array([.022 + d[0] * r0, y0, d[2] * .076]); l = ln * (.6 + .7 * rs.rand()) * (1.1 - .7 * abs(t)); w = .012 * rs.randn()
            L.append([p0, p0 + [.008 * d[0], -l * .45, .004 * d[2] + w * .5], p0 + [-.002 * d[0] + .01 * rs.randn(), -l - .012, -.02 * d[2] + w]])
    locks(H, L, c, .0098, .006, seed)
    if mous:
        for s in (1, -1): locks(H, [[(.142, .071, .004 * s), (.133, .064, .022 * s), (.114, .046 - .012 * i, (.038 + .004 * i) * s)] for i in range(3)], c, .0075, .004, seed + s)
    for s in (1, -1): brows(H, c, s)


def brows(H, c, s):
    H.line([(.122, .152, .012 * s), (.12, .161, .03 * s), (.106, .164, .05 * s), (.09, .156, .066 * s)], [.0055, .0065, .0055, .003], k=.003, c=c, pat='hair', rough=(.0025, 120))


def stubble(H, c=0x4a3c32, a=.5): H.tint((.07, .02, 0), (.09, .055, .085), c, a)
def scar(H, z=.05): H.sub('cap', a=(.112, .175, z * .8), b=(.108, .075, z * 1.15), r1=.0025, r2=.003, k=.004, c=0x7a3a34).cap((.113, .172, z * .8 + .005), (.109, .078, z * 1.15 + .005), .0022, k=.004, c=0xc09484, pat='skin')


# ---------------------------------------------------------------- clothes (cloth hangs, so it is lofted, not sculpted)
def skirt(B, y0, y1, r0, r1, c, pat='cloth', n=8, amp=.03, rag=.03, part='pelvis', slit=0., seed=0, rows=9, seg=56, th=.008, zs=1.12, back=0.):
    """a hanging skirt or robe: folds open toward the hem, which is torn"""
    rs = np.random.RandomState(seed + 7); ph = rs.rand(4) * 6.28; A = np.linspace(0, 2 * np.pi, seg, endpoint=False); R = []
    if slit: A = np.linspace(slit, 2 * np.pi - slit, seg)
    tear = rag * (noise(A * 2.2 + seed, 0, 3) * .6 + noise(A * 7 + seed, 0, 9) * .5)
    for i in range(rows):
        t = i / (rows - 1); r = r0 + (r1 - r0) * t ** .85; f = amp * t ** .8 * (np.sin(A * n + ph[0] + .5 * t) * .6 + np.sin(A * (n * 1.9) + ph[1]) * .3 + np.sin(A * 3 + ph[2]) * .3)
        y = y0 + (y1 - y0) * t + tear * t ** 3; rr = r + f
        R.append(np.stack([np.cos(A) * rr - back * t, y, np.sin(A) * rr * zs], 1))
    col = c if callable(c) else clothc(c, seed)
    hem = lambda x, y, z: np.clip(col(x, y, z) * (1 - .45 * smooth(.45, 1, (y - y0) / (y1 - y0)))[..., None] + rgb(C['mud']) * (.3 * smooth(.5, 1, (y - y0) / (y1 - y0)))[..., None], 0, 1)
    B.x(part, loft(R, hem, pat, closed=not slit, thick=th, flip=True)); return B


def panel(B, part, x, y0, y1, w0, w1, c, pat='cloth', out=.05, rag=.03, amp=.012, back=False, seed=0, rows=12, seg=17, curve=.25, th=.007, z0=0., path=None):
    """a hanging panel: tabard, apron, cape. x is where it leaves the body; it wraps round by curve"""
    s = -1 if back else 1; U = np.linspace(-1, 1, seg); R = []; tear = rag * (noise(U * 3 + seed, 0, 3) + .5 * noise(U * 9 + seed, 0, 1))
    for i in range(rows):
        t = i / (rows - 1); w = w0 + (w1 - w0) * t; px = x(t) if callable(x) else x + out * t
        f = amp * t ** .7 * np.sin(U * 7 + seed + t); xx = px - curve * (U * w) ** 2 / .1 * .12 / .12 + f
        R.append(np.stack([s * xx, y0 + (y1 - y0) * t + tear * t ** 4, U * w + z0], 1))
    col = c if callable(c) else clothc(c, seed)
    dirty = lambda X, Y, Z: np.clip(col(X, Y, Z) * (1 - .4 * smooth(.5, 1, (Y - y0) / (y1 - y0)))[..., None], 0, 1)
    B.x(part, loft(R, dirty, pat, closed=False, thick=th, flip=not back)); return B


def coat(B, c, pat, puff=.02, disp=None, sleeves=1., top=.5, col=None, to=None):
    """a garment on the body's own shape: torso, hips, arms (sleeves: share of the forearm covered)"""
    sp = B.sp; cc = col or clothc(c, 1); K = dict(c=cc, pat=pat, k=.008, soft=False)
    if disp: K['disp'] = disp
    G = to or B; G.p('torso').shell(snapshot(B.p('torso')), puff, below=top, **K); G.p('pelvis').shell(snapshot(B.p('pelvis')), puff, **K)
    for u, f, s in ARMS:
        U, F = B.p(u), B.p(f); k2 = dict(K); k2['disp'] = disp or creases(.006)
        G.p(u).shell(snapshot(U), puff * .85, **k2)
        if sleeves: G.p(f).shell(snapshot(F), puff * .75, above=-sp['fa'] * min(sleeves, .93), **k2)


def snapshot(S): n = Sculpt(); n.ops = [o for o in S.ops if not o.get('tint')]; return n


def trousers(B, c, pat='cloth', puff=.012, sh=True, disp=None, to=None, col=None):
    cc = col or clothc(c, 4); G = to or B; d = disp or creases(.007, 26)
    for t, h, s in LEGS:
        T, H = B.p(t), B.p(h); G.p(t).shell(snapshot(T), puff, c=cc, pat=pat, k=.008, disp=d, soft=False)
        if sh: G.p(h).shell(snapshot(H), puff * .8, c=cc, pat=pat, k=.008, disp=d, above=-B.sp['sh'] + .08, soft=False)


def belt(B, c=C['leather'], y=.065, r=None, buckle=True, pouch=True, w=.017):
    P = B.p('pelvis'); R = (r or B.sp['pelvis'][2] + .02); P.tor((0, y, 0), R * .93, .007, s=1.08, w=w, c=blotch(c, mix(c, 0, .5), 20), pat='leather', k=.003, soft=False)
    if buckle: P.box((R * .93 + .008, y, 0), (.006, .024, .026), c=C['bronze'], pat='gold', k=.002, e=.005).sub('box', at=(R * .93 + .012, y, 0), h=(.006, .013, .014), c=C['black'], k=.002)
    if pouch: P.box((R * .35, y - .055, R * .98), (.045, .042, .024), e=.02, c=blotch(c, mix(c, 0, .5), 20), pat='leather', k=.006, rough=(.004, 30)).box((R * .35, y - .035, R * .98 + .008), (.047, .02, .022), e=.012, c=mix(c, 0, .3), pat='leather', k=.003)


def rope(B, c=0x8f7f5c, y=.065, r=None, tail=True):
    P = B.p('pelvis'); R = r or B.sp['pelvis'][2] + .03
    tw = lambda X, Y, Z: .0035 * np.sin(np.arctan2(Z, X) * 46 + Y * 220)
    for i in range(2): P.tor((0, y + .02 * i - .01, 0), R * .95, .0115, s=1.06, c=c, pat='leather', k=.003, disp=tw, rot=(0, 0, .06 * (-1) ** i), soft=False)
    if tail:
        for z, l in ((.045, .34), (.07, .27)): P.line([(R * .98, y, z), (R * 1.08, y - l * .4, z + .01), (R * 1.12, y - l, z + .015)], .0105, c=c, pat='leather', k=.003, disp=lambda X, Y, Z: .003 * np.sin(Y * 230 + Z * 200)).ell((R * 1.12, y - l, z + .015), .017, c=c, pat='leather', k=.004)


# ---------------------------------------------------------------- armour
def plate(S, base, puff, c=None, rust=.3, k=.004, **o):
    """a sheet of beaten iron over a sculpt, clipped by o"""
    S.shell(base, puff, c=c if callable(c) else metalc(c or C['steel'], rust), pat='metal', k=k, soft=False, **{'rough': (.0025, 16), **o}); return S


def rivets(S, pts, r=.0065, c=C['bronze']):
    for p in pts: S.ell(p, r, c=c, pat='gold', k=.002)


def pauldrons(B, c=C['steel'], n=3, r=.108, rust=.3, parts=None):
    for u, _, s in ARMS:
        U = (parts or B).p(u)
        for i in range(n):
            y = -.035 * i; R = r - .006 * i
            U.ell((0, -.012 + y, .012 * s), (R, .078, R * .98), c=metalc(c, rust, i * 3), pat='metal', k=.003, above=-.04 + y, soft=False, rough=(.002, 20))
            U.tor((0, -.04 + y, .012 * s), R * .92, .006, c=metalc(mix(c, 0xffffff, .12), .1), pat='metal', k=.002, s=.98)
        rivets(U, [(np.sin(a) * r * .97, -.022 - .035 * i, (.012 + np.cos(a) * r * .95) * s) for i in range(n) for a in (-.75, .75)])


def greaves(B, c=C['steel'], parts=None):
    sp = B.sp
    for _, h, s in LEGS:
        H = (parts or B).p(h); base = snapshot(B.p(h)); plate(H, base, .014, c, above=-sp['sh'] + .075, below=-.03, clip=lambda X, Y, Z: -.022 - X)
        H.cap((.06 + .012, -.05, 0), (.052, -sp['sh'] + .1, 0), .008, c=metalc(c, .1), pat='metal', k=.018)
        H.ell((.03, .008, 0), (.062, .052, .066), c=metalc(c, .3), pat='metal', k=.004, clip=lambda X, Y, Z: .0 - X).tor((.02, .006, 0), .06, .006, s=1.08, c=metalc(c, .1), pat='metal', k=.003, ahead=.01)
        H.ell((.012, .012, .066 * s), (.034, .036, .012), c=metalc(c, .2), pat='metal', k=.003)
        for y in (-.13, -.28): H.tor((-.006, y, 0), sp['leg'][2] * 1.02 + (y + .1) * .06 + .012, .006, w=.006, c=C['leatherD'], pat='leather', k=.002, soft=False)


def gauntlets(B, c=C['dark'], parts=None):
    sp = B.sp
    for _, f, s in ARMS:
        F = (parts or B).p(f); l = sp['fa']; F.cap((0, -l * .38, 0), (0, -l + .015, 0), sp['arm'][2] + .024, sp['arm'][3] + .012, c=metalc(c, .3), pat='metal', k=.004, above=-l, below=-l * .4, soft=False)
        F.tor((0, -l * .4, 0), sp['arm'][2] + .02, .0065, c=metalc(c, .1), pat='metal', k=.003); rivets(F, [(np.cos(a) * (sp['arm'][2] + .022), -l * .47, np.sin(a) * (sp['arm'][2] + .022)) for a in np.arange(0, 6.2, 1.05)], .005)


def bracers(B, c=C['leather'], parts=None):
    sp = B.sp
    for _, f, s in ARMS:
        F = (parts or B).p(f); l = sp['fa']; F.cap((0, -l * .35, 0), (0, -l + .015, 0), sp['arm'][2] + .012, sp['arm'][3] + .013, c=blotch(c, mix(c, 0, .5), 18), pat='leather', k=.004, above=-l + .01, below=-l * .38, soft=False)
        for y in (.45, .65, .85): F.tor((0, -l * y, 0), sp['arm'][2] + .016 - .013 * (y - .35) / .6, .005, w=.004, c=C['leatherD'], pat='leather', k=.002, soft=False)


def kettle(H, c=C['steel'], rust=.45):
    m = metalc(c, rust)
    H.fn((-.17, .16, -.15), (.16, .36, .15), lambda X, Y, Z: _hell(X, (Y - .185) * .85 + .16, Z) - .017, c=m, pat='metal', k=.004, above=.178, soft=False, rough=(.002, 18))
    brim = lambda X, Y, Z: np.maximum(np.abs(Y - (.196 - .62 * np.maximum(np.hypot(X + .012, Z * 1.06) - .12, 0) ** 1.08)) - .005, np.hypot(X + .012, Z * 1.06) - .185) * .85
    H.fn((-.21, .11, -.2), (.19, .21, .2), brim, c=m, pat='metal', k=.004, soft=False).tor((-.012, .163, 0), .183, .0065, s=.945, c=metalc(c, .2), pat='metal', k=.003)
    H.tor((-.012, .196, 0), .134, .007, s=.9, w=.007, c=metalc(C['dark'], .4), pat='metal', k=.002, soft=False); H.cap((.12, .2, 0), (-.012, .325, 0), .008, c=metalc(c, .1), pat='metal', k=.02).cap((-.012, .325, 0), (-.145, .2, 0), .008, c=metalc(c, .1), pat='metal', k=.02)
    rivets(H, [(-.012 + np.cos(a) * .14, .197, np.sin(a) * .127) for a in np.arange(0, 6.2, .63)], .006)
    for s in (1, -1): H.line([(.0, .185, .118 * s), (.02, .08, .098 * s), (.07, .0, .055 * s), (.1, -.018, 0)], .006, c=C['leatherD'], pat='leather', k=.002, flat=(2, .6))


def greathelm(H, c=C['steel'], cross=True, rust=.35):
    m = metalc(c, rust); dk = metalc(C['dark'], .4); CX = .012
    def f(X, Y, Z):
        t = np.clip((Y + .03) / .32, 0, 1); r = .15 - .02 * t ** 2 + .008 * np.maximum(0, .25 - t); q = np.sqrt((X - CX) ** 2 + (Z * 1.09) ** 2) - np.maximum(0, X - CX) * .06 - r
        return np.maximum(q, np.abs(Y - .132) - .165) * .92
    H.fn((-.19, -.05, -.18), (.2, .32, .18), f, c=m, pat='metal', k=.004, soft=False, rough=(.0025, 14)); H.ell((CX, .292, 0), (.13, .026, .118), c=m, pat='metal', k=.008)
    for y, w in ((.205, .012), (.108, .012), (-.02, .01)):
        H.tor((CX, y, 0), .1485 - .02 * ((y + .03) / .32) ** 2 + (.003 if y < 0 else 0), .0045, s=.93, w=w, c=dk, pat='metal', k=.002, soft=False)
    fx = CX + .159
    H.box((fx - .004, .1, 0), (.012, .165, .015), c=C['gold'], pat='gold', k=.003, e=.004, rot=(0, 0, .03))
    H.sub('box', at=(fx - .01, .157, .058), h=(.05, .0085, .042), c=0x050403, k=.003, e=.003).sub('box', at=(fx - .01, .157, -.058), h=(.05, .0085, .042), c=0x050403, k=.003, e=.003)
    H.line([(fx - .002, .172, .016), (fx - .02, .172, .07), (fx - .05, .172, .108)], .0045, c=C['gold'], pat='gold', k=.002).line([(fx - .002, .172, -.016), (fx - .02, .172, -.07), (fx - .05, .172, -.108)], .0045, c=C['gold'], pat='gold', k=.002)
    H.line([(fx - .002, .143, .016), (fx - .02, .143, .07), (fx - .05, .143, .108)], .0045, c=C['gold'], pat='gold', k=.002).line([(fx - .002, .143, -.016), (fx - .02, .143, -.07), (fx - .05, .143, -.108)], .0045, c=C['gold'], pat='gold', k=.002)
    for i in range(5):
        for j in range(3): H.sub('ell', at=(fx - .012 - .008 * j, .015 + .02 * i, .035 + .021 * j), r=(.03, .0052, .0052), c=0x060504, k=.002)
    rivets(H, [(CX + np.cos(a) * .15, .205, np.sin(a) * .139) for a in np.arange(0, 6.2, .45)], .006)
    H.sub('cap', a=(.12, .28, -.09), b=(.14, .2, -.1), r1=.004, r2=.006, k=.004)  # an old sword cut


def hood(H, c, deep=.02, up=.0, seed=0, pat='cloth'):
    """a heavy hood: hollow, the face in its shadow, a torn point behind"""
    col = clothc(c, seed); inn = mix(c, 0, .75)
    def outer(X, Y, Z): return _hell(X * .93 + .012, Y * .96, Z * .92) - .02 - .016 * smooth(.02, .12, X)
    H.fn((-.2, -.02, -.16), (.2, .31, .16), outer, c=col, pat=pat, k=.01, disp=lambda X, Y, Z: .006 * np.sin(np.arctan2(Y - .12, Z) * 7 + X * 30 + 2 * noise(X * 9, Y * 9, Z * 9)) + .004 * noise(X * 25, Y * 25, Z * 25), soft=False)
    H.line([(-.1, .2, 0), (-.165, .235 + up, 0), (-.215, .2 + up, .01)], [.07, .042, .012], c=col, pat=pat, k=.04, rough=(.006, 22))
    H.cap((-.06, .08, 0), (-.07, -.05, 0), .105, .125, c=col, pat=pat, k=.04, disp=drapes(.008, 8), above=-.045)
    H.sub('ell', at=(.115, .108, 0), r=(.115, .118, .082), c=inn, k=.012)
    lip = [(.105 + deep, .0 + .218 * np.sin(np.pi * (.5 - .5 * np.cos(np.pi * t))) ** .8 + .0, .0) for t in (0, 1)]
    ring = []
    for i in range(17):
        a = np.pi * 2 * i / 16; ring.append((.092 + deep - .03 * (1 - np.sin(a)) * .8, .11 + .122 * np.sin(a), .098 * np.cos(a)))
    H.line(ring, .0115, c=col, pat=pat, k=.012, rough=(.004, 40))


def mantle(B, c, r=(.2, .27), y=(.52, .36), rag=.03, seed=0, amp=.012, n=7, pat='cloth', th=.01):
    """a short cape round the shoulders"""
    A = np.linspace(0, 2 * np.pi, 60, endpoint=False); R = []; tear = rag * (noise(A * 2.5 + seed, 0, 1) + .5 * noise(A * 8 + seed, 0, 4))
    for i in range(8):
        t = i / 7; rx = .085 + (r[0] + .012 - .085) * np.sin(t * 1.57) ** .8; rz = .085 + (r[1] + .07 - .085) * np.sin(t * 1.57) ** .7; f = amp * t * np.sin(A * n + seed + 2 * noise(A * 2, 0, seed))
        yy = y[0] + (y[1] - y[0]) * t ** 1.9; R.append(np.stack([np.cos(A) * (rx + f) - .012, yy + tear * t ** 3 - .05 * t * np.abs(np.sin(A)) , np.sin(A) * (rz + f)], 1))
    B.x('torso', loft(R, clothc(c, seed) if not callable(c) else c, pat, thick=th, flip=True))


def collar(B, c, pat='cloth', y=.5, R=.085, r=.026, rot=.18):
    B.p('torso').tor((.008, y, 0), R, r, c=c if callable(c) else clothc(c, 3, 20), pat=pat, k=.006, rot=(0, 0, rot), disp=lambda X, Y, Z: .004 * np.sin(np.arctan2(Z, X) * 2 + Y * 120 + noise(X * 12, Y * 12, Z * 12)), soft=False)
