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
    H.fn((-.18, -.12, -.17), (.2, .24, .17), lambda X, Y, Z: np.maximum(np.abs(np.sqrt(((X - .005) * .96) ** 2 + (np.maximum(0, Y - .1) * .9) ** 2 + (Z * 1.08) ** 2) - .151 - .006 * np.sin(Z * 95 + 3 * Y) * smooth(.12, 0, Y)) - .006, np.maximum(np.maximum(-.005 - X, Y - .195), -Y - .07 + .015 * noise(Z * 30, 1, 1))), c=clothc(0x211b1e, 5), pat='cloth', k=.004, soft=False)
    for s in (1, -1): H.sub('ell', at=(.15, .13, .045 * s), r=(.05, .017, .022), c=0x120806, k=.004); ember(B, 'eye', 'head', (.128, .13, .045 * s), .0095, 0xff8a30, .09); H.tint((.15, .125, .045 * s), (.03, .035, .034), 0x1a0d08, .8)
    H.fn((-.18, .16, -.16), (.18, .56, .16), lambda X, Y, Z: np.maximum(np.maximum(np.abs(X + .005) - (.152 - .33 * np.maximum(0, Y - .2)) , np.abs(Z) - np.minimum(.142, .142 * np.clip((.52 - Y) / .2, 0, 1) ** .7 + .001)), .175 - Y) * .75, c=clothc(0x5f1a16, 6), pat='cloth', k=.003, soft=False); H.box((-.005, .192, 0), (.16, .023, .149), e=.012, c=go, pat='gold', k=.003); flatcross(H, (.119, .33, 0), (1, .33, 0), .16, GOLD, 'gold', th=.08); [H.line([(.148 - .33 * max(0, y - .2) , y, z) for y, z in ((.21, .128), (.33, .121), (.42, .08), (.505, .0), (.42, -.08), (.33, -.121), (.21, -.128))], .007, c=go, pat='gold', k=.002)]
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
    h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0); d = unit((1, .1, 0)); F.cap(o - d * .12, o + d * .42, .017, .021, c=m, pat='metal', k=.004).ell(o + d * .5, (.095, .078, .078), c=m, pat='metal', k=.02).cap(o + d * .56, o + d * .64, .032, .024, c=m, pat='metal', k=.01).tor(o - d * .14, .026, .008, c=m, pat='metal', k=.003, rot=(1.57, 0, 0))
    # his cross, tied to his back the wrong way up. It is a part of its own: in his first rush he takes it in his hands (js/battle/foes.js). The grip is its middle, the head points down
    B.opts.setdefault('attach', {})['cross'] = ['torso', [-.215, .36, .0]]; Q = B.p('cross'); wd = blotch(0x4a3322, 0x1f140d, 12); Q.box((0, -.33, 0), (.026, .60, .034), e=.008, c=wd, pat='wood', k=.004).box((0, -.60, 0), (.024, .036, .30), e=.008, c=wd, pat='wood', k=.004)
    [Q.box((0, y, z), h, e=.004, c=metalc(0x57534e, .5), pat='metal', k=.003) for y, z, h in ((.24, 0, (.032, .03, .041)), (-.90, 0, (.032, .035, .041)), (-.60, .28, (.03, .042, .026)), (-.60, -.28, (.03, .042, .026)))]; [Q.line([(.03 * np.cos(a) * 1.2, -.60 + .055 * np.sin(a * .5 + j), .042 * np.sin(a) * 1.1) for a in np.linspace(0, 6.283, 14)], .008, c=0x7a6a4c, pat='cloth', k=.003) for j in range(3)]; [Q.cap((.02, -.60, z), (.055, -.60, z), .008, .011, c=C['iron'], pat='metal', k=.002) for z in (-.17, 0, .17)]
    T.line([(-.2, .45, .05), (-.02, .47, .165), (.135, .34, .07), (.13, .2, -.08), (.0, .1, -.15), (-.17, .08, -.03)], .013, c=0x7a6a4c, pat='cloth', k=.004); B.weapon = 'none'; return B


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
# ---------------------------------------------------------------- the two that will not fall
def key(P, o, d, side, L, r, c, pat='gold', bow=.09, bit=(.2, .19), th=.03, cut=True, k=.003):
    """a key: a trefoil to hold at o, a shaft along d, the bit on `side`"""
    o = np.asarray(o, float); d = unit(d); s = np.asarray(side, float); s = unit(s - d * (d @ s)); n = np.cross(d, s); K = dict(c=c, pat=pat, k=k); P.cap(o, o + d * L, r, **K)
    for q in (o - d * bow * 1.5, o - d * bow * .55 + s * bow * .8, o - d * bow * .55 - s * bow * .8): P.line([q + (d * np.cos(a) + s * np.sin(a)) * bow * .55 for a in np.linspace(0, 6.283, 19)], r * .8, **K)
    for t in (.03, .12, .82 - bit[0] / L * .4): P.cap(o + d * L * t, o + d * (L * t + r * .9), r * 1.7, **K)
    R = np.stack([d, s, n], 1); m = o + d * (L - bit[0] * .62) + s * bit[1] * .5; g = max(bit) * .85 + r
    def f(X, Y, Z):
        q = np.stack([X - m[0], Y - m[1], Z - m[2]], -1) @ R; u, v, w = q[..., 0], q[..., 1], q[..., 2]; e = np.maximum(np.maximum(np.abs(u) - bit[0] / 2, np.abs(v) - bit[1] / 2 - r * .5), np.abs(w) - th)
        if cut: a, b = bit[0] * .075, bit[1]; e = np.maximum(e, -np.minimum(np.maximum(np.abs(u) - a, np.abs(v) - b * .33), np.maximum(np.abs(v - b * .12) - a, np.abs(u) - bit[0] * .24))); e = np.maximum(e, -np.maximum(np.abs(np.abs(u) - bit[0] * .3) - a, b * .36 - v))
        return e * .85
    P.fn(m - g, m + g, f, soft=False, **K)


