"""PARAXITICAL, The Cursed Reliquary: the sculpting kit (runs inside Blender 5.3.1, or `pip install bpy==5.3.1`).

A Sculpt is a stack of clay-like shapes that melt into each other. It is evaluated on a voxel grid, turned into a mesh,
and handed to Blender, which smooths it, bakes the soft shadows into its vertex colours and saves the .blend files.
Sculpt space (same as the game's js/sculpt/dress25.js): faces +x, y up, +z is the near (left) side, metres.
"""
import numpy as np

# surface patterns: the layer of the detail texture the game puts on them (js/sculpt/look.js)
PAT = dict(none=0, mail=1, quilt=2, wood=3, metal=4, skin=5, cloth=6, stone=7, leather=8, hair=9, chitin=10, bone=11, fur=12, wet=13, gold=14)
CAP = 0.1  # distances are only kept this far from a surface


def rgb(c):
    """0xrrggbb (as seen on screen) -> three floats, still sRGB: they are mixed and stored as seen."""
    if isinstance(c, (int, np.integer)):
        return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], np.float32) / 255
    return np.asarray(c, np.float32)


def mix(a, b, t):
    return rgb(a) * (1 - t) + rgb(b) * t


def _hash(ix, iy, iz):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + iz.astype(np.int64) * 2147483647) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff).astype(np.float32) / 65535


def noise(x, y, z):
    """smooth value noise in -1..1"""
    x, y, z = np.broadcast_arrays(np.asarray(x, np.float32), np.asarray(y, np.float32), np.asarray(z, np.float32))
    ix, iy, iz = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32), np.floor(z).astype(np.int32)
    fx, fy, fz = x - ix, y - iy, z - iz
    ux, uy, uz = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy), fz * fz * (3 - 2 * fz)
    h = lambda a, b, c: _hash(ix + a, iy + b, iz + c)
    x00 = h(0, 0, 0) * (1 - ux) + h(1, 0, 0) * ux; x10 = h(0, 1, 0) * (1 - ux) + h(1, 1, 0) * ux
    x01 = h(0, 0, 1) * (1 - ux) + h(1, 0, 1) * ux; x11 = h(0, 1, 1) * (1 - ux) + h(1, 1, 1) * ux
    return ((x00 * (1 - uy) + x10 * uy) * (1 - uz) + (x01 * (1 - uy) + x11 * uy) * uz) * 2 - 1


def fbm(x, y, z, o=3):
    s, a, t = 0, 1, 0
    for i in range(o):
        s = s + a * noise(x * 2 ** i + i * 7.3, y * 2 ** i, z * 2 ** i); t += a; a *= .5
    return s / t


def rotm(r):
    """rotation matrix from Euler angles, x then y then z (as three.js 'XYZ')"""
    a, b, c = r
    ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    X = np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]); Y = np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]); Z = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]])
    return X @ Y @ Z


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---- the shapes: each returns (distance function on local x, y, z; half size of its box) ----
def _ell(o):
    r = np.asarray(o['r'], np.float32)
    def f(x, y, z):
        k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
        k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-6
        return k0 * (k0 - 1) / k1
    return f, r


def _box(o):
    h = np.asarray(o['h'], np.float32); e = o.get('e', .006)
    def f(x, y, z):
        qx, qy, qz = np.abs(x) - h[0] + e, np.abs(y) - h[1] + e, np.abs(z) - h[2] + e
        return np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2) + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - e
    return f, h


def _cyl(o):  # along y
    r, h, e = o['r'], o['h'], o.get('e', .004); r2 = o.get('r2', r)
    def f(x, y, z):
        R = r + (r2 - r) * np.clip((y + h) / (2 * h), 0, 1)
        qx, qy = np.sqrt(x * x + z * z) - R + e, np.abs(y) - h + e
        return np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(qx, qy), 0) - e
    m = max(r, r2); return f, np.array([m, h, m])


def _tor(o):  # ring lying flat (about y); s squashes it along z, w widens the band along y
    R, r = o['R'], o['r']; s, w = o.get('s', 1), o.get('w', 0)
    def f(x, y, z):
        q = np.sqrt(x * x + (z / s) ** 2) - R
        return np.sqrt(q * q + np.maximum(np.abs(y) - w, 0) ** 2) - r
    return f, np.array([R + r, r + w, (R + r) * max(1, s)])


