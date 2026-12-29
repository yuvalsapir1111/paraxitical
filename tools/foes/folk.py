"""PARAXITICAL: the people of the great ones' films (tools/film/falls): who they were before. Never packed into the game: OUT=<the film's copy>/assets/models node tools/blender/pack.mjs"""
from bits import *
from people import torso, pelvis, arms, legs
from mother import ghook, bony_arm
from people import hair, brows, stubble, hood, mantle, beard, rope, collar

LINEN, HABIT, GOLD, RED = 0xb3a88f, 0x3a2c22, 0x9c7a3c, 0x5f1a16


def hide(B, n, joint='head'): B.opts.setdefault('attach', {})[n] = [joint, [0, 0, 0]]; return B.p(n)


def seeing(H, iris=0x4a3a28, white=0xc9c0ae, x=.1035, r=.0148, z=.042, y=.124):
    """living eyes: white, iris, pupil, a wet light in them"""
    for s in (1, -1): H.ell((x, y, z * s), r, c=white, pat='wet', k=.0012).ell((x + r * .8, y - .0005, z * s * .985), (r * .3, r * .5, r * .5), c=iris, pat='wet', k=.0006).ell((x + r * .98, y - .0005, z * s * .982), (r * .16, r * .25, r * .25), c=0x060405, pat='wet', k=.0004)


def young(B, c, iris):
    """a young woman's face: nothing carved into it yet"""
    H = B.p('head'); sk = skinc(c, 3); K = dict(c=sk, pat='skin'); dk = mix(c, 0x2c1712, .7); rd = mix(c, 0xa04234, .6); lip = mix(c, 0x8a3430, .7); LP = []
    H.ell((-.012, .147, 0), (.108, .113, .091), k=.03, **K).ell((.042, .1, 0), (.064, .086, .066), k=.045, **K).cap((-.03, .06, 0), (-.05, -.02, 0), .05, .044, k=.035, **K).ell((.088, .012, 0), (.0155, .0145, .018), k=.022, **K).cap((.093, .154, -.028), (.093, .154, .028), .0115, k=.03, **K)
    for s in (1, -1):
        H.line([(-.012, .078, .06 * s), (.02, .036, .047 * s), (.083, .009, .013 * s)], [.02, .019, .016], k=.036, **K).ell((.077, .09, .048 * s), (.027, .021, .024), k=.032, **K).sub('ell', at=(.124, .124, .0395 * s), r=(.021, .0145, .0215), k=.015)
        H.line([(.1035, .1225, .0175 * s), (.1135, .1335, .029 * s), (.1135, .1355, .042 * s), (.0985, .1285, .0605 * s)], [.003, .0046, .0048, .003], k=.003, c=mix(c, dk, .15), pat='skin').line([(.1055, .1205, .0195 * s), (.1165, .1305, .03 * s), (.1165, .1322, .043 * s), (.1, .1258, .062 * s)], [.0012, .0022, .0024, .0012], k=.001, c=0x140c0a, pat='hair')
        H.line([(.104, .1185, .019 * s), (.1125, .1115, .031 * s), (.111, .1105, .046 * s), (.097, .118, .061 * s)], [.0025, .0036, .0036, .0025], k=.004, c=mix(c, dk, .18), pat='skin'); H.ell((.1135, .0835, .0088 * s), (.0085, .0062, .0062), k=.006, **K)
        H.line([(.0985, .0572, 0), (.0975, .0578, .007 * s), (.0905, .0528, .0205 * s)], [.0052, .0052, .002], k=.006, **K).line([(.098, .0462, 0), (.0955, .0468, .009 * s), (.0895, .0515, .0195 * s)], [.0062, .0056, .002], k=.006, **K)
        LP.append(s)
        H.tint((.1, .085, .048 * s), (.04, .032, .034), rd, .5).tint((.108, .121, .04 * s), (.03, .022, .03), mix(c, 0x3a2028, .6), .5)
        H.line([(.104, .1505, .015 * s), (.1075, .1565, .034 * s), (.094, .1535, .062 * s)], [.0022, .003, .0012], c=0x33221a, pat='hair', k=.004)
    H.line([(.098, .143, 0), (.112, .108, 0), (.1215, .0905, 0)], [.0076, .0074, .009], k=.013, **K).ell((.072, .052, 0), (.023, .024, .03), k=.02, **K); H.tint((.125, .088, 0), (.02, .02, .02), rd, .4); seeing(H, iris, 0xd2cabb, .0985, .0152, .0395, .1225)
    for s in LP: H.tint((.106, .0565, .005 * s), (.012, .0052, .0075), lip, .75).tint((.1, .054, .014 * s), (.012, .0036, .0085), lip, .7).tint((.105, .0462, .005 * s), (.012, .006, .011), lip, .75).line([(.1035, .0518, 0), (.1005, .052, .009 * s), (.0935, .0525, .02 * s)], [.0016, .0014, .0009], c=0x2a0f0c, pat='skin', k=.001)
    return H


