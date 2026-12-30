"""PARAXITICAL, The Cursed Reliquary: bought armour (shells over the plain host), weapons, and things lying about the arena."""
import numpy as np
from people import *
from people import _hell
from cast import host, cross, chain, fur, candle, chit
from kit import Sculpt, rgb, mix, noise, fbm, smooth, loft


def pieces():
    """every GEAR piece (js/game/data.js) as {id: Body of parts}"""
    B = host(); sp = B.sp; out = {}
    def new(i): G = Body(**{k: v for k, v in sp.items()}); out[i] = G; return G
    def jacket(i, c, pat, puff, disp, ln, sl, m=None, n=7, amp=.012, rag=.015):
        G = new(i); col = m or clothc(c, 2); coat(B, c, pat, puff, disp, sleeves=sl, top=.49, col=col, to=G); r = sp['pelvis'][2] + puff; skirt(G, .06, ln, r + .012, r + .075, col, pat, n=n, amp=amp, rag=rag, slit=.14, seed=len(out)); return G
    jacket('gambeson', 0x8d7c60, 'quilt', .034, quilted(.007), -.28, .85); collar(out['gambeson'], 0x8d7c60, 'quilt', .5, .09, .034); rivets(out['gambeson'].p('torso'), [(.21 - .02 * abs(i - 2.5) ** 1.3 * .4, .1 + .055 * i, .004) for i in range(6)], .009, C['leather'])
    m = metalc(0x747574, .25); G = jacket('hauberk', 0, 'mail', .028, creases(.004, 18), -.36, .6, m); collar(G, m, 'mail', .505, .095, .034)
    m = metalc(0x5f605f, .4); G = jacket('barbedMail', 0, 'mail', .03, creases(.004, 18), -.34, .6, m); collar(G, m, 'mail', .505, .095, .032); rs = np.random.RandomState(2)
    for i in range(44): a = i * 2.4; y = .05 + .36 * ((i * .137) % 1); r = .185 + .025 * np.sin(y * 8); d = np.array([np.cos(a), .25, np.sin(a) * 1.14]); p = np.array([np.cos(a) * r, y, np.sin(a) * r * 1.14]); G.p('torso').line([p * [.94, 1, .94], p + d * .035, p + d * .055 + [0, .02, 0]], [.009, .006, .001], c=metalc(0x8a6a5a, .6), pat='metal', k=.003)
    m = metalc(0x5a5b5b, .3); G = jacket('templarPlate', 0, 'mail', .024, creases(.004, 18), -.33, .6, m); T = G.p('torso'); cr = cross(0x8a8a86, 0x7a2019, .03); plate(T, snapshot(B.p('torso')), .044, lambda x, y, z: cr(x, y, z), above=.05, below=.44, rust=.2); T.cap((.225, .09, 0), (.215, .4, 0), .01, c=cr, pat='metal', k=.025)
    T.tor((0, .435, 0), .13, .008, s=1.25, c=metalc(0x9a9a94, .1), pat='metal', k=.003); rivets(T, [(np.cos(a) * .19, .07, np.sin(a) * .215) for a in np.arange(-1.3, 1.4, .3)]); straps(T, .125)
    for i in range(4): G.p('pelvis').fn((-.35, -.3, -.35), (.35, .1, .35), lambda X, Y, Z, i=i: np.maximum(np.abs(np.hypot(X, Z * .93) - .205 - .013 * i - .16 * (.05 - .058 * i - Y)) - .006, np.abs(Y - .035 + .058 * i) - .036) * .85, c=metalc(0x8a8a86, .3, i), pat='metal', k=.002, soft=False)
    pauldrons(B, 0x9a9a96, 3, .135, parts=G); greatly(G)
    # heads
    G = new('leatherCap'); H = G.p('head'); l = blotch(0x6a472e, 0x3f2a1c, 14); H.fn((-.17, .1, -.14), (.15, .33, .14), lambda X, Y, Z: _hell(X, Y, Z) - .02, c=l, pat='leather', k=.004, above=.165, soft=False, rough=(.003, 26)); H.tor((-.012, .168, 0), .139, .008, w=.01, s=.89, c=mix(0x6a472e, 0, .4), pat='leather', k=.003)
    for a in (0, 1.05, 2.1): H.cap((-.012 + np.cos(a) * .13, .2, np.sin(a) * .115), (-.012, .292, 0), .006, c=C['leatherD'], pat='leather', k=.006).cap((-.012 - np.cos(a) * .13, .2, -np.sin(a) * .115), (-.012, .292, 0), .006, c=C['leatherD'], pat='leather', k=.006)
    for s in (1, -1): H.line([(-.02, .17, .118 * s), (-.0, .09, .108 * s), (.05, .01, .075 * s)], [.024, .02, .009], c=l, pat='leather', k=.006, flat=(2, .5))
    G = new('sallet'); H = G.p('head'); m = metalc(0x93938e, .25); H.fn((-.3, .02, -.17), (.17, .34, .17), lambda X, Y, Z: _hell(X * (1 - .28 * smooth(.02, -.2, X)), Y + .05 * smooth(-.05, -.25, X), Z) - .026, c=m, pat='metal', k=.004, clip=lambda X, Y, Z: (.105 + .1 * np.maximum(X, 0) - .06 * smooth(-.02, -.2, X)) - Y, soft=False)
    H.fn((-.05, .04, -.16), (.2, .24, .16), lambda X, Y, Z: _hell(X * .93, Y, Z) - .034, c=m, pat='metal', k=.003, clip=lambda X, Y, Z: np.maximum(np.maximum(.0 - X, np.abs(Y - .128) - .062), .0) , soft=False); H.sub('box', at=(.12, .139, 0), h=(.09, .0065, .105), c=0x050403, k=.002, e=.003).cap((.13, .27, 0), (-.17, .24, 0), .009, c=metalc(0x9a9a94, .1), pat='metal', k=.025); rivets(H, [(.0, .13, .135 * s) for s in (1, -1)], .013)
    G = new('greatHelm'); greathelm(G.p('head'), 0x8a8a86)
    G = new('thornCrown'); H = G.p('head'); rs = np.random.RandomState(5)
    for b in range(3):
        q = [(-.012 + np.cos(a) * (.121 + .008 * np.sin(a * 5 + b * 2)), .212 + .011 * np.sin(a * 4 + b * 2.1), np.sin(a) * (.106 + .008 * np.sin(a * 5 + b * 2))) for a in np.linspace(0, 6.283, 29)]; H.line(q, .0075, c=blotch(0x5a4330, 0x33251a, 30), pat='wood', k=.002, rough=(.002, 60))
        for i in range(b, 28, 2): p = np.array(q[i]); d = np.array([p[0] + .012, rs.randn() * .05, p[2]]); d /= np.linalg.norm(d); H.cap(p, p + d * (.028 + .02 * rs.rand()), .005, .0006, c=0x8a7355, pat='wood', k=.003)
    for z, l in ((.045, .05), (-.02, .075), (-.06, .04), (.015, .03)): H.line([(.106 - 5 * z * z, .2, z), (.112 - 5 * z * z, .18, z), (.112 - 5 * z * z, .2 - l, z * 1.05)], [.003, .0036, .0045], c=0x6a1410, pat='wet', k=.002)
    # shoulders
    G = new('paddedPauldrons'); q = clothc(0x7d6b50, 1)
    for u, _, s in ARMS:
        for i in range(3): G.p(u).ell((0, -.008 - .045 * i, .014 * s), (.142 - .008 * i, .082, .14 - .008 * i), c=q if i % 2 == 0 else clothc(0x5f4f3c), pat='quilt', k=.004, above=-.055 - .045 * i, soft=False, disp=lambda X, Y, Z: .005 * np.abs(np.sin(np.arctan2(Z, X) * 7)))
    G = new('ironPauldrons'); pauldrons(B, 0x74746f, 4, .148, .5, parts=G)
    G = new('spikedPauldrons'); pauldrons(B, 0x55544f, 3, .15, .4, parts=G)
    for u, _, s in ARMS:
        for a, b in ((0, .5), (.8, .75), (-.8, .75), (0, 1.15)): d = np.array([np.sin(a) * np.sin(b), np.cos(b), np.cos(a) * np.sin(b) * s]); G.p(u).cap(d * [.12, .05, .12], d * [.27, .23, .27], .024, .0015, c=blotch(C['bone'], 0x7a6a50, 20), pat='bone', k=.005)
    G = new('bannerPauldron'); pauldrons(B, 0x74746f, 3, .145, .4, parts=G); T = G.p('torso'); T.cap((-.235, -.08, -.06), (-.25, 1.02, -.08), .014, c=blotch(C['wood'], 0x3a2a1e), pat='wood', k=.003).ell((-.25, 1.05, -.08), (.018, .035, .018), c=C['gold'], pat='gold', k=.004).cap((-.25, .95, -.1), (-.25, .95, .3), .009, c=C['wood'], pat='wood', k=.003).tor((-.02, .3, 0), .215, .009, w=.012, rot=(.35, 0, .3), c=C['leatherD'], pat='leather', k=.003)
    R = []; 
    for i in range(12): t = i / 11; U = np.linspace(0, 1, 15); R.append(np.stack([-.25 + .02 * np.sin(U * 6 + t * 5) * t, .95 - (.5 + .05 * noise(U * 9, 0, 2) - .1 * (np.abs(U - .5) < .1)) * t, -.06 + .34 * U], 1))
    G.x('torso', loft(R, lambda X, Y, Z: np.where((((np.abs(Y - .74) < .018) & (np.abs(Z - .11) < .11)) | ((np.abs(Z - .11) < .018) & (np.abs(Y - .72) < .15)))[..., None], rgb(C['gold']), clothc(C['red'])(X, Y, Z)), 'cloth', closed=False, thick=.006))
    # legs and feet
    G = new('breeches'); trousers(B, 0x4d4840, puff=.024, to=G); m = metalc(0x747574, .3); G = new('chausses'); trousers(B, 0, 'mail', .026, col=m, disp=creases(.004, 18), to=G)
    G = new('splintGreaves')
    for _, h, s in LEGS:
        P = G.p(h); r = sp['leg'][2]
        for a in np.arange(-1.3, 1.4, .43): P.cap((np.cos(a) * (r + .02), -.03, np.sin(a) * (r + .024)), (np.cos(a) * (r + .006), -sp['sh'] + .1, np.sin(a) * (r + .004)), .0145, .011, c=blotch(C['bone'], 0x8a7a5a, 16), pat='bone', k=.003, rough=(.003, 40))
        for y in (-.08, -.2, -.31): P.tor((-.0, y, 0), r + .024 + (y + .08) * .05, .006, w=.007, c=C['leather'], pat='leather', k=.002, soft=False)
        P.ell((.045, .005, 0), (.042, .05, .052), c=C['bone'], pat='bone', k=.006)
    y = -sp['sh']; f = sp['foot']; G = new('sandals')
    for _, h, s in LEGS:
        P = G.p(h); P.box((.045, y - .062, .004 * s), (.12, .008, .054), e=.007, c=C['leather'], pat='leather', k=.003)
        for i in range(3): P.tor((.09 - .035 * i, y - .034, .004 * s), .05, .006, w=.006, rot=(0, 0, 1.57 - .2 * i), c=0x7a5438, pat='leather', k=.002)
        for i in range(5): P.tor((-.004, y + .03 + .045 * i, 0), sp['leg'][3] * 1.45 + .004 * i, .006, w=.004, rot=(.1, 0, .22 * (-1) ** i), c=0x7a5438, pat='leather', k=.002)
    def shoe(i, c, h, puff=.02):
        G = new(i)
        for _, n, s in LEGS: G.p(n).shell(snapshot(B.p(n)), puff, c=blotch(c, mix(c, C['mud'], .6), 14), pat='leather', k=.004, below=y + h, soft=False, disp=creases(.004, 40, 14)); G.p(n).tor((-.004, y + h - .004, 0), sp['leg'][3] * 1.6 + .06 * max(0, h - .2), .011, c=mix(c, 0, .3), pat='leather', k=.004)
        return G
    G = shoe('hobnails', 0x4e3525, .19)
    for _, n, s in LEGS: P = G.p(n); P.box((.045, y - .07, .004 * s), (.125, .012, .06), e=.008, c=0x2a1c13, pat='leather', k=.004); rivets(P, [(.045 + np.cos(a) * .118, y - .066, .004 * s + np.sin(a) * .058) for a in np.arange(0, 6.2, .5)], .007, metalc(0x8a8a86))
    G = shoe('runners', 0x634229, .31, .018)
    for _, n, s in LEGS: P = G.p(n); P.cap((-.004, y + .3, 0), (-.004, y + .24, 0), .078, .084, c=blotch(0x7a5436, 0x4a301e), pat='leather', k=.004, above=y + .235, below=y + .31, soft=False); rivets(P, [(.077, y + .27, .0)], .014, C['gold'])
    G = new('sabatons')
    for _, n, s in LEGS:
        P = G.p(n); P.shell(snapshot(B.p(n)), .024, c=metalc(0x747470, .4), pat='metal', k=.004, below=y + .12, soft=False)
        for i in range(5): P.fn((-.1, y - .08, -.1), (.2, y + .06, .1), lambda X, Y, Z, i=i, s=s: np.maximum(np.abs(np.hypot((Y - y + .045) * 1.05, Z - .006 * s) - .066 + .0035 * i + .05 * (X - .03 - .03 * i)) - .004, np.maximum(np.abs(X - .035 - .03 * i) - .02, y - .06 - Y)), c=metalc(0x8a8a86, .3, i), pat='metal', k=.002, soft=False)
        P.tor((-.004, y + .12, 0), .078, .008, c=metalc(0x9a9a94, .1), pat='metal', k=.004)
    more(B, new, shoe)
    return out


