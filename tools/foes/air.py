"""One foe of the air for every zone, two to choose from: the sea's swim through it, the Colossus's crawl out of him with wings, the Abbot's fly off the roof of his church."""
from bits import *
import sea, flesh, church
from sea import EYE, BLUE, DEEP
from flesh import bodyface, grub, grubs, fleshy
from church import GOLD, WHITE, stonec, petrify
from mother import ghook
from kit import volume


def sail(B, name, joint, root, s, span, lead, trail, col, pat='wet', tilt=1.2, y=lambda t: 0 * t, back=lambda t: 0 * t, th=lambda t, u: .008 + 0 * t, split=.5, rows=26, cols=22, tip=None):
    """a wing out of one sheet, `s` the side. lead, trail (t): its edges across, t from the body out; tilt: 0 lies flat like a ray, 1.57 stands like an angel's.
    col(t, u, front, X, Y, Z): front is the side one sees from ahead (or from below). In two pieces when `tip` names the second."""
    c, q = np.cos(tilt), np.sin(tilt); at0 = lambda t: V3(-back(t), y(t), s * span * t); out = []
    for part, a, b in ([(name, 0, split + .05), (tip, split - .03, 1)] if tip else [(name, 0, 1)]):
        t = np.linspace(a, b, rows)[:, None]; u = np.concatenate([np.linspace(0, 1, cols), np.linspace(1, 0, cols)[1:-1]])[None, :]; sg = np.concatenate([np.ones(cols), -np.ones(cols - 2)])[None, :]
        prof = np.sin(np.pi * np.clip(u, 0, 1) ** .7) ** .6; L, Tr = lead(t), trail(t); ch = L + (Tr - L) * u; h = th(t, u) * (prof + .06) * sg * .5; o = at0(split) if part == tip and tip else V3(0, 0, 0)
        X = ch * c + h * q - back(t) - o[0]; Y = ch * q - h * c + y(t) - o[1]; Z = s * span * t + 0 * u - o[2]; R = np.stack([X, Y, Z], -1); M = loft(list(R), 0x808080, pat, closed=True)
        if volume(M) < 0: M['f'] = M['f'][:, ::-1]
        T_, U_ = np.broadcast_to(t, X.shape).ravel(), np.broadcast_to(u, X.shape).ravel(); v = M['v'] + o; M['c'] = np.clip(np.asarray(col(T_, U_, np.broadcast_to(sg, X.shape).ravel() > 0, v[:, 0], v[:, 1], v[:, 2])), 0, 1).astype(np.float32)
        loose(M, B, part); out.append(o)
    A = B.opts.setdefault('attach', {}); A[name] = [joint, [float(v) for v in root]]
    if tip: A[tip] = [name, [float(v) for v in at0(split)]]
    def on(t, u=.5, lift=0.):  # a point on it, in the first piece's own axes
        ch = lead(t) + (trail(t) - lead(t)) * u; return V3(ch * c - back(t) + lift * q, ch * q + y(t) - lift * c, s * span * t)
    return on, V3(q, -c, 0), at0(split)


def nolegs(B):
    """the legs are drawn in, out of sight: something else hangs there"""
    for t, h, s in LEGS: B.S[t] = Sculpt().ell((0, 0, 0), .012, c=0x201814, pat='wet'); B.S[h] = Sculpt().ell((0, B.sp['th'], 0), .012, c=0x201814, pat='wet')
    B.sp['air'] = [0, 0, 0, 0, .1]


def veil(P, lines, c, r=.006, r1=.0015, pat='wet', n=14, bead=0., k=.002):
    for q in lines: q = spline(q, n); P.line(q, [(r + (r1 - r) * i / (n - 1)) * (1 + bead * (i % 2)) for i in range(n)], c=c, pat=pat, k=k)


# ---------------------------------------------------------------- the sea
def sea_ray():
    """he went down in his cowl and the cowl went on living: a ray grown to his back, that swims through the air with him"""
    c = BLUE; B = Body(skin=c, scale=1.02, eyes=EYE, eyeGlow=True, chest=[.135, .16, .18], belly=[.105, .13, .12], pelvis=[.1, .1, .125], arm=[.054, .042, .042, .032], ua=.31, fa=.3, hand=1.5, neck=.06, head=1.12); sk = marbled(c, 21); nude2(B, sk, near='open', far='open', gaunt=True, nail=0x1e1b18, curl=.55, spread=1.2, long=1.3, nl=1.8); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); face(B, sk, 1.15, None, jaw=1., nose=.7, brow=1.2, age=.8, gaunt=1.6, lips=.4, red=.3); nolegs(B); B.sp['air'][4] = .3
    top, bel = rgb(0x1f4a6b), rgb(0x7fa6bd)
    def skin(t, u, front, X, Y, Z):
        n = fbm(X * 9, Y * 9, Z * 9)[:, None]; a = top * (1 + .35 * n); r = np.hypot((X * 7.3 + .3 * noise(X * 5, Z * 5, 1)) % 1 - .5, (np.abs(Z) * 6.1 + .5 * np.floor(X * 7.3)) % 1 - .5); a = a + (rgb(0x86b4c8) - a) * (np.abs(r - .26) < .055)[:, None] * .8 + (rgb(0x86b4c8) - a) * (r < .07)[:, None] * .6
        b = bel * (1 + .22 * n); g = (np.abs((X * 17) % 1 - .5) < .13) & (t < .24) & (t > .07) & (u > .12) & (u < .5); b = np.where(g[:, None], rgb(0x4a2028), b); v = 1 - smooth(.01, .05, np.abs(noise(X * 11, Y * 6, Z * 11))); b = b + (rgb(0x3d6076) - b) * (v * .6)[:, None]; e = np.maximum(smooth(.5, 1, t), np.maximum(smooth(.8, 1, u), smooth(.12, 0, u)))[:, None] * .85
        return np.where(front[:, None], b * (1 - e) + top * e, a)
    lead = lambda t: .2 + .06 * np.sin(np.pi * np.clip(t * 1.6, 0, 1)) - .36 * t ** 2.2; trail = lambda t: -.62 + .16 * np.sin(np.pi * np.clip(t * 1.1, 0, 1)) + .455 * t ** 2.6 + .012 * np.sin(t * 46) * (t > .1)
    for s, a, b in ((1, 'wingN', 'tipN'), (-1, 'wingF', 'tipF')):
        on, nn, o = sail(B, a, 'torso', (-.07, .44, .02 * s), s, 1.12, lead, trail, skin, 'wet', 1.02, lambda t: .05 * np.sin(np.pi * t), lambda t: .12 * t ** 1.5, lambda t, u: .1 * (1 - t) ** 1.5 + .012, .5, tip=b)
        for i in range(5): t = .16 + .07 * i; ghook(B.p(a), on(t, .97), (-.6, -.75, .0), (.5, 0, s), .02, .005, metalc(IRON, .5, i), shank=1.6, turn=3.3)
    # the ray itself: a flat back, a hood, two curled fins either side of his face
    d = lambda X, Y, Z: np.clip(top * (1 + .4 * fbm(X * 9, Y * 9, Z * 9)[..., None]), 0, 1); T.ell((-.13, .36, 0), (.12, .25, .2), c=d, pat='wet', k=.05); H.fn((-.24, -.12, -.2), (.16, .34, .2), lambda X, Y, Z: np.maximum(np.sqrt(((X + .03) / 1.3) ** 2 + ((Y - .1) / 1.35) ** 2 + (Z / 1.1) ** 2) - .135, -(np.sqrt(((X - .03) / 1.1) ** 2 + ((Y - .08) / 1.15) ** 2 + (Z * 1.06) ** 2) - .125) - 2.5 * (X < .0)), c=d, pat='skin', k=.008, soft=False)
    for s in (1, -1): H.line(spline([(-.02, .2, .1 * s), (.1, .235, .125 * s), (.21, .215, .135 * s), (.27, .14, .12 * s)], 16), [.04 - .0018 * i for i in range(16)], c=d, pat='skin', k=.015, flat=(1, .6)); H.ell((-.01, .235, .13 * s), (.03, .022, .02), c=0xc9b26a, pat='wet', k=.004).ell((.012, .238, .142 * s), (.012, .012, .008), c=0x0a0a0c, pat='wet', k=.001)
    # the tail, and what stuck in it
    q = spline([(-.02, .0, 0), (-.1, -.2, 0), (-.3, -.42, .02), (-.62, -.52, .0), (-.95, -.44, -.05), (-1.25, -.28, -.02)], 44); P.line(q, [.105 * (1 - i / 43) ** 1.5 + .007 for i in range(44)], c=d, pat='wet', k=.03); [P.cap(q[i], q[i] + V3(-.02, .032, 0), .009, .001, c=0xa9a38c, pat='bone', k=.003) for i in range(8, 34, 2)]; b = q[34]; t = unit(q[36] - q[33]); [P.cap(b, b + t * .24 + V3(-.02, .09, .012 * s), .0135, .001, c=0xb3a98a, pat='bone', k=.003) for s in (1, -1)]; [P.cap(b + (t * .24 + V3(-.02, .09, 0)) * j, b + (t * .24 + V3(-.02, .09, 0)) * (j - .1) + V3(.0, .03, 0), .006, .0008, c=0xb3a98a, pat='bone', k=.002) for j in (.45, .65, .85)]
    for s in (1, -1): P.ell((-.09, -.16, .1 * s), (.09, .1, .03), c=d, pat='wet', k=.03, rot=(.5 * s, 0, .3))
    sea.rags(B, 0x2c353a, -.34, 6, rag=.2); rope(B, 0x6c5e45, r=.15); hooksign(T, (.155, .24, 0), (1, .06, 0), .12, 0xa8b7bd, 'bone', r=.0105); fishy(B, c, .034, 21, .85); chain(B.p('faF'), [(np.cos(a) * .046, -.2 - .009 * a, np.sin(a) * .046) for a in np.arange(0, 9, .6)], .017); barnacles(T, spots(T, 12, 4, lambda p, n: p[0] < -.1, gap=.035), 5, 1.4); B.opts['wings'] = 'soar'; B.opts['beat'] = [3.6, .42, .06, .42, -.05]; B.weapon = 'none'; return B


