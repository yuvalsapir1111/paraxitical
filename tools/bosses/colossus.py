from studio import *
from cast import chain
import crowd

def choirColossus():
    """the Choir Colossus: a thousand monks grown into one body, singing; the organ of their church stands in its back"""
    c = 0x957a6c; B = Body(skin=c, scale=1.9, eyes=0, chest=[.235, .235, .33], belly=[.25, .22, .31], pelvis=[.21, .14, .27], sw=.36, hw=.14, arm=[.12, .1, .1, .078], leg=[.12, .095, .095, .07], ua=.37, fa=.36, neck=.1, hand=1.95, foot=1.4, hipY=.9, head=1.12)
    sk = skinc(c, 4); torso(B); pelvis(B); T, P = B.p('torso'), B.p('pelvis'); K = dict(c=sk, pat='skin'); rs = np.random.RandomState(4); M = [crowd.monk_face(i) for i in range(9)]; tone = lambda q: np.clip((q - .32) * 1.35 + .27, 0, 1) * [.98, .91, .85]
    # the back is a hill of bent spines
    T.ell((-.16, .33, 0), (.2, .24, .3), k=.08, **K)
    for z in (-.15, 0, .15):
        for i in range(8): a = i / 7; T.ell((-.335 + .1 * (a - .45) ** 2 * 3 + abs(z) * .25, .06 + .44 * a, z * (1 - .25 * a)), (.03, .021, .021), k=.018, **K)
    # ---- the choir: one great face in the breast, the rest pressed in round it, every one of them singing
    def on(y, a, out=.0):  # a point on the body at height y, angle a, and its outward direction
        R = B.sp['chest'] if y > .2 else B.sp['belly']; ry = .3 if y > .2 else .1; q = np.sqrt(max(.2, 1 - ((y - ry) / (R[1] * 1.25)) ** 2)); n = unit((np.cos(a) / R[0], .7 * (y - ry) / R[1] ** 1.5, np.sin(a) / R[2])); return V3(np.cos(a) * R[0] * q, y, np.sin(a) * R[2] * q) + n * out, n
    glow = []
    def sing(P_, i, at, R, s, joint, ember=True, k=.012):
        M[i].put(P_, at, R, s, k=k, tone=tone)
        if ember and i % 6 != 3 and joint == 'torso': q = np.asarray(at) + R @ (V3(.066, -.078, 0) * s); glow.append([joint, *(q + R @ V3(.03 * s, 0, 0)), 0xb8400c, .1 * s])
    big = frame((1, .1, 0)); sing(T, 0, (.215, .285, 0), big, 1.5, 'torso')
    for i, y, a, s, ro in ((1, .36, .98, 1., .25), (2, .33, -1.0, 1.05, -.2), (4, .12, .62, .92, -.35), (5, .1, -.6, .95, .3), (7, .03, .02, .84, .1), (3, .16, 1.38, .85, .5), (6, .14, -1.36, .9, -.45), (8, .42, .5, .66, -.2), (4, .43, -.52, .64, .3), (2, -.02, 1.02, .74, .2), (1, -.03, -1.0, .74, -.3), (5, .24, 1.9, .84, .1), (0, .26, -1.95, .8, -.1), (8, .02, 1.75, .74, 0), (3, .0, -1.8, .72, .2)):
        q, n = on(y, a); sing(T, i, q - n * .012, frame(n + V3(0, .12, 0), (0, 1, 0), ro), s, 'torso')
    for i, x, y, z, d, s in ((6, -.14, .56, .2, (.5, .9, .5), .84), (2, -.16, .55, -.21, (.4, 1, -.5), .86), (5, -.28, .5, .02, (-.5, .9, .1), .8)): sing(T, i, (x, y, z), frame(d, (-1, .4, 0)), s, 'torso')
    # hands that hold on to the neighbour, hands that pray
    A = [crowd.reach([0x9a8272, 0x8d7466, 0xa08c7a, 0x826c5e][i], i + 10, (.17, .16), 1.05, .75, (.9 - .45 * i, 0), side=1 if i % 2 else -1, sleeve=[None, 0x3a2a22, 0x4a1f1a, None][i]) for i in range(4)]
    for i, (y, a, d, ro) in enumerate((( .47, .75, (-.1, -.8, -.9), .2), (.45, -.8, (0, -.8, .9), -.2), (.2, .95, (.5, -.7, -.7), 1.2), (.22, -.92, (.5, -.75, .7), -1.2), (.0, 1.35, (.6, .7, -.4), .3), (.02, -1.3, (.6, .7, .5), -.3), (.33, 2.3, (-.6, .8, -.1), 0), (.3, -2.3, (-.6, .7, .2), 0), (-.02, .4, (.7, .9, -.2), .5))):
        q, n = on(y, a); A[i % 4].put(T, q - n * .02, frame(d, n, ro), .92, k=.02, tone=tone)
    # ---- the head: three faces with one skull, a fourth that sings to the roof
    H = B.p('head'); H.ell((-.03, .165, 0), (.115, .125, .1), k=.05, **K).cap((-.02, .06, 0), (-.06, -.06, 0), .1, .13, k=.05, **K)
    f0 = frame((1, .16, 0)); M[2].put(H, (.034, .1, 0), f0, 1.12, k=.014); M[1].put(H, (-.055, .1, .062), frame((-.35, .18, 1), (0, 1, 0), .12), .93, k=.016); M[4].put(H, (-.055, .1, -.062), frame((-.35, .18, -1), (0, 1, 0), -.12), .93, k=.016)
    q = V3(.034, .1, 0) + f0 @ (V3(.082, -.082, 0) * 1.12); hl = B.p('hymnH'); glow.append(['head', *(q + V3(.03, 0, 0)), 0xc04a10, .13])
    for s in (1, -1): e = V3(.034, .1, 0) + f0 @ (V3(.119, .024, .042 * s) * 1.12); hl.ell(e + f0 @ V3(.006, 0, 0), .0095, c=0xffb050, k=.001); glow.append(['head', *(e + V3(.01, 0, 0)), 0xffa040, .045])
    # a crown of thorns shared by all of them
    th = blotch(0x3a2b20, 0x1a120d, 20)
    for j in range(3): H.line([(-.01 + np.cos(a) * .146, .222 + .012 * np.sin(a * 3 + j * 2.1), np.sin(a) * (.132 + .004 * j)) for a in np.linspace(0, 2 * np.pi, 41)], .0075, c=th, pat='wood', k=.003)
    for i in range(30): a = i / 30 * 6.283 + .1 * rs.randn(); d = unit((np.cos(a), .9 * rs.randn(), np.sin(a))); o = V3(-.01 + np.cos(a) * .147, .222, np.sin(a) * .134); H.cap(o, o + d * .045, .006, .0006, c=th, pat='wood', k=.002)
    # ---- arms: bundles of arms
    arms2(B, near='open', far='open', curl=.5, spread=.9, long=1.02, nail=0x3a2a20, nl=1.1)
    for u, f, s in ARMS:
        U, F = B.p(u), B.p(f); ua, fa = B.sp['ua'], B.sp['fa']; sing(U, 7 if s > 0 else 1, (.0, -.02, .1 * s), frame((.35, .35, s), (0, 1, 0), .15 * s), 1.02, u); M[2 if s > 0 else 4].put(U, (.085, -.2, .03 * s), frame((1, .1, .4 * s), (0, 1, 0), .4 * s), .76, k=.012, tone=tone); M[5 if s > 0 else 8].put(F, (.05, -.1, .05 * s), frame((.7, .1, .75 * s), (0, 1, 0), -.5 * s), .74, k=.012, tone=tone)
        for j, (a, y0, tw) in enumerate(((.2, -.02, 1.6), (2.3, .0, -1.4), (-2.0, -.04, 1.5))):
            for S_, r0, r1, y1, o in ((U, .105, .09, -ua * .98, 0), (F, .1, .072, -fa * .86, 1.2)): pts = [V3(np.cos(a + o + tw * t) * (r0 + (r1 - r0) * t), y0 + (y1 - y0) * t, np.sin(a + o + tw * t) * (r0 + (r1 - r0) * t)) for t in np.linspace(0, 1, 9)]; S_.line(pts, [.03, .034, .032, .027, .026, .029, .026, .022, .02], c=skinc([0x9a8272, 0x826c5e, 0xa08c7a][j], j), pat='skin', k=.012)
        for j in range(3): a = 1.3 * j * s + .4; w = V3(np.cos(a) * .088, -fa * .5 - .03 * j, np.sin(a) * .088); hand_open(F, w, (.25 * -np.sin(a), -1, .25 * np.cos(a)), -V3(np.cos(a), 0, np.sin(a)), .8, skinc(0x8d7466, j), .35, .7, 0x3a2a20, 1 if j % 2 else -1, seed=j)
        iron = metalc(0x4c4640, .5); F.tor((0, -fa * .93, 0), .084, .012, w=.018, c=iron, pat='metal', k=.004, soft=False); chain(F, [(.07, -fa * .95, .03 * s), (.1, -fa - .1, .05 * s), (.09, -fa - .22, .05 * s)], .024)
    # ---- the organ: ranks of tin pipes standing in the flesh, a broken gothic screen across them
    O = B.p('organ'); tin = metalc(0x8d8a80, .3, 2); dk = metalc(0x55524c, .4, 3); wd = blotch(0x4a3423, 0x24180f, 12)
    for j, (n, x, l0, l1, rr, sp) in enumerate(((11, -.05, .62, 1.06, .036, .98), (8, .04, .4, .62, .026, .74))):
        for i in range(n):
            u = (i + .5) / n * 2 - 1; a = u * sp; L = l0 + (l1 - l0) * (.5 + .5 * np.cos(u * 6.6 + .0 + j)) * (1 - .22 * abs(u)); r = rr * (1.08 - .3 * abs(u)); o = V3(x - .02 * rs.rand(), -.03 - .1 * abs(u), u * .27); d = unit((-.24 - .12 * j * 0, np.cos(a), np.sin(a) * .8)); e = o + d * L; bent = rs.rand() < .2; b = e + V3(.0, 0, .04 * np.sign(u)) if bent else e
            O.cap(o, o + d * L * .24, r * .45, r * .98, c=tin, pat='metal', k=.004).cap(o + d * L * .24, o + d * L * .7, r, r, c=tin, pat='metal', k=.004).cap(o + d * L * .7, b, r, r, c=tin, pat='metal', k=.004); m = o + d * L * .3; f = unit(V3(1, .25, u * .35) - d * (V3(1, .25, u * .35) @ d))
            O.sub('ell', at=m + f * r * .95, r=(r * .55, r * .5, r * .62), c=0x0a0806, k=.003).cap(m + f * r * .9 + d * r * .6 - np.cross(d, f) * r * .6, m + f * r * .9 + d * r * .6 + np.cross(d, f) * r * .6, r * .16, c=tin, pat='metal', k=.002); O.cap(b - d * r * .25, b, r * 1.12, r * 1.12, c=dk, pat='metal', k=.002).sub('cap', a=b - d * r * .4, b=b + d * r * 3, r1=r * .84, r2=r * .84, c=0x080605, k=.002)
    for y, w in ((.17, .5), (.3, .56)): O.line([(.06 - .24 * y + .02 - .1 * abs(q) ** 2, y - .12 * q * q, w * q * .78) for q in np.linspace(-1, 1, 17)], .0145, c=wd, pat='wood', k=.004, flat=(0, .8))
    for i in range(9): u = (i - 4) / 4.; z = u * .39; y = .165 - .12 * u * u; x = .085 - .24 * y - .1 * u * u; O.line([(x, y, z - .046), (x - .02, y + .1, z - .04), (x - .035, y + .165, z)], .0075, c=wd, pat='wood', k=.003).line([(x, y, z + .046), (x - .02, y + .1, z + .04), (x - .035, y + .165, z)], .0075, c=wd, pat='wood', k=.003).cap((x - .035, y + .16, z), (x - .05, y + .235, z * 1.02), .011, .001, c=wd, pat='wood', k=.004)
    for i in range(12): u = rs.uniform(-1, 1); O.line([(.02, -.08, u * .27), (.0 + .04 * rs.rand(), .08, u * .3), (-.04, .16 + .16 * rs.rand(), u * .34)], [.045, .024, .006], k=.03, **K)  # flesh climbing the pipes
    # ---- below: one great habit made of many; hoods and hands in the folds, too many feet under the hem
    robe = 0x43231d; B.x('pelvis', drape(.09, -.8, .27, .56, robe, n=15, amp=.09, seed=14, rag=.07, rows=80, seg=420, sx=.98, sz=1.14, bell=.72, gather=.75, th=.012, col=lambda t, u, X, Y, Z, q: q * (1.05 - .5 * smooth(.45, 1, t))[:, None] * np.where(noise(np.cos(u * 6.283) * 2.2, np.sin(u * 6.283) * 2.2 + 5, 3) > .1, [[1., 1, 1]], [[.62, .74, .84]]).reshape(-1, 3)[:len(t)] if False else q * (1.05 - .5 * smooth(.45, 1, t))[:, None]))
    prof = lambda y: .27 + .29 * np.clip((.09 - y) / .89, 0, 1) ** .72
    for i, a, y, s, ro in ((6, .28, -.3, 1.0, .1), (7, -.62, -.36, 1.04, -.2), (8, 1.25, -.34, 1.0, .2), (6, -1.55, -.28, .98, -.1), (8, -.16, -.58, .92, .25), (7, .85, -.6, .95, -.2), (6, 2.2, -.42, 1., 0), (7, -2.3, -.45, 1., .1), (8, 3.1, -.36, 1.02, 0), (6, -1.15, -.62, .92, .3)):
        q = V3(np.cos(a) * prof(y) * .93, y, np.sin(a) * prof(y) * 1.07); d = V3(np.cos(a), -.05, np.sin(a)); M[i].put(P, q, frame(d, (0, 1, 0), ro), s, k=.02, tone=tone); t = unit(np.cross((0, 1, 0), d)); kk = dict(c=clothc([0x3a2a22, 0x4a1f1a, 0x2e2826][i % 3], i), pat='cloth')
        P.ell(q - d * .05 - V3(0, .11 * s, 0), (.12 * s, .1 * s, .13 * s), k=.05, disp=creases(.008, 14), **kk)
        for z in (1, -1): e = q + t * z * .1 * s - V3(0, .19 * s, 0) + d * .04; h = q + t * z * .012 - V3(0, .115 * s, 0) + d * .135 * s; P.cap(q + t * z * .1 * s - V3(0, .1 * s, 0) - d * .03, e, .042 * s, .037 * s, k=.02, **kk).cap(e, h - (h - e) * .25, .038 * s, .04 * s, k=.012, disp=creases(.005, 20), **kk); hand_open(P, h - V3(0, .02, 0), V3(0, 1, 0) + d * .35, -t * z, .72 * s, skinc(0x8d7466, i), .12, .15, 0x3a2a20, z, seed=i)
    for i in range(30):
        a = i / 30 * 6.283 + .1 * rs.randn(); r = .545 + .03 * rs.randn(); d = V3(np.cos(a + .2 * rs.randn()), 0, np.sin(a + .2 * rs.randn())); q = V3(np.cos(a) * r, -.835, np.sin(a) * r * 1.12); t = unit(np.cross((0, 1, 0), d)); kf = dict(c=skinc([0x8d7466, 0x8f7566, 0xb79d86][i % 3], i), pat='skin'); P.cap(q + V3(0, .1, 0) - d * .02, q, .03, .032, k=.02, **kf).cap(q, q + d * .1 - V3(0, .034, 0), .033, .021, k=.02, **kf); [P.cap(q + d * .1 - V3(0, .038, 0) + t * z * .011, q + d * (.128 - .004 * abs(z + 1)) - V3(0, .044, 0) + t * z * .0125, .0088, .0075, k=.003, **kf) for z in (-2, -1, 0, 1, 2)]
    # the great rosary across them all
    bd = blotch(0x4a2a1a, 0x20120b, 30); path = [(.22, .5, .2), (.335, .33, .24), (.37, .1, .16), (.36, -.03, .02), (.35, .06, -.15), (.31, .28, -.27), (.16, .5, -.24)]; pts = np.array(path); tt = np.linspace(0, len(pts) - 1, 25)
    for i, t in enumerate(tt): j = min(int(t), len(pts) - 2); u = t - j; q = pts[j] * (1 - u) + pts[j + 1] * u; T.ell(q, .021 if i % 6 else .031, c=bd if i % 6 else 0x8a6a34, pat='wood' if i % 6 else 'gold', k=.002)
    g = 0x8a6a34; T.cap((.37, -.05, .02), (.39, -.27, .02), .014, c=g, pat='gold', k=.003).cap((.376, -.11, -.05), (.376, -.11, .09), .013, c=g, pat='gold', k=.003)
    B.res = dict(torso=.0058, uaN=.006, uaF=.006, pelvis=.0072, organ=.0072, head=.005, faN=.0066, faF=.0066); B.opts = dict(face=.3, attach=dict(organ=['torso', [-.27, .42, 0]]), lit=dict(hymnH=['head', [0, 0, 0], 1.1]), glow=glow); B.weapon = 'none'; return B