def church_gate():
    """Peter's keys, and nobody gets in: the lock is shut on his head, the church's own door is his shield"""
    B = Body(skin=0xa98a74, scale=1.3, eyes=0, chest=[.215, .22, .28], belly=[.225, .2, .25], pelvis=[.18, .13, .225], sw=.33, hw=.13, arm=[.11, .09, .09, .068], leg=[.12, .094, .094, .068], ua=.32, fa=.3, neck=.085, hand=1.7, foot=1.3, hipY=.92); nude(B, jaw=1.15, nose=1.1, brow=1., age=.8, gaunt=.8, mouth=.9); T, P, H, F, N = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'), B.p('faN')
    armoured(B, metalc(0x4d4843, .5)); ir = 0x4b453f; m = metalc(ir, .5, 5); dk = metalc(0x37322e, .45, 2); go = blotch(GOLD, 0x4a3414, 14); ml = metalc(0x4d4843, .5); RD = 0x5c1d18
    # a brigandine: red cloth over iron, a brass nail wherever they meet
    def nail(X, Y, Z): u = np.arctan2(Z / .27, X / .24) / 6.283 * 26; v = Y / .062; u = u + .5 * (np.floor(v) % 2); return np.hypot((u % 1) - .5, (v % 1) - .5)
    coat(B, 0, 'mail', .014, creases(.004, 18), sleeves=.85, top=.5, col=ml); rc = clothc(RD, 3); T.shell(snapshot(T), .016, below=.475, c=lambda X, Y, Z: np.where((nail(X, Y, Z) < .17)[..., None], rgb(GOLD) * .95, rc(X, Y, Z) * (1 - .35 * smooth(.42, .5, np.abs((Y / .062) % 1 - .5)))[..., None]), pat=lambda X, Y, Z: np.where(nail(X, Y, Z) < .17, PAT['gold'], PAT['cloth']), k=.004, soft=False, disp=lambda X, Y, Z: .009 * (1 - smooth(.08, .2, nail(X, Y, Z))) - .004 * smooth(.42, .5, np.abs((Y / .062) % 1 - .5)))
    skirt(B, .06, -.36, .235, .3, ml, 'mail', n=6, amp=.01, rag=.006); [panel(B, 'pelvis', .275, .08, -.62, .15, .19, WHITE, out=.09, rag=.1, amp=.015, back=b, seed=15 + b, rows=24, seg=25) for b in (0, 1)]; flatcross(P, (.365, -.3, 0), (1, .13, 0), .25, 0x74201a, 'cloth', w=.14, th=.03)
    belt(B, C['leatherD'], r=.262, w=.036, pouch=False); [T.cap((.02, .5 - .0 * s, .1 * s), (.0, .52, .15 * s), .05, c=ml, pat='mail', k=.03) for s in (1, -1)]
    # the crossed keys on his chest, hanging bits down like the cross
    [key(T, (.268 + .012 * s, .36, .105 * s), (0.03, -1, -.8 * s), (0, -.5, s), .31, .0115, go, bow=.04, bit=(.07, .075), th=.009, cut=False) for s in (1, -1)]
    pauldrons(B, ir, 4, .175, .5); gauntlets(B, ir); greaves(B, ir); trousers(B, 0, 'mail', .013, disp=creases(.004, 18), col=ml); boots(B, C['leatherD'], .1, False)
    # the padlock: shut over his eyes, only the mouth is left out
    beard(H, 0x6b6257, .07); sm = lambda X, Y, Z: (lambda a, b, c: np.linalg.norm(np.stack([np.maximum(a, 0), np.maximum(b, 0), np.maximum(c, 0)], -1), axis=-1) + np.minimum(np.maximum(a, np.maximum(b, c)), 0) - .035)(np.abs(X - .006) - .112, np.abs(Y - .195) - .088, np.abs(Z) - .108 + .22 * np.maximum(0, .15 - Y))
    H.fn((-.16, .05, -.16), (.17, .34, .16), sm, c=m, pat='metal', k=.004, soft=False, rough=(.003, 14)); [H.box((.006, y, 0), (.151, .013, .147 - (.012 if y < .15 else 0)), e=.03, c=dk, pat='metal', k=.003, soft=False) for y in (.285, .105)]
    H.line([(.006, .29, .088 * np.cos(a) * 1.0) if a in (0, np.pi) else (.006, .33 + .12 * np.sin(a), .088 * np.cos(a)) for a in np.linspace(0, np.pi, 17)], .026, c=dk, pat='metal', k=.004, rough=(.002, 20)); [H.cap((.006, .3, .088 * s), (.006, .325, .088 * s), .037, c=m, pat='metal', k=.004) for s in (1, -1)]
    H.fn((.13, .11, -.08), (.185, .29, .08), lambda X, Y, Z: np.maximum(np.sqrt(((Y - .2) * .82) ** 2 + Z ** 2) - .06 - .006 * np.cos(np.arctan2(Y - .2, Z) * 8), np.abs(X - .157) - .009), c=go, pat='gold', k=.002, soft=False); H.sub('ell', at=(.16, .218, 0), r=(.075, .026, .026), c=0x070302, k=.002).sub('cap', a=(.16, .21, 0), b=(.16, .163, 0), r1=.0085, r2=.0165, c=0x070302, k=.002)
    light(B, 'keyhole', gain=1.3).ell((.118, .218, 0), (.005, .024, .024), c=0xff9a3a, k=.001).cap((.118, .21, 0), (.118, .165, 0), .0075, .0145, c=0xff8a2a, k=.001); glow(B, 'head', (.185, .2, 0), 0xff7a2a, .13)
    [H.ell((.146, y, z), .0125, c=go, pat='gold', k=.002) for y in (.285, .105) for z in (.1 if y > .2 else .088, -.1 if y > .2 else -.088)]; [flatcross(H, (.006, .195, .152 * s), (0, 0, s), .08, GOLD, th=.1) for s in (1, -1)]; [H.line([(.126, .085, z), (.128, .055, z * 1.05), (.118, .02 - .03 * i, z * 1.1)], [.006, .0055, .003], c=0x5a100c, pat='wet', k=.004) for i, z in enumerate((.05, -.03, -.062))]
    # the door, torn out of its frame
    w0 = V3(.03, -.1, .155); hw, sp, bot = .27, .1, -.5; r = rnd(9)
    wd = lambda X, Y, Z: np.clip((rgb(0x58402c) * (1 + .22 * (np.sin(np.floor((X - w0[0]) / .09) * 7.3) * .5))[..., None]) * (1 + .16 * np.sin(X * 210 + 7 * noise(X * 26, Y * 2.4, 1)) - .4 * smooth(.1, .6, noise(X * 32, Y * 3, 4)))[..., None], 0, 1)
    def door(X, Y, Z):
        x, y, z = X - w0[0], Y - w0[1], Z - w0[2] + .35 * (X - w0[0]) ** 2; a = np.maximum(np.abs(x) - hw, bot - y + .035 * np.abs(noise(np.floor(x / .09) * 3.1, 1, 2)) + .02 * noise(x * 60, 3, 1)); b = np.maximum(np.hypot(x + hw * .5, y - sp), np.hypot(x - hw * .5, y - sp)) - hw * 1.5; e = np.where(y < sp, a, b); gr = .008 * (1 - smooth(.0, .06, np.abs((x / .09 + .5) % 1 - .5)))
        return np.maximum(e, np.abs(z) - .03 + gr) * .85
    N.fn(w0 + (-hw - .03, bot - .05, -.09), w0 + (hw + .03, .52, .06), door, c=wd, pat='wood', k=.003, soft=False); zf = lambda x: w0[2] - .35 * x * x + .032; at = lambda x, y, u=0.: V3(w0[0] + x, w0[1] + y, zf(x) + u)
    rim = [(-hw, bot + .05), (-hw, sp)] + [(-(1.5 * np.cos(a) - .5) * hw, sp + 1.5 * hw * np.sin(a)) for a in np.linspace(.1, 1.23, 9)] + [((1.5 * np.cos(a) - .5) * hw, sp + 1.5 * hw * np.sin(a)) for a in np.linspace(1.23, .1, 9)] + [(hw, sp), (hw, bot + .05)]; N.line([at(x * .97, y, -.006) for x, y in rim], .017, c=dk, pat='metal', k=.003, flat=None)
    for y in (.2, -.33):
        w = hw * (.99 if y < 0 else .9); N.line([at(x, y, .002) for x in np.linspace(-w, w * .62, 9)], [.028 - .0012 * i for i in range(9)], c=m, pat='metal', k=.003); [N.line([at(w * (.6 + .28 * np.sin(a * 1.15)), y + s * (.075 - .075 * np.cos(a * 1.1)), .003) for a in np.linspace(0, 2.6, 10)], [.0165 - .0009 * i for i in range(10)], c=m, pat='metal', k=.003) for s in (1, -1)]; rivets(N, [at(x, y, .026) for x in (-.21, -.12, -.03, .06)], .0125, go); N.cap(at(-hw - .015, y - .045, -.02), at(-hw - .015, y + .045, -.02), .026, c=dk, pat='metal', k=.004)
    flatcross(N, at(.0, -.04, .012), (0, 0, 1), .31, GOLD, w=.13, th=.06); c0 = at(.18, -.13, .03); N.ell(c0, .024, c=dk, pat='metal', k=.004); N.line([c0 + V3(np.sin(a) * .05, -.05 + np.cos(a) * .05, .012) for a in np.linspace(0, 6.283, 21)], .0095, c=dk, pat='metal', k=.002)
    # what people nailed to it, and what they shot at it
    for i, (x, y, l) in enumerate(((-.17, .08, .17), (-.13, -.12, .2), (.15, .08, .15))): parchment(N, at(x, y, .008), (0, 0, 1), l, .05, 20 + i, wax=False); N.ell(at(x, y - .01, .02), .011, c=dk, pat='metal', k=.002)
    for x, y, d in ((.09, .33, (.3, .25, 1)), (-.06, .37, (-.1, .35, 1)), (.2, -.23, (.35, .1, 1))): d = unit(d); a = at(x, y, 0); N.cap(a, a + d * .2, .0072, c=C['wood'], pat='wood', k=.002); [N.cap(a + d * (.13 + .02 * j), a + d * (.16 + .02 * j), .011, .016, c=0x8f887c, pat='cloth', k=.002) for j in (0, 1)]
    # keys on his belt, and the great one
    q = V3(.17, -.02, -.225); P.line([q + V3(np.cos(a) * .035, np.sin(a) * .085, -np.cos(a) * .075) for a in np.linspace(0, 6.283, 23)], .0095, c=dk, pat='metal', k=.002); [key(P, q + V3(.02 * (i - 2) * -1, -.1, .035 * (i - 2) - .01), (.03 * (i - 2), -1, -.1 + .16 * (i - 2)), (.4, 0, 1 if i % 2 else -1), .13 + .02 * (i % 3), .0075, [dk, go, m][i % 3], 'metal' if i % 3 != 1 else 'gold', bow=.026, bit=(.036, .036), th=.006, cut=False) for i in range(5)]
    h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0); d = unit((1, .1, 0)); key(F, o - d * .12, d, (0, -1, 0), 1.12, .027, metalc(0x5d5347, .45, 8), 'metal', .105, (.25, .25), .036); F.cap(o - d * .1, o + d * .1, .031, c=blotch(C['leatherD'], 0x1a100a, 20), pat='leather', k=.003, disp=lambda X, Y, Z: .003 * np.sin((X + Y) * 200))
    scripture(T, [((.2, .44, .19), (.7, .3, .6)), ((.2, .44, -.2), (.7, .3, -.6))], 31, .2, .038); B.weapon = 'none'; return B


