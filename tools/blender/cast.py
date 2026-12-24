"""PARAXITICAL, The Cursed Reliquary: who is who. One function per body; each returns a people.Body."""
import numpy as np
from people import *
from kit import Sculpt, rgb, mix, noise, fbm, smooth, loft

HOST = dict(eyes=0x9dff9d, eyeGlow=True, chest=[.16, .18, .215], arm=[.078, .06, .062, .046])


def nude(B, **face):
    torso(B); pelvis(B); arms(B); legs(B); head(B, **face); return B


def cross(c, g, w=.026, x0=.05):
    a, b = clothc(c, 1), rgb(g)
    def f(x, y, z):
        m = (x > x0) & (((np.abs(z) < w) & (y > .05) & (y < .43)) | ((np.abs(y - .305) < w) & (np.abs(z) < .098)))
        worn = smooth(-.5, -.1, noise(x * 45, y * 45, z * 45)); return a(x, y, z) * (1 - (m * worn)[..., None]) + b * (m * worn)[..., None]
    return f


# ---------------------------------------------------------------- the hosts
def hat(): return dict(attach=dict(hat=['head', [0, 0, 0]]))
def straps(T, c, z=.1): [T.line([(-.13, .47, z * s), (-.02, .515, z * s), (.1, .46, z * s), (.165, .36, z * s)], .014, c=c, pat='leather', k=.004, flat=(2, 1.6)) for s in (1, -1)]


def host():
    """the plain body every bought piece of armour is fitted to: a commoner in a linen shirt"""
    B = Body(**HOST, skin=0xb08c72); nude(B, jaw=1.08, nose=1.05, brow=1.15, age=.4)
    coat(B, C['linen'], 'cloth', .012, creases(.006, 20), sleeves=.4, top=.49); skirt(B, .04, -.17, .152, .195, C['linen'], n=7, amp=.014, rag=.02, seed=1)
    belt(B, pouch=False); trousers(B, 0x5b5145); wraps(B); H = B.p('head'); hair(H, 0x33271e, 'short'); beard(H, 0x33271e, .03); scar(H); return B


def host_guard():
    """the guard: kettle hat, rusted mail, a wet red cape, a tired brown beard"""
    B = Body(**HOST, skin=0xb08a70); nude(B, jaw=1.1, nose=1.1, brow=1.15, age=.5)
    m = metalc(C['mail'], .3); coat(B, 0, 'mail', .016, sleeves=.5, col=m, disp=creases(.004, 18)); skirt(B, .03, -.24, .155, .2, m, 'mail', n=6, amp=.012, rag=.008, th=.008)
    collar(B, m, 'mail', .505, .08, .03); bracers(B); belt(B); trousers(B, 0x3a322b); boots(B); r = clothc(C['red'])
    panel(B, 'torso', lambda t: .17 + .05 * t + .05 * np.sin(t * 2.2), .49, -.5, .17, .3, C['red'], back=True, rag=.05, amp=.022, seed=3, rows=16, seg=25, curve=.35)
    for s in (1, -1): B.p('torso').line([(-.14, .49, .12 * s), (-.02, .515, .12 * s), (.09, .475, .1 * s), (.165, .41, .05 * s)], [.026, .024, .02, .016], c=r, pat='cloth', k=.006)
    B.p('torso').ell((.175, .4, 0), (.012, .024, .024), c=C['bronze'], pat='gold', k=.003).cap((.17, .41, -.05), (.17, .41, .05), .007, c=C['bronze'], pat='gold', k=.003)
    H = B.p('head'); hair(H, 0x4a3426, 'crop'); beard(H, 0x4a3426, .05); kettle(B.p('hat')); B.opts = hat(); return B


def host_butcher():
    """a big bald butcher: rolled sleeves, a leather apron stiff with old blood"""
    B = Body(**HOST, skin=0xb58268); nude(B, jaw=1.28, nose=1.2, brow=1.3, age=.35, gaunt=.0, red=1.5); H = B.p('head')
    coat(B, 0x77716a, 'cloth', .013, creases(.006, 20), sleeves=0, top=.48); skirt(B, .04, -.14, .155, .19, 0x77716a, n=7, amp=.012, seed=2)
    for u, _, s in ARMS: B.p(u).tor((0, -.25, 0), .068, .017, c=clothc(0x77716a), pat='cloth', k=.006, rough=(.005, 40), rot=(.1, 0, .1))
    ap = blotch(0x5e402b, 0x5a1712, 8, .05, .35); panel(B, 'torso', lambda t: .185 + .006 * np.sin(t * 3), .4, .02, .1, .15, ap, 'leather', out=0, rag=.0, amp=.002, curve=.22); panel(B, 'pelvis', .185, .08, -.44, .155, .19, ap, 'leather', out=.05, rag=.03, amp=.008, curve=.22)
    straps(B.p('torso'), C['leatherD'], .085); belt(B, C['leatherD'], pouch=False); trousers(B, 0x3e342c); boots(B)
    stubble(H, 0x5a463a, .7); locks(H, [[(.143, .07, .003 * s), (.134, .066, .025 * s), (.116, .05, .044 * s), (.106, .02, .048 * s)] for s in (1, -1) for _ in range(2)], 0x4a372a, .009, .003); [brows(H, 0x4a372a, s) for s in (1, -1)]; scar(H, -.05); return B


def host_gravedigger():
    """an old gravedigger: a drooping felt hat, a patched long coat, a red scarf"""
    B = Body(**HOST, skin=0xa98d78); nude(B, jaw=.95, nose=1.35, brow=1.25, age=.95, gaunt=.7); c = blotch(0x3a332c, 0x57493a, 7, .15, .3)
    coat(B, 0, 'cloth', .016, creases(.007, 18), sleeves=.9, top=.49, col=c); skirt(B, .05, -.46, .165, .27, c, n=7, amp=.03, rag=.05, slit=.12, seed=5); collar(B, 0x7a2219, y=.5, R=.082, r=.034)
    B.p('torso').line([(.09, .48, .05), (.17, .4, .07), (.2, .24, .06)], [.024, .022, .016], c=clothc(0x7a2219), pat='cloth', k=.01, rough=(.005, 30)); rivets(B.p('torso'), [(.188 - .015 * abs(i - 1.3), .38 - .09 * i, -.03) for i in range(4)], .011)
    belt(B, 0x40301f); trousers(B, 0x3a332b); boots(B); H = B.p('head'); hair(H, 0x8a847a, 'shag'); beard(H, 0x8a847a, .018, mous=False)
    P = B.p('hat'); f = clothc(0x3f362c, 2, 9); P.fn((-.17, .15, -.15), (.16, .38, .15), lambda X, Y, Z: _h(X + .02 * (Y - .2) * 9, (Y - .185) * .74 + .15, Z) - .012, c=f, pat='cloth', k=.01, above=.175, rough=(.012, 14), soft=False)
    P.fn((-.31, .02, -.31), (.29, .24, .31), lambda X, Y, Z: np.maximum(np.abs(Y - (.195 + .02 * noise(X * 6, 1, Z * 6) - .9 * np.maximum(np.hypot(X, Z) - .12, 0) ** 1.6 - .03 * smooth(.05, .2, X))) - .007, np.hypot(X * 1.02, Z) - .262 - .012 * noise(X * 14, 0, Z * 14)) * .8, c=f, pat='cloth', k=.015, soft=False)
    P.tor((-.006, .2, 0), .134, .006, s=.92, w=.012, c=0x241c16, pat='leather', k=.003, soft=False); B.opts = hat(); return B


from people import _hell as _h