def more(B, new, shoe):
    """the second lot (December 30): seven more pieces of armour, and five charms on a cord round the neck"""
    sp = B.sp; brs = metalc(0x8a6a38, .2)
    # a ring of iron with candles burnt down on it
    G = new('candleCrown'); H = G.p('head'); H.tor((-.012, .205, 0), .128, .009, w=.014, s=.9, c=metalc(C['iron'], .5), pat='metal', k=.003)
    for i in range(9): a = i * .698 + .2; x, z = -.012 + np.cos(a) * .132, np.sin(a) * .118; h = (.12, .07, .1, .05, .13, .08, .06, .11, .09)[i]; H.cyl((x, .213, z), .03, .006, e=.004, c=metalc(C['iron'], .5), pat='metal', k=.004); candle(H, x, .212, z, h, .0185, i); H.ell((x, .212 + h + .026, z), (.0085, .02, .0085), c=0xffc46a, k=.004)
    # a plague doctor: hood, brimmed hat, glass eyes and the beak
    G = new('crowMask'); H = G.p('head'); l = blotch(0x3a302a, 0x1a1512, 18); H.fn((-.18, -.03, -.16), (.17, .34, .16), lambda X, Y, Z: _hell(X, Y, Z) - .017, c=l, pat='leather', k=.004, soft=False, above=-.0, rough=(.003, 26))
    H.line([(.07, .1, 0), (.15, .105, 0), (.24, .085, 0), (.32, .04, 0), (.365, -.02, 0)], [.06, .048, .034, .02, .004], c=blotch(0x5a4a38, 0x2e241b, 20), pat='leather', k=.02).line([(.12, .066, 0), (.22, .052, 0), (.31, .012, 0)], .006, c=C['leatherD'], pat='leather', k=.004); rivets(H, [(.15 + .035 * i, .1 - .012 * i, s * (.047 - .009 * i)) for i in range(4) for s in (1, -1)], .006, brs)
    for s in (1, -1): H.tor((.105, .155, .056 * s), .032, .008, rot=(0, -.45 * s, 1.57), c=brs, pat='gold', k=.003).ell((.103, .155, .055 * s), (.012, .029, .029), c=0x7a1a12, pat='wet', k=.002)
    H.cyl((-.012, .232, 0), .235, .007, e=.005, c=blotch(0x2a2420, 0x14110f, 14), pat='leather', k=.006, disp=lambda X, Y, Z: .006 * np.sin(np.arctan2(Z, X) * 3)).cap((-.012, .24, 0), (-.02, .36, 0), .122, .104, c=blotch(0x2a2420, 0x14110f, 14), pat='leather', k=.01, above=.232).tor((-.012, .254, 0), .121, .007, w=.014, c=0x6e1f1a, pat='cloth', k=.003)
    # feathers, laid like slates from the neck to the elbow
    G = new('ravenMantle'); rs = np.random.RandomState(4); fc = lambda: blotch((0x1c1a20, 0x232430, 0x15141a)[rs.randint(3)], 0x0b0a0d, 30)
    def feather(P, p, d, L, w): p = np.array(p, float); d = np.array(d, float); d /= np.linalg.norm(d); P.cap(p, p + d * L * .55, w, w * .85, c=fc(), pat='hair', k=.002, soft=False, flat=(0 if abs(d[0]) < .5 and abs(p[0]) > abs(p[2]) else 2, .3)).cap(p + d * L * .5, p + d * L, w * .8, .002, c=fc(), pat='hair', k=.003)
    T = G.p('torso'); T.shell(snapshot(B.p('torso')), .02, c=0x141216, pat='hair', k=.006, soft=False, above=.33, below=.53)
    for row, (R, y, n, L) in enumerate(((.215, .37, 28, .15), (.215, .42, 28, .13), (.185, .465, 26, .12), (.145, .5, 22, .11), (.1, .53, 16, .09))):
        for i in range(n): a = (i + .5 * (row % 2)) / n * 6.283; feather(T, (np.cos(a) * R * .93, y - .02 * abs(np.sin(a)), np.sin(a) * R * 1.22), (np.cos(a) * .4, -1, np.sin(a) * .5), L, .025)
    for u, _, s in ARMS:
        for row in range(4):
            for i in range(11): a = (i + .5 * (row % 2)) / 11 * 6.283; r = .118 - .008 * row; feather(G.p(u), (np.cos(a) * r, .035 - .052 * row, .012 * s + np.sin(a) * r), (np.cos(a) * .35, -1, np.sin(a) * .35), .14, .024)
    [T.cap((.12, .5, .05 * s), (.2, .455, .02 * s), .014, .01, c=C['bone'], pat='bone', k=.003) for s in (1, -1)]; T.ell((.2, .452, 0), (.03, .026, .026), c=C['bone'], pat='bone', k=.004).cap((.22, .45, 0), (.285, .425, 0), .013, .002, c=0x2a2420, pat='chitin', k=.004)  # a raven's skull holds it shut
    # straps, a ring, and nothing between them and the axe
    G = new('harness'); T = G.p('torso'); l = blotch(0x3a261b, 0x1d130d, 22); base = snapshot(B.p('torso')); red = clothc(C['red'], 2)
    band = lambda X, Y, Z: np.minimum(np.minimum(np.abs(Y - .29 - Z * 1.15), np.abs(Y - .29 + Z * 1.15)) - .032, np.abs(Y - .115) - .03)
    T.shell(base, .03, c=l, pat='leather', k=.003, soft=False, below=.5, above=.03, clip=band); T.shell(base, .034, c=metalc(0x8a8a86, .3), pat='metal', k=.002, soft=False, below=.47, above=.05, clip=lambda X, Y, Z: np.maximum(band(X, Y, Z) + .018, .012 - np.abs((Y * 16) % 1 - .5) * .06))
    T.tor((.205, .29, 0), .05, .012, rot=(0, 0, 1.57), c=metalc(0x9a9a94, .3), pat='metal', k=.004).ell((.215, .29, 0), (.026, .036, .03), c=C['bone'], pat='bone', k=.004); [T.sub('ell', at=(.24, .3, .011 * s), r=(.01, .009, .008), c=0x120c08, k=.002) for s in (1, -1)]
    T.tor((0, .5, 0), .092, .015, w=.024, rot=(0, 0, .18), c=l, pat='leather', k=.004); [T.cap((np.cos(a) * .1, .5 + np.cos(a) * .018, np.sin(a) * .1), (np.cos(a) * .165, .515 + np.cos(a) * .02, np.sin(a) * .165), .013, .001, c=metalc(0x8a8a86, .3), pat='metal', k=.004) for a in np.arange(0, 6.2, .57)]
    r = sp['pelvis'][2]; belt(G, C['leather'], .06, r + .035, True, False, .03); skirt(G, .05, -.3, r + .02, r + .1, lambda X, Y, Z: np.where((np.abs(Z) < .07)[..., None], red(X, Y, Z), l(X, Y, Z)), 'leather', n=11, amp=.02, rag=.05, slit=.0, seed=5); G.p('pelvis').cap((.02, .03, r + .07), (.06, -.2, r + .11), .012, .02, c=blotch(C['wood'], 0x3a291c, 14), pat='wood', k=.004).box((.075, -.25, r + .115), (.05, .055, .006), e=.004, c=metalc(0x8a8a86, .5), pat='metal', k=.003)
    bracers(B, C['leatherD'], parts=G)
    # a wolf, worn from the hips down
    G = new('wolfHide'); q = lambda X, Y, Z: rgb(0x6e5f4c) * (.62 + .5 * noise(X * 40, Y * 9, Z * 40) + .25 * noise(X * 9, Y * 5, Z * 9))[..., None]; trousers(B, 0, 'fur', .032, col=q, disp=lambda X, Y, Z: .009 * noise(X * 45, Y * 12, Z * 45), to=G); rs = np.random.RandomState(9)
    for t, h, s in LEGS:
        for P, L, r0 in ((G.p(t), sp['th'], .118), (G.p(h), sp['sh'] - .1, .092)):
            for i in range(46): a = i * 2.4; y = -.03 - (L - .06) * ((i * .382) % 1); p = np.array([np.cos(a) * r0, y, np.sin(a) * r0]); P.cap(p, p + [np.cos(a) * .02, -.065, np.sin(a) * .02], .014, .002, c=mix(0x7a6a54, 0x2e261e, rs.rand() * .8), pat='fur', k=.004)
    belt(G, C['leatherD'], .06, sp['pelvis'][2] + .04, False, False); P = G.p('pelvis'); fur(G, (-.19, -.1, .0), (.045, .16, .045), 0x4a3f33, 'pelvis', 90, 3, .07); P.ell((.19, .05, 0), (.045, .06, .058), c=0x5a4c3c, pat='fur', k=.01).cap((.21, .035, 0), (.265, .0, 0), .034, .017, c=0x4a3f33, pat='fur', k=.012); [P.cap((.185, .09, .04 * s), (.18, .135, .05 * s), .018, .003, c=0x3a3026, pat='fur', k=.006).ell((.232, .055, .024 * s), .007, c=0xd8a030, pat='wet', k=.002) for s in (1, -1)]
    # plate from the belt to the ankle, and the Order's cross before it
    G = new('templarCuisses'); m = metalc(0x9a9a96, .22); trousers(B, 0, 'mail', .024, col=metalc(0x5a5b5b, .3), disp=creases(.004, 18), to=G); greaves(B, 0xa2a29c, parts=G)
    for t, h, s in LEGS:
        P = G.p(t); plate(P, snapshot(B.p(t)), .042, m, above=-.36, below=-.03, clip=lambda X, Y, Z: -.05 - X); P.cap((.11, -.06, 0), (.095, -.34, 0), .009, c=metalc(0xb0b0aa, .1), pat='metal', k=.02); [P.tor((0, y, 0), .128 + .05 * (y + .2), .006, w=.007, c=C['leatherD'], pat='leather', k=.002) for y in (-.12, -.28)]
        rivets(P, [(np.cos(a) * .137, -.055, np.sin(a) * .137) for a in np.arange(-1.2, 1.3, .4)], .008, C['gold'])
    for i in range(3): G.p('pelvis').fn((-.35, -.3, -.35), (.35, .1, .35), lambda X, Y, Z, i=i: np.maximum(np.abs(np.hypot(X, Z * .93) - .2 - .014 * i - .16 * (.05 - .055 * i - Y)) - .006, np.abs(Y - .035 + .055 * i) - .034) * .85, c=metalc(0xa2a29c, .25, i), pat='metal', k=.002, soft=False)
    wh, rd = clothc(0xb0a284, 3), clothc(0x7a2019, 2); panel(G, 'pelvis', .235, .04, -.4, .085, .1, lambda X, Y, Z: np.where(((np.abs(Z) < .018) | (np.abs(Y + .13) < .018))[..., None], rd(X, Y, Z), wh(X, Y, Z)), out=.03, rag=.04, seed=6)
    # boots that have stood in it
    G = shoe('butcherBoots', 0x40201a, .33, .026)
    for _, n, s in LEGS:
        P = G.p(n); y = -sp['sh']; P.cap((-.004, y + .32, 0), (-.004, y + .25, 0), .086, .092, c=blotch(0x5a2a20, 0x2a120e), pat='leather', k=.004, above=y + .245, below=y + .33, soft=False); P.ell((.125, y - .035, .004 * s), (.055, .045, .062), c=metalc(0x7a7a74, .6), pat='metal', k=.003, above=y - .07)
        for i in range(9): a = i * 2.4; l = .05 + .02 * (i % 4); P.line([(np.cos(a) * .078, y + .2 - .012 * i, np.sin(a) * .078), (np.cos(a) * .082, y + .2 - .012 * i - l, np.sin(a) * .082)], [.007, .011], c=0x6a0f0c, pat='wet', k=.004)
        for yy in (.06, .14): P.tor((-.004, y + yy, 0), .08, .007, w=.01, c=C['leatherD'], pat='leather', k=.003).box((.085, y + yy, 0), (.007, .015, .014), e=.003, c=brs, pat='gold', k=.002)
    # ---- the charms: worn before the breast, clear of any plate
    def charm(i, c=0x4a3828, r=.0095):
        G = new(i); T = G.p('torso'); [T.line([(-.09, .52, .06 * s), (.03, .55, .1 * s), (.14, .5, .085 * s), (.245, .43, .045 * s), (.302, .365, .004 * s)], r, c=c, pat='leather', k=.003, disp=lambda X, Y, Z: .0015 * np.sin(Y * 420)) for s in (1, -1)]; return T
    x = .308; T = charm('graveNail'); ru = blotch(0x7a4a30, 0x3a2a22, 40); T.cap((x, .355, 0), (x + .012, .19, .01), .017, .002, c=ru, pat='metal', k=.004, rough=(.003, 60)).cyl((x, .362, 0), .036, .009, e=.005, c=ru, pat='metal', k=.004, rough=(.003, 50)).tor((x, .335, 0), .02, .006, c=0x8f7f5c, pat='leather', k=.003)
    G = new('hangedRope'); T = G.p('torso'); ro = lambda X, Y, Z: rgb(0x9a8860) * (.72 + .3 * np.sin(np.arctan2(Z, X) * 40 + Y * 260))[..., None]; tw = lambda X, Y, Z: .003 * np.sin(np.arctan2(Z, X) * 40 + Y * 260)
    T.tor((.03, .5, 0), .125, .019, s=1.08, rot=(0, 0, -.42), c=ro, pat='leather', k=.004, disp=tw); [T.tor((.225, .42 - .021 * i, 0), .026, .012, c=ro, pat='leather', k=.004, disp=tw) for i in range(6)]; T.line([(.225, .43, 0), (.27, .3, .004), (.302, .2, .0), (.298, .1, .012)], .0175, c=ro, pat='leather', k=.004, disp=lambda X, Y, Z: .003 * np.sin(Y * 260 + Z * 200)); [T.cap((.298, .1, .012), (.298 + .012 * np.cos(a), .06, .012 + .014 * np.sin(a)), .006, .002, c=0xa8966c, pat='hair', k=.003) for a in np.arange(0, 6.2, 1.1)]
    T = charm('blackCandle'); bk = lambda X, Y, Z: rgb(0x2a2226) * (.8 + .4 * noise(X * 30, Y * 20, Z * 30))[..., None]; T.cyl((x + .006, .232, 0), .034, .006, e=.004, c=brs, pat='gold', k=.004).tor((x, .345, 0), .017, .005, rot=(0, 0, 1.57), c=brs, pat='gold', k=.003).cyl((x + .006, .275, 0), .0245, .045, e=.006, c=bk, pat='wet', k=.006).ell((x + .006, .338, 0), (.0095, .024, .0095), c=0x7dff8a, k=.003)
    for i in range(6): a = i * 1.05; T.line([(x + .006 + np.cos(a) * .023, .318, np.sin(a) * .023), (x + .006 + np.cos(a) * .029, .29 - .01 * (i % 3), np.sin(a) * .029)], [.006, .009], c=bk, pat='wet', k=.005)
    T = charm('jarredLeech'); gl = lambda X, Y, Z: rgb(0x6f9468) * (.75 + .35 * smooth(.2, .32, Y))[..., None]; T.cap((x + .008, .285, 0), (x + .008, .225, 0), .038, .041, c=gl, pat='wet', k=.004).cyl((x + .008, .33, 0), .026, .012, e=.004, c=C['wood'], pat='wood', k=.003).tor((x + .008, .318, 0), .029, .005, c=0x8f7f5c, pat='leather', k=.002)
    T.line([(x + .03, .205, .024), (x + .05, .235, .01), (x + .047, .265, -.014), (x + .04, .29, .004), (x + .036, .3, .02)], [.006, .013, .0145, .011, .005], c=blotch(0x2a1410, 0x120806, 40), pat='wet', k=.003)
    T = charm('crackedBell'); br = blotch(C['bronze'], 0x46564a, 26); wd = lambda Y: np.interp(Y, [.2, .21, .235, .28, .315, .335, .345], [.066, .066, .052, .042, .035, .022, .004]); ck = lambda Y, Z: smooth(.005, .001, np.abs(Z - .012 * np.sin(Y * 130))) * (Y < .285)
    T.fn((x - .07, .19, -.075), (x + .085, .36, .075), lambda X, Y, Z: np.maximum(np.maximum(np.hypot(X - x - .008, Z) - wd(Y) + .012 * ck(Y, Z) * (X > x), Y - .345), .2 - Y) * .8, c=lambda X, Y, Z: br(X, Y, Z) * (1 - .75 * ck(Y, Z) * (X > x))[..., None], pat='gold', k=.002, soft=False).tor((x + .008, .355, 0), .014, .005, rot=(1.57, 0, 0), c=br, pat='gold', k=.004).ell((x + .008, .188, 0), (.014, .018, .014), c=metalc(C['dark'], .3), pat='metal', k=.004)