def sea_jelly():
    """a nun of hers. What drifted over her head as she sank stayed there, for a veil"""
    c = 0x6f93a6; B = Body(skin=c, scale=1.02, eyes=0, chest=[.12, .15, .16], belly=[.09, .12, .11], pelvis=[.1, .09, .125], arm=[.044, .034, .035, .026], ua=.31, fa=.3, hand=1.45, neck=.05, head=1.1); sk = marbled(c, 31, 0x2d4a63, .6, 0x4f7387); nude2(B, sk, near='open', far='open', gaunt=True, nail=0x22282c, curl=.35, spread=1.1, long=1.35, nl=1.6); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); pale = marbled(0xe4eef2, 33, 0x5c86a3, .55, 0xb4cdd9); [o.update(c=pale) for o in H.ops]; face(B, pale, 1.2, None, jaw=.85, nose=.75, brow=.5, age=.4, gaunt=1.5, lips=.6, red=.3); nolegs(B); r = rnd(3)
    fishy(B, 0x5f8aa3, .03, 31, .6, ['torso', 'uaN', 'uaF', 'faN', 'faF'], .7); wet_locks(H, 12, 0x15191d, (.2, .5), 4, .3, .009)
    hb = lambda X, Y, Z: clothc(0x4b6f84, 3)(X, Y, Z) * (.7 + .35 * smooth(-.3, .4, noise(X * 10, Y * 5, Z * 10)))[..., None]; coat(B, 0, 'cloth', .014, creases(.007, 14), sleeves=.0, top=.44, col=hb); loose(drape(.1, -.78, .15, .15, hb, n=9, amp=.05, seed=12, rag=.34, rows=46, seg=170, th=.007, train=.16, col=lambda t, u, X, Y, Z, k: k * (1 - .4 * smooth(.45, 1, t))[:, None]), B, 'pelvis')
    for u, f, s in ARMS: loose(drape(.0, -.24, .055, .13, hb, n=6, amp=.02, seed=5 + s, rag=.16, rows=18, seg=80, th=.006), B, u)
    collar(B, 0x9fb0b6, 'cloth', .49, .078, .024); hooksign(T, (.15, .25, 0), (1, .06, 0), .13, metalc(0x7f8b90, .2), 'metal', r=.0095); rosary(P, [(np.cos(a) * .155, .05 + .012 * np.sin(a * 2), np.sin(a) * .165) for a in np.linspace(0, 6.283, 13)], 0xb9c4c6, .0125, tail=((.15, .05, .05), (.2, -.26, .06)), pat='bone', cr=0x7f8b90, s=.055)
    # the bell
    m = 34; a = np.linspace(0, 6.283, 96, endpoint=False); R = []; TT = []; rim = lambda a, k=1.: 1 + .035 * np.cos(a * 16) * k
    for i in range(m):  # over the top, round the lip, and up inside
        t = i / (m - 1)
        if t < .72: p = t / .72 * 1.72; rr = .37 * np.sin(min(p, 1.72)) ** .92; yy = .32 * np.cos(p)
        else: p = (t - .72) / .28; rr = .364 - .28 * p; yy = -.05 + .16 * p ** .7 - .02 * np.sin(p * np.pi)
        k = smooth(.45, .72, t) * (1 - smooth(.72, .85, t)); R.append(np.stack([np.cos(a) * np.maximum(rr, .002) * rim(a, k) - .015, 0 * a + yy + .012 * k * np.cos(a * 8) + .07 * np.cos(a) * smooth(.3, .7, t), np.sin(a) * np.maximum(rr, .002) * rim(a, k)], 1)); TT.append(np.full(96, t))
    t = np.concatenate(TT)
    def bc(X, Y, Z):
        an = np.arctan2(Z, X + .015); q = rgb(0x7fb0c9) * (1 + .18 * fbm(X * 9, Y * 9, Z * 9))[:, None]; st = smooth(.55, .95, np.abs(np.cos(an * 8)))[:, None] * smooth(.08, .3, t)[:, None] * (t < .72)[:, None]; q = q * (1 - st * .6) + rgb(0x2b4f72) * st * .6; fl = np.zeros(len(X))
        for i in range(4): b = i * np.pi / 2 + .78; d = np.hypot(X + .015 - .115 * np.cos(b), Z - .115 * np.sin(b)); fl = np.maximum(fl, (1 - smooth(.008, .022, np.abs(d - .05))) * (t < .4))
        q = q * (1 - fl[:, None] * .75) + rgb(0x7d5c9a) * fl[:, None] * .75; return q * (1 - .45 * smooth(.74, .95, t))[:, None]
    M = loft(R, bc, 'wet', closed=True, flip=True)
    if volume(M) < 0: M['f'] = M['f'][:, ::-1]
    loose(M, B, 'bell'); B.opts['attach'] = dict(bell=['head', [-.085, .275, 0]]); BL = B.p('bell'); L = light(B, 'spots', 'bell', 1.1); lit = 0xa9dcff
    for i in range(16): b = (i + .5) / 16 * 6.283; q = V3(np.cos(b) * .373 - .015, -.04 + .07 * np.cos(b), np.sin(b) * .373); L.ell(q, .0125 if i % 2 else .009, c=lit, k=.001)
    for i in range(8): b = i / 8 * 6.283; L.line([V3(np.cos(b) * .371 * np.sin(p) ** .92 - .015, .323 * np.cos(p) + .07 * np.cos(b) * smooth(.3, .7, p / 1.72 * .72), np.sin(b) * .371 * np.sin(p) ** .92) for p in np.linspace(.35, 1.3, 9)], .0032, c=0x7fc4ee, k=.001)
    [glow(B, 'head', (.36 * np.cos(b) - .085, .25 + .06 * np.cos(b), .36 * np.sin(b)), 0x5fb4e6, .15) for b in np.arange(6) / 6 * 6.283]; glow(B, 'head', (-.06, .46, 0), 0x4d9fd6, .5)
    for s in (1, -1): H.sub('ell', at=(.112, .137, .042 * s), r=(.03, .015, .02), c=0x05070a, k=.004); ember(B, 'eye', 'head', (.1, .137, .042 * s), .0085, 0xdaf1ff, .08)
    # what hangs from it: stinging threads, and frills round her shoulders
    ln = []
    for i in range(26): b = (i + .4 * r.rand()) / 26 * 6.283; o = V3(np.cos(b) * .36 - .015, -.05 + .07 * np.cos(b), np.sin(b) * .36); l = (.5 + .75 * r.rand()) * (.2 if np.cos(b) > .55 else 1); w = r.randn(3) * [.06, 0, .06]; ln.append([o, o + V3(0, -l * .3, 0) + w * .7, o + V3(-.03, -l * .65, 0) - w * .6, o + V3(-.09, -l, 0) + w])
    veil(BL, ln, lambda X, Y, Z: mix(0x9ccbe0, 0x9ccbe0, 0) * (.75 + .3 * noise(X * 30, Y * 14, Z * 30))[..., None], .0088, .0042, bead=.35)
    for i, b in enumerate((1.35, -1.35, 2.1, -2.1, 2.8)): o = V3(np.cos(b) * .13, .0, np.sin(b) * .15); q = spline([o, o * 1.45 + V3(0, -.2, 0), o * 1.2 + V3(-.02, -.42, 0), o * 1.6 + V3(-.05, -.66, 0)], 30); BL.line(q, [.032 * (1 - .8 * j / 29) * (1 + .5 * np.sin(j * 2.1 + i)) for j in range(30)], c=blotch(0xa9bccb, 0x7d5c9a, 14, seed=i), pat='wet', k=.006)
    for i, b in enumerate((.4, -.5, 1.5, -1.4, 2.6, -2.5)): d = V3(np.cos(b), 0, np.sin(b)); tentacle(P, [d * .07 + (0, -.4, 0), d * .1 + (-.02, -.65, 0), d * .16 + (-.08, -.88, 0), d * .11 + (-.16, -1.06 - .05 * (i % 3), 0), d * .2 + (-.24, -1.14, 0)], .026, .004, 0x7ea2b5, 0xb6c4cb, d, 24, 9)
    for i in (2, 9, 15, 21): e = V3(*ln[i][-1]); ghook(BL, e, (0, -1, 0), (np.cos(i), 0, np.sin(i)), .026, .0055, metalc(IRON, .5, i), shank=1.2, turn=3.4)
    B.opts['wings'] = 'soar'; B.opts['beat'] = [3.1, 0, 0]; B.sp['air'][4] = .06; B.weapon = 'none'; return B


