"""The Bell Abbot's church: it looks like the true one until you see that every cross is upside down.
Dirty white, blood red, old gold, black iron; scripture on strips of parchment, wax, little bells. The Templar knights stay as they are."""
from bits import *
RED = C['red']; GOLD = 0xa07c38; WHITE = 0x9d917a; BLACK = 0x1f1c1f; CANDLE = 0xffb45a


def scripture(P, pts, seed=0, l=.14, w=.028):
    for i, (p, n) in enumerate(pts): parchment(P, p, n, l * (.8 + .5 * rnd(seed + i).rand()), w, seed + i)

def bells(P, pts, h=.05, r=.026): [P.cap(p, V3(*p) + (0, -.03, 0), .004, c=0x3a2a1c, pat='leather', k=.001) and bellshape(P, V3(*p) + (0, -.03, 0), h, r, blotch(0x8f6f38, 0x4a3820, 20), .006, k=.001) for p in pts]

def tabard(B, c, g, ln=-.5, w=(.13, .175), puff=.01, seed=3, half=.105, wide=.03):
    """front and back cloth with the turned cross, chest to knee"""
    T = B.p('torso'); q = icrosscol(clothc(c, 1), g, wide, (.02, .46), .13, half); T.shell(snapshot(T), puff, below=.485, c=q, pat='cloth', k=.004, soft=False, clip=lambda X, Y, Z: np.abs(Z) - w[0] - .01 * noise(Y * 14, 0, 0)); r = B.sp['pelvis'][0] + .045
    for b in (0, 1): panel(B, 'pelvis', r, .08, ln, w[0] * .96, w[1], c, out=.06, rag=.08, amp=.012, back=b, seed=seed + b)
    return q

def thorns(H, y=.2, r=.112, seed=0, c=0x3a281a, n=22):
    rs = rnd(seed); [H.line([V3(np.cos(a) * (r + .006 * np.sin(a * 5 + j * 2)) - .012, y + .012 * np.sin(a * 3 + j * 2.1), np.sin(a) * (r * .92 + .006 * np.cos(a * 4 + j))) for a in np.linspace(0, 2 * np.pi, 50)], .0085, c=blotch(c, mix(c, 0, .5), 30), pat='wood', k=.002) for j in range(3)]
    for i in range(n): a = i / n * 2 * np.pi + .1 * rs.randn(); d = V3(np.cos(a), 0, np.sin(a) * .92); o = V3(-.012, y, 0) + d * r; H.cap(o, o + unit(d + V3(0, .9 * rs.randn(), 0)) * .045, .006, .0007, c=c, pat='wood', k=.002); (H.line([o + (0, -.01, 0), o + V3(.0, -.05 - .05 * rs.rand(), 0) + d * .0], [.005, .002], c=0x5a100c, pat='wet', k=.004) if i % 3 == 0 else None)


# ---------------------------------------------------------------- roster A: today's men, sworn to the new god
def church_soldier():
    """the bell militia: the same poor men, a turned cross painted over the old one"""
    B = Body(hand=1.35, skin=0xb48e74); nude(B, jaw=1.05, nose=1.2, brow=1.1, age=.55, gaunt=.6, red=1.2); q = 0x4f463a; coat(B, q, 'quilt', .024, quilted(), sleeves=.92); skirt(B, .05, -.27, .165, .225, q, 'quilt', n=8, amp=.012, rag=.02); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head')
    tabard(B, WHITE, 0x74201a, -.5, (.135, .175), .01, 3, .115, .034); flatcross(P, (.232, -.2, 0), (1, .13, 0), .16, 0x74201a, 'cloth', w=.16, th=.05); belt(B); trousers(B, 0x4a3c2e); boots(B); beard(H, 0x3a2b20, .02); hair(H, 0x3a2b20, 'crop'); kettle(H, rust=.5); collar(B, q, 'quilt', .5, .085, .03)
    flatcross(H, (.112, .262, 0), (.9, .45, 0), .062, GOLD); scripture(T, [((.12, .41, .13), (.7, .3, .6)), ((.125, .39, -.135), (.7, .3, -.6))], 3, .15); scripture(P, [((.17, .03, .13), (.8, 0, .6))], 7, .2); bells(P, [(.19, .05, -.11), (.15, .05, -.16), (.12, .05, .185)], .062, .032)
    nk = spline([(-.05, .5, .11), (.09, .46, .1), (.185, .38, .04), (.2, .345, 0), (.185, .38, -.04), (.09, .46, -.1), (-.05, .5, -.11)], 25); [T.ell(p, .0095, c=0x2f1c12, pat='wood', k=.001) for p in nk]; pauldrons(B, 0x77736c, 1, .1, .6); B.weapon = 'sword'; return B


