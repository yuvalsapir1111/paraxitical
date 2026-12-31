"""PARAXITICAL, The Cursed Reliquary: the hamlet between fights, as one film set. Every building stands where the game's
click boxes expect it (js/world/scenes.js buildTown3D): keep the two in step."""
import math
import numpy as np
import kit
from kit import PAT, rgb, mix, noise, fbm, smooth, rotm, join
from sets import Set, COL, slab, tube, lathe, rock, cloth, wall, window, arch_pts, tree, fence, candles, brazier, skulls, grave, reeds, earth, flags, _tone, hanged, wetter

W, O, D = COL['wood'], COL['oldwood'], 0x33261b
ST, SD, SL = COL['stone'], 0x524e47, 0x857f72


def beam(a, b, w=.2, c=D):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L; u = np.array((0, 0, 1.)) if abs(d[2]) < .9 else np.array((1., 0, 0)); s = np.cross(d, u); s /= np.linalg.norm(s); u = np.cross(s, d); R = np.stack([s, d, u], 1)
    M = slab((w, L, w), c, 'wood', res=.4, wob=.015); M['v'] = (M['v'] @ R.T + (a + b) / 2).astype(np.float32); return M


def shingles(S, g, w, h, d, y, c=COL['slate'], ry=0., sag=.12, x=0., z=0.):
    """a steep roof of split shingles, sagging in the middle; its ridge runs along z before ry"""
    n = max(4, int(math.hypot(w / 2, h) / .42)); a = math.atan2(h, w / 2); M = [slab((w * .96, .06, d * .96), D, 'wood', (0, .02, 0), wear=0)]
    for s in (-1, 1):
        for i in range(n):
            t = (i + .5) / n; q = slab((math.hypot(w / 2, h) / n * 1.35, .08, d), mix(c, W, S.u(0, .45)), 'wood', (0, 0, 0), (0, 0, -s * (a - .12)), .32, .035); q['v'] += np.float32((s * w / 2 * (1 - t), h * t + .05, 0)); q['v'][:, 1] -= sag * np.cos(q['v'][:, 2] / d * 3.1); M.append(q)
    M.append(tube([(0, h + .06 - sag * math.cos(k * 3.1), k * d) for k in np.linspace(-.52, .52, 9)], .11, c, 'wood', 7)); g += [_at(m, (x, y, z), ry) for m in M]


def _at(M, at, ry=0.): return {**M, 'v': (M['v'] @ rotm((0, ry, 0)).T + np.asarray(at)).astype(np.float32)}


def gable(w, h, d, c, y, z=0., pat='stone'):
    m = slab((w, h, d), c, pat, (0, h / 2, 0), res=.35); k = np.clip(1 - m['v'][:, 1] / h, .02, 1); m['v'][:, 0] *= k; m['v'] += np.float32((0, y, z)); return m


def roofwall(w, h, d, c, y, z, pat='cloth', t=.25):
    """the wall under a roof of shingles(w, h, d): it reaches the boards on both slopes, so no sky shows between them"""
    m = gable(w * .985, h * .985, t, c, y, z, pat); m['v'][:, 1] -= .12 * math.cos(z / d * 3.1) * np.clip((m['v'][:, 1] - y) / .3, 0, 1); return m


def barrel(x, z, s=1., y=0.): 
    M = [lathe([(.02, 0), (.42, 0), (.5, .3), (.54, .55), (.5, .8), (.42, 1.1), (.38, 1.1), (.36, 1.02), (.01, 1.02)], W, 'wood', 14)] + [lathe([(r, t), (r + .025, t + .01), (r + .025, t + .09), (r, t + .1)], COL['rust'], 'metal', 16) for t, r in ((.16, .475), (.8, .505))]
    return [{**m, 'v': (m['v'] * s + (x, y, z)).astype(np.float32)} for m in M]


def lit(S, x, y, z, w, h, l=2.5, cols=(0xe0a04a, 0xc8863a, 0xf0b860, 0xa86a30), ry=0.): window(S, x, y, z, w, h, cols, l, SD, ry)