# ---------------------------------------------------------------- the flesh
def flesh_moth():
    """the abbess: her wings are the sisters, sewn together. She carries the candle she cannot stop circling"""
    B = Body(skin=0xa9806e, scale=1.0, eyes=0, chest=[.135, .155, .175], belly=[.1, .125, .12], pelvis=[.11, .1, .135], arm=[.05, .038, .038, .028], ua=.31, fa=.3, hand=1.35, neck=.055, head=1.12); sk = marbled(0xa9806e, 5, 0x7a2f2a, .5); nude2(B, sk, near='open', far='grip', gaunt=True, nail=0x1a0d08, curl=.6, long=1.2); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); face(B, sk, 1.2, None, jaw=1., nose=.7, brow=.4, cheek=1.2, age=1., gaunt=1.6, lips=.2, red=.4); nolegs(B); B.sp['air'][4] = .12; r = rnd(8)
    lead = lambda t: .1 + .62 * np.sin(np.clip(t, 0, 1) * 1.9) ** 1.1 * (1 - .28 * t ** 5); trail = lambda t: np.where(t < .66, -.12 - .62 * np.sin(np.pi * np.clip(t / .72, 0, 1) ** .8) ** .8, -.12 - .62 * np.sin(np.pi * (np.clip(.66 / .72, 0, 1)) ** .8) ** .8 + 1.55 * (t - .66)) + .014 * np.sin(t * 60)
    def skin(t, u, front, X, Y, Z):
        z = np.abs(Z); n = fbm(X * 8, Y * 8, z * 8)[:, None]; q = rgb(0xbd9c80) * (1 + .3 * n); pt = noise(Y * 3.1 + 4, z * 3.4, 2) + .5 * noise(Y * 6, z * 7, 5); q = q * (1 - .35 * smooth(-.1, .3, pt)[:, None]) + rgb(0x6a3428) * .35 * smooth(-.1, .3, pt)[:, None]
        sm = 1 - smooth(.012, .03, np.abs(pt - .08)); q = q * (1 - sm[:, None] * .8) + rgb(0x4a1512) * sm[:, None] * .8; v = 1 - smooth(.01, .055, np.abs(noise(Y * 12, z * 9, 3) + .4 * noise(Y * 27, z * 22, 7))); q = q + (rgb(0x6a1a1c) - q) * (v * .5)[:, None]
        e = np.maximum(smooth(.86, 1, u), np.maximum(smooth(.14, .0, u), smooth(.9, 1, t))); b = (.5 + .5 * np.sin(t * 70)) * e; q = q * (1 - e[:, None] * .6) + rgb(0x2a1512) * e[:, None] * .6 + rgb(0xc9b28a) * (b * .25)[:, None]; return q
    for s, a in ((1, 'wingN'), (-1, 'wingF')):
        on, nn, _ = sail(B, a, 'torso', (-.1, .34, .05 * s), s, 1.14, lead, trail, skin, 'skin', 1.32, lambda t: 0 * t, lambda t: .18 * t ** 1.4, lambda t, u: .016 + .012 * (1 - t), rows=44, cols=34); W = B.p(a)
        for i, (t, u, z, i2) in enumerate(((.5, .26, 1.3, 2), (.4, .74, 1.15, 5), (.77, .34, .95, 7))): bodyface(W, i2, on(t, u, -.052 * z), nn + V3(0, 0, .06 * s), z, .02, roll=.25 * s * (1 if u < .5 else -1), tone=lambda q: np.clip(q * [1.05, .9, .8], 0, 1))
        for t, u, z in ((.5, .26, 1.3), (.4, .74, 1.15), (.77, .34, .95)):
            o = on(t, u, .003); m = unit(nn + V3(0, 0, s * .221 * t ** .4)); W.sub('fn', lo=o - .46, hi=o + .46, f=lambda X, Y, Z, o=o, m=m: np.maximum((X - o[0]) * m[0] + (Y - o[1]) * m[1] + (Z - o[2]) * m[2], np.sqrt((X - o[0]) ** 2 + (Y - o[1]) ** 2 + (Z - o[2]) ** 2) - (.44 if z > 1 else .4)), c=0x6a3428, k=.001)
        for i, u1 in enumerate((.0, .16, .4, .64, .92)): q = [on(t, .3 + (u1 - .3) * min(1, t * 2.6), .008) for t in np.linspace(.0, .93 - .3 * (u1 > .6), 14)]; W.line(q, [.0135 - .0008 * j for j in range(14)], c=blotch(0x7a4a3c, 0x3a1512, 14), pat='skin', k=.006)
        for i in range(26): t = .12 + .8 * r.rand(); u = .15 + .7 * r.rand(); p = on(t, u, .012); d = unit(V3(0, r.randn(), r.randn())); W.cap(p - d * .022, p + d * .022, .0032, c=0x1a0d08, pat='leather', k=.001)
    # the coif, the great eyes, the feathered horns
    wh = lambda X, Y, Z: clothc(0xa99c82, 5)(X, Y, Z) * (1 - .4 * smooth(.1, .5, noise(X * 14, Y * 9, Z * 14)))[..., None]; H.fn((-.17, -.12, -.15), (.12, .3, .15), lambda X, Y, Z: np.maximum(np.abs(np.sqrt(((X + .012) * .95) ** 2 + (np.maximum(Y - .11, (Y - .11) * .35) * .86) ** 2 + (Z * 1.02) ** 2) - .134 - .004 * np.sin(np.arctan2(Y - .1, Z) * 9)) - .007, X - .066 + .3 * np.maximum(0, .03 - Y)), c=wh, pat='cloth', k=.004, soft=False)
    loose(drape(.27, -.34, .1, .2, 0x211916, n=9, amp=.03, seed=33, rag=.12, rows=34, seg=120, arc=(1.25, 5.03), th=.008, lean=-.12, sx=1.05), B, 'head'); H.fn((-.17, .17, -.15), (.1, .31, .15), lambda X, Y, Z: np.maximum(np.sqrt(((X + .012) * .93) ** 2 + ((Y - .11) * .84) ** 2 + (Z * .99) ** 2) - .148, .19 + .35 * np.maximum(0, X) - Y), c=clothc(0x211916, 2), pat='cloth', k=.004, soft=False)
    for s in (1, -1):
        e = V3(.075, .15, .066 * s); H.ell(e, (.052, .056, .044), c=lambda X, Y, Z: mix(0x2a0c0a, 0x5a1410, .5) * (.55 + .8 * (np.sin(X * 330) * np.sin(Y * 330) > -.1)[..., None]), pat='wet', k=.003, soft=False); ember(B, 'eye', 'head', e + (.043, .012, .012 * s), .0055, 0xffb45a, .06)
        q = spline([(.09, .235, .03 * s), (.17, .33, .09 * s), (.2, .44, .19 * s), (.16, .5, .3 * s)], 18); H.line(q, [.0085 - .0003 * i for i in range(18)], c=0x4a2f1e, pat='fur', k=.002); [H.cap(q[i], q[i] + V3(.035 * g - .01, -.035 - .01 * g, .035 * s * g + .0) * (1 - abs(i - 8) / 14), .0042, .001, c=0x7a5a3c, pat='fur', k=.001) for i in range(2, 18) for g in (1, -1)]
    fur(B, (.0, .43, 0), (.16, .085, .2), 0x8f7a5c, n=260, ln=.075, seed=4); fur(B, (.06, .3, 0), (.09, .07, .13), 0x6a5238, n=130, ln=.05, seed=5); habit(B, 0x261c18, -.5, .2, 44, .24, 9, .05, sleeves=False, top=.36, hem=.4)
    for i in range(9): t = i / 8; q = V3(-.04 - .3 * t, -.12 - .5 * t - .12 * t * t, 0); w = .165 * np.sin(np.pi * (.3 + .62 * t)); P.ell(q, (w * .8, w * .62, w), c=meat(0x8a4034 if i % 2 else 0x4a1c18, i), pat='wet', k=.008, rot=(0, 0, .5), soft=False); [P.cap(q + V3(np.cos(a) * w * .8, 0, np.sin(a) * w * .95), q + V3(np.cos(a) * w * .95, -.05, np.sin(a) * w * 1.1), .0055, .001, c=0x6a5238, pat='fur', k=.002) for a in np.arange(0, 6.28, .33)]
    g = chit(0x2f1d15, 3); [T.line([(.07, .15 - .09 * i, .11 * s), (.2, .19 - .11 * i, .21 * s), (.27, .03 - .11 * i, .19 * s), (.31, -.06 - .1 * i, .14 * s)], [.018, .014, .01, .002], c=g, pat='chitin', k=.005) for i in range(2) for s in (1, -1)]
    monstrance(T, (.215, .22, 0), (1, .05, 0), .115, 0xa08040, .0075); rosary(T, [(-.03, .5, .13), (.12, .44, .14), (.215, .32, .05), (.225, .29, 0), (.215, .32, -.05), (.12, .44, -.14), (-.03, .5, -.13)], 0x3a1a14, .012); F = B.p('faF'); h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0)
    F.cap(o - V3(.1, .01, 0), o + V3(.08, .008, 0), .015, .017, c=blotch(GOLD, 0x4a3414, 16), pat='gold', k=.003).cap(o + V3(.08, .008, 0), o + V3(.095, .01, 0), .05, .055, c=blotch(GOLD, 0x4a3414, 16), pat='gold', k=.004).cap(o + V3(.1, .01, 0), o + V3(.3, .03, 0), .026, .023, c=0xb9a47c, pat='none', k=.004); [F.line([o + V3(.29, .03 + .024 * np.cos(a), .024 * np.sin(a)), o + V3(.29 - .06 - .05 * r.rand(), .025 + .029 * np.cos(a), .029 * np.sin(a))], [.006, .009], c=0xb9a47c, pat='none', k=.005) for a in np.arange(6) * 1.05]
    f = light(B, 'flames', 'faF', 1.2); e = o + V3(.315, .032, 0); f.cap(e, e + V3(.03, .003, 0), .012, .015, c=0xffd070, k=.004).cap(e + V3(.03, .003, 0), e + V3(.1, .012, 0), .0145, .001, c=0xffa040, k=.004); glow(B, 'faF', e + V3(.04, 0, 0), 0xff8a30, .26); B.opts['wings'] = 'soar'; B.opts['beat'] = [8.5, .5, .12]; B.weapon = 'none'; return B