def host_hunter():
    """the hunter: long black hair, a wolf-fur mantle, a leather jerkin"""
    B = Body(**HOST, skin=0xa8866c); nude(B, jaw=1.05, nose=1.1, brow=1.2, age=.45, gaunt=.5); j = blotch(0x573d2b, 0x3a281d, 10, 0, .5)
    coat(B, 0, 'leather', .016, lambda X, Y, Z: .002 * noise(X * 30, Y * 18, Z * 30), sleeves=0, top=.48, col=j); skirt(B, .04, -.2, .155, .21, j, 'leather', n=5, amp=.008, rag=.02, seg=48)
    for u, f, s in ARMS: B.p(u).shell(snapshot(B.p(u)), .012, c=clothc(0x4a4438), pat='cloth', k=.006, disp=creases(.007, 24), soft=False)
    bracers(B); belt(B, C['leatherD']); trousers(B, 0x3a3328); boots(B, h=.27); rivets(B.p('torso'), [(.182, .13 + .06 * i, .012 * (-1) ** i) for i in range(5)], .007)
    fur(B, (-.02, .455, 0), (.175, .075, .285), 0x6e6152); [fur(B, (0, .0, .01 * s), (.1, .075, .098), 0x6e6152, u, 60) for u, _, s in ARMS]
    B.p('torso').cap((.17, .43, .05), (.18, .41, -.05), .014, .01, c=C['bone'], pat='bone', k=.005); H = B.p('head'); hair(H, 0x1d1815, 'long'); beard(H, 0x1d1815, .045); return B


def fur(B, at, r, c, part='torso', n=170, seed=3, ln=.05):
    """a pelt: tapering tufts lying down over each other"""
    rs = np.random.RandomState(seed); T = B.p(part); T.ell(at, np.array(r) * .9, c=mix(c, 0, .4), pat='fur', k=.02, soft=False)
    for i in range(n):
        a = rs.rand() * 6.283; h = rs.rand() ** .8 * 1.5 - .5; q = np.sqrt(max(0, 1 - h * h * .8)); p = np.array(at) + [np.cos(a) * r[0] * q, h * r[1], np.sin(a) * r[2] * q]; o = np.array([np.cos(a) * q, .25 * h, np.sin(a) * q])
        l = ln * (.7 + .6 * rs.rand()); T.cap(p, p + o * l * .4 + [rs.randn() * .008, -l * .75, rs.randn() * .008], .0155, .002, c=mix(c, 0x2a231c, .55 * rs.rand()), pat='fur', k=.004)


def robes(B, c, ln=-.68, w=.3, sl=.62, seed=0, puff=.018):
    coat(B, c, 'cloth', puff, creases(.007, 16), sleeves=.25, top=.49); skirt(B, .06, ln, .16, w, c, n=8, amp=.034, rag=.05, seed=seed, rows=11, seg=60)
    for _, f, s in ARMS:  # wide sleeves
        l = B.sp['fa']; A = np.linspace(0, 6.283, 26, endpoint=False); R = []
        for i in range(6): t = i / 5; r = B.sp['arm'][2] + .016 + .05 * t ** 1.3; R.append(np.stack([np.cos(A) * r * (1 + .06 * np.sin(A * 5 + seed)) - .018 * t, 0 * A - .0 - l * sl * t - .035 * t ** 2 * np.maximum(0, -np.cos(A)) + .008 * t * noise(A * 3, s, seed), np.sin(A) * r], 1))
        B.x(f, loft(R, clothc(c, seed), 'cloth', thick=.007, flip=True))


def beads(T, c, r=.0105, depth=.22, n=22, pat='wood', cross=None):
    x = lambda y, z: .012 + .165 * np.sqrt(max(.05, 1 - ((y - .3) / .19) ** 2 - (z / .22) ** 2)) + .028
    for i in range(n + 1): a = i / n * np.pi; z = .1 * np.cos(a); y = .48 - depth * np.sin(a); T.ell((x(y, z), y, z), r, c=c, pat=pat, k=.002)
    y = .48 - depth - .035
    if cross: T.box((x(y, 0) + .004, y, 0), (.008, .05, .0095), c=cross, pat='wood', k=.002, e=.003).box((x(y, 0) + .004, y + .016, 0), (.0085, .0095, .032), c=cross, pat='wood', k=.002, e=.003)
    return x(y, 0), y


def host_monk():
    """the monk: a tonsure, a dark habit, a rope, wooden beads"""
    B = Body(**HOST, skin=0xb28d70); nude(B, jaw=1, nose=1.1, brow=1.1, age=.5); robes(B, 0x3d3129, seed=2); rope(B, tail=True); beads(B.p('torso'), 0x5f4028, cross=0x5f4028)
    B.p('torso').line([(-.1, .5, .13), (-.17, .44, .07), (-.185, .38, 0), (-.17, .44, -.07), (-.1, .5, -.13)], [.04, .05, .055, .05, .04], c=clothc(0x3d3129, 1), pat='cloth', k=.02, rough=(.007, 18)); collar(B, 0x3d3129, R=.088, r=.028); wraps(B, 0x5a4c3b)
    H = B.p('head'); hair(H, 0x3d2c20, 'tonsure'); stubble(H, 0x4a3a30); [brows(H, 0x3d2c20, s) for s in (1, -1)]; scar(H); return B


def host_pilgrim():
    """the pilgrim: gaunt, hooded, a wooden cross"""
    B = Body(**HOST, skin=0xac9782); nude(B, jaw=.86, nose=1.3, brow=1.25, age=.8, gaunt=1); robes(B, 0x66523c, seed=3); rope(B); beads(B.p('torso'), 0x3a2a1c, .006, .2, 34, cross=0x765436); wraps(B, 0x6a5c49); mantle(B, 0x5a4834, (.19, .27), (.52, .37), seed=2)
    H = B.p('head'); stubble(H, 0x55463a); hair(H, 0x55463a, 'crop'); [brows(H, 0x55463a, s) for s in (1, -1)]; hood(B.p('hat'), 0x5a4834, seed=1); B.opts = hat(); return B


def host_ringer():
    """the bell-ringer: a bandaged head, a coil of bell rope, a bell round the neck"""
    B = Body(**HOST, skin=0xa8957f); nude(B, jaw=.9, nose=1.15, brow=1.15, age=.6, gaunt=.8); g = 0x68665e; coat(B, g, 'cloth', .013, creases(.007, 20), sleeves=.85, top=.48); skirt(B, .04, -.2, .152, .205, g, n=7, amp=.016, rag=.03, seed=6)
    T = B.p('torso'); tw = lambda X, Y, Z: .0025 * np.sin(np.arctan2(Y - .3, X) * 40 + Z * 200)
    for i in range(3): T.tor((.0, .3, .03 + i * .014), .235 - i * .008, .0145, c=0x94835f, pat='leather', k=.002, rot=(1.571 - .55, 0, .0), disp=None, s=.85, soft=False)
    x, y = beads(T, 0x3a2a1c, .005, .17, 34); T.fn((x - .06, y - .06, -.06), (x + .06, y + .05, .06), lambda X, Y, Z: np.maximum(np.hypot(X - x - .012, Z) - .014 - .026 * np.clip((y + .03 - Y) / .085, 0, 1) ** 1.8, np.abs(Y - y + .012) - .042) * .8, c=C['bronze'], pat='gold', k=.002)
    belt(B, 0x40301f); trousers(B, 0x49433b); boots(B, 0x3a2b20); H = B.p('head'); hair(H, 0x5f4d3b, 'shag'); stubble(H, 0x5f4d3b); [brows(H, 0x5f4d3b, s) for s in (1, -1)]
    P = B.p('hat'); l = blotch(0xc2b595, 0x7a2a1e, 12, .25, .5)
    for i in range(5): P.fn((-.17, .1, -.13), (.15, .3, .13), lambda X, Y, Z, i=i: np.maximum(np.abs(_h(X, Y, Z) - .012) - .0055, np.abs(Y - .142 - .024 * i - (.25 - .12 * i) * X * (-1) ** i * .8 - .05 * Z * (-1) ** i) - .0165), c=l, pat='cloth', k=.003, rough=(.002, 50))
    B.opts = hat(); return B


