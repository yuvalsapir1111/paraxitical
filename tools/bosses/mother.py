from studio import *
from cast import chain
import crowd

IRON = 0x4c4640
def ghook(P, a, d, bend, R, r, c=None, shank=1.2, turn=3.7, barb=True):
    """a gaff: a shank along d, then round toward `bend` to a barbed point"""
    a = np.asarray(a, float); d = unit(d); b = np.asarray(bend, float); b = unit(b - d * (d @ b)); c = c or metalc(IRON, .45); o = a + d * R * shank; m = 20
    pts = [a] + [o + b * R * (1 - np.cos(t)) + d * R * np.sin(t) for t in np.linspace(0, turn, m)]; rr = [r] + [r * (1.14 - 1.06 * (i / (m - 1)) ** 2.1) for i in range(m)]
    P.line(pts, rr, c=c, pat='metal', k=.004)
    if barb: q = pts[-5]; t = unit(pts[-1] - pts[-5]); n = unit(o + b * R - q); P.cap(q + t * r * .5, q - t * r * 3.4 + n * r * 3., r * .6, r * .05, c=c, pat='metal', k=.003)
    return pts


def motherHooks2(): return motherHooks(True)


def motherHooks(rage=False):
    """the Mother of Hooks: a drowned saint. Gaffs for a halo, four more arms like a spider's, a skirt that is a net full of the drowned.
    rage: full of the sea's own life (js/battle/phase2.js): green eyes, green light in her veins, and hair that floats as if she were under water"""
    skin = 0x86a294 if rage else 0x98a4a6; B = Body(skin=skin, scale=1.45, eyes=0x3dff7a if rage else 0xd8e4ff, eyeGlow=True, chest=[.12, .17, .155], belly=[.085, .13, .1], pelvis=[.1, .1, .125], sw=.2, arm=[.046, .035, .038, .027], ua=.36, fa=.34, neck=.04, hand=1.5, head=1.1)
    sk = skinc(skin, 2); torso(B); pelvis(B); arms2(B, gaunt=True, curl=.45, spread=1.1, long=1.35, nl=2.1, nail=0x1c1614); T, P = B.p('torso'), B.p('pelvis'); K = dict(c=sk, pat='skin')
    # ---- starved: ribs, breastbone, the knots of the spine
    for i in range(6):
        for s in (1, -1): y = .395 - i * .04; T.line([(.112 - .006 * i, y - .02, .02 * s), (.1 - .008 * i, y - .014, .08 * s), (.02, y + .01, (.152 - .008 * i) * s), (-.07, y + .035, .105 * s), (-.11, y + .04, .03 * s)], .0105, k=.011, **K)
    for i in range(9): T.ell((-.108 + .02 * abs(i - 4) / 4, .02 + i * .056, 0), (.026, .015, .013), k=.01, **K)
    # ---- what is left of a wedding dress, wet, held up by cord
    dr = 0x39434a; dc = lambda X, Y, Z: clothc(dr, 3)(X, Y, Z) * (.75 + .25 * smooth(-.3, .4, noise(X * 14, Y * 5, Z * 14)))[..., None]
    T.shell(snapshot(T), .011, c=dc, pat='cloth', k=.006, soft=False, disp=creases(.007, 13, 12), clip=lambda X, Y, Z: Y - (.27 + .035 * noise(np.arctan2(Z, X) * 5, 0, 2) - .05 * np.exp(-(Z / .05) ** 2) * (X > 0) + .1 * np.clip(np.abs(Z) - .1, 0, 1)))
    for i in range(7): y = .08 + i * .027; T.cap((.128, y, -.022), (.128, y + .024, .022), .0035, c=0x8a7d62, pat='leather', k=.002).cap((.128, y, .022), (.128, y + .024, -.022), .0035, c=0x8a7d62, pat='leather', k=.002)
    # a cord of hooks and teeth round the neck
    nk = [(.035 + .118 * np.cos(a) * (1 - .0 * a), .465 - .12 * np.cos(a) ** 2 * (np.cos(a) > 0), .125 * np.sin(a)) for a in np.linspace(-1.5, 1.5, 19)]; T.line(nk, .005, c=0x5d4f3a, pat='leather', k=.002)
    for i in range(2, 17, 2): q = V3(*nk[i]) + (.006, -.002, 0); ghook(T, q, (.12, -1, 0), (0, 0, 1 if i < 9 else -1), .0155 + .006 * (i % 4 == 0), .0042, shank=1.6)
    # ---- the head: a drowned face, the mouth hooked open to the ears
    H = head(B, jaw=.78, nose=.72, brow=.65, cheek=1.35, age=.45, gaunt=2.3, lips=0, red=.12, seed=5); crowd.scream(H, sk, 1.08, 0xa99c80)
    for s in (1, -1):
        H.sub('cap', a=(.122, .035, .022 * s), b=(.078, .066, .069 * s), r1=.0125, r2=.004, c=0x3a0f0d, k=.005); [H.cap((.119 - .0105 * i, .049 + .004 * i, (.03 + .0085 * i) * s), (.12 - .0105 * i, .036 + .005 * i, (.031 + .0085 * i) * s), .0032, .0018, c=0xa99c80, pat='bone', k=.001) for i in range(4)]
        ghook(H, (.066, .112, .098 * s), (.12, -1, -.1 * s), (.6, 0, -.8 * s), .017, .0042, shank=1.7); H.line([(.066, .112, .098 * s), (.0, .2, .135 * s), (-.075, .3, .13 * s)], .0021, c=0x8d8672, pat='metal', k=.001)
        H.tint((.115, .122, .042 * s), (.035, .034, .036), 0x1d1a22, .85)
        Q = light(B, 'tears', 'head', 1.35) if rage else H
        for i in range(3): Q.line([(.121 - .003 * i + .003 * rage, .112, (.034 + .012 * i) * s), (.12 - .003 * i, .07 - .02 * i, (.038 + .012 * i) * s), (.1, .0, (.046 + .009 * i) * s)], [.003, .0026, .0008], c=0x38ff7a if rage else 0x1b181c, pat='wet', k=.004)  # black tears
    # long black hair, wet, over the shoulders to the waist
    rs = np.random.RandomState(3); L = []
    H.fn((-.16, .04, -.13), (.13, .3, .13), lambda X, Y, Z: people._hell(X, Y, Z) - .004, k=.004, c=0x12100f, pat='hair', disp=lambda X, Y, Z: .004 * np.sin(np.arctan2(Z, X + .02) * 40 + 7 * noise(X * 14, Y * 14, Z * 14)), clip=lambda X, Y, Z: (.128 + .95 * np.maximum(X + .01, 0) - np.where(X < -.02, .06, 0)) - Y)
    for i in range(62):
        an = np.radians(48 + 264 * (i + .5 * rs.rand()) / 62); d = V3(np.cos(an), 0, np.sin(an)); fr = max(0, np.cos(an)); l = (.5 + .34 * rs.rand()) * (1 - .15 * fr); o = V3(-.012, .147, 0); w = .02 * rs.randn()
        L.append([o + [d[0] * .055, .1, d[2] * .05], o + [d[0] * .112, .035, d[2] * .102], o + [d[0] * .122, -.08, d[2] * .118], o + [d[0] * .128 + .01 * fr, -.2, d[2] * .152 + w], o + [d[0] * .165 + .05 * fr, -.2 - l * .38, d[2] * .165 + w * 1.6], o + [d[0] * .17 + .055 * fr, -.2 - l * .72, d[2] * .15 + w * .6]])
    for z, w in ((.012, .03), (-.02, -.028), (.03, .055), (.0, .008)): L.append([(.05, .262, z * .5), (.112, .222, z), (.1385, .16, w), (.149 - abs(w) * .4, .08, w * 1.15), (.125, -.02, w * 1.25), (.12, -.14, w * 1.5)])
    if rage: L = L[-4:]
    locks(H, L, 0x15120f, .0115, .0035, 3)
    if rage: risen(B)
    # ---- the halo: a barrel hoop and eleven gaffs
    m = metalc(IRON, .5, 3); c0 = V3(-.115, .2, 0); n = unit((1, -.12, 0)); up = unit((.12, 1, 0)); sd = V3(0, 0, 1); hb = B.p('halo')
    hb.line([c0 + (up * np.cos(a) + sd * np.sin(a)) * .195 for a in np.linspace(0, 2 * np.pi, 49)], .0095, c=m, pat='metal', k=.003).line([c0 - n * .012 + (up * np.cos(a) + sd * np.sin(a)) * .165 for a in np.linspace(0, 2 * np.pi, 41)], .0042, c=m, pat='metal', k=.003)
    for i in range(11):
        a = (i - 5) * .47; big = 1 - .055 * abs(i - 5) + (.12 if i % 2 else 0); d = up * np.cos(a) + sd * np.sin(a); t = (-up * np.sin(a) + sd * np.cos(a)) * (1 if i > 5 else -1 if i < 5 else (1)); ghook(hb, c0 + d * .15, d, t, .066 * big, .0145 * big, metalc(IRON, .4, i), shank=2.5 * big, turn=3.75); hb.ell(c0 + d * .195, .016, c=0x6e5d42, pat='leather', k=.004)
    hb.cap(c0 - up * .19, c0 - up * .33 + n * .01, .013, .016, c=m, pat='metal', k=.004)
    # ---- four more arms, out of the shoulder blades
    at = {}
    for nm, s, el, wr, R in (('xaN', 1, (-.2, .4, .3), (.16, .3, .62), .1), ('xaF', -1, (-.2, .43, .3), (.12, .36, .64), .1), ('xbN', 1, (-.27, .06, .4), (.02, -.24, .6), .088), ('xbF', -1, (-.27, .08, .4), (.05, -.2, .6), .088)):
        X = B.p(nm); e, w = V3(el[0], el[1], el[2] * s), V3(wr[0], wr[1], wr[2] * s); cz = skinc(skin, 9 + s); X.ell((.01, -.0, 0), (.055, .06, .055), k=.03, c=cz, pat='skin'); bony_arm(X, (0, 0, 0), e, .041, .031, cz); bony_arm(X, e, w, .034, .023, cz); X.cap(e, e + unit(e - w * .5) * .045, .024, .006, k=.02, c=cz, pat='skin')
        f = unit(w - e); X.cap(w - f * .085, w + f * .012, .031, .03, c=clothc(0x6f6350, 2, 20), pat='cloth', k=.004, disp=lambda X_, Y_, Z_, f=f: .003 * np.sin((X_ * f[0] + Y_ * f[1] + Z_ * f[2]) * 260)); X.cap(w - f * .015, w + f * .03, .026, .02, c=m, pat='metal', k=.003)
        ghook(X, w + f * .02, f + V3(.1, -.35, 0), (.35, -1, -.35 * s), R, .0155, metalc(IRON, .35, 5), shank=1., turn=3.5); at[nm] = ['torso', [-.085, .42 if nm[1] == 'a' else .3, .085 * s]]
        chain(X, [w - f * .03 + V3(0, -.03, 0), w - f * .1 + V3(0, -.13, 0), w - f * .12 + V3(0, -.24, 0)], .016)
    # ---- the net and its catch
    prof = lambda Y: .118 + .2 * smooth(.02, -.42, Y) + .15 * smooth(-.32, -.8, Y); pale = [0x8e9694, 0x7d8586, 0x9a988e, 0x737b7d]
    lump = lambda X, Y, Z: (np.hypot(X, Z / 1.1) - prof(Y) * .84 - .035 * fbm(X * 7, Y * 7, Z * 7)) * .8
    P.fn((-.56, -.94, -.6), (.56, .06, .6), lambda X, Y, Z: np.maximum(np.maximum(lump(X, Y, Z), -.935 - Y), Y - .05), c=lambda X, Y, Z: rgb(0x454c4e) * (1 + .3 * fbm(X * 9, Y * 9, Z * 9))[..., None], pat='wet', k=.02)
    F = [crowd.drowned_face(i) for i in range(5)]; rs = np.random.RandomState(12); tone = lambda c: c * [.9, .96, 1.0]; k = 0
    for y, num, s0, off in ((-.2, 5, .62, .25), (-.41, 8, .72, .0), (-.62, 10, .78, .28), (-.82, 11, .8, .05)):
        for i in range(num):
            a = off + i / num * 2 * np.pi + .12 * rs.randn(); yy = y + .028 * rs.randn(); d = V3(np.cos(a), .12 + .22 * rs.randn(), np.sin(a) * 1.05); r = prof(yy) * .93; F[k % 5].put(P, (np.cos(a) * r, yy, np.sin(a) * r * 1.1), frame(d, (0, 1, 0), .5 * rs.randn()), s0 * (.94 + .16 * rs.rand()), k=.018, tone=tone); k += 1
    A = [crowd.reach(pale[i % 4], i, (.17, .17), 1.05, .55 + .2 * (i % 2), (.5 - .5 * (i % 3), 0), side=1 if i % 2 else -1) for i in range(4)]
    for i, (a, y, el, ro) in enumerate([(.35, -.32, .15, 0), (-.5, -.5, -.1, .6), (1.15, -.52, .25, .2), (-1.2, -.33, .3, -.4), (.1, -.72, -.05, .3), (2.0, -.4, .2, 0), (-2.1, -.55, .1, .5), (.75, -.76, .15, -.5), (-.85, -.8, .1, .2), (2.9, -.6, .2, 0), (1.7, -.78, .05, .3), (-1.65, -.74, .2, -.2)]):
        r = prof(y) * .82; A[i % 4].put(P, (np.cos(a) * r, y, np.sin(a) * r * 1.1), frame((np.cos(a), el, np.sin(a)), (0, 1, 0), ro), .82, k=.016, tone=tone)
    # the net lies on whatever is under it
    ys = np.arange(-.93, .075, .016, np.float32); xs = np.arange(-.72, .72, .016, np.float32); D = P.grid(xs, ys, xs, False)[0]; TH = np.linspace(0, 2 * np.pi, 180, endpoint=False); rr = np.arange(.06, .6, .008); hit = np.zeros((len(ys), 180))
    for j, a in enumerate(TH): ix, iz = np.clip(((np.cos(a) * rr + .72) / .016).round().astype(int), 0, len(xs) - 1), np.clip(((np.sin(a) * rr + .72) / .016).round().astype(int), 0, len(xs) - 1); I = D[ix, :, iz].T < 0; hit[:, j] = np.where(I.any(1), rr[len(rr) - 1 - np.argmax(I[:, ::-1], 1)], .1)
    from scipy.ndimage import maximum_filter, gaussian_filter, percentile_filter
    cap_ = np.array([prof(y) for y in ys])[:, None] + .075; hit = gaussian_filter(np.minimum(maximum_filter(np.minimum(hit, cap_), (3, 5), mode=('nearest', 'wrap')), cap_), (1.6, 2.2), mode=('nearest', 'wrap')) + .006
    def on(a, y): i = np.clip(np.interp(y, ys, np.arange(len(ys))), 0, len(ys) - 1.001); j = (a / (2 * np.pi) * 180) % 180; i0, j0 = int(i), int(j) % 180; u, w = i - i0, j - int(j); r = (hit[i0, j0] * (1 - w) + hit[i0, (j0 + 1) % 180] * w) * (1 - u) + (hit[i0 + 1, j0] * (1 - w) + hit[i0 + 1, (j0 + 1) % 180] * w) * u; return V3(np.cos(a) * r, y, np.sin(a) * r)
    nc, nr = 24, 15; rc = blotch(0x7a694b, 0x3c342a, 20, -.1, .5); yy = lambda j: .02 - .945 * (j / nr) ** .86
    for j in range(nr):
        for i in range(nc):
            a = (i + .5 * (j % 2)) / nc * 2 * np.pi; q = on(a, yy(j)); P.ell(q, .0092, c=rc, pat='leather', k=.003)
            for sgn in (1, -1): b = (i + .5 * (j % 2) + .5 * sgn) / nc * 2 * np.pi; mid = on((a + b) / 2, (yy(j) + yy(j + 1)) / 2); e = on(b, yy(j + 1)); P.line([q, mid, e], .0047, c=rc, pat='leather', k=.002)
    # rope at the waist, gaffs and corks hanging from it
    tw = lambda X, Y, Z: .004 * np.sin(np.arctan2(Z, X) * 40 + Y * 200)
    for i in range(4): P.tor((0, .075 - .021 * i, 0), .128 + .006 * i, .0125, s=1.12, c=0x7d6c4c, pat='leather', k=.003, disp=tw, rot=(.04 * (-1) ** i, 0, .05 * (-1) ** i), soft=False)
    for i, a in enumerate((-.9, -.3, .45, 1.1, 2.2, -2.)):
        l = [.2, .3, .24, .34, .3, .26][i]; q0 = V3(np.cos(a) * .15, .04, np.sin(a) * .165); q1 = on(a, .04 - l * .5) + V3(np.cos(a), 0, np.sin(a)) * .012; q2 = on(a, .04 - l) + V3(np.cos(a), 0, np.sin(a)) * .02; chain(P, [q0, q1, q2], .018); ghook(P, q2, (.1 * np.cos(a), -1, .1 * np.sin(a)), (-np.sin(a), 0, np.cos(a)), .038, .0085, m, shank=1.3)
    # rags of the dress over the net, and the hem in the water
    B.x('pelvis', drape(.06, -.34, .135, .3, 0x333c42, n=9, amp=.05, seed=21, rag=.16, rows=50, seg=300, sx=1., sz=1.14, bell=.8, gather=.6, col=lambda t, u, X, Y, Z, c: c * (1 - .4 * t)[:, None]))
    B.x('pelvis', drape(.02, -.93, .1, .5, 0x2a3237, n=15, amp=.06, seed=11, rag=.05, puddle=.13, rows=70, seg=360, sx=.86, sz=.95, train=.22, bell=1.2))
    # ---- shoulders: an old net for a shawl, limpets
    for s in (1, -1): T.line([(.06, .5, .1 * s), (-.05, .5, .15 * s), (-.12, .42, .12 * s), (-.13, .34, .03 * s)], [.02, .027, .027, .02], c=rc, pat='leather', k=.01, disp=lambda X, Y, Z: .004 * np.sin(X * 170 + Y * 190 + Z * 60))
    for i in range(26): a = rs.rand() * 6.28; s = 1 if i % 2 else -1; q = V3(-.02 + .05 * np.cos(a), .455 + .02 * rs.randn(), (.15 + .05 * np.sin(a)) * s); T.cap(q, q + V3(0, .016, .008 * s), .0115 * (.6 + .6 * rs.rand()), .003, c=0x9c988a, pat='bone', k=.002)
    # ---- the gaff she fishes with
    W = B.p('staff'); wd = blotch(0x51443a, 0x2a231e, 12); W.cap((-.6, 0, 0), (.62, 0, 0), .0175, .0165, c=wd, pat='wood', k=.003, rough=(.004, 14)); [W.tor((x, 0, 0), .0185, .0065, w=.011, c=rc, pat='leather', k=.002, rot=(0, 0, 1.57), soft=False) for x in (-.5, -.46, .2, .24, .28, .52)]
    W.cap((.55, 0, 0), (.7, 0, 0), .024, .019, c=m, pat='metal', k=.003); ghook(W, (.68, 0, 0), (1, 0, 0), (0, -1, 0), .125, .0215, metalc(IRON, .35, 8), shank=.55, turn=3.6); W.cap((.72, 0, 0), (.8, .1, 0), .013, .001, c=m, pat='metal', k=.004); chain(W, [(.5, -.02, .02), (.38, -.09, .03), (.25, -.06, .025), (.1, -.13, .03)], .018)
    chain(B.p('faN'), [(.02, -.3, .03), (.03, -.36, .045), (.02, -.52, .05), (.03, -.66, .045)], .019); ghook(B.p('faN'), (.03, -.67, .045), (0, -1, 0), (1, 0, .1), .055, .012, m)
    at['staff'] = ['faF', [.012, -B.sp['fa'] - .055 * B.sp['hand'], 0]]; at['halo'] = ['head', [0, 0, 0]]
    B.res = dict(pelvis=.0066, xaN=.0068, xaF=.0068, xbN=.0068, xbF=.0068, halo=.0064)
    if rage:
        sap(B, prof); at.update(B.opts['attach']); B.opts.update(face=.5, attach=at, tilt=dict(staff=.35), wings='tide'); B.res.update(tears=.0036, sap=.0036, eyes=.004, **{k: .0085 for k in at if k.startswith('hair')})
    else: B.opts = dict(face=.5, attach=at, tilt=dict(staff=.35), glow=[])
    B.weapon = 'none'; return B