def flesh_cherub():
    """the painters drew them as a face with wings. This is one that he made: every face he had left over, and arms for feathers"""
    c = 0xb08874; B = Body(skin=c, scale=1.05, eyes=0, chest=[.2, .24, .24], belly=[.18, .19, .21], pelvis=[.11, .1, .14], sw=.27, arm=[.054, .042, .042, .031], leg=[.062, .046, .046, .032], th=.26, sh=.26, ua=.26, fa=.25, hand=1.35, neck=.06, head=1.2, hipY=.98); sk = marbled(c, 61, 0x7a2f2a, .5); nude2(B, sk, near='open', far='open', gaunt=True, nail=0x3a2018, curl=.4); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='skin'); r = rnd(17); face(B, sk, 1.3, None, jaw=1.05, nose=1., brow=1.1, age=.8, gaunt=1.1, red=.5); tn = lambda q: np.clip(q * [1., .85, .78], 0, 1)
    T.ell((-.02, .27, 0), (.25, .29, .28), k=.06, **K).ell((-.05, .42, 0), (.18, .17, .2), k=.06, **K); H.ell((-.03, .03, 0), (.13, .14, .14), k=.05, **K)
    F_ = [((.215, .3, .1), (1, .1, .4), 1.25, 1), ((.215, .29, -.12), (1, .05, -.5), 1.3, 3), ((.2, .11, .0), (1, -.35, .02), 1.25, 6), ((.05, .3, .265), (.15, .1, 1), 1.3, 8), ((.05, .28, -.265), (.15, .05, -1), 1.3, 0), ((.1, .1, .2), (.5, -.4, .8), 1.05, 2), ((.1, .09, -.21), (.5, -.4, -.8), 1.05, 5), ((-.24, .3, .06), (-1, .1, .2), 1.4, 7), ((-.2, .1, -.1), (-1, -.4, -.4), 1.1, 4)]
    for at, n, s, i in F_: bodyface(T, i, at, n, s, .025, tone=tn, roll=.3 * r.randn())
    for i, (at, n, s, _) in enumerate(F_[:6]): grubs(T, V3(*at) + unit(n) * .06 * s + V3(0, -.04 * s, 0), n, 2 + i % 2, .02, 20 + i, .06, .0115)
    for i in range(9): a = r.uniform(-1.5, 1.5); y = r.uniform(.05, .45); p = V3(np.cos(a) * .24, y, np.sin(a) * .27); d = V3(-np.sin(a), 0, np.cos(a)); e = p + d * .035; T.ell(p, (.018, .012, .014), c=0x160c0a, pat='chitin', k=.002); [T.cap(p, p + d * .024 * g + V3(0, .02 * (j - 1), 0) + V3(np.cos(a), 0, np.sin(a)) * .01, .0025, .0008, c=0x160c0a, pat='chitin', k=.001) for g in (1, -1) for j in range(3)]
    # wings: skin between, and arms for feathers
    mb = lambda t, u, front, X, Y, Z: marbled(0xa98672, 7, 0x6a1a1c, .8, 0x7f5546)(X, Y, Z) * (1 - .45 * smooth(.1, .9, t))[:, None]
    for s, a in ((1, 'wingN'), (-1, 'wingF')):
        W = B.p(a); n = 8; on, nn, _ = sail(B, a, 'torso', (-.13, .38, .16 * s), s, .56, lambda t: .1 + .4 * np.sin(t * 1.7), lambda t: -.05 - .22 * np.sin(np.pi * np.clip(t * .75, 0, 1)) + .3 * t ** 3 + .02 * np.sin(t * 40), mb, 'wet', 1.4, back=lambda t: .07 + .16 * t, th=lambda t, u: .02 + .02 * (1 - t), rows=26, cols=20)
        for i in range(n):
            t = i / (n - 1); an = 1.28 - 1.85 * t; d = unit(V3(-.16 - .08 * t, np.sin(an), s * np.cos(an))); o = V3(-.02 - .008 * i, .06 - .02 * i, .04 * s); L = (.5 - .16 * t) * (.94 + .1 * r.rand()); m = o + d * L; d2 = unit(d + V3(.0, -.18 - .1 * t, .12 * s)); e = m + d2 * L * .72; sc = marbled(mix_hex(c, 0x8f7a68, r.rand()), 70 + i, 0x7a2f2a, .4); bony_arm(W, o, m, .044, .033, sc, i); bony_arm(W, m, e, .034, .022, sc, i + 9); hand_open(W, e, d2, unit(V3(1, 0, .1)), 1.15, sc, .25 + .3 * r.rand(), .9, 0x3a2018, s, long=1.2, nl=1.3, seed=i)
        W.ell((.0, .02, .03 * s), (.07, .13, .08), c=meat(0x8a3a30, 3), pat='wet', k=.03)
    # rays of bone behind his head, a cross for a tongue
    c0 = V3(-.1, .13, 0); H.line([c0 + V3(0, np.cos(a), np.sin(a)) * .215 for a in np.linspace(0, 6.283, 33)], .0125, c=blotch(0xa08040, 0x4a3414, 16), pat='gold', k=.003); [H.cap(c0 + V3(0, np.cos(a), np.sin(a)) * .2, c0 + V3(-.01, np.cos(a), np.sin(a)) * (.33 if i % 2 else .28), .0135, .002, c=blotch(0xb3a27c, 0x7a5a3c, 14), pat='bone', k=.003) for i, a in enumerate(np.arange(16) / 16 * 6.283)]; H.cap(c0, (-.06, .13, 0), .03, .05, k=.02, **K)
    for s in (1, -1): H.sub('ell', at=(.112, .137, .042 * s), r=(.03, .016, .021), c=0x120604, k=.004); ember(B, 'eye', 'head', (.103, .137, .042 * s), .008, 0xffb45a, .065)
    for i in range(7): a = i * .95; o = V3(.03 * np.cos(a), -.02, .06 * np.sin(a)); l = .32 + .3 * r.rand(); P.line(spline([o, o + V3(.02, -l * .4, .03 * np.sin(a * 3)), o + V3(-.04, -l * .75, .05 * np.cos(a)), o + V3(-.07, -l, 0)], 16), [.028 - .0011 * j + .004 * np.sin(j * 2 + i) for j in range(16)], c=blotch([0x7a342c, 0x9a6a5a, 0x5a1a18][i % 3], 0x3a100e, 16), pat='wet', k=.006)
    rosary(T, [(.0, .5, .24), (.2, .42, .2), (.3, .22, .12), (.31, .02, .0), (.3, .22, -.14), (.2, .42, -.2), (.0, .5, -.24)], 0x3a1a14, .0155, tail=((.31, .02, .0), (.27, -.24, .0)), s=.085); [wraps(B, 0x6d5c46, .1) for _ in (0,)]; B.sp['air'] = [-.25, .55, -.05, .75, .05]; B.opts['wings'] = 'soar'; B.opts['beat'] = [6.5, .42, .08]; B.weapon = 'none'; return B


