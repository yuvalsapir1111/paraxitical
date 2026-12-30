"""what the three traitors turn into at half their health (js/battle/phase2.js, December 30): the Abbot a prince of hell, the Colossus a
butterfly that never finished being a larva; the Mother (mother.py, rage=True) lets her hair rise. Besides the body each file carries `loose`
parts for the scene in between: the Abbot's bare head, the shards of his bell and the cross, the two halves of the cocoon."""
from studio import *
sys.path.append(os.path.join(GAME, 'tools', 'foes'))
from bits import *
from air import sail, nolegs
from flesh import bodyface, grub
from cast import chain, fur
import crowd

GOLD, BRONZE = 0xb08a48, 0x7d5b2c


def hide(seed=0, red=.6, base=0x181011):
    """burnt black, red flesh where it has split"""
    a, b, r, e = rgb(base), rgb(0x48201e), rgb(0xb01d14), rgb(0xe8481e)
    def f(X, Y, Z):
        n = np.abs(noise(X * 9 + seed, Y * 6, Z * 9) + .4 * noise(X * 23, Y * 17 + seed, Z * 23)); cr = (1 - smooth(.015, .1, n))[..., None]; t = smooth(-.12, .34, fbm(X * 4.5 + seed * 3, Y * 3.2, Z * 4.5) + red - .55)[..., None]
        s = smooth(-.8, .9, np.sin((X * .6 + Z) * 120 + 6 * noise(X * 12, Y * 5 + seed, Z * 12) + Y * 22))[..., None]; q = a + (b - a) * smooth(-.4, .5, fbm(X * 12, Y * 12, Z * 12))[..., None]
        q = q * (1 - t) + r * (.45 + .6 * s) * t; return np.clip(q * (1 - cr * .8) + e * (cr * .8 * (.35 + .65 * t)), 0, 1)
    return f


def verdigris(X, Y, Z):
    g = smooth(-.05, .55, fbm(X * 11 + 5, Y * 2.6, Z * 11))[..., None]; return np.clip(rgb(BRONZE) * (1 + .2 * fbm(X * 20, Y * 20, Z * 20))[..., None] * (1 - g) + rgb(0x52695c) * g, 0, 1)


# the bell he wore (abbot.py), for its shards and for what is left of it round his neck
yT, yL, CX = .47, -.075, -.012
bellr = lambda Y: .135 + .062 * np.sqrt(np.clip((yT - Y) / .5, 0, 1)) + .135 * np.clip((yT - Y) / (yT - yL), 0, 1) ** 3.6
def bellwall(X, Y, Z):
    d = 0
    for yy, hh in ((.135, .006), (.3, .006), (.318, .004), (.03, .005), (.012, .004), (-.045, .008)): d = d + .0065 * smooth(hh, hh * .4, np.abs(Y - yy))
    return np.maximum(np.abs(np.hypot(X - CX, Z) - bellr(Y) - .5 * d) - .015 - .5 * d, np.maximum(yL - Y, Y - yT)) * .8


