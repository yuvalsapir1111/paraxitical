"""The Flesh Choir's monastery: he ate everyone who could have followed him, so what follows him is what came out of him.
Raw meat, bone, rags of habits, rosaries; the sign is a mouth in a ring of rays with a cross for a tongue."""
from bits import *
HABIT = 0x33241c; EMB = 0xffa04a; RAW = 0x8a3a30; PALE = 0xb59384


def fleshy(B, c=RAW, seed=0, parts=None, relief=.0045, fat=0xc9a27e):
    """the skin is off: red strings of muscle"""
    g = meat(c, seed, fat); d = strings(relief, seed)
    for n in parts or list(B.S):
        for o in B.S[n].ops if n in B.S else []:
            if o.get('tint') or o.get('sub') or o.get('pat') != 'skin': continue
            o['c'] = g; o['pat'] = damp(seed); q = [o.get('r'), o.get('r1'), o.get('r2')]; q = [np.max(v) for v in q if v is not None]
            if (max(q) if q else 1) > .024 and not o.get('disp'): o['disp'] = d
    return g

def plates(P, pts, c=0x3c261c, seed=0, s=1.):
    """what is left of the insect: horn growing out of the meat. pts: (at, outward, radius)"""
    g = chit(c, seed)
    for i, (p, n, r) in enumerate(pts): R = frame(n); P.ell(p, (r * .45 * s, r * s, r * .8 * s), rot=None, c=g, pat='chitin', k=.004, soft=False) if abs(n[0]) > .8 else P.ell(p, r * .8 * s, c=g, pat='chitin', k=.004, soft=False)

def grub(P, at, d, l=.07, r=.014, seed=0, up=(0, 1, 0)):
    """a maggot, half out"""
    d = unit(d); u = unit(np.cross(d, up) + 1e-4); rs = rnd(seed); b = .5 * rs.randn(); n = 6
    for i in range(n): t = i / (n - 1); q = np.asarray(at, float) + d * l * (t - .25) + u * b * l * t * t + V3(0, -.35 * l * t * t, 0); P.ell(q, r * (1 - .35 * abs(t - .35) * 1.6), c=mix(0xcbb99a, 0xa98a6a, (i % 2) * .6), pat='wet', k=.0035)
    P.ell(q + d * r * .5, r * .3, c=0x2a120a, pat='wet', k=.001)

def grubs(P, at, n, k=5, spread=.05, seed=0, l=.06, r=.013):
    rs = rnd(seed); R = frame(n)
    for i in range(k): q = np.asarray(at, float) + R @ (rs.randn(3) * [.1, .7, .7] * spread); grub(P, q, unit(np.asarray(n, float) + .7 * rs.randn(3)), l * (.8 + .5 * rs.rand()), r, seed + i)

def bodyface(P, i, at, n, s=.9, k=.03, up=(0, 1, 0), tone=None, roll=0.):
    crowd.monk_face(i % 9).put(P, at, frame(n, up, roll), s, k=k, tone=tone or (lambda q: np.clip(q * [1.0, .84, .78], 0, 1)))

def tonsure(H, c=0x2f211a, r=.1, y=.2, x=-.01, seed=0, n=30, ln=.05):
    rs = rnd(seed)
    for i in range(n): a = i / n * 2 * np.pi; d = V3(np.cos(a), 0, np.sin(a)); o = V3(x, y, 0) + d * r * .9; H.line([o, o + d * .022 + (0, -.012, 0), o + d * .026 + V3(.01 * rs.randn(), -ln * (.7 + .6 * rs.rand()), .01 * rs.randn())], [.011, .009, .002], c=blotch(c, mix(c, 0, .5), 30), pat='hair', k=.004)