def light(B, name, joint, gain): B.opts.setdefault('lit', {})[name] = [joint, [0, 0, 0], gain]; return B.p(name)
def risen(B):
    """her hair, let go by its own weight: five bundles, each on a pivot at the back of the skull"""
    rs = np.random.RandomState(8); at = B.opts.setdefault('attach', {})
    for j, nm in enumerate(('hairA', 'hairB', 'hairC', 'hairD', 'hairE')):
        a = np.radians(-88 + 44 * j); o = V3(-.05, .17, 0) + V3(-.01, np.cos(a) * .05, np.sin(a) * .06); at[nm] = ['head', [float(v) for v in o]]; H = B.p(nm); L = []
        for i in range(11):
            b = a + np.radians(-22 + 4.4 * i) + .05 * rs.randn(); back = -.12 - .55 * ((i * 5) % 11) / 11; d = unit((back, np.cos(b) + .1, np.sin(b))); sd = unit(np.cross(d, (1, 0, 0))); l = (.72 + .5 * rs.rand()) * (1 - .1 * abs(j - 2)); ph = (0 if i % 2 else np.pi) + .7 * rs.randn(); am = .085 + .06 * rs.rand(); r0 = V3(-.02 + .05 * rs.randn(), np.cos(b) * .04, np.sin(b) * .045); r = .021 + .009 * rs.rand()
            q = [r0 + d * l * t + sd * am * (np.sin(ph + t * 6.6) - np.sin(ph)) * t ** .8 + V3(1, 0, 0) * am * .7 * np.cos(ph + t * 5) * t for t in np.linspace(0, 1, 22)]; c = rgb(0x121713) * (.8 + .9 * rs.rand()); H.line(q, [r * (1 - (k / 21) ** 2.2) + .0035 for k in range(22)], c=lambda X, Y, Z, c=c: np.clip(c * (1 + .4 * np.sin((X + Y * .7 + Z) * 210)[..., None]), 0, 1), pat='hair', k=.008)


