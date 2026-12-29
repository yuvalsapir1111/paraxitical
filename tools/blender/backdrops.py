"""PARAXITICAL, The Cursed Reliquary: the painted skies behind the sets (numpy brushwork, no photographs, no outside art).
  python tools/blender/backdrops.py [names...]      -> assets/models/sky_<name>.webp """
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from kit import rgb, noise, fbm, smooth
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models'); W, H = 2560, 560  # the hamlet's sky is seen whole, the arenas' only as a band behind the scenery
# top of the sky, clouds, light at the horizon, far land, near land, where the moon stands (0..1, 0..1 from the top), how strong
SKY = dict(oruth=(0x1d2836, 0x55657a, 0xb0a084, 0x38465a, 0x1d242e, (.3, .3), .9), vhal=(0x202628, 0x5a5f5c, 0x9c8a66, 0x3a3f3e, 0x1a1e1f, (.7, .42), .6), celest=(0x1c1a24, 0x4a4250, 0xa87a52, 0x2e2a38, 0x17151c, (.5, .3), .7), kharn=(0x2a1c1c, 0x7a4632, 0xd8884a, 0x4a2c26, 0x20140f, (.42, .55), 1.1),
           ysmere=(0x1a232c, 0x505f6a, 0x9a9a90, 0x303c46, 0x141e24, (.62, .32), .9), gallow=(0x1a2430, 0x4c5a68, 0xa08c68, 0x303c46, 0x141a1e, (.38, .36), .8), sepulch=(0x141215, 0x3a3230, 0x7a5a3a, 0x241e1c, 0x0e0c0b, (.5, .5), .3), void=(0x16151b, 0x3a3640, 0x8a6240, 0x25222a, 0x100e12, (.5, .4), .5), wreck=(0x18222b, 0x4c5f6c, 0x97a09c, 0x2c3b46, 0x111b22, (.64, .36), .95), hooks=(0x111a22, 0x3a4e5c, 0x8a9a9c, 0x22303a, 0x0d161c, (.5, .3), .9),
           cloister=(0x241416, 0x6a3a36, 0xc07a50, 0x40221f, 0x1c0f0e, (.5, .5), .5), orchard=(0x2a1517, 0x7c3c34, 0xd88a54, 0x4a2622, 0x1f100e, (.36, .46), 1.), maw=(0x1a0d0d, 0x4a2220, 0x8a4430, 0x2c1312, 0x120808, (.5, .5), .4),
           gate=(0x232a38, 0x646a7c, 0xc8a878, 0x3e4456, 0x1e222c, (.24, .34), .95), belfry=(0x1c1a22, 0x4a4450, 0xa8804e, 0x2e2a36, 0x16141a, (.5, .3), .5), town=(0x1a2532, 0x51606e, 0xb08a60, 0x2c3844, 0x12181d, (.76, .26), 1.))


def oil(im, r=4):
    """Kuwahara: turns smooth paint into dabs with edges"""
    g = im.mean(-1); best = None; out = None
    for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        s = (int(dy * r / 2), int(dx * r / 2)); m = nd.shift(nd.uniform_filter(g, r + 1), s, order=0, mode='nearest'); v = nd.shift(nd.uniform_filter(g * g, r + 1), s, order=0, mode='nearest') - m * m; c = np.stack([nd.shift(nd.uniform_filter(im[..., k], r + 1), s, order=0, mode='nearest') for k in range(3)], -1)
        if best is None: best, out = v, c
        else: k = v < best; best = np.where(k, v, best); out = np.where(k[..., None], c, out)
    return out