def church_bowman():
    """a psalm on every arrow"""
    B = Body(scale=.98, chest=[.145, .165, .195], hand=1.35, skin=0xad8a70, eyes=0xffb45a, eyeGlow=True); nude(B, jaw=.95, nose=1.2, brow=1.1, age=.4, gaunt=1.); c = 0x5a1c18; T, P, H = B.p('torso'), B.p('pelvis'), B.p('head')
    coat(B, 0x5a4a38, 'quilt', .018, quilted(.005, .04), sleeves=0, top=.485); skirt(B, .04, -.24, .155, .215, 0x5a4a38, 'quilt', n=6, amp=.012, rag=.03); [B.p(u).shell(snapshot(B.p(u)), .013, c=clothc(WHITE), pat='cloth', k=.006, disp=creases(.007, 24), soft=False) for u, _, s in ARMS]; tabard(B, WHITE, 0x74201a, -.44, (.1, .13), .008, 5, .09, .026)
    bracers(B); belt(B, C['leatherD']); trousers(B, 0x433d33); boots(B, h=.26); hood(H, c, deep=.01, seed=6); mantle(B, c, (.19, .275), (.525, .32), .05, seed=7); panel(B, 'torso', lambda t: .19 + .05 * np.sin(t * 2), .42, -.36, .2, .27, c, back=True, rag=.09, amp=.02, seed=8, seg=21); stubble(H, 0x3a2c22)
    H.tor((-.01, .215, 0), .128, .007, w=.014, s=.95, c=blotch(GOLD, 0x4a3414, 16), pat='gold', k=.003, soft=False); flatcross(H, (.122, .235, 0), (1, .1, 0), .066, GOLD); [H.cap((np.cos(a) * .128 - .01, .22, np.sin(a) * .122), (np.cos(a) * .14 - .01, .275, np.sin(a) * .134), .0065, .001, c=GOLD, pat='gold', k=.002) for a in np.arange(12) / 12 * 6.283 if abs(np.sin(a)) > .3 or np.cos(a) < 0]
    a, b = V3(-.27, .02, .1), V3(-.32, .46, -.1); wd = blotch(0x4a3020, 0x20140c, 14); T.cap(a, b, .06, .066, c=wd, pat='wood', k=.004, soft=False).sub('ell', at=b + (0, .05, -.025), r=(.054, .05, .054), k=.004, c=C['black']); [T.cap(a + (b - a) * t + (0, 0, 0), a + (b - a) * t + (0, .012, -.004), .069, c=blotch(GOLD, 0x4a3414, 16), pat='gold', k=.002, soft=False) for t in (.06, .5, .95)]; flatcross(T, a + (b - a) * .62 + V3(-.02, 0, .068), (-.3, .1, 1), .085, GOLD, up=unit(b - a))
    for i in range(8): q = b + V3(.028 * np.cos(i * 2.1), 0, .028 * np.sin(i * 2.1)); e = q + V3(-.03 + .025 * np.sin(i), .18 + .02 * (i % 3), -.075); T.cap(q, e, .0048, c=C['wood'], pat='wood', k=.002).cap(q + (e - q) * .72, e, .012, .015, c=0x8f887c, pat='cloth', k=.002, flat=(0, .4)); (parchment(T, q + (e - q) * .55, (-.5, 0, 1 if i % 2 else -1), .13, .022, i, wax=False) if i % 2 == 0 else None)
    T.line([(-.2, .4, -.12), (.0, .5, -.12), (.17, .33, 0), (.16, .12, .12), (0, .06, .17)], .015, c=C['leatherD'], pat='leather', k=.004); scripture(T, [((.165, .3, .03), (1, .1, .1)), ((.13, .39, -.1), (.8, .3, -.5))], 11, .13); bells(P, [(.16, .05, -.12)], .06, .03); B.opts['face'] = .75; B.weapon = 'bow'; return B