# ---------------------------------------------------------------- roster A: what bred in him
def flesh_maggot():
    """a novice: a grub the size of a man, in the habit of the man it ate. The others have been at it too: its near side is bone"""
    c = 0xc0a487; B = Body(skin=0xb08d7a, scale=1.0, eyes=0, chest=[.15, .17, .19], belly=[.17, .16, .185], arm=[.062, .05, .052, .04], hand=1.4, neck=.09); sk = marbled(0xb08d7a, 3, 0x7a2f2a, .5); nude2(B, sk, near='open', far='open', nail=0x4a2a1c, curl=.6); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head')
    mg = marbled(c, 5, 0x8a3a30, .6, 0x9a6a50); seam = lambda X, Y, Z: mg(X, Y, Z); W = dict(c=seam, pat='wet')
    bn = blotch(0xb7a67f, 0x7a3a2c, 12); BN = dict(c=bn, pat='bone'); G = dict(c=meat(0x7a241e, 4), pat='wet')
    habit(B, HABIT, -.72, .33, 4, .14, 10, arc=None)
    for i in range(7): y = -.03 + .073 * i; T.ell((.075 + .035 * np.sin(np.pi * i / 6.5), y, 0), (.135 + .02 * np.sin(np.pi * i / 6), .052, .15 - .008 * abs(i - 2.5)), k=.007, **W)
    for i in range(5):  # little hands where a grub has its stumps; on the eaten side only their bones are left
        for s in (1, -1):
            y = .03 + .078 * i
            if s > 0 and i in (1, 2, 3): hand_open(T, (.17 + .012 * np.sin(i * 1.2), y, .045), (.85, -.25, .3), (0, -1, 0), .5, bn, .5, .8, 0x8a7a5a, s, seed=i, pat='bone', bony=1.5); continue
            hand_open(T, (.185 + .015 * np.sin(i * 1.2), y, .085 * s), (.8, -.25, .35 * s), (0, -1, 0), .52, marbled(0xb98f78, i, 0x7a2f2a, .4), .9, .7, 0x4a2a1c, s, seed=i)
    # the near side: eaten out down to the ribs of the man inside
    T.sub('ell', at=(.075, .215, .205), r=(.185, .205, .135), k=.012, **G); [bite(T, V3(.075 + .175 * np.cos(a), .215 + .195 * np.sin(a), .165), .037, (0, 0, 1), 5, seed=i) for i, a in enumerate(np.linspace(0, 5.6, 11))]
    T.ell((.0, .2, .03), (.1, .18, .075), k=.02, disp=strings(.004, 4), **G)
    for i in range(6): y = .37 - .056 * i; T.line([(.165 - .008 * i, y - .02, .0), (.18 - .01 * i, y - .012, .075), (.11, y + .004, .148 - .005 * i), (.0, y + .03, .168 - .006 * i), (-.09, y + .045, .125)], [.012, .013, .014, .013, .012], c=blotch(0xb7a67f, 0x7a3a2c, 14), pat='bone', k=.004)
    grubs(T, (.06, .2, .1), (.3, .1, 1), 11, .08, 5)
    # that arm is bone with a few strings on it
    U, F = B.p('uaN'), B.p('faN'); l = B.sp['fa']; U.ops.clear(); F.ops.clear(); [B.X.get(n, []).clear() for n in ('uaN', 'faN') if n in B.X]
    U.cap((0, 0, 0), (0, -B.sp['ua'], 0), .024, .02, k=.01, **BN).ell((0, 0, 0), .042, k=.012, **BN).ell((0, -B.sp['ua'], 0), .034, k=.01, **BN).cap((.01, -.02, 0), (.012, -.17, .01), .04, .016, k=.01, disp=strings(.003, 2), **G).ell((0, .01, 0), (.08, .065, .075), k=.01, **G)
    for z in (1, -1): F.cap((0, 0, .008 * z), (0, -l, .014 * z), .015, .013, k=.004, **BN)
    F.cap((.01, -.03, 0), (.01, -.18, .005), .03, .012, k=.008, disp=strings(.003, 2), **G); hand_open(F, (0, -l, 0), (.32, -1, .06), (.25, .1, -1), 1.4, bn, .55, .8, 0x8a7a5a, 1, pat='bone', bony=1.5, long=1.2)
    # no face: the blunt end of a grub, hooks and a ring of a man's teeth
    for q, r in (((-.03, -.035, 0), .12), ((-.02, .035, 0), .125), ((.0, .105, 0), .122), ((.035, .165, 0), .112), ((.075, .208, 0), .092)): H.ell(q, (r * .92, r * .58, r), k=.006, rot=(0, 0, -.35), **W)
    o = V3(.145, .205, 0); d = unit((.9, .25, 0)); R = frame(d); H.ell(o - d * .04, (.05, .062, .066), k=.012, rot=(0, 0, .25), **W).sub('ell', at=o + d * .012, r=(.05, .043, .045), c=0x4a1210, pat='wet', k=.008)
    for i in range(14): a = i / 14 * 2 * np.pi; r = R @ V3(0, np.cos(a), np.sin(a)); H.cap(o + r * .044, o + r * .024 + d * .008, .0085, .005, c=0xb7a67f, pat='bone', k=.002)
    for s in (1, -1): H.line([o + V3(-.02, .01, .014 * s), o + V3(.03, .03, .018 * s), o + V3(.055, -.005, .012 * s)], [.012, .01, .0015], c=0x1a0d08, pat='chitin', k=.002)
    H.ell((.075, .2, -.083), (.02, .024, .014), c=0x1a0a06, pat='wet', k=.004); H.ell((.03, .16, -.108), (.013, .015, .009), c=0x2a120a, pat='wet', k=.004)
    # and on the near side the grub's head is torn open over a skull: a socket, a cheekbone, teeth to the ear
    H.sub('ell', at=(.05, .075, .12), r=(.105, .115, .062), k=.01, **G); [bite(H, V3(.05 + .098 * np.cos(a), .075 + .108 * np.sin(a), .1), .024, (.2, 0, 1), 4, seed=20 + i) for i, a in enumerate(np.linspace(.4, 5.4, 8))]
    H.ell((.02, .1, .02), (.09, .1, .07), k=.01, **BN).ell((.075, .1, .058), (.03, .012, .02), k=.008, **BN).ell((.07, .155, .05), (.036, .014, .03), k=.008, **BN).sub('ell', at=(.085, .128, .066), r=(.03, .022, .026), c=0x140504, pat='wet', k=.006); H.line([(-.02, .03, .07), (.04, -.005, .078), (.1, .0, .045)], [.017, .0165, .015], k=.006, **BN)
    [H.cap((.108 - .015 * i, .068, .042 + .006 * i), (.11 - .015 * i, .044, .042 + .006 * i), .0062, .0042, c=0xc0b08a, pat='bone', k=.0015).cap((.108 - .015 * i, .012, .042 + .006 * i), (.11 - .015 * i, .036, .042 + .006 * i), .0062, .0042, c=0xc0b08a, pat='bone', k=.0015) for i in range(7)]; grub(H, (.09, .128, .062), (.8, -.1, .6), .075, .0125, 3)
    tonsure(H, 0x33231a, .098, .232, .0, 3, 34, .045); mantle(B, clothc(HABIT, 2), (.17, .245), (.53, .38), .05, seed=5); rosary(T, [(-.05, .5, .12), (.1, .46, .13), (.24, .3, .06), (.262, .2, 0), (.24, .3, -.06), (.1, .46, -.13), (-.05, .5, -.12)], r=.0145, tail=((.262, .19, 0), (.285, .02, 0)), s=.055); monstrance(P, (.365, -.3, .02), (1, .1, 0), .17, 0xa08040, .0075, k=.002)
    # the tail: fat for half of its way, then picked clean to the vertebrae
    t = spline([(-.12, .0, 0), (-.24, -.2, .02), (-.34, -.48, .0), (-.46, -.72, -.03), (-.66, -.79, -.0), (-.84, -.76, .04)], 24); [P.ell(q, .13 - .0038 * i, k=.008, **W) for i, q in enumerate(t[:13])]; P.ell(t[13], .066, k=.012, **G)
    for i, q in enumerate(t[13:]): n = unit(t[min(23, 14 + i)] - t[12 + i]); up = unit(np.cross(n, (0, 0, 1))); r = .036 - .002 * i; P.ell(q, (r * .8, r, r), k=.005, **BN).cap(q, q + up * r * 2., .011, .004, k=.004, **BN); [P.cap(q, q + V3(0, 0, s) * r * 1.9 + up * r * .3, .009, .003, k=.004, **BN) for s in (1, -1)]
    rope(B, 0x8f7f5c, r=.215); B.weapon = 'none'; return B