def straps(T, z): [T.line([(-.15, .46, z * s), (-.02, .53, z * s), (.12, .47, z * s), (.2, .4, z * s)], .013, c=C['leatherD'], pat='leather', k=.003, flat=(2, 1.7)) for s in (1, -1)]
def greatly(G): rivets(G.p('pelvis'), [(np.cos(a) * (.225 + .012 * i), .04 - .058 * i, np.sin(a) * (.24 + .012 * i)) for i in range(4) for a in (-.9, -.3, .3, .9)], .006)


# ---------------------------------------------------------------- weapons: the grip at the origin, the blade along +x, the edge toward -y
def weapon(k):
    W = Sculpt(); wood = blotch(C['wood'], 0x3a291c, 14); lea = blotch(C['leather'], C['leatherD'], 26); wrap = lambda X, Y, Z: .002 * np.sin(X * 260 + np.arctan2(Z, Y)); st = metalc(0x9d9c97, .22); dk = metalc(C['dark'], .4)
    haft = lambda a, b, r, r2=None: W.cap((a, 0, 0), (b, 0, 0), r, r2 or r, c=wood, pat='wood', k=.003, rough=(.003, 14))
    grip = lambda a, b, r: W.cap((a, 0, 0), (b, 0, 0), r, c=lea, pat='leather', k=.003, disp=wrap, soft=False)
    if k in ('sword', 'longsword', 'rustSword', 'bloodDrinker'):
        L = dict(sword=.74, longsword=.98, rustSword=.7, bloodDrinker=.84)[k]; w = dict(sword=.034, longsword=.036, rustSword=.034, bloodDrinker=.042)[k]; c = dict(sword=st, longsword=metalc(0xaaa9a4, .05), rustSword=metalc(0x8a6a50, .8), bloodDrinker=blotch(0x4a1416, 0x1e0a0b, 16))[k]
        nick = (lambda X: .004 * (noise(X * 60, 0, 1) > .45)) if k != 'longsword' else (lambda X: 0)
        def bl(X, Y, Z): t = np.clip((X - .09) / L, 0, 1); hw = w * (1 - .3 * t) * np.sqrt(np.clip((1 - t) * 9, 0, 1)) - nick(X) + (.007 * np.sin(X * 34) if k == 'bloodDrinker' else 0); return np.maximum(np.abs(Y) * .24 + np.abs(Z) - .24 * np.maximum(hw, .001) + .0008 * (np.abs(Y) < .008), np.maximum(.08 - X, X - .09 - L)) * .95
        W.fn((.06, -.055, -.02), (.1 + L, .055, .02), bl, c=c, pat='metal', k=.001, soft=False)
        if k == 'bloodDrinker': W.line([(.12 + .06 * i, .008 * np.sin(i * 1.7), .0075) for i in range(12)], .003, c=0xb0302a, pat='wet', k=.002).line([(.12 + .06 * i, .008 * np.sin(i * 1.7), -.0075) for i in range(12)], .003, c=0xb0302a, pat='wet', k=.002)
        g = C['gold'] if k == 'longsword' else dk; gp = 'gold' if k == 'longsword' else 'metal'; q = .155 if k == 'longsword' else .115
        W.line([(.105 if k != 'bloodDrinker' else .14, -q, 0), (.085, -q * .5, 0), (.08, 0, 0), (.085, q * .5, 0), (.105 if k != 'bloodDrinker' else .14, q, 0)], [.014, .0125, .016, .0125, .014], c=g, pat=gp, k=.004); a = -.13 if k == 'longsword' else -.085; grip(a, .07, .0185); W.ell((a - .025, 0, 0), (.03, .032, .018), c=g, pat=gp, k=.003).ell((a - .025, 0, 0), (.012, .013, .021), c=0x5a1614 if k != 'rustSword' else C['iron'], pat='wet', k=.002)
    elif k == 'cleaver':
        haft(-.09, .3, .021); grip(-.08, .1, .024); W.fn((.22, -.2, -.02), (.62, .08, .02), lambda X, Y, Z: np.maximum(np.maximum(np.abs(Z) - .0095 * np.clip((Y + .17) / .08, .08, 1), np.maximum(np.abs(X - .43) - .175 - .02 * (Y + .1), np.maximum(-.165 - Y - .006 * noise(X * 40, 0, 0), Y - .045 - .02 * np.sin((X - .3) * 9)))), .02 - np.hypot(X - .555, Y - .01)) * .9, c=metalc(0x8f8a80, .55), pat='metal', k=.002, soft=False); rivets(W, [(.27, 0, .012 * s) for s in (1, -1)], .009)
    elif k in ('pike', 'spear'):
        e = 1.62 if k == 'pike' else 1.28; haft(-.42, e, .0185, .016); grip(-.07, .07, .021); W.cap((e - .06, 0, 0), (e + .06, 0, 0), .024, .014, c=dk, pat='metal', k=.004)
        if k == 'pike': W.cap((e, 0, 0), (e + .36, 0, 0), .024, .001, c=st, pat='metal', k=.004); [W.line([(e - .05, 0, 0), (e - .1, np.cos(a) * .03 - .02, np.sin(a) * .03), (e - .16 - .03 * (i % 2), np.cos(a) * .035 - .07, np.sin(a) * .035)], [.012, .009, .003], c=clothc(C['red'], i), pat='cloth', k=.006) for i, a in enumerate(np.arange(0, 6.2, .8))]
        else: W.fn((e, -.07, -.02), (e + .36, .07, .02), lambda X, Y, Z: np.maximum(np.abs(Y) * .3 + np.abs(Z) - .3 * (.052 * np.sin(np.pi * np.clip((X - e - .02) / .33, 0, 1) ** .6) + .002), np.maximum(e + .02 - X, X - e - .35)) * .95, c=st, pat='metal', k=.004)
    elif k == 'maul':
        haft(-.2, .8, .024); grip(-.12, .12, .029); h = metalc(0x5a5956, .45); W.box((.8, 0, 0), (.095, .155, .092), e=.022, c=h, pat='metal', k=.006, rough=(.006, 14)).box((.8, .15, 0), (.108, .022, .104), e=.012, c=dk, pat='metal', k=.004).box((.8, -.15, 0), (.108, .022, .104), e=.012, c=dk, pat='metal', k=.004).cap((.86, 0, 0), (.95, 0, 0), .026, .004, c=st, pat='metal', k=.01); rivets(W, [(.8 + x, y, .094 * s) for x in (-.06, .06) for y in (-.09, .09) for s in (1, -1)], .012, dk)
    elif k == 'censer':
        haft(-.18, .5, .027); grip(-.1, .1, .031); chain(W, [(.49, 0, 0), (.6, -.012, 0), (.68, -.02, 0)], .026); br = blotch(C['bronze'], 0x46564a, 18); cx, cy = .84, -.03
        W.ell((cx, cy, 0), (.15, .13, .13), c=br, pat='gold', k=.003).tor((cx, cy, 0), .132, .012, rot=(0, 0, 1.57), c=br, pat='gold', k=.004).line([(.68, -.02, 0), (.72, cy, 0)], .02, c=br, pat='gold', k=.01)
        for i in range(10): a = i * .628; [W.sub('ell', at=(cx + s * .062, cy + np.cos(a + s) * .118, np.sin(a + s) * .118), r=(.026, .017, .017), c=0xffa040, k=.003) for s in (1, -1)]
        for i in range(8): a = i * .785; d = np.array([.2, np.cos(a), np.sin(a)]); W.cap(np.array([cx, cy, 0]) + d * .12, np.array([cx, cy, 0]) + d * .185, .015, .001, c=br, pat='gold', k=.005)
    elif k == 'axe':
        haft(-.16, .72, .02, .023); grip(-.09, .09, .023); W.fn((.5, -.27, -.04), (.8, .08, .04), lambda X, Y, Z: np.maximum(np.maximum(np.abs(Z) - np.clip(.026 + (Y + .02) * .12, .0012, .03), np.abs(X - .635 + .05 * np.clip(-Y / .2, 0, 1) ** 2) - .042 - .085 * np.clip(-Y / .2, 0, 1) ** 1.8), np.maximum(-.235 + 1.3 * (X - .6) ** 2 - Y, Y - .055)) * .8, c=lambda X, Y, Z: np.where((Y < -.185)[..., None], st(X, Y, Z) * 1.15, metalc(0x5a5956, .5)(X, Y, Z)), pat='metal', k=.004)
    elif k == 'flail':
        haft(-.12, .4, .021); grip(-.08, .08, .024); W.cap((.36, 0, 0), (.42, 0, 0), .026, c=dk, pat='metal', k=.003); chain(W, [(.43, 0, 0), (.52, -.03, 0), (.6, -.075, 0)], .024); b = np.array([.69, -.12, 0]); W.ell(b, .084, c=metalc(C['iron'], .5), pat='metal', k=.004)
        for i in range(16): a = i * 2.4; t = np.arccos(1 - 2 * (i + .5) / 16); d = np.array([np.sin(t) * np.cos(a), np.cos(t), np.sin(t) * np.sin(a)]); W.cap(b + d * .07, b + d * .135, .017, .001, c=st, pat='metal', k=.004)
    elif k == 'staff':
        W.line([(-.75 + .16 * i, .012 * np.sin(i * 1.9), .01 * np.cos(i * 2.3)) for i in range(11)], [.02 + .0012 * i for i in range(11)], c=wood, pat='wood', k=.01, rough=(.006, 18)); grip(-.07, .07, .028)
        for i in range(4): a = i * 1.57; W.line([(.84, 0, 0), (.92, np.cos(a) * .05, np.sin(a) * .05), (1.0, np.cos(a) * .045, np.sin(a) * .045), (1.05, np.cos(a) * .01, np.sin(a) * .01)], [.018, .014, .011, .004], c=wood, pat='wood', k=.008)
    elif k == 'bow':
        p = [(.02 - .17 * abs(t) ** 2.2 + .05 * max(0, abs(t) - .8) * 5 * .3, .68 * t, 0) for t in np.linspace(-1, 1, 19)]; W.line(p, [.019 - .012 * abs(t) for t in np.linspace(-1, 1, 19)], c=wood, pat='wood', k=.004).cap((.02, -.07, 0), (.02, .07, 0), .0235, c=lea, pat='leather', k=.003, disp=lambda X, Y, Z: .002 * np.sin(Y * 260), soft=False).line([(p[0][0], -.67, 0), (p[0][0] - .012, 0, 0), (p[0][0], .67, 0)], .0036, c=0xb8aa88, pat='leather', k=.001)
    elif k == 'hook':
        haft(-.15, .7, .021); grip(-.09, .09, .024); a = np.linspace(1.57, -3.4, 16); W.line([(.72 + np.cos(t) * .13, -.13 + np.sin(t) * .13, 0) for t in a], [.025 * (1 - .93 * (i / 15) ** 3) for i in range(16)], c=dk, pat='metal', k=.004).cap((.62, 0, 0), (.74, 0, 0), .03, .026, c=dk, pat='metal', k=.005)
    elif k == 'shield':
        def ht(X, Y): R = .66; return np.maximum(np.maximum(np.abs(X) - .225, Y - .27), np.hypot(np.abs(X) + R - .225, Y - .16) - R)
        z = lambda X, Y: -.7 * X * X - .1 * Y * Y; cc = cross(C['red'], 0xb8ab90, .03); col = lambda X, Y, Z: np.where((ht(X, Y) > -.028)[..., None], dk(X, Y, Z), np.where((((np.abs(X) < .03) | (np.abs(Y - .08) < .03)))[..., None], rgb(0xb0a284) * (.8 + .2 * noise(X * 30, Y * 30, 0))[..., None], clothc(0x65201a)(X, Y, Z)) * (1 - .5 * smooth(.35, .6, noise(X * 22, Y * 9, 3)))[..., None])
        W.fn((-.25, -.42, -.12), (.25, .3, .06), lambda X, Y, Z: np.maximum(ht(X, Y), np.abs(Z - z(X, Y)) - .0125 - .006 * (ht(X, Y) > -.028)) * .85, c=col, pat='wood', k=.002, soft=False); W.ell((0, .08, .02), (.05, .05, .034), c=metalc(0x9a9a94, .3), pat='metal', k=.004); rivets(W, [(x, y, .016 + z(x, y)) for x, y in ((-.2, .24), (.2, .24), (0, .25), (-.205, .1), (.205, .1), (-.18, -.05), (.18, -.05), (-.12, -.2), (.12, -.2), (0, -.3))], .009); W.sub('cap', a=(-.15, .2, .03), b=(.02, -.08, .04), r1=.012, r2=.004, k=.004)
    elif k == 'lid':  # the head of a barrel: planks, two battens, half an iron hoop left on it, a rope to hang it by
        R = .235; pl = lambda X: np.abs(((X + .235) / .078) % 1 - .5) * .078; pc = lambda X: np.floor((X + .235) / .078)
        def lc(X, Y, Z): g = noise(X * 60, Y * 5, 7); return wood(X, Y, Z) * (.72 + .5 * noise(pc(X) * 3.7, 2, 5) + .18 * (g - .5))[..., None] * (1 - .6 * smooth(.034, .039, pl(X)))[..., None]
        W.fn((-.26, -.26, -.05), (.26, .26, .05), lambda X, Y, Z: np.maximum(np.hypot(X, Y) - R + .012 * (noise(pc(X) * 5.3, np.sign(Y), 1) > .6), np.abs(Z - .004 * (noise(pc(X) * 2.1, 0, 9) - .5)) - .015 + .008 * smooth(.034, .039, pl(X)) + .0025 * noise(X * 70, Y * 6, 3)) * .85, c=lc, pat='wood', k=.002, soft=False)
        for y in (-.1, .1): W.box((0, y, .021), (.195, .026, .011), e=.005, c=lambda X, Y, Z: wood(X, Y, Z) * .72, pat='wood', k=.002, rough=(.003, 20)); rivets(W, [(x, y, .033) for x in (-.155, -.075, 0, .075, .155)], .008, dk)
        a = np.linspace(.35, 5.1, 26); W.line([(np.cos(t) * (R + .004), np.sin(t) * (R + .004), .003 * np.sin(t * 5)) for t in a], .0135, c=metalc(0x6a5240, .8), pat='metal', k=.003); rivets(W, [(np.cos(t) * (R + .002), np.sin(t) * (R + .002), .013) for t in (.6, 1.9, 3.3, 4.7)], .008, dk)
        W.line([(-.05, .222, .02), (-.03, .285, .012), (.03, .285, .008), (.05, .222, .02)], .008, c=blotch(0x8a7048, 0x5a4830, 30), pat='leather', k=.003, disp=lambda X, Y, Z: .002 * np.sin(X * 300 + Y * 200)); W.sub('cap', a=(-.12, .06, .02), b=(.03, -.04, .026), r1=.007, r2=.003, k=.003)
    elif k == 'bellShield':  # half of a church bell, sawn down the middle and worn on the arm; its clapper still hangs in it
        br = blotch(C['bronze'], 0x46564a, 16); ys = np.array([-.36, -.335, -.28, -.16, 0, .14, .2, .245, .262]); ws = np.array([.262, .264, .232, .196, .172, .156, .136, .085, .02]); wd = lambda Y: np.interp(Y, ys, ws)
        band = lambda Y: sum(np.exp(-((Y - y) / w) ** 2) for y, w in ((-.31, .012), (-.262, .007), (-.24, .005), (.115, .009), (.142, .005)))
        crk = lambda X, Y: smooth(.006, .001, np.abs(X - .085 - .014 * np.sin(Y * 60) - .1 * (Y + .3))) * (Y < -.13)
        W.fn((-.29, -.37, -.01), (.29, .28, .19), lambda X, Y, Z: np.maximum(np.maximum(np.abs(np.hypot(X, Z * 1.75) - wd(Y) - .006 * band(Y)) * .62 - .0085 + .008 * crk(X, Y), -Z), np.maximum(-.36 - Y, Y - .262)) * .8, c=lambda X, Y, Z: br(X, Y, Z) * (.86 + .35 * np.clip(band(Y), 0, 1) - .55 * crk(X, Y))[..., None], pat='gold', k=.002, soft=False)
        W.line([(-.05, .235, .03), (-.045, .31, .03), (0, .335, .03), (.045, .31, .03), (.05, .235, .03)], [.016, .014, .015, .014, .016], c=br, pat='gold', k=.008)
        W.cap((0, -.2, .05), (0, -.4, .055), .011, .014, c=dk, pat='metal', k=.003).ell((0, -.425, .055), (.036, .042, .036), c=dk, pat='metal', k=.006)
        zf = lambda x, y: np.sqrt(max(0, wd(y) ** 2 - x * x)) / 1.75; W.line([(0, .08, zf(0, .08) + .004), (0, -.19, zf(0, -.19) + .004)], .011, c=C['gold'], pat='gold', k=.004).line([(x, -.115, zf(x, -.115) + .004) for x in np.linspace(-.06, .06, 7)], .01, c=C['gold'], pat='gold', k=.004)  # the cross turned over
    elif k == 'spade':  # it has dug more graves than anyone counted
        haft(-.34, .86, .021); grip(-.08, .1, .025); W.cap((-.36, -.075, 0), (-.36, .075, 0), .019, c=wood, pat='wood', k=.008).cap((.72, 0, 0), (.92, 0, 0), .031, .024, c=dk, pat='metal', k=.006); rivets(W, [(.76, 0, .03 * s) for s in (1, -1)] + [(.84, 0, .028 * s) for s in (1, -1)], .009)
        hw = lambda X: .128 * np.clip((1.33 - X) / .11, 0, 1) ** .55 * (X > .9) + .004 * noise(X * 40, 0, 2)
        W.fn((.86, -.16, -.05), (1.36, .16, .05), lambda X, Y, Z: np.maximum(np.maximum(np.abs(Y) - hw(X), np.abs(Z - 1.6 * Y * Y + .014) - .0085), .9 - X) * .8, c=lambda X, Y, Z: np.clip(metalc(0x7a766c, .65)(X, Y, Z) * (1 + .5 * smooth(1.24, 1.32, X))[..., None], 0, 1), pat='metal', k=.003, soft=False).cap((.9, -.125, .012), (.9, .125, .012), .013, c=dk, pat='metal', k=.006)
        for i in range(7): a = i * 2.1; W.ell((1.0 + .045 * i, .06 * np.sin(a), .012), (.034, .026, .012), c=C['mud'], pat='stone', k=.01, rough=(.006, 40))
    elif k == 'knife':  # one of two: short, curved, its edge all nicks
        grip(-.085, .06, .0185); W.ell((-.1, 0, 0), (.022, .026, .02), c=dk, pat='metal', k=.004).cap((.068, -.05, 0), (.068, .035, 0), .0115, c=dk, pat='metal', k=.004); L = .47; mid = lambda X: .075 * ((X - .07) / L) ** 2 * 1.2
        W.fn((.05, -.08, -.02), (.09 + L, .14, .02), lambda X, Y, Z: (lambda t, y: np.maximum(np.abs(y) * .26 + np.abs(Z) - .26 * np.maximum(.036 * (1 - .2 * t) * np.sqrt(np.clip((1 - t) * 5, 0, 1)) - .004 * (noise(X * 60, 0, 1) > .45), .001), np.maximum(.07 - X, X - .07 - L)) * .9)(np.clip((X - .07) / L, 0, 1), Y - mid(X)), c=metalc(0xa4a39c, .15), pat='metal', k=.001, soft=False); W.line([(.1 + .05 * i, mid(.1 + .05 * i) + .004, .0095) for i in range(6)], .0035, c=0x6a1410, pat='wet', k=.002)
    elif k == 'clapper':  # the iron tongue of a great bell, its eye still in it
        br = blotch(C['bronze'], 0x46564a, 16); W.cap((-.2, 0, 0), (.78, 0, 0), .022, .034, c=metalc(C['iron'], .5), pat='metal', k=.004, rough=(.004, 20)); grip(-.12, .14, .029); W.tor((-.25, 0, 0), .05, .016, rot=(1.57, 0, 0), c=metalc(C['iron'], .5), pat='metal', k=.006)
        W.ell((.92, 0, 0), (.185, .15, .15), c=br, pat='gold', k=.02).cap((1.06, 0, 0), (1.18, 0, 0), .055, .038, c=br, pat='gold', k=.02)
        for x, r in ((.78, .084), (.92, .152), (1.05, .088)): W.tor((x, 0, 0), r, .013, rot=(0, 0, 1.57), c=C['gold'], pat='gold', k=.005)
        for i in range(8): a = i * .785; W.ell((.985, .128 * np.cos(a), .128 * np.sin(a)), .018, c=C['gold'], pat='gold', k=.004)
        W.line([(.2 + .04 * i, .034 * np.sin(i * 1.5), .034 * np.cos(i * 1.5)) for i in range(10)], .009, c=0x5a1614, pat='cloth', k=.004)
    elif k == 'mirror':  # taken off a drowned lady's wall: weed on the frame, and the glass is still wet
        el = lambda X, Y, a, b: (np.hypot(X / a, Y / b) - 1) * min(a, b); br = blotch(0x7a6236, 0x40584a, 14); a_ = lambda X, Y: np.arctan2(Y / .33, X / .225)
        W.fn((-.24, -.35, -.05), (.24, .35, .06), lambda X, Y, Z: np.maximum(el(X, Y, .195, .3), np.abs(Z - .004) - .012) * .8, c=lambda X, Y, Z: rgb(0x8fc0b8) * (.55 + .4 * smooth(-.25, .3, Y + X * .7) + .5 * (np.abs(Y + X * .9 - .06) < .028) + .35 * (np.abs(Y + X * .9 - .14) < .01))[..., None], pat='wet', k=.002, soft=False)
        W.fn((-.29, -.4, -.06), (.29, .4, .07), lambda X, Y, Z: (np.hypot(el(X, Y, .215, .32), Z * .8) - .027 - .007 * np.sin(a_(X, Y) * 18)) * .7, c=br, pat='gold', k=.003, soft=False)
        for s in (1, -1): W.line([(0, .345 , .02), (.05 * s, .385, .022), (.1 * s, .37, .02), (.105 * s, .335, .02), (.075 * s, .33, .02)], [.022, .018, .014, .011, .008], c=br, pat='gold', k=.006).line([(0, -.345, .02), (.05 * s, -.38, .022), (.09 * s, -.365, .02)], [.02, .015, .008], c=br, pat='gold', k=.006)
        W.ell((0, .372, .022), (.034, .036, .024), c=C['bone'], pat='bone', k=.005); [W.sub('ell', at=(.012 * s, .374, .044), r=(.008, .009, .01), c=0x120c08, k=.002) for s in (1, -1)]
        for i in range(9): x = -.18 + .045 * i; y = -.30 * np.sqrt(max(0, 1 - (x / .215) ** 2)); W.line([(x, y, .03), (x + .012 * np.sin(i), y - .05 - .02 * (i % 3), .034), (x - .008, y - .1 - .035 * (i % 3), .028)], [.011, .009, .003], c=(0x3f5a3a, 0x2f4a34)[i % 2], pat='wet', k=.004)
    return W