class Sculpt:
    def __init__(self):
        self.ops = []

    # every shape takes: c colour (hex or fn(x,y,z)->(n,3)), pat, k (how far it melts into the rest)
    # at, rot; or a, b for a limb. above/below/ahead/behind clip it; rag=(y, depth, freq) tears the lower edge;
    # rough=(depth, freq) or disp=fn(x,y,z) shape its surface; sub=True cuts it out; tint=0..1 only colours what is there
    def add(self, t, **o):
        o['t'] = t; self.ops.append(o); return self

    def sub(self, t, **o): return self.add(t, sub=True, **o)
    def ell(self, at, r, **o): return self.add('ell', at=at, r=r if hasattr(r, '__len__') else (r, r, r), **o)
    def cap(self, a, b, r1, r2=None, **o): return self.add('cap', a=a, b=b, r1=r1, r2=r1 if r2 is None else r2, **o)
    def box(self, at, h, **o): return self.add('box', at=at, h=h, **o)
    def cyl(self, at, r, h, **o): return self.add('cyl', at=at, r=r, h=h, **o)
    def tor(self, at, R, r, **o): return self.add('tor', at=at, R=R, r=r, **o)
    def fn(self, lo, hi, f, **o): return self.add('fn', lo=lo, hi=hi, f=f, **o)

    def shell(self, base, puff, **o):
        """another sculpt's skin pushed out by puff: how clothes and armour fit a body"""
        return self.add('shell', base=base, puff=puff, **o)

    def tint(self, at, r, c, a=.5, **o):
        """soft colour on what is already there"""
        return self.add('ell', at=at, r=r if hasattr(r, '__len__') else (r, r, r), c=c, tint=a, **o)

    def paint(self, t, **o): return self.add(t, tint=1., hard=True, **o)

    def line(self, pts, r, **o):
        """a tube through points; r a number or one per point"""
        n = len(pts); rr = r if hasattr(r, '__len__') else [r] * n
        for i in range(n - 1): self.cap(pts[i], pts[i + 1], rr[i], rr[i + 1], **o)
        return self

    def bounds(self):
        lo, hi = np.full(3, 9.), np.full(3, -9.)
        for o in self.ops:
            if o.get('sub') or o.get('tint'): continue
            a, b = self._box(o); lo, hi = np.minimum(lo, a), np.maximum(hi, b)
        return lo, hi

    def _box(self, o):
        t = o['t']; g = o.get('rough', (0,))[0] + o.get('grow', 0)
        if t == 'cap':
            a, b, r = np.array(o['a'], float), np.array(o['b'], float), max(o['r1'], o['r2']); lo, hi = np.minimum(a, b) - r, np.maximum(a, b) + r
        elif t == 'fn': lo, hi = np.array(o['lo'], float), np.array(o['hi'], float)
        elif t == 'shell': lo, hi = o['base'].bounds(); lo, hi = lo - o['puff'], hi + o['puff']
        else:
            h = dict(ell=_ell, box=_box, cyl=_cyl, tor=_tor)[t](o)[1]
            if 'rot' in o: h = np.abs(rotm(o['rot'])) @ h
            at = np.array(o.get('at', (0, 0, 0)), float); lo, hi = at - h, at + h
        lo, hi = lo - g, hi + g
        if 'above' in o: lo[1] = max(lo[1], o['above'])
        if 'below' in o: hi[1] = min(hi[1], o['below'])
        if 'ahead' in o: lo[0] = max(lo[0], o['ahead'])
        if 'behind' in o: hi[0] = min(hi[0], o['behind'])
        return lo, hi

    def grid(self, xs, ys, zs, colour=True):
        sh = (len(xs), len(ys), len(zs))
        D = np.full(sh, CAP, np.float32); C = np.zeros(sh + (3,), np.float32) if colour else None; A = np.zeros(sh, np.uint8) if colour else None
        for o in self.ops:
            lo, hi = self._box(o); k = max(o.get('k', .01), 1e-4); m = CAP if not (o.get('sub') or o.get('tint')) else k + .02
            sl = []
            for v, a, b in zip((xs, ys, zs), lo - m, hi + m):
                i, j = np.searchsorted(v, a), np.searchsorted(v, b); sl.append(slice(i, j))
            if any(s.stop <= s.start for s in sl): continue
            sl = tuple(sl); X, Y, Z = np.meshgrid(xs[sl[0]], ys[sl[1]], zs[sl[2]], indexing='ij')
            di = self._dist(o, X, Y, Z, xs[sl[0]], ys[sl[1]], zs[sl[2]])
            d = D[sl]
            if o.get('tint'):
                if not colour: continue
                if o.get('hard'): w = (di < 0).astype(np.float32) * o['tint']
                else: w = np.clip(-di / (min(np.atleast_1d(o.get('r', .02))) * .8), 0, 1); w = w * w * (3 - 2 * w) * o['tint']
                self._col(o, C, A, sl, X, Y, Z, w, keep='pat' not in o); continue
            if o.get('sub'):
                h = np.clip(.5 - .5 * (d + di) / k, 0, 1); D[sl] = d * (1 - h) - di * h + k * h * (1 - h)
                if colour and 'c' in o: self._col(o, C, A, sl, X, Y, Z, smooth(.25, .75, h), keep='pat' not in o)
                continue
            h = np.clip(.5 + .5 * (d - di) / k, 0, 1)
            D[sl] = np.minimum(d * (1 - h) + di * h - k * h * (1 - h), CAP)
            if colour: self._col(o, C, A, sl, X, Y, Z, smooth(.3, .7, h) if o.get('soft', True) else (h > .5).astype(np.float32))
        return D, C, A

    def _col(self, o, C, A, sl, X, Y, Z, w, keep=False):
        c = o.get('c', 0x808080)
        c = c(X, Y, Z) if callable(c) else rgb(c)
        C[sl] = C[sl] * (1 - w[..., None]) + c * w[..., None]
        if not keep: A[sl] = np.where(w > .5, PAT[o.get('pat', 'none')], A[sl])

    def _dist(self, o, X, Y, Z, xs, ys, zs):
        t = o['t']
        if t == 'cap':
            a, b = np.array(o['a'], np.float32), np.array(o['b'], np.float32); ab = b - a; L = float(ab @ ab) + 1e-9
            px, py, pz = X - a[0], Y - a[1], Z - a[2]; h = np.clip((px * ab[0] + py * ab[1] + pz * ab[2]) / L, 0, 1)
            q = o.get('flat')  # squash across an axis: (axis, factor)
            dx, dy, dz = px - ab[0] * h, py - ab[1] * h, pz - ab[2] * h
            if q: s = [1, 1, 1]; s[q[0]] = q[1]; dx, dy, dz = dx / s[0], dy / s[1], dz / s[2]
            d = np.sqrt(dx * dx + dy * dy + dz * dz) - (o['r1'] + (o['r2'] - o['r1']) * h)
            if q: d = d * min(1, q[1])
        elif t == 'fn': d = o['f'](X, Y, Z)
        elif t == 'shell': d = o['base'].grid(xs, ys, zs, False)[0] - o['puff']
        else:
            at = o.get('at', (0, 0, 0)); x, y, z = X - at[0], Y - at[1], Z - at[2]
            if 'rot' in o: R = rotm(o['rot']); x, y, z = x * R[0, 0] + y * R[1, 0] + z * R[2, 0], x * R[0, 1] + y * R[1, 1] + z * R[2, 1], x * R[0, 2] + y * R[1, 2] + z * R[2, 2]
            d = dict(ell=_ell, box=_box, cyl=_cyl, tor=_tor)[t](o)[0](x, y, z)
        if 'rough' in o: a, f = o['rough'][:2]; d = d - a * fbm(X * f + 3, Y * f, Z * f, 2)
        if o.get('disp'): d = d - o['disp'](X, Y, Z)
        if 'above' in o: d = np.maximum(d, o['above'] - Y)
        if 'below' in o: d = np.maximum(d, Y - o['below'])
        if 'ahead' in o: d = np.maximum(d, o['ahead'] - X)
        if 'behind' in o: d = np.maximum(d, X - o['behind'])
        if 'clip' in o: d = np.maximum(d, o['clip'](X, Y, Z))
        if 'rag' in o:  # a torn lower edge
            y, a, f = o['rag']; ang = np.arctan2(Z, X)
            d = np.maximum(d, (y + a * (.6 * noise(ang * f / 6.28 * 2 + 40, 0, 1) + .4 * noise(ang * f / 6.28 * 6 + 9, 0, 5)) - Y) * .8)
        return d.astype(np.float32)

    def mesh(self, res):
        from skimage.measure import marching_cubes
        lo, hi = self.bounds(); lo, hi = lo - res * 3, hi + res * 3
        ax = [np.arange(a, b + res, res, dtype=np.float32) for a, b in zip(lo, hi)]
        D, C, A = self.grid(*ax)
        D[[0, -1]] = D[:, [0, -1]] = D[:, :, [0, -1]] = CAP
        V, F, _, _ = marching_cubes(D, 0.)
        i = np.minimum(np.rint(V).astype(int), np.array(D.shape) - 1)
        # colour of the grid point just inside the surface, so no unset colour bleeds in
        g = np.stack(np.gradient(D), -1)[i[:, 0], i[:, 1], i[:, 2]]; g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
        j = np.clip(np.rint(V - g * .5).astype(int), 0, np.array(D.shape) - 1)
        return dict(v=V * res + lo, f=F, c=C[j[:, 0], j[:, 1], j[:, 2]], p=A[j[:, 0], j[:, 1], j[:, 2]])