def bellAbbot2():
    """the prince under the bell: black and red, horned, winged, the cross still standing in his breast"""
    B = Body(skin=0x4a1512, scale=2.0, eyes=0xffc24a, eyeGlow=True, chest=[.225, .255, .335], belly=[.135, .165, .175], pelvis=[.13, .115, .175], sw=.375, hw=.135, arm=[.135, .1, .105, .074], leg=[.17, .125, .112, .072], ua=.37, fa=.37, th=.44, sh=.44, hipY=.9, neck=.12, hand=2.1, head=1.3)
    sk, dk = hide(3, .74), hide(9, .3); sp = B.sp; torso(B, sk); pelvis(B, dk); legs(B, dk, feet=False); arms2(B, c=hide(5, .52), near='open', far='open', curl=.75, spread=1.25, long=1.15, nl=3.6, nail=0x0e0a0a); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='skin'); r = rnd(6)
    # ---- starved before, now bursting: strings of muscle, ribs, a spine of spikes
    for s in (1, -1):
        for i in range(5): T.line([(.165 - .008 * i, .2 - .034 * i + .02, .045 * s), (.13 - .01 * i, .215 - .034 * i, .13 * s), (.02, .25 - .034 * i, .2 * s)], .014, k=.014, **K)
        for i in range(4): T.ell((.118, .19 - .052 * i, .042 * s), (.04, .029, .042), k=.012, **K)
        T.line([(.02, .56, .05 * s), (-.03, .5, .14 * s), (-.03, .44, .27 * s)], [.075, .082, .06], k=.04, **K)
        U = B.p('uaN' if s > 0 else 'uaF'); [U.cap((-.02, .04 - .05 * i, .07 * s), (-.06, .13 - .06 * i, (.17 - .015 * i) * s), .03 - .004 * i, .001, c=0x0f0b0b, pat='bone', k=.01) for i in range(3)]
        F = B.p('faN' if s > 0 else 'faF'); [F.cap((-.05, -.06 - .08 * i, .0), (-.15 + .02 * i, -.02 - .08 * i, .02 * s), .024 - .003 * i, .001, c=0x0f0b0b, pat='bone', k=.01) for i in range(3)]
    for i in range(9): y = .56 - .085 * i; x = -.17 + .035 * abs(i - 2.5) / 2.5; (T if y > .0 else P).cap((x, y, 0), (x - .1 + .006 * i, y + .05, 0), .032, .002, c=0x0f0b0b, pat='bone', k=.012)
    # ---- the head: long jaw, fire behind the teeth, two great horns and two that curl
    face(B, sk, 1.25, None, jaw=1.3, nose=.75, brow=1.9, cheek=1.6, age=1., gaunt=2.2, lips=0, red=.2, ears=False)
    for s in (1, -1):
        H.cap((.135, .062, .021 * s), (.137, .012, .02 * s), .0075, .0012, c=0xc8b48c, pat='bone', k=.002).cap((.112, -.035, .024 * s), (.122, .022, .027 * s), .0085, .0012, c=0xc8b48c, pat='bone', k=.002)
        q = spline([(.02, .215, .062 * s), (-.0, .31, .15 * s), (.0, .44, .235 * s), (.06, .57, .235 * s), (.15, .655, .17 * s)], 34); hc = lambda X, Y, Z: mix(0x120d0c, 0x5a4a3c, .55) * (.55 + .55 * smooth(.2, .66, Y))[..., None]
        H.line(q, [(.047 * (1 - (i / 33) ** 1.5) + .003) * (1 + .09 * (i % 3 == 0)) for i in range(34)], c=hc, pat='bone', k=.006)
        q = spline([(-.05, .2, .085 * s), (-.14, .25, .17 * s), (-.19, .16, .24 * s), (-.13, .04, .25 * s), (-.02, .01, .215 * s), (.05, .06, .2 * s)], 30); H.line(q, [(.036 * (1 - (i / 29) ** 1.4) + .003) * (1 + .1 * (i % 3 == 0)) for i in range(30)], c=0x1e1614, pat='bone', k=.006)
        H.cap((-.01, .12, .09 * s), (-.09, .17, .21 * s), .026, .002, flat=(0, .5), k=.012, **K)
        for i in range(3): H.cap((.085 - .02 * i, .235 + .01 * i, (.02 + .02 * i) * s), (.1 - .02 * i, .295 + .012 * i, (.03 + .026 * i) * s), .011, .001, c=0x120d0c, pat='bone', k=.004)
    for i in range(5): z = (i - 2) * .02; H.cap((.09, -.045, z), (.1 - abs(z), -.15 + abs(z) * 1.6, z * 1.2), .014, .002, c=0x120d0c, pat='fur', k=.008)
    light(B, 'maw', 'head', 1.3).ell((.1, .02, 0), (.026, .036, .023), c=0xff6a1a, k=.002); glow(B, 'head', (.17, .02, 0), 0xff5a1a, .16)
    # ---- what is left of the bell: a torn collar of bronze
    def torn(X, Y, Z): a = np.arctan2(Z, X); return np.maximum(bellwall(X * 1.0 + .012, Y - .5, Z * .93), np.maximum(Y - .5 - (.0 + .055 * noise(a * 3.1, 2, 1) + .04 * noise(a * 9, 5, 2)), (.5 - np.abs(a)) * .18))
    T.fn((-.42, .4, -.42), (.42, .66, .42), torn, c=verdigris, pat='gold', k=.003, soft=False)
    chain(T, [(.1, .5, .26), (.24, .36, .2), (.27, .2, .16)], .03); chain(T, [(.05, .5, -.28), (.2, .33, -.24), (.2, .12, -.25), (.21, .0, -.24)], .03)
    # ---- the cross: driven in, twisted, and burning
    n = unit((1, .1, 0)); o = V3(.17, .335, 0); rl = np.radians(38); up = V3(0, np.cos(rl), np.sin(rl)); up = unit(up - n * (up @ n)); g = lambda X, Y, Z: rgb(GOLD) * (.7 + .35 * noise(X * 25, Y * 25, Z * 25))[..., None]
    T.cap(o, o + n * .3, .023, .021, c=g, pat='gold', k=.003).cap(o + n * .2 - up * .15, o + n * .2 + up * .15, .021, c=g, pat='gold', k=.003)
    for q in (o + n * .31, o + n * .2 - up * .16, o + n * .2 + up * .16): T.ell(q, .03, c=g, pat='gold', k=.004)
    T.tor(o + n * .06, .05, .015, c=0x3a0806, pat='wet', k=.01, rot=(0, 0, 1.47)); L = light(B, 'wound', 'torso', 1.35)
    for i in range(9):  # light through the cracks it made
        a = i / 9 * 6.283 + .25 * r.randn(); p = [];
        for j in range(5): d = .045 + .045 * j; y, z = .335 + np.sin(a) * d * .95, np.cos(a) * d * 1.15; a += .24 * r.randn(); x = .2 * np.sqrt(max(.05, 1 - ((y - .3) / .26) ** 2 - (z / .315) ** 2)); p.append((x * 1.01 + .012 + .02 * (abs(y - .335) < .075) * (abs(z) > .03), y, z))
        L.line(p, [.0085, .0075, .006, .0045, .002], c=0xff5a14, k=.001)
    glow(B, 'torso', (.26, .335, 0), 0xff4a12, .34)
    # ---- the last of the cope, burnt short; goat's legs under it, hooves
    def ccol(t, u, X, Y, Z, c): e = np.minimum(u, 1 - u); b = np.abs(np.sin(u * 6.283 * 3)) < .16; w = weave('dia')(u * 60, t * 13); ash = smooth(.55, 1, t)[:, None]; return np.where((b & w)[:, None], rgb(GOLD) * .75, c * (1 - .3 * b[:, None])) * (1 - ash * .75)
    B.x('pelvis', drape(.085, -.44, .165, .27, 0x3a1214, n=9, amp=.05, seed=8, rag=.2, rows=54, seg=280, sx=.95, sz=1.15, bell=.8, gather=.6, col=ccol, pats=lambda t, u: np.where((np.abs(np.sin(u * 6.283 * 3)) < .16) & weave('dia')(u * 60, t * 13), PAT['gold'], PAT['cloth'])))
    P.tor((0, .08, 0), .165, .024, s=1.1, c=0x1c1311, pat='leather', k=.004); chain(P, [(.17, .07, .1), (.2, -.04, .04), (.2, -.03, -.05), (.16, .07, -.12)], .028); flatcross(P, (.2, -.1, 0), (1, 0, 0), .15, GOLD, th=.12)
    for t, h, s in LEGS:
        fur(B, (-.005, -.27, 0), (.115, .19, .11), 0x1d1312, t, 170, 5 + s, .08); fur(B, (-.012, -.13, 0), (.088, .17, .082), 0x1a1110, h, 150, 9 + s, .08); S, y = B.p(h), -sp['sh']
        S.cap((-.01, -.25, 0), (-.0, y + .07, 0), .05, .045, k=.02, c=dk, pat='skin').cap((-.045, y + .13, 0), (-.1, y + .15, 0), .02, .002, c=0x0f0b0b, pat='bone', k=.008)
        S.cap((.0, y + .1, 0), (.04, y + .012, 0), .066, .092, c=0x120d0c, pat='bone', k=.012).box((.03, y - .03, 0), (.2, .03, .2), sub=True, k=.004).sub('cap', a=(.07, y + .06, 0), b=(.16, y - .0, 0), r1=.006, r2=.014, k=.004)
    # ---- the tail
    B.opts.setdefault('attach', {})['tail'] = ['pelvis', [-.11, -.0, 0]]; TL = B.p('tail'); q = spline([(.03, 0, 0), (-.14, -.12, 0), (-.34, -.36, .03), (-.6, -.42, .05), (-.8, -.22, .02), (-.82, .04, -.03), (-.7, .16, -.04)], 40)
    TL.line(q, [.062 * (1 - i / 39) ** .8 + .014 for i in range(40)], k=.015, c=dk, pat='skin'); d = unit(q[-1] - q[-3]); [TL.cap(q[-1] - d * .03, q[-1] + d * .16 + V3(0, .1 * k, 0) - d * .1 * abs(k), .03, .002, c=0x120d0c, pat='bone', k=.01) for k in (-1, 0, 1)]
    for i in range(4, 36, 4): TL.cap(q[i], q[i] + unit(np.cross(q[i + 1] - q[i - 1], (0, 0, 1))) * -.055 * (1 - i / 50), .016, .001, c=0x0f0b0b, pat='bone', k=.006)
    # ---- wings: black bones, a red skin that is torn at the hem
    for s, a, b in ((1, 'wingN', 'tipN'), (-1, 'wingF', 'tipF')):
        tr = lambda t: -.42 + .12 * t + .5 * t ** 2.4 + .16 * np.abs(np.sin(np.pi * t * 4)) ** .7 + .03 * np.sin(t * 90 + s) + .02 * np.sin(t * 210); l0 = lambda t: .12 + .66 * np.sin(np.clip(t, 0, 1) * 1.95) ** .9 - .14 * t ** 4; ld = lambda t, tr=tr, l0=l0: tr(t) + (l0(t) - tr(t)) * np.sqrt(np.clip(1 - t ** 5, 0, 1))
        def skin(t, u, front, X, Y, Z):
            n = np.abs(noise(Y * 9, np.abs(Z) * 7, 3 + s) + .4 * noise(Y * 24, np.abs(Z) * 20, 7)); v = 1 - smooth(.01, .07, n); q = mix(0x7a120f, 0xb82a1a, .5) * (.75 + .5 * smooth(-.4, .5, fbm(Y * 4, np.abs(Z) * 4, 2)))[:, None]; q = q + (rgb(0x1c0a0a) - q) * (v * .7)[:, None]
            e = np.maximum(smooth(.72, 1, u), smooth(.12, 0, u)); f = 1 - np.abs(np.sin(np.pi * t * 4)) ** .5; return q * (1 - .8 * np.maximum(e, f * .55))[:, None] + rgb(0x140c0c) * (.6 * e)[:, None]
        on, nn, o2 = sail(B, a, 'torso', (-.15, .42, .09 * s), s, 1.62, ld, tr, skin, 'wet', 1.36, lambda t: .12 * t, lambda t: .52 * t ** 1.25, lambda t, u: .015 + .012 * (1 - t), .5, tip=b, rows=34, cols=26); W, W2 = B.p(a), B.p(b); BK = dict(c=blotch(0x1b1312, 0x3a1714, 12), pat='bone')
        for t1 in (.25, .5, .75, .995):
            pts = [on(.42 + (t1 - .42) * w, .02 + .93 * w * (1 if t1 < .9 else .0), .012) for w in np.linspace(0, 1, 13)]
            for j, (p, g2) in enumerate(zip(pts, pts[1:])): m = p[2] * s < o2[2] * s + .01; (W if m else W2).cap(p - (0 if m else o2), g2 - (0 if m else o2), .031 - .0019 * j, .029 - .0019 * j, k=.01, **BK)
        W.line([(0, 0, 0), on(.2, .02, .01), on(.42, .02, .012)], [.068, .056, .042], k=.02, **BK); W.cap(on(.42, .02), on(.42, .02) + V3(.07, .17, 0), .034, .002, k=.012, **BK)
    B.opts['wings'] = 'demon'
    # ---- loose parts for the scene: his own head, bare at last
    q = Body(skin=0xb09c86, scale=2.0, eyes=0xff7a2a, head=1.12); N = head(q, jaw=.8, nose=1.2, brow=1.5, cheek=1.35, age=1, gaunt=2.4, mouth=2.2, lips=0, red=.3); sk0 = skinc(0xb09c86, 2); hair(N, 0x6a5f52, 'tonsure', seed=3)
    N.cap((-.03, .02, 0), (-.05, -.13, 0), .066, .1, k=.03, c=sk0, pat='skin').tor((-.01, .205, 0), .118, .012, c=0x7a201a, pat='wet', k=.01)
    for i in range(16): a = -1.5 + 3. * i / 15 + .1 * r.randn(); l = .06 + .12 * r.rand(); N.line([(-.01 + np.cos(a) * .116, .205, np.sin(a) * .104), (-.0 + np.cos(a) * .124, .205 - l * .5, np.sin(a) * .108), (.004 + np.cos(a) * .112, .205 - l, np.sin(a) * .1)], [.0055, .0045, .002], c=0x6a100c, pat='wet', k=.004)
    B.S['bare'] = N
    C0 = B.p('cross'); C0.cap((-.62, 0, 0), (.34, 0, 0), .021, .024, c=g, pat='gold', k=.003).cap((-.62, 0, 0), (-.8, 0, 0), .021, .002, c=metalc(0x6a6764, .3), pat='metal', k=.003).cap((.12, -.2, 0), (.12, .2, 0), .022, c=g, pat='gold', k=.003)
    for q in ((.36, 0, 0), (.12, .215, 0), (.12, -.215, 0)): C0.ell(q, .034, c=g, pat='gold', k=.004)
    C0.ell((.12, 0, 0), (.045, .045, .03), c=0x7a1410, pat='wet', k=.004); cuts = np.array([0, .9, 2.0, 3.0, 4.3, 5.2, 6.283]) - 2.6
    for i in range(6):
        def shard(X, Y, Z, a0=cuts[i], a1=cuts[i + 1]): a = np.arctan2(Z, X - CX) + .16 * noise(Y * 7, 2, 2) + .07 * noise(Y * 21, 4, 4); a = np.where(a < cuts[0], a + 6.283, np.where(a > cuts[-1], a - 6.283, a)); return np.maximum(bellwall(X, Y, Z), np.maximum(a0 + .02 - a, a - a1 + .02) * .2)
        B.p('shard%d' % i).fn((-.4, yL - .01, -.38), (.38, yT + .01, .38), shard, c=verdigris, pat='gold', k=.002, soft=False)
    B.opts['loose'] = ['bare', 'cross', *['shard%d' % i for i in range(6)]]; B.opts['face'] = .55
    B.res = dict(torso=.0066, head=.0054, tail=.0085, wingN=.0085, wingF=.0085, tipN=.0085, tipF=.0085, bare=.0062, cross=.007, thN=.0085, thF=.0085, shN=.0085, shF=.0085, maw=.004, wound=.0036, **{'shard%d' % i: .009 for i in range(6)}); B.weapon = 'none'; return B