def sap(B, prof):
    """the sea in her: a green light under the skin of the breast and neck, and in the mouths of what she has caught"""
    T = light(B, 'sap', 'torso', 1.25); rs = np.random.RandomState(4); G = B.opts.setdefault('glow', [])
    for i in range(8):
        s = 1 if i % 2 else -1; y, z, p = .545, .02 * s + .01 * rs.randn(), []; dz = (.012 + .022 * rs.rand()) * s
        for j in range(8): q = np.sqrt(max(.1, 1 - ((y - .3) / .2) ** 2 - (z / .16) ** 2)); p.append((max(.045 if y > .46 else 0, .122 * q) + .009, y, z)); y -= .042; z += dz + .011 * rs.randn()
        T.line(p, [.0052 - .0005 * k for k in range(8)], c=0x34e870, k=.001)
    G.append(['torso', .1, .36, 0, 0x1fae48, .3]); E = light(B, 'eyes', 'head', 1.5)
    for s in (1, -1): E.ell((.1215, .124, .042 * s), .0165, c=0x5cff94, k=.001); G.append(['head', .137, .124, .042 * s, 0x2be35c, .075])
    for i in range(15): a = .55 + i * 2.4; y = -.2 - .62 * ((i * 7) % 15) / 15; r = prof(y) + .02; G.append(['pelvis', float(np.cos(a) * r), float(y), float(np.sin(a) * r * 1.1), 0x1c9440, .1 + .03 * (i % 3)])