def host_squire():
    """the squire: young, a padded coat, a red tabard with a worn gold cross"""
    B = Body(**HOST, skin=0xbd987e); nude(B, jaw=.95, nose=.9, brow=.95, age=.08, gaunt=.1, red=1.3); q = 0x7a6c54; coat(B, q, 'quilt', .02, quilted(), sleeves=.9); skirt(B, .04, -.24, .165, .215, q, 'quilt', n=8, amp=.01, rag=.01)
    T = B.p('torso'); T.shell(snapshot(T), .008, below=.48, c=cross(C['red'], C['gold']), pat='cloth', k=.004, soft=False, clip=lambda X, Y, Z: np.abs(Z) - .15)
    for b in (0, 1): panel(B, 'pelvis', .185, .08, -.42, .14, .175, C['red'], out=.06, rag=.04, amp=.012, back=b, seed=b)
    belt(B); trousers(B, 0x4a3c2e); boots(B); pauldrons(B, C['steel'], 2, .1); H = B.p('head'); hair(H, 0x5f4029, 'shag'); [brows(H, 0x5f4029, s) for s in (1, -1)]; return B


def host_widow():
    """the widow: a black veil over a white wimple, a red shawl"""
    B = Body(**HOST, skin=0xb89d88); nude(B, jaw=.8, nose=.92, brow=.8, age=.6, gaunt=.6, lips=1.2); robes(B, 0x2a2526, ln=-.76, w=.34, seed=4); mantle(B, 0x6a1e1a, (.2, .28), (.515, .32), .04, seed=6, n=9); rope(B, 0x4a3a30); wraps(B, 0x2d2724)
    H = B.p('head'); [brows(H, 0x3a2c24, s) for s in (1, -1)]; P = B.p('hat'); w = clothc(0xc4baa4, 1); ring = [(.075 - .02 * (1 - np.sin(a)), .112 + .098 * np.sin(a), .08 * np.cos(a)) for a in np.linspace(0, 6.283, 17)]; P.line(ring, .014, c=w, pat='cloth', k=.01)
    P.cap((.02, .03, 0), (.0, -.03, 0), .085, .09, c=w, pat='cloth', k=.02, disp=drapes(.005, 9)); hood(P, 0x262122, deep=-.012, seed=2); veil(B, 0x262122); B.opts = hat(); return B


def veil(B, c, ln=.42):
    A = np.linspace(1.9, 4.38, 26); R = []
    for i in range(10): t = i / 9; r = .115 + .1 * t ** .8; R.append(np.stack([np.cos(A) * r * (1 + .06 * t * np.sin(A * 9)) - .02, .2 - ln * t + .02 * t * noise(A * 5, 0, 1), np.sin(A) * r * 1.25], 1))
    B.x('hat', loft(R, clothc(c, 3), 'cloth', closed=False, thick=.006, flip=True))


def host_witch():
    """the hedge-witch: pale, red hair out of a grey hood, herbs and teeth on a cord"""
    B = Body(**HOST, skin=0xc3ae9a); nude(B, jaw=.84, nose=1.05, brow=.9, age=.25, gaunt=.5, lips=1.3); robes(B, 0x565750, ln=-.7, seed=5); mantle(B, 0x4a4b46, (.2, .28), (.52, .34), .05, seed=3); rope(B, 0x54402e); wraps(B, 0x5a5142)
    x, y = beads(B.p('torso'), 0x3a2a1c, .005, .16, 34); T = B.p('torso')
    for i, (c, p, r) in enumerate([(0x6e6a3c, 'cloth', .013), (C['bone'], 'bone', .009), (0x7a5a2f, 'wood', .013), (C['bone'], 'bone', .01), (0x66603a, 'cloth', .013), (C['bone'], 'bone', .009)]): z = (i - 2.5) * .03; T.ell((x - .1 * abs(z) - .3 * z * z * 6 + .012, y - .005 + 2.2 * abs(z) ** 1.4 * .9, z), (r, r * 2, r), c=c, pat=p, k=.002, rough=(.002, 60))
    H = B.p('head'); hair(H, 0x8a3a1c, 'crop', seed=4); [brows(H, 0x7a3418, s) for s in (1, -1)]
    for s in (1, -1): locks(B.p('torso'), [[(.06, .56, .07 * s + .008 * i), (.13, .47, .09 * s + .012 * i), (.185, .36, .095 * s + .01 * i), (.2, .25, .085 * s + .012 * i)] for i in (-1, 0, 1)], 0x8a3a1c, .016, .004, 5)
    hood(B.p('hat'), 0x5e5f59, deep=-.005, seed=4); B.opts = hat(); return B


# ---------------------------------------------------------------- the church's people
def knight():
    """Templar: a great helm, mail, a torn red surcoat with a worn gold cross, a battered shield"""
    B = Body(scale=1.12, chest=[.165, .18, .215], eyes=0, hand=1.35, skin=C['skin']); torso(B); pelvis(B); arms(B, gloves=metalc(C['dark'], .3)); legs(B, feet=False)
    m = metalc(C['mail'], .25); coat(B, 0, 'mail', .018, sleeves=.7, col=m, disp=creases(.004, 18)); T = B.p('torso')
    T.shell(snapshot(T), .012, below=.485, c=cross(C['red'], C['gold']), pat='cloth', k=.004, soft=False, disp=lambda X, Y, Z: .005 * np.sin(np.arctan2(Z, X) * 6 + 4 * noise(X * 5, Y * 5, Z * 5)) * smooth(.35, 0, Y) + .003 * noise(X * 20, Y * 14, Z * 20))
    skirt(B, .06, -.34, .165, .215, m, 'mail', n=6, amp=.01, rag=.006); skirt(B, .075, -.54, .185, .29, clothc(C['red'], 2), n=7, amp=.03, rag=.08, slit=.16, seed=4)
    belt(B, C['leatherD'], r=.205); trousers(B, 0, 'mail', .013, disp=creases(.004, 18), col=m); greaves(B); boots(B, C['iron'], .06, False); pauldrons(B, 0xa2a29e, r=.138); gauntlets(B, 0x77777a)
    collar(B, m, 'mail', .505, .09, .032); greathelm(B.p('head')); B.weapon = 'sword'; B.opts = dict(offhand='shield'); return B


def grunt():
    """militia: a kettle hat, a padded coat, a ragged red tabard"""
    B = Body(hand=1.35, skin=0xb48e74); nude(B, jaw=1.05, nose=1.2, brow=1.1, age=.55, gaunt=.4, red=1.4); q = 0x5c5244; coat(B, q, 'quilt', .024, quilted(), sleeves=.92); skirt(B, .05, -.27, .165, .225, q, 'quilt', n=8, amp=.012, rag=.02)
    T = B.p('torso'); T.shell(snapshot(T), .008, below=.485, c=clothc(C['red'], 1), pat='cloth', k=.004, soft=False, clip=lambda X, Y, Z: np.abs(Z) - .13 - .01 * noise(Y * 14, 0, 0))
    for b in (0, 1): panel(B, 'pelvis', .185, .08, -.44, .125, .165, C['red'], out=.06, rag=.09, amp=.012, back=b, seed=3 + b)
    belt(B); trousers(B, 0x4a3c2e); boots(B); H = B.p('head'); beard(H, 0x3a2b20, .02); hair(H, 0x3a2b20, 'crop'); kettle(H, rust=.6); collar(B, q, 'quilt', .5, .085, .03); B.weapon = 'sword'; return B