def film_maiden():
    """the first daughter's host: a young woman in a linen shift, barefoot, irons on her wrists. `hair` hangs, `drift` is the same hair under water; the four hook arms start folded away in her back"""
    B = Body(skin=0xc4a48c, scale=.94, eyes=0, chest=[.112, .165, .148], belly=[.092, .14, .112], pelvis=[.12, .11, .15], sw=.165, hw=.082, arm=[.048, .037, .038, .028], leg=[.084, .06, .058, .04], hand=1.12, neck=.037, head=1.04)
    torso(B); pelvis(B); arms(B); legs(B); young(B, 0xc4a48c, 0x4c5a44); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head')
    lc = lambda X, Y, Z: clothc(LINEN, 4)(X, Y, Z) * (.78 + .26 * smooth(-.3, .4, noise(X * 12, Y * 5, Z * 12)))[..., None]
    rc = habit(B, lc, -.8, .3, 71, .12, 11, .05, top=.462, hem=.42); rope(B, 0x6f5d42, r=.142); T.line([(.045 + .1 * np.cos(a), .462 - .035 * np.cos(a), .112 * np.sin(a)) for a in np.linspace(-3.1, 3.1, 25)], .0085, c=lc, pat='cloth', k=.006)
    for f in ('faN', 'faF'): shackle(B.p(f), -B.sp['fa'] + .035, .034, seed=3)
    # the hair: parted, dark, to the waist; and the same hair with no weight on it
    rs = rnd(4); c = 0x20140e; o = V3(-.012, .147, 0)
    H.fn((-.16, .04, -.13), (.13, .3, .13), lambda X, Y, Z: people._hell(X, Y, Z) - .003, k=.004, c=c, pat='hair', disp=lambda X, Y, Z: .0035 * np.sin(np.arctan2(Z, X + .02) * 40 + 7 * noise(X * 14, Y * 14, Z * 14)), clip=lambda X, Y, Z: (.135 + .98 * np.maximum(X + .01, 0) - np.where(X < -.02, .06, 0)) - Y)
    dn, up = [], []
    for i in range(130):
        an = np.radians(52 + 256 * (i * 47 % 130 + .5 * rs.rand()) / 130); d = V3(np.cos(an), 0, np.sin(an)); fr = max(0, np.cos(an)); l = (.36 + .22 * rs.rand()); w = .02 * rs.randn(); a, b = o + [d[0] * .055, .1, d[2] * .05], o + [d[0] * .112, .035, d[2] * .102]
        dn.append([a, b, o + [d[0] * .122, -.08, d[2] * .116], o + [d[0] * .132 - .012, -.2, d[2] * .15 + w], o + [d[0] * .17 + .03 * fr, -.2 - l * .5, d[2] * .16 + w * 1.4], o + [d[0] * .165 + .03 * fr, -.2 - l, d[2] * .145 + w * .6]])
        u = .5 + .5 * rs.rand(); s1, s2 = .06 * rs.randn(), .09 * rs.randn(); up.append([a, b, o + [d[0] * .16, .06 + .05 * u, d[2] * .16], o + [d[0] * .22 - .04 + s1, .15 + .12 * u, d[2] * .23 + s2], o + [d[0] * .25 - .09 + s2, .25 + .2 * u, d[2] * .26 - s1], o + [d[0] * .2 - .16 + s1 * 2, .33 + .3 * u, d[2] * .2 + s2 * 1.6]])
    for z, w in ((.02, .06), (-.02, -.06), (.03, .075), (-.03, -.075)): dn.append([(.04, .262, z * .3), (.1, .222, z * 1.2), (.115, .16, w), (.104, .07, w * 1.32), (.1, -.04, w * 1.45), (.125, -.2, w * 1.5)])
    locks(hide(B, 'hair'), dn, c, .0076, .0025, 4); locks(hide(B, 'drift'), up, c, .0076, .0025, 5)
    # what grows out of her
    m = metalc(IRON, .5, 3); sk = 0xa9a199
    for nm, s, el, wr, R in (('xaN', 1, (-.2, .4, .3), (.16, .3, .62), .1), ('xaF', -1, (-.2, .43, .3), (.12, .36, .64), .1), ('xbN', 1, (-.27, .06, .4), (.02, -.24, .6), .088), ('xbF', -1, (-.27, .08, .4), (.05, -.2, .6), .088)):
        X = B.p(nm); e, w = V3(el[0], el[1], el[2] * s), V3(wr[0], wr[1], wr[2] * s); cz = marbled(sk, 9 + s, 0x5e2a28, .5); X.ell((.01, 0, 0), (.055, .06, .055), k=.03, c=cz, pat='wet'); bony_arm(X, (0, 0, 0), e, .041, .031, cz); bony_arm(X, e, w, .034, .023, cz); f = unit(w - e); X.cap(w - f * .015, w + f * .03, .026, .02, c=m, pat='metal', k=.003)
        ghook(X, w + f * .02, f + V3(.1, -.35, 0), (.35, -1, -.35 * s), R, .0155, metalc(IRON, .35, 5), shank=1., turn=3.5); B.opts['attach'][nm] = ['torso', [-.085, .42 if nm[1] == 'a' else .3, .085 * s]]
    B.opts['face'] = .72; B.res = dict(head=.0038, hair=.0048, drift=.0048); B.weapon = 'none'; return B