def church_bearer():
    """a flagellant who will not put it down: the whole cross is chained to his back, head to the ground"""
    B = Body(skin=0xbb9680, scale=.98, chest=[.14, .16, .19], belly=[.11, .14, .13], arm=[.062, .048, .05, .04], eyes=0xffc070, eyeGlow=True, hand=1.35, head=1.12); nude(B, jaw=.95, nose=1.15, brow=1.3, age=.7, gaunt=1.7, mouth=.9); T, P, H = B.p('torso'), B.p('pelvis'), B.p('head'); rs = rnd(4)
    for i in range(14): y = .08 + .34 * rs.rand(); z = .16 * rs.randn(); T.line([(.13, y, -.12), (.145, y + .03, -.02), (.135, y + .07, .1)] if i % 2 else [(.02, y, .175), (.1, y + .04, .13), (.14, y + .05, .04)], .006, c=mix(0x6a1a14, 0x8a3a2c, rs.rand()), pat='wet', k=.008)
    T.line([(.142, .38, -.0), (.147, .2, .0)], .0075, c=0x5a100c, pat='wet', k=.006).line([(.14, .23, -.055), (.143, .23, .055)], .0075, c=0x5a100c, pat='wet', k=.006)
    wd = lambda X, Y, Z: np.clip(rgb(0x55402c) * (1 + .22 * np.sin(Y * 8 + Z * 60 + 6 * noise(X * 14, Y * 3, Z * 14)) - .4 * smooth(.1, .5, noise(X * 20, Y * 4, Z * 20)))[..., None], 0, 1); g = lambda a: V3(-.245 + .0 * a, .28 + a, 0)
    for a0, a1, ax in ((-.62, .92, 1), (-.45, .45, 2)):
        if ax == 1: T.box((-.25, .28 + (a0 + a1) / 2, 0), (.045, (a1 - a0) / 2, .075), e=.012, c=wd, pat='wood', k=.004, rough=(.006, 18), rot=(0, 0, -.1))
        else: T.box((-.235, .04, 0), (.043, .07, .45), e=.012, c=lambda X, Y, Z: wd(X, Z, Y), pat='wood', k=.004, rough=(.006, 18), rot=(0, 0, -.1))
    m = metalc(0x57534e, .5); [T.cap((-.19, .04, z), (-.165, .04, z), .017, .021, c=m, pat='metal', k=.002).cap((-.3, .04, z), (-.275, .04, z), .021, .017, c=m, pat='metal', k=.002) for z in (-.38, .38, -.05, .05)]; [T.line([(-.2 + .02 * np.cos(a), .04 + .095 * np.cos(a), .02 + .0 * a + .09 * np.sin(a)) for a in np.linspace(0, 6.283, 20)], .013, c=0x7a6a4a, pat='leather', k=.003, disp=lambda X, Y, Z: .003 * np.sin((Y + Z) * 260)) for _ in (0,)]
    chain(T, [(-.18, .46, .13), (.0, .51, .13), (.13, .42, .1), (.165, .28, .0), (.13, .13, -.11), (-.03, .06, -.16), (-.18, .05, -.12)], .024); chain(T, [(-.18, .46, -.13), (.0, .51, -.13), (.13, .42, -.1), (.17, .27, .02), (.13, .12, .11), (-.03, .06, .16), (-.18, .05, .12)], .024)
    thorns(H, .205, .115, 3); hair(H, 0x3d2c20, 'tonsure'); beard(H, 0x3d2c20, .09); skirt(B, .06, -.62, .16, .3, C['sack'], n=8, amp=.032, rag=.13, seed=8); underrobe(B, clothc(C['sack'], 8)); flatcross(P, (.285, -.3, 0), (1, .2, 0), .19, 0x74201a, 'cloth', th=.05); rope(B, r=.18); wraps(B, 0x75674f, .1); scripture(P, [((.15, .04, .1), (.8, 0, .6)), ((.16, .04, -.08), (.9, 0, -.4))], 5, .2)
    parchment(T, V3(-.2, 1.02, .02), (1, .1, 0), .2, .06, 9); B.weapon = 'flail'; return B


def church_templar():
    """what a Templar kneels to now. Black plate, and the turned cross cut through the visor"""
    B = Body(skin=0x8a7464, scale=1.32, eyes=0, chest=[.215, .22, .275], belly=[.19, .19, .22], pelvis=[.165, .12, .21], sw=.32, hw=.125, arm=[.104, .085, .086, .066], leg=[.115, .09, .092, .066], ua=.32, fa=.3, neck=.09, hand=1.7, foot=1.3, hipY=.93); bl = 0x34323a; m = metalc(bl, .22, 3); torso(B); pelvis(B); arms(B, gloves=metalc(0x2a282e, .2)); legs(B, feet=False); armoured(B, metalc(0x4a474a, .3)); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'); go = blotch(GOLD, 0x4a3414, 14)
    ml = metalc(0x4a474a, .3); coat(B, 0, 'mail', .018, sleeves=.8, col=ml, disp=creases(.004, 18)); skirt(B, .06, -.4, .205, .27, ml, 'mail', n=6, amp=.01, rag=.006)
    plate(T, snapshot(T), .018, bl, .22, above=.0, below=.47); T.cap((.245, .04, 0), (.235, .42, 0), .014, c=m, pat='metal', k=.03); flatcross(T, (.25, .27, 0), (1, .05, 0), .26, GOLD, 'gold', w=.13, th=.055); [T.fn((-.35, y - .04, -.35), (.35, y + .04, .35), (lambda y: lambda X, Y, Z: np.maximum(np.sqrt((X / .235) ** 2 + (Z / .262) ** 2) * .24 - .262 - .25 * (y + .03 - Y) * .4, np.abs(Y - y) - .027) * .7)(y), c=m, pat='metal', k=.003, soft=False) for y in (.03, -.02)]
    loose(drape(.09, -.82, .215, .36, BLACK, n=11, amp=.05, seed=6, rag=.14, rows=48, seg=210, arc=(-.0 + .42, 5.86), th=.01, train=.08), B, 'pelvis'); panel(B, 'pelvis', .27, .08, -.72, .13, .185, BLACK, out=.085, rag=.12, amp=.016, seed=5, rows=24, seg=25); flatcross(P, (.338, -.32, 0), (1, .1, 0), .3, GOLD, 'cloth', w=.13, th=.03); [P.box((.3, .02 - .0, z), (.012, .05, .03), c=go, pat='gold', k=.003, e=.006) for z in (-.1, .1)]
    # cloak
    loose(drape(.5, -1.0, .24, .44, 0x5a1715, n=11, amp=.06, seed=17, rag=.14, rows=60, seg=200, arc=(1.75, 4.55), th=.011, lean=-.08, train=.12, col=lambda t, u, X, Y, Z, k: k * (1 - .55 * smooth(.45, 1, t))[:, None]), B, 'torso'); fur(B, (-.05, .5, 0), (.2, .06, .26), 0x2a221d, n=240, ln=.07)
    pauldrons(B, bl, 4, .175, .22); gauntlets(B, bl); greaves(B, bl); trousers(B, 0, 'mail', .013, disp=creases(.004, 18), col=ml); boots(B, bl, .06, False)
    for f, s in (('uaN', 1), ('uaF', -1)): U = B.p(f); [U.cap((.02 - .04 * i, .1, .05 * s), (.03 - .07 * i, .22 - .02 * abs(i), .1 * s), .017, .002, c=m, pat='metal', k=.004) for i in (-1, 0, 1)]; flatcross(U, (.06, -.03, .165 * s), (.35, .2, s), .1, GOLD)
    # the helm: a black bucket, and light where the cross is cut
    greathelm(H, bl, rust=.2); fx = .171; H.ops[:] = [o for o in H.ops if not (o.get('pat') == 'gold')]; H.box((fx - .012, .11, 0), (.02, .17, .05), e=.008, c=m, pat='metal', k=.006); H.sub('box', at=(fx + .0, .125, 0), h=(.03, .135, .0105), e=.003, c=0x050303, k=.002).sub('box', at=(fx - .008, .055, 0), h=(.036, .0105, .06), e=.003, c=0x050303, k=.002)
    light(B, 'visor', gain=1.25).box((fx - .012, .125, 0), (.004, .13, .0085), e=.002, c=0xff9a3a, k=.001).box((fx - .02, .055, 0), (.004, .0085, .054), e=.002, c=0xff9a3a, k=.001); glow(B, 'head', (.2, .1, 0), 0xff7a2a, .24); glow(B, 'head', (.2, .055, 0), 0xffb060, .1); H.line([(fx + .006, .27, .014), (fx + .008, .0, .014)], .005, c=go, pat='gold', k=.002).line([(fx + .006, .27, -.014), (fx + .008, .0, -.014)], .005, c=go, pat='gold', k=.002)
    H.tor((.012, .285, 0), .128, .012, w=.02, c=go, pat='gold', k=.004, soft=False); [H.cap(V3(.012 + np.cos(a) * .13, .29, np.sin(a) * .125), V3(.012 + np.cos(a) * .155, .39 + (.05 if i % 2 == 0 else 0), np.sin(a) * .15), .0125, .0015, c=go, pat='gold', k=.004) for i, a in enumerate(np.arange(12) / 12 * 6.283)]
    scripture(T, [((.21, .4, .15), (.7, .3, .6)), ((.2, .4, -.17), (.7, .3, -.6)), ((.24, .13, .1), (1, 0, .3)), ((.235, .12, -.12), (1, 0, -.35))], 3, .19, .036); chain(P, [(.22, .06, .12), (.3, -.04, .1), (.33, -.12, .02), (.3, -.03, -.08), (.22, .06, -.13)], .026, blotch(GOLD, 0x4a3414, 16)); h = B.sp['hand']; blade(F, (.012, -.3 - .055 * h, 0), 1.12, .062, (1, .12, 0), 0x5d5b60, .2, GOLD, .17, .35); B.weapon = 'none'; return B