WEAPONS = ['sword', 'longsword', 'axe', 'maul', 'flail', 'spear', 'staff', 'censer', 'shield', 'rustSword', 'cleaver', 'pike', 'bloodDrinker', 'bow', 'hook', 'lid', 'bellShield', 'spade', 'knife', 'clapper', 'mirror']


def keg():
    """a powder keg: iron hoops, a rag fuse, a skull somebody painted in haste"""
    S = Sculpt(); R = lambda y: .215 + .055 * (1 - ((y - .34) / .34) ** 2); st = lambda X, Y, Z: rgb(0x6a4c33) * (.72 + .35 * noise(np.floor(np.arctan2(Z, X) * 2.86) * 3.1, 0, 0) * .6 + .18 * noise(X * 30, Y * 5, Z * 30))[..., None]
    sk = lambda X, Y, Z: (X > 0) & (((np.hypot((Y - .4) * 1.1, Z) < .075) | ((np.abs(Z) < .04) & (np.abs(Y - .32) < .045))) & ~(np.hypot(Y - .395, np.abs(Z) - .03) < .02) & ~((np.abs(Y - .31) < .03) & (np.abs(np.sin(Z * 120)) < .25)))
    S.fn((-.3, 0, -.3), (.3, .7, .3), lambda X, Y, Z: np.maximum(np.hypot(X, Z) - R(Y) + .004 * (np.abs(np.sin(np.arctan2(Z, X) * 9)) < .12), np.abs(Y - .34) - .335) * .95, c=lambda X, Y, Z: np.where((sk(X, Y, Z) & (noise(X * 50, Y * 50, Z * 50) > -.6))[..., None], rgb(0xc2b590), st(X, Y, Z)), pat='wood', k=.003).sub('cyl', at=(0, .7, 0), r=.195, h=.04, c=0x3a2a1e, k=.004)
    for y in (.05, .2, .5, .63): S.tor((0, y, 0), R(y) + .002, .0065, w=.019, c=metalc(C['iron'], .6), pat='metal', k=.002, soft=False)
    S.line([(.04, .64, 0), (.05, .72, .01), (.09, .77, .02), (.1, .82, .02)], [.012, .012, .01, .006], c=0x8a7858, pat='cloth', k=.004); return S