RAW = 0xc79580
def choirColossus2():
    """what comes out of the cocoon: the choir with wings. Still half a grub, still wet, and every face of it still singing"""
    c = RAW; B = Body(skin=c, scale=1.9, eyes=0, chest=[.2, .215, .27], belly=[.2, .2, .235], pelvis=[.17, .13, .2], sw=.29, hw=.12, arm=[.085, .066, .066, .05], leg=[.05, .04, .04, .03], ua=.33, fa=.33, neck=.09, hand=1.7, hipY=1.0, head=1.18)
    sk = marbled(c, 4, 0x8e2a2a, .6, 0xa86a5e); torso(B, sk); pelvis(B, sk); legs(B, sk, feet=False); nolegs(B); arms2(B, c=marbled(c, 6, 0x8e2a2a, .5, 0xa86a5e), near='open', far='open', gaunt=True, curl=.8, spread=1.2, long=1.35, nl=2.4, nail=0x2a1410); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='skin'); r = rnd(4); tone = lambda q: np.clip((q - .3) * 1.3 + .3, 0, 1) * [1.0, .84, .78]; glows = []
    B.sp['air'] = [0, 0, 0, 0, .1]
    def on(y, a):
        R = B.sp['chest'] if y > .2 else B.sp['belly']; ry = .3 if y > .2 else .1; q = np.sqrt(max(.2, 1 - ((y - ry) / (R[1] * 1.25)) ** 2)); return V3(np.cos(a) * R[0] * q, y, np.sin(a) * R[2] * q), unit((np.cos(a) / R[0], .7 * (y - ry) / R[1] ** 1.5, np.sin(a) / R[2]))
    # ---- the choir: the great face still in the breast, others pressed out round it
    M = [crowd.monk_face(i) for i in range(9)]
    def sing(Q, i, at, R, s, joint, k=.014, em=True):
        M[i].put(Q, at, R, s, k=k, tone=tone)
        if em and i % 6 != 3: q = np.asarray(at) + R @ (V3(.1, -.078, 0) * s); glows.append([joint, *q, 0xc84810, .11 * s])
    sing(T, 0, (.175, .27, 0), frame((1, .12, 0)), 1.42, 'torso')
    for i, y, a, s, ro in ((1, .37, 1.05, .95, .25), (2, .35, -1.05, 1., -.2), (4, .1, .75, .9, -.35), (5, .09, -.7, .92, .3), (7, -.02, .05, .85, .1), (3, .17, 1.6, .85, .5), (6, .15, -1.6, .88, -.45), (8, .3, 2.3, .8, .2), (1, .28, -2.3, .8, -.2)): q, n = on(y, a); sing(T, i, q - n * .012, frame(n + V3(0, .12, 0), (0, 1, 0), ro), s, 'torso')
    fur(B, (-.03, .45, 0), (.17, .08, .24), 0x8a5a48, n=230, ln=.09, seed=4)
    # ---- the head: three faces on one skull, two horns of a moth, the crown of thorns
    H.ell((-.03, .165, 0), (.115, .125, .1), k=.05, **K).cap((-.02, .06, 0), (-.06, -.06, 0), .1, .12, k=.05, **K); f0 = frame((1, .1, 0)); M[2].put(H, (.034, .1, 0), f0, 1.14, k=.014, tone=tone); M[1].put(H, (-.055, .1, .062), frame((-.2, .16, 1), (0, 1, 0), .12), .95, k=.016, tone=tone); M[4].put(H, (-.055, .1, -.062), frame((-.2, .16, -1), (0, 1, 0), -.12), .95, k=.016, tone=tone)
    el = light(B, 'eyes', 'head', 1.3); glows.append(['head', .17, .015, 0, 0xe05a14, .15])
    for s in (1, -1):
        e = V3(.034, .1, 0) + f0 @ (V3(.119, .024, .042 * s) * 1.14); el.ell(e + f0 @ V3(.006, 0, 0), .0125, c=0xffb050, k=.001); glows.append(['head', *(e + V3(.01, 0, 0)), 0xffa040, .07])
        q = spline([(.06, .24, .035 * s), (.12, .38, .12 * s), (.13, .55, .26 * s), (.05, .68, .42 * s)], 26); H.line(q, [.014 - .0004 * i for i in range(26)], c=0x5a2f22, pat='fur', k=.003)
        for i in range(2, 26): [H.cap(q[i], q[i] + V3(.055 * g - .01, -.045 - .012 * g, .045 * s * g) * (1.25 - abs(i - 13) / 18), .0058, .0012, c=0x9a6a4a, pat='fur', k=.0015) for g in (1, -1)]
    th = blotch(0x3a2b20, 0x1a120d, 20); [H.line([(-.01 + np.cos(a) * .146, .222 + .012 * np.sin(a * 3 + j * 2.1), np.sin(a) * (.132 + .004 * j)) for a in np.linspace(0, 6.283, 41)], .0085, c=th, pat='wood', k=.003) for j in range(2)]
    for i in range(22): a = i / 22 * 6.283; d = unit((np.cos(a), .9 * r.randn(), np.sin(a))); o = V3(-.01 + np.cos(a) * .147, .222, np.sin(a) * .134); H.cap(o, o + d * .05, .007, .0006, c=th, pat='wood', k=.002)
    # ---- a few pipes of the organ still stand in its back
    tin = metalc(0x8d8a80, .4, 2)
    for i in range(6): u = (i + .5) / 6 * 2 - 1; o = V3(-.17, .36 - .06 * abs(u), u * .17); d = unit((-.55, 1, u * .7)); L = .5 - .16 * abs(u) + .06 * r.randn(); w = .03 - .006 * abs(u); T.cap(o, o + d * L, w * .7, w, c=tin, pat='metal', k=.01).sub('cap', a=o + d * (L - w * .4), b=o + d * (L + w * 3), r1=w * .8, r2=w * .8, c=0x080605, k=.002)
    # ---- more arms than it needs, from the ribs down
    A = [crowd.reach([0xb98a78, 0xa87666, 0xc49a86, 0x9c6c5e][i], i + 10, (.2, .2), 1.15, .8, (.7 - .4 * i, 0), side=1 if i % 2 else -1) for i in range(4)]
    for i, (y, a, d, ro, s) in enumerate(((.12, 1.35, (.9, -.5, .55), .2, 1.05), (.1, -1.35, (.9, -.45, -.55), -.2, 1.05), (.0, 1.05, (.8, -.8, .45), .2, .92), (-.01, -1.0, (.8, -.85, -.45), -.2, .92), (.42, 2.2, (-.2, .9, .6), .3, .8), (.4, -2.2, (-.1, .9, -.7), -.3, .8))): q, n = on(y, a); A[i % 4].put(T, q - n * .03, frame(d, n, ro), s, k=.02, tone=tone)
    # ---- the belly: a grub's, ring behind ring, with mouths along its sides
    B.opts.setdefault('attach', {})['belly'] = ['pelvis', [0, -.02, 0]]; G = B.p('belly'); q = spline([(-.02, .06, 0), (-.08, -.18, 0), (-.2, -.42, 0), (-.27, -.68, 0), (-.18, -.92, 0), (.02, -1.03, 0)], 11); wd = lambda t: .275 * np.sin(np.pi * (.24 + .7 * t)) ** .8
    for i in range(11): t = i / 10; w = wd(t); d = unit(q[min(i + 1, 10)] - q[max(i - 1, 0)]); R = np.arctan2(d[0], -d[1]); G.ell(q[i], (w * .95, .092, w), c=marbled(c if i % 2 else 0xb87f6c, i, 0x8e2a2a, .7, 0xa05a50), pat='wet', k=.022, rot=(0, 0, R))
    for i, j, a, s in ((1, 0, .15, 1.15), (2, 4, 1.15, .95), (3, 5, -1.0, .98), (4, 2, .25, 1.05), (5, 7, 1.3, .85), (6, 1, -.9, .88), (7, 8, .3, .85), (3, 3, 2.1, .85), (5, 6, -2.0, .85)):
        t = i / 10; w = wd(t); d = V3(np.cos(a), .15, np.sin(a)); G_at = q[i] + d * w * .9; M[j].put(G, G_at, frame(d, (0, 1, 0), .4 * r.randn()), s, k=.02, tone=tone); 
        if j % 6 != 3: glows.append(['belly', *(G_at + d * .09 * s - V3(0, .07 * s, 0)), 0xc84810, .1 * s])
    for i in range(1, 9):
        for s in (1, -1): p = q[i] + V3(.35, 0, .94 * s) * wd(i / 10) * .93; grub_c = 0x9c6c5e; G.line([p, p + V3(.09, -.05, .06 * s), p + V3(.15, -.13, .03 * s)], [.026, .02, .008], c=skinc(grub_c, i), pat='skin', k=.012)
    G.line(spline([q[-1], q[-1] + V3(.12, .02, 0), q[-1] + V3(.2, .11, 0)], 12), [.07 - .0055 * i for i in range(12)], c=meat(0x8a4034, 3), pat='wet', k=.03)
    # ---- wings: skin stretched thin, faces where a butterfly has eyes
    def skin(seed):
        def f(t, u, front, X, Y, Z):
            z = np.abs(Z); n = fbm(X * 8, Y * 8, z * 8)[:, None]; q = rgb(0xd8a184) * (1 + .3 * n); pt = noise(Y * 3.1 + 4 + seed, z * 3.1, 2) + .5 * noise(Y * 6, z * 7, 5 + seed); w = smooth(-.05, .3, pt)[:, None]; q = q * (1 - .55 * w) + rgb(0x8a2a22) * .55 * w
            v = 1 - smooth(.01, .06, np.abs(noise(Y * 9, z * 7, 3 + seed) + .4 * noise(Y * 24, z * 19, 7))); q = q + (rgb(0x6a0f14) - q) * (v * .75)[:, None]; e = np.maximum(smooth(.84, 1, u), np.maximum(smooth(.12, .0, u), smooth(.88, 1, t))); b = (.5 + .5 * np.sin(t * 60 + u * 9)) * e
            return q * (1 - e[:, None] * .72) + rgb(0x260c0a) * e[:, None] * .72 + rgb(0xe0b070) * (b * .3)[:, None]
        return f
    fl = lambda q: np.clip(q * [1.12, .92, .82], 0, 1)
    for s, a, b in ((1, 'wingN', 'lowN'), (-1, 'wingF', 'lowF')):
        ld = lambda t: .14 + .95 * np.sin(np.clip(t, 0, 1) * 1.95) ** 1.1 * (1 - .24 * t ** 5); tr = lambda t: -.1 - .3 * np.sin(np.pi * np.clip(t, 0, 1) ** 1.1) ** .8 + .25 * t ** 3 + .022 * np.sin(t * 55) + .015 * np.sin(t * 131)
        on1, nn, _ = sail(B, a, 'torso', (-.12, .36, .06 * s), s, 1.55, ld, tr, skin(0), 'wet', 1.32, lambda t: .1 * t, lambda t: .2 * t ** 1.4, lambda t, u: .018 + .014 * (1 - t), rows=52, cols=40); W = B.p(a)
        ld2 = lambda t: .1 + .1 * np.sin(np.pi * t); tr2 = lambda t: -.16 - .98 * np.sin(np.pi * np.clip(t * .92 + .06, 0, 1) ** .85) ** .75 + .024 * np.sin(t * 47) + .015 * np.sin(t * 117)
        on2, n2, _ = sail(B, b, 'torso', (-.13, .2, .06 * s), s, 1.05, ld2, tr2, skin(5), 'wet', 1.32, lambda t: 0 * t, lambda t: .16 * t ** 1.3, lambda t, u: .018 + .014 * (1 - t), rows=44, cols=38); W2 = B.p(b)
        for Q, o_, nq, L in ((W, on1, nn, ((.52, .36, 1.75, 2), (.8, .42, 1.2, 5), (.26, .5, 1.05, 7))), (W2, on2, n2, ((.48, .42, 1.6, 0), (.76, .5, 1.0, 4)))):
            for t, u, z, i in L: bodyface(Q, i, o_(t, u, -.05 * z), nq + V3(0, 0, .06 * s), z, .03, roll=.22 * s * (1 if u < .45 else -1), tone=fl); e = o_(t, u, .06 * z); glows.append([a if Q is W else b, *(e + V3(.02, -.07 * z, 0)), 0xd85414, .13 * z])
            for t, u, z, i in L: o = o_(t, u, .003); m = unit(nq + V3(0, 0, s * .2 * t ** .4)); Q.sub('fn', lo=o - .5, hi=o + .5, f=lambda X, Y, Z, o=o, m=m, z=z: np.maximum((X - o[0]) * m[0] + (Y - o[1]) * m[1] + (Z - o[2]) * m[2], np.sqrt((X - o[0]) ** 2 + (Y - o[1]) ** 2 + (Z - o[2]) ** 2) - (.48 if z > 1.1 else .4)), c=0x8a2a22, k=.001)
            for i, u1 in enumerate((.0, .15, .36, .6, .9)): p = [o_(t, .3 + (u1 - .3) * min(1, t * 2.6), .01) for t in np.linspace(.0, .95 - .25 * (u1 > .55), 16)]; Q.line(p, [.02 - .0011 * j for j in range(16)], c=blotch(0x8a3a30, 0x3a1010, 14), pat='wet', k=.008)
        for i in range(7): t = .15 + .8 * r.rand(); p = on1(t, .93, .0); W.line([p, p - V3(.0, .1, 0), p - V3(-.02, .16 + .2 * r.rand(), 0)], [.012, .007, .002], c=0xb8766a, pat='wet', k=.01)
    B.opts['wings'] = 'larva'; B.opts['glow'] = glows
    # ---- the cocoon, in two halves (the scene shuts it round him and tears it open)
    rad = lambda Y: .62 * np.sqrt(np.clip(1 - (np.abs(Y - .02) / 1.18) ** 2.4, 0, 1)); silk = lambda X, Y, Z: np.clip(mix(0xd9c3a0, 0x9a4a3a, .32) * (.75 + .35 * smooth(-.6, .8, np.sin(Y * 46 + 8 * noise(X * 3, Y * 3, Z * 3) + np.arctan2(Z, X) * 6)))[..., None] * (1 - .55 * smooth(.05, .5, fbm(X * 3, Y * 3, Z * 3))[..., None] * np.array([.3, .8, .85])), 0, 1)
    for nm, s in (('podN', 1), ('podF', -1)):
        Q = B.p(nm); Q.fn((-.8, -1.25, -.8), (.8, 1.3, .8), lambda X, Y, Z: (np.abs(np.hypot(X, Z) - rad(Y) - .035 * fbm(X * 5, Y * 4, Z * 5) - .012 * np.sin(Y * 46 + 8 * noise(X * 3, Y * 3, Z * 3) + np.arctan2(Z, X) * 6)) - .03) * .7, c=silk, pat='wet', k=.004)
        for i, (y, a, z) in enumerate(((.42, .55, 1.5), (-.1, 1.0, 1.65), (-.62, .45, 1.35), (.62, 1.9, 1.1), (.05, 2.2, 1.4), (-.55, 1.8, 1.2))): d = V3(np.cos(a), 0, np.sin(a) * s); M[(i * 2 + (s < 0)) % 9].put(Q, d * (rad(y) - .02) + V3(0, y, 0), frame(d, (0, 1, 0), .3 * r.randn()), z, k=.09, tone=lambda q: np.clip(q * [.95, .72, .6], 0, 1))
        for i in range(5): a = .3 + .55 * i; y = r.uniform(-.8, .7); d = V3(np.cos(a), 0, np.sin(a) * s); hand_open(Q, d * (rad(y) + .0) + V3(0, y, 0), V3(-d[2], r.uniform(.2, 1), d[0]), -d, 1.6, skinc(0xb98a78, i), .3, 1., 0x2a1410, s, seed=i)
        for i in range(9): a = r.uniform(.1, 3.); y0 = .75 + .3 * r.rand(); d = V3(np.cos(a), 0, np.sin(a) * s); Q.line(spline([d * rad(y0 - .3) + V3(0, y0 - .3, 0), d * (rad(y0) + .04) + V3(0, y0, 0), d * .25 + V3(0, 1.45 + .3 * r.rand(), 0)], 10), [.04 - .003 * j for j in range(10)], c=0xc9a486, pat='wet', k=.04)
        jag = lambda X, Y, Z, s=s: (Z * s + .05 * noise(Y * 7, 2, 2) + .025 * noise(Y * 23, 5, 5) + (.0 if s > 0 else -.0)); Q.sub('fn', lo=(-1, -1.4, -1), hi=(1, 1.9, 1), f=lambda X, Y, Z, s=s: (Z + .06 * noise(Y * 7, 2, 2) + .03 * noise(Y * 23, 5, 5)) * s, c=0x5a1410, k=.002)
    B.opts['loose'] = ['podN', 'podF']; B.opts['face'] = .4
    B.res = dict(torso=.0062, belly=.0082, head=.0052, wingN=.0095, wingF=.0095, lowN=.0095, lowF=.0095, podN=.0125, podF=.0125, uaN=.007, uaF=.007, faN=.0066, faF=.0066, eyes=.004); B.weapon = 'none'; return B