# ---- loose sheets and plates, built directly as meshes ----
def loft(rings, c, pat, closed=True, thick=0., flip=False):
    """rings: list of (n,3) arrays -> a skinned surface; thick gives a sheet its second side"""
    R = np.array(rings, np.float32); m, n = R.shape[:2]; f = []
    for i in range(m - 1):
        for j in range(n if closed else n - 1):
            a, b = i * n + j, i * n + (j + 1) % n; q = (a, b, b + n, a + n)
            f += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    V = R.reshape(-1, 3); F = np.array(f)
    if flip: F = F[:, ::-1]
    col = c(V[:, 0], V[:, 1], V[:, 2]) if callable(c) else np.tile(rgb(c), (len(V), 1))
    M = dict(v=V, f=F, c=np.asarray(col, np.float32), p=np.full(len(V), PAT[pat], np.uint8))
    if thick:
        N = normals(M); W = {**M, 'v': V - N * thick, 'f': F[:, ::-1], 'c': M['c'] * .8}
        E = []  # close the open edges
        e = {}
        for a, b, d in F:
            for u, w in ((a, b), (b, d), (d, a)):
                if (w, u) in e: del e[(w, u)]
                else: e[(u, w)] = 1
        k = len(V)
        for u, w in e: E += [(w, u, u + k), (w, u + k, w + k)]
        M = join([M, W]); M['f'] = np.vstack([M['f'], np.array(E)]) if E else M['f']
        if volume(M) < 0: M['f'] = M['f'][:, ::-1]  # the skin faces outward
    return M