# ---------------------------------------------------------------- roster B: he made his own saints
def staffcross(F, B, ln=.85, dn=.62, s=.2, c=GOLD, candles=False):
    """a processional cross, the wrong way up"""
    h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0); d = unit((1, .06, 0)); F.cap(o - d * dn, o + d * ln, .0145, c=blotch(0x4a3020, 0x20140c, 14), pat='wood', k=.003); [F.ell(o + d * t, .024, c=blotch(c, 0x4a3414, 16), pat='gold', k=.003) for t in (.18, ln - .04, -dn)]; flatcross(F, o + d * (ln + .06), (0, 0, 1), s, c, up=d, w=.14, th=.1); return o, d

def church_saint():
    """gilded alive. The mask is nailed on, and the smile is painted"""
    B = Body(skin=0xa98a74, scale=1.02, eyes=0, chest=[.14, .165, .185], belly=[.115, .14, .14], hand=1.35, neck=.05, head=1.1); nude(B, jaw=.9, nose=1, brow=.8, age=.3, gaunt=.6); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'); go = lambda X, Y, Z: mix(GOLD, 0x5a3c18, 0) * (1 - .5 * smooth(.05, .5, fbm(X * 16, Y * 16, Z * 16)))[..., None]
    habit(B, WHITE, -.8, .32, 51, .06, 11, .045, hem=.6); stole(B, RED, GOLD, -.5, 'icross', .085, .225, .078, .042); rope(B, 0x8f7f5c, r=.178); mantle(B, clothc(RED, 3), (.18, .265), (.52, .35), .03, seed=4, n=8)
    # the mask: a calm gold face, black holes, tears of wax
    H.fn((-.02, -.03, -.12), (.2, .27, .12), lambda X, Y, Z: np.maximum(np.sqrt(((X - .0) / 1.18) ** 2 + ((Y - .115) * .78) ** 2 + (Z * 1.12) ** 2) - .116, .045 + .25 * np.abs(Z) - X), c=go, pat='gold', k=.004, soft=False); G = dict(c=go, pat='gold')
    H.line([(.128, .16, 0), (.152, .1, 0), (.147, .088, 0)], [.011, .015, .012], k=.012, **G); [H.line([(.13, .165, .012 * s), (.127, .178, .042 * s), (.105, .165, .076 * s)], [.007, .008, .005], k=.008, **G) for s in (1, -1)]
    for s in (1, -1): H.sub('ell', at=(.135, .14, .042 * s), r=(.035, .0115, .022), c=0x050303, k=.003); ember(B, 'eye', 'head', (.112, .14, .042 * s), .006, 0xffb45a, .055); H.line([(.137, .125, .04 * s), (.139, .08, .043 * s), (.128, .02, .046 * s)], [.0055, .0065, .008], c=0x5a100c, pat='wet', k=.004); [H.ell((.09 - .0 * i, .03 + .2 * i, .086 * s * (1 - .15 * i)), .0095, c=C['iron'], pat='metal', k=.002) for i in (0, 1)]
    H.line([(.128, .05, .03), (.139, .044, .012), (.139, .044, -.012), (.128, .05, -.03)], [.004, .0075, .0075, .004], c=0x3a1210, pat='wet', k=.003); H.fn((-.17, -.06, -.15), (.09, .3, .15), lambda X, Y, Z: np.maximum(np.abs(np.sqrt(((X + .012) * .95) ** 2 + ((Y - .12) * .8) ** 2 + (Z * 1.02) ** 2) - .132 - .005 * np.sin(np.arctan2(Y - .1, Z) * 9)) - .007, X - .062), c=clothc(WHITE, 5), pat='cloth', k=.004, soft=False)
    halo(H, (-.105, .16, 0), .2, GOLD, 24, .06, .0095); flatcross(T, (.2, .24, 0), (1, .1, 0), .085, GOLD); [T.ell(p, .0085, c=GOLD, pat='gold', k=.001) for p in spline([(-.05, .5, .11), (.1, .46, .1), (.19, .38, .035), (.2, .34, 0), (.19, .38, -.035), (.1, .46, -.1), (-.05, .5, -.11)], 25)]; scripture(P, [((.19, .03, .0), (1, 0, 0))], 3, .24, .036); o, d = staffcross(F, B, .8, .7, .19); bells(F, [], .05); wraps(B, 0x75674f, .1); B.weapon = 'none'; return B