def ghoul():
    """a starved thing in a rag: ribs, a spine, a jaw too full of teeth, long claws"""
    B = Body(skin=0x9a9a86, scale=.94, eyes=0xffd9a0, eyeGlow=True, chest=[.12, .15, .16], belly=[.085, .12, .1], pelvis=[.1, .09, .13], arm=[.046, .034, .037, .028], leg=[.06, .042, .044, .032], ua=.34, fa=.33, th=.46, sh=.45, neck=.04, hand=1.45, foot=1.25, head=1.18)
    sp = B.sp; g = skinc(sp['skin']); torso(B); pelvis(B); legs(B); T = B.p('torso'); K = dict(c=g, pat='skin')
    for i in range(6):
        for s in (1, -1): y = .4 - i * .042; T.line([(.112 - .006 * i, y - .02, .022 * s), (.1 - .008 * i, y - .012, .085 * s), (.02, y + .012, (.158 - .008 * i) * s), (-.07, y + .035, .11 * s), (-.11, y + .04, .03 * s)], .0125, k=.014, **K)
    T.sub('ell', at=(.12, .1, 0), r=(.05, .085, .085), k=.04)
    for i in range(8): T.ell((-.112 + .02 * abs(i - 4) / 4, .04 + i * .058, 0), (.022, .017, .014), k=.012, **K)
    H = head(B, jaw=1.15, nose=.55, brow=1.45, cheek=1.35, age=1, gaunt=2, mouth=2.2, red=.2, lips=0); t = 0xb9a67c
    for i in range(9):
        z = -.036 + i * .009; x = .137 - 8 * z * z; H.cap((x, .066, z), (x + .003, .04 + .004 * (i % 3), z), .0048, .0015, c=t, pat='bone', k=.0015).cap((x - .004, .018, z), (x, .042 - .004 * (i % 2), z), .0045, .0015, c=t, pat='bone', k=.0015)
    for s in (1, -1): H.line([(-.01, .125, .092 * s), (-.05, .17, .128 * s), (-.085, .2, .142 * s)], [.022, .014, .004], k=.012, flat=(0, .6), **K)
    locks(H, [[(-.03 + .02 * i, .25, .03 * j), (-.1, .2, .05 * j), (-.13, .08, .055 * j)] for i in (0, 1) for j in (-1, 0, 1)], 0x4a443a, .006, .002)
    claws(B, g); coat_rag(B, C['redD']); T.line([(-.1, .43, .12), (.05, .44, .1), (.12, .25, -.02), (.09, .06, -.09)], [.048, .046, .05, .044], c=clothc(C['redD']), pat='cloth', k=.006, rough=(.012, 18), flat=(0, .7)); return B


def claws(B, c, nail=0x2f2a24, bony=True, part=ARMS):
    """long open hands with nails"""
    sp = B.sp; h = sp['hand']; a = sp['arm']; K = dict(c=c, pat='skin')
    for u, f, s in part:
        U, F = B.p(u), B.p(f); L, l = sp['ua'], sp['fa']
        if bony: U.cap((0, 0, 0), (0, -L, 0), a[0], a[1], k=.02, **K).ell((.01, -L * .4, 0), (a[0], L * .3, a[0]), k=.02, **K).ell((-.01, -L, 0), a[1] * 1.15, k=.015, **K); F.cap((0, 0, 0), (0, -l, 0), a[2], a[3], k=.02, **K).ell((.008, -l * .25, 0), (a[2] * 1.1, l * .25, a[2] * 1.05), k=.02, **K)
        F.ell((.012, -l - .035 * h, 0), (.034 * h, .036 * h, .02 * h), k=.015, **K)
        for i in range(4):
            x = -.02 + .017 * i; p = [np.array([.012 + x * h, -l - .055 * h, 0]), np.array([.02 + x * 1.5 * h, -l - .092 * h, .008 * s]), np.array([.034 + x * 1.8 * h, -l - .122 * h, -.012 * s]), np.array([.05 + x * 1.9 * h, -l - .15 * h, -.04 * s])]
            F.line(p[:3], [.0115 * h, .0095 * h, .008 * h], k=.004, **K).cap(p[2], p[3], .0075 * h, .0012, c=nail, pat='bone', k=.002)
        F.line([(.03, -l - .02 * h, 0), (.06, -l - .045 * h, -.02 * s), (.075, -l - .075 * h, -.035 * s)], [.013 * h, .01 * h, .002], k=.006, **K)


def coat_rag(B, c, ln=-.22): r = B.sp['pelvis'][2]; skirt(B, .05, ln, r * .98, r * 1.35, c, n=6, amp=.018, rag=.11, seed=9, rows=8, seg=44)


def brute():
    """a giant in an executioner's hood: stitched skin, chains, a leather apron"""
    B = Body(skin=0xa08c78, scale=1.3, eyes=0xff7a3a, eyeGlow=True, chest=[.2, .22, .27], belly=[.2, .2, .235], pelvis=[.16, .12, .21], sw=.29, hw=.12, arm=[.108, .088, .088, .068], leg=[.112, .088, .088, .062], ua=.32, fa=.3, neck=.085, hand=1.75, foot=1.35, hipY=.92, head=1.02)
    nude(B, jaw=1.3, nose=1.1, brow=1.4, age=.5, gaunt=0); T = B.p('torso'); st = 0x2a1a14
    for P, a, b in ((T, (.2, .15, .06), (.15, .4, .17)), (B.p('uaN'), (.09, -.05, .05), (.08, -.25, .07)), (T, (.19, .06, -.12), (.2, .28, -.05))):
        a, b = np.array(a), np.array(b); P.sub('cap', a=a, b=b, r1=.006, r2=.006, k=.012, c=0x5a2a22); d = np.cross(b - a, (1, 0, 0)); d = d / np.linalg.norm(d) * .02
        for i in range(8): q = a + (b - a) * (i + .5) / 8; P.cap(q - d, q + d, .0035, c=st, pat='leather', k=.002)
    chain(T, [(.13, .5, -.2), (.225, .38, -.1), (.235, .2, .05), (.2, .05, .18)], .026); chain(T, [(.12, .5, .2), (.23, .36, .08), (.24, .2, -.06), (.2, .05, -.19)], .026)
    ap = blotch(0x4f3727, 0x4a1510, 7, .1, .4); panel(B, 'pelvis', .2, .08, -.5, .19, .23, ap, 'leather', out=.06, rag=.05, amp=.01, curve=.2); skirt(B, .05, -.24, .205, .27, 0x2f2723, n=6, amp=.02, rag=.08, seed=2); belt(B, C['leatherD'], w=.028, pouch=False)
    trousers(B, 0x35302a); boots(B); bracers(B, C['leatherD']); hood(B.p('head'), 0x231f1e, deep=.0, seed=3); mantle(B, 0x231f1e, (.21, .3), (.545, .4), .05, seed=5); B.weapon = 'maul'; return B


def chain(P, pts, R=.022, c=None):
    """iron links along a path"""
    pts = [np.array(p, float) for p in pts]; seg = [np.linalg.norm(b - a) for a, b in zip(pts, pts[1:])]; n = max(2, int(sum(seg) / (R * 1.45))); c = c or metalc(C['iron'], .35)
    for i in range(n + 1):
        d = sum(seg) * i / n; k = 0
        while k < len(seg) - 1 and d > seg[k]: d -= seg[k]; k += 1
        q = pts[k] + (pts[k + 1] - pts[k]) * min(1, d / seg[k]); t = (pts[k + 1] - pts[k]) / seg[k]; u = np.cross(t, (1, 0, .1)); u /= np.linalg.norm(u); v = np.cross(t, u); w = u if i % 2 else v
        a = q - t * R * .55; b = q + t * R * .55; r = R * .24
        P.cap(a + w * R * .5, b + w * R * .5, r, c=c, pat='metal', k=.002).cap(a - w * R * .5, b - w * R * .5, r, c=c, pat='metal', k=.002).cap(a + w * R * .5, a - w * R * .5, r, c=c, pat='metal', k=.004).cap(b + w * R * .5, b - w * R * .5, r, c=c, pat='metal', k=.004)