def volume(M):
    a, b, c = (M['v'][M['f'][:, i]] for i in range(3)); return float(np.sum(a * np.cross(b, c)) / 6)


def normals(M):
    v, f = M['v'], M['f']; n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); N = np.zeros_like(v, np.float32)
    for i in range(3): np.add.at(N, f[:, i], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def join(ms):
    ms = [m for m in ms if m is not None and len(m['v'])]; o, f = 0, []
    for m in ms: f.append(m['f'] + o); o += len(m['v'])
    return dict(v=np.concatenate([m['v'] for m in ms]), f=np.concatenate(f), c=np.concatenate([m['c'] for m in ms]), p=np.concatenate([m['p'] for m in ms]))


def relax(M, it=2, a=.5):
    """a light smoothing pass (Taubin: does not shrink)"""
    import scipy.sparse as sp
    v, f = M['v'], M['f']; n = len(v); i = np.concatenate([f[:, 0], f[:, 1], f[:, 2]]); j = np.concatenate([f[:, 1], f[:, 2], f[:, 0]])
    W = sp.coo_matrix((np.ones(len(i) * 2), (np.r_[i, j], np.r_[j, i])), (n, n)).tocsr(); W.data[:] = 1
    d = np.maximum(np.asarray(W.sum(1)).ravel(), 1)[:, None]
    for _ in range(it):
        for s in (a, -a * 1.04): v = v + s * (W @ v / d - v)
    return {**M, 'v': v.astype(np.float32)}


def curvature(M, it=1):
    """+ on ridges and edges, - in creases; in metres of bulge"""
    import scipy.sparse as sp
    v, f = M['v'], M['f']; n = len(v); i = np.concatenate([f[:, 0], f[:, 1], f[:, 2]]); j = np.concatenate([f[:, 1], f[:, 2], f[:, 0]])
    W = sp.coo_matrix((np.ones(len(i) * 2), (np.r_[i, j], np.r_[j, i])), (n, n)).tocsr(); W.data[:] = 1
    d = np.maximum(np.asarray(W.sum(1)).ravel(), 1)[:, None]; k = -np.sum((W @ v / d - v) * normals(M), 1)
    for _ in range(it): k = (k + (W @ k) / d[:, 0]) / 2
    return k
