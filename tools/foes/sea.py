"""The Mother of Hooks' shore: she commands everything that has drowned. Cold skin, rust, wet rope; her sign is a hook hung through a ring."""
from bits import *
BLUE = 0x34627f; DEEP = 0x2a5270
KELP = 0x241f17; SAIL = 0x7d7460; EYE = 0xbfe2ff


def rags(B, c, ln=-.3, seed=0, r=None, rag=.14):
    r = r or B.sp['pelvis'][2] + .012; loose(drape(.07, ln, r, r * 1.3, c, n=9, amp=.03, seed=seed, rag=rag, rows=26, seg=120, sx=.98, sz=1.1, th=.007), B, 'pelvis')

def kelp(P, at, n=5, l=.3, seed=0, spread=.05, d=(0, -1, 0)):
    r = rnd(seed); at = np.asarray(at, float)
    for i in range(n): o = at + r.randn(3) * spread * [.3, .3, 1]; L = l * (.6 + .7 * r.rand()); w = r.randn(3) * .03; q = spline([o, o + V3(*d) * L * .35 + w * .6 + [.015, 0, 0], o + V3(*d) * L * .7 - w * .4, o + V3(*d) * L + w], 12); P.line(q, [.011 * (1 - .5 * j / 11) * (1 + .45 * np.sin(j * 1.9 + i)) for j in range(12)], c=mix(KELP, 0x3c2f1c, r.rand()), pat='wet', k=.003)


# ---------------------------------------------------------------- roster A: the crews she took
def sea_shackled():
    """a drowned convict: bloated, split, still in his irons"""
    c = BLUE; B = Body(skin=c, scale=1.02, eyes=EYE, eyeGlow=True, chest=[.17, .175, .215], belly=[.235, .19, .235], pelvis=[.165, .12, .19], arm=[.085, .07, .072, .05], leg=[.108, .086, .08, .058], hand=1.35, foot=1.25, neck=.075, head=1.1)
    sk = marbled(c, 2); nude2(B, sk, nail=0x3a3a3c, curl=.6, spread=.5); T, P = B.p('torso'), B.p('pelvis'); K = dict(c=sk, pat='skin')
    T.ell((.095, .075, 0), (.185, .165, .205), k=.06, **K).ell((.07, -.03, .0), (.19, .07, .205), k=.04, **K); [T.ell((.12, .315, .095 * s), (.075, .06, .08), k=.03, **K) for s in (1, -1)]; T.sub('ell', at=(.282, .065, 0), r=(.014, .012, .01), c=0x3a3038, k=.012)
    wound(T, (.225, .12, .13), (.75, .15, .62), (.075, .095), .032, 3, seed=2); wound(T, (-.02, .33, .2), (-.1, .3, 1), (.05, .05), .02, 2, seed=5); wound(B.p('thN'), (.07, -.2, .05), (.8, 0, .6), (.035, .07), .02, 0, seed=3); wound(B.p('uaF'), (.05, -.16, -.05), (.7, 0, -.7), (.03, .06), .016, 0, seed=7)
    hooksign(T, (.182, .30, -.02), (.95, .3, -.1), .105, 0x5a0f0c, r=.0105, k=.005)
    H = face(B, sk, 1.05, 0xc9d4d6, jaw=1.2, nose=.95, brow=.9, cheek=1.2, age=.35, gaunt=0, lips=.2, red=.05); [H.ell((.05, .05, .062 * s), (.05, .045, .036), k=.03, **K) for s in (1, -1)]; H.cap((.05, -.02, 0), (.0, -.05, 0), .07, .08, k=.04, **K); H.ell((.135, -.005, .004), (.034, .014, .017), c=0x4a3a4a, pat='wet', k=.004)
    wet_locks(H, 22, KELP, (.02, .1), 4, .25)
    pts = spots(T, 9, 3, lambda p, n: p[1] > .36 and p[2] > .08, gap=.028) + spots(B.p('uaN'), 8, 5, lambda p, n: p[2] > .02 and p[1] > -.15, gap=.026); barnacles(T, pts[:9], 1, 1.25); barnacles(B.p('uaN'), pts[9:], 2, 1.2); kelp(T, (.0, .47, -.13), 5, .32, 3); kelp(H, (-.03, .26, .05), 3, .2, 5, .02)
    m = metalc(IRON, .6); T.tor((.012, .485, 0), .098, .013, w=.022, s=1.08, c=m, pat='metal', k=.003, soft=False, rot=(0, 0, .16)); chain(T, [(-.05, .47, .15), (.1, .42, .16), (.2, .27, .2), (.2, .1, .26), (.1, .0, .27)], .026)
    for f, s in (('faN', 1), ('faF', -1)): F = B.p(f); shackle(F, -.235, .064, m, seed=s); chain(F, [(-.06, -.24, .02 * s), (-.15, -.27, .03 * s), (-.27, -.30, .03 * s)] if s > 0 else [(-.06, -.24, -.02), (-.16, -.28, -.03), (-.27, -.31, -.03)], .024)
    b = B.p('faF'); o = V3(-.36, -.34, -.03); b.ell(o, .092, c=metalc(0x3c3a38, .5, 4), pat='metal', k=.004, rough=(.005, 22)).tor(o + (.09, .02, 0), .02, .008, c=m, pat='metal', k=.003, rot=(1.57, 0, 0)); barnacles(b, [(o + unit(v) * .09, unit(v)) for v in rnd(3).randn(9, 3)], 4)
    for n, s in (('shN', 1), ('shF', -1)): shackle(B.p(n), -.335, .074, m, seed=s + 5)
    chain(B.p('shN'), [(-.03, -.36, .08), (-.1, -.42, .09), (-.2, -.45, .06)], .024); trousers(B, 0x3b3a34, sh=False, puff=.013); rags(B, 0x3d3b34, -.24, 4, .205); rope(B, 0x6c5e45, r=.225, y=.075); fishy(B, BLUE, .036, 2, .72); B.weapon = 'none'; return B