def stonec(c=0x9c9b95, seed=0, blood=.5, f=5.):
    """old carved stone, soot in the hollows, and cracks that bleed: (colour, relief)"""
    a = rgb(c); ck = lambda X, Y, Z: np.abs(noise(X * f + seed, Y * f * .8, Z * f) + .35 * noise(X * f * 2.7, Y * f * 2.3 + seed, Z * f * 2.7))
    def col(X, Y, Z):
        q = ck(X, Y, Z); t = smooth(-.2, .55, fbm(X * 5 + seed, Y * 4, Z * 5))[..., None]; g = (1 + .13 * noise(X * 90, Y * 90, Z * 90))[..., None]; s = a * (1 - .34 * t) * [1, .995, .975] * g; s = s * (1 - .3 * smooth(.2, .5, noise(X * 26, Y * 4 + seed, Z * 26))[..., None])
        b = (smooth(-.12, .16, noise(X * 3 + seed, Y * 3, Z * 3 + 7)) * blood * 2).clip(0, 1); w = (1 - smooth(.008, .034, q))[..., None]; run = ((1 - smooth(.0, .16, ck(X, Y + .05, Z))) * b * smooth(.05, .4, noise(X * 40, Y * 3, Z * 40)))[..., None] * .75
        s = s * (1 - run) + rgb(0x5a1712) * run; k = rgb(0x1b1512) * (1 - b[..., None]) + rgb(0x6d1410) * b[..., None]; return np.clip(s * (1 - w) + k * w, 0, 1)
    return col, lambda X, Y, Z: -.009 * (1 - smooth(.0, .03, ck(X, Y, Z))) - .0025 * smooth(.35, .6, noise(X * 34, Y * 34, Z * 34))