def mix_hex(a, b, t): return crowd.mix_int(a, b, t)


# ---------------------------------------------------------------- the church
def church_gargoyle():
    """off the roof of his church. It used to spit rain. Now it spits the lead from the windows"""
    B = Body(skin=0x74726c, scale=1.08, eyes=0, chest=[.165, .19, .22], belly=[.115, .15, .14], pelvis=[.12, .11, .155], sw=.26, arm=[.076, .058, .06, .044], leg=[.096, .066, .064, .042], ua=.32, fa=.32, th=.36, sh=.36, neck=.085, hand=1.75, foot=1.5, head=1.15, hipY=.86); sk = 0x74726c; nude2(B, skinc(sk), near='open', far='open', nail=0x4a4844, curl=.6, spread=1.2, long=1.15, nl=2.1); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); K = dict(c=sk, pat='stone'); r = rnd(12)
    for i in range(6): [T.line([(.15 - .007 * i, .37 - i * .042, .025 * s), (.135 - .009 * i, .38 - i * .042, .1 * s), (.02, .4 - i * .042, (.205 - .012 * i) * s)], .0125, k=.012, **K) for s in (1, -1)]
    for i in range(8): y = .5 - .075 * i; (T if y > .02 else P).cap((-.15 + .02 * abs(i - 2), y, 0), (-.25 + .02 * abs(i - 2), y + .035, 0), .024, .002, k=.012, **K)
    H.S = None; H.ops = []; H.cap((-.06, -.08, 0), (.0, .1, 0), .1, .11, k=.04, **K).ell((-.01, .15, 0), (.13, .11, .115), k=.04, **K).cap((.05, .13, 0), (.2, .12, 0), .085, .062, k=.04, **K).ell((.235, .135, 0), (.045, .035, .05), k=.02, **K).cap((.02, .02, 0), (.17, -.045, 0), .07, .045, k=.03, **K)
    H.sub('ell', at=(.2, .035, 0), r=(.13, .055, .05), c=0x0c0806, k=.01).sub('cap', a=(.2, .03, 0), b=(.0, .05, 0), r1=.04, r2=.028, c=0x0c0806, k=.01)
    for s in (1, -1):
        H.line([(.03, .235, .03 * s), (.1, .225, .06 * s), (.13, .185, .085 * s)], [.026, .03, .018], k=.014, **K); H.sub('ell', at=(.118, .168, .068 * s), r=(.03, .018, .024), c=0x0a0706, k=.004); ember(B, 'eye', 'head', (.1, .168, .062 * s), .011, 0xff9a3a, .1); H.ell((.26, .15, .026 * s), (.014, .01, .009), c=0x0a0706, sub=True, k=.003)
        H.line(spline([(-.02, .23, .07 * s), (-.09, .33, .12 * s), (-.2, .34, .17 * s), (-.25, .24, .2 * s), (-.18, .18, .22 * s)], 20), [.036 - .0016 * i + .002 * (i % 2) for i in range(20)], k=.012, **K); H.cap((-.03, .14, .1 * s), (-.12, .22, .25 * s), .034, .003, flat=(0, .45), k=.014, **K); H.line([(.03, .06, .095 * s), (.12, .055, .075 * s), (.2, .075, .055 * s)], [.02, .017, .01], k=.012, **K)
        for i in range(6): H.cap((.115 + .025 * i, .078 - .0 * i, (.056 - .0045 * i) * s), (.12 + .025 * i, .042 - .012 * (i == 4), (.052 - .0045 * i) * s), .0085, .001, k=.003, **K); H.cap((.09 + .022 * i, .0 - .006 * i, (.048 - .003 * i) * s), (.095 + .022 * i, .034 - .004 * i + .012 * (i == 5), (.047 - .003 * i) * s), .008, .001, k=.003, **K)
    [H.cap((-.02, -.05, .05 * k), (.0, -.16, .07 * k), .03, .004, k=.02, **K) for k in (-1, 0, 1)]
    q = spline([(-.08, -.02, 0), (-.25, -.16, 0), (-.42, -.42, .06), (-.6, -.5, .02), (-.78, -.36, -.03)], 30); P.line(q, [.058 * (1 - i / 29) + .012 for i in range(30)], k=.02, **K); P.cap(q[-1] - V3(-.02, .02, 0), q[-1] + V3(-.14, .1, 0), .055, .003, flat=(2, .35), k=.01, **K)
    # wings of stone, one of them broken
    fg = [.0, .2, .44, .7, 1.0]
    for s, a, b in ((1, 'wingN', 'tipN'), (-1, 'wingF', 'tipF')):
        cut = .9 if s > 0 else 1.; ld0 = lambda t: .1 + .5 * np.sin(np.clip(t, 0, 1) * 2.0) ** .9 - .12 * t ** 4; tr = lambda t, cut=cut: -.3 + .1 * t + .36 * t ** 2.4 + .11 * np.abs(np.sin(np.pi * t * 4)) ** .7 + (.0 if cut == 1 else .15 * smooth(.62, .66, t) * (1 - smooth(.8, .86, t)) * (1 + .3 * np.sin(t * 160))); ld = lambda t, tr=tr: tr(t) + (ld0(t) - tr(t)) * np.sqrt(np.clip(1 - t ** 5, 0, 1)); st, _ = stonec(sk, 90 + s, .0, 4.)
        on, nn, o2 = sail(B, a, 'torso', (-.13, .4, .07 * s), s, .95, ld, tr, lambda t, u, front, X, Y, Z: st(X, Y, Z) * (.62 + .4 * np.abs(np.sin(np.pi * t * 4)) ** .5)[:, None], 'stone', 1.36, lambda t: 0 * t, lambda t: .26 * t ** 1.3, lambda t, u: .034 + .02 * (1 - t), .5, tip=b); W, W2 = B.p(a), B.p(b); wr = on(.5, .0)
        for i, t1 in enumerate((.25, .5, .75, .99)):
            pts = [on(.5 * w + t1 * (1 - w) * 1. if 0 else .42 + (t1 - .42) * w, .02 + .93 * w * (1 if t1 < .9 else .0), .012) for w in np.linspace(0, 1, 12)]; [(W if 0 else (W if p[2] * s < o2[2] * s + .01 else W2)).cap(p if p[2] * s < o2[2] * s + .01 else p - o2, g if p[2] * s < o2[2] * s + .01 else g - o2, .023 - .0014 * j, .022 - .0014 * j, k=.01, **K) for j, (p, g) in enumerate(zip(pts, pts[1:]))]
        W.line([(0, 0, 0), on(.2, .02, .01), on(.42, .02, .012)], [.05, .042, .032], k=.02, **K); W.cap(on(.42, .02), on(.42, .02) + V3(.05, .11, 0), .026, .002, k=.012, **K)
    petrify(B, [n for n in ('torso', 'pelvis', 'head', 'uaN', 'uaF', 'faN', 'faF', 'thN', 'thF', 'shN', 'shF', 'wingN', 'wingF', 'tipN', 'tipF') if n in B.S], 80, sk, .0)
    for n in ('wingN', 'wingF', 'tipN', 'tipF'): [M.update(c=np.clip(M['c'] * 1.02, 0, 1)) for M in B.X[n]]
    # lead: the pipe in its throat, what drips from the jaw, what has set on its chest
    ld = metalc(0x55585c, .1, 4); H.tor((.115, .045, 0), .036, .009, c=ld, pat='metal', k=.003, rot=(0, 0, 1.45)); light(B, 'lead', 'head', 1.25).ell((.1, .045, 0), (.02, .03, .03), c=0xff8a2a, k=.002).line([(.12, .02, .01), (.18, -.002, .012), (.21, -.02, .01)], [.012, .009, .006], c=0xffa040, k=.003).cap((.212, -.03, .01), (.214, -.075, .01), .0065, .0022, c=0xffb85a, k=.002); glow(B, 'head', (.21, .03, 0), 0xff7a2a, .18)
    for i in range(6): z = .05 * r.randn(); T.line([(.17, .42, z), (.185, .34, z * 1.3), (.17, .2 - .1 * r.rand(), z * 1.5)], [.014, .017, .009], c=ld, pat='metal', k=.012)
    m = metalc(0x4a4038, .6); T.tor((-.0, .5, 0), .125, .02, w=.028, c=m, pat='metal', k=.003, soft=False, rot=(0, 0, .15)); chain(T, [(.13, .49, 0), (.2, .38, .03), (.21, .26, .02)], .028, m); flatcross(T, (.225, .16, .02), (1, .0, 0), .13, GOLD, th=.1); S = B.p('shN'); S.tor((0, -.27, 0), .06, .014, w=.026, c=m, pat='metal', k=.003, soft=False); chain(S, [(-.06, -.27, 0), (-.1, -.38, .02), (-.08, -.52, .0)], .026, m)
    flatcross(H, (.085, .262, 0), (.75, .75, 0), .07, GOLD, th=.12); B.sp['air'] = [-.85, 1.45, -.45, 1.25, .16]; B.opts['wings'] = 'soar'; B.opts['beat'] = [6., .42, .1, .2, .03]; B.weapon = 'none'; return B