def church_censer():
    """throws the coals from the altar"""
    B = Body(skin=0xa08470, scale=1.03, eyes=0, chest=[.15, .17, .2], belly=[.13, .15, .15], hand=1.35, neck=.052); nude(B, jaw=1, nose=1.1, brow=1.2, age=.8, gaunt=1.2); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'); go = blotch(GOLD, 0x4a3414, 14); habit(B, WHITE, -.84, .34, 61, .05, 11, .045, hem=.6)
    # the dalmatic: a stiff red coat over the alb
    dc = icrosscol(clothc(0x5f1a16, 3), GOLD, .036, (-.0, .45), .15, .125); T.shell(snapshot(T), .012, below=.49, c=dc, pat='cloth', k=.004, soft=False); loose(drape(.1, -.42, .205, .33, 0x5f1a16, n=8, amp=.018, bell=.72, seed=62, rag=.03, rows=30, seg=170, th=.011, arc=(-.0 + .16, 2.98 - .1), col=lambda t, u, X, Y, Z, k: np.where((t > .9)[:, None], rgb(GOLD) * .9, k)), B, 'pelvis'); loose(drape(.1, -.42, .205, .33, 0x5f1a16, n=8, amp=.018, bell=.72, seed=63, rag=.03, rows=30, seg=170, th=.011, arc=(3.3, 6.283 - .16), col=lambda t, u, X, Y, Z, k: np.where((t > .9)[:, None], rgb(GOLD) * .9, k)), B, 'pelvis')
    [flatcross(P, (.2, -.2, .275 * s), (.6, .15, s), .14, GOLD, 'cloth', th=.05) for s in (1, -1)]; [B.p(u).shell(snapshot(B.p(u)), .012, c=clothc(0x5f1a16, 4), pat='cloth', k=.005, soft=False, above=-.26) for u, _, s in ARMS]; collar(B, 0x9d917a, 'cloth', .5, .088, .03)
    # a veil sewn over the face, two holes burnt through it, and a tall mitre
    H.fn((-.18, -.12, -.17), (.2, .24, .17), lambda X, Y, Z: np.maximum(np.abs(np.sqrt(((X - .005) * .96) ** 2 + (np.maximum(0, Y - .1) * .9) ** 2 + (Z * 1.08) ** 2) - .151 - .006 * np.sin(Z * 95 + 3 * Y) * smooth(.12, 0, Y)) - .006, np.maximum(-.005 - X, -Y - .07 + .015 * noise(Z * 30, 1, 1))), c=clothc(0x211b1e, 5), pat='cloth', k=.004, soft=False)
    for s in (1, -1): H.sub('ell', at=(.15, .13, .045 * s), r=(.05, .017, .022), c=0x120806, k=.004); ember(B, 'eye', 'head', (.128, .13, .045 * s), .0095, 0xff8a30, .09); H.tint((.15, .125, .045 * s), (.03, .035, .034), 0x1a0d08, .8)
    H.fn((-.16, .16, -.14), (.16, .56, .14), lambda X, Y, Z: np.maximum(np.maximum(np.abs(X + .005) - (.125 - .28 * np.maximum(0, Y - .2)) , np.abs(Z) - np.minimum(.122, .122 * np.clip((.52 - Y) / .2, 0, 1) ** .7 + .001)), .175 - Y) * .75, c=clothc(0x5f1a16, 6), pat='cloth', k=.003, soft=False); H.box((-.005, .195, 0), (.132, .02, .126), e=.012, c=go, pat='gold', k=.003); flatcross(H, (.105, .33, 0), (1, .28, 0), .16, GOLD, 'gold', th=.08); [H.line([(.122 - .28 * max(0, y - .2) , y, z) for y, z in ((.21, .11), (.33, .104), (.42, .07), (.505, .0), (.42, -.07), (.33, -.104), (.21, -.11))], .007, c=go, pat='gold', k=.002)]
    # the censer on its three chains, hanging from the fist
    h = B.sp['hand']; o = V3(.0, -B.sp['fa'] - .06 * h, 0); d = unit((-.93, -.36, 0)); e = o + d * .5; [chain(F, [o, o + d * .2 + np.cross(d, (0, 0, 1)) * 0, e + R3], .013, go) for R3 in (V3(0, 0, .07), V3(.03, -.06, -.04), V3(-.03, .06, -.04))]; R = frame(d, (0, 0, 1)); c1 = e + d * .1
    F.ell(c1, .1, c=go, pat='gold', k=.004, soft=False); [F.sub('ell', at=c1 + R @ V3(-.02, np.cos(a) * .1, np.sin(a) * .1), r=.028, c=0x1a0a04, k=.004) for a in np.arange(7) / 7 * 6.283]; F.cap(c1 - d * .06, c1 - d * .16, .075, .012, c=go, pat='gold', k=.006).cap(c1 + d * .09, c1 + d * .14, .03, .05, c=go, pat='gold', k=.004); light(B, 'coal', 'faF', 1.2).ell(c1, .086, c=0xff6a1c, k=.001); glow(B, 'faF', c1, 0xff7a2a, .34); glow(B, 'faF', c1 - d * .12, 0xffb060, .14); flatcross(F, c1 - d * .2, (0, 0, 1), .05, GOLD, up=-d)
    scripture(T, [((.17, .36, .1), (1, .2, .5)), ((.17, .35, -.1), (1, .2, -.5))], 12, .16, .032); stole(B, 0xb0a48c, GOLD, -.5, 'icross', .075, .27, .07, .034); B.weapon = 'none'; return B