def film_monk():
    """the second son's host: the thinnest of the brothers, a tonsure, a habit too big for him, beads"""
    B = Body(skin=0xbd9f88, scale=.98, eyes=0, chest=[.12, .15, .165], belly=[.088, .125, .11], sw=.175, arm=[.05, .036, .04, .029], leg=[.07, .05, .05, .036], hand=1.35, neck=.038, head=1.06)
    nude2(B, skinc(0xbd9f88, 2), near='open', far='open', gaunt=True); head(B, jaw=.78, nose=1.15, brow=1., cheek=1.35, age=.25, gaunt=1.9, lips=.7, red=.8, seed=6); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); seeing(H, 0x5a4630)
    habit(B, HABIT, -.82, .34, 81, .09, 12, .055, hem=.5); rope(B, 0x9a8a68, r=.145); collar(B, HABIT, R=.082, r=.03); T.line([(-.09, .5, .12), (-.165, .44, .065), (-.18, .38, 0), (-.165, .44, -.065), (-.09, .5, -.12)], [.036, .046, .052, .046, .036], c=clothc(HABIT, 1), pat='cloth', k=.02, rough=(.007, 18))
    hair(H, 0x4a3524, 'tonsure', seed=2); stubble(H, 0x55402e); [brows(H, 0x3f2c1e, s) for s in (1, -1)]
    rosary(T, [(.06, .5, .1), (.15, .4, .08), (.17, .26, .03), (.172, .22, 0), (.17, .26, -.03), (.15, .4, -.08), (.06, .5, -.1)], r=.0105, n=30, tail=[(.175, .2, 0), (.185, .06, 0)], s=.075)
    B.opts['face'] = .5; B.res = dict(head=.0045); B.weapon = 'none'; return B