def town(S):
    road = lambda x, z: np.abs(x - (np.sin(np.clip((12 - z) / 19, 0, 1) * 3.2) * 2.2 - np.clip((12 - z) / 19, 0, 1) * .6)) < 2 + .5 * noise(x, 0, z)
    def col(x, z): e = earth(x, z, 0x54442f, 0x352a1e, .4, False); f = flags(x, z, SL, SD, .8, .6, .25); k = (smooth(2.6, 1.5, np.abs(x - (np.sin(np.clip((12 - z) / 19, 0, 1) * 3.2) * 2.2 - np.clip((12 - z) / 19, 0, 1) * .6)) + .7 * noise(x * .9, 0, z * .9)))[:, None]; p = smooth(.33, .5, fbm(x * .3 + 9, 1, z * .5))[:, None]; e = e * (1 - p) + rgb(COL['water']) * p; return e * (1 - k) + f * k, np.where(k[:, 0] > .5, PAT['stone'], wetter(p[:, 0], 'fur'))
    xs = np.r_[-46:-22:1., -22:22.1:.24, 23:46:1.]; zs = np.r_[-40:-10:.9, -10:14.1:.24]; X, Z = np.meshgrid(xs, zs); H = .07 * fbm(X * .7, 0, Z * .7) + smooth(-14, -40, Z) * 2.5 * (fbm(X * .06, 3, Z * .08) + .3) + smooth(20, 40, np.abs(X)) * 1.6
    M = kit.loft(np.stack([X, H, Z], -1).astype(np.float32), 0x808080, 'stone', closed=False)
    if kit.normals(M)[:, 1].mean() < 0: M['f'] = M['f'][:, ::-1]
    c, p = col(M['v'][:, 0], M['v'][:, 2]); M['c'] = np.clip(c, 0, 1).astype(np.float32); M['p'] = p.astype(np.uint8); S.put(M)
    # the chained tower on its crag
    x0, z0 = -13.5, -19
    for i in range(11): S.put(rock(S.u(2.2, 3.6), SD, i, 16, 1.1), (x0 + S.u(-3.5, 3.5), S.u(.4, 3.4), z0 + S.u(-2, 1.5)))
    T = [slab((3.7, 14, 3.7), ST, at=(0, 13, 0), res=.5, taper=.08, wob=.06), slab((4.4, 1, 4.4), ST, at=(0, 20.1, 0))] + [slab((.7, 1.1, .7), ST, at=(sx * 1.8, 21.1, k * 1.17 - 1.75)) for sx in (-1, 1) for k in range(4)] + [slab((.7, 1.1, .7), ST, at=(k * 1.17 - 1.75, 21.1, sz * 1.8)) for sz in (-1, 1) for k in range(1, 3)] + [slab((1.3, 3.2, 1.3), ST, at=(1.4, 22, 1)), _at(lathe([(1.1, 0), (.6, 1.1), (.1, 2.6), (.01, 2.9)], COL['slate'], 'wood', 9), (1.4, 23.6, 1))]
    for i in range(5):
        a = np.linspace(0, 6.283, 41); q = 2.0; sq = lambda t: np.clip(1.35 * t, -1, 1) * q; P = np.stack([sq(np.cos(a)), 7.8 + i * 2.5 + (.7 if i % 2 else -.7) * np.cos(a), sq(np.sin(a))], 1); T.append(tube(P, .13, COL['rust'], 'metal', 6, .3))
    for i in range(8): T.append(slab((1.3, .35, 1.4), SD, at=(2.6 + i * .5, 6 - i * .8, 1.8 + i * .25), rot=(0, .3, S.u(-.05, .05))))
    S.put(T, (x0, 0, z0)); lit(S, x0, 15.6, z0 + 1.8, .7, 1.1, 4); lit(S, x0, 6.4, z0 + 2., 1.2, 1.7, 8, (0xc0401c, 0xe06a28, 0x8a2414))
    # the black well
    M = [lathe([(1.58, 0), (1.55, .5), (1.5, 1.2), (1.62, 1.3), (1.55, 1.42), (1.25, 1.42), (1.2, 1.2), (1.2, .4)], SL, 'stone', 28)] + [slab((.42, .36, .2), mix(SL, SD, S.u()), at=(1.5 * math.cos(a + (r % 2) * .15), .2 + r * .37, 1.5 * math.sin(a + (r % 2) * .15)), rot=(0, -a - (r % 2) * .15 + 1.57, 0), res=.2) for r in range(3) for a in np.linspace(0, 6.28, 21)[:-1]]
    M += [beam((s * 1.6, 0, 0), (s * 1.5, 3.7, 0), .24, O) for s in (-1, 1)] + [tube([(-1.8, 3.35, 0), (0, 3.3, 0), (2.1, 3.35, 0)], .15, W, 'wood', 10), beam((2.05, 3.3, 0), (2.3, 2.8, .1), .1), tube([(.1, 3.2, 0), (.12, 2.2, 0)], .03, 0x6b5c42, 'cloth', 5, 0), _at(lathe([(.02, 0), (.22, 0), (.29, .45), (.26, .45), (.2, .06)], W, 'wood', 12), (.12, 1.75, 0))]; shingles(S, M, 1.9, .9, 3.9, 3.6, COL['slate'], 1.571); w = lathe([(0.01, 0), (1.25, 0)], 0x0a100d, 'wet', 24); M.append(_at(w, (0, .95, 0))); S.put(M, (-15.2, 0, 3.4)); candles(S, -13.1, 4.6, 6, 0, .4, 3); skulls(S, -17.2, 4.4, 7)
    # the mission board
    M = [beam((s * 1.75, 0, 0), (s * 1.68, 4.2, 0), .28, O) for s in (-1, 1)] + [slab((3.6, .4, .14), mix(W, O, S.u()), 'wood', (S.u(-.05, .05), 1.6 + i * .43, 0), (0, 0, S.u(-.02, .02))) for i in range(6)]; shingles(S, M, 1.7, .9, 4.5, 4.05, COL['slate'], 1.571)
    for i in range(9): q = cloth(S.u(.5, .75), S.u(.7, .95), 0xb7a47c, .02, .25, i, 6); q['v'] += np.float32((-1.3 + (i % 5) * .66, 2.9 + (i // 5) * .95, .12)); M.append(q); M.append(_at(lathe([(.045, 0), (.03, .03), (.01, .04)], COL['rust'], 'metal', 6), (-1.3 + (i % 5) * .66, 2.86 + (i // 5) * .95, .16)))
    S.put(M, (-11.6, 0, 1.6)); candles(S, -9.3, 2.1, 7, 0, .4, 3.4)
    # the apothecary: stone below, crooked timber above
    x0, z0 = -6.6, -3.2; M = [slab((5.4, 3.1, 4.4), COL['plaster'], 'cloth', (0, 4.3, .2), (0, 0, .025), wob=.05)]; wall(S, x0 - 2.5, x0 + 2.5, z0 + 2.0, 2.8, ST, .5, 0); M.append(slab((5, 2.8, 3.8), SD, at=(0, 1.4, -.2)))
    for x in (-2.7, -1, .9, 2.7): M.append(beam((x, 2.8, 2.45), (x + S.u(-.06, .06), 5.85, 2.5), .2))
    M += [beam((-2.8, y, 2.47), (2.8, y + S.u(-.06, .06), 2.5), .22) for y in (2.85, 5.75, 4.2)] + [beam((s * 2.6, 3, 2.48), (s * 1.1, 5.6, 2.5), .15) for s in (-1, 1)]; shingles(S, M, 6.8, 3.7, 5.6, 5.8, 0x4a3a2c); M += [roofwall(6.8, 3.7, 5.6, COL['plaster'], 5.8, 2.3, t=.3), beam((-3.3, 5.8, 2.47), (3.3, 5.8, 2.47), .2)]; M.append(slab((.9, 4, .9), SD, at=(-1.7, 8.2, -.8)))
    M += [slab((3.8, .12, .9), W, 'wood', (0, 1.05, 3.)), slab((3.5, 1, .1), O, 'wood', (0, .5, 3.35)), slab((4.3, .08, 1.7), O, 'wood', (0, 2.75, 3.1), (.35, 0, 0))]
    for i, cc in enumerate((0x7a2418, 0x2c4a5a, 0x8a6a2a, 0x5a3a5a, 0x8a3a1a, 0x3a5a6a, 0x9a7a3a, 0x6a2a2a)): M.append(_at(lathe([(.01, 0), (.1, 0), (.11, .2), (.05, .28), (.045, .4), (.06, .42), (.01, .43)], cc, 'wet', 10), (-1.6 + i * .45, 1.11, 2.95 + (i % 2) * .16)))
    M += [beam((2.5, 4.3, 2.6), (3.6, 4.35, 2.95), .09, COL['iron']), _at(lathe([(.02, 0), (.3, .12), (.36, .35), (.22, .6), (.08, .75), (.08, 1.), (.12, 1.05), (.01, 1.06)], 0x8a6a3a, 'gold', 14), (3.3, 3.2, 2.9)), _at(lathe([(.1, .1), (.55, .2), (.75, .55), (.72, .95), (.8, 1.05), (.7, 1.08), (.6, .9), (.01, .88)], COL['iron'], 'metal', 20), (3.2, .1, 4.4))] + [beam((3.2 + .5 * math.cos(a), .25, 4.4 + .5 * math.sin(a)), (3.2 + .7 * math.cos(a), 0, 4.4 + .7 * math.sin(a)), .09, COL['iron']) for a in (.5, 2.6, 4.7)]
    S.put(M, (x0, 0, z0)); lit(S, x0 + .1, 3.2, z0 + 2.52, .95, .9, 5); lit(S, x0, 6.5, z0 + 2.5, .6, .6, 0); S.lights.append(((x0, 2.2, z0 + 2.9), 5, (1, .55, .22), .3)); candles(S, x0 + 1.5, z0 + 3.1, 5, 1.1, .25, 0)
    # the cathedral of the Lord
    x0, z0 = .5, -15; M = [slab((11, 12, 12), ST, at=(0, 6, -1), res=.6, wob=.05), slab((8, 13, 1.6), ST, at=(0, 6.5, 5.6), res=.4, wob=.05)]; shingles(S, M, 12, 5.2, 12.4, 12, COL['slate'], z=-1); M += [gable(8.2, 4.6, 1.5, ST, 13, 5.6), roofwall(12, 5.2, 12.4, ST, 12, 4.8, 'stone')]
    for s in (-1, 1):
        M += [slab((3, 16, 3), ST, at=(s * 5.4, 8, 5.2), rot=(0, 0, -s * .012), res=.45, taper=.05, wob=.06), _at(lathe([(2.1, 0), (1.75, .3), (1.1, 3), (.45, 5.6), (.1, 7.6), (.01, 8.)], COL['slate'], 'wood', 8), (s * 5.3, 15.9, 5.2))]
        for k in (-1, 1): M += [slab((.5, 13 - 3 * (k > 0), .9), SL, at=(s * 5.4 + k * 1.55, 6, 6.8), res=.4, taper=.25), _at(lathe([(.34, 0), (.2, 1.), (.01, 2.4)], SL, 'stone', 6), (s * 5.35 + k * 1.3, 15.8, 6.4))]
        for i in range(3): M += [beam((s * 5.5, 9 - i, -4 + i * 3), (s * 8.4, 3, -4 + i * 3), .55, SL), slab((1.1, 6, .9), SL, at=(s * 8.4, 2.8, -4 + i * 3), taper=.3)]
        lit(S, x0 + s * 5.4, 9.6, z0 + 6.8, 1., 1.9, 5, (0xb07a34, 0x7a2a1c, 0xd09a4a, 0x3a4a68)); lit(S, x0 + s * 5.4, 4.4, z0 + 6.85, 1., 2.1, 5, (0xb07a34, 0x7a2a1c, 0xd09a4a, 0x3a4a68))
        q = cloth(1.3, 4., COL['blood'], .1, .5, s); q['v'] += np.float32((s * 3.1, 9.2, 6.7)); M.append(q)
    M += [_at(lathe([(1.2, 0), (.7, 3), (.2, 7), (.01, 9)], COL['slate'], 'wood', 8), (0, 16.4, -2)), slab((.22, 2.2, .22), COL['brass'], 'gold', (0, 18.4, 6)), slab((1.2, .22, .22), COL['brass'], 'gold', (0, 18.7, 6))]
    a = np.linspace(0, 6.283, 49); M += [tube(np.stack([r * np.cos(a), 9.4 + r * np.sin(a), 0 * a + 6.55], 1), t, SL, 'stone', 9, .06) for r, t in ((2.5, .3), (1.25, .13), (.45, .12))] + [tube([(.45 * math.cos(b), 9.4 + .45 * math.sin(b), 6.55), (2.4 * math.cos(b), 9.4 + 2.4 * math.sin(b), 6.55)], .08, SL, 'stone', 6, .05) for b in np.linspace(0, 6.283, 13)[:-1]]
    for w, d in ((4.4, 6.5), (3.6, 6.65), (2.9, 6.75)): M.append(tube([(p, q, d) for p, q in arch_pts(w, 2.9 * w / 3.6 + .3)], .24, SL, 'stone', 9, .06))
    M += [slab((2.6, 4.4, .12), D, 'wood', (0, 2.2, 6.55))] + [slab((2.4, .12, .08), COL['rust'], 'metal', (0, y, 6.65)) for y in (1., 2.2, 3.4)] + [slab((7 - i * .25, .28, .75), SL, at=(0, 1.55 - i * .27, 7 + i * .6)) for i in range(6)]
    S.put(M, (x0, 0, z0)); S.lights += [((x0, 9.4, z0 + 8.), 14, (1, .6, .3), 1.), ((x0, 3.5, z0 + 9), 8, (1, .55, .25), .4)]; brazier(S, x0 - 4.6, z0 + 9.6, 1.5, 8); brazier(S, x0 + 4.6, z0 + 9.6, 1.5, 8)
    # the weaponsmith's forge
    x0, z0 = 5.6, -1.8; wall(S, x0 - 2.8, x0 + 2.8, z0 - 1.6, 4.6, SD, .8, .1); M = [slab((2.8, 2.7, 1.5), ST, at=(-.2, 1.35, -.9)), slab((1.5, 6.4, 1.3), ST, at=(-.2, 5.8, -1.2), rot=(0, 0, .02), taper=.15), slab((1.5, 1.2, .1), 0x120a06, 'none', (-.2, 1.35, -.13), wear=0), tube([(a - .2, b + .75, -.08) for a, b in arch_pts(1.6, .75)], .14, SL, 'stone', 8)]
    M += [beam((x, 0, z), (x, 4.5 + (.7 if z < 0 else -.1), z), .28, O) for x in (-2.8, 2.8) for z in (2.2, -1.3)] + [slab((6.6, .1, .62), mix(COL['slate'], W, S.u(0, .6)), 'wood', (S.u(-.05, .05), 5.45 - i * .155, -1.6 + i * .52), (.28, S.u(-.01, .01), 0)) for i in range(9)]
    M += [_at(lathe([(.46, 0), (.42, .5), (.44, .85), (.01, .85)], W, 'wood', 14), (.9, 0, 1.4)), slab((1., .26, .4), COL['iron'], 'metal', (.9, 1.1, 1.4), res=.1), slab((.5, .2, .3), COL['iron'], 'metal', (.9, .93, 1.4)), _at(lathe([(.02, 0), (.26, .05), (.05, .55)], COL['iron'], 'metal', 10), (0, 0, 0))]; M[-1]['v'] = M[-1]['v'] @ rotm((0, 0, -1.57)).T.astype(np.float32) + np.float32((1.35, 1.12, 1.4))
    g = lathe([(.02, -.1), (.55, -.1), (.55, .1), (.02, .1)], SL, 'stone', 20); g['v'] = g['v'] @ rotm((1.57, 0, 0)).T.astype(np.float32) + np.float32((-2, .9, 1.7)); M += [g, beam((-2, 0, 1.4), (-2, .9, 1.4), .12), beam((-2, 0, 2.), (-2, .9, 2.), .12)]
    for i in range(6): L = 1.7 + (i % 2) * .4; M += [slab((.09, L, .03), 0x8a8880, 'metal', (1.5 + i * .24, .4 + L / 2, -.6), (0, 0, S.u(-.05, .05)), .3, .004), slab((.3, .06, .08), COL['brass'], 'gold', (1.5 + i * .24, .55 + L, -.6), res=.1), slab((.05, .25, .05), W, 'leather', (1.5 + i * .24, .7 + L, -.6), res=.1)]
    M += [beam((1.2, 1.5, -.5), (3, 1.5, -.5), .1), slab((.95, 1.15, .1), O, 'wood', (-3.4, 3.1, 2.4)), beam((-2.6, 4, 2.4), (-4, 4, 2.4), .09, COL['iron'])] + [slab((.08, 1., .03), 0x8a8880, 'metal', (-3.4, 3.1, 2.48), (0, 0, s * .7), .3, .004) for s in (-1, 1)]
    S.put(M, (x0, 0, z0)); S.lights.append(((x0 - .2, 1.5, z0 + .6), 14, (1, .38, .1), .3)); S.flames += [[x0 - .2 + q, 1.05 + .1 * i, z0 + .05, 3. - i * .4] for i, q in enumerate((0, -.4, .4))]
    # the armourer's stall
    x0, z0 = 11.2, -3.2; M = [slab((6, 4.4, .8), COL['plaster'], 'cloth', (0, 2.2, -1.8), (0, 0, -.015), wob=.05)] + [beam((s * 2.9, 0, 1.8), (s * 2.85, 4.4, 1.8), .28, O) for s in (-1, 1)] + [beam((-3.1, 4.3, 1.8), (3.1, 4.25, 1.8), .28, O), beam((-3, 4.3, -1.4), (3, 4.3, -1.4), .22, O)] + [beam((s * 2.9, 0, -1.38), (s * 2.9, 4.4, -1.38), .2) for s in (-1, 1)]; shingles(S, M, 7, 2.8, 4.9, 4.4, 0x46433f); M.append(roofwall(7, 2.8, 4.9, COL['plaster'], 4.4, 1.9)); M += [beam((s * 3.25, 4.5, 2.05), (0, 7.02, 2.05), .16) for s in (-1, 1)] + [beam((-3.4, 4.42, 2.05), (3.4, 4.42, 2.05), .18)]
    M += [slab((4, .12, .6), W, 'wood', (.6, y, -1.2)) for y in (1.8, 2.8)]
    for i in range(8): M.append(_at(lathe([(.26, 0), (.27, .16), (.24, .3), (.14, .42), (.02, .48)] if i % 3 else [(.42, .1), (.27, .12), (.25, .26), (.13, .38), (.01, .4)], 0x7d7a72, 'metal', 14), (-.8 + (i % 4) * .9, 1.86 + (i // 4), -1.2)))
    q = kit.Sculpt(); q.cap((0, 1.5, 0), (0, 2.1, 0), .28, .36, flat=(2, .7), c=0x6d6a63, pat='mail').cap((-.34, 2.2, 0), (-.62, 1.8, .1), .13, .11, c=0x6d6a63, pat='mail', k=.05).cap((.34, 2.2, 0), (.62, 1.8, .1), .13, .11, c=0x6d6a63, pat='mail', k=.05).cap((0, 1.45, 0), (0, 1., 0), .3, .36, flat=(2, .7), c=0x6d6a63, pat='mail', k=.05).ell((0, 2.62, 0), (.17, .24, .19), c=0x7d7a72, pat='metal').cyl((0, .5, 0), .06, .55, c=W, pat='wood').cyl((0, .04, 0), .35, .05, c=W, pat='wood'); q = q.mesh(.035); q['c'] = _tone(0x7d7a72, q['v']) * .9; M.append(_at(q, (-2, 0, .4), -.2)); M += [slab((.95, 1.15, .1), O, 'wood', (3.1, 3.1, 2.3)), beam((2.4, 4, 2.3), (3.8, 4, 2.3), .09, COL['iron']), _at(lathe([(.24, 0), (.25, .3), (.22, .5), (.02, .55)], 0x8a8880, 'metal', 14), (3.1, 2.8, 2.4))]
    r = lathe([(.02, .12), (.2, .1), (.62, .03), (.66, 0), (.02, -.04)], 0x5e2a1c, 'wood', 20); r['v'] = r['v'] @ rotm((1.4, 0, 0)).T.astype(np.float32) + np.float32((2.3, 2.3, -1.2)); M.append(r); S.put(M, (x0, 0, z0)); lit(S, x0, 5.1, z0 + 2.08, .6, .5, 0); S.lights.append(((x0 + .6, 3.6, z0 + .4), 7, (1, .58, .26), .3)); candles(S, x0 + 1.6, z0 + 2.4, 6, 0, .4, 2.6)
    # houses behind, trees, fences, odds and ends
    for x, z, s, y in ((-22, -9, 1.1, .3), (17.6, -8.5, 1.15, -.25), (23.5, -5, 1.2, -.5), (-24, -2, 1.1, .5), (14, -16, 1.2, 0), (-5.5, -26, 1.2, 0), (9.5, -24, 1.3, .1)):
        M = [slab((4.4, 3.2, 3.8), SD, at=(0, 1.6, 0), wob=.06), slab((4.7, 2.4, 4.1), COL['plaster'], 'cloth', (0, 4.2, 0), (0, 0, S.u(-.03, .03)), wob=.06)] + [beam((q, 3.1, 2.1), (q, 5.4, 2.1), .18) for q in (-2.2, -.7, .8, 2.2)] + [beam((-2.3, h, 2.1), (2.3, h, 2.1), .2) for h in (3.1, 5.3)]; shingles(S, M, 5.7, 3.6, 4.8, 5.3, 0x3a3634); M += [roofwall(5.7, 3.6, 4.8, COL['plaster'], 5.3, 1.9, t=.2), beam((-2.75, 5.3, 2.05), (2.75, 5.3, 2.05), .18)]; S.put(M, (x, 0, z), (0, y, 0), s)
        R = rotm((0, y, 0)); a, b = R @ (-1.4 * s, 0, 2.12 * s), R @ (1.5 * s, 0, 2.12 * s); lit(S, x + a[0], 3.6 * s, z + a[2], .6, .7, 1.5, ry=y); lit(S, x + b[0], 3.6 * s, z + b[2], .6, .7, 0, ry=y)
    for x, z, h, w, l in ((-19.8, -4, 8, .5, .2), (-22, -13, 11, .6, .1), (20.4, -10, 10, .6, -.15), (18.2, 3.2, 8.5, .5, -.25), (-20.5, 7, 8, .5, .3), (6, -30, 10, .5, 0)): tree(S, x, z, h, w, 3, l)
    fence(S, 14.6, 19.5, 1.2, 1.4, 'wood'); fence(S, -21, -17.6, 1.4, 1.4, 'wood'); 
    for x, z in ((16, 5.6), (17.6, 4.8), (15.2, 7.4), (-18.6, 7.6)): grave(S, x, z, int(S.r.integers(3)))
    for x, z in ((2.6, .9), (8.7, 1.8), (-3.6, 1.2), (-4.4, 1.9), (13.6, .6)): S.put(barrel(x, z, S.u(.85, 1.05)))
    for i in range(26): S.put(rock(S.u(.12, .4), ST, i), (S.u(-19, 19), 0, S.u(3, 12)))
    for i in range(16): x = S.u(9, 21) * (1 if i % 2 else -1); reeds(S, x, S.u(1.5, 10), 9, .7, 0x7a6a40)
    for x, z in ((-7.6, 8.6), (7.4, 8.2), (12.6, 7.4)): candles(S, x, z, 6, 0, .4, 3)


# ---- what a seller builds when you pay for it (js/game/data.js UPGRADE): two steps each, and the second stands on top of the first
STEEL, DYE = 0xb4b0a4, dict(weaponsmith=(0x9a2a1e, 0xb59a68), armourer=(0x2c4c74, 0xb59a68), apothecary=(0x2f6a34, 0xb59a68))


def awning(S, x0, x1, y, z, two, out=1.5, drop=.75):
    """striped cloth over the counter, each stripe with its own hanging tongue, and a pole at both ends"""
    n = int((x1 - x0) / .46); w = (x1 - x0) / n; a = math.atan2(drop, out); L = math.hypot(out, drop); M = []
    for i in range(n):
        x = x0 + w * (i + .5); M.append(slab((w * 1.02, .05, L), two[i % 2], 'cloth', (x, y - drop / 2, z + out / 2), (a, 0, 0), .2, .05, .1))
        t = slab((w * .98, .42, .04), two[i % 2], 'cloth', (0, -.2, 0), res=.12, wob=.02, wear=.1); t['v'][:, 0] *= np.interp(t['v'][:, 1], [-.42, -.2, 0], [.15, .85, 1]); t['v'] += np.float32((x, y - drop, z + out)); M.append(t)
    M += [tube([(x0 - .1, y - drop, z + out), (x1 + .1, y - drop, z + out)], .05, W, 'wood', 7)] + [tube([(x, 0, z + out), (x, y - drop, z + out)], .065, W, 'wood', 7) for x in (x0, x1)]; S.put(M)


def lantern(S, x, y, z, s=1., col=0xffb24a, light=1.6):
    """an iron cage with a lit pane on every side"""
    M = [tube([(0, .62, 0), (0, .3, 0)], .02, COL['iron'], 'metal', 5, 0), lathe([(.24, .2), (.13, .34), (.03, .4)], COL['iron'], 'metal', 4), slab((.3, .05, .3), COL['iron'], 'metal', (0, -.2, 0), res=.2, wob=0)] + [slab((.035, .4, .035), COL['iron'], 'metal', (a * .13, 0, b * .13), res=.4, wob=0) for a in (-1, 1) for b in (-1, 1)]
    S.put(M, (x, y, z), s=s); g = slab((.22 * s, .36 * s, .22 * s), 0xffffff, 'none', (x, y, z), res=.4, wob=0, wear=0); g['c'][:] = rgb(col); S.glass.append(g)
    if light: S.lights.append(((x, y - .15, z + .5), light, tuple(np.clip(rgb(col) * 1.2, 0, 1)), .3))


def turned(prof, c, at, rot=(0, 0, 0), s=1., pat='gold', n=20): m = lathe(prof, c, pat, n); return {**m, 'v': ((m['v'] * s) @ rotm(rot).T + at).astype(np.float32)}


def smith1(S):
    x, z = 5.6, -1.8; awning(S, x - 2.75, x + 2.75, 4.55, z + 2.3, DYE['weaponsmith'])
    for q in (-2.1, 2.1): lantern(S, x + q, 3.05, z + 3.3)
    M = [beam((q, 0, 0), (q * .9, 1.5, -.35), .12, W) for q in (-1.15, 1.15)] + [beam((-1.2, h, .02 - h * .22), (1.2, h, .02 - h * .22), .1, W) for h in (.35, 1.25)]  # a rack of long blades before the door
    for i in range(6): L = 1.5 + .35 * (i % 3); q = -.95 + i * .38; M += [slab((.13, L, .03), STEEL, 'metal', (q, .25 + L / 2, -.02), (-.2, 0, S.u(-.05, .05)), .3, .004), slab((.42, .08, .09), COL['gold'], 'gold', (q, .3 + L, -.33 * (L / 2)), res=.1), slab((.06, .32, .06), 0x5e2a1c, 'leather', (q, .5 + L, -.36 * (L / 2)), res=.1)]
    S.put(M, (x + 1.65, 0, z + 4.4)); S.lights.append(((x + 1.6, 1.8, z + 5.6), 5, (1, .6, .3), .4))


def smith2(S):
    x, z = 5.6, -1.8; k = 1.0  # a sword as tall as the house, driven into the roof
    M = [slab((.62, 3.5, .14), STEEL, 'metal', (0, 1.75, 0), res=.2, wob=.01, taper=-.06), slab((.12, 3.2, .2), 0x6a6862, 'metal', (0, 1.7, 0), res=.2, wob=0), slab((2.1, .3, .34), COL['gold'], 'gold', (0, 3.6, 0), res=.1), slab((.24, 1.05, .24), 0x6a2418, 'leather', (0, 4.25, 0), res=.1)] + [turned([(.01, -.3), (.2, -.22), (.3, 0), (.2, .22), (.01, .3)], COL['gold'], (0, 4.98, 0))] + [turned([(.01, -.2), (.16, -.12), (.19, 0), (.16, .12), (.01, .2)], COL['gold'], (s * 1.08, 3.6, 0)) for s in (-1, 1)]
    g = turned([(.01, -.14), (.13, -.06), (.13, .06), (.01, .14)], 0xffffff, (x + 2.15, 8.05 + .03, z + .3 + .2), (1.57, 0, 0), 1.3, 'none', 10); g['c'][:] = rgb(0xd0301c); S.glass.append(g)
    S.put(M, (x + 2.15, 4.45, z + .3), (0, 0, -.07)); S.lights += [((x + 1.4, 6.6, z + 3.2), 13, (1, .62, .3), .5), ((x + 3.2, 8.6, z + 2.4), 6, (1, .7, .4), .5)]
    for q in (-3.05, 3.6): brazier(S, x + q, z + 4.6, 1.5, 9)
    S.put([tube([(-3.2, 4.72, 2.5), (3.2, 4.72, 2.5)], .09, COL['gold'], 'gold', 8, .05)] + [turned([(.01, 0), (.15, .1), (.06, .22), (.12, .34), (.01, .62)], COL['gold'], (q, 4.75, 2.5)) for q in (-3.2, 0, 3.2)], (x, 0, z))


def arms1(S):
    x, z = 11.2, -3.2; awning(S, x - 2.9, x + 2.9, 4.4, z + 2.0, DYE['armourer'], 1.35, .6)
    for q in (-2.4, 2.4): lantern(S, x + q, 3.1, z + 2.95)
    for q, c, s in ((-3.55, 0x2c4c74, 0), (3.65, 0x7a2018, 1)):  # tall painted shields at the corners
        M = [beam((0, 0, -.12), (0, 1.9, -.12), .1, W)]; P = kit.Sculpt(); P.fn((-.6, .5, -.12), (.6, 2.3, .2), lambda X, Y, Z: np.maximum(np.maximum(np.abs(X) - .5 * np.clip((Y - .6) / .8, 0, 1) ** .55, Y - 2.15), np.abs(Z - .06 + .25 * X * X) - .035) * .8, c=lambda X, Y, Z: np.where(((np.abs(X) < .09) | (np.abs(Y - 1.62) < .09))[..., None], rgb(0xc0aa78), rgb(c)) * (.8 + .3 * noise(X * 7, Y * 7, Z))[..., None], pat='wood', k=.01, soft=False)
        P.tor((0, 1.62, .1), .14, .04, rot=(1.57, 0, 0), c=COL['gold'], pat='gold', k=.01); S.put(M + [P.mesh(.045)], (x + q, 0, z + 3.3), s=1.1); S.lights.append(((x + q, 1.8, z + 4.7), 3.5, (1, .62, .32), .3))


def arms2(S):
    x, z = 11.2, -3.2; P = kit.Sculpt()  # a great helm on the ridge, gilt, with a plume
    st = lambda X, Y, Z: rgb(STEEL) * (.8 + .3 * noise(X * 5, Y * 5, Z * 5))[..., None]; r = lambda Y: np.interp(Y, [0, .3, 1.3, 1.75, 1.95], [.86, .8, .78, .6, .2])
    P.fn((-1, -.1, -1), (1, 2.1, 1.1), lambda X, Y, Z: np.maximum(np.maximum(np.hypot(X, Z * .92) - r(Y), -Y), Y - 1.95) * .7, c=st, pat='metal', k=.03, soft=False).box((0, 1.12, .84), (.62, .07, .3), e=.02, c=0x0c0a08, sub=True, k=.02)
    [P.cyl((sx * (.2 + .16 * i), .45 + .2 * (j % 3), .8), .05, .3, rot=(1.57, 0, 0), c=0x0c0a08, sub=True, k=.01) for sx in (-1, 1) for i in range(2) for j in range(3)]
    S.put([P.mesh(.05), slab((.17, 1.75, .1), COL['gold'], 'gold', (0, .82, .86), (-.02, 0, 0), .15, .01), slab((1.36, .15, .1), COL['gold'], 'gold', (0, 1.32, .84), res=.15, wob=.01), slab((1.36, .1, .1), COL['gold'], 'gold', (0, .92, .85), res=.15, wob=.01), turned([(.84, 0), (.93, .02), (.93, .16), (.84, .18)], COL['gold'], (0, 0, 0), n=28)]
          + [tube([(0, 1.85, 0), (S.u(-.1, .1), 2.45, -.1 - i * .02), (-.35 - i * .1, 2.9 - i * .07, -.2), (-.85 - i * .1, 2.75 - i * .16, -.2), (-1.15 - i * .07, 2.2 - i * .2, -.2)], [.07, .15, .17, .13, .02], mix(0x9a2018, 0x5e1410, i / 6), 'cloth', 8, .3) for i in range(6)], (x, 7.0, z + 1.1))
    S.lights += [((x + .4, 8.4, z + 4), 17, (1, .64, .34), .5), ((x - 1.6, 9.6, z + 3), 8, (1, .7, .4), .5)]
    for s in (-1, 1): q = cloth(1.0, 2.6, 0x2c4c74, .08, .3, 3 + s); q['v'] += np.float32((s * 2.2, 6.1 - .3, 2.25)); S.put([q, tube([(s * 2.2 - .62, 5.8, 2.25), (s * 2.2 + .62, 5.8, 2.25)], .05, COL['gold'], 'gold', 7, 0)], (x, 0, z)); brazier(S, x + s * 2.6, z + 4.7, 1.4, 8)


def pots1(S):
    x, z = -6.6, -3.2; awning(S, x - 2.6, x + 2.2, 3.35, z + 3.2, DYE['apothecary'], 1.25, .55)
    for q in (-2.2, 1.8): lantern(S, x + q, 2.35, z + 4.35, 1., 0x7dff8a if q < 0 else 0xffb24a)
    M = [slab((2.1, .1, .75), W, 'wood', (0, .75, 0)), slab((2.1, .1, .6), W, 'wood', (0, 1.35, -.3))] + [beam((s * .95, 0, 0), (s * .95, 1.35, -.2), .11, O) for s in (-1, 1)]  # a stand of coloured jars before the door
    for i in range(9): cc = (0xff5a3a, 0x59d8ff, 0xffc94a, 0xb46aff, 0x7dff8a)[i % 5]; h = 1.4 if i > 4 else .8; q = -.84 + (i % 5) * .42 + (.2 if i > 4 else 0); g = turned([(.01, 0), (.15, .02), (.17, .22), (.07, .34), (.06, .4), (.01, .4)], 0xffffff, (x - 3.2 + q, h, z + 5.2 - (.3 if i > 4 else 0)), pat='none', n=9); g['c'][:] = rgb(cc) * .55; S.glass.append(g)
    S.put(M, (x - 3.2, 0, z + 5.2)); S.lights.append(((x - 3.2, 1.6, z + 6.3), 4, (.9, .8, .6), .4))


def pots2(S):
    x, z = -6.6, -3.2; X, Y, Z = x + 3.35, 6.35, z + 2.3  # a glass as big as a man, and what boils in it lights the lane
    P = [(.01, 0), (.6, .03), (.98, .35), (1.05, .75), (.86, 1.2), (.4, 1.6), (.27, 1.85)]; g = turned(P, 0xffffff, (X, Y, Z), pat='none', n=22); h = g['v'][:, 1] - Y; g['c'][:] = rgb(0x46d85a) * (.32 + .42 * smooth(1.3, .1, h) + .2 * noise(*(g['v'] * 3).T))[:, None]; S.glass.append(g)
    M = [turned([(.29, 1.8), (.31, 2.35), (.42, 2.42), (.42, 2.55), (.3, 2.56)], COL['gold'], (0, 0, 0)), turned([(.27, 2.5), (.3, 2.85), (.02, 2.9)], W, (0, 0, 0), pat='wood'), turned([(.5, -.18), (.72, -.12), (.72, .02), (.5, .06)], COL['gold'], (0, 0, 0))] + [tube([(r * math.cos(a), y, r * math.sin(a)) for r, y in ((.7, 0), (1.1, .4), (1.13, .8), (.92, 1.25), (.36, 1.75))], .055, COL['gold'], 'gold', 6, 0) for a in np.arange(.5, 6.6, 1.57)]
    S.put(M + [tube([(0, -6.35, 0), (.05, -3, 0), (0, -.15, 0)], [.2, .16, .16], COL['iron'], 'metal', 9)] + [tube([(0, -1.3, 0), (s * .5, -.7, 0), (s * .62, -.12, 0)], .06, COL['iron'], 'metal', 6, 0) for s in (-1, 1)], (X, Y, Z)); S.lights += [((X, Y + .9, Z + 1.9), 12, (.35, 1, .45), .6), ((X - 1.6, Y + .4, Z + .6), 8, (.35, 1, .45), .6), ((X, 2.4, Z + 1.8), 6, (.35, 1, .45), .6)]
    for q in (-3.3, 2.5): brazier(S, x + q, z + 4.5 + (.9 if q > 0 else -.6), 1.3, 7)
    S.put([tube([(s * 3.35, 5.85, 2.95), (0, 9.62, 2.95)], .09, COL['gold'], 'gold', 8, .05) for s in (-1, 1)] + [turned([(.01, 0), (.2, .12), (.08, .3), (.16, .45), (.01, .95)], COL['gold'], (0, 9.55, 2.95))], (x, 0, z))


GROWN = dict(weaponsmith=(smith1, smith2), armourer=(arms1, arms2), apothecary=(pots1, pots2))