def paint(name):
    global W, H
    W, H = (2048, 768) if name == 'town' else (2560, 560)
    top, cl, hor, far, near, (mx, my), ms = SKY[name]; seed = sum(map(ord, name)); X, Y = np.meshgrid(np.linspace(0, 1, W, dtype=np.float32), np.linspace(0, 1, H, dtype=np.float32)); A = W / H; hz = .74
    warp = fbm(X * 5 + seed, Y * 5, 1, 4) * .12; u, v = X * A * 1.6 + warp * 2, Y * 3.4 + warp; c1 = smooth(-.12, .4, fbm(u + seed, v * 1.7, 2, 5)); c2 = smooth(-.05, .5, fbm(u * 2.2 + 9, v * 3.4 + seed, 7, 5)); d = np.sqrt(((X - mx) * A) ** 2 + (Y - my) ** 2); glow = np.exp(-d * 2.6) * ms; t = smooth(0, hz, Y)[..., None]
    im = rgb(top) * (1 - t) + (rgb(cl) * .55 + rgb(hor) * .45) * t; lit = (c1 * .75 + c2 * .35)[..., None]; im = im * (1 - .7 * lit) + rgb(cl) * lit * (.65 + .7 * (1 - c2)[..., None]); im = im + rgb(hor) * (glow * (.35 + .8 * (1 - c1)))[..., None]; im = im + rgb(hor) * (np.exp(-np.abs(Y - hz) * 9) * .34)[..., None]
    if ms > .5: im = im + (np.array([.95, .9, .74]) * (smooth(.075, .064, d) * (.75 + .25 * fbm(X * 30, Y * 14, 3, 3)) * (1 - .6 * c1))[..., None]) * .85
    r = np.random.default_rng(seed)
    def ridge(base, amp, f, sh, col, fog):  # land in front of land, each nearer one darker
        nonlocal im
        y = base - amp * (fbm(X[0] * f + seed * sh, sh, 0, 5) * .8 + .2) - sh_(X[0], base, amp, sh); k = smooth(0, .006, Y - y[None])[..., None]; g = smooth(0, .22, Y - y[None])[..., None]; tone = rgb(col) * (.85 + .3 * fbm(X * 40, Y * 14, sh, 3))[..., None]; im = im * (1 - k) + (tone * (1 - g * fog) + (rgb(cl) * .55 + rgb(hor) * .2) * g * fog) * k
    def sh_(x, base, amp, sh):  # what stands on the ridge: spires, roofs, dead trees, stakes
        y = np.zeros_like(x); n = {1.: 26, 2.: 16}.get(sh, 0)
        for _ in range(n):
            p, w, h = r.uniform(0, 1), r.uniform(.004, .013) * (1 + sh * .4), r.uniform(.05, .2) * (.6 + sh * .3); q = np.abs(x - p)
            if name in ('wreck', 'hooks'): y = np.maximum(y, np.where(q < .0016, h * 1.5, 0)); y = np.maximum(y, np.where(np.abs(q - .0) < w * 1.6 * (np.sin(np.clip((h * 1.5 - 0) / .2, 0, 1)) + .2), 0, 0)); y = np.maximum(y, .035 * np.clip(1 - (q / (w * 3)) ** 4, 0, 1))  # masts of dead ships
            elif name in ('cloister', 'maw'): y = np.maximum(y, h * np.sqrt(np.clip(1 - (q / (w * 3)) ** 2, 0, 1)) * .8)  # swollen roofs
            elif name in ('oruth', 'celest', 'town', 'void', 'sepulch', 'ysmere', 'gate', 'belfry'): y = np.maximum(y, np.where(q < w, h * .55, 0)); y = np.maximum(y, h * np.clip(1 - q / w, 0, 1) * .5 + np.where(q < w, h * .55, 0))
            elif name == 'kharn': y = np.maximum(y, np.where(q < .0012, h, 0)); y = np.maximum(y, .05 * np.clip(1 - q / .02, 0, 1))
            else: y = np.maximum(y, np.where(q < .0022 * (1 + .6 * noise(x * 900, p, 0)), h * 1.2, 0)); y = np.maximum(y, h * np.clip(1 - q / (w * 2.2), 0, 1) ** .5 * (.45 + .9 * np.maximum(noise(x * 420, p * 9, 1), 0)))
        return y
    ridge(hz + .02, .12, 6, 1., far, .75); ridge(hz + .09, .09, 9, 2., (rgb(far) + rgb(near)) / 2, .6); ridge(hz + .2, .05, 14, 3., near, .3)
    if name in ('town', 'oruth', 'celest', 'gate'):  # a few lit windows far away
        for _ in range(60): x, y = int(r.uniform(0, W)), int(r.uniform(hz - .1, hz + .1) * H); k = im[y, x].mean() < .27; im[y:y + 4, x:x + 3] = np.array([.95, .62, .28]) if k else im[y:y + 4, x:x + 3]
    im = np.clip(im, 0, 1.2).astype(np.float32); im = oil(oil(im, 8), 4)
    st = nd.uniform_filter1d(r.normal(0, 1, (H, W)).astype(np.float32), 26, axis=1); st = nd.shift(st, (0, 0)); im = im * (1 + .22 * st)[..., None]; can = .5 + .5 * np.sin(np.arange(W) * 1.9)[None] * np.sin(np.arange(H) * 1.9)[:, None]; crack = smooth(.018, .0, np.abs(fbm(X * 26 + 3, Y * 10, 5, 3))) * smooth(.1, .5, fbm(X * 3, Y * 3, 8, 2)); im = im * (1 - .035 * can[..., None]) * (1 - .3 * crack[..., None])
    Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/sky_{name}.webp', quality=82, method=6)


if __name__ == '__main__':
    for n in sys.argv[1:] or SKY: paint(n); print(n, os.path.getsize(f'{OUT}/sky_{n}.webp') // 1024, 'KB', flush=True)