def rock(seed=0, s=.6):
    S = Sculpt(); rs = np.random.RandomState(seed + 3); c = lambda X, Y, Z: rgb(0x4a4742) * (.85 + .25 * fbm(X * 5 + seed, Y * 9, Z * 5))[..., None] + (rgb(0x3a3d2a) - rgb(0x4a4742)) * (smooth(.1, .5, fbm(X * 4, 0, Z * 4 + seed)) * smooth(.3, .55, Y / s))[..., None] * .7
    for i in range(4): a = i * 1.7 + seed; r = s * (.55 + .4 * rs.rand()) * (1 if i else 1.4); S.ell((np.cos(a) * s * .45 * (i > 0), r * .5, np.sin(a) * s * .4 * (i > 0)), (r, r * .8, r * .85), c=c, pat='stone', k=.06, rot=(0, a, .3 * rs.randn()), disp=lambda X, Y, Z: s * (.09 * fbm(X * 3 / s + seed, Y * 3 / s, Z * 3 / s, 4) - .07 * np.abs(noise(X * 2.2 / s, Y * 4.5 / s, Z * 2.2 / s + seed))))
    return S


def cap(r):
    """what a cut leaves: torn meat round a splintered bone"""
    S = Sculpt(); S.ell((0, -.012, 0), (r * 1.05, r * .5, r * 1.05), c=lambda X, Y, Z: rgb(0x6e1512) * (.75 + .5 * noise(X * 90, Y * 90, Z * 90))[..., None] + rgb(0x35110a) * .3, pat='wet', k=.006, rough=(r * .22, 1.6 / r)).tor((0, -.006, 0), r * .93, r * .13, c=0x8a5a48, pat='skin', k=r * .08, rough=(r * .1, 2 / r)).cyl((0, r * .25, 0), r * .27, r * .4, e=r * .06, c=C['bone'], pat='bone', k=.004, rough=(r * .12, 3 / r)).sub('ell', at=(0, r * .72, 0), r=(r * .15, r * .3, r * .15), c=0x4a1510, k=.003); return S