def flesh_fly():
    """the cantor: a fly with the lower half of a man's face, wings of tanned skin, still holding the hymnal"""
    B = Body(skin=0xa9806e, scale=.98, eyes=0, chest=[.13, .15, .165], belly=[.075, .1, .09], pelvis=[.09, .09, .115], arm=[.048, .037, .038, .028], leg=[.058, .042, .04, .028], hand=1.3, neck=.055, head=1.15); wings(B, .82, .17, 0x9a7360, 0x9a7360, .43); B.opts['wings'] = 'fly'
    for n in ('wingN', 'wingF'):  # skin stretched over finger bones
        W_ = B.S[n]; zf = lambda x: .02 * np.sin(-x * 5)
        for o in W_.ops: o['c'] = marbled(0x9a7360, 7, 0x6a1a1c, .85, 0x7a4238); o['pat'] = 'skin'
        for i in range(5):
            q = [V3(-.02 - .8 * (1 - .07 * abs(i - 2)) * t, (.13 - .075 * i) * np.sin(np.pi * min(1, t * .8)) * 1.1 - .017, zf(-.8 * t)) for t in np.linspace(0, 1, 9)]; W_.line(q, [.0125 - .001 * j for j in range(9)], c=blotch(0xb3a27c, 0x7a3a2c, 14), pat='bone', k=.005); [W_.ell(q[j], .0135, c=0xb3a27c, pat='bone', k=.004) for j in (3, 6)]
            for j in range(2, 8): W_.line([q[j], q[j] + V3(-.05, -.02 * (1 if j % 2 else -1), 0), q[j] + V3(-.09, -.045 * (1 if j % 2 else -1), 0)], [.005, .004, .002], c=0x6a1a1c, pat='wet', k=.004)
    sk = skinc(0xa9806e, 2); nude2(B, sk, near='open', far='open', gaunt=True, nail=0x1a0d08, curl=.7, long=1.2); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); face(B, sk, 1.25, None, jaw=1.1, nose=.6, brow=.4, cheek=1.2, age=.8, gaunt=1.4, lips=0, red=.4); fleshy(B, 0x7a342c, 6, ['torso', 'pelvis', 'uaN', 'uaF', 'thN', 'thF', 'shN', 'shF', 'faN', 'faF'])
    for s in (1, -1):  # eyes like two halves of a pomegranate
        e = V3(.035, .172, .074 * s); H.ell(e, (.082, .078, .056), c=lambda X, Y, Z: mix(0x6a1210, 0x200404, .35) * (.55 + .75 * (np.sin(X * 300) * np.sin(Y * 300 + 1.5 * np.sin(X * 150)) > -.1)[..., None]), pat='wet', k=.004, soft=False, disp=lambda X, Y, Z: .0022 * np.sin(X * 300) * np.sin(Y * 300)); H.line([(.03, .25, .05 * s), (.09, .235, .045 * s), (.125, .17, .022 * s)], [.016, .014, .006], k=.012, c=sk, pat='skin'); H.line([(.12, .19, .012 * s), (.17, .215, .02 * s), (.2, .19, .03 * s)], [.007, .009, .002], c=0x1a0d08, pat='chitin', k=.003)
    fur(B, (.0, .43, 0), (.14, .08, .19), 0x1d130e, n=170, ln=.045); g = chit(0x2f1d15, 3)
    for s in (1, -1): T.ell((-.02, .4, .125 * s), (.1, .085, .07), c=g, pat='chitin', k=.004, soft=False)
    for i in range(6): [T.line([(.128 - .006 * i, .39 - i * .042, .02 * s), (.115 - .008 * i, .4 - i * .042, .085 * s), (.02, .42 - i * .042, (.17 - .01 * i) * s)], .0105, c=0xb3a27c, pat='bone', k=.006) for s in (1, -1)]
    # the belly it hangs from: rings of gut, and the last man it was laid in
    for i in range(7): t = i / 6; q = V3(-.08 - .32 * t, -.03 - .24 * t - .12 * t * t, 0); r = .15 * np.sin(np.pi * (.24 + .62 * t)); P.ell(q, (r * .75, r, r), c=meat(0x7a3028 if i % 2 else 0x4a1c18, i), pat='wet', k=.006, rot=(0, 0, .75), soft=False)
    bodyface(P, 3, (-.4, -.42, 0), (-.7, -.7, 0), .85, .03); [grub(P, V3(-.2, -.2, .13) + .03 * rnd(i).randn(3), (0, -.4, 1), .07, .013, i) for i in range(4)]
    for i in range(2):  # the other legs, folded
        for s in (1, -1): T.line([(.06, .16 - .09 * i, .12 * s), (.2, .2 - .1 * i, .24 * s), (.27, .02 - .1 * i, .2 * s), (.31, -.03 - .1 * i, .14 * s)], [.02, .015, .011, .002], c=g, pat='chitin', k=.005)
    stole(B, 0x5a1716, 0xa08040, -.3, 'cross', .06, .13, .06, .03); F = B.p('faN'); l = B.sp['fa']; o = V3(.05, -l - .09, .0); pg = lambda X, Y, Z: rgb(0xb7a67f) * (1 - .55 * ((np.abs((Z * 95) % 1 - .5) < .2) & (np.abs(Y - o[1]) < .09) & (noise(Y * 160, np.floor(Z * 95) * 3, 1) > -.3)))[..., None]
    for s in (1, -1): F.box(o + (.0, 0, .062 * s), (.013, .085, .06), e=.004, c=pg, pat='cloth', k=.001, rot=(0, .3 * s, 0)).box(o + (-.018, 0, .064 * s), (.006, .094, .068), e=.003, c=0x3a1a12, pat='leather', k=.001, rot=(0, .3 * s, 0))
    B.weapon = 'none'; return B


def flesh_mantis():
    """it prays all day. Flayed, taller than a man, a rosary wound round scythes of bone"""
    B = Body(skin=0x9a5a48, scale=1.14, eyes=0, chest=[.12, .18, .15], belly=[.075, .15, .085], pelvis=[.1, .09, .12], arm=[.052, .038, .04, .03], leg=[.062, .044, .045, .03], neck=.05, th=.47, sh=.46, ua=.34, fa=.3); sk = skinc(0x9a5a48, 4); nude2(B, sk, near='none', far='none', gaunt=True); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); g = meat(0x84352b, 7); ch = chit(0x3a241a, 2); K = dict(c=g, pat=damp(7), disp=strings(.004, 7)); l = B.sp['fa']
    T.cap((-.0, .36, 0), (.04, .6, 0), .085, .06, k=.03, **K)
    for i in range(7): [T.line([(.118 - .005 * i, .4 - i * .044, .012 * s), (.108 - .008 * i, .405 - i * .044, .085 * s), (.01, .43 - i * .044, (.16 - .009 * i) * s), (-.07, .45 - i * .044, .1 * s)], .0115, c=0xb7a67f, pat='bone', k=.005) for s in (1, -1)]
    # the head: a wedge of raw meat over a man's upper teeth, the eyes far apart
    H.ell((-.0, .15, 0), (.085, .085, .1), k=.02, **K).cap((.02, .13, 0), (.11, .03, 0), .074, .036, k=.03, **K).line([(-.02, .19, .13), (.0, .2, 0), (-.02, .19, -.13)], [.042, .05, .042], k=.03, **K)
    for s in (1, -1):
        H.ell((.02, .195, .13 * s), (.055, .064, .044), c=lambda X, Y, Z: mix(0xa06a20, 0x2a0d04, .3) * (.7 + .5 * (np.sin(X * 330) * np.sin(Y * 330) > 0)[..., None]), pat='wet', k=.005, soft=False); light(B, 'eye').ell((.062, .2, .15 * s), (.009, .011, .009), c=0xffc070, k=.001); glow(B, 'head', (.075, .2, .155 * s), EMB, .08); H.line([(.05, .23, .035 * s), (.08, .33, .06 * s), (.02, .45, .11 * s), (-.1, .5, .15 * s)], [.009, .007, .005, .002], c=ch, pat='chitin', k=.003)
        H.line([(.1, .045, .03 * s), (.15, .02, .03 * s), (.165, -.02, .006 * s)], [.015, .012, .002], c=ch, pat='chitin', k=.004)
    for i in range(8): z = -.028 + .008 * i; H.box((.137 - 6 * z * z, .03, z), (.0045, .012, .0036), e=.002, c=0xb7a67f, pat='bone', k=.0015)
    # scythes: forearm bones honed to an edge, toothed with a man's ribs
    for u, f, s in ARMS:
        F = B.p(f); p = np.array([V3(.03 + .32 * t * t - .1 * t, -.02 - (l + .42) * t + .12 * t ** 3, 0) for t in np.linspace(0, 1, 15)]); F.line(p, [.044 - .0027 * i for i in range(15)], c=blotch(0xb3a27c, 0x7a4a38, 9), pat='bone', k=.006, flat=(2, .42)).cap((0, .02, 0), (.0, -l * .75, 0), .05, .026, k=.02, **K); [F.cap(p[i] + (-.012, 0, 0), p[i] + (-.07 - .018 * (i % 2), -.03, 0), .0105, .0012, c=0xc0b08a, pat='bone', k=.003) for i in range(2, 14)]
        rosary(F, [V3(np.cos(a) * .058, -.05 - .022 * a, np.sin(a) * .058) for a in np.linspace(0, 11, 24)], 0x3a1a14, .0115, 24); F.ell((0, 0, 0), .058, k=.02, **K); B.p(u).ell((0, -.0, .01 * s), (.08, .07, .08), c=ch, pat='chitin', k=.004, soft=False)
    # under them the two small arms that were his, folded
    for s in (1, -1): T.line([(.03, .3, .13 * s), (.12, .2, .15 * s), (.2, .265, .035 * s)], [.032, .026, .02], k=.012, c=sk, pat='skin'); hand_open(T, (.2, .262, .022 * s), (.25, 1, -.02 * s), (0, 0, -s), .85, sk, .06, .1, 0x3a2018, s, seed=2)
    hd = clothc(HABIT, 4); mantle(B, hd, (.13, .24), (.6, .34), .1, seed=9, n=8); panel(B, 'torso', lambda t: .17 + .07 * t, .48, -.55, .16, .24, hd, back=True, rag=.13, amp=.025, seed=2, rows=22, seg=25); tonsure(H, 0x2f211a, .078, .235, -.01, 5, 24, .035); coat_rag(B, HABIT, -.42)
    rosary(T, [(-.03, .53, .1), (.12, .47, .1), (.2, .36, .05), (.215, .3, 0), (.2, .36, -.05), (.12, .47, -.1), (-.03, .53, -.1)], 0x3a1a14, .012, tail=((.215, .3, 0), (.2, .06, 0)), s=.05); fleshy(B, 0x84352b, 7, ['torso', 'pelvis', 'uaN', 'uaF', 'thN', 'thF', 'shN', 'shF']); grubs(P, (-.05, .02, .14), (0, .2, 1), 4, .03, 5); B.weapon = 'none'; return B


