// PARAXITICAL — the crypt where the worm chooses (js/ui/crypt.js): its tombs, gates and candles, and the small things that stand beside
// a body's numbers. They come baked with the other models (tools/art3d/bake.mjs crypt, assets/models/crypt.bin) and are sculpted live if not.
import * as THREE from 'three';
import { Sculpt } from './sdf.js';

export const STONE = 0x6f665a, STONE2 = 0x575047, IRON = 0x2b2826, WAX = 0xcdbb94;
const STEEL = 0x9a9fa5, DARK = 0x4c4f55, BRASS = 0x9c8a55, HIDE = 0x4b2f1d, BLOOD = 0x7d1814, BONES = 0xc4b48e;

// the arch of a gate: half its width, where it starts to bend, and how pointed it is
export const ARCH = { half: 1.0, spring: 0.72, bend: 1.72 };
const inArch = (x, y, w) => { const r = w * ARCH.bend, a = Math.abs(x); return y < ARCH.spring ? a - w : Math.hypot(a + r - w, y - ARCH.spring) - r; }; // inside it: negative

// the great candle, h high. Two are sculpted; a candle of any height is the nearer of them, made longer or shorter in the middle (lifeCandle)
const LIFE = { lifeShort: 1.6, lifeTall: 3.0 };
function candle(h) {
  const s = new Sculpt().add({ t: 'cap', a: [0, 0.3, 0], b: [0, h - 0.3, 0], r1: 0.52, r2: 0.49, c: WAX, rough: [0.012, 4] }).add({ t: 'ell', at: [0, 0.03, 0.02], r: [0.74, 0.085, 0.64], c: WAX, k: 0.1, rough: [0.02, 5] });
  s.sub({ t: 'ell', at: [0, h + 0.2, 0], r: [0.4, 0.24, 0.4], c: 0xe9d3a0, k: 0.08 }); // the pool of molten wax round the wick
  for (const [a, q, r] of [[0.15, 0.62, 0.075], [-0.22, 0.4, 0.06], [2.9, 0.55, 0.07], [3.4, 0.28, 0.06], [4.6, 0.5, 0.06]]) {
    const lo = Math.max(0.14, h * (1 - q)), at = (y, k) => [Math.cos(a) * k, y, Math.sin(a) * k];
    s.add({ t: 'cap', a: at(lo, 0.5), b: at(h - 0.1, 0.43), r1: r, r2: r * 0.55, c: WAX, k: 0.05 }).add({ t: 'ell', at: at(lo, 0.51), r: [r * 1.25, r * 1.6, r * 1.2], c: WAX, k: 0.03 });
  }
  return s.add({ t: 'cap', a: [0, h - 0.14, 0], b: [0.015, h + 0.1, 0], r1: 0.022, r2: 0.017, c: 0x1c1511 }).mesh(0.034);
}

