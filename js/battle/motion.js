// PARAXITICAL — living bodies: how a sculpted body walks, stands, swings and takes a blow.
// Body.gamePose (js/battle/actors.js) works out the game's plain pose first, with five joints. Here every joint of the
// sculpt (hips, chest, neck, shoulders, elbows, thighs, knees, wrist) is led to a richer one, and eased into it.
// Only looks change: when a blow lands, how far a body walks and where it stands are decided in combat.js as before.
import * as THREE from 'three';
import { R } from '../engine/render.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// the joints: h = hips (y f: up and forward; x w z: turns), t chest, n neck, l r arms, el er elbows, wx wrist, L R thighs,
// kl kr knees, iy iz: the whole body's dip and tilt (the game's own)
const K = ['hy', 'hf', 'hx', 'hw', 'hz', 'tx', 'ty', 'tz', 'nx', 'ny', 'nz', 'lx', 'lz', 'rx', 'rz', 'el', 'er', 'wx', 'Lx', 'Rx', 'kl', 'kr', 'iy', 'iz'];
const T = Object.fromEntries(K.map(k => [k, 0])); // the pose being worked out (one at a time)

// a leg of two bones: the foot f in front of the hip and h below it gives the thigh and the knee
const leg = [0, 0];
function reach(th, sh, f, h) {
  const m = (th + sh) * 0.998, d = Math.min(m, Math.hypot(f, h)), k = Math.acos(clamp((d * d - th * th - sh * sh) / (2 * th * sh), -1, 1));
  leg[0] = Math.atan2(-f, h) - Math.atan2(sh * Math.sin(k), th + sh * Math.cos(k)); leg[1] = k;
}
// both feet: f forward of the body's middle, y off the ground (T.hy and T.hf already say where the hips are)
function feet(sp, fL, yL, fR, yR) {
  const q = sp.stride || 1; fL *= q; fR *= q; yL *= q; yR *= q; if (q < 1) T.hy *= 0.3 + 0.7 * q; // a long robe lets it take short steps only, and hides the knees
  const h = (sp.th + sp.sh) * 0.996 + T.hy;
  reach(sp.th, sp.sh, fL - T.hf, h - yL); T.Lx = leg[0] - T.hx; T.kl = leg[1];
  reach(sp.th, sp.sh, fR - T.hf, h - yR); T.Rx = leg[0] - T.hx; T.kr = leg[1];
}

// ---------- walking: the feet stay where they are put, whatever the body's pace ----------
function walk(b, dt, S) {
  const sp = b.sp25, k = b.fitK ||= b.fit.scale.y * b.inner.scale.y, v = S.v / k; // the body's own pace, in its own size
  const A = clamp(0.22 + v * 0.1, 0.24, 0.46), D = clamp(0.66 - v * 0.03, 0.54, 0.66), L = sp.th + sp.sh, heavy = clamp((b.o.bulk || 1) - 0.8, 0, 0.8);
  S.u = (S.u + v * dt * D / (2 * A * (sp.stride || 1))) % 1;
  const a = S.u * Math.PI * 2, s = Math.cos(a - 0.35), c2 = Math.cos(a * 2 - 0.5);
  T.hy = -0.012 - (L - Math.sqrt(L * L - A * A)) * (0.62 + 0.38 * Math.cos(a * 2)) * (1 + heavy * 0.35); T.hf = 0.03; // highest over the standing leg, lowest between two steps
  T.hx = 0.05; T.hw = s * 0.13; T.hz = Math.sin(a) * (0.05 + heavy * 0.05);
  const at = (u) => (u < D ? A * (1 - 2 * u / D) : -A + 2 * A * smooth((u - D) / (1 - D))), up = (u) => (u < D ? 0 : (0.1 + v * 0.018) * Math.sin(Math.PI * Math.pow((u - D) / (1 - D), 0.8)));
  const u2 = (S.u + 0.5) % 1; feet(sp, at(S.u), up(S.u), at(u2), up(u2));
  T.tx = (b.o.hunch ? 0.42 : 0.1) + v * 0.018 + c2 * 0.03; T.ty = -s * 0.24; T.tz = -T.hz * 1.1;
  T.nx = -T.tx * 0.55 - c2 * 0.03; T.ny = s * 0.1; T.nz = -T.hz * 0.4;
  T.lx = s * 0.52 + 0.02; T.el = -0.45 - Math.max(0, -s) * 0.45; T.lz = -0.1;   // the free arm swings against the legs
  T.rx = -s * 0.2 - 0.28; T.er = -0.8 + s * 0.14; T.rz = 0.12; T.wx = 0.35;     // the armed one carries the weight of the weapon
  if (b.weapon25 === 'bow') { T.rx = -s * 0.5; T.er = -0.5; T.lx = -0.35 + s * 0.12; T.el = -0.7; }
  T.iy = T.iz = 0;
}
// running for its life (coward.js): both hands over the head, the back bent
function flee(S) { const s = Math.sin(S.u * Math.PI * 4); T.tx = 0.38; T.nx = -0.35; T.lx = -2.5 + s * 0.22; T.el = -1.1; T.lz = -0.35; T.rx = -2.5 - s * 0.22; T.er = -1.1; T.rz = 0.35; T.wx = 0; }
function stand(b, S) {
  const t = S.t * 1.7 + S.seed, br = Math.sin(t), sh = Math.sin(t * 0.37);
  T.hy = -0.04 + br * 0.005; T.hf = sh * 0.03; T.hw = 0.24; T.hz = sh * 0.03; T.hx = 0.03;
  feet(b.sp25, 0.17, 0, -0.17, 0);
  T.tx = (b.o.hunch ? 0.45 : 0.1) + br * 0.025; T.ty = 0.06; T.tz = -sh * 0.03; T.nx = -T.tx * 0.6; T.ny = -0.24 + Math.sin(t * 0.23) * 0.08; T.nz = 0;
  T.lx = -0.42 + br * 0.03; T.el = -1.0; T.lz = -0.14; T.rx = -0.48 + br * 0.035; T.er = -0.95; T.rz = 0.16; T.wx = 0.3;
  T.iy = T.iz = 0;
}