def flesh_beetle():
    """a walking shrine: the shell is a vault of ribs with the brothers' faces in the niches, and candles on it"""
    B = Body(skin=0x8a5a48, scale=1.32, eyes=0, chest=[.2, .22, .26], belly=[.2, .18, .22], pelvis=[.17, .12, .21], sw=.31, hw=.13, arm=[.1, .08, .082, .062], leg=[.112, .088, .088, .062], ua=.3, fa=.28, th=.4, sh=.38, neck=.1, hand=1.5, hipY=.88); sk = skinc(0x8a5a48, 5); nude2(B, sk, near='open', far='open', nail=0x1a0d08, curl=.8, long=.9); fleshy(B, 0x7a342a, 9); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); ch = chit(0x33211a, 4); g = meat(0x7a342a, 9); O = V3(-.15, .34, 0); RR = V3(.34, .44, .42)
    T.ell(O, RR, c=lambda X, Y, Z: meat(0x4a1c18, 3)(X, Y, Z) * .75, pat='wet', k=.02, disp=lambda X, Y, Z: .012 * fbm(X * 8, Y * 8, Z * 8), clip=lambda X, Y, Z: X - .02 - .25 * (Y - .3)); veins(T, lambda la, lo: O + RR * V3(-np.cos(la) * np.cos(lo * 1.15), np.sin(la), np.cos(la) * np.sin(lo * 1.15)), 16, 6, .0125, 0x1c060c)
    on = lambda la, lo, k=1.: O + RR * V3(-np.cos(la) * np.cos(lo), np.sin(la), np.cos(la) * np.sin(lo)) * k; bn = blotch(0xb3a27c, 0x6a4a34, 10); gd = blotch(0x94713a, 0x4a3018, 14)
    # ribs meet along the spine like the vault of a church
    for i in range(9): la = -.75 + i * .235; [T.line([on(la + .16 * abs(lo) , lo * s, 1.02) for lo in np.linspace(0, 1.9, 18)], [.025 - .0007 * j for j in range(18)], c=bn, pat='bone', k=.008) for s in (1, -1)]
    T.line([on(la, 0, 1.03) for la in np.linspace(-1.0, 1.35, 22)], [.034 + .006 * (i % 2) for i in range(22)], c=bn, pat='bone', k=.008)
    for i, (la, lo, s) in enumerate(((.42, .62, 1.12), (.42, -.62, 1.12), (-.12, .85, 1.12), (-.12, -.85, 1.12), (-.48, .42, 1.), (-.48, -.42, 1.), (.88, .85, .95), (.88, -.85, .95))):
        q = on(la, lo, 1.0); n = unit((q - O) / RR ** 2); bodyface(T, i, q + n * .012, n, s, .02); R = frame(n); T.line([q + n * .035 + R @ (V3(0, np.sin(a) * .15 - .005 + (.035 if abs(a - np.pi / 2) < .2 else 0), np.cos(a) * .108) * s) for a in np.linspace(-.7, np.pi + .7, 24)], .0135, c=gd, pat='gold', k=.004)
    for i, (x, z, h) in enumerate(((-.16, .0, .14), (-.08, .12, .1), (-.1, -.12, .12), (-.27, .13, .11), (-.26, -.13, .08), (-.02, .2, .07), (-.03, -.2, .09))): y = O[1] + RR[1] * np.sqrt(max(0, 1 - ((x - O[0]) / RR[0]) ** 2 - (z / RR[2]) ** 2)) - .01; candlelit(B, T, 'fire', 'torso', x, y, z, h, .021, i)
    # a small head held low, its horn a cross
    H.ell((.0, .1, 0), (.12, .1, .115), c=ch, pat='chitin', k=.01, disp=lambda X, Y, Z: .005 * fbm(X * 14, Y * 14, Z * 14), soft=False).cap((.04, .08, 0), (.12, .02, 0), .08, .05, c=g, pat='wet', k=.02); a, b = V3(.07, .17, 0), V3(.27, .47, 0); H.line(spline([a, V3(.17, .24, 0), V3(.24, .36, 0), b], 14), [.05 - .0022 * i for i in range(14)], c=ch, pat='chitin', k=.012).line([V3(.235, .36, -.1), V3(.245, .37, 0), V3(.235, .36, .1)], [.012, .022, .012], c=ch, pat='chitin', k=.012); H.ell(b, .016, c=ch, pat='chitin', k=.01)
    for s in (1, -1):
        H.ell((.075, .115, .085 * s), (.03, .03, .024), c=0x200a06, pat='wet', k=.004); light(B, 'eye').ell((.098, .12, .096 * s), (.009, .011, .009), c=0xffb45a, k=.001); glow(B, 'head', (.11, .12, .1 * s), EMB, .085); H.line([(.12, .02, .06 * s), (.21, .0, .075 * s), (.25, -.03, .02 * s)], [.026, .019, .003], c=ch, pat='chitin', k=.006)
    for u, f, s in ARMS: B.p(u).ell((0, -.02, .02 * s), (.145, .12, .13), c=ch, pat='chitin', k=.004, soft=False).cap((.0, -.12, .01 * s), (0, -.26, .01 * s), .1, .085, c=ch, pat='chitin', k=.004, soft=False); B.p(f).cap((0, -.04, 0), (0, -.24, 0), .092, .076, c=ch, pat='chitin', k=.004, soft=False); [B.p(f).cap((-.08, -.08 - .07 * i, 0), (-.15, -.11 - .07 * i, 0), .018, .002, c=ch, pat='chitin', k=.005) for i in range(3)]
    for t, h, s in LEGS: B.p(t).cap((0.01, -.08, .01 * s), (.01, -.3, .01 * s), .125, .1, c=ch, pat='chitin', k=.004, soft=False); B.p(h).cap((.005, -.06, 0), (0, -.3, 0), .098, .076, c=ch, pat='chitin', k=.004, soft=False)
    for i in range(5): y = .05 + .078 * i; T.ell((.155 + .03 * np.sin(i), y, 0), (.075, .04, .17 - .01 * i), c=ch, pat='chitin', k=.004, soft=False)
    coat_rag(B, HABIT, -.36); rosary(T, [(-.02, .5, .2), (.17, .45, .18), (.26, .28, .06), (.27, .2, 0), (.26, .28, -.06), (.17, .45, -.18), (-.02, .5, -.2)], 0x3a1a14, .018, tail=((.27, .2, 0), (.29, -.04, 0)), s=.08); B.weapon = 'none'; return B