def _brother(skin, seed, cowl, **f):
    B = Body(skin=skin, scale=1. + .02 * (seed % 3), eyes=0, chest=[.14, .16, .185], belly=[.14, .145, .155], sw=.19, arm=[.058, .044, .047, .034], hand=1.25); nude2(B, skinc(skin, seed), near='grip', far='open'); head(B, seed=seed, **f); H = B.p('head'); seeing(H, [0x4a3a28, 0x3a4a4c, 0x5a4630][seed % 3]); c = [HABIT, 0x2e2520, 0x44342a][seed % 3]
    habit(B, c, -.8, .35, 90 + seed, .06, 11, .05, hem=.5); rope(B, 0x8f7f5c, r=.19); mantle(B, clothc(mix_i(c, .85), 3), (.16, .215), (.515, .4), .02, seed=seed, n=7)
    if cowl: hood(hide(B, 'hat'), c, deep=-.005, seed=seed)
    else: hair(H, [0x55463a, 0x8a8074, 0x2d221a][seed % 3], 'tonsure', seed=seed); collar(B, c, R=.088, r=.03)
    F, l, h = B.p('faN'), B.sp['fa'], B.sp['hand']; o = V3(.02, -l - .06 * h, 0); q = F  # a candle, held straight up when the forearm lies level
    F.cap(o - V3(.03, 0, 0), o + V3(.15, 0, 0), .017, .0155, c=lambda X, Y, Z: rgb(C['wax']) * (.8 + .2 * noise(X * 30, Y * 14, Z * 30))[..., None], pat='none', k=.003); light(B, 'flame', 'faN', 1.7).cap(o + V3(.158, 0, 0), o + V3(.205, 0, 0), .009, .0008, c=0xffc46a, k=.001); glow(B, 'faN', o + V3(.18, 0, 0), 0xff8a30, .2)
    B.opts['face'] = .45; B.weapon = 'none'; return B
def mix_i(c, k): return int((c >> 16) * k) << 16 | int((c >> 8 & 255) * k) << 8 | int((c & 255) * k)
def film_brotherA(): return _brother(0xb08c74, 1, False, jaw=1.1, nose=1.2, brow=1.2, age=.8, gaunt=.5)
def film_brotherB(): return _brother(0xa98a72, 2, True, jaw=.95, nose=1.3, brow=1.3, age=.6, gaunt=1.1)


