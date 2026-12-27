"""the people the great ones are made of: faces, reaching arms, hooded monks. Each is a Stamp (studio.py)"""
from studio import *

def scream(H, sk, wide=1., teeth=0xb3a27c, k=.016):
    """a jaw dropped as far as it goes"""
    K = dict(c=sk, pat='skin'); w = wide; H.ell((.098, -.036 * w, 0), (.024, .02, .029), k=.02, **K)
    for s in (1, -1): H.line([(-.004, .065, .072 * s), (.028, .012, .066 * s), (.085, -.032 * w, .024 * s)], [.021, .02, .019], k=.022, **K).cap((.112, .07, .018 * s), (.098, .0, .037 * s), .012, .011, k=.012, **K)
    H.sub('ell', at=(.128, .02, 0), r=(.06, .046 * w, .0275), c=0x160605, k=.007).ell((.085, -.012 * w, 0), (.03, .011, .016), c=0x5a1a16, pat='wet', k=.004)
    for i in range(7): z = (i - 3) * .0071; x = .137 - 9 * z * z; H.cap((x - .002, .066 - 6 * z * z, z), (x, .0545 - 5 * z * z, z), .0042, .003, c=teeth, pat='bone', k=.0015).cap((x - .013, -.022 * w + 5 * z * z, z), (x - .009, -.0095 * w + 4 * z * z, z), .004, .0028, c=teeth, pat='bone', k=.0015)

def eyes(H, c=0xb7b2a2, r=.0152):
    for s in (1, -1): H.ell((.1055, .124, .042 * s), r, c=c, pat='wet' if c != 0x14090a else 'none', k=.0015)

def sewn(H, sk, th=0x1a1210):
    for s in (1, -1):
        H.ell((.105, .1245, .043 * s), (.017, .013, .024), c=sk, pat='skin', k=.008)
        for i in range(5): z = (.025 + .009 * i) * s; x = .122 - 7 * (abs(z) - .03) ** 2 * 3; H.cap((x, .136, z), (x + .002, .113, z + .003), .0017, c=th, pat='leather', k=.001)

def monk_face(i, *a): return kept('monk%d' % i, lambda: _monk_face(i, *a))
def drowned_face(i, *a): return kept('drowned%d' % i, lambda: _drowned_face(i, *a))
def reach(c, seed=0, L=(.24, .22), h=1., curl=.5, bend=(.35, .0), res=.005, side=1, sleeve=None): return kept('reach-%x-%s' % (c, '_'.join(str(q) for q in (seed, *L, h, curl, *bend, side, sleeve))), lambda: _reach(c, seed, L, h, curl, bend, res, side, sleeve))

def _monk_face(i, c=0xb79d86, res=.0046):
    """i: which singer"""
    B = Body(skin=mix_int(c, [0xd6c4ae, 0x9c8270, 0xc9a68c, 0x8f8478, 0xbba290, 0xcab59f][i % 6], .55), eyes=0); j = [1., .85, 1.2, .9, 1.1, .8][i % 6]
    if i >= 6: hood(B.p('head'), [0x3a2a22, 0x4a1f1a, 0x2e2826][i % 3], deep=.0, seed=i)
    H = head(B, jaw=j, nose=[1.1, 1.4, .9, 1.2, .8, 1.3][i % 6], brow=[1.2, 1., 1.5, 1.3, 1.1, .9][i % 6], cheek=1.2, age=[.9, .5, .7, 1, .4, .8][i % 6], gaunt=[1.6, 2.2, .8, 2., 1.2, 1.8][i % 6], lips=0, seed=i * 3, red=.8, ears=True); sk = skinc(B.sp['skin'], i)
    if i % 6 != 3: scream(H, sk, [1., 1.15, .85, 0, .95, 1.1][i % 6])
    sewn(H, sk) if i % 6 in (1, 4) else eyes(H, 0xb9b3a0 if i % 6 != 5 else 0x14090a)
    if i % 3 != 2 and i < 6: hair(H, [0x3d2c20, 0x55463a, 0x2a211b][i % 3], 'tonsure', seed=i)
    return Stamp(H, res, (-.0, .1, 0))

def mix_int(a, b, t): c = (mix(a, b, t) * 255).astype(int); return int(c[0]) << 16 | int(c[1]) << 8 | int(c[2])

def _drowned_face(i, res=.0046):
    c = [0x9aa19e, 0x8a9292, 0xa8a59a, 0x7f8788, 0x99a0a4][i % 5]; B = Body(skin=c, eyes=0); H = head(B, jaw=[.8, 1.1, .9, 1., .75][i % 5], nose=[.8, 1.2, 1., .7, .9][i % 5], brow=[.8, 1.3, 1., 1.2, .7][i % 5], cheek=1.25, age=[.3, .8, .6, 1, .2][i % 5], gaunt=[2., 1.6, 2.4, 2.2, 1.8][i % 5], lips=0, red=.1, seed=i); sk = skinc(c, i)
    if i % 5 != 2: scream(H, sk, [.85, 1.1, 0, 1., .8][i % 5])
    eyes(H, 0xc3c8c6); hair(H, 0x1d1b19, 'crop', seed=i)
    if i % 5 in (0, 4): locks(H, [[(.02, .25, .05 * s), (.06, .21, .085 * s), (.07, .12, .1 * s), (.075, .0, .09 * s), (.06, -.08 - .02 * j, (.07 + .012 * j) * s)] for s in (1, -1) for j in range(3)] + [[(.07, .235, .02), (.115, .19, .03), (.135, .12, .045), (.13, .03, .05)]], 0x1d1b19, .0105, .004, i, 'hair')
    return Stamp(H, res, (-.0, .1, 0))

def _reach(c, seed=0, L=(.24, .22), h=1., curl=.5, bend=(.35, .0), res=.005, side=1, sleeve=None):
    """an arm that reaches out along +x, elbow bent; origin at the shoulder"""
    P = Sculpt(); sk = skinc(c, seed); e = V3(L[0], bend[1], 0); d = V3(np.cos(bend[0]), np.sin(bend[0]), .1 * side); w = e + d * L[1]; bony_arm(P, (0, 0, 0), e, .045, .034, sk); bony_arm(P, e, w, .036, .024, sk)
    hand_open(P, w - d * .01, d, (.1, -1, .1), h, sk, curl, .9, 0x35302a, side, seed=seed, long=1.1)
    if sleeve: P.cap((0, 0, 0), e + d * .05, .056, .062, c=clothc(sleeve, seed), pat='cloth', k=.006, disp=creases(.008, 14, 30), soft=False)
    return Stamp(P, res)
