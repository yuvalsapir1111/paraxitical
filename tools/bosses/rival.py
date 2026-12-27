from studio import *
from people import _hell
from cast import chain, fur
import crowd

RED, DRED, PALE = 0x7c2620, 0x32090a, 0xb8786a
def bez(P, n):
    """a smooth run through the points (Catmull-Rom), n steps"""
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for t in np.linspace(0, len(P) - 1 - 1e-6, n):
        i = int(t); u = t - i; a, b, c, d = Q[i:i + 4]; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)

def eul(R):
    """the kit's angles (x, then y, then z) of a turn"""
    return (np.arctan2(-R[1, 2], R[2, 2]), np.arcsin(np.clip(R[0, 2], -1, 1)), np.arctan2(-R[0, 1], R[0, 0]))

def flesh(seed=0, belly=None):
    """raw red, darker in the grooves, paler where the skin is stretched"""
    def c(X, Y, Z): n = fbm(X * 16 + seed, Y * 16, Z * 16)[..., None]; v = smooth(.25, .32, np.abs(noise(X * 26 + seed, Y * 26, Z * 26 + 4)))[..., None]; return np.clip(rgb(RED) * (1 + .35 * n) * v + rgb(DRED) * (1 - v) + rgb(PALE) * .22 * np.clip(n, 0, 1), 0, 1)
    return c

def worm(P, pts, r0, r1, n=60, seed=0, k=None, ring=.7, swell=.13, col=None):
    """a ringed body through the points"""
    q = bez(pts, 240); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; L = s[-1]; x = 0; i = 0; c = col or flesh(seed)
    while x < L:
        t = x / L; r = (r0 + (r1 - r0) * t) * (1 + swell * np.sin(t * 7 + seed) * .5) * (1. if i % 3 else 1.09); p = np.array([np.interp(x, s, q[:, a]) for a in range(3)]); e = np.array([np.interp(min(L, x + .01), s, q[:, a]) - np.interp(max(0, x - .01), s, q[:, a]) for a in range(3)]); d = unit(e)
        P.ell(p, (r * .47, r, r), rot=eul(frame(d)), c=c, pat='skin' if r > .03 else 'wet', k=k or r * .1); P.cap(p - d * r * .3, p + d * r * .3, r * .84, r * .84, c=DRED, pat='wet', k=.002) if i % 1 == 0 else None; x += r * ring; i += 1
    return q

def spike(P, a, d, l, r, c, bend=(0, 0, 0)): a, d = V3(*a), unit(d); P.line([a - d * r, a + d * l * .5 + V3(*bend) * .3, a + d * l + V3(*bend)], [r, r * .62, .0008], c=c, pat='metal', k=.004)


def strands(H):
    """long, thin, unwashed: some of it over the face"""
    rs = np.random.RandomState(6); L = []
    for i in range(44):
        an = np.radians(56 + 248 * (i + .5 * rs.rand()) / 44); d = V3(np.cos(an), 0, np.sin(an)); l = .2 + .17 * rs.rand(); o = V3(-.012, .147, 0); w = .016 * rs.randn()
        L.append([o + V3(d[0] * .06, .098, d[2] * .055), o + V3(d[0] * .114, .035, d[2] * .104), o + V3(d[0] * .122 + .3 * w, -.07, d[2] * .114 + w), o + V3(d[0] * .13 + w, -.07 - l * .5, d[2] * .13 + w), o + V3(d[0] * .15 + w, -.07 - l, d[2] * .15 - w)])
    for z, w in ((.02, .05), (-.02, -.04), (.01, .022), (-.03, -.062)): L.append([(.05, .262, z), (.11, .225, w * .8), (.134, .16, w), (.135 - abs(w) * .4, .07, w * 1.1), (.115, -.02, w * 1.2)])
    locks(H, L, 0x1c1613, .0088, .0022, 4)