def archer():
    """a hooded bowman: a quilted jerkin, a short wet cloak, a quiver"""
    B = Body(scale=.98, chest=[.145, .165, .195], hand=1.35, skin=0xad8a70); nude(B, jaw=.95, nose=1.2, brow=1.1, age=.4, gaunt=.8); c = 0x46433a
    coat(B, 0x6a5038, 'quilt', .018, quilted(.005, .04), sleeves=0, top=.485); skirt(B, .04, -.22, .155, .21, 0x6a5038, 'quilt', n=6, amp=.012, rag=.03); [B.p(u).shell(snapshot(B.p(u)), .013, c=clothc(0x55503f), pat='cloth', k=.006, disp=creases(.007, 24), soft=False) for u, _, s in ARMS]
    bracers(B); belt(B, C['leatherD']); trousers(B, 0x433d33); boots(B, h=.26); hood(B.p('head'), c, deep=.01, seed=6); mantle(B, c, (.19, .265), (.525, .34), .05, seed=7); panel(B, 'torso', lambda t: .19 + .05 * np.sin(t * 2), .42, -.3, .2, .27, c, back=True, rag=.09, amp=.02, seed=8, seg=21)
    H = B.p('head'); stubble(H, 0x3a2c22); T = B.p('torso'); a, b = np.array((-.25, .06, .1)), np.array((-.3, .46, -.1)); T.cap(a, b, .05, .056, c=blotch(C['leather'], C['leatherD'], 14), pat='leather', k=.004, soft=False).sub('ell', at=b + (0, .05, -.025), r=(.045, .05, .045), k=.004, c=C['black'])
    for i in range(6): q = b + [.018 * np.cos(i * 2.1), 0, .018 * np.sin(i * 2.1)]; e = q + [-.03 + .02 * np.sin(i), .17 + .02 * (i % 3), -.075]; T.cap(q, e, .0045, c=C['wood'], pat='wood', k=.002).cap(q + (e - q) * .72, e, .011, .014, c=0x8f887c, pat='cloth', k=.002, flat=(0, .4))
    T.line([(-.2, .4, -.12), (.0, .5, -.12), (.17, .33, 0), (.16, .12, .12), (0, .06, .17)], .013, c=C['leatherD'], pat='leather', k=.004); B.weapon = 'bow'; return B


def zealot():
    """a flagellant: a scourged back, sackcloth, a rope, a chain on the wrist, eyes full of candlelight"""
    B = Body(skin=0xc09a84, scale=.98, chest=[.14, .16, .19], belly=[.115, .14, .135], arm=[.066, .05, .053, .041], eyes=0xffc070, eyeGlow=True, hand=1.35, head=1.12); nude(B, jaw=.95, nose=1.15, brow=1.3, age=.7, gaunt=1.2, mouth=.6); T = B.p('torso'); rs = np.random.RandomState(4)
    for i in range(16): y = .08 + .36 * rs.rand(); T.sub('cap', a=(-.16, y, -.15), b=(-.165, y + .1 * rs.randn(), .15), r1=.03, r2=.028, k=.006, c=0x6a1f18) if False else T.line([(-.09, y, -.17), (-.15, y + .03, -.06), (-.15, y + .05, .06), (-.08, y + .08 * rs.rand(), .17)], .0065, c=mix(0x6a1a14, 0x8a3a2c, rs.rand()), pat='wet', k=.008)
    for i in range(4): T.sub('cap', a=(.13, .38 - .07 * i, -.1 + .03 * i), b=(.14, .3 - .07 * i, .03 + .02 * i), r1=.004, r2=.004, k=.006, c=0x6e221a)
    skirt(B, .06, -.6, .15, .27, C['sack'], n=8, amp=.032, rag=.12, seed=8); rope(B, r=.18); T.line([(-.02, .49, .14), (-.15, .43, .1), (-.18, .34, 0), (-.15, .43, -.1), (-.02, .49, -.14), (.07, .47, -.07), (.1, .44, 0), (.07, .47, .07), (-.02, .49, .14)], .032, c=clothc(0x5f4e3b), pat='cloth', k=.02, rough=(.011, 16)); wraps(B, 0x75674f, .1)
    H = B.p('head'); hair(H, 0x3d2c20, 'tonsure'); beard(H, 0x3d2c20, .05); scar(H, -.05); l = B.sp['fa']; chain(B.p('faF'), [(np.cos(a) * .058, -l * .3 - .016 * a, np.sin(a) * .058) for a in np.arange(0, 13, .6)], .017); B.weapon = 'flail'; return B


# ---------------------------------------------------------------- the bug-men: insects made of armour and old wax
def chit(c, seed=0, f=9):
    a = rgb(c); d = mix(c, 0x120c08, .7)
    return lambda x, y, z: np.clip((a + (d - a) * smooth(.1, .7, fbm(x * f + seed, y * f, z * f))[..., None]) * (1 + .18 * noise(x * 60, y * 22, z * 60)[..., None]), 0, 1)


def bug(c, seed=0, plates=5, **sp):
    B = Body(skin=c, eyeGlow=True, **{**dict(hand=1.4, foot=1.3, head=1.15), **sp}); sp = B.sp; g = chit(c, seed); m = dict(c=g, pat='chitin'); soft = dict(c=chit(mix(c, 0x5a3a2a, .5), seed), pat='wet')
    torso(B, soft['c']); pelvis(B, soft['c']); legs(B, soft['c'], feet=False); T = B.p('torso')
    for o in T.ops: o['pat'] = 'wet'
    ch, be = sp['chest'], sp['belly']
    for i in range(5): y = .0 + .045 * i; t = i / 4; T.fn((-.35, y - .03, -.35), (.35, y + .06, .35), lambda X, Y, Z, y=y, t=t: np.maximum(np.sqrt((X / (be[0] + (ch[0] - be[0]) * t)) ** 2 + (Z / (be[2] + (ch[2] - be[2]) * t)) ** 2) * be[2] - be[2] * (1.09 - .8 * (Y - y)), np.abs(Y - y - .012) - .028) * .7, k=.004, soft=False, **m)
    for s in (1, -1): T.ell((ch[0] * .45, .33, ch[2] * .42 * s), (ch[0] * .75, .115, ch[2] * .56), k=.006, soft=False, **m)
    for u, f, s in ARMS:
        U, F = B.p(u), B.p(f); a = sp['arm']; L, l = sp['ua'], sp['fa']; U.cap((0, 0, 0), (0, -L, 0), a[0] * .7, a[1] * .7, k=.01, **soft).cap((0, -.03, 0), (0, -L + .035, 0), a[0] * 1.12, a[1] * 1.05, k=.004, soft=False, **m).ell((0, -.005, .012 * s), (a[0] * 1.55, a[0] * 1.15, a[0] * 1.5), k=.004, soft=False, **m); F.cap((0, 0, 0), (0, -l, 0), a[2] * .72, a[3] * .75, k=.01, **soft).cap((0, -.035, 0), (0, -l + .02, 0), a[2] * 1.2, a[3] * 1.1, k=.004, soft=False, **m)
        for i in range(3): F.cap((-a[2], -.07 - .055 * i, 0), (-a[2] - .045, -.1 - .055 * i, 0), .011, .0015, c=mix(c, 0, .6), pat='chitin', k=.004)
    for t, h, s in LEGS:
        T2, H = B.p(t), B.p(h); g2 = sp['leg']; L, l = sp['th'], sp['sh']; T2.cap((0, -.04, 0), (0, -L + .05, 0), g2[0] * 1.12, g2[1] * 1.08, k=.004, soft=False, **m); H.cap((0, -.045, 0), (0, -l + .04, 0), g2[2] * 1.2, g2[3] * 1.15, k=.004, soft=False, **m).ell((.02, 0, 0), g2[2] * .95, k=.004, soft=False, **m)
        for i in range(4): H.cap((-g2[2], -.07 - .08 * i, 0), (-g2[2] - .055, -.045 - .08 * i, 0), .012, .0015, c=mix(c, 0, .6), pat='chitin', k=.004)
        for i in (-1, 0, 1): H.line([(.0, -l + .01, 0), (.07 * sp['foot'], -l - .015, .035 * i), (.13 * sp['foot'], -l - .045, .05 * i)], [.03, .02, .003], k=.01, **m)
        H.cap((0, -l + .01, 0), (-.075, -l - .042, 0), .024, .003, k=.01, **m)
    return B, g