def flesh_mass():
    """the congregation: he did not chew. Seven men in one skin, all still praying"""
    B = Body(skin=PALE, scale=1.32, eyes=0, chest=[.24, .23, .3], belly=[.27, .21, .31], pelvis=[.2, .14, .25], sw=.32, hw=.14, arm=[.11, .09, .092, .07], leg=[.135, .11, .11, .085], ua=.31, fa=.3, th=.4, sh=.38, neck=.13, hand=1.7, foot=1.4, hipY=.88); c = 0xa8796a; sk = marbled(c, 8, 0x7a2a26, .5, 0x8a4a40); nude2(B, sk, near='open', far='open', nail=0x4a2a1c, curl=.7); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='skin'); lump = lambda X, Y, Z: .014 * fbm(X * 7, Y * 7, Z * 7) + .004 * fbm(X * 26, Y * 26, Z * 26)
    T.ell((.03, .1, 0), (.31, .24, .36), k=.08, disp=lump, **K).ell((-.1, .36, .1), (.22, .22, .22), k=.08, disp=lump, **K).ell((-.02, .42, -.14), (.2, .18, .19), k=.08, disp=lump, **K).ell((.12, .3, .1), (.16, .16, .16), k=.06, disp=lump, **K)
    F_ = [((.31, .14, .05), (1, .05, .15), 1.25, 0), ((.25, .33, .13), (.9, .3, .4), 1.05, .4), ((.24, .29, -.13), (.85, .2, -.5), 1.1, -.5), ((.2, .02, .27), (.55, -.1, .85), 1., .3), ((.02, .22, .37), (.1, .15, 1), 1.1, -.2), ((-.05, .47, .26), (.1, .6, .8), .95, .3), ((.16, -.0, -.3), (.5, -.2, -.85), 1., 0), ((-.33, .3, .08), (-1, .2, .3), 1.1, 0), ((-.28, .08, -.14), (-.9, 0, -.4), 1.05, .5)]
    for i, (p, n, s, r) in enumerate(F_): bodyface(T, i, p, n, s, .045, roll=r)
    for i, (p, n, s) in enumerate((((.1, .1, .0), (1, .12, .1), 1.05), ((-.0, .14, .1), (.15, .25, 1), 1.0), ((-.02, .13, -.1), (.1, .1, -1), 1.), ((-.02, .22, .0), (.3, .95, -.1), .9))): bodyface(H, i + 4, p, n, s, .05)
    H.ell((-.03, .08, 0), (.12, .14, .12), k=.05, **K).cap((-.03, .0, 0), (-.06, -.1, 0), .14, .19, k=.06, **K)
    for i, (p, n, h, s) in enumerate((((.18, .4, .02), (.75, .65, .1), 1.1, 1), ((.0, .33, .3), (.35, .2, .9), 1.05, -1), ((.24, -.03, -.12), (.95, -.25, -.2), 1.05, 1), ((-.2, .5, -.1), (-.5, .8, -.2), 1.1, -1), ((.05, .1, -.36), (.4, .1, -.9), 1., 1))): crowd.reach([0xa37868, 0x96705f, 0xa87f6c, 0x8d6656, 0x9f7462][i], i + 20, (.17, .16), 1.1, .7, (.7 - .4 * (i % 2), 0), side=s, sleeve=[None, HABIT, None, HABIT, 0x4a1f1a][i]).put(T, p, frame(n), h, k=.03)
    for s in (1, -1): x = spline([(-.12, .04, .16 * s), (-.24, -.25, .19 * s), (-.2, -.52, .21 * s), (-.25, -.8, .2 * s)], 12); P.line(x, [.1 - .0045 * i for i in range(12)], k=.05, **K); P.ell(x[-1] + V3(.05, -.03, 0), (.1, .035, .05), k=.02, **K)
    for i in range(4): a = V3(.27 - .02 * i, .3 - .11 * i, -.03 + .05 * (i % 2)); b = a + V3(-.0, -.07, .13); T.sub('cap', a=a, b=b, r1=.007, r2=.007, k=.014, c=0x5a1a14)
    wound(T, (.2, .2, .23), (.7, .1, .7), (.05, .06), .03, 0, seed=8); grubs(T, (.2, .19, .24), (.7, 0, .7), 6, .035, 3); wound(P, (.18, -.02, .1), (.9, -.2, .3), (.05, .05), .03, 0, seed=4)
    loose(drape(.05, -.56, .3, .37, HABIT, n=10, amp=.05, seed=14, rag=.2, rows=36, seg=170, arc=(.45, 5.6), th=.01), B, 'pelvis'); rosary(T, [(-.18, .56, .2), (.1, .52, .2), (.33, .33, .07), (.38, .2, -.02), (.33, .3, -.12), (.12, .5, -.24), (-.18, .56, -.2)], 0x3a1a14, .0215, tail=((.385, .2, -.02), (.36, -.1, -.02)), s=.1)
    halo(H, (-.12, .2, 0), .19, 0x94713a, 14, .05, .0085); B.weapon = 'none'; return B


# ---------------------------------------------------------------- roster B: what he has not finished eating
def bite(P, at, r, n, teeth=7, c=0x6a1a16, seed=0):
    """a mouthful gone: the rim keeps the marks of teeth"""
    P.sub('ell', at=at, r=r, c=meat(c, seed), pat='wet', k=.008); R = frame(n); at = np.asarray(at, float)
    for i in range(teeth): a = i / teeth * 2 * np.pi; P.sub('ell', at=at + R @ V3(0, np.cos(a), np.sin(a)) * r * .92, r=r * .3, c=meat(c, seed), pat='wet', k=.004)