// ---------- a swing with the whole body behind it: t 0..1, the blow lands at 0.55 (as in combat.js) ----------
const POSE = {
  ready: { hy: -0.07, hw: 0.2, hx: 0.03, tx: 0.1, ty: 0.05, nx: -0.05, ny: -0.2, lx: -0.5, el: -1.0, lz: -0.14, rx: -0.55, er: -1.1, rz: 0.16, fL: 0.18, fR: -0.18 },
  // overhead, across the body
  chopUp: { hy: -0.1, hf: -0.1, hw: 0.5, hx: -0.04, tx: -0.2, ty: 0.65, tz: 0.12, nx: 0.12, ny: -0.75, lx: -1.25, el: -0.5, lz: 0.1, rx: -2.75, er: -1.35, rz: 0.35, wx: -0.5, fL: 0.24, fR: -0.24 },
  chopHit: { hy: -0.17, hf: 0.13, hw: -0.22, hx: 0.12, tx: 0.34, ty: -0.38, tz: -0.06, nx: -0.3, ny: 0.35, lx: 0.35, el: -0.9, lz: -0.3, rx: -1.45, er: -0.12, rz: 0.02, wx: 0.5, fL: 0.4, fR: -0.26 },
  chopEnd: { hy: -0.2, hf: 0.16, hw: -0.34, hx: 0.16, tx: 0.55, ty: -0.75, tz: -0.08, nx: -0.4, ny: 0.55, lx: 0.6, el: -0.8, lz: -0.35, rx: -0.45, er: -0.2, rz: -0.45, wx: 0.75, fL: 0.4, fR: -0.26 },
  // flat, from the side
  cutUp: { hy: -0.12, hf: -0.09, hw: 0.6, tx: 0.02, ty: 0.95, tz: -0.08, ny: -0.95, lx: -1.0, el: -1.1, lz: 0.2, rx: -1.25, er: -1.5, rz: 1.25, wx: -0.2, fL: 0.22, fR: -0.24 },
  cutHit: { hy: -0.17, hf: 0.12, hw: -0.25, hx: 0.06, tx: 0.2, ty: -0.3, tz: 0.05, nx: -0.1, ny: 0.2, lx: 0.4, el: -1.0, lz: -0.4, rx: -1.5, er: -0.1, rz: 0.12, wx: 0.45, fL: 0.4, fR: -0.26 },
  // both hands, from over the head (blow: 'rake' in js/game/data.js: claws, chains and stone fists)
  rakeUp: { hy: -0.09, hf: -0.1, hw: 0.1, hx: -0.05, tx: -0.24, nx: 0.1, ny: -0.1, lx: -2.35, el: -1.0, lz: -0.4, rx: -2.5, er: -1.05, rz: 0.4, wx: -0.3, fL: 0.24, fR: -0.24 },
  rakeHit: { hy: -0.17, hf: 0.14, hx: 0.12, tx: 0.38, nx: -0.32, lx: -1.25, el: -0.25, lz: 0.05, rx: -1.35, er: -0.15, rz: 0.02, wx: 0.45, fL: 0.4, fR: -0.26 },
  rakeEnd: { hy: -0.22, hf: 0.17, hx: 0.17, tx: 0.62, nx: -0.45, lx: -0.25, el: -0.45, lz: 0.22, rx: -0.3, er: -0.3, rz: -0.2, wx: 0.6, fL: 0.4, fR: -0.26 },
  cutEnd: { hy: -0.17, hf: 0.13, hw: -0.4, hx: 0.08, tx: 0.24, ty: -1.0, tz: 0.08, nx: -0.12, ny: 0.75, lx: 0.65, el: -0.9, lz: -0.45, rx: -1.35, er: -0.35, rz: -0.75, wx: 0.6, fL: 0.4, fR: -0.26 },
};
// every kind of foe has a blow of its own (blow in js/game/data.js): drawn back, at the blow, and after it. Two rows: one and then the other.
// Only how it looks: all of them land at the same moment. A foe that holds a weapon also swings it the common way, every third time
const STEP = { hy: -0.16, hf: 0.14, hx: 0.08, fL: 0.42, fR: -0.28 }, BACK = { hy: -0.09, hf: -0.1, fL: 0.24, fR: -0.26 };
const BLOW = {
  chain: [[{ ...BACK, hw: 0.5, ty: 0.9, ny: -0.8, lx: -1.3, el: -0.5, lz: 0.5, rx: -1.2, er: -0.3, rz: 1.2 }, { ...STEP, hw: -0.2, tx: 0.2, ty: -0.3, ny: 0.2, lx: -1.4, el: -0.2, lz: -0.1, rx: -1.5, er: -0.05, rz: 0.1 }, { ...STEP, hw: -0.4, tx: 0.25, ty: -1.1, ny: 0.8, lx: -1.2, el: -0.5, lz: -0.9, rx: -1.3, er: -0.3, rz: -0.6 }],
    [{ ...BACK, tx: -0.24, lx: -2.5, el: -0.6, lz: -0.1, rx: -2.6, er: -0.6, rz: 0.1 }, { ...STEP, tx: 0.45, nx: -0.35, lx: -1.1, el: -0.1, rx: -1.15, er: -0.1 }, { ...STEP, hy: -0.24, tx: 0.7, nx: -0.45, lx: -0.5, el: -0.2, rx: -0.5, er: -0.2 }]],
  thrust: [[{ ...BACK, hw: 0.5, tx: 0.1, ty: 0.75, ny: -0.7, lx: -1.3, el: -0.3, lz: 0.05, rx: 0.75, er: -1.9, rz: 0.2, wx: 1.1 }, { ...STEP, hf: 0.22, hw: -0.2, tx: 0.3, ty: -0.55, nx: -0.25, ny: 0.5, lx: 0.4, el: -0.9, lz: -0.3, rx: -1.45, er: -0.03, wx: 1.35 }, { ...STEP, hf: 0.16, hw: -0.1, tx: 0.24, ty: -0.35, ny: 0.3, lx: 0.2, el: -0.9, lz: -0.3, rx: -1.3, er: -0.35, wx: 1.3 }]],
  whip: [[{ ...BACK, ty: 0.7, ny: -0.5, nx: -0.15, lx: -0.6, el: -0.5, lz: -0.5, rx: -1.9, er: -0.9, rz: 1.5 }, { ...STEP, tx: 0.2, ty: -0.5, ny: 0.4, lx: 0.5, el: -0.3, lz: -0.9, rx: -1.6, er: 0, rz: -0.1 }, { ...STEP, tx: 0.25, ty: -0.95, ny: 0.7, lx: 0.5, el: -0.3, lz: -1.1, rx: -1.3, er: -0.5, rz: -0.9 }],
    [{ ...BACK, ty: -0.7, ny: 0.5, nx: -0.15, rx: -0.6, er: -0.5, rz: 0.5, lx: -1.9, el: -0.9, lz: -1.5 }, { ...STEP, tx: 0.2, ty: 0.5, ny: -0.4, rx: 0.5, er: -0.3, rz: 0.9, lx: -1.6, el: 0, lz: 0.1 }, { ...STEP, tx: 0.25, ty: 0.95, ny: -0.7, rx: 0.5, er: -0.3, rz: 1.1, lx: -1.3, el: -0.5, lz: 0.9 }]],
  heave: [[{ ...BACK, hy: -0.28, hw: 0.45, tx: 0.45, ty: 0.7, nx: -0.4, ny: -0.5, lx: -0.5, el: -0.9, lz: 0.2, rx: 1.0, er: -0.15, rz: 0.35 }, { ...STEP, hy: -0.06, hw: -0.25, tx: -0.05, ty: -0.45, ny: 0.35, lx: 0.5, el: -0.8, lz: -0.4, rx: -1.7, er: -0.2, rz: 0.05 }, { ...STEP, hy: 0, hw: -0.35, tx: -0.25, ty: -0.7, nx: -0.1, ny: 0.5, lx: 0.6, el: -0.8, lz: -0.4, rx: -2.7, er: -0.4, rz: -0.1 }]],
  pinch: [[{ ...BACK, hy: -0.16, tx: -0.1, nx: -0.05, lx: -1.5, el: -0.35, lz: -1.25, rx: -1.5, er: -0.35, rz: 1.25 }, { ...STEP, tx: 0.3, nx: -0.25, lx: -1.5, el: -0.35, lz: 0.3, rx: -1.5, er: -0.35, rz: -0.3 }, { ...STEP, tx: 0.42, nx: -0.3, lx: -1.25, el: -0.9, lz: 0.4, rx: -1.25, er: -0.9, rz: -0.4 }]],
  wheel: [[{ ...BACK, hw: -0.5, tx: 0.05, ty: -0.8, ny: 0.7, rx: -0.9, er: -1.1, rz: 0.2, lx: 0.9, el: -1.3, lz: -0.3 }, { ...STEP, hf: 0.2, hw: 0.3, tx: 0.22, ty: 0.55, ny: -0.45, rx: 0.3, er: -1.2, rz: 0.3, lx: -1.55, el: -0.05 }, { ...STEP, hw: 0.45, tx: 0.2, ty: 0.95, ny: -0.7, rx: 0.4, er: -1.2, rz: 0.3, lx: -1.7, el: -0.3, lz: 0.5 }]],
  butt: [[{ ...BACK, hf: -0.16, hx: -0.1, tx: -0.45, nx: -0.3, lx: 0.5, el: -0.8, lz: -0.6, rx: 0.5, er: -0.8, rz: 0.6 }, { ...STEP, hf: 0.26, hx: 0.25, tx: 0.55, nx: 0.25, lx: 0.9, el: -0.5, lz: -0.6, rx: 0.9, er: -0.5, rz: 0.6 }, { ...STEP, hy: -0.22, hf: 0.2, hx: 0.25, tx: 0.75, nx: 0.3, lx: 0.5, el: -0.6, lz: -0.5, rx: 0.5, er: -0.6, rz: 0.5 }]],
  gnash: [[{ ...BACK, hy: -0.14, tx: -0.12, nx: -0.45, lx: -1.5, el: -0.9, lz: -0.55, rx: -1.5, er: -0.9, rz: 0.55 }, { ...STEP, hf: 0.24, hx: 0.16, tx: 0.55, nx: -0.55, lx: -1.5, el: -0.5, lz: 0.05, rx: -1.5, er: -0.5, rz: -0.05 }, { ...STEP, hf: 0.16, hx: 0.1, tx: 0.3, nx: 0.35, ny: 0.5, lx: -1.0, el: -1.5, lz: 0.1, rx: -1.0, er: -1.5, rz: -0.1 }]], // it takes hold, and tears with its teeth
  scythe: [[{ ...BACK, hy: -0.05, tx: -0.15, nx: 0.05, lx: -2.2, el: -2.0, lz: -0.3, rx: -2.2, er: -2.0, rz: 0.3 }, { ...STEP, tx: 0.35, nx: -0.3, lx: -1.5, el: 0, lz: 0.25, rx: -1.5, er: 0, rz: -0.25 }, { ...STEP, tx: 0.5, nx: -0.35, lx: -0.8, el: -0.1, lz: 0.5, rx: -0.8, er: -0.1, rz: -0.5 }],
    [{ ...BACK, tx: 0.1, ty: 0.8, ny: -0.7, lx: -1.2, el: -1.6, lz: 0.2, rx: -1.5, er: -1.9, rz: 1.3 }, { ...STEP, tx: 0.2, ty: -0.4, ny: 0.3, lx: 0.3, el: -1.5, lz: -0.4, rx: -1.55, er: 0, rz: 0 }, { ...STEP, tx: 0.2, ty: -0.9, ny: 0.7, lx: 0.5, el: -1.4, lz: -0.5, rx: -1.3, er: -0.2, rz: -0.8 }]],
  horn: [[{ ...BACK, hy: -0.28, hx: 0.2, tx: 0.75, nx: 0.3, lx: 0.4, el: -0.9, lz: -0.5, rx: 0.4, er: -0.9, rz: 0.5 }, { ...STEP, hf: 0.24, hy: -0.1, tx: 0.2, nx: -0.35, lx: 0.3, el: -0.9, lz: -0.7, rx: 0.3, er: -0.9, rz: 0.7 }, { ...STEP, hy: -0.02, hx: -0.1, tx: -0.35, nx: -0.55, lx: -0.5, el: -0.8, lz: -0.9, rx: -0.5, er: -0.8, rz: 0.9 }]], // head down, and a toss of the horn
  pair: [[{ ...BACK, hw: 0.4, tx: -0.2, ty: 0.5, ny: -0.5, lx: -1.0, el: -1.2, rx: -2.7, er: -1.2, rz: 0.3, wx: -0.4 }, { ...STEP, hw: -0.25, tx: 0.35, ty: -0.45, ny: 0.35, lx: 0.6, el: -1.5, lz: -0.3, rx: -1.3, er: -0.1, wx: 0.5 }, { ...STEP, hw: 0.35, tx: 0.3, ty: 0.6, ny: -0.45, lx: -1.6, el: -0.05, lz: 0.1, rx: 0.2, er: -0.9, rz: 0.3 }]], // one deacon, and then the other
  palm: [[{ ...BACK, hy: -0.03, hw: -0.3, tx: -0.14, ty: -0.5, nx: -0.15, ny: 0.45, lx: -2.3, el: -1.5, lz: -0.3, rx: -0.3, er: -0.8, rz: 0.5 }, { ...STEP, hy: -0.08, hw: 0.2, tx: 0.1, ty: 0.45, ny: -0.35, lx: -1.55, el: 0, lz: 0, rx: 0.3, er: -0.7, rz: 0.7 }, { ...STEP, hy: -0.08, hw: 0.2, tx: 0.12, ty: 0.5, ny: -0.4, lx: -1.35, el: -0.1, lz: 0.05, rx: 0.3, er: -0.7, rz: 0.7 }]], // a blessing, in the face
  clang: [[{ ...BACK, hf: -0.14, tx: -0.4, nx: -0.4, lx: -0.3, el: -1.6, lz: -0.5, rx: -0.3, er: -1.6, rz: 0.5 }, { ...STEP, hf: 0.22, hx: 0.15, tx: 0.65, nx: 0.45, lx: 0.6, el: -0.8, lz: -0.5, rx: 0.6, er: -0.8, rz: 0.5 }, { ...STEP, hf: 0.1, tx: 0.2, nx: -0.1, lx: 0.1, el: -1.1, lz: -0.4, rx: 0.1, er: -1.1, rz: 0.4 }]],
  great: [[{ ...BACK, hw: 0.7, tx: -0.05, ty: 1.15, ny: -1.0, lx: -1.5, el: -0.7, lz: 0.9, rx: -1.3, er: -1.0, rz: 1.2, wx: 0.3 }, { ...STEP, hw: -0.2, tx: 0.22, ty: -0.2, ny: 0.15, lx: -1.4, el: -0.5, lz: 0.3, rx: -1.45, er: -0.1, rz: 0.1, wx: 0.9 }, { ...STEP, hw: -0.5, tx: 0.28, ty: -1.25, ny: 0.95, lx: -1.0, el: -0.7, lz: -0.4, rx: -1.3, er: -0.25, rz: -0.8, wx: 0.9 }],
    [{ ...BACK, tx: -0.3, nx: 0.15, lx: -2.6, el: -0.9, lz: 0.25, rx: -2.8, er: -0.9, rz: 0.1, wx: -0.5 }, { ...STEP, hy: -0.22, tx: 0.45, nx: -0.35, lx: -1.25, el: -0.5, lz: 0.3, rx: -1.25, er: -0.1, wx: 0.6 }, { ...STEP, hy: -0.28, tx: 0.7, nx: -0.45, lx: -0.6, el: -0.5, lz: 0.3, rx: -0.5, er: -0.15, wx: 0.8 }]], // both hands on the hilt
  wing: [[{ ...BACK, hw: -0.7, ty: -1.2, ny: 1.0, lx: -0.6, el: -1.0, lz: -0.3, rx: -1.2, er: -0.9, rz: -0.5 }, { ...STEP, hw: 0.3, tx: 0.15, ty: 0.3, ny: -0.2, lx: -0.5, el: -0.6, lz: -1.0, rx: -1.5, er: -0.05, rz: 0.5, wx: 0.6 }, { ...STEP, hw: 0.8, tx: 0.1, ty: 1.3, ny: -1.0, lx: -0.4, el: -0.6, lz: -1.2, rx: -1.3, er: -0.05, rz: 1.3, wx: 0.6 }]], // it turns, and the whole wing comes round
  gate: [[{ ...BACK, hw: -0.55, ty: -0.9, ny: 0.8, lx: -0.9, el: -1.5, lz: -1.1, rx: -0.4, er: -1.1, rz: 0.3 }, { ...STEP, hf: 0.2, hw: 0.3, tx: 0.2, ty: 0.5, ny: -0.4, lx: -1.5, el: -0.7, lz: 0.15, rx: 0.2, er: -1.0, rz: 0.4 }, { ...STEP, hw: 0.5, tx: 0.24, ty: 1.0, ny: -0.8, lx: -1.5, el: -0.9, lz: 0.6, rx: 0.2, er: -1.0, rz: 0.4 }]],
};
function attack(b, t, S) {
  const own = BLOW[b.blow], row = own && !(b.weapon && S.swing % 3 === 2) ? own[S.swing % own.length] : null, cut = S.swing % 2 === 1, how = !cut && b.blow === 'rake' ? 'rake' : cut ? 'cut' : 'chop';
  const [up, hit, end] = row || [POSE[how + 'Up'], POSE[how + 'Hit'], POSE[how + 'End']];
  let p, q, k, hang = 0;
  if (t < 0.36) { p = POSE.ready; q = up; k = smooth(t / 0.36); }                              // the weight goes back
  else if (t < 0.46) { p = q = up; k = 0; hang = (t - 0.36) * 1.2; }                           // it hangs there a moment
  else if (t < 0.55) { p = up; q = hit; k = Math.pow((t - 0.46) / 0.09, 1.6); }                // and is let go, hips first
  else if (t < 0.7) { p = hit; q = end; k = 1 - Math.pow(1 - (t - 0.55) / 0.15, 2); }          // it carries on past the blow
  else { p = end; q = POSE.ready; k = smooth((t - 0.7) / 0.3); }
  for (const n of K) T[n] = mix(p[n] || 0, q[n] || 0, k);
  T.ty += hang; T.rx -= hang;
  feet(b.sp25, mix(p.fL, q.fL, k), t < 0.5 && t > 0.3 ? Math.sin((t - 0.3) / 0.2 * Math.PI) * 0.07 : 0, mix(p.fR, q.fR, k), 0); // the front foot steps into it
}