def bughead(B, g, c, eye, feel=True, mand=1., wedge=0.):
    H = B.p('head'); m = dict(c=g, pat='chitin'); dk = mix(c, 0, .65)
    H.ell((-.01, .14, 0), (.1, .1, .088), k=.02, **m).cap((.03, .13, 0), (.1 + .02 * wedge, .045, 0), .078, .04, k=.03, **m).cap((-.03, .08, 0), (-.05, -.03, 0), .05, .045, k=.02, c=mix(c, 0x3a2a20, .5), pat='wet').ell((.02, .215, 0), (.085, .034, .062), k=.006, soft=False, **m)
    for s in (1, -1):
        H.ell((.068, .135, .066 * s), (.047, .052, .036), c=lambda X, Y, Z: mix(eye, 0x0a0503, .55) * (.7 + .6 * (np.sin(X * 420) * np.sin(Y * 420) > 0)[..., None]), pat='wet', k=.004, soft=False)
        H.line([(.105, .06, .04 * s), (.155, .045, .034 * s), (.185, .02, .006 * s)], [.018 * mand, .013 * mand, .002], c=dk, pat='chitin', k=.006).line([(.1, .035, .024 * s), (.13, .01, .018 * s), (.135, -.012, .004 * s)], [.011, .008, .002], c=dk, pat='chitin', k=.004)
        if feel: H.line([(.075, .21, .034 * s), (.09, .29, .06 * s), (.02, .39, .1 * s), (-.1, .43, .13 * s)], [.0095, .008, .006, .003], c=dk, pat='chitin', k=.004)
    H.sub('ell', at=(.135, .04, 0), r=(.03, .016, .016), c=0x1a0705, k=.006); return H


def wings(B, l, w, tint, vein, lift=.46):
    def one(s):
        P = Sculpt(); P.fn((-l - .02, -w - .02, -.02), (.03, w + .02, .02), lambda X, Y, Z: np.maximum(np.maximum(np.abs(Y + .1 * w) - w * np.sin(np.pi * np.clip(-X / l, 0, 1) ** .55) * (1 - .1 * np.abs(np.sin(X * 60))) - .004, np.abs(Z - .02 * np.sin(-X * 5)) - .0048), np.maximum(X - .012, -l - X)) * .8,
            c=lambda X, Y, Z: rgb(tint) + (rgb(vein) - rgb(tint)) * (np.minimum(np.abs(np.sin(X * 26 + Y * 14)), np.abs(np.sin(Y * 60 - X * 6))) < .16)[..., None], pat='wet', k=.002); return P
    B.S['wingN'], B.S['wingF'] = one(1), one(-1); B.opts = dict(attach=dict(wingN=['torso', [-.13, lift, .06]], wingF=['torso', [-.13, lift, -.06]]))


def locust():
    """a wiry dun bug-man, wings folded down the back"""
    B, g = bug(0x8f7a4c, 1, scale=.95, eyes=0xff9a3a, chest=[.13, .15, .17], belly=[.105, .13, .115], pelvis=[.11, .1, .14], arm=[.05, .04, .042, .032], leg=[.07, .048, .05, .034]); bughead(B, g, 0x8f7a4c, 0x7a2a14); claws(B, g, 0x2a1c10, False); [o.update(pat='chitin') for n in ('faN', 'faF') for o in B.S[n].ops if o['pat'] == 'skin']
    B.p('torso').ell((-.07, .33, 0), (.12, .19, .165), c=g, pat='chitin', k=.01, soft=False); coat_rag(B, 0x4e3f2a); wings(B, .62, .085, 0xa8925f, 0x4e3a20); B.opts['wings'] = 'fold'; return B


def mantis():
    """tall, thin, praying: two toothed scythes for arms"""
    c = 0x8a8560; B, g = bug(c, 2, scale=1.12, eyes=0xffb84a, chest=[.115, .17, .145], belly=[.085, .15, .095], pelvis=[.1, .09, .12], arm=[.046, .036, .042, .032], leg=[.06, .042, .044, .03]); H = bughead(B, g, c, 0x6a5a20, wedge=1); l = B.sp['fa']; b = chit(mix(c, 0xd8cca0, .4), 3)
    H.cap((.0, .19, .05), (.0, .19, -.05), .045, c=g, pat='chitin', k=.03); B.p('torso').cap((-.01, .3, 0), (.03, .56, 0), .075, .05, c=g, pat='chitin', k=.02)
    for _, f, s in ARMS:
        F = B.p(f); p = [np.array([.035 + .24 * t * t, -.04 - (l + .3) * t + .1 * t ** 3, 0]) for t in np.linspace(0, 1, 13)]; F.line(p, [.036 - .0026 * i for i in range(13)], c=b, pat='chitin', k=.006, flat=(2, .5)); [F.cap(p[i] + (-.012, 0, 0), p[i] + (-.055 - .012 * (i % 2), -.02, 0), .0085, .0012, c=C['bone'], pat='bone', k=.003) for i in range(2, 12)]
    panel(B, 'torso', lambda t: .15 + .04 * t, .42, -.32, .13, .13, chit(0x6a6644, 5), 'chitin', back=True, rag=.05, amp=.01, seed=2); coat_rag(B, 0x40382a, -.2); return B


def wasp():
    """black and old gold, a striped abdomen, a sting, wings that never stop"""
    go, bl = 0xa07a30, 0x241e18; B, g = bug(bl, 3, scale=.98, eyes=0xff6a2a, chest=[.13, .15, .17], belly=[.075, .1, .085], pelvis=[.095, .09, .12], arm=[.045, .035, .04, .03], leg=[.056, .04, .042, .03]); gg = chit(go, 4); bughead(B, gg, go, 0x6a1a0e); claws(B, g, 0x120c08, False)
    [o.update(pat='chitin') for n in ('faN', 'faF') for o in B.S[n].ops if o['pat'] == 'skin']; fur(B, (0, .42, 0), (.13, .07, .19), 0x7a5a28, n=120, ln=.035); P = B.p('pelvis')
    for i in range(7): t = i / 6; q = np.array([-.08 - .3 * t, -.02 - .26 * t - .1 * t * t, 0]); r = .125 * np.sin(np.pi * (.22 + .68 * t)); P.ell(q, (r * .72, r, r), c=chit(go if i % 2 else bl, i), pat='chitin', k=.004, rot=(0, 0, .75), soft=False)
    P.line([(-.4, -.38, 0), (-.46, -.46, 0), (-.49, -.56, 0)], [.03, .013, .001], c=0x140e0a, pat='chitin', k=.008); wings(B, .66, .12, 0xb8b09a, 0x4a4238); B.opts['wings'] = 'fly'; return B