def feather(B, part, a, d, l, w, c, seed=0):
    """one long feather, a bowed sheet with a dark tip and a pale quill"""
    a = np.asarray(a, float); d = unit(d); R = frame(d, (1, 0, 0)); rs = rnd(seed); R_ = []; TT, UU = [], []; sp = rs.uniform(.35, .85)
    for i in range(11):
        t = i / 10; ww = w * np.clip(.3 + t * 5, 0, 1) * np.sqrt(np.clip((1.02 - t) * 4, 0, 1)); u = np.linspace(-1, 1, 7); z = u * ww * (1 - .35 * (abs(t - sp) < .06) * (u > .5)); R_.append(a + np.stack([0 * u + l * t, -1.6 * z * z - .05 * l * t * t, z], 1) @ R.T); TT.append(0 * u + t); UU.append(u)
    t, u = np.concatenate(TT), np.concatenate(UU); q = rgb(c)
    def col(X, Y, Z): k = (q * (1 + .16 * np.sin(t * 40 + np.abs(u) * 6 + seed)[:, None])) * (1 - .6 * smooth(.62, 1, t))[:, None]; m = (np.abs(u) < .1)[:, None]; return np.clip(k * (1 - m) + rgb(0xb7a988) * m, 0, 1)
    loose(loft(R_, col, 'fur', closed=False, thick=.0045), B, part)


