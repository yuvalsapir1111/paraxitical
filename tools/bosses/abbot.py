from studio import *
from cast import chain, candle, beads

GOLD, DGOLD = 0xb08a48, 0x7a5a28


def bellAbbot():
    """the Bell Abbot: the last bell has swallowed his head. Through the crack: a starved face and two embers"""
    B = Body(skin=0xb09c86, scale=2.0, eyes=0xff7a2a, eyeGlow=True, chest=[.165, .2, .225], belly=[.12, .14, .14], sw=.25, hand=1.42, head=1.12, arm=[.07, .05, .052, .038], ua=.32, fa=.3)
    torso(B); pelvis(B); arms2(B, gaunt=False, curl=.35, spread=1., long=1.2, nl=1.5); H = head(B, jaw=.8, nose=1.2, brow=1.5, cheek=1.35, age=1, gaunt=2.4, mouth=2.2, lips=0, red=.3); T, P = B.p('torso'), B.p('pelvis')
    # ---- the habit: heavy, wet at the hem; over it a cope of black wool with gold bands, dragging behind him
    robe, cope = 0x4d1a18, 0x231c1d; coat(B, robe, 'cloth', .02, creases(.008, 15), sleeves=.2, top=.5)
    def hem(t, u, X, Y, Z, c):
        k = 1 - .5 * smooth(.5, 1, t); c = c * k[:, None]; w = weave('vine')(u * 40, (t - .8) / .075); band = (t > .8) & (t < .875); edge = (np.abs(t - .795) < .006) | (np.abs(t - .88) < .006)
        return np.where((band & w | edge)[:, None], rgb(GOLD) * .8, np.where(band[:, None], c * .55, c))
    goldy = lambda f: (lambda t, u: np.where(f(t, u), PAT['gold'], PAT['cloth']))
    B.x('pelvis', drape(.07, -.925, .17, .42, robe, n=12, amp=.075, seed=3, rag=.012, puddle=.07, col=hem, pats=goldy(lambda t, u: (t > .8) & (t < .875) & weave('vine')(u * 40, (t - .8) / .075) | (np.abs(t - .795) < .006) | (np.abs(t - .88) < .006)), seg=420, rows=100, sx=.95, sz=1.12, bell=1.05))
    def orph(t, u): return np.minimum(u, 1 - u)  # distance from the front edges
    def ccol(t, u, X, Y, Z, c):
        e = orph(t, u); b = e < .055; w = weave('dia')(e / .055, t * 26); ln = (np.abs(e - .055) < .005) | (e < .005); c = c * (1 - .45 * smooth(.55, 1, t))[:, None]; rust = smooth(.1, .5, noise(u * 30, t * 12, 2))[:, None] * .4
        return np.where((b & w | ln)[:, None], rgb(GOLD) * (1 - rust) + rgb(DGOLD) * rust, np.where(b[:, None], rgb(0x5a1614), c))
    cp = lambda t, u: ((orph(t, u) < .055) & weave('dia')(orph(t, u) / .055, t * 26)) | (np.abs(orph(t, u) - .055) < .005) | (orph(t, u) < .005)
    # shoulders of the cope: a stiff yoke, then the fall
    B.x('torso', drape(.47, -.985 + .0, .19, .56, cope, n=13, amp=.085, seed=8, rag=.03, arc=(.62, 2 * np.pi - .62), train=.38, puddle=.05, col=ccol, pats=goldy(cp), seg=420, rows=110, th=.012, sx=.92, sz=1.42, bell=.62, cx=-.035))
    # a hood of the cope thrown back, and a pallium of white wool with black crosses
    T.line([(.09, .5, .16), (-.06, .52, .19), (-.17, .47, .1), (-.2, .44, 0), (-.17, .47, -.1), (-.06, .52, -.19), (.09, .5, -.16)], [.035, .05, .06, .065, .06, .05, .035], c=clothc(cope, 4), pat='cloth', k=.03, rough=(.012, 14))
    pal = lambda X, Y, Z: np.where((((np.abs(Z) < .0055) & (np.abs((Y + .03) % .17 - .085) < .034)) | ((np.abs((Y + .03) % .17 - .095) < .0055) & (np.abs(Z) < .021)) | (np.abs(np.abs(Z) - .036) < .003))[..., None], rgb(0x2a1412), rgb(0xa89a7c) * (1 + .16 * noise(X * 30, Y * 14, Z * 30) - .35 * smooth(.0, -.6, Y))[..., None])
    for s in (1, -1): T.line([(-.05, .53, .13 * s), (.08, .51, .15 * s), (.155, .43, .1 * s), (.2, .34, .0)], .03, c=0xb3a68a, pat='cloth', k=.005, flat=(0, .5))
    # its long end: a short piece on the breast, the rest hangs from the hips, so it stays on the habit when he bends
    for part, y0, y1, n in (('torso', .35, .05, 60), ('pelvis', .125, -.56, 130)):
        off = 0 if part == 'torso' else .06; R = []; U_ = np.linspace(-1, 1, 60)
        for y in np.linspace(y0, y1, n):
            yt = y - off; t = np.clip((.35 - yt) / .97, 0, 1); x = np.interp(yt, [-.62, .02, .1, .22, .35], [.565, .245, .232, .255, .212]) + .006 * np.sin(U_ * 3 + t * 9); R.append(np.stack([x, np.full(60, y), U_ * (.041 + .004 * t)], 1))
        B.x(part, loft(R, lambda X, Y, Z, off=off: pal(X, Y - off, Z), 'cloth', closed=False, thick=.008, flip=True))
    # the hem of little bells he wears round his shoulders
    bz = blotch(C['bronze'], 0x4b5a4c, 16, .1, .5)
    for i, a in enumerate(np.linspace(-1.25, 1.25, 11)): r = .2 + .03 * np.cos(a); q = (np.cos(a) * r - .0, .315 - .045 * np.cos(a * 1.1) + .06 * abs(a) ** 2 * .5, np.sin(a) * .262); bellshape(T, q, .052, .03, bz, .005)
    T.line([(np.cos(a) * (.2 + .03 * np.cos(a)), .325 - .045 * np.cos(a * 1.1) + .06 * abs(a) ** 2 * .5, np.sin(a) * .262) for a in np.linspace(-1.35, 1.35, 23)], .0075, c=C['leatherD'], pat='leather', k=.003)
    # ---- the bell. Its own shape, relief of pointed arches, a torn mouth in front, a crack that glows
    yT, yL = .47, -.075; CX = -.012
    prof = lambda Y: .135 + .062 * np.sqrt(np.clip((yT - Y) / .5, 0, 1)) + .135 * np.clip((yT - Y) / (yT - yL), 0, 1) ** 3.6
    vd = lambda X, Y, Z: np.clip(rgb(0x7d5b2c) * (1 + .2 * fbm(X * 20, Y * 20, Z * 20))[..., None] * (1 - smooth(-.05, .55, fbm(X * 11 + 5, Y * 2.6, Z * 11))[..., None]) + rgb(0x52695c) * smooth(-.05, .55, fbm(X * 11 + 5, Y * 2.6, Z * 11))[..., None], 0, 1)
    def relief(X, Y, Z):
        a = np.arctan2(Z, X - CX); n = 14; q = (a / (2 * np.pi) * n) % 1 - .5; w = 2 * np.pi * .2 / n; d = np.zeros_like(X)
        y = (Y - .19) / .1  # an arcade of pointed arches round the waist
        arch = np.abs(np.hypot(np.abs(q) * w + .02, np.maximum(Y - .235, 0)) - .045); col = np.where(Y < .235, np.abs(np.abs(q) * w - .025), arch); d += .0055 * smooth(.006, .002, col) * ((Y > .145) & (Y < .285))
        for yy, hh in ((.135, .006), (.3, .006), (.318, .004), (.03, .005), (.012, .004), (-.045, .008)): d += .0065 * smooth(hh, hh * .4, np.abs(Y - yy))
        s = (a / (2 * np.pi) * 46) % 1 - .5; g = noise(np.floor(a / (2 * np.pi) * 46) * 5.3, 1, 1); d += .0045 * ((np.abs(s) < .3) & (np.abs(Y - .083) < .02) & (np.abs(np.abs(s) - .18 * np.abs(g)) < .11) | (np.abs(Y - .083 - .012 * g) < .004) & (np.abs(s) < .3))  # letters nobody can read
        return d
    def gap(X, Y, Z):  # the broken mouth: a jagged pointed arch in front, a crack running up from it
        a = np.arctan2(Z, X - CX) + .34; w = .7 * np.clip((.262 - Y) / .28, 0, 1) ** .5 + .16 * smooth(.05, -.08, Y); jag = .11 * noise(Y * 32, 3, 1) + .07 * noise(Y * 75, 8, np.sign(Z)); cr = .034 + .016 * noise(Y * 60, 1, 1) - .02 * smooth(.3, .42, Y); mid = .13 * noise(Y * 17, 5, 5) * smooth(.22, .3, Y)
        g = np.where(Y < .262, np.maximum(np.abs(a) - np.maximum(w + jag * smooth(.0, .1, w), cr), -9), np.where(Y < .42, np.abs(a - mid) - cr, 9)); return g * .2
    def shell(X, Y, Z):
        r = np.hypot(X - CX, Z); return np.maximum(np.abs(r - prof(Y) - .5 * relief(X, Y, Z)) - .0135 - .5 * relief(X, Y, Z) - .008 * np.clip((.0 - Y) / .07, 0, 1), np.maximum(yL - Y, Y - yT)) * .8
    H.fn((-.4, yL - .01, -.38), (.38, yT + .01, .38), lambda X, Y, Z: np.maximum(shell(X, Y, Z), -gap(X, Y, Z)), c=vd, pat='gold', k=.002, soft=False)
    H.ell((CX, yT, 0), (.142, .055, .142), c=vd, pat='gold', k=.006).tor((CX, yT + .012, 0), .118, .009, c=vd, pat='gold', k=.004).cyl((CX, yT + .07, 0), .035, .03, c=vd, pat='gold', k=.01)
    for i in range(6): a = i * np.pi / 3 + .3; H.line([(CX + np.cos(a) * .03, yT + .05, np.sin(a) * .03), (CX + np.cos(a) * .078, yT + .07, np.sin(a) * .078), (CX + np.cos(a) * .07, yT + .115, np.sin(a) * .07), (CX + np.cos(a) * .02, yT + .12, np.sin(a) * .02)], .012, c=vd, pat='gold', k=.004)
    # dark inside; the bent iron collar that the lip rests on; bolts
    H.fn((-.3, -.05, -.3), (.3, .43, .3), lambda X, Y, Z: np.maximum(np.maximum(np.abs(np.hypot(X - CX, Z) - prof(Y) + .021) - .005, .06 - (Y + .1)), Y - .42) * .8, c=0x0c0806, pat='none', k=.002, clip=lambda X, Y, Z: .02 + X - .02 - .1 * 0 - .06)
    # a corona of iron with candles, driven round the bell's shoulder, and an iron cross on top
    ir = metalc(C['iron'], .3); yc = .4; H.tor((CX, yc, 0), .245, .008, w=.011, c=ir, pat='metal', k=.003, soft=False)
    lit = B.p('flames'); glow = []
    for i in range(10):
        a = i / 10 * 2 * np.pi + .31; q = (CX + np.cos(a) * .245, yc, np.sin(a) * .245); hh = [.07, .1, .05, .085, .06, .11, .055, .09, .065, .095][i]; H.cap((CX + np.cos(a) * .15, yc + .01, np.sin(a) * .15), q, .006, c=ir, pat='metal', k=.003).cyl((q[0], yc + .012, q[2]), .026, .005, c=ir, pat='metal', k=.003)
        candle(H, q[0], yc + .01, q[2], hh, .0165, i); flame(lit, (q[0], yc + .01 + hh + .012, q[2]), .05, i); glow.append(['head', q[0], yc + .045 + hh, q[2], 0xff8a3a, .085])
        rs = np.random.RandomState(i); aa = a + .12 * rs.randn(); H.line([(CX + np.cos(aa) * (prof(y) + .012), y, np.sin(aa) * (prof(y) + .012)) for y in np.linspace(yc - .01, yc - .1 - .14 * rs.rand(), 6)], [.013, .011, .009, .0085, .0095, .012], c=lambda X, Y, Z: rgb(C['wax']) * (.8 + .2 * noise(X * 30, Y * 14, Z * 30))[..., None], pat='none', k=.006)
    H.cap((CX, yT + .1, 0), (CX, yT + .33, 0), .012, .009, c=ir, pat='metal', k=.006).cap((CX, yT + .235, -.07), (CX, yT + .235, .07), .0095, c=ir, pat='metal', k=.004).tor((CX, yT + .235, 0), .036, .005, c=ir, pat='metal', k=.003, rot=(0, 0, 1.57))
    for q, d in (((0, .33, 0), (0, 1, 0)), ((0, .235, .07), (0, 0, 1)), ((0, .235, -.07), (0, 0, -1))): q = V3(CX, yT + q[1], q[2]); d = V3(*d); H.cap(q, q + d * .035, .014, .001, c=ir, pat='metal', k=.003)
    # embers in the crack and behind the face
    em = B.p('ember'); em.fn((.08, .255, -.12), (.2, .43, .04), lambda X, Y, Z: np.maximum(np.maximum(np.abs(np.hypot(X - CX, Z) - prof(Y) + .006) - .004, gap(X, Y, Z) - .0005), .262 - Y) * .8, c=lambda X, Y, Z: rgb(0xe0400c) * (.55 + .45 * noise(X * 0, Y * 40, 3))[..., None], k=.002)
    # ---- chains: from the bell's lip down over chest and back, his penance
    for z, y in ((.2, -.0), (-.2, .0)): chain(H, [(.17, -.07, z), (.2, -.14, z * .98), (.2, -.22, z * .93)], .024); bellshape(H, (.2, -.235, z * .93), .085, .045, bz, .007)
    chain(T, [(.13, .5, .16), (.215, .36, .15), (.235, .2, .06), (.225, .12, -.05), (.2, .06, -.17), (.05, .04, -.21)], .024)
    # belt of rope and a ring of keys, a chained book
    rope(B, 0x6a5a40, y=.07, r=.17, tail=False); Pk = B.p('pelvis')
    Pk.tor((.13, -.03, .2), .034, .004, c=ir, pat='metal', k=.002, rot=(1.2, 0, .5)); [Pk.cap((.13 + .01 * i, -.06, .2 + .012 * i), (.14 + .02 * i, -.17, .215 + .02 * i), .006, c=ir, pat='metal', k=.002).box((.142 + .02 * i, -.165, .222 + .02 * i), (.004, .012, .014), c=ir, pat='metal', k=.002) for i in (-1, 0, 1)]
    # ---- wide sleeves, lined in red, torn
    for _, f, s in ARMS:
        l = B.sp['fa']; B.x(f, drape(.02, -l * .82, B.sp['arm'][2] + .024, .118, robe, n=6, amp=.03, seed=5 + s, rag=.05, rows=40, seg=150, sx=1.15, sz=.9, bell=1.5, train=.09, pats=goldy(lambda t, u: (t > .8) & (t < .86)), col=lambda t, u, X, Y, Z, c: np.where(((t > .8) & (t < .86))[:, None], rgb(GOLD) * .8, c * (1 - .3 * smooth(.5, 1, t))[:, None])))
        F = B.p(f); F.tor((0, -l * .93, 0), .046, .0085, w=.012, c=ir, pat='metal', k=.003, soft=False)
    chain(B.p('faN'), [(.02, -.29, .045), (.05, -.38, .05), (.045, -.5, .045)], .017)
    # rings and beads in the open hand
    # ---- the crozier: black iron, a thorned crook, the smallest of his bells inside it
    W = B.p('staff'); wd = blotch(0x2f231b, 0x16100d, 12); W.cap((-.62, 0, 0), (.62, 0, 0), .0165, .0185, c=wd, pat='wood', k=.003, rough=(.003, 20))
    for x in (-.6, -.3, .22, .45, .6): W.tor((x, 0, 0), .02, .007, w=.008, c=GOLD, pat='gold', k=.002, rot=(0, 0, 1.57), soft=False)
    W.ell((.67, 0, 0), (.055, .04, .04), c=GOLD, pat='gold', k=.01).cap((-.62, 0, 0), (-.74, 0, 0), .016, .002, c=ir, pat='metal', k=.004)
    for i in range(6): a = i * np.pi / 3; W.cap((.67, np.cos(a) * .035, np.sin(a) * .035), (.7, np.cos(a) * .075, np.sin(a) * .075), .009, .001, c=ir, pat='metal', k=.003)
    cr = [np.array([.72 + .17 + np.cos(a) * r, .0 + np.sin(a) * r + .0, 0]) for a, r in zip(np.linspace(np.pi, np.pi - 8.2, 40), np.linspace(.17, .055, 40))]; W.line([(.68, 0, 0)] + cr, [.02] + list(np.linspace(.021, .011, 40)), c=lambda X, Y, Z: rgb(GOLD) * (.75 + .3 * noise(X * 25, Y * 25, Z * 25))[..., None], pat='gold', k=.004)
    for i in range(1, 25, 3): d = unit(cr[i] - V3(.89, 0, 0)); W.cap(cr[i], cr[i] + d * .05 + (cr[i] - cr[i - 1]) * .6, .0105, .001, c=ir, pat='metal', k=.004)
    bellshape(W, (.9, -.005, 0), .075, .042, bz, .006, axis=(-.94, -.34, 0))
    a = -.0; B.opts = dict(face=.62, attach=dict(staff=['faF', [.012, -B.sp['fa'] - .055 * B.sp['hand'], 0]]), tilt=dict(staff=.35), lit=dict(flames=['head', [0, 0, 0], 1.6], ember=['head', [0, 0, 0], 1.15]), glow=glow); B.weapon = 'none'; return B