def church_bellhead():
    """the bell is locked on until he has heard enough. He never has"""
    B = Body(skin=0xb08c78, scale=.98, eyes=0, chest=[.13, .16, .175], belly=[.095, .13, .115], arm=[.056, .043, .046, .036], leg=[.075, .054, .054, .04], hand=1.45, neck=.05); sk = marbled(0xb08c78, 5, 0x8a3a30, .35); nude2(B, sk, near='open', far='grip', nail=0x3a2018, curl=.5, gaunt=True); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'); K = dict(c=sk, pat='skin'); rs = rnd(5)
    for i in range(6): [T.line([(.12 - .006 * i, .38 - i * .042, .024 * s), (.106 - .008 * i, .388 - i * .042, .085 * s), (.02, .41 - i * .042, (.17 - .008 * i) * s)], .0105, k=.012, **K) for s in (1, -1)]
    for i in range(18): y = .06 + .36 * rs.rand(); T.line([(-.09, y, -.15), (-.14, y + .03, -.05), (-.14, y + .05, .06), (-.08, y + .06 * rs.rand(), .16)] if i % 3 else [(.12, y, -.1), (.135, y + .02, .0), (.12, y + .05, .1)], .0062, c=mix(0x6a1a14, 0x8a3a2c, rs.rand()), pat='wet', k=.008)
    # the bell
    bz = lambda X, Y, Z: np.clip(rgb(0x7a5c30) * (1 - .45 * smooth(.0, .5, fbm(X * 11, Y * 11, Z * 11)))[..., None] + rgb(0x4a6a5c) * (.35 * smooth(.25, .55, noise(X * 9, Y * 14, Z * 9)))[..., None], 0, 1); CX = .01
    def prof(y): t = np.clip((.36 - y) / .44, 0, 1); return .19 * (.52 + .2 * np.sqrt(t) + .34 * t ** 4)
    H.fn((-.24, -.1, -.24), (.26, .4, .24), lambda X, Y, Z: (lambda q: np.maximum(np.maximum(q - prof(Y), -(q - prof(Y) + .016) - 9 * (Y > .32)), np.maximum(Y - .36, -.08 - Y)) * .78)(np.hypot(X - CX, Z)), c=bz, pat='gold', k=.003, soft=False)
    for y, r in ((.3, .007), (.245, .006), (.02, .008), (-.035, .009), (-.07, .013)): H.tor((CX, y, 0), prof(y) + .001, r, c=bz, pat='gold', k=.003)
    H.tor((CX, .4, 0), .045, .014, c=bz, pat='gold', k=.006, rot=(1.57, 0, 0)); H.ell((CX, .355, 0), (.07, .02, .07), c=bz, pat='gold', k=.01)
    H.sub('box', at=(CX + .16, .165, 0), h=(.06, .105, .0115), e=.003, c=0x070403, k=.002).sub('box', at=(CX + .15, .105, 0), h=(.06, .0115, .056), e=.003, c=0x070403, k=.002); light(B, 'slot', gain=1.1).box((CX + .098, .165, 0), (.004, .095, .009), e=.002, c=0xff9a3a, k=.001).box((CX + .1, .105, 0), (.004, .009, .05), e=.002, c=0xff9a3a, k=.001); glow(B, 'head', (.18, .13, 0), 0xff7a2a, .2)
    H.line([(CX + .13, .28, .06), (CX + .14, .22, .075), (CX + .145, .19, .06), (CX + .15, .13, .085)], .004, c=0x0c0806, sub=True, k=.003); m = metalc(0x57534e, .4); T.tor((.01, .5, 0), .125, .016, w=.02, c=m, pat='metal', k=.003, soft=False); [T.line([V3(.01 + np.cos(a) * .125, .5, np.sin(a) * .125), V3(.01 + np.cos(a) * .185, .56, np.sin(a) * .185)], .013, c=m, pat='metal', k=.004) for a in (0, 1.57, 3.14, 4.71)]; T.box((.16, .475, .0), (.022, .034, .03), e=.006, c=m, pat='metal', k=.003); [T.line([(.135, .47 - .02 * i, .03 * i - .03), (.14, .36 - .03 * i, .04 * i - .04)], [.006, .003], c=0x5a100c, pat='wet', k=.005) for i in range(3)]
    skirt(B, .06, -.6, .15, .285, WHITE, n=8, amp=.032, rag=.12, seed=8); underrobe(B, clothc(WHITE, 8)); flatcross(P, (.27, -.28, 0), (1, .2, 0), .19, 0x74201a, 'cloth', th=.05); rope(B, r=.168); scripture(T, [((.125, .33, .06), (1, .1, .4)), ((.12, .26, -.07), (1, .1, -.4))], 9, .17, .034); wraps(B, 0x75674f, .12); chain(B.p('faN'), [(np.cos(a) * .052, -.06 - .012 * a, np.sin(a) * .052) for a in np.arange(0, 13, .6)], .015)
    # the clapper, for a club
    h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0); d = unit((1, .1, 0)); F.cap(o - d * .12, o + d * .42, .017, .021, c=m, pat='metal', k=.004).ell(o + d * .5, (.095, .078, .078), c=m, pat='metal', k=.02).cap(o + d * .56, o + d * .64, .032, .024, c=m, pat='metal', k=.01).tor(o - d * .14, .026, .008, c=m, pat='metal', k=.003, rot=(1.57, 0, 0)); B.weapon = 'none'; return B