def flesh_half():
    """a brother he put down half way through"""
    c = 0xa98873; B = Body(skin=c, scale=1.0, eyes=0, chest=[.145, .17, .19], belly=[.115, .14, .14], arm=[.058, .045, .048, .036], hand=1.35, head=1.12, neck=.052); sk = marbled(c, 13, 0x6a2a26, .5); nude2(B, sk, near='open', far='open', nail=0x4a2a1c, curl=.55); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); hc = habit(B, HABIT, -.76, .33, 13, .12, 10); face(B, sk, 1.15, 0xc9c4ae, jaw=1.05, nose=1., brow=1.2, cheek=1.2, age=.8, gaunt=1.8, lips=.3, red=.5); tonsure(H, 0x3a2a1e, .098, .222, -.012, 2, 32, .05)
    # near side: gone, down to the ribs
    m = meat(0x7a241e, 4); G = dict(c=m, pat='wet'); S = Sculpt(); T.sub('ell', at=(.09, .22, .2), r=(.17, .22, .125), k=.012, **G); [bite(T, V3(.09 + .16 * np.cos(a), .22 + .21 * np.sin(a), .165), .035, (0, 0, 1), 5, seed=i) for i, a in enumerate(np.linspace(0, 5.6, 11))]
    T.ell((.02, .2, .05), (.1, .17, .085), k=.02, disp=strings(.004, 4), **G)
    for i in range(6): y = .37 - .053 * i; T.line([(.155 - .008 * i, y - .02, .02), (.165 - .01 * i, y - .012, .09), (.1, y + .004, .155 - .006 * i), (.0, y + .03, .172 - .006 * i), (-.08, y + .045, .13)], [.012, .013, .014, .013, .012], c=blotch(0xb7a67f, 0x7a3a2c, 14), pat='bone', k=.004)
    for i in range(4): T.line(spline([(.09, .08 - .01 * i, .06 + .02 * i), (.17, .02 - .03 * i, .09), (.14, -.08 - .03 * i, .13), (.19, -.16 - .04 * i, .1)], 13), .0165, c=mix(0x7a3630, 0xa07064, i / 4), pat='wet', k=.004)
    U, F = B.p('uaN'), B.p('faN'); l = B.sp['fa']; U.ops.clear(); F.ops.clear(); B.X.get('uaN', []).clear() if 'uaN' in B.X else 0; B.X.get('faN', []).clear() if 'faN' in B.X else 0; bn = blotch(0xb7a67f, 0x7a3a2c, 12); BN = dict(c=bn, pat='bone')
    U.cap((0, 0, 0), (0, -B.sp['ua'], 0), .024, .02, k=.01, **BN).ell((0, 0, 0), .042, k=.012, **BN).ell((0, -B.sp['ua'], 0), .034, k=.01, **BN).cap((.01, -.02, 0), (.012, -.17, .01), .04, .016, k=.01, disp=strings(.003, 2), **G).ell((0, .01, 0), (.075, .06, .07), k=.01, **G)
    for z in (1, -1): F.cap((0, 0, .008 * z), (0, -l, .014 * z), .015, .013, k=.004, **BN)
    F.cap((.01, -.03, 0), (.01, -.18, .005), .03, .012, k=.008, disp=strings(.003, 2), **G); hand_open(F, (0, -l, 0), (.32, -1, .06), (.25, .1, -1), 1.35, bn, .55, .8, 0x8a7a5a, 1, pat='bone', bony=1.5, long=1.15)
    # half the face too: teeth to the ear, an empty socket with a guest
    H.sub('ell', at=(.085, .055, .085), r=(.075, .055, .04), k=.008, **G).sub('ell', at=(.104, .126, .044), r=(.034, .027, .024), c=0x1a0606, k=.006); H.line([(.0, .02, .078), (.06, .012, .072), (.11, .012, .035)], [.017, .0165, .015], k=.006, **BN); [H.cap((.118 - .013 * i, .075, .028 + .0075 * i), (.12 - .013 * i, .05, .028 + .0075 * i), .0058, .004, c=0xc0b08a, pat='bone', k=.0015).cap((.118 - .013 * i, .024, .028 + .0075 * i), (.12 - .013 * i, .046, .028 + .0075 * i), .0058, .004, c=0xc0b08a, pat='bone', k=.0015) for i in range(7)]; grub(H, (.115, .125, .046), (.9, -.1, .45), .07, .0125, 3)
    ember(B, 'eye', 'head', (.119, .128, -.042), .0075, 0xffb45a, .06); grubs(T, (.07, .24, .12), (.3, .1, 1), 9, .075, 5); rosary(T, [(-.05, .5, .1), (.08, .47, .09), (.19, .36, .02), (.2, .28, -.04), (.185, .36, -.07), (.08, .47, -.1), (-.05, .5, -.1)], tail=((.2, .28, -.04), (.21, .1, -.06)), s=.05); rope(B, 0x8f7f5c, r=.19); monstrance(P, (.352, -.32, -.06), (1, .1, -.1), .15, 0xa08040, .0072, k=.002); B.weapon = 'none'; return B


def flesh_throats():
    """three voices on one pair of lungs: treble, tenor, bass. They have not stopped since"""
    c = 0xaa8570; B = Body(skin=c, scale=1.03, eyes=0, chest=[.165, .18, .225], belly=[.13, .15, .16], arm=[.06, .047, .05, .038], hand=1.35, neck=.03); sk = marbled(c, 23, 0x7a2f2a, .5); nude2(B, sk, near='open', far='open', nail=0x4a2a1c, curl=.35, spread=.9); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='skin'); habit(B, 0x3a2219, -.8, .35, 23, .1, 11); mantle(B, clothc(0x3a2219, 2), (.2, .29), (.52, .34), .06, seed=8, n=9)
    for i, (z, y, x, t, s) in enumerate(((0, .165, .045, (1, .42, 0), 1.0), (.185, .1, .03, (.85, .25, .6), .94), (-.185, .085, .035, (.85, .1, -.6), .94))):
        n = unit(t); q = V3(x, y, z); a = spline([(-.02, -.06, z * .25), (-.02, -.01, z * .7), q - n * .06 + (0, -.07, 0)], 9); H.line(a, [.062, .056, .052, .05, .05, .051, .052, .054, .056], k=.02, disp=lambda X, Y, Z: .004 * np.abs(np.sin(Y * 130)), **K); H.ell(q - n * .035 + (0, .03, 0), (.1 * s, .115 * s, .088 * s), k=.03, **K); bodyface(H, [1, 4, 7][i], q + n * .035, n, 1.12 * s, .02, tone=lambda q: np.clip(q * [1.0, .88, .82], 0, 1))
        for j in range(3): b = a[2] + V3(.05, .015 * j, .02 * (j - 1)); H.line([b, a[6] + V3(.052, 0, .016 * (j - 1))], .0065, k=.007, **K)
        top = q - n * .035 + V3(0, .03, 0); tonsure(H, [0x33231a, 0x4a3a2a, 0x231813][i], .083 * s, top[1] + .068, top[0], i, 26, .045) if i == 0 else [H.line([top + V3(np.cos(w) * .075, .07, np.sin(w) * .075), top + V3(np.cos(w) * .1, .035, np.sin(w) * .094), top + V3(np.cos(w) * .1, -.01, np.sin(w) * .096)], [.011, .009, .002], c=[0, 0x4a3a2a, 0x231813][i], pat='hair', k=.004) for w in np.linspace(.9, 5.4, 20)]
    wound(T, (.175, .3, .0), (1, .2, 0), (.05, .1), .035, 5, seed=3) ; stole(B, 0x6a1a16, 0xa08040, -.42, 'cross', .08, .235, .105, .042); monstrance(T, (.205, .12, 0), (1, 0, 0), .13, 0xa08040, .0072); rope(B, 0x8f7f5c, r=.2)
    # the great antiphoner, open on the near arm
    F = B.p('faN'); l = B.sp['fa']; o = V3(.09, -l * .72, .02); pg = lambda X, Y, Z: rgb(0xb7a67f) * (1 - .6 * ((np.abs((Y * 62) % 1 - .5) < .1) | ((np.abs((Y * 62) % 1 - .5) < .4) & (noise(Z * 90, np.floor(Y * 62) * 3, 1) > .32))))[..., None]
    for s in (1, -1): F.box(o + (.0, .115 * s, 0), (.022, .11, .13), e=.006, c=pg, pat='cloth', k=.001, rot=(0, 0, .22 * s)).box(o + (-.026, .118 * s, 0), (.008, .122, .142), e=.004, c=0x3a1a12, pat='leather', k=.001, rot=(0, 0, .22 * s))
    B.weapon = 'none'; return B