def upcross(P, at, n, s, c, **o): return flatcross(P, at, n, s, c, inverted=False, **o)
def film_pope():
    """the third child's host: the Pope. White and gold, a triple crown, every cross still the right way up. `tiara` comes off"""
    B = Body(skin=0xc2a18a, scale=1.03, eyes=0, chest=[.15, .175, .2], belly=[.15, .155, .17], hand=1.3, neck=.048); nude(B, jaw=.95, nose=1.3, brow=1.25, cheek=1.1, age=1, gaunt=1., red=1); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'); seeing(H, 0x46585c); go = blotch(GOLD, 0x5a3f18, 14); W = 0xc0b69e
    habit(B, W, -.84, .37, 101, .02, 12, .05, hem=.35); rope(B, 0xa08a50, r=.195)
    # the stole and the cope: red wool, a broad gold band down both edges, gold crosses standing up
    st = stole(B, 0x7a2018, GOLD, -.5, 'cross', .08, .235, .08, .042)
    edge = lambda u: np.minimum(u, 1 - u)
    def cc(t, u, X, Y, Z, c): e = edge(u); b = e < .06; ln = (np.abs(e - .06) < .006) | (e < .006) | (t > .965); return np.where(ln[:, None], rgb(GOLD) * .95, np.where((b & (np.sin(t * 150) * np.cos(e / .06 * 6.28) > .1))[:, None], rgb(GOLD) * .8, np.where(b[:, None], rgb(0x4a120f), c * (1 - .3 * smooth(.6, 1, t))[:, None])))
    B.x('torso', drape(.485, -.93, .17, .45, RED, n=12, amp=.06, seed=108, rag=.012, arc=(.72, 2 * np.pi - .72), train=.24, col=cc, pats=lambda t, u: np.where((edge(u) < .06) | (t > .965), PAT['gold'], PAT['cloth']), seg=340, rows=80, th=.012, sx=.95, sz=1.36, bell=.66, cx=-.03))
    T.line([(.09, .5, .15), (-.05, .52, .175), (-.16, .47, .1), (-.185, .44, 0), (-.16, .47, -.1), (-.05, .52, -.175), (.09, .5, -.15)], [.03, .042, .05, .055, .05, .042, .03], c=clothc(RED, 4), pat='cloth', k=.03, rough=(.008, 14))
    T.box((.19, .4, 0), (.012, .045, .062), e=.012, c=go, pat='gold', k=.003); T.ell((.205, .4, 0), (.012, .022, .022), c=0x7a1410, pat='wet', k=.002); T.line([(.05, .5, .1), (.17, .34, .05), (.195, .2, 0), (.17, .34, -.05), (.05, .5, -.1)], .006, c=go, pat='gold', k=.002); upcross(T, (.215, .15, 0), (1, .1, 0), .1, GOLD)
    beard(H, 0xb9b2a4, .1, seed=4); [brows(H, 0xb0a89a, s) for s in (1, -1)]; H.fn((-.15, .1, -.13), (.13, .29, .13), lambda X, Y, Z: people._hell(X, Y, Z) - .002, k=.004, c=0xa9a294, pat='hair', clip=lambda X, Y, Z: (.125 + 1.2 * np.maximum(X + .02, 0) - np.where(X < -.03, .05, 0)) - Y)
    # the crown of three crowns
    M = hide(B, 'tiara'); wc = blotch(0xcfc5ac, 0x9a8d70, 12); pr = lambda Y: .128 + .02 * np.sin(np.clip((Y - .2) / .36, 0, 1) * np.pi) - .11 * np.clip((Y - .36) / .22, 0, 1) ** 1.8
    M.fn((-.19, .17, -.18), (.18, .6, .18), lambda X, Y, Z: np.maximum(np.hypot(X + .012, Z * 1.05) - pr(Y), np.maximum(.185 - Y, Y - .575)) * .8, c=wc, pat='cloth', k=.003)
    for y, n in ((.215, 10), (.335, 9), (.45, 8)):
        r = pr(y) + .006; M.tor((-.012, y, 0), r, .0085, w=.017, c=go, pat='gold', k=.002, soft=False)
        for i in range(n): a = i / n * 2 * np.pi; q = V3(-.012 + np.cos(a) * r, y + .01, np.sin(a) * r / 1.05); M.cap(q, q + V3(np.cos(a) * .012, .05, np.sin(a) * .012), .013, .003, c=go, pat='gold', k=.004).ell(q + V3(np.cos(a) * .013, .058, np.sin(a) * .013), .0075, c=go, pat='gold', k=.002).ell(q + V3(np.cos(a) * .008, -.01, np.sin(a) * .008), .0075, c=[0x7a1410, 0x24406a][i % 2], pat='wet', k=.001)
    M.ell((-.012, .59, 0), .022, c=go, pat='gold', k=.003); upcross(M, (-.012, .655, 0), (1, 0, 0), .1, GOLD, w=.14)
    # the ferula: a tall staff with the cross the right way up
    h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0); d = unit((1, .06, 0)); F.cap(o - d * .92, o + d * .72, .0135, c=go, pat='gold', k=.003); [F.ell(o + d * t, .022, c=go, pat='gold', k=.003) for t in (.18, .7, -.2)]; e = o + d * .92
    F.cap(o + d * .72, e + d * .12, .0135, c=go, pat='gold', k=.002).cap(e + V3(0, 0, .12), e - V3(0, 0, .12), .0125, c=go, pat='gold', k=.002); [F.ell(e + q, .0215, c=go, pat='gold', k=.003) for q in (d * .12, V3(0, 0, .12), V3(0, 0, -.12))]
    B.p('faN').tor((.03, -B.sp['fa'] - .085 * h, .012), .0145, .004, c=go, pat='gold', k=.001); B.opts['face'] = .5; B.res = dict(head=.0045); B.weapon = 'none'; return B


FOLK = {f.__name__: f for f in (film_maiden, film_monk, film_brotherA, film_brotherB, film_pope)}