def sea_cannon():
    """a gunner who went down with his gun: it is buckled to the stump of his arm"""
    c = BLUE; B = Body(skin=c, scale=1.0, eyes=EYE, eyeGlow=True, chest=[.145, .17, .2], belly=[.115, .14, .14], arm=[.066, .052, .06, .048], hand=1.4, head=1.1); sk = marbled(c, 6); nude2(B, sk, nail=0x3a3a3c); T = B.p('torso'); F = B.p('faF'); l = B.sp['fa']
    ct = 0x39434c; coat(B, ct, 'cloth', .016, creases(.007, 17), sleeves=.0, top=.47, col=lambda X, Y, Z: clothc(ct, 3)(X, Y, Z) * (.72 + .3 * smooth(-.3, .4, noise(X * 11, Y * 6, Z * 11)))[..., None]); loose(drape(.08, -.34, .165, .23, ct, n=9, amp=.035, seed=6, rag=.13, rows=26, seg=120, arc=(.35, 5.93), th=.008), B, 'pelvis')
    for y in (.1, .19, .28, .37): [T.ell((.155 + .02 * np.sin(y * 9) - .02, y, .05 * s), .0125, c=C['bronze'], pat='gold', k=.002) for s in (1, -1)]
    # the gun: iron staves and hoops along the forearm, the mouth past where the hand was
    g = metalc(0x45423f, .55, 2); rim = metalc(0x57534e, .35, 4); x = .015; A = lambda y: (x, y, 0)
    F.cap(A(.06), A(-.6), .088, .07, c=g, pat='metal', k=.004, soft=False, rough=(.003, 30)).ell(A(.07), (.09, .07, .09), c=g, pat='metal', k=.01).ell(A(.15), .032, c=rim, pat='metal', k=.006).cyl(A(-.615), .088, .032, e=.01, c=rim, pat='metal', k=.004)
    for y, r in ((.04, .098), (-.06, .094), (-.16, .092), (-.3, .088), (-.42, .083), (-.52, .08)): F.cyl(A(y), r, .013 if y > -.2 else .01, e=.005, c=rim, pat='metal', k=.002)
    F.sub('cap', a=A(-.5), b=A(-.72), r1=.047, r2=.049, c=0x070605, k=.003); [F.tor((x, -.36, .085 * s), .024, .008, c=rim, pat='metal', k=.003, rot=(0, 0, 1.57)) for s in (1, -1)]
    lt = blotch(C['leather'], C['leatherD'], 16)
    for y in (.0, -.11, -.235): F.tor(A(y), .099 if y > -.2 else .096, .009, w=.016, c=lt, pat='leather', k=.002, soft=False).box((x + .103, y, .02), (.008, .022, .02), c=C['bronze'], pat='gold', k=.002, e=.004)
    chain(F, [(.02, .06, -.1), (.09, -.03, -.05), (.1, -.1, .05), (.02, -.17, .1), (-.07, -.24, .06), (-.08, -.3, -.04)], .02); F.cap((x + .08, .05, 0), (x + .112, .062, 0), .009, .007, c=C['iron'], pat='metal', k=.002); ember(B, 'fuse', 'faF', (x + .118, .066, 0), .011)
    q = spline([(x + .115, .064, 0), (x + .16, .1, .03), (x + .13, .16, .07), (x + .04, .2, .08)], 12); F.line(q, .006, c=0x8a7a5a, pat='leather', k=.001); hooksign(F, (x + .062, -.24, .06), (.7, 0, .72), .06, 0xa8977a, 'bone', r=.0048, up=(0, 1, 0)); barnacles(F, spots(F, 12, 8, lambda p, n: p[1] < -.25 and p[1] > -.56, gap=.03), 3, 1.15)
    U = B.p('uaF'); U.ell((0, -.02, -.01), (.1, .1, .1), c=lt, pat='leather', k=.004, soft=False, above=-.06); chain(T, [(-.02, .45, -.19), (.1, .44, -.08), (.15, .34, .02), (.15, .2, .13), (.05, .1, .17)], .024)
    # shot in a net on his back, a horn of powder, and a scarf round a face the powder burnt
    N = rnd(2)
    for i in range(9): o = V3(-.2 - .045 * (i % 2), .12 + .075 * (i // 3) + .01 * N.randn(), -.09 + .085 * (i % 3)); T.ell(o, .05, c=metalc(0x35322f, .5, i), pat='metal', k=.003, rough=(.003, 30))
    for i in range(7): z = -.13 + .043 * i; T.line(spline([(-.1, .42, z * .7), (-.24, .36, z), (-.3, .2, z * 1.1), (-.24, .05, z * 1.05), (-.1, .02, z * .8)], 14), .0055, c=0x6d6148, pat='leather', k=.002)
    for y, d in ((.1, .3), (.2, .315), (.3, .29)): T.line(spline([(-.1, y, .19), (-d + .04, y - .01, .13), (-d, y - .02, 0), (-d + .04, y - .01, -.13), (-.1, y, -.19)], 16), .0055, c=0x6d6148, pat='leather', k=.002)
    H = face(B, sk, .9, None, jaw=1.05, nose=1.1, brow=1.3, cheek=1.2, age=.8, gaunt=1.4, lips=0, red=.1); H.tint((.09, .1, -.08), (.09, .13, .08), 0x1a1614, .85); wet_locks(H, 16, KELP, (.06, .16), 7, .0, .009); sc = clothc(0x4a2422, 2, 14)
    H.fn((-.16, .12, -.13), (.13, .3, .13), lambda X, Y, Z: people._hell(X, Y, Z) - .012, k=.004, c=sc, pat='cloth', disp=lambda X, Y, Z: .005 * np.sin(Y * 70 + X * 34 + 2 * noise(X * 9, Y * 9, Z * 9)), clip=lambda X, Y, Z: (.176 + .22 * X) - Y).tor((-.012, .185, 0), .113, .014, w=.006, s=.9, c=sc, pat='cloth', k=.006, rot=(0, 0, .21)); H.line([(-.12, .15, .03), (-.19, .1, .05), (-.23, .0, .04)], [.03, .022, .012], c=sc, pat='cloth', k=.01, rough=(.006, 26)).line([(-.12, .15, .01), (-.18, .07, -.02), (-.19, -.03, -.03)], [.026, .02, .01], c=sc, pat='cloth', k=.01, rough=(.006, 26))
    hooksign(T, (.186, .29, 0), (1, .22, 0), .135, 0xb7a988, 'bone', r=.0105, k=.003); collar(B, 0x4b4438, 'cloth', .49, .09, .034); trousers(B, 0x37352f); wraps(B, 0x5b5342, .14); belt(B, C['leatherD'], r=.19); barnacles(T, spots(T, 8, 2, lambda p, n: p[2] > .12 and p[1] > .33, gap=.03), 6, 1.1); fishy(B, BLUE, .032, 6, .85); B.weapon = 'none'; return B


def sea_anchor():
    """the one who raised the anchor: scaled to the waist, finned, a ship's anchor where his hand was"""
    c = DEEP; pale = 0x7f9aa8; B = Body(skin=c, scale=1.3, eyes=0, chest=[.22, .23, .29], belly=[.215, .2, .24], pelvis=[.17, .12, .215], sw=.31, hw=.125, arm=[.115, .094, .098, .078], leg=[.12, .095, .095, .07], ua=.32, fa=.29, neck=.12, hand=1.8, foot=1.5, hipY=.92, head=1.12)
    sc = skinc(c); nude2(B, sc, far='none', nail=0x1e1b18, curl=.5, spread=1.1, long=1.05); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'); K = dict(c=sc, pat='skin')
    T.ell((-.1, .42, 0), (.19, .16, .24), k=.08, **K).ell((.09, .12, 0), (.15, .15, .2), k=.06, **K)
    # an angler's head: all underjaw, needles, and its own small moon
    H.ops.clear() if H.ops else None; w = dict(c=sc, pat='skin'); K2 = dict(c=lambda X, Y, Z: mix(pale, c, .45) * (1 + .18 * noise(X * 30, Y * 30, Z * 30))[..., None], pat='wet')
    H.cap((-.06, .02, 0), (-.13, -.07, 0), .15, .19, k=.06, **w).ell((-.03, .13, 0), (.185, .14, .15), k=.05, **w).ell((.06, .185, 0), (.12, .07, .105), k=.05, **w)
    H.line(spline([(-.08, .0, .135), (.06, -.035, .14), (.17, -.01, .09), (.215, .012, 0), (.17, -.01, -.09), (.06, -.035, -.14), (-.08, .0, -.135)], 25), .05, k=.04, **K2).ell((.05, -.055, 0), (.15, .05, .13), k=.04, **K2).line(spline([(-.05, .13, .13), (.07, .155, .125), (.165, .165, .07), (.19, .168, 0), (.165, .165, -.07), (.07, .155, -.125), (-.05, .13, -.13)], 23), .034, k=.03, **w)
    H.sub('ell', at=(.13, .078, 0), r=(.17, .062, .125), c=lambda X, Y, Z: rgb(0x5a1716) * (1 - .8 * smooth(.14, .02, X))[..., None], pat='wet', k=.012).ell((.07, .018, 0), (.09, .022, .06), c=0x7a3a3e, pat='wet', k=.01)
    for i in range(17): u = (i - 8) / 8.; an = u * 1.55; x, z = .04 + .165 * np.cos(an), .122 * np.sin(an); q = 1 - .35 * abs(u); H.cap((x, .025, z), (x + .012 - .01 * (i % 2), .105 + (.03 if i % 3 == 0 else -.005) * q, z * .96), .0105, .001, c=0xc6bd9f, pat='bone', k=.002).cap((x - .018, .14, z * .93), (x - .006, .068 - .025 * (i % 3 == 1) * q, z * .93), .009, .001, c=0xc6bd9f, pat='bone', k=.002)
    for s in (1, -1):
        e = V3(.085, .215, .1 * s); H.ell(e, (.05, .046, .038), k=.014, **w).ell(e + (.016, .002, .02 * s), (.032, .032, .024), c=0xc9c3a0, pat='wet', k=.002).line([e + (-.03, .045, .0), e + (.02, .05, .02 * s), e + (.05, .025, .02 * s)], [.02, .021, .012], k=.012, **w); light(B, 'eye').ell(e + (.03, .002, .034 * s), (.015, .017, .01), c=0xd6ecff, k=.001); glow(B, 'head', e + (.04, .002, .046 * s), EYE, .085)
        for i in range(4): H.sub('cap', a=(-.09 - .032 * i, .09 - .012 * i, .17 * s), b=(-.08 - .032 * i, -.05, .2 * s), r1=.012, r2=.01, c=0x6a1f1c, pat='wet', k=.006)
        fin = lambda X, Y, Z, s=s: np.maximum(np.abs(Z - s * (.2 + .32 * np.maximum(0, -X - .02) + .015 * np.sin(Y * 60))) - .007, np.hypot((X + .1) / 1.35, Y - .02) - .125 + .02 * np.sin(np.arctan2(Y - .02, X + .1) * 14)) * .7
        H.fn((-.3, -.13, -.32 if s < 0 else .16), (.06, .17, -.16 if s < 0 else .32), fin, c=lambda X, Y, Z: mix(c, 0x6a4a5a, .4) * (.8 + .3 * np.sin(np.arctan2(Y - .02, X + .1) * 28))[..., None], pat='wet', k=.012)
    q = spline([(.02, .24, 0), (.07, .36, .0), (.19, .42, .01), (.29, .36, .02), (.31, .28, .02)], 18); H.line(q, [.02 - .0008 * i for i in range(18)], k=.012, **w); H.ell((.312, .255, .02), (.03, .036, .03), c=0xa9c0c8, pat='wet', k=.008); light(B, 'lure').ell((.316, .25, .02), (.026, .03, .036), c=0xbfe6ff, k=.001); glow(B, 'head', (.33, .25, .03), 0x9fd8ff, .3)
    # spines and the web between them, from the brow to the hips
    def sail(X, Y, Z): u = np.clip((Y + .02) / .56, 0, 1); b = -.17 - .14 * np.sin(u * 2.6); h = .17 * np.maximum(np.sin(np.pi * np.clip(u * .92 + .06, 0, 1)), 0) ** .7 * (1 - .35 * np.abs(np.sin(Y * 34)) ** 3); return np.maximum(np.maximum(np.abs(Z) - .0055 - .004 * (np.abs(np.sin(Y * 34)) < .2), b - h - X), X - b - .06) * .7
    T.fn((-.56, -.05, -.02), (-.1, .56, .02), sail, c=lambda X, Y, Z: mix(0x2f556e, 0x5e4450, .45) * (1.05 - .4 * np.abs(np.sin(Y * 34)))[..., None], pat='wet', k=.015)
    for i in range(8): y = .02 + i * .092 * .8; b = -.19 - .14 * np.sin(y / .56 * 2.6); T.cap((b + .03, y - .01, 0), (b - .17 * np.sin(np.pi * min(1, y / .56 * .92 + .06)) ** .7 - .03, y + .05, 0), .012, .002, c=0xa89c7c, pat='bone', k=.006)
    # the anchor: the forearm runs out into its shank
    m = metalc(0x4a4642, .6, 3); q = metalc(0x5b5650, .4, 5); L = -.86; F.ell((0, -.23, 0), (.1, .1, .095), k=.03, c=meat(0x6a2a26), pat='wet').cap((0, -.2, 0), (0, L, 0), .036, .044, c=m, pat='metal', k=.006, rough=(.004, 26)).box((0, -.34, 0), (.034, .034, .24), e=.012, c=blotch(C['wood'], 0x2c2018, 12), pat='wood', k=.004, rough=(.005, 24))
    for s in (1, -1): F.tor((0, -.34, .13 * s), .05, .008, w=.012, c=m, pat='metal', k=.002, rot=(1.57, 0, 0)); a = spline([(0, L, 0), (0, L + .02, .12 * s), (0, L + .12, .24 * s), (0, L + .27, .3 * s)], 14); F.line(a, [.046 - .0016 * i for i in range(14)], c=m, pat='metal', k=.006); e = a[-3]; F.fn(e - .13, e + .15, (lambda e, s: lambda X, Y, Z: np.maximum(np.abs((Z - e[2]) * s * .9 + (Y - e[1]) * .42) - .014, np.maximum((Y - e[1]) * .9 - .12 + np.abs(X) * 1.15, -(Y - e[1]) - .055)) * .7)(e, s), c=q, pat='metal', k=.004)
    F.cap((0, L - .05, 0), (0, L + .03, 0), .012, .056, c=q, pat='metal', k=.01); chain(F, [(.09, -.06, .05), (.1, -.13, -.05), (-.0, -.17, -.11), (-.1, -.2, 0), (-.02, -.27, .1), (.085, -.3, .02)], .032, m); barnacles(F, spots(F, 16, 4, lambda p, n: p[1] < -.45, gap=.034), 3, 1.5); shackle(F, -.05, .105, m)
    # sailcloth with her sign, a hawser across the chest
    loose(drape(.09, -.52, .235, .33, SAIL, n=11, amp=.045, seed=4, rag=.15, rows=40, seg=190, sz=1.12, th=.01, col=lambda t, u, X, Y, Z, k: k * (.95 - .55 * smooth(.35, 1, t))[:, None]), B, 'pelvis'); hooksign(P, (.33, -.2, .02), (1, .05, .06), .15, 0x5d1712, 'cloth', r=.011, k=.004)
    for d in (0, 1): T.line(spline([(-.16, .5 + .035 * d, -.22), (.05, .5 + .03 * d, -.2), (.215, .34 + .04 * d, -.06), (.27, .19 + .04 * d, .09), (.12, .06 + .04 * d, .24), (-.12, .04 + .03 * d, .25)], 26), .023, c=0x7a6a4a, pat='leather', k=.004, disp=lambda X, Y, Z: .005 * np.sin((X - Z) * 150 + Y * 120))
    rope(B, 0x7a6a4a, r=.245, tail=False); barnacles(T, spots(T, 24, 9, lambda p, n: p[1] > .3 and abs(p[2]) > .12 and p[0] < .12, gap=.034), 8, 1.6); barnacles(B.p('uaF'), spots(B.p('uaF'), 9, 2, lambda p, n: n[1] > -.2, gap=.034), 5, 1.4); fishy(B, DEEP, .044, 3, .95, relief=1.25, belly=pale); B.weapon = 'none'; return B


def sea_octopus():
    """her preacher: an octopus has eaten his head and speaks from the collar"""
    c = 0x45678c; und = 0xa9b2bd; B = Body(skin=0x8b9496, scale=1.05, eyes=0, chest=[.14, .17, .185], belly=[.12, .15, .14], hand=1.35, head=1.1); sk = marbled(0x8b9496, 9); nude2(B, sk, near='none', far='none'); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); r = rnd(4)
    oc = lambda X, Y, Z: np.clip((rgb(c) * (1 - .55 * smooth(.0, .5, fbm(X * 12, Y * 12, Z * 12)))[..., None] + rgb(0x7f6aa0) * (.4 * smooth(.25, .6, noise(X * 26, Y * 26, Z * 26)))[..., None]), 0, 1); W = dict(c=oc, pat='wet'); wart = lambda X, Y, Z: .005 * np.maximum(0, noise(X * 34, Y * 34, Z * 34)) + .003 * fbm(X * 15, Y * 15, Z * 15)
    H.ell((.0, .09, 0), (.105, .09, .115), k=.04, disp=wart, **W).ell((-.075, .235, 0), (.15, .14, .135), k=.06, disp=wart, rot=(0, 0, .5), **W).ell((-.2, .3, 0), (.12, .1, .105), k=.07, disp=wart, rot=(0, 0, .2), **W).cap((-.02, .04, 0), (-.03, -.06, 0), .08, .1, k=.03, **W)
    for s in (1, -1):
        e = V3(.062, .145, .095 * s); H.ell(e, (.048, .042, .036), k=.02, **W).ell(e + (.012, .002, .02 * s), (.03, .027, .02), c=0xc9b26a, pat='wet', k=.002).cap(e + (-.01, .035, .018 * s), e + (.045, .022, .02 * s), .012, .009, k=.01, **W); light(B, 'eye').box(e + (.024, .002, .036 * s), (.02, .008, .008), e=.004, c=0xe6f4ff, k=.001); glow(B, 'head', e + (.03, 0, .05 * s), EYE, .08)
        H.sub('ell', at=(-.02, .06, .115 * s), r=(.03, .012, .02), c=0x2a1418, k=.008)
    H.tor((-.02, -.035, 0), .1, .02, c=clothc(0x23282b, 3, 20), pat='cloth', k=.01, rough=(.008, 20))
    for i in range(9): u = (i - 4) / 4.; a = 1.15 * u; l = .5 - .16 * abs(u) + .06 * r.rand(); d = V3(np.cos(a), 0, np.sin(a)); o = V3(.03, .035, 0) + d * .075; w = .05 * r.randn(); tip = V3(.03 + .06 * r.randn(), 0, .05 * r.randn()); tentacle(H, [o, o + d * .05 + (0, -.05, 0), o + d * (.075 + .03 * (i % 2)) + (0, -l * .45, w), o + d * .05 + (.05 * (i % 2), -l * .8, w * 1.5), o + d * .1 + (.03, -l * .98, w) + tip, o + d * .14 + (.02, -l * .86, w * .3) + tip], .032 - .004 * abs(u), .005, oc, und, d, 26, 10, .01)
    for n in ('thN', 'thF', 'shN', 'shF'):
        for o in B.S[n].ops:
            if not o.get('sub'): o.update(W)
    # a wet habit; the arms run out into arms of its own
    rb = 0x272e33; rc = lambda X, Y, Z: clothc(rb, 3)(X, Y, Z) * (.7 + .35 * smooth(-.3, .4, noise(X * 10, Y * 5, Z * 10)))[..., None]; coat(B, 0, 'cloth', .02, creases(.008, 14), sleeves=.0, top=.5, col=rc)
    loose(drape(.1, -.78, .165, .37, rb, n=11, amp=.055, seed=9, rag=.16, rows=50, seg=200, train=.12, th=.009, col=lambda t, u, X, Y, Z, k: k * (1 - .5 * smooth(.4, 1, t))[:, None]), B, 'pelvis')
    for u, f, s in ARMS:
        U, F = B.p(u), B.p(f); U.cap((0, .0, 0), (0, -.3, 0), .088, .082, c=rc, pat='cloth', k=.01, disp=creases(.01, 16), soft=False); F.cap((0, .02, 0), (0, -.1, 0), .078, .1, c=rc, pat='cloth', k=.01, disp=drapes(.01, 7), soft=False, rag=(-.09, .05, 9)); F.cap((0, 0, 0), (0, -.14, 0), .05, .056, k=.02, **W)
        for i, (dx, dz, l, b) in enumerate(((.05, .02, .62, .16), (-.03, .05, .56, -.1), (.0, -.05, .5, .12), (.03, .0, .4, -.14))): tentacle(F, [(dx * .4, -.08, dz * .4 * s), (dx * 1.2, -.2, dz * 1.4 * s), (dx * 1.4 + b * .5, -.2 - l * .4, dz * 2 * s), (dx + b * .3, -.2 - l * .72, (dz * 2.4 + .03) * s), (dx + b * 1.1, -.2 - l * .9, dz * 2 * s), (dx + b * 1.5, -.2 - l * .78, dz * 1.4 * s)], .037 - .004 * i, .005, oc, und, (1, 0, 0) if b > 0 else (-1, 0, .3), 26, 11)
    for i, a in enumerate((.35, -.5, 1.4, -1.5, 2.5, -2.4)): d = V3(np.cos(a), 0, np.sin(a)); t = V3(-d[2], 0, d[0]) * (1 if i % 2 else -1); tentacle(P, [d * .2 + (0, -.55, 0), d * .33 + (0, -.78, 0), d * .45 + (0, -.9, 0) + t * .04, d * .58 + (0, -.915, 0) + t * .12, d * .62 + (0, -.87, 0) + t * .22, d * .54 + (0, -.85, 0) + t * .25], .045, .007, oc, und, -t, 24, 8)
    # her sign in black iron on his breast, a rosary of lead weights
    m = metalc(0x57524b, .3); hooksign(T, (.215, .2, 0), (1, .1, 0), .1, m, 'metal', r=.01); hooksign(P, (.31, -.42, .02), (1, .12, .05), .17, 0x8a9aa2, 'cloth', r=.011); nk = spline([(-.06, .5, .11), (.09, .47, .09), (.19, .36, .045), (.215, .3, 0), (.19, .36, -.045), (.09, .47, -.09), (-.06, .5, -.11)], 23); [T.ell(q, .0125, c=metalc(0x6a665e, .2, i), pat='metal', k=.001) for i, q in enumerate(nk)]
    rope(B, 0x6c5e45, r=.18); barnacles(H, spots(H, 9, 5, lambda p, n: p[0] < -.1 and p[1] > .2, gap=.035), 4, 1.3); B.weapon = 'none'; return B


def sea_helmsman():
    """the helmsman: his ship's wheel is chained to his arm, and he hides behind it"""
    c = BLUE; B = Body(skin=c, scale=1.14, eyes=EYE, eyeGlow=True, chest=[.175, .19, .225], belly=[.155, .16, .175], arm=[.082, .066, .066, .05], leg=[.1, .076, .074, .054], hand=1.45, neck=.066, head=1.1); sk = marbled(c, 12); nude2(B, sk, near='grip', far='grip'); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faN')
    # a breastplate the sea has been at, over an oilskin
    ol = 0x4a4232; coat(B, ol, 'leather', .018, creases(.008, 13, 7), sleeves=.75, top=.5, col=blotch(ol, 0x231d14, 8)); loose(drape(.09, -.5, .19, .3, blotch(ol, 0x231d14, 8), 'leather', n=9, amp=.04, seed=12, rag=.12, rows=36, seg=150, arc=(.28, 6.0), th=.01), B, 'pelvis')
    pl = snapshot(T); plate(T, pl, .013, 0x5d5a54, .75, above=.03, below=.45, clip=lambda X, Y, Z: -.02 - X); T.cap((.225, .05, 0), (.21, .41, 0), .012, c=metalc(0x6a665e, .5), pat='metal', k=.02); hooksign(T, (.224, .22, 0), (1, .05, 0), .12, metalc(0x7a5230, .2), 'gold', r=.0085); rivets(T, [(.19 - .8 * z * z, y, z) for y in (.07, .4) for z in (-.13, -.07, .07, .13)], .009)
    pauldrons(B, 0x57544e, 2, .135, .8); barnacles(T, spots(T, 26, 3, lambda p, n: p[0] > .05 and (p[1] < .14 or p[2] < -.08), gap=.032), 5, 1.5); barnacles(B.p('uaF'), spots(B.p('uaF'), 10, 3, lambda p, n: p[1] > -.08 and p[2] < 0, gap=.03), 9, 1.4); chain(T, [(-.03, .47, .2), (.12, .43, .13), (.235, .3, .06), (.25, .16, -.04), (.2, .06, -.15)], .028)
    # the wheel
    w0 = V3(.02, -.15, .125); wd = blotch(0x5f4430, 0x271a11, 12); wd2 = blotch(0x4b3423, 0x20150d, 12); br = metalc(0x7a5a30, .25); Rr = .27
    ring = lambda R, r, n=49, dz=0., col=wd, pat='wood': F.line([w0 + V3(np.cos(a) * R, np.sin(a) * R, dz) for a in np.linspace(0, 2 * np.pi, n)], r, c=col, pat=pat, k=.003, flat=(2, .75), rough=(.003, 30))
    ring(Rr, .034); ring(Rr, .0085, dz=.026, col=br, pat='gold'); F.cyl(w0, .072, .034, e=.012, c=wd2, pat='wood', k=.004, rot=(1.57, 0, 0)).cyl(w0 + (0, 0, .033), .045, .012, e=.006, c=br, pat='gold', k=.002, rot=(1.57, 0, 0))
    for i in range(8):
        a = i / 8 * 2 * np.pi + .2; d = V3(np.cos(a), np.sin(a), 0); e = .43 if i not in (2, 5) else .3; F.line([w0 + d * .06, w0 + d * .13, w0 + d * .19, w0 + d * .27], [.017, .023, .015, .02], c=wd, pat='wood', k=.004)
        if e > .4: F.line([w0 + d * .3, w0 + d * .335, w0 + d * .37, w0 + d * e], [.013, .024, .02, .013], c=wd2, pat='wood', k=.004)
        else: F.cap(w0 + d * .3, w0 + d * .325, .015, .004, c=wd, pat='wood', k=.003, rough=(.006, 60))
    barnacles(F, [(w0 + V3(np.cos(a) * Rr, np.sin(a) * Rr, .03), V3(.3 * np.cos(a), .3 * np.sin(a), 1)) for a in (3.3, 3.45, 3.6, 3.52, 3.8, 5.2, 5.33, 1.1)], 4, 1.3); kelp(F, w0 + V3(-.02, -.3, .03), 6, .28, 5, .07); chain(F, [(.07, -.02, .06), (.04, -.07, .16), (-.06, -.13, .17), (-.07, -.2, .1), (.03, -.24, .16), (.08, -.18, .07)], .024)
    # a sou'wester over a face like wet paper, a storm lantern of eyes
    face(B, sk, .75, None, jaw=1.1, nose=1.15, brow=1.2, cheek=1.2, age=1, gaunt=1.8, lips=0, red=.05); wet_locks(H, 20, 0x5a574e, (.1, .22), 6, .0, .011, False); beard(H, 0x5a574e, .13, 0, 5, True); hat = blotch(0x3d3527, 0x1c170f, 9); H.fn((-.17, .16, -.15), (.16, .36, .15), lambda X, Y, Z: people._hell(X, (Y - .185) * .9 + .16, Z) - .02, c=hat, pat='leather', k=.004, above=.18, soft=False, rough=(.005, 14))
    H.fn((-.36, .02, -.24), (.25, .24, .24), lambda X, Y, Z: np.maximum(np.abs(Y - (.2 - .55 * np.maximum(np.hypot(X + .012, Z * 1.05) - .115, 0) - .5 * np.maximum(-X - .1, 0) + .012 * np.sin(np.arctan2(Z, X) * 5 + 1))) - .007, np.hypot((X + .04) / 1.2, Z * 1.08) - .205 - .012 * noise(X * 20, 3, Z * 20)) * .75, c=hat, pat='leather', k=.006, soft=False)
    trousers(B, 0x33312a); boots(B, 0x2c241a, h=.27); belt(B, C['leatherD'], r=.205); hooksign(F, w0 + V3(0, 0, .046), (0, 0, 1), .06, 0x2a1a10, 'wood', r=.006); fishy(B, BLUE, .034, 12, .85); B.weapon = 'axe'; return B


# ---------------------------------------------------------------- roster B: the catch, more sea than man
def sea_netted():
    """hauled up in her net and never cut loose"""
    c = 0x43748f; B = Body(skin=c, scale=1.0, eyes=EYE, eyeGlow=True, chest=[.14, .165, .185], belly=[.115, .14, .135], arm=[.06, .046, .05, .038], leg=[.078, .056, .056, .04], hand=1.4, neck=.05, head=1.12); sk = marbled(c, 21, 0x3f4a55, .7); nude2(B, sk, far='grip', gaunt=True, nail=0x2a2a2c, curl=.45, spread=1., long=1.15); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='skin')
    for i in range(6): [T.line([(.128 - .006 * i, .4 - i * .042 - .02, .025 * s), (.112 - .008 * i, .4 - i * .042 - .012, .09 * s), (.02, .4 - i * .042 + .012, (.182 - .008 * i) * s), (-.07, .4 - i * .042 + .035, .12 * s)], .0105, k=.012, **K) for s in (1, -1)]
    wound(T, (.125, .1, -.05), (1, 0, -.35), (.055, .065), .03, 0, seed=4); [P.line(spline([(.135, .06 - .02 * i, -.04 - .015 * i), (.17, -.05 - .05 * i, -.05), (.15, -.16 - .04 * i, -.08 + .05 * i), (.17, -.24 - .05 * i, -.06)], 14), .015, c=mix(0x7a4a46, 0x9a7a70, i / 3), pat='wet', k=.004) for i in range(3)]
    face(B, sk, 1.1, 0xc9d4d6, jaw=.95, nose=.8, brow=1., cheek=1.3, age=.7, gaunt=2.2, lips=0, red=.05); wet_locks(H, 26, KELP, (.08, .2), 9, .2)
    rags(B, 0x4a463b, -.36, 7, .165, .2); nethang(T, snapshot(T), .02, 13, .0046, seed=1); nethang(H, snapshot(H), .024, 17, .0042, seed=2, above=-.02)
    for u, f, s in ARMS: nethang(B.p(u), snapshot(B.p(u)), .017, 20, .0042, seed=3 + s, above=-.26)
    # the rest of the net trails behind him, with what else was in it
    for i in range(11):
        a = .7 + (2 * np.pi - 1.4) * i / 10; d = V3(np.cos(a), 0, np.sin(a) * 1.1); q = [d * .17 + (0, .08, 0), d * .215 + (0, -.15, 0), d * .27 + (0, -.4, 0), d * .34 + (-.05, -.68 - .07 * np.sin(i * 2), 0)]; P.line(spline(q, 14), .0088, c=0x6d6148, pat='leather', k=.002)
    for j in range(6): t = (j + .6) / 6; P.line([V3(np.cos(a) * (.175 + .16 * t) - .05 * t * t, .06 - .72 * t + .022 * np.sin(a * 11 * 2.6 + j * 3.1), np.sin(a) * (.19 + .18 * t)) for a in np.linspace(.7, 2 * np.pi - .7, 60)], .008, c=0x6d6148, pat='leather', k=.002)
    r = rnd(8)
    for i, a in enumerate((1.05, 2.0, 2.9, 3.8, 5.0)): d = V3(np.cos(a), 0, np.sin(a)); P.ell(d * .24 + (0, -.1 - .07 * (i % 2), 0), (.034, .045, .034), c=blotch(0x7a5a3a, 0x4a3220, 20), pat='wood', k=.002)
    for i, (a, y) in enumerate(((1.5, -.4), (2.5, -.52), (4.2, -.42), (5.35, -.5))):  # fish
        d = V3(np.cos(a), 0, np.sin(a)); o = d * (.3 + .03 * i % .04) + (0, y, 0); t = unit(V3(.2 * r.randn(), -1, .5 * r.randn())); P.cap(o - t * .055, o + t * .05, .03, .014, c=scaled(0x7a8a90, 0xb8b5a4, 90)[0], pat='wet', k=.008, flat=(2, .7)).cap(o + t * .05, o + t * .1, .006, .03, c=0x6a767a, pat='wet', k=.006, flat=(2, .35)).ell(o - t * .065 + d * .02, .007, c=0xd8d2b0, pat='wet', k=.001)
    m = metalc(IRON, .5); from mother import ghook
    for q, d, b in (((.13, .33, .1), (.3, -1, .2), (.2, 0, -1)), ((.12, .24, -.1), (.4, -1, 0), (0, 0, 1)), ((.0, .42, .185), (.2, -1, .4), (1, 0, 0))): ghook(T, q, d, b, .024, .0062, m, shank=1.7)
    ghook(H, (.105, .055, .06), (.3, -1, .4), (.5, 0, -1), .022, .0052, m, shank=1.7); hooksign(P, (.21, -.1, .0), (1, .15, 0), .11, 0x5d1712, 'cloth', r=.01, k=.003); shackle(B.p('shF'), -.335, .056, m); chain(B.p('shF'), [(-.02, -.35, -.06), (-.12, -.44, -.08), (-.26, -.455, -.04), (-.4, -.45, -.09)], .024); B.p('shF').ell((-.49, -.385, -.09), .085, c=metalc(0x3c3a38, .5), pat='metal', k=.004, rough=(.005, 20)); fishy(B, 0x43748f, .03, 21, .8); B.weapon = 'hook'; return B