def flesh_hands():
    """there was nothing left of him but the prayer"""
    c = 0xa77f6b; B = Body(skin=c, scale=.95, eyes=0, chest=[.12, .165, .16], belly=[.08, .13, .1], pelvis=[.1, .09, .125], arm=[.046, .035, .038, .028], leg=[.06, .043, .044, .031], ua=.34, fa=.33, th=.46, sh=.45, hand=1.55, foot=1.3, neck=.06); sk = marbled(c, 33, 0x7a2f2a, .6); nude2(B, sk, near='open', far='open', gaunt=True, nail=0x3a2018, curl=.6, spread=1.2, long=1.3, nl=1.6); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='skin')
    for i in range(6): [T.line([(.112 - .006 * i, .38 - i * .042, .022 * s), (.1 - .008 * i, .388 - i * .042, .08 * s), (.02, .41 - i * .042, (.158 - .008 * i) * s), (-.07, .435 - i * .042, .1 * s)], .0112, k=.012, **K) for s in (1, -1)]; T.ell((-.112 + .02 * abs(i - 3) / 4, .06 + i * .07, 0), (.02, .018, .014), k=.012, **K)
    # two forearms for a neck, two palms for a face
    for s in (1, -1):
        w = V3(.0, .075, .034 * s); H.cap((-.03, -.12, .05 * s), w, .062, .043, k=.02, **K); hand_open(H, w - (0, .01, 0), (.1, 1, -.045 * s), (0, 0, -s), 2.75, sk, .05, .16, 0x4a2a1c, s, seed=6 + s, long=.98, bony=1.12); [H.line([w + V3(-.03 + .022 * i, .03, .046 * s), w + V3(-.045 + .035 * i, .24, .05 * s)], .0075, k=.012, **K) for i in range(4)]
        q = w + V3(.03, .17, .052 * s); H.ell(q, (.04, .03, .02), k=.014, c=mix(c, 0x7a2f2a, .5), pat='skin'); H.sub('ell', at=q + V3(0, 0, .014 * s), r=(.034, .017, .016), c=0x5a1512, pat='wet', k=.005); H.ell(q + V3(0, 0, .004 * s), (.021, .02, .016), c=0xc9b99a, pat='wet', k=.001).ell(q + V3(.002, 0, .0175 * s), (.009, .009, .005), c=0x2a0a06, pat='wet', k=.001); light(B, 'eye').ell(q + V3(.003, .001, .0215 * s), (.007, .0075, .004), c=0xffb45a, k=.001); glow(B, 'head', q + V3(0, 0, .035 * s), EMB, .09)
        H.line([q + V3(.0, -.02, .012 * s), q + V3(.005, -.09, .004 * s), q + V3(-.0, -.17, .0)], [.007, .006, .003], c=0x5a1210, pat='wet', k=.004)
    H.tor((-.01, .0, 0), .078, .014, w=.0, c=0x5a1a14, pat='wet', k=.012); rosary(H, [(.07, .1, .05), (.02, .085, .095), (-.06, .095, .06), (-.075, .12, 0), (-.06, .15, -.06), (.02, .165, -.098), (.085, .14, -.05), (.1, .1, .0), (.075, .06, .055), (.0, .05, .095)], 0x3a1a14, .0125, tail=((.11, .09, .02), (.15, -.12, .03)), s=.055)
    T.line([(-.07, .5, .1), (.02, .515, .1), (.1, .48, .06), (.12, .46, 0), (.1, .48, -.06), (.02, .515, -.1), (-.07, .5, -.1)], .034, c=clothc(HABIT, 2), pat='cloth', k=.02, rough=(.012, 16)); coat_rag(B, HABIT, -.34); panel(B, 'pelvis', .13, .07, -.5, .075, .09, HABIT, rag=.12, amp=.012, seed=3)
    for s, n in ((1, 'faN'), (-1, 'faF')): F = B.p(n); l = B.sp['fa']; F.sub('ell', at=(.03, -l - .06, -.03 * s), r=(.012, .012, .03), c=0x4a0f0c, k=.006)
    wound(T, (.09, .16, .1), (.6, 0, .8), (.03, .045), .02, 2, seed=2); grubs(T, (.09, .16, .11), (.6, 0, .8), 3, .02, 2); B.weapon = 'none'; return B


def flesh_twins():
    """two deacons, swallowed holding hands"""
    c = 0xa8826e; B = Body(skin=c, scale=1.2, eyes=0, chest=[.18, .2, .3], belly=[.18, .18, .27], pelvis=[.16, .12, .24], sw=.34, hw=.14, arm=[.084, .067, .068, .052], leg=[.108, .084, .082, .06], ua=.32, fa=.3, neck=.04, hand=1.5, foot=1.25, hipY=.94); sk = marbled(c, 43, 0x7a2f2a, .5); nude2(B, sk, near='open', far='grip', nail=0x3a2018); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='skin'); hb = lambda X, Y, Z: np.where((Z > .01 * np.sin(Y * 30))[..., None], clothc(0x3a241a, 4)(X, Y, Z), clothc(0x4a3a2c, 7)(X, Y, Z)) * (.74 + .34 * smooth(-.35, .4, noise(X * 10, Y * 5, Z * 10)))[..., None]
    habit(B, hb, -.8, .4, 43, .1, 13, .055, puff=.018)
    # the seam: one mouth for both, from the collar to the belt
    T.sub('ell', at=(.24, .23, 0), r=(.11, .2, .075), c=lambda X, Y, Z: rgb(0x5a1512) * (1 - .75 * smooth(.2, .12, X))[..., None], pat='wet', k=.015); T.line([V3(.2 + .012 * np.sin(a * 5), .23 + np.sin(a) * .205, np.cos(a) * .082) for a in np.linspace(0, 2 * np.pi, 40)], .02, c=meat(0x8a3a30, 2), pat='wet', k=.01)
    for s in (1, -1):
        for i in range(11): y = .06 + .034 * i; z = .076 * np.sqrt(max(0, 1 - ((y - .23) / .2) ** 2)); T.cap((.2, y, z * s), (.225, y + .008 * (i % 2), (z - .045) * s), .012, .0015, c=0xb9a87f, pat='bone', k=.003)
    T.ell((.17, .17, 0), (.05, .1, .032), c=0x8a4a44, pat='wet', k=.01); grubs(T, (.2, .16, 0), (1, 0, 0), 5, .035, 6)
    # two heads leaning together
    for i, (z, r) in enumerate(((.135, .0), (-.135, .06))):
        s = 1 if z > 0 else -1; n = unit((1, .02 - r, .34 * s)); q = V3(.03, .13 - r * .5, z * 1.05); H.line([(-.01, -.07, z * 1.1), (.0, .0, z * 1.08), q + (-.03, -.06, 0)], [.075, .066, .06], k=.02, **K); H.ell(q + (-.035, .035, 0), (.112, .125, .096), k=.03, **K); bodyface(H, 2 + 3 * i, q + n * .035, n, 1.2, .02, roll=.12 * s, tone=lambda q: np.clip(q * [1.0, .88, .82], 0, 1)); hc = [0x3a241a, 0x4a3a2c][i]
        H.fn(q - .24, q + .24, (lambda q, n, s: lambda X, Y, Z: (lambda x, y, w: np.maximum(np.abs(np.sqrt((x + .035) ** 2 * .95 + (y - .035) ** 2 * .82 + w * w * 1.12) - .135 - .006 * np.sin(np.arctan2(y, w) * 7)) - .0075, np.maximum(x - .045 + .3 * np.maximum(0, y) , -y - .16)))(X - q[0], Y - q[1], Z - q[2] - .0 * s))(q, n, s), c=clothc(hc, i), pat='cloth', k=.004, soft=False)
        ember(B, 'eye', 'head', q + n * .1 + V3(0, .024, .036), .0068, 0xffb45a, .05); ember(B, 'eye', 'head', q + n * .1 + V3(0, .024, -.036), .0068, 0xffb45a, .05)
    T.cap((0, .5, .14), (0, .5, -.14), .07, c=hb, pat='cloth', k=.05); [crowd.reach(0xa07a66, 30 + i, (.18, .17), 1.15, .9, (.5, 0), side=s, sleeve=[0x3a241a, 0x4a3a2c][i]).put(T, (.1, .37, .17 * s), frame((.75, -.35, -.75 * s)), 1.05, k=.02) for i, s in enumerate((1, -1))]
    rosary(T, [(-.02, .56, .23), (.15, .48, .22), (.27, .27, .12), (.285, .08, .02), (.27, .24, -.13), (.15, .48, -.22), (-.02, .56, -.23)], 0x3a1a14, .0185, tail=((.285, .08, .02), (.3, -.16, .02)), s=.09); monstrance(P, (.392, -.34, 0), (1, .1, 0), .2, 0xa08040, .009, k=.002); rope(B, 0x8f7f5c, r=.265, tail=False); B.weapon = 'maul'; return B