def rivalParasite():
    """the Rival: a champion worn by another worm. It has burst his plate, it stands over his hanging head, and it wears his crown"""
    B = Body(skin=0x8f8378, scale=1.08, chest=[.165, .18, .215], eyes=0, hand=1.4, sw=.24, head=1.02, arm=[.076, .06, .06, .045], ua=.33, fa=.3, foot=1.15); ir = metalc(0x57534f, .22, 1); pl = metalc(0x6c6660, .28, 3); lip = metalc(0xa29a8a, .06, 2); rs = np.random.RandomState(8); br = metalc(0x7a5a2c, .2, 5)
    torso(B); pelvis(B); arms(B, gloves=metalc(0x33302e, .2)); legs(B, feet=False); T, P = B.p('torso'), B.p('pelvis'); m = metalc(0x4c4a47, .35)
    coat(B, 0, 'mail', .015, sleeves=.7, col=m, disp=creases(.004, 18)); trousers(B, 0, 'mail', .012, col=m, disp=creases(.004, 18))
    # ---- fluted plate, burst from inside on the left of the breast
    wound = V3(.16, .3, .085); hole = lambda X, Y, Z: .092 + .03 * noise(np.arctan2(Y - wound[1], Z - wound[2]) * 2.2, 3, 1) + .016 * noise(np.arctan2(Y - wound[1], Z - wound[2]) * 7, 3, 1) - np.sqrt(((X - wound[0]) * .5) ** 2 + (Y - wound[1]) ** 2 + (Z - wound[2]) ** 2)
    base = snapshot(T); fl = lambda X, Y, Z: .0045 * np.abs(np.sin(np.arctan2(Z, X + .06) * 11)) * smooth(.12, .2, Y) + .012 * np.exp(-(Z / .022) ** 2) * (X > 0)
    T.shell(base, .03, c=pl, pat='metal', k=.003, soft=False, above=.045, below=.455, disp=fl, clip=hole, rough=(.0025, 18))
    for y in (.06, .115): T.tor((0, y, 0), .178 + .02 * (y > .1), .0055, w=.007, s=1.18, c=lip, pat='metal', k=.003, soft=False)
    T.tor((.0, .452, 0), .135, .0085, s=1.24, c=br, pat='gold', k=.003)
    for i in range(11):  # torn petals of plate, bent outward round the wound
        a = i / 11 * 6.283 + .2 * rs.randn(); d = V3(.0, np.sin(a), np.cos(a)); o = wound + d * (.088 + .012 * rs.randn()) + V3(.035 - .035 * abs(np.cos(a)) * (np.cos(a) > 0) - .02 * abs(np.sin(a)), 0, 0); T.line([o + d * .02 - V3(.01, 0, 0), o + V3(.03, 0, 0), o + V3(.062 + .03 * rs.rand(), 0, 0) + d * (.028 + .03 * rs.rand())], [.021, .016, .002], c=lip if i % 3 == 0 else pl, pat='metal', k=.004, flat=(0, .55))
    T.ell(wound - V3(.03, 0, 0), (.07, .085, .085), c=flesh(3), pat='wet', k=.012)
    for i in range(5):  # his own ribs, sprung
        y = .235 + .034 * i; T.line([(.11, y, .02), (.19 + .015 * i, y - .005, .05 + .012 * (i % 2)), (.235 + .012 * (i % 3), y + .01, .095)], [.009, .0085, .003], c=0xb3a284, pat='bone', k=.003)
    # ---- the worm: out of the back, up and over him. (its own pivot, so that it can sway)
    W = B.p('worm'); body = [(.06, -.16, .05), (-.08, -.06, .12), (-.2, .08, .2), (-.27, .3, .25), (-.24, .56, .22), (-.1, .73, .16), (.06, .75, .115), (.19, .69, .1)]; q = worm(W, body, .078, .088, seed=1, swell=.16)
    belly = [p + V3(.0, 0, 0) for p in q]; e = V3(*body[-1]); d = unit((1, -.3, .02)); R = frame(d); at = lambda x, y, z: e + R @ V3(x, y, z)
    # its head: a funnel of muscle with five lobes, ring on ring of teeth going down
    W.ell(at(-.04, 0, 0), .102, c=flesh(4), pat='skin', k=.03); X0 = .15
    def fun(X, Y, Z, inside=False):
        p_ = np.stack([X - e[0], Y - e[1], Z - e[2]], -1) @ R; x, y, z = p_[..., 0], p_[..., 1], p_[..., 2]; a = np.arctan2(y, z); s = np.clip((x + .05) / (X0 + .05), 0, 1.15); r_ = np.hypot(y, z); lobe = 1 + .17 * smooth(.35, 1, s) * np.cos(5 * a + 1.57)
        prof = (.1 + .092 * s ** 1.7) * lobe; edge = X0 + .028 * np.cos(5 * a + 1.57) - .02 * s
        if inside: return (r_ - (.02 + .148 * np.clip((x + .06) / (X0 + .06), 0, 1.3) ** .85) * lobe) * .7
        return np.maximum(np.maximum(r_ - prof, x - edge), -.07 - x) * .7
    W.fn(e - .3, e + .3, fun, c=flesh(6), pat='skin', k=.02, disp=lambda X, Y, Z: .005 * np.sin(((np.stack([X - e[0], Y - e[1], Z - e[2]], -1) @ R)[..., 0]) * 190) * 1.)
    W.sub('fn', lo=e - .3, hi=e + .3, f=lambda X, Y, Z: fun(X, Y, Z, True), c=lambda X, Y, Z: np.clip(rgb(0x8a3a36) * (1 - .8 * smooth(.12, -.05, (np.stack([X - e[0], Y - e[1], Z - e[2]], -1) @ R)[..., 0]))[..., None], 0, 1), pat='wet', k=.01)
    gum = lambda x: .02 + .148 * ((x + .06) / (X0 + .06)) ** .85
    for j, (x, n, l) in enumerate(((.128, 25, .046), (.09, 21, .05), (.052, 16, .044), (.016, 12, .034))):
        for i in range(n): a = (i + .5 * (j % 2)) / n * 6.283; u = V3(0, np.sin(a), np.cos(a)); r_ = gum(x) * (1 + .17 * smooth(.35, 1, (x + .05) / (X0 + .05)) * np.cos(5 * a + 1.57)); W.cap(at(x - .004, *(u * (r_ + .004))[1:]), at(x + .016, *(u * (r_ - l * (1 + .25 * rs.randn() * .4)))[1:]), .0105 - .001 * j, .0008, c=0xdcc99c, pat='bone', k=.003)
    # the crown, hammered on behind the lips, too small: the flesh swells round it
    cx = -.052; ang = lambda a: V3(0, np.sin(a), np.cos(a)); W.line([at(cx, *(ang(a) * .112)[1:]) for a in np.linspace(0, 2 * np.pi, 49)], .019, c=br, pat='gold', k=.003).line([at(cx + .021, *(ang(a) * .115)[1:]) for a in np.linspace(0, 2 * np.pi, 49)], .006, c=br, pat='gold', k=.002).line([at(cx - .021, *(ang(a) * .112)[1:]) for a in np.linspace(0, 2 * np.pi, 49)], .006, c=br, pat='gold', k=.002)
    for i in range(14):
        a = i / 14 * 6.283 + .22; u = ang(a); l = (.17 if i % 2 else .1) * (1 + .5 * max(0, u[1])); o = at(cx, *(u * .116)[1:]); w = R @ (u - V3(.75, 0, 0)); spike(W, o, w, l, .021 if i % 2 else .015, br)
        if i % 2 == 0: W.ell(o + (R @ u) * .012, .0095, c=0x5a0d10, pat='wet', k=.001)
    # small eyes down its sides, and two trails of drool
    lit = B.p('eyes')
    glow = [['torso', *(V3(-.1, .42, 0) + at(.03, 0, 0)), 0x5e0c04, .15]]
    for z in (1, -1):
        for i, (x, y, r) in enumerate(((.03, .06, .0125), (.0, .085, .009), (.055, .02, .008))): u = unit((0, y, .09 * z)); p = at(x, *(u * (.113 + .014 * (i == 0) + .012 * (i == 2)))[1:]); W.ell(p, r * 1.5, c=0x2a0606, pat='wet', k=.006); lit.ell(p + (R @ u) * r * .9, r, c=0xff4a20, k=.001); glow.append(['torso', *(V3(-.1, .42, 0) + p + (R @ u) * r * 2), 0xff3a18, .05 + .03 * (i == 0)])
    for a, l in ((-1.35, .13), (-1.9, .09)): p = at(.14, *(ang(a) * .165)[1:]); W.line([p, p - V3(0, l * .6, 0), p - V3(0, l, 0)], [.004, .0022, .005], c=0x7a2a24, pat='wet', k=.003)
    # a second coil: out of the wound, round the ribs, into the back
    worm(T, [(.1, .3, .075), (.2, .275, .13), (.215, .2, .19), (.1, .17, .265), (-.06, .19, .26), (-.17, .24, .17), (-.16, .3, .05)], .036, .03, seed=5, swell=.2); worm(T, [(.12, .33, .06), (.205, .37, .075), (.2, .45, .13), (.09, .5, .17), (-.05, .48, .16), (-.14, .4, .08)], .022, .02, seed=9, swell=.2); worm(T, [(.13, .27, .09), (.215, .19, .07), (.225, .1, -.02), (.19, .06, -.12)], .016, .006, seed=11)
    # ---- the man: his head hangs, held by threads; the eyes have gone white, the jaw is open
    H = head(B, jaw=1.05, nose=1.1, brow=1.2, cheek=1.25, age=.8, gaunt=2., lips=.2, red=.2, seed=3); sk = skinc(0x8f8378, 3); crowd.scream(H, sk, .72); crowd.eyes(H, 0xcfcabc); hair(H, 0x1a1512, 'crop', seed=7); strands(H); [brows(H, 0x1a1512, s) for s in (1, -1)]; scar(H)
    for s in (1, -1): H.tint((.11, .122, .042 * s), (.032, .03, .032), 0x2a1416, .7)
    for y0, z0, y1, z1, x1 in ((.2, .07, .02, .075, .06), (.17, -.08, .02, -.075, .05), (.24, .02, .19, .055, .1), (.06, .06, -.03, .05, .06)): worm(H, [(-.1, y0, z0), (.02, (y0 + y1) / 2 + .02, z0 * 1.35), (x1, y1, z1)], .013, .005, seed=y0 * 50, swell=.3)
    H.line([(.13, .03, .012), (.137, -.01, .014), (.133, -.05, .013)], [.005, .004, .001], c=0x3a0a0a, pat='wet', k=.003)
    # ---- a gorget, and shoulders: iron and spikes on the right, the worm's flesh on the left
    T.fn((-.2, .4, -.2), (.2, .62, .2), lambda X, Y, Z: np.maximum(np.maximum(np.abs(np.hypot(X + .01, Z * .93) - .108 - .13 * (Y - .47) ** 2 * 8 - .02 * (X > 0)) - .006, .452 - Y), Y - (.545 - .05 * np.clip(X / .1, -1, 1))) * .8, c=pl, pat='metal', k=.004, soft=False, clip=lambda X, Y, Z: .1 - np.hypot(X - .06, Z - .16)).line([(-.01 + np.cos(a) * .115, .548 - .05 * np.cos(a), np.sin(a) * .122) for a in np.linspace(-3.6, 1.0, 40)], .007, c=lip, pat='metal', k=.003)
    U = B.p('uaF')
    for i in range(5):
        y, r = .015 - .05 * i, .15 - .011 * i; U.ell((-.005, y, -.03), (r, .092, r * 1.02), c=pl if i % 2 else ir, pat='metal', k=.003, above=y - .012, soft=False, disp=lambda X, Y, Z: .004 * np.abs(np.sin(np.arctan2(Z + .03, X) * 7)), rough=(.002, 20)).tor((-.005, y - .012, -.03), r * .965, .0068, c=lip, pat='metal', k=.002, s=1.02)
    for a, l, y in ((-.5, .13, .05), (.35, .17, .075), (1.15, .2, .085), (1.95, .17, .075), (2.8, .13, .05)): d = V3(np.cos(a) * .75, .85, -np.sin(a) * .75 - .25); spike(U, V3(-.005, .02, -.03) + unit(d) * .115, d, l, .02, ir, (0, .03, 0))
    N = B.p('uaN'); N.ell((0, -.02, .01), (.105, .1, .1), c=flesh(2), pat='wet', k=.02)
    for i, (a, tw, r0) in enumerate(((0, 2.4, .034), (1.6, 2.2, .03), (3.1, 2.6, .036), (4.6, 2.3, .028))): worm(N, [(np.cos(a + tw * t) * (.085 - .025 * t), .05 - .4 * t, np.sin(a + tw * t) * (.085 - .025 * t)) for t in np.linspace(0, 1, 7)], r0, r0 * .8, seed=20 + i, ring=.8)
    for i in range(6): a = i * 1.1 + .3; d = V3(np.cos(a), .5 + .4 * rs.rand(), np.sin(a) * .8 + .5); spike(N, unit(d) * .085, d, .09 + .05 * rs.rand(), .013, lambda X, Y, Z: np.broadcast_to(rgb(0xb3a284), X.shape + (3,)), (0, .02, 0))
    # ---- the left arm is no longer an arm: ropes of worm that close on a claw of bone
    F = B.p('faN'); l = B.sp['fa']; F.ops = []; F.cap((0, 0, 0), (.0, -l, 0), .05, .045, c=flesh(8), pat='wet', k=.01)
    for i, (a, tw, r0) in enumerate(((0, 3., .031), (1.3, 2.8, .027), (2.5, 3.2, .033), (3.8, 2.9, .026), (5.1, 3.1, .03))): worm(F, [(np.cos(a + tw * t) * (.066 + .012 * np.sin(t * 5)), .02 - (l + .02) * t, np.sin(a + tw * t) * (.066 + .012 * np.sin(t * 5))) for t in np.linspace(0, 1, 7)], r0, r0 * .9, seed=30 + i, ring=.8)
    bone = blotch(0xb3a284, 0x5a3a28, 16, .0, .5)
    for i, (z, x, L_, b) in enumerate(((-.05, .015, .3, .05), (-.017, .035, .37, .07), (.017, .035, .36, .07), (.05, .015, .29, .05), (.03, -.045, .2, -.05))):
        o = V3(x, -l - .01, z); mid = V3(x + b * 1.0, -l - L_ * .42, z * 1.7); tip = V3(x + b * .35 + (.02 if i == 4 else -.01), -l - L_, z * 1.25); worm(F, [(x * .5, -l + .05, z * .7), o, o * .45 + mid * .55], .025, .017, seed=40 + i); F.line([o * .5 + mid * .5, mid, mid * .4 + tip * .6 + V3(b * .25, 0, 0), tip], [.0155, .0165, .0105, .0008], c=bone, pat='bone', k=.004).ell(mid, .0185, c=bone, pat='bone', k=.006)
    # the right: gauntlet with a flared cuff
    G = B.p('faF'); G.cap((0, -l * .3, 0), (0, -l + .015, 0), .096, .058, c=pl, pat='metal', k=.004, above=-l, below=-l * .33, soft=False, disp=lambda X, Y, Z: .003 * np.abs(np.sin(np.arctan2(Z, X) * 5))).tor((0, -l * .335, 0), .094, .0075, c=lip, pat='metal', k=.003).tor((0, -l * .78, 0), .07, .006, c=br, pat='gold', k=.003); spike(G, (-.075, -l * .4, 0), (-1, .7, 0), .12, .016, ir)
    # ---- hips and legs
    for j in range(4):
        P.fn((-.36, -.36, -.38), (.36, .1, .38), lambda X, Y, Z, j=j: np.maximum(np.maximum(np.abs(np.hypot(X, Z * .92) - .196 - .015 * j - .2 * (.05 - .062 * j - Y)) - .006, np.abs(Y - .03 + .062 * j) - .04), .035 * (j > 1) * (1 + j * .6) - np.abs(Z)) * .85, c=pl if j % 2 else ir, pat='metal', k=.002, soft=False, disp=lambda X, Y, Z: .003 * np.abs(np.sin(np.arctan2(Z, X) * 9)))
    greaves(B, 0x6c6660); boots(B, 0x2f2c2a, .06, False); belt(B, C['leatherD'], r=.21, pouch=False)
    for t_, h, s in LEGS:
        X = B.p(t_); X.shell(snapshot(X), .018, c=pl, pat='metal', k=.003, soft=False, above=-B.sp['th'] + .1, below=-.1, clip=lambda X_, Y, Z: -.0 - X_, disp=lambda X_, Y, Z: .009 * np.exp(-(Z / .014) ** 2)); K_ = B.p(h); spike(K_, (.07, .01, 0), (1, .55, 0), .085, .02, ir); K_.ell((.03, .008, 0), (.066, .058, .07), c=ir, pat='metal', k=.004, clip=lambda X_, Y, Z: .0 - X_)
    worm(B.p('thN'), [(-.02, .06, .1), (.09, -.04, .08), (.1, -.14, -.02), (.0, -.22, -.09), (-.09, -.3, .0), (.0, -.38, .08)], .026, .01, seed=51)
    # ---- the cloak: a king's, in ribbons; wolf at the collar on the iron side
    ck = 0x4d1412; hem = lambda t, u, X, Y, Z, c: np.where(((np.abs(t - .06) < .012))[:, None], rgb(0x7a5a2c), c * (1.1 - .55 * smooth(.35, 1, t))[:, None])
    B.x('torso', drape(.47, -.98, .17, .46, ck, n=9, amp=.085, seed=31, rag=.42, arc=(1.75, 2 * np.pi - 1.45), train=.3, rows=110, seg=300, th=.01, sx=.95, sz=1.3, bell=.7, cx=-.03, col=hem)); B.x('torso', drape(.44, -.62, .16, .36, 0x2c0f0f, n=7, amp=.06, seed=37, rag=.36, arc=(2.0, 2 * np.pi - 1.7), train=.12, rows=80, seg=220, th=.009, sx=.9, sz=1.24, bell=.7, cx=-.02))
    B.x('pelvis', drape(.02, -.52, .185, .3, ck, n=8, amp=.04, seed=33, rag=.2, arc=(.5, 2 * np.pi - .5), rows=50, seg=240, sx=1., sz=1.1, bell=.9, col=lambda t, u, X, Y, Z, c: c * (1 - .45 * t)[:, None])); chain(T, [(.1, .47, .17), (.21, .4, .03), (.15, .46, -.17)], .022)
    # ---- the sword: a headsman's, taller than a man, a vein of the worm down the fuller
    S_ = B.p('staff'); st = metalc(0x7d7a75, .3, 6); L = 1.12
    def blade(X, Y, Z): t = np.clip((X - .1) / L, 0, 1); w = .058 + .018 * np.sin(t * 3.1) + .01 * t - .07 * smooth(.9, 1., t) + .006 * (noise(X * 38, np.sign(Y), 2) > .35) * -1; e_ = np.abs(Y) - w; return np.maximum(np.maximum(np.abs(Z) - .0115 * np.clip(-e_ / .03, 0, 1) - .0006 + .004 * (np.abs(Y) < .013) * (t < .8), e_), np.maximum(.1 - X, X - .1 - L)) * .7
    S_.fn((.08, -.1, -.03), (.12 + L, .1, .03), blade, c=st, pat='metal', k=.002, soft=False).cap((-.26, 0, 0), (.1, 0, 0), .0155, .0175, c=blotch(0x3a211a, 0x180d0b, 30), pat='leather', k=.003, disp=lambda X, Y, Z: .0022 * np.sin(X * 330 + np.arctan2(Z, Y)), soft=False).ell((-.285, 0, 0), .03, c=br, pat='gold', k=.004)
    S_.line([(.155, -.2, 0), (.11, -.13, 0), (.1, 0, 0), (.11, .13, 0), (.155, .2, 0)], [.004, .016, .023, .016, .004], c=ir, pat='metal', k=.005); [spike(S_, (.105, z * .09, 0), (1, z * .5, 0), .09, .0105, ir) for z in (1, -1)]
    worm(S_, [(-.16, .02, .0), (-.06, .0, .03), (.04, -.03, .0), (.1, 0, -.028), (.17, .03, .0), (.23, .0, .02), (.34, .004, .012), (.5, -.004, .011), (.66, .002, .009)], .0135, .004, seed=60)
    B.res = dict(torso=.0062, uaN=.0062, uaF=.0062, faN=.0056, worm=.0056, staff=.0052, head=.005); B.opts = dict(face=.42, attach=dict(worm=['torso', [-.1, .42, 0]], staff=['faF', [.012, -l - .055 * B.sp['hand'], 0]]), tilt=dict(staff=.42), lit=dict(eyes=['worm', [0, 0, 0], 1.6]), glow=[['worm', g[1] + .1, g[2] - .42, *g[3:]] for g in glow]); B.weapon = 'none'; return B