def beetle():
    """a walking suit of black-blue armour with a horn"""
    c = 0x3c4350; B, g = bug(c, 5, scale=1.25, eyes=0xffa050, chest=[.2, .22, .26], belly=[.18, .18, .21], pelvis=[.15, .12, .2], sw=.28, hw=.12, arm=[.1, .08, .084, .064], leg=[.11, .085, .087, .062], ua=.31, fa=.3, neck=.075, hipY=.92, hand=1.6, head=1.05); arms(B, None, gloves=g); [o.update(pat='chitin') for n in ('faN', 'faF', 'uaN', 'uaF') for o in B.S[n].ops if o['pat'] in ('metal', 'skin')]
    for u, f, s in ARMS: B.p(u).cap((0, -.03, 0), (0, -.28, 0), .115, .088, c=g, pat='chitin', k=.004, soft=False).ell((0, .0, .015 * s), (.15, .115, .145), c=g, pat='chitin', k=.004, soft=False); B.p(f).cap((0, -.03, 0), (0, -.27, 0), .1, .075, c=g, pat='chitin', k=.004, soft=False)
    T = B.p('torso')
    for s in (1, -1): T.ell((-.1, .27, .012 * s), (.215, .36, .335), c=chit(0x46505e, 6, 6), pat='chitin', k=.004, soft=False, clip=lambda X, Y, Z, s=s: np.maximum(.006 - Z * s, X - .02), disp=lambda X, Y, Z: .005 * np.abs(np.sin(Z * 50)), above=-.12)
    H = bughead(B, g, c, 0x5a2a10, feel=False, mand=1.5); H.line([(.07, .22, 0), (.16, .29, 0), (.2, .4, 0), (.15, .5, 0)], [.045, .034, .024, .004], c=chit(0x1c2028), pat='chitin', k=.02).cap((.17, .33, 0), (.25, .37, 0), .017, .003, c=chit(0x1c2028), pat='chitin', k=.01); coat_rag(B, 0x2a2724); belt(B, C['leatherD'], pouch=False, r=.23); B.weapon = 'maul'; return B


# ---------------------------------------------------------------- the great ones
def candle(P, x, y, z, h, r=.022, seed=0):
    w = lambda X, Y, Z: rgb(C['wax']) * (.8 + .25 * noise(X * 30, Y * 14, Z * 30))[..., None]; rs = np.random.RandomState(seed); P.cyl((x, y + h / 2, z), r, h / 2 + .01, e=.006, c=w, pat='none', k=.008).cap((x, y + h, z), (x + .002, y + h + .018, z), .0025, c=0x1a1410, k=.002)
    for i in range(5): a = rs.rand() * 6.28; l = h * (.4 + .9 * rs.rand()); P.line([(x + np.cos(a) * r * .8, y + h - .004, z + np.sin(a) * r * .8), (x + np.cos(a) * r * 1.12, y + h - l * .5, z + np.sin(a) * r * 1.12), (x + np.cos(a) * r * 1.3, y + h - l, z + np.sin(a) * r * 1.3)], [.005, .006, .0085], c=w, pat='none', k=.006)


CANDLES = [(-.02, .5, .2, .1), (.05, .49, .24, .07), (-.08, .5, .24, .14), (-.06, .5, -.2, .12), (.03, .49, -.24, .08), (-.1, .5, -.25, .06)]


def bellAbbot():
    """the Bell Abbot: a towering abbot under a mitre, a cracked bronze bell chained to his back, candles on his shoulders"""
    B = Body(skin=0xa08c7a, scale=2.0, eyes=0xff7a3a, eyeGlow=True, chest=[.17, .2, .24], sw=.25, hand=1.6, head=1.12); nude(B, jaw=.9, nose=1.35, brow=1.4, age=1, gaunt=1.6); robe = 0x4a1c1a; robes(B, robe, ln=-.92, w=.46, seed=7, puff=.026); st = cross(0x7a2a20, C['gold'], .012); T = B.p('torso')
    for s in (1, -1): T.line([(-.02, .52, .09 * s), (.1, .5, .085 * s), (.19, .38, .075 * s), (.205, .2, .07 * s), (.2, .06, .07 * s)], .03, c=clothc(0x8a6a34), pat='gold', k=.004, flat=(0, .5)); panel(B, 'pelvis', .23, .06, -.72, .045, .06, 0x8a6a34, 'gold', out=.13, rag=.05, amp=.008, curve=.1, z0=.09 * s, seg=7)
    hood(B.p('head'), robe, deep=-.01, seed=2); H = B.p('head'); mw = blotch(0xc2b48f, 0x8a7a55, 12)
    H.fn((-.15, .2, -.16), (.15, .7, .16), lambda X, Y, Z: np.maximum(np.maximum(np.abs(Z) - .125 * (1 + .25 * np.clip((Y - .24) / .2, 0, 1)) * np.sqrt(np.clip((.66 - Y) / .3, 0, 1)), np.abs(np.abs(X + .01) - .045 * np.clip((.62 - Y) / .3, 0, 1)) - .012), .23 - Y) * .7, c=mw, pat='cloth', k=.01)
    H.box((.045, .42, 0), (.03, .13, .011), c=C['gold'], pat='gold', k=.004).box((.045, .45, 0), (.03, .011, .06), c=C['gold'], pat='gold', k=.004).tor((-.01, .245, 0), .125, .008, w=.018, c=C['gold'], pat='gold', k=.003, soft=False)
    br = lambda X, Y, Z: mix(C['bronze'], 0x4b5a4c, 0) * 1. + (rgb(0x55665a) - rgb(C['bronze'])) * smooth(0, .5, fbm(X * 12, Y * 5, Z * 12))[..., None]
    def bell(X, Y, Z): t = np.clip((.62 - Y) / .52, 0, 1); r = np.hypot(X + .3, Z); return np.maximum(np.abs(r - (.1 + .08 * np.sqrt(t) + .13 * t ** 3.4)) - .016, np.maximum(.1 - Y, Y - .62)) * .75
    T.fn((-.64, .06, -.35), (.05, .68, .35), bell, c=br, pat='gold', k=.004).ell((-.3, .62, 0), (.115, .045, .115), c=br, pat='gold', k=.01).tor((-.3, .2, 0), .235, .009, c=br, pat='gold', k=.004).tor((-.3, .48, 0), .175, .007, c=br, pat='gold', k=.004).tor((-.3, .7, 0), .035, .012, c=br, pat='gold', k=.004, rot=(1.57, 0, 0)).cap((-.3, .5, 0), (-.29, .06, .03), .014, .035, c=C['iron'], pat='metal', k=.004)
    T.cap((-.3, .75, -.34), (-.3, .75, .34), .03, c=blotch(C['wood'], 0x3a2a1e, 12), pat='wood', k=.004, rough=(.005, 20)); [chain(T, [(-.3, .74, .26 * s), (-.12, .6, .2 * s), (.1, .44, .17 * s), (.19, .3, .02 * s)], .028) for s in (1, -1)]
    for i, (x, y, z, h) in enumerate(CANDLES): candle(T, x, y - .03, z, h, .022, i)
    B.opts = dict(flames=[[x, y - .03 + h + .035, z] for x, y, z, h in CANDLES]); B.weapon = 'censer'; return B