def sea_crab():
    """the boatswain: a crab has taken him for a shell"""
    c = 0x7a4a3c; B = Body(skin=BLUE, scale=1.3, eyes=0, chest=[.21, .22, .27], belly=[.18, .18, .2], pelvis=[.16, .12, .2], sw=.33, hw=.13, arm=[.1, .082, .085, .066], leg=[.115, .09, .09, .068], ua=.31, fa=.29, neck=.1, hand=1.6, foot=1.4, hipY=.9, head=1.0); sk = marbled(BLUE, 41); nude2(B, sk, far='none', nail=0x2a2a2c, curl=.6); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'); r = rnd(5)
    sh = lambda X, Y, Z: np.clip((mix(c, 0x3c2a28, 0) * (1 - .6 * smooth(-.1, .5, fbm(X * 7, Y * 7, Z * 7)))[..., None] + rgb(0xb09a7a) * (.35 * smooth(.3, .6, noise(X * 22, Y * 22, Z * 22)))[..., None]), 0, 1); bump = lambda X, Y, Z: .007 * np.maximum(0, noise(X * 30, Y * 30, Z * 30)) + .006 * fbm(X * 9, Y * 9, Z * 9); W = dict(c=sh, pat='chitin', soft=False)
    # the carapace: a broad dome over back, shoulders and brow, toothed along its edge
    T.ell((-.09, .47, 0), (.31, .2, .43), k=.02, disp=bump, rot=(0, 0, -.32), clip=lambda X, Y, Z: (.36 + .35 * X) - Y, **W)
    for i in range(19): a = -1.75 + 3.5 * i / 18; o = V3(-.09 + .315 * np.cos(a) * .97, .47 - .32 * np.cos(a) * .32 * .9 - .02, .425 * np.sin(a)); d = V3(np.cos(a), -.25, np.sin(a)); T.cap(o - d * .02, o + d * .06, .03, .003, k=.012, **{**W, 'soft': True})
    for z in (-.18, 0, .18): T.ell((-.05, .64 - abs(z) * .35, z), (.09, .05, .075), k=.05, disp=bump, **{**W, 'soft': True})
    # its legs are folded round his ribs
    for i in range(4):
        for s in (1, -1): y = .33 - .085 * i; T.line([(-.14, y + .04, .2 * s), (.0, y + .09, (.31 + .01 * i) * s), (.16, y + .02, .24 * s), (.235, y - .05, .09 * s)], [.036, .033, .026, .004], k=.006, disp=bump, c=sh, pat='chitin')
    # eyes on stalks under the shell, mouthparts working, below them what is left of the man's jaw
    face(B, sk, 1.0, 0x9aa5a6, jaw=1.1, nose=.7, brow=.8, cheek=1., age=.8, gaunt=1.6, lips=0, red=.05); H.ell((.02, .175, 0), (.125, .075, .125), k=.02, disp=bump, **W)
    for s in (1, -1):
        H.line([(.1, .185, .045 * s), (.165, .215, .06 * s), (.2, .25, .07 * s)], [.018, .013, .014], k=.006, c=sh, pat='chitin').ell((.208, .262, .073 * s), .024, c=0x14100e, pat='wet', k=.002); light(B, 'eye').ell((.226, .268, .077 * s), .0115, c=0xd6ecff, k=.001); glow(B, 'head', (.235, .268, .08 * s), EYE, .075)
        [H.line([(.11, .14 - .012 * i, (.05 + .012 * i) * s), (.165, .1 - .02 * i, (.045 + .012 * i) * s), (.155, .045 - .02 * i, (.016 + .01 * i) * s)], [.013, .011, .003], k=.003, c=sh, pat='chitin') for i in range(3)]; H.line([(.12, .19, .02 * s), (.24, .3, .05 * s), (.33, .42, .13 * s)], [.007, .004, .0015], k=.002, c=sh, pat='chitin')
    # the claw
    U = B.p('uaF'); U.cap((0, -.0, 0), (0, -.31, 0), .125, .1, k=.01, disp=bump, **W); F.ell((0, -.02, 0), (.1, .09, .1), k=.01, disp=bump, **W).ell((.015, -.24, 0), (.155, .22, .125), k=.02, disp=bump, **W)
    F.line(spline([(-.05, -.38, 0), (-.1, -.52, 0), (-.085, -.66, 0), (.0, -.77, 0)], 14), [.095 - .0062 * i for i in range(14)], k=.03, disp=bump, c=sh, pat='chitin', flat=(2, .85)); F.line(spline([(.11, -.32, 0), (.2, -.45, 0), (.2, -.6, 0), (.09, -.74, 0)], 14), [.068 - .0044 * i for i in range(14)], k=.012, disp=bump, c=sh, pat='chitin', flat=(2, .85))
    for i in range(6): t = i / 5; F.ell((-.015 + .055 * t, -.46 - .22 * t, 0), (.022 - .002 * i, .02, .024), c=0xb7a988, pat='bone', k=.006).ell((.13 - .02 * t * t * 1.5, -.47 - .2 * t, 0), (.019, .018, .02), c=0xb7a988, pat='bone', k=.006)
    for i in range(9): a = i * .7; F.cap((.015 + .13 * np.cos(a), -.18 - .02 * (i % 3), .105 * np.sin(a)), (.015 + .18 * np.cos(a), -.17 - .02 * (i % 3), .145 * np.sin(a)), .019, .002, k=.01, c=sh, pat='chitin')
    chain(F, [(.12, -.05, .06), (.02, -.09, .13), (-.11, -.11, .05), (-.08, -.13, -.1), (.06, -.12, -.13)], .03); barnacles(F, spots(F, 14, 5, lambda p, n: p[1] > -.42 and p[1] < -.1, gap=.036), 5, 1.4)
    for d in (0, 1): T.line(spline([(.1, .5, .17), (.26, .3, .1 + .03 * d), (.27, .14 - .04 * d, -.08), (.1, .06 - .03 * d, -.22), (-.14, .06, -.2)], 24), .022, c=0x7a6a4a, pat='leather', k=.004, disp=lambda X, Y, Z: .005 * np.sin((X - Z) * 150 + Y * 120))
    loose(drape(.09, -.5, .225, .32, 0x3f3a30, n=10, amp=.045, seed=8, rag=.17, rows=38, seg=180, th=.01), B, 'pelvis'); m = metalc(0x7a5230, .3); hooksign(P, (.265, .0, 0), (1, .1, 0), .11, m, 'gold', r=.0115); belt(B, C['leatherD'], r=.24, buckle=False, pouch=False, w=.03); trousers(B, 0x33312a); [barnacles(T, spots(T, 34, 6, lambda p, n: p[1] > .5 and n[1] > .2, gap=.04), 6, 1.9)]; kelp(T, (.13, .42, .3), 5, .34, 6, .06); kelp(T, (.12, .42, -.32), 5, .3, 7, .06); shackle(B.p('shN'), -.33, .085); shackle(B.p('faN'), -.23, .078); fishy(B, BLUE, .042, 41, .9, relief=1.2); B.weapon = 'none'; return B

FOES = {f.__name__: f for f in (sea_shackled, sea_cannon, sea_anchor, sea_octopus, sea_helmsman, sea_netted, sea_crab)}