export const CRYPT = {
  // a stone tomb with a sunk panel at its front: the numbers of whoever lies on it are cut there
  tomb() {
    const s = new Sculpt(), W = 1.36;
    s.add({ t: 'box', at: [0, 0.1, 0], h: [W + 0.08, 0.1, 0.66], r: 0.03, c: STONE2, pat: 'stone', rough: [0.02, 5] })
      .add({ t: 'box', at: [0, 0.62, 0], h: [W - 0.04, 0.5, 0.52], r: 0.03, c: STONE, pat: 'stone', k: 0.03, rough: [0.012, 6] })
      .add({ t: 'box', at: [0, 1.15, 0], h: [W + 0.06, 0.08, 0.64], r: 0.035, c: STONE, pat: 'stone', k: 0.04, rough: [0.018, 5] })
      .sub({ t: 'box', at: [0, 0.63, 0.56], h: [W - 0.2, 0.38, 0.09], r: 0.02, c: 0x453e36, k: 0.02, pat: 'stone' });
    for (const x of [-1, 1]) s.add({ t: 'cap', a: [x * (W - 0.08), 0.2, 0.5], b: [x * (W - 0.08), 1.08, 0.5], r1: 0.085, r2: 0.075, c: STONE, pat: 'stone', k: 0.03 });
    return s.mesh(0.032);
  },
  // a pointed gate, open; it stands on a tomb
  gate() {
    const W = 1.3, s = new Sculpt();
    s.add({ t: 'fn', bounds: [[-W, 0, -0.2], [W, 2.75, 0.2]], c: STONE, pat: 'stone', rough: [0.014, 5], f: (x, y, z) => Math.max(Math.abs(x) - W, -y, Math.abs(z) - 0.17, -inArch(x, y, ARCH.half), y - (2.68 - Math.abs(x) * 0.72)) });
    s.add({ t: 'fn', bounds: [[-W, 0, 0], [W, 2.7, 0.3]], c: 0x7d7364, pat: 'stone', k: 0.03, f: (x, y, z) => Math.max(-y, Math.hypot(inArch(x, y, ARCH.half + 0.05), z - 0.17) - 0.065) }); // the rib round it
    for (const x of [-1, 1]) s.add({ t: 'cap', a: [x * 1.24, 0, 0.1], b: [x * 1.24, 1.5, 0.1], r1: 0.1, c: STONE, pat: 'stone', k: 0.02 }).add({ t: 'cap', a: [x * 1.24, 1.55, 0.1], b: [x * 1.24, 2.35, 0.06], r1: 0.1, r2: 0.02, c: STONE2, pat: 'stone', k: 0.03 });
    return s.mesh(0.034);
  },
  // a candle end, for the corners of a tomb
  stub: () => new Sculpt().add({ t: 'cap', a: [0, 0, 0], b: [0, 0.16, 0], r1: 0.05, r2: 0.04, c: WAX, pat: 'none', rough: [0.008, 20] }).add({ t: 'ell', at: [0.01, 0.0, 0.01], r: [0.09, 0.025, 0.09], c: WAX, k: 0.03 }).mesh(0.012),
  // what the great candle stands on
  plinth: () => new Sculpt().add({ t: 'box', at: [0, 0.09, 0], h: [0.98, 0.09, 0.78], r: 0.03, c: STONE2, pat: 'stone', rough: [0.02, 5] }).add({ t: 'box', at: [0, 0.36, 0], h: [0.86, 0.26, 0.66], r: 0.035, c: STONE, pat: 'stone', k: 0.03, rough: [0.014, 6] }).mesh(0.034),
  lifeShort: () => candle(LIFE.lifeShort),
  lifeTall: () => candle(LIFE.lifeTall),
  // Power: a mailed fist
  power() {
    const s = new Sculpt().add({ t: 'box', at: [0, 0.03, 0], h: [0.23, 0.19, 0.15], r: 0.07, c: DARK, pat: 'metal' });
    for (let i = 0; i < 4; i++) {
      const x = -0.187 + 0.125 * i, l = [0, 0.025, 0.02, -0.02][i];
      s.add({ t: 'cap', a: [x, 0.2 + l, -0.08], b: [x, 0.2 + l, 0.11], r1: 0.066, c: STEEL, pat: 'metal', k: 0.008 }).add({ t: 'cap', a: [x, 0.16 + l, 0.17], b: [x, 0.0, 0.2], r1: 0.062, r2: 0.056, c: STEEL, pat: 'metal', k: 0.006 }).add({ t: 'cap', a: [x, 0.25 + l, 0.02], b: [x, 0.37 + l, 0.05], r1: 0.034, r2: 0.004, c: BRASS, pat: 'metal', k: 0.006 });
    }
    s.add({ t: 'cap', a: [0.25, -0.04, 0.08], b: [0.02, -0.1, 0.25], r1: 0.066, r2: 0.055, c: STEEL, pat: 'metal', k: 0.006 }).add({ t: 'cap', a: [0, -0.17, 0], b: [0, -0.4, 0], r1: 0.165, r2: 0.245, c: STEEL, pat: 'metal', k: 0.02 });
    for (const [y, R, c] of [[-0.2, 0.19, HIDE], [-0.45, 0.25, BRASS]]) s.add({ t: 'tor', at: [0, y, 0], R, r: 0.03, c, pat: c === HIDE ? 'rope' : 'metal', k: 0.006 });
    return s.mesh(0.0135);
  },
  // Health: a heart, with its great vessels cut
  health() {
    const s = new Sculpt().add({ t: 'ell', at: [-0.13, 0.08, 0], r: [0.2, 0.2, 0.17], c: BLOOD, pat: 'skin' }).add({ t: 'ell', at: [0.14, 0.09, 0], r: [0.19, 0.2, 0.17], c: BLOOD, pat: 'skin', k: 0.05 }).add({ t: 'cap', a: [0, -0.04, 0], b: [0.05, -0.36, 0.03], r1: 0.235, r2: 0.055, c: 0x811813, pat: 'skin', k: 0.07, rough: [0.012, 9] });
    const tube = (P, q, c) => {
      for (let i = 1; i < P.length; i++) s.add({ t: 'cap', a: P[i - 1], b: P[i], r1: q, c, pat: 'skin', k: i === 1 ? 0.04 : 0.02 });
      const e = P[P.length - 1], b = P[P.length - 2], n = [0, 1, 2].map(j => e[j] - b[j]), L = Math.hypot(...n);
      s.sub({ t: 'cap', a: e, b: e.map((v, j) => v + n[j] / L * 0.12), r1: q * 0.62, c: 0x2a0605, k: 0.006 }); // hollow
    };
    tube([[0, 0.18, 0.02], [0, 0.36, 0.03], [0.09, 0.45, 0.03], [0.2, 0.42, 0.03]], 0.066, 0x9c4638); tube([[-0.13, 0.2, 0], [-0.17, 0.42, 0.02]], 0.05, 0x8a3a30); tube([[0.2, 0.2, -0.02], [0.3, 0.3, 0]], 0.042, 0x8a3a30);
    for (const P of [[[-0.03, 0.12, 0.17], [-0.05, -0.05, 0.215], [0.02, -0.2, 0.18]], [[-0.05, -0.05, 0.215], [-0.13, -0.14, 0.15]], [[0.13, 0.12, 0.17], [0.1, -0.04, 0.2], [0.13, -0.12, 0.16]]]) for (let i = 1; i < P.length; i++) s.add({ t: 'cap', a: P[i - 1], b: P[i], r1: 0.013, r2: 0.009, c: 0x3f0a0c, pat: 'skin', k: 0.01 });
    return s.mesh(0.0135);
  },
  // Attack Speed: two swords, crossed
  speed() {
    const s = new Sculpt();
    for (const q of [-1, 1]) {
      const a = q * 0.66, u = [Math.sin(a), Math.cos(a)], z = q * 0.032, at = (l, o = 0) => [u[0] * l + u[1] * o, u[1] * l - u[0] * o, z];
      s.add({ t: 'fn', bounds: [[-0.45, -0.36, -0.08], [0.45, 0.6, 0.08]], c: 0xa3a5a4, pat: 'metal', k: 0.002, f: (x, y, Z) => { const X = x * u[1] - y * u[0], Y = x * u[0] + y * u[1], w = 0.058 * Math.min(1, (0.56 - Y) / 0.16); return Math.max(Math.abs(X) - w, Y - 0.56, -0.26 - Y, Math.abs(Z - z) - 0.026 * (1 - Math.abs(X) / 0.075)) * 0.8; } })
        .add({ t: 'cap', a: at(-0.27, -0.15), b: at(-0.27, 0.15), r1: 0.03, c: BRASS, pat: 'metal', k: 0.004 }).add({ t: 'cap', a: at(-0.28), b: at(-0.46), r1: 0.031, c: HIDE, pat: 'rope', k: 0.004 }).add({ t: 'sph', at: at(-0.5), r: 0.048, c: BRASS, pat: 'metal', k: 0.006 });
    }
    return s.mesh(0.0125);
  },
  // Armour: a shield, iron-bound, with an iron cross
  armour() {
    const s = new Sculpt(), flat = (x, y) => Math.max(y > 0 ? Math.abs(x) - 0.36 : Math.hypot(Math.abs(x) + 0.14, y) - 0.5, y - 0.38), bow = (x) => 0.06 - 0.5 * x * x, B = [[-0.42, -0.54, -0.12], [0.42, 0.44, 0.18]];
    s.add({ t: 'fn', bounds: B, c: 0x57211a, pat: 'wood', f: (x, y, z) => Math.max(flat(x, y), Math.abs(z - bow(x)) - 0.03) }).add({ t: 'fn', bounds: B, c: STEEL, pat: 'metal', k: 0.004, f: (x, y, z) => Math.max(Math.abs(flat(x, y) + 0.025) - 0.032, Math.abs(z - bow(x) - 0.015) - 0.045) })
      .add({ t: 'fn', bounds: B, c: STEEL, pat: 'metal', k: 0.004, f: (x, y, z) => Math.max(flat(x, y), Math.min(Math.abs(x) - 0.042, Math.abs(y - 0.08) - 0.042), Math.abs(z - bow(x) - 0.03) - 0.025) }).add({ t: 'sph', at: [0, 0.08, 0.09], r: 0.085, c: BRASS, pat: 'metal', k: 0.008 });
    for (const [x, y] of [[-0.31, 0.3], [0.31, 0.3], [-0.31, 0.0], [0.31, 0.0], [-0.17, -0.3], [0.17, -0.3]]) s.add({ t: 'sph', at: [x, y, bow(x) + 0.06], r: 0.022, c: BRASS, pat: 'metal', k: 0.003 });
    return s.mesh(0.0135);
  },
  // the year it dies: a skull at the foot of its candle
  skull() {
    const s = new Sculpt().add({ t: 'ell', at: [0, 0.1, -0.03], r: [0.25, 0.25, 0.3], c: BONES, rough: [0.008, 8] }).add({ t: 'box', at: [0, -0.08, 0.13], h: [0.16, 0.13, 0.12], r: 0.07, c: BONES, k: 0.06 }).add({ t: 'cap', a: [-0.17, -0.03, 0.15], b: [0.17, -0.03, 0.15], r1: 0.065, c: BONES, k: 0.04 }).add({ t: 'box', at: [0, -0.21, 0.15], h: [0.115, 0.055, 0.085], r: 0.03, c: 0xb5a47c, k: 0.03 });
    for (const x of [-1, 1]) s.sub({ t: 'ell', at: [x * 0.1, 0.035, 0.27], r: [0.072, 0.078, 0.11], c: 0x1c130d, k: 0.02 });
    s.sub({ t: 'cap', a: [0, -0.045, 0.3], b: [0, -0.09, 0.27], r1: 0.018, r2: 0.034, c: 0x1c130d, k: 0.01 });
    for (let i = -2; i <= 2; i++) s.sub({ t: 'cap', a: [i * 0.04, -0.17, 0.26], b: [i * 0.04, -0.26, 0.25], r1: 0.0085, c: 0x3a2c1c, k: 0.004 }); // teeth
    return s.mesh(0.0155);
  },
};

// the shapes, as they arrive with the other models; whatever has not come by the time it is needed is sculpted on the spot
const SHAPES = new Map();
export const addShape = (name, geo) => SHAPES.set(name, geo);
export const shape = (name) => { if (!SHAPES.has(name)) SHAPES.set(name, CRYPT[name]()); return SHAPES.get(name); };
export const shapesReady = () => Object.keys(CRYPT).every(k => SHAPES.has(k));

// the great candle at just this height: its foot and its top stay as they are, only the wax between them grows or shrinks
export function lifeCandle(tall) {
  const name = tall < 2.1 ? 'lifeShort' : 'lifeTall', h = LIFE[name], from = shape(name), P = from.attributes.position, out = new Float32Array(P.count * 3);
  const lo = 0.35, hi = h - 0.6, k = (tall - 0.6 - lo) / (hi - lo);
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); out.set([P.getX(i), y < lo ? y : y > hi ? y + tall - h : lo + (y - lo) * k, P.getZ(i)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3));
  for (const n of ['normal', 'color', 'aPat']) g.setAttribute(n, from.attributes[n]);
  g.setIndex(from.index); g.computeBoundingSphere(); return g;
}