// ---------- the streak a blade leaves in the air ----------
const TIP = new Map(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
// the far end of the weapon in the hand's own axes, read off its shape
export function weaponTip(b) {
  if (TIP.has(b.weapon25)) return TIP.get(b.weapon25);
  const P = b.fused?.[0]?.parts.find(p => p.id === 'w:' + b.weapon25)?.geo.attributes.position; if (!P) return null;
  let m = 0, x = 0, y = 0, z = 0;
  for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), l = X * X + Y * Y + Z * Z; if (l > m) { m = l; x = X; y = Y; z = Z; } }
  const t = new THREE.Vector3(-z, y, x); TIP.set(b.weapon25, t); return t; // sculpt axes -> body axes
}
const TR = 22, SUB = 3, IDLE = [], LIFE = 0.17; // a few strips are enough: they are handed from swing to swing
class Streak {
  constructor() {
    const n = TR * SUB, g = new THREE.BufferGeometry(), idx = [];
    this.p = new Float32Array(n * 6); this.k = new Float32Array(n * 4); this.h = [];
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('k', new THREE.BufferAttribute(this.k, 2).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < n - 1; i++) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    g.setIndex(idx);
    Streak.mat ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(0xe9dcc0) } },
      vertexShader: 'attribute vec2 k; varying vec2 u; void main(){ u=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 c; varying vec2 u; float h(float x){return fract(sin(x*91.7)*43758.5);} float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
        void main(){ float streak=.45+.55*n(u.y*26.)*n(u.y*9.+3.); float edge=smoothstep(0.,.35,u.y)*(1.-smoothstep(.97,1.,u.y)*.4); float a=u.x*u.x*streak*edge*.6 + u.x*u.x*u.x*smoothstep(.86,.98,u.y)*.55; gl_FragColor=vec4(c*a,a); }` });
    this.mesh = new THREE.Mesh(g, Streak.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.raycast = () => {};
  }
  add(a, b) { this.h.unshift({ ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, t: 0 }); if (this.h.length > TR) this.h.pop(); }
  update(dt) {
    const H = this.h; for (const s of H) s.t += dt;
    while (H.length && H[H.length - 1].t > LIFE) H.pop();
    this.mesh.visible = H.length > 2; if (!this.mesh.visible) return H.length > 0;
    const cr = (a, b, c, d, k) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k), last = H.length - 1;
    for (let i = 0; i < TR * SUB; i++) { // a smooth line through the places the blade was in
      const f = Math.min(last - 0.001, i / SUB), j = Math.floor(f), k = f - j, A = H[Math.max(0, j - 1)], B = H[j], C = H[Math.min(last, j + 1)], D = H[Math.min(last, j + 2)], o = i * 6;
      this.p[o] = cr(A.ax, B.ax, C.ax, D.ax, k); this.p[o + 1] = cr(A.ay, B.ay, C.ay, D.ay, k); this.p[o + 2] = cr(A.az, B.az, C.az, D.az, k);
      this.p[o + 3] = cr(A.bx, B.bx, C.bx, D.bx, k); this.p[o + 4] = cr(A.by, B.by, C.by, D.by, k); this.p[o + 5] = cr(A.bz, B.bz, C.bz, D.bz, k);
      this.k[i * 4] = this.k[i * 4 + 2] = clamp(1 - mix(B.t, C.t, k) / LIFE, 0, 1); this.k[i * 4 + 1] = 0; this.k[i * 4 + 3] = 1;
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.k.needsUpdate = true;
    return true;
  }
}
function streak(b, dt, st, S) {
  if ((st.trail || st.mode === 'attack' && st.t > 0.45 && st.t < 0.7) && b.weapon && b.weapon25 && b.attached.armR) {
    const tip = weaponTip(b);
    if (tip) {
      if (!S.streak) { S.streak = IDLE.pop() || new Streak(); R.fx.add(S.streak.mesh); }
      b.root.updateMatrixWorld(true); const m = b.weapon.matrixWorld;
      S.streak.add(_a.copy(tip).multiplyScalar(0.42).applyMatrix4(m), _b.copy(tip).applyMatrix4(m));
    }
  }
  if (S.streak && !S.streak.update(dt)) dropStreak(b);
}
export const streakSample = () => { const s = new Streak(); IDLE.push(s); return s.mesh; }; // (js/engine/warm.js builds its program ahead of time)
export function dropStreak(b) { const s = b.motion?.streak; if (!s) return; s.mesh.removeFromParent(); s.h.length = 0; IDLE.push(s); b.motion.streak = null; }

// ---------- everything together, once a frame ----------
const SPRING = 105, DAMP = 11; // how a struck body swings back
export function livePose(b, dt, st) {
  const S = b.motion ||= { u: Math.random(), t: 0, seed: Math.random() * 9, v: 0, x: null, swing: 0, last: -1, cur: null, blend: 0, own: new Float32Array(10), q: 0, qv: 0, w: 0, wv: 0, turn: 1, streak: null };
  const L = b.legL.rotation, Rr = b.legR.rotation, aL = b.armL.rotation, aR = b.armR.rotation, tr = b.torso.rotation, o = S.own;
  // the game's own pose is eased from its last one, so its joints are put back first
  if (S.cur) { L.set(o[0], 0, o[1]); Rr.set(o[2], 0, o[3]); aL.set(o[4], 0, o[5]); aR.set(o[6], 0, o[7]); tr.set(o[8], 0, o[9]); }
  b.gamePose(dt, st);
  o[0] = L.x; o[1] = L.z; o[2] = Rr.x; o[3] = Rr.z; o[4] = aL.x; o[5] = aL.z; o[6] = aR.x; o[7] = aR.z; o[8] = tr.x; o[9] = tr.z;
  S.t += dt;
  const x = b.root.position.x; if (S.x == null) S.x = x;
  if (dt > 0) S.v += (Math.min(6, Math.abs(x - S.x) / dt) - S.v) * Math.min(1, dt * 12);
  S.x = x;
  // where the game wants every joint
  for (const n of K) T[n] = 0;
  T.lx = aL.x; T.lz = aL.z; T.rx = aR.x; T.rz = aR.z; T.tx = tr.x; T.tz = tr.z; T.Lx = L.x; T.Rx = Rr.x; T.el = T.er = -0.35; T.kl = T.kr = 0.08; T.iy = b.inner.position.y; T.iz = b.inner.rotation.z;
  const lx = T.lx, lz = T.lz; let rate = 0; // 0: just as the game has it, at once
  if (st.mode === 'walk' && S.v > 0.12) { walk(b, dt, S); if (st.panic) flee(S); rate = 16; }
  else if (st.mode === 'walk' || st.mode === 'idle') { stand(b, S); rate = 9; } // (held back on the spot, it stands)
  else if (st.mode === 'attack') { if (st.t < S.last) S.swing++; S.last = st.t; attack(b, st.t, S); rate = 60; }
  else if (st.mode === 'act') { const p = st.pose; for (const n of K) T[n] = p[n] || 0; feet(b.sp25, p.fL ?? 0.17, p.yL || 0, p.fR ?? -0.17, p.yR || 0); rate = st.rate || 12; } // a scene poses it by hand (js/battle/harvest.js)
  if (st.mode !== 'attack' && S.last >= 0) { S.swing++; S.last = -1; }
  const air = b.sp25.air; // it never touches the ground: the legs hang the way it was built to carry them [thigh, knee, thigh, knee, lean]
  if (air && rate) { const w = Math.sin(S.t * 2.1 + S.seed) * 0.07; T.hy = 0; T.hx = air[4]; T.Lx = air[0] + w; T.kl = air[1] - w; T.Rx = air[2] - w; T.kr = air[3] + w; }
  if (st.reach && st.mode !== 'grip') { T.lx = lx; T.lz = lz; T.el = -0.2; } // the off hand is busy with a gift
  if (!S.cur) S.cur = { ...T };
  if (rate) S.blend = 0.22; else if (S.blend > 0) { S.blend -= dt; rate = 18; } // out of our pose and into the game's
  const kb = rate ? 1 - Math.exp(-dt * rate) : 1, c = S.cur; for (const n of K) c[n] += (T[n] - c[n]) * kb;
  // a blow throws the body back: it bends at the waist, the head snaps, the knees give, and it swings back
  const h = Math.min(dt, 0.034); S.qv += (-S.q * SPRING - S.qv * DAMP) * h; S.q += S.qv * h; S.wv += (-S.w * SPRING - S.wv * DAMP) * h; S.w += S.wv * h;
  const q = S.q, w = S.w, qa = Math.min(1, Math.abs(q));
  b.hips.position.y = b.sp25.hipY + c.hy - qa * 0.07; b.hips.position.z = c.hf - q * 0.14; b.hips.rotation.set(c.hx - q * 0.12, c.hw + w * 0.3, c.hz);
  if (b.attached.torso) {
    tr.set(c.tx - q * 0.62, c.ty + w * 0.7, c.tz + w * 0.12);
    if (b.attached.head) b.head.rotation.set(c.nx - q * 0.55 + S.qv * 0.018, c.ny + w * 0.5, c.nz);
    if (b.attached.armL) { aL.set(c.lx - qa * 0.75, 0, c.lz - qa * 0.4); b.elL.rotation.x = c.el - qa * 0.5; }
    if (b.attached.armR) { aR.set(c.rx - qa * 0.4, 0, c.rz + qa * 0.5); b.elR.rotation.x = c.er - qa * 0.3; b.handR.rotation.x = c.wx; }
  }
  if (b.attached.legL) { L.set(c.Lx - qa * 0.2, 0, 0); b.knL.rotation.x = c.kl + qa * 0.42; }
  if (b.attached.legR) { Rr.set(c.Rx + q * 0.12, 0, 0); b.knR.rotation.x = c.kr + qa * 0.3; }
  b.inner.position.y = c.iy; b.inner.rotation.z = c.iz;
  if (b.inBattle) streak(b, dt, st, S);
}
// dirX: the way the blow went along the line of the fight, k: how hard, 0..1.5
export function recoil(b, dirX, k) {
  const S = b.motion; if (!S || b.rag) return;
  const front = Math.sign(dirX || 1) === -Math.sign(Math.sin(b.yaw.rotation.y)) ? 1 : -1; // struck from the front, or in the back
  S.turn = -S.turn; S.qv = clamp(S.qv + front * 21 * k, -30, 30); S.wv = clamp(S.wv + (S.turn * 5 + (Math.random() - 0.5) * 4) * k, -9, 9);
}