def petrify(B, parts, seed=0, c=0x9c9b95, blood=.5):
    for i, n in enumerate(parts):
        col, rel = stonec(c, seed + 3 * i, blood)
        for o in B.S[n].ops if n in B.S else ():
            if o.get('tint'): continue
            o['c'] = col; o['pat'] = 'stone'; d = o.get('disp')
            if not o.get('sub') and (o['t'] in ('shell', 'fn') or not d): o['disp'] = (lambda d, rel: lambda X, Y, Z: rel(X, Y, Z) + (d(X, Y, Z) if d else 0))(d, rel)
        for M in B.X.get(n, ()): v = M['v']; l = M['c'].mean(1); M['c'] = np.clip(col(v[:, 0], v[:, 1], v[:, 2]) * (.45 + .6 * l / max(1e-3, np.percentile(l, 90)))[:, None], 0, 1).astype(np.float32); M['p'] = np.full_like(M['p'], PAT['stone'])


def church_stone():
    """the saint off his own tomb. They walled a living man in it, and the cracks still bleed"""
    B = Body(skin=0x9c5a4c, scale=1.32, eyes=0, chest=[.2, .22, .27], belly=[.185, .19, .235], pelvis=[.17, .13, .22], sw=.325, hw=.125, arm=[.108, .088, .088, .068], leg=[.116, .09, .092, .066], ua=.32, fa=.3, neck=.09, hand=1.75, foot=1.35, hipY=.93, head=1.12); nude(B, jaw=1.05, nose=1.1, brow=1.1, age=.5, gaunt=.5); T, P, H, F, N = B.p('torso'), B.p('pelvis'), B.p('head'), B.p('faF'), B.p('faN'); B.S['head'].ops = []
    habit(B, WHITE, -.9, .43, 71, .02, 13, .06, hem=.4, puff=.03); stole(B, WHITE, WHITE, -.6, 'icross', .13, .3, .1, .055); mantle(B, clothc(WHITE), (.27, .37), (.54, .24), .015, seed=9, n=11, amp=.022, th=.016); panel(B, 'pelvis', .29, .05, -.66, .1, .14, WHITE, out=.09, rag=.01, amp=.006, seed=5, rows=24, seg=25)
    T.line(spline([(-.1, .545, .16), (.12, .5, .15), (.27, .4, .05), (.285, .34, 0), (.27, .4, -.05), (.12, .5, -.15), (-.1, .545, -.16)], 25), .02, c=0, k=.005); flatcross(T, (.31, .24, 0), (1, .1, 0), .2, 0, 'stone', w=.15, th=.12); petrify(B, [n for n in B.S if n != 'head'], 5, blood=.55)
    # the man inside
    head(B, jaw=1.05, nose=1.15, brow=1.2, age=.7, gaunt=1.6); mt = meat(0x8a3a30, 4); [o.update(c=mt, pat='wet') for o in H.ops if not o.get('tint') and not o.get('sub')]; crowd.scream(H, mt, .95, 0xb9a87f)
    # the face they carved over him: calm, eyes shut; a third of it has come away
    col, rel = stonec(0xa9a8a2, 40, .8, 7.); brk = lambda X, Y, Z: (lambda q: q)(np.sqrt(((Y - .115) / .115) ** 2 + ((Z + .062) / .073) ** 2 + (np.minimum(0, X - .02) / .05) ** 2) - 1 + .3 * noise(Y * 34, Z * 34, 3) + .14 * noise(Y * 90, Z * 90, 5)) * .06; K = dict(c=col, pat='stone', soft=False, clip=lambda X, Y, Z: -brk(X, Y, Z))
    skull = lambda X, Y, Z: np.sqrt((X / 1.16) ** 2 + ((Y - .115) * .8) ** 2 + (Z * 1.08) ** 2) - .142; H.fn((-.18, -.05, -.16), (.2, .3, .16), lambda X, Y, Z: np.maximum(skull(X, Y, Z), -(skull(X, Y, Z) + .017) * 1. - 9 * (X < -.02)), k=.003, disp=rel, **K); G = dict(c=col, pat='stone', clip=K['clip'])
    H.line([(.152, .17, 0), (.18, .1, 0), (.172, .083, 0)], [.013, .019, .015], k=.014, **G); [H.line([(.156, .175, .015 * s), (.153, .19, .048 * s), (.122, .175, .09 * s)], [.008, .0095, .006], k=.01, **G).ell((.139, .14, .05 * s), (.02, .017, .028), k=.006, **G).line([(.158, .131, .026 * s), (.157, .126, .05 * s), (.142, .131, .075 * s)], .0032, c=0x1b1512, sub=True, k=.002, clip=K['clip']) for s in (1, -1)]; H.line([(.156, .042, .034), (.168, .036, .013), (.168, .036, -.013), (.156, .042, -.034)], [.005, .0095, .0095, .005], k=.005, **G).line([(.166, .043, .03), (.176, .041, 0), (.166, .043, -.03)], .0028, c=0x1b1512, sub=True, k=.002)
    b2 = lambda X, Y, Z: .012 * np.sin(np.arctan2(X, Z) * 16 + 14 * Y); H.fn((-.0, -.2, -.13), (.2, .05, .13), lambda X, Y, Z: np.sqrt(((X - .085) / .8) ** 2 + ((Y + .03) * .62) ** 2 + (Z / 1.05) ** 2) - .085 + .35 * np.maximum(0, Y - .01), c=col, pat='stone', k=.012, disp=b2)
    # his mitre, cracked
    H.fn((-.18, .18, -.17), (.19, .68, .17), lambda X, Y, Z: np.maximum(np.maximum(np.abs(X - .005) - (.155 - .3 * np.maximum(0, Y - .26)), np.abs(Z) - .152 * np.clip((.62 - Y) / .24, 0, 1) ** .7 - .001), .2 - Y) * .75, c=col, pat='stone', k=.004, soft=False, disp=rel); H.box((.005, .225, 0), (.164, .024, .158), e=.014, c=col, pat='stone', k=.004); flatcross(H, (.14, .385, 0), (1, .3, 0), .19, col, 'stone', w=.15, th=.12); H.sub('ell', at=(.05, .6, -.13), r=(.2, .1, .085), c=col, k=.004, disp=lambda X, Y, Z: .02 * noise(X * 30, Y * 30, Z * 30))
    [H.line([V3(.158 - .3 * max(0, y - .26), y, z) for y, z in ((.27, .14), (.42, .13), (.51, .085), (.6, 0))], .009, c=col, pat='stone', k=.003)]
    ember(B, 'eye', 'head', (.108, .142, -.044), .0135, 0xffb45a, .11); [H.line([(.13, .06 - .0 * i, -.03 - .018 * i), (.15, .0, -.034 - .02 * i), (.15, -.06 - .03 * i, -.036 - .02 * i)], [.006, .007, .003], c=0x5a100c, pat='wet', k=.004) for i in range(3)]
    # more of him shows where the stone broke
    wound(T, (.235, .29, -.15), (1, .1, -.6), (.085, .11), .045, 4, 0x6a1712, 0x7d766a, 6); wound(B.p('uaF'), (.05, -.17, -.09), (.5, 0, -1), (.05, .085), .035, 0, 0x6a1712, 0x7d766a, 9)
    # candles people lit on him, prayers they stuck to him
    for i, (x, z, hh, r) in enumerate(((-.02, .29, .11, .024), (.06, .27, .07, .02), (-.09, .27, .06, .021), (-.03, -.29, .08, .023), (.05, -.265, .12, .02))): candlelit(B, T, 'flames', 'torso', x, .475 - .25 * abs(abs(z) - .24), z, hh, r, 60 + i)
    scripture(T, [((.26, .37, .13), (.9, .3, .35)), ((.27, .3, .17), (.9, .1, .5))], 51, .17, .036); scripture(P, [((.31, .03, -.13), (1, 0, -.3)), ((.3, .02, .15), (1, 0, .4))], 61, .26, .042); rosary(N, [(np.cos(a) * (.1 + .012 * np.sin(a * 2)), -.13 - .02 * np.sin(a), np.sin(a) * .1) for a in np.linspace(0, 6.283, 9)], 0x3a2014, .013, tail=((.1, -.13, .03), (.13, -.32, .05)), s=.05)
    # a piece of the church for a club: a column, held by the iron that was inside it
    cc, cr = stonec(0x8f8e88, 77, .35, 6.); h = B.sp['hand']; o = V3(.012, -B.sp['fa'] - .055 * h, 0); d = unit((1, .1, 0)); R = frame(d, (0, 1, 0)); e = o + d * .2; F.cap(o - d * .14, o + d * .3, .024, c=metalc(0x4a4038, .7), pat='metal', k=.004, rough=(.003, 30))
    def column(X, Y, Z):
        q = np.stack([X - e[0], Y - e[1], Z - e[2]], -1) @ R; x, r0 = q[..., 0], np.hypot(q[..., 1], q[..., 2]); a = np.arctan2(q[..., 2], q[..., 1]); w = .082 - .009 * np.abs(np.cos(a * 6)) + .0 * x; w = np.where(x > .5, .098 + .09 * smooth(.5, .66, x), w); w = np.where((x > .47) & (x < .515), .108, w); sq = np.maximum(np.maximum(np.abs(q[..., 1]), np.abs(q[..., 2])) - .175, np.abs(x - .7) - .045)
        return np.minimum(np.maximum(np.maximum(r0 - w, x - .68), -x + .03 + .05 * noise(q[..., 1] * 22, q[..., 2] * 22, 1)), sq) * .8
    m = e + d * .36; F.fn(m - .56, m + .56, column, c=cc, pat='stone', k=.003, soft=False, disp=cr); y, z = R @ V3(0, 1, 0), R @ V3(0, 0, 1); [flatcross(F, e + d * .6 + v * .165, v, .1, cc, 'stone', up=-d, th=.14) for v in (z, -z)]; [F.ell(e + d * .7 + (y * a + z * b) * .172, .04, c=cc, pat='stone', k=.012) for a in (1, -1) for b in (1, -1)]
    F.tint(e + d * .68, (.12, .14, .2), 0x4a120e, .55); chain(F, [o + d * .02 + V3(0, .0, .06), V3(.06, -.2, .075), V3(-.05, -.12, .06), V3(-.07, -.1, -.05), V3(.05, -.16, -.09), o + d * .08 + V3(0, .02, -.05)], .024); B.weapon = 'none'; return B


def mix_i(a, b, t): return crowd.mix_int(a, b, t)


FOES = {f.__name__: f for f in (church_soldier, church_bowman, church_bearer, church_templar, church_saint, church_censer, church_bellhead, church_seraph, church_gate, church_stone)}