def church_seraph():
    """his archangel: four wings of sword-iron bolted to a Templar, a halo of blades, a burning sword"""
    B = Body(skin=0x8a7464, scale=1.32, eyes=0, chest=[.2, .22, .26], belly=[.165, .19, .2], pelvis=[.16, .12, .2], sw=.31, hw=.12, arm=[.094, .076, .078, .06], leg=[.108, .084, .086, .062], ua=.33, fa=.31, th=.46, sh=.44, neck=.075, hand=1.65, foot=1.25, hipY=1.0); st = 0x7d766a; m = metalc(st, .4, 4); torso(B); pelvis(B); arms(B, gloves=metalc(0x4a4642, .3)); legs(B, feet=False); armoured(B, metalc(0x5a554e, .3)); T, P, H, F = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'); go = blotch(GOLD, 0x4a3414, 14)
    ml = metalc(0x5a554e, .3); coat(B, 0, 'mail', .016, sleeves=.8, col=ml, disp=creases(.004, 18)); plate(T, snapshot(T), .017, st, .4, above=.05, below=.47); [T.ell((.17, .33, .09 * s), (.075, .085, .09), c=m, pat='metal', k=.02) for s in (1, -1)]; flatcross(T, (.248, .25, 0), (1, .02, 0), .21, GOLD, w=.13, th=.08)
    loose(drape(.1, -.92, .2, .4, WHITE, n=12, amp=.055, seed=71, rag=.1, rows=54, seg=230, train=.08, th=.01, col=lambda t, u, X, Y, Z, k: k * (1 - .6 * smooth(.4, 1, t))[:, None]), B, 'pelvis'); flatcross(P, (.345, -.42, 0), (1, .13, 0), .32, 0x74201a, 'cloth', w=.13, th=.03); belt(B, C['leatherD'], r=.225, w=.03)
    # wings
    r = rnd(7)
    for s in (1, -1):
        for w, (o, a0, a1, L0, n) in enumerate(((V3(-.17, .42, .1 * s), 1.2, .05, .95, 8), (V3(-.17, .24, .09 * s), .1, -1.0, .72, 6))):
            for i in range(n):
                t = i / (n - 1); a = a0 + (a1 - a0) * t; L = L0 * (1 - .28 * t) * (.95 + .08 * r.rand()); d = unit(V3(-.42 - .16 * t, np.sin(a), s * np.cos(a) * .92)); b = o + d * .06 + V3(-.03 - .012 * i, 0, .012 * s * i); T.cap(b, b + d * L * .86, .042 * (1 - .2 * t), .034 * (1 - .2 * t), c=metalc(mix_i(st, 0x4a453e, r.rand()), .55, i), pat='metal', k=.002, flat=(0, .26), soft=False); T.cap(b + d * L * .84, b + d * L, .033 * (1 - .2 * t), .002, c=metalc(st, .4, i), pat='metal', k=.004, flat=(0, .3)); (T.ell(b + d * .07 + V3(-.02, 0, 0), .014, c=C['bronze'], pat='gold', k=.002))
            T.line([V3(-.12, o[1] - .02, .05 * s), o + V3(-.05, .04, .05 * s), o + V3(-.1, .1, .16 * s)], [.05, .042, .03], c=m, pat='metal', k=.012)
    # the face: a gold angel's, shut; the halo is swords
    H.fn((-.16, -.06, -.14), (.17, .3, .14), lambda X, Y, Z: np.sqrt(((X - .0) / 1.12) ** 2 + ((Y - .12) * .8) ** 2 + (Z * 1.1) ** 2) - .13, c=lambda X, Y, Z: np.where((X > .035 + .3 * np.abs(Z))[..., None], go(X, Y, Z), m(X, Y, Z)), pat=lambda X, Y, Z: np.where(X > .035 + .3 * np.abs(Z), PAT['gold'], PAT['metal']), k=.004, soft=False); G = dict(c=go, pat='gold')
    H.line([(.143, .165, 0), (.166, .1, 0), (.16, .086, 0)], [.012, .016, .012], k=.012, **G); [H.line([(.142, .172, .014 * s), (.138, .186, .046 * s), (.112, .17, .086 * s)], [.008, .009, .005], k=.008, **G).line([(.146, .142, .02 * s), (.142, .135, .045 * s), (.125, .142, .07 * s)], [.004, .0065, .003], k=.003, **G) for s in (1, -1)]; H.line([(.146, .048, .03), (.153, .042, .01), (.153, .042, -.01), (.146, .048, -.03)], [.004, .008, .008, .004], c=0x3a1a10, pat='wet', k=.003)
    for s in (1, -1): light(B, 'eye').line([(.1485, .139, .024 * s), (.1455, .1315, .045 * s), (.13, .138, .066 * s)], .0034, c=0xffa040, k=.001); glow(B, 'head', (.155, .135, .045 * s), 0xff7a2a, .085); H.line([(.15, .128, .044 * s), (.15, .07, .05 * s), (.13, .0, .052 * s)], [.005, .006, .003], c=0x1a0d08, pat='wet', k=.004)
    H.line([V3(.045 + .01 * np.cos(a * 2), .12 + np.cos(a) * .165, np.sin(a) * .122) for a in np.linspace(0, 6.283, 30)], .012, c=m, pat='metal', k=.004); c0 = V3(-.12, .17, 0); H.tor(c0, .19, .012, w=.006, c=m, pat='metal', k=.003, rot=(0, 0, 1.45)); t = V3(np.sin(-.12), np.cos(-.12), 0)
    for i in range(14): a = i / 14 * 6.283; d = t * np.cos(a) + V3(0, 0, 1) * np.sin(a); L = .2 if i % 2 == 0 else .12; H.cap(c0 + d * .18, c0 + d * (.18 + L), .02, .0015, c=metalc(st, .35, i), pat='metal', k=.003, flat=(0, .35)); (H.cap(c0 + d * .215 - np.cross(d, (1, 0, 0)) * .035, c0 + d * .215 + np.cross(d, (1, 0, 0)) * .035, .007, c=go, pat='gold', k=.002) if i % 2 == 0 else None)
    H.cap(c0, (-.05, .13, 0), .02, .03, c=m, pat='metal', k=.01); pauldrons(B, st, 3, .155, .4); gauntlets(B, st); greaves(B, st); trousers(B, 0, 'mail', .013, col=ml); boots(B, st, .06, False); collar(B, ml, 'mail', .505, .1, .034)
    scripture(T, [((.215, .4, .14), (.7, .3, .6)), ((.21, .4, -.15), (.7, .3, -.6))], 31, .2, .036); scripture(P, [((.24, .03, .1), (1, 0, .4)), ((.24, .03, -.1), (1, 0, -.4))], 41, .3, .04); h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0); d = unit((1, .12, 0)); a = blade(F, o, 1.05, .05, d, 0x3c3836, .17, GOLD, .17, .3)
    # fire along the edge
    L = light(B, 'burn', 'faF', 1.1)
    for i in range(26): t = .08 + .9 * i / 25; s = 1 if i % 2 else -1; q = a + d * (t * 1.02) + V3(-d[1], d[0], 0) * s * .034 * (1 - .4 * t); e = q + (d * (.06 + .05 * r.rand()) + V3(-d[1], d[0], 0) * s * (.028 + .03 * r.rand()) + V3(0, 0, .02 * r.randn())); L.cap(q - d * .02, e, .0125, .0012, c=mix(0xffb347, 0xff6a1c, r.rand()), k=.008)
    [glow(B, 'faF', a + d * t, 0xff7a2a, .3) for t in (.2, .5, .8)]; B.weapon = 'none'; return B
def mix_i(a, b, t): return crowd.mix_int(a, b, t)


FOES = {f.__name__: f for f in (church_soldier, church_bowman, church_bearer, church_templar, church_saint, church_censer, church_bellhead, church_seraph)}