def motherHooks():
    """the Mother of Hooks: gaunt, veiled, two more arms out of her back, everything hung with hooks"""
    c = 0xa39c8e; B = Body(skin=c, scale=1.45, eyes=0xd8e4ff, eyeGlow=True, chest=[.13, .17, .17], belly=[.1, .14, .12], arm=[.05, .04, .042, .032], ua=.36, fa=.34, neck=.045, hand=1.6, head=1.12); torso(B); pelvis(B); arms(B); legs(B); head(B, jaw=.85, nose=.9, brow=.9, age=1, gaunt=2, mouth=1.4, lips=0); r = 0x3a4247; robes(B, r, ln=-.94, w=.42, seed=8, puff=.02); claws(B, skinc(c), 0x241d18, False); T = B.p('torso'); H = B.p('head')
    hood(H, 0x2a2f33, deep=-.015, up=.04, seed=3); mantle(B, 0x2a2f33, (.19, .26), (.53, .3), .09, seed=8, n=9); sk = dict(c=skinc(c, 7), pat='skin'); m = metalc(C['iron'], .5)
    for s in (1, -1):
        a, e, w = (-.1, .4, .12 * s), (-.34, .34, .32 * s), (-.12, .02, .42 * s); T.cap(a, e, .046, .036, k=.02, **sk).cap(e, w, .038, .026, k=.015, **sk).ell(e, .042, k=.015, **sk); hookm(T, np.array(w), .085, m, .016)
    P = B.p('pelvis')
    for i, (x, z, l) in enumerate([(.17, .1, .22), (.13, -.17, .32), (-.02, .24, .26), (-.17, .12, .3), (-.08, -.23, .2), (.19, -.05, .4)]): chain(P, [(x, .05, z), (x * 1.12, .05 - l, z * 1.12)], .018); hookm(P, np.array((x * 1.12, .04 - l, z * 1.12)), .042, m, .008)
    rope(B, 0x4a3a30, r=.17, tail=False); B.weapon = 'hook'; return B


def hookm(P, w, R, c, r):
    p = [w + (R + np.cos(a) * R, -R * 1.6 + np.sin(a) * R, 0) for a in np.linspace(np.pi, np.pi - 4.4, 12)]; P.cap(w, p[0], r, c=c, pat='metal', k=.004).line(p, [r * (1 - .9 * (i / 11) ** 3) for i in range(12)], c=c, pat='metal', k=.004)


def choirColossus():
    """the Choir Colossus: a vast bald singer, his choir's faces grown out of him, every mouth open"""
    c = 0xb59a8a; B = Body(skin=c, scale=1.9, eyes=0xffe2a0, eyeGlow=True, chest=[.24, .24, .31], belly=[.27, .24, .33], pelvis=[.21, .14, .27], sw=.32, hw=.14, arm=[.115, .092, .092, .072], leg=[.12, .095, .095, .07], ua=.3, fa=.28, neck=.095, hand=1.7, foot=1.4, hipY=.9, head=1.05); nude(B, jaw=1.3, nose=1.05, brow=1.1, age=.8, gaunt=0, mouth=2.6); T = B.p('torso'); rs = np.random.RandomState(3)
    for i, (y, z) in enumerate([(.33, .13), (.41, -.1), (.27, -.2), (.17, .21), (.12, -.07), (.43, .22), (.03, .16), (.0, -.2), (.29, -.03), (.14, .06), (.2, -.28), (.34, .27)]):
        R = B.sp['chest'] if y > .2 else B.sp['belly']; ry = .3 if y > .2 else .1; x = R[0] * np.sqrt(max(.05, 1 - (z / R[2]) ** 2 - ((y - ry) / R[1]) ** 2)) + .02; s = 1 + .35 * rs.rand(); k = dict(c=skinc(mix(c, 0xd0bfae, .5), i), pat='skin'); dk = 0x3a1612; o = np.array([x, y, z])
        T.ell(o, (.05 * s, .062 * s, .05 * s), k=.02, **k).cap(o + np.array([.046, .02, -.022]) * s, o + np.array([.046, .02, .022]) * s, .008 * s, k=.008, **k).cap(o + np.array([.05, .014, 0]) * s, o + np.array([.06, -.004, 0]) * s, .006 * s, k=.006, **k).ell(o + np.array([.036, -.05, 0]) * s, (.018 * s, .014 * s, .02 * s), k=.012, **k)
        T.sub('ell', at=o + np.array([.052, -.026, 0]) * s, r=(.02 * s, .0165 * s, .0125 * s), c=dk, k=.005); [T.sub('ell', at=o + np.array([.05, .009, .019 * q]) * s, r=(.012 * s, .0075 * s, .0105 * s), c=mix(dk, c, .3), k=.005) for q in (1, -1)]
    skirt(B, .06, -.86, .23, .5, 0x5a2622, n=9, amp=.04, rag=.06, seed=9, rows=12, seg=72); rope(B, r=.29); T.line([(.05, .5, .2), (-.14, .48, .14), (-.19, .44, 0), (-.14, .48, -.14), (.05, .5, -.2)], .045, c=clothc(0xb8aa88), pat='cloth', k=.02, rough=(.008, 18)); [panel(B, 'torso', .27, .46, -.02, .04, .045, 0x7a2219, 'cloth', out=.03, amp=.006, curve=.1, z0=.16 * s, seg=7, rag=.02) for s in (1, -1)]; [brows(B.p('head'), 0x6a5a4c, s) for s in (1, -1)]; return B


def rivalParasite():
    """the Rival: another worm's knight. A crown of iron spikes, spiked plate, a torn red cloak"""
    B = Body(skin=0xa39080, scale=1.08, chest=[.165, .18, .215], eyes=0xff4a2a, eyeGlow=True, hand=1.35); torso(B); pelvis(B); arms(B, gloves=metalc(C['iron'], .2)); legs(B, feet=False); head(B, jaw=1.15, nose=1.1, brow=1.3, age=.7, gaunt=1); m = metalc(0x55524f, .3); coat(B, 0, 'mail', .016, sleeves=.6, col=m, disp=creases(.004, 18)); T = B.p('torso'); pl = 0x5a5856
    plate(T, snapshot(T), .014, pl, above=.05, below=.44, rust=.25); T.cap((.215, .08, 0), (.205, .4, 0), .011, c=metalc(pl, .1), pat='metal', k=.02); skirt(B, .06, -.32, .165, .215, m, 'mail', n=6, amp=.01, rag=.01); skirt(B, .07, -.5, .18, .28, C['redD'], n=7, amp=.03, rag=.1, slit=.5, seed=6)
    panel(B, 'torso', lambda t: .18 + .06 * t + .06 * np.sin(t * 2.2), .5, -.78, .19, .36, 0x5a1613, back=True, rag=.14, amp=.03, seed=6, rows=18, seg=27, curve=.35); pauldrons(B, 0x77746f, 3, .138, .25); gauntlets(B, pl); greaves(B, pl); trousers(B, 0, 'mail', .013, col=m, disp=creases(.004, 18)); boots(B, C['iron'], .06, False); belt(B, C['leatherD'], r=.21)
    for u, _, s in ARMS: [B.p(u).cap((x, .05, .03 * s), (x * 1.6, .19 - abs(x), .09 * s), .018, .0015, c=metalc(C['iron'], .1), pat='metal', k=.006) for x in (-.05, .01, .07)]
    H = B.p('head'); hair(H, 0x1c1512, 'long', seed=7); scar(H); [brows(H, 0x1c1512, s) for s in (1, -1)]; H.tor((-.012, .2, 0), .118, .009, w=.014, s=.92, c=metalc(C['iron'], .3), pat='metal', k=.003, soft=False)
    for i in range(11): a = i / 11 * 6.283; H.cap((-.012 + np.cos(a) * .118, .205, np.sin(a) * .108), (-.012 + np.cos(a) * .142, .3 + .05 * (i % 2), np.sin(a) * .13), .013, .001, c=metalc(C['iron'], .15), pat='metal', k=.004)
    B.weapon = 'axe'; return B


CAST = {f.__name__: f for f in (host, host_guard, host_butcher, host_gravedigger, host_hunter, host_monk, host_pilgrim, host_ringer, host_squire, host_widow, host_witch, knight, grunt, ghoul, brute, archer, zealot, locust, mantis, wasp, beetle, bellAbbot, motherHooks, choirColossus, rivalParasite)}