def flesh_tick():
    """he drinks from it when he is thirsty. The blood is everyone's"""
    B = Body(skin=0x8a4a3c, scale=1.2, eyes=0, chest=[.15, .17, .2], belly=[.16, .15, .19], pelvis=[.15, .11, .19], hw=.13, arm=[.066, .05, .052, .038], leg=[.09, .066, .066, .046], ua=.3, fa=.3, th=.4, sh=.4, neck=.07, hand=1.45, hipY=.9); sk = skinc(0x8a4a3c, 3); nude2(B, sk, near='open', far='open', gaunt=True, nail=0x1a0d08, curl=.9, long=1.2, nl=1.8); fleshy(B, 0x74302a, 11); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); ch = chit(0x2f1c16, 6)
    sac = lambda X, Y, Z: (lambda v, t: np.clip((rgb(0x3a0d0e) * (1 - t) + rgb(0x6e2c26) * t) * (1 - .15 * v), 0, 1))((1 - smooth(.015, .075, np.abs(noise(X * 7, Y * 7, Z * 7) + .5 * noise(X * 17, Y * 17, Z * 17))))[..., None], smooth(-.2, .5, fbm(X * 5, Y * 5, Z * 5) + .5 * Y)[..., None]); O = V3(-.2, .36, 0); RR = V3(.38, .46, .43)
    T.ell(O, RR, c=sac, pat='wet', k=.05, disp=lambda X, Y, Z: .01 * fbm(X * 6, Y * 6, Z * 6)); tone = lambda q: np.clip(q * [.56, .23, .21], 0, 1); on = lambda la, lo, k=1.: O + RR * V3(-np.cos(la) * np.cos(lo), np.sin(la), np.cos(la) * np.sin(lo)) * k
    for i, (la, lo, s) in enumerate(((.1, 1.15, 1.35), (.65, .9, 1.15), (-.4, .75, 1.2), (.15, -1.1, 1.35), (.7, -.8, 1.15), (.2, .15, 1.3), (-.35, -.5, 1.2))): q = on(la, lo, .965); n = unit((q - O) / RR ** 2); bodyface(T, i, q, n, s, .075, tone=tone, roll=.3 * np.sin(i * 2)); hand_open(T, on(la - .32, lo - .3, .955), unit(np.cross(n, (0, 0, 1)) + .4 * np.cross(n, (0, 1, 0))), -n, 1.2, sac, .1, 1.2, 0xa0463c, 1, pat='wet', seed=i) if i in (0, 2, 3) else None
    [veins(T, lambda la, lo: on(la, (.5 + abs(lo)) * s, 1.004), 11, 4 + s, .0125, 0x1c060c) for s in (1, -1)]
    T.ell((.0, .43, 0), (.17, .14, .2), c=ch, pat='chitin', k=.005, soft=False, disp=lambda X, Y, Z: .005 * fbm(X * 14, Y * 14, Z * 14)); T.line([on(1.0 + .1 * i, 0, 1.01) for i in range(5)], .02, c=ch, pat='chitin', k=.01)
    # the other six legs
    for i in range(3):
        for s in (1, -1): a = .35 - .75 * i; o = V3(.03 - .05 * i, .25 - .06 * i, .16 * s); d = V3(np.cos(a) * .55, 0, s); T.line(spline([o, o + d * .2 + (0, .17, 0), o + d * .4 + (0, .05, 0), o + d * .47 + (0, -.24 - .05 * i, 0), o + d * .52 + (.02, -.5 - .06 * i, 0)], 18), [.034 - .0017 * j for j in range(18)], c=ch, pat='chitin', k=.008, disp=lambda X, Y, Z: .003 * np.sin(Y * 90))
    # a little head, all beak, under a crown of thorns
    H.ell((.0, .08, 0), (.1, .075, .085), c=ch, pat='chitin', k=.01).cap((.03, .06, 0), (.13, .02, 0), .06, .04, c=meat(0x74302a, 1), pat='wet', k=.02); [H.line([(.12, .035, .035 * s), (.2, .03, .038 * s), (.245, -.0, .02 * s)], [.022, .018, .004], c=ch, pat='chitin', k=.004) for s in (1, -1)]; H.cap((.13, .02, 0), (.25, -.03, 0), .017, .006, c=0xb0a07a, pat='bone', k=.004)
    for i in range(7): H.cap((.15 + .013 * i, .025 - .006 * i, 0), (.145 + .013 * i, .045 - .006 * i, .012 * (-1) ** i), .005, .0008, c=0xb0a07a, pat='bone', k=.001)
    for s in (1, -1): ember(B, 'eye', 'head', (.075, .105, .05 * s), .0085, 0xffb45a, .07)
    H.line([V3(np.cos(a) * .088 - .005, .125 + .012 * np.sin(a * 4), np.sin(a) * .08) for a in np.linspace(0, 12.56, 60)], .008, c=0x3a261a, pat='wood', k=.002); [H.cap(V3(np.cos(a) * .09, .128, np.sin(a) * .08), V3(np.cos(a) * .125, .15 + .02 * (i % 2), np.sin(a) * .115), .006, .0008, c=0x3a261a, pat='wood', k=.002) for i, a in enumerate(np.arange(16) / 16 * 6.283)]
    stole(B, 0x33201a, 0xa08040, -.34, 'cross', .07, .17, .09, .036); coat_rag(B, HABIT, -.3); monstrance(T, (.185, .27, 0), (1, .1, 0), .125, 0xa08040, .0072); B.weapon = 'none'; return B


FOES = {f.__name__: f for f in (flesh_maggot, flesh_fly, flesh_mantis, flesh_beetle, flesh_mass, flesh_half, flesh_throats, flesh_hands, flesh_twins, flesh_tick)}