def church_angel():
    """a saint out of the reliquary: bones wired in gold, a robe that was red, and wings the Abbot had sewn on. It blows for the last day, every day"""
    bn = blotch(0xab9e80, 0x6a5638, 12); B = Body(skin=0xab9e80, scale=1.04, eyes=0, chest=[.13, .155, .175], belly=[.07, .1, .08], pelvis=[.1, .09, .13], arm=[.036, .027, .028, .021], ua=.32, fa=.31, hand=1.35, neck=.036, head=1.1); K = dict(c=bn, pat='bone'); go = blotch(GOLD, 0x4a3414, 14); r = rnd(21); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head')
    arms2(B, c=bn, near='open', far='grip', gaunt=True, nail=0x8a7a5c, curl=.4, long=1.3); [o.update(pat='bone') for n in ('uaN', 'uaF', 'faN', 'faF') for o in B.S[n].ops]; nolegs(B); B.sp['air'][4] = .1
    # ribs, spine, and what they keep in there
    T.line([(-.09, -.02 + .05 * i, 0) for i in range(12)], .026, disp=lambda X, Y, Z: .007 * np.sin(Y * 126), k=.006, **K); T.line([(.125, .4, 0), (.138, .3, 0), (.13, .2, 0)], [.022, .02, .014], k=.006, **K)
    for i in range(8): [T.line(spline([(-.09, .43 - .045 * i, .015 * s), (-.07, .45 - .045 * i, .1 * s), (.02, .425 - .047 * i, (.158 - .004 * abs(i - 3)) * s), (.1, .395 - .046 * i, .09 * s), (.13, .4 - .036 * i, .012 * s) if i < 6 else (.09, .37 - .046 * i, .07 * s)], 14), .0098, k=.003, **K) for s in (1, -1)]
    [T.line([(.12, .43, .02 * s), (.09, .46, .1 * s), (-.0, .45, .17 * s)], [.013, .012, .017], k=.004, **K).ell((-.07, .36, .1 * s), (.018, .085, .06), k=.004, **K) for s in (1, -1)]; P.ell((-.02, -.0, 0), (.085, .06, .125), k=.02, **K).sub('ell', at=(.02, .03, 0), r=(.07, .06, .08), c=0x2a1c10, k=.01)
    T.ell((.02, .27, 0), (.055, .062, .055), c=go, pat='gold', k=.004); [T.line([V3(.02, .27, 0) + V3(np.cos(a) * np.cos(b), np.sin(b), np.sin(a) * np.cos(b)) * .062 for b in np.linspace(-1.5, 1.5, 9)], .006, c=go, pat='gold', k=.002) for a in np.arange(6) * 1.047]; light(B, 'heart', 'torso', 1.2).ell((.034, .27, 0), .05, c=0xff8a30, k=.002); glow(B, 'torso', (.1, .27, 0), 0xff7a2a, .24)
    # skull
    H.ops = []; H.ell((-.02, .165, 0), (.115, .1, .09), k=.02, **K).ell((.055, .12, 0), (.06, .07, .066), k=.03, **K).ell((.07, .075, 0), (.05, .04, .045), k=.02, **K).cap((-.05, -.08, 0), (-.03, .08, 0), .03, .04, k=.02, **K)
    for s in (1, -1): H.line([(.1, .098, .035 * s), (.08, .1, .072 * s), (.0, .115, .088 * s)], [.013, .014, .009], k=.008, **K).line([(.108, .165, .012 * s), (.105, .175, .045 * s), (.07, .165, .078 * s)], [.011, .013, .01], k=.01, **K).sub('ell', at=(.108, .138, .038 * s), r=(.034, .025, .024), c=0x0c0705, k=.006); ember(B, 'eye', 'head', (.085, .138, .038 * s), .01, 0xffb45a, .09); H.line([(-.0, .06, .068 * s), (.04, .005, .06 * s), (.105, -.012, .022 * s)], [.015, .015, .013], k=.008, **K)
    H.sub('cap', a=(.13, .105, 0), b=(.115, .085, 0), r1=.009, r2=.016, c=0x0c0705, k=.004); H.line([(.105, -.012, .02), (.112, -.012, -.02)], .014, k=.006, **K); [H.cap((.112 - .3 * z * z * 12, .062, z), (.114 - .3 * z * z * 12, .04, z), .0058, .0045, c=0xb7a988, pat='bone', k=.001).cap((.108 - .3 * z * z * 12, .0, z), (.11 - .3 * z * z * 12, .021, z), .0055, .0042, c=0xa39270, pat='bone', k=.001) for z in np.linspace(-.036, .036, 8)]
    H.tor((-.02, .205, 0), .112, .0095, w=.02, s=.84, c=go, pat='gold', k=.003, soft=False); [H.cap(V3(-.02 + np.cos(a) * .114, .21, np.sin(a) * .096), V3(-.02 + np.cos(a) * .125, .275 + .02 * (i % 2), np.sin(a) * .106), .0085, .0012, c=go, pat='gold', k=.003).ell(V3(-.02 + np.cos(a) * .121, .208, np.sin(a) * .102), .0095, c=0x6a1210 if i % 2 else 0x2a3a5a, pat='wet', k=.001) for i, a in enumerate(np.arange(12) / 12 * 6.283)]; halo(H, (-.12, .17, 0), .215, GOLD, 20, .07, .0095)
    # gold wire at every joint, jewels, the robe
    for f, y in (('uaN', 0), ('uaF', 0), ('faN', 0), ('faF', 0), ('faN', -.27), ('faF', -.27)): [B.p(f).tor((0, y - .012 * j, 0), .04 if y == 0 else .031, .0048, c=go, pat='gold', k=.002, rot=(.2 * j, 0, .15)) for j in range(3)]
    rd = lambda X, Y, Z: clothc(0x5f1a16, 3)(X, Y, Z) * (.72 + .36 * smooth(-.35, .4, noise(X * 10, Y * 5, Z * 10)))[..., None]; hem = lambda t, u, X, Y, Z, k: np.where(((t > .87) & (t < .92))[:, None], rgb(GOLD) * .9, k * (1 - .45 * smooth(.5, 1, t))[:, None])
    loose(drape(.08, -1.0, .13, .27, rd, n=10, amp=.055, seed=81, rag=.24, rows=56, seg=200, th=.008, train=.28, col=hem), B, 'pelvis'); loose(drape(.49, .04, .1, .19, rd, n=9, amp=.02, seed=82, rag=.05, rows=26, seg=140, arc=(.85, 5.43), th=.009, col=lambda t, u, X, Y, Z, k: np.where(((u < .025) | (u > .975))[:, None], rgb(GOLD) * .9, k)), B, 'torso'); [loose(drape(.02, -.27, .062, .115, rd, n=6, amp=.018, seed=84 + s, rag=.09, rows=18, seg=80, th=.007), B, u) for u, _, s in ARMS]
    rope(B, 0x8f7f5c, r=.135); panel(B, 'pelvis', .135, .06, -.72, .055, .075, 0x9d917a, out=.12, rag=.05, amp=.006, seed=5, rows=24, seg=17); flatcross(P, (.24, -.42, 0), (1, .13, 0), .13, 0x74201a, 'cloth', th=.05); collar(B, clothc(0x9d917a, 2), 'cloth', .475, .085, .022); church.scripture(P, [((.14, .03, .08), (.9, 0, .5)), ((.13, .03, -.09), (.9, 0, -.6))], 71, .24, .034)
    # wings: old white feathers, sewn on
    wc = lambda i: mix_hex(0xb5ad9c, 0x8a806f, r.rand())
    for s, a, b in ((1, 'wingN', 'tipN'), (-1, 'wingF', 'tipF')):
        W, W2 = B.p(a), B.p(b); o0, o1, o2 = V3(0, 0, 0), V3(-.1, .26, .3 * s), V3(-.06, .06, .46 * s); B.opts.setdefault('attach', {})[a] = ['torso', [-.1, .39, .06 * s]]; B.opts['attach'][b] = [a, [float(v) for v in o1]]
        W.line([o0, o1 * .5 + V3(-.02, .0, 0), o1], [.036, .03, .032], c=wc(1), pat='fur', k=.02); W2.line([V3(0, 0, 0), o2 * .5 + V3(-.02, .05, 0), o2], [.032, .028, .012], c=wc(2), pat='fur', k=.02)
        for i in range(9): t = i / 8; feather(B, a, o1 * t + V3(-.015 - .004 * i, 0, 0), (-.16, -1, (.1 + .42 * t) * s), .44 + .2 * t, .048, wc(10 + i), seed=i); (feather(B, a, o1 * t + V3(.012, .01, 0), (-.05, -1, (.15 + .4 * t) * s), .2 + .05 * t, .042, wc(30 + i), seed=i + 3) if i % 1 == 0 else None)
        for i in range(10): t = i / 9; an = -1.25 + 1.62 * t ** .9; feather(B, b, o2 * t + V3(-.015 + .003 * i, 0, 0), (-.1, np.sin(an), np.cos(an) * s), .62 + .18 * np.sin(t * 2.6), .05 - .006 * t, wc(50 + i), seed=i + 5); feather(B, b, o2 * t + V3(.014, .012, 0), (-.04, np.sin(an) , np.cos(an) * s), .26, .042, wc(70 + i), seed=i + 8)
        T.line([(-.1, .47, .03 * s), (-.12, .4, .09 * s), (-.1, .31, .05 * s)], .008, c=0x2a1a12, pat='leather', k=.002, disp=lambda X, Y, Z: .003 * np.sin(Y * 300))
    # the trumpet
    F = B.p('faF'); h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0); d = unit((-.72, -.70, -.22)); F.cap(o - d * .42, o + d * .56, .0125, .0155, c=go, pat='gold', k=.003).cap(o - d * .45, o - d * .42, .025, .014, c=go, pat='gold', k=.003); [F.ell(o + d * t, .025, c=go, pat='gold', k=.004) for t in (-.3, -.1, .14, .4)]; Rm = frame(d, (0, 0, 1)); e = o + d * .54
    def horn(X, Y, Z): q = np.stack([X - e[0], Y - e[1], Z - e[2]], -1) @ Rm; x = q[..., 0]; w = .016 + .03 * np.clip(x / .3, 0, 1) + .095 * np.clip(x / .3, 0, 1) ** 4; h = np.hypot(q[..., 1], q[..., 2]); return np.maximum(np.maximum(h - w, -(h - w + .014) - 9 * (x < .04)), np.maximum(x - .3, -x)) * .7
    m = e + d * .15; F.fn(m - .24, m + .24, horn, c=go, pat='gold', k=.003, soft=False); dn = V3(-.75, .67, 0); dn = unit(dn - d * (d @ dn)); sd = np.cross(d, dn); n = 16; T_ = np.linspace(.16, .5, n); U_ = np.linspace(0, 1, 22); Rg = [np.stack([o + d * t + dn * (.018 + u * (.32 + .03 * np.sin(t * 40))) + sd * .014 * np.sin(u * 9 + t * 14) for u in U_]) for t in T_]; tt, uu = np.repeat(T_, 22), np.tile(U_, n); mk = (((np.abs(tt - .33) < .021) & (np.abs(uu - .47) < .37)) | ((np.abs(uu - .62) < .065) & (np.abs(tt - .33) < .085)))[:, None] * .9
    loose(loft(Rg, lambda X, Y, Z: rgb(0x9d917a) * (1 - mk) + rgb(0x74201a) * mk, 'cloth', closed=False, thick=.006), B, 'faF'); B.opts['wings'] = 'soar'; B.opts['beat'] = [6.2, .4, .16, .3, .1]; B.weapon = 'none'; return B


FOES = {f.__name__: f for f in (sea_ray, sea_jelly, flesh_moth, flesh_cherub, church_gargoyle, church_angel)}
