// PARAXITICAL 2.5D prototype — the cast, sculpted in code.
// Every body is a rig of separate sculpted parts (pelvis, torso, head, upper arms, forearms with hands,
// thighs, shins with feet), so any part can be cut off: the cut shows a meat-and-bone cap.
// Characters face +x; +z is toward the camera.
import * as THREE from 'three';
import { Sculpt, vnoise } from './sdf.js';
import { partMesh, sculptMat } from './look.js';

const C = {
  skin: 0xb08a6c, skinPale: 0xa89a86, ghoul: 0x6b7a63, brute: 0x76806c,
  gamb: 0x4d4741, gamb2: 0x3b3632, red: 0x7c1d19, redDeep: 0x5a1412, gold: 0xb08a3a,
  mail: 0x5f6561, steel: 0x7a807c, steelDark: 0x454b48, leather: 0x4a3426, leatherDark: 0x2e211a,
  wood: 0x6b4a2e, bone: 0xd7ccb4, cloth: 0x3a3c3a, black: 0x1a1a1c, bronze: 0x7d5a2a, wax: 0xd9cfaa,
  meat: 0x8e1b1b, hair: 0x2a1f18, mud: 0x3a2e22, moss: 0x4f6a3a, stone: 0x6d726b,
};
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// ---------- the body plan ----------
// spec: proportions (metres at scale 1) and paint. dress(S, spec) adds clothes and armour to the part sculpts.
const BASE = {
  hipY: 0.94, th: 0.44, sh: 0.42, ua: 0.3, fa: 0.27, sw: 0.215, hw: 0.095,
  chest: [0.15, 0.17, 0.2], belly: [0.13, 0.15, 0.15], pelvis: [0.13, 0.11, 0.16], neck: 0.055,
  arm: [0.072, 0.056, 0.058, 0.043], leg: [0.092, 0.068, 0.066, 0.046], hand: 1, foot: 1,
  skin: C.skin, eyes: 0xffe9a8, res: 0.011,
};

function anatomy(sp) {
  const S = { pelvis: new Sculpt(), torso: new Sculpt(), head: new Sculpt(), uaN: new Sculpt(), uaF: new Sculpt(), faN: new Sculpt(), faF: new Sculpt(), thN: new Sculpt(), thF: new Sculpt(), shN: new Sculpt(), shF: new Sculpt() };
  const sk = sp.skin;
  // pelvis
  S.pelvis.add({ t: 'ell', at: [0, 0, 0], r: sp.pelvis, c: sk, pat: 'skin', k: 0.04 });
  // torso (origin at the top of the pelvis)
  S.torso.add({ t: 'ell', at: [0, 0.1, 0], r: sp.belly, c: sk, pat: 'skin', k: 0.05 })
    .add({ t: 'ell', at: [0.01, 0.3, 0], r: sp.chest, c: sk, pat: 'skin', k: 0.06 })
    .add({ t: 'sph', at: [-0.01, 0.4, sp.sw - 0.03], r: 0.08 * sp.arm[0] / 0.072, c: sk, pat: 'skin', k: 0.05 })
    .add({ t: 'sph', at: [-0.01, 0.4, -sp.sw + 0.03], r: 0.08 * sp.arm[0] / 0.072, c: sk, pat: 'skin', k: 0.05 })
    .add({ t: 'cap', a: [-0.02, 0.45, -0.12], b: [-0.02, 0.45, 0.12], r1: 0.055, c: sk, pat: 'skin', k: 0.05 })
    .add({ t: 'cap', a: [0.0, 0.42, 0], b: [0.03, 0.56, 0], r1: sp.neck, c: sk, pat: 'skin', k: 0.04 });
  // head (origin at the top of the neck)
  head(S.head, sp);
  // arms
  for (const [ua, fa, side] of [[S.uaN, S.faN, 1], [S.uaF, S.faF, -1]]) {
    ua.add({ t: 'cap', a: [0, 0, 0], b: [0, -sp.ua, 0], r1: sp.arm[0], r2: sp.arm[1], c: sk, pat: 'skin', k: 0.03 })
      .add({ t: 'ell', at: [0.01, -0.05, 0], r: [sp.arm[0] * 1.05, sp.arm[0] * 1.5, sp.arm[0] * 1.1], c: sk, pat: 'skin', k: 0.04 });
    fa.add({ t: 'cap', a: [0, 0, 0], b: [0, -sp.fa, 0], r1: sp.arm[2], r2: sp.arm[3], c: sk, pat: 'skin', k: 0.03 })
      .add({ t: 'ell', at: [0.012, -0.06, 0], r: [sp.arm[2] * 1.05, sp.arm[2] * 1.6, sp.arm[2] * 1.05], c: sk, pat: 'skin', k: 0.04 });
    fist(fa, sp, side);
  }
  // legs
  for (const [th, sh] of [[S.thN, S.shN], [S.thF, S.shF]]) {
    th.add({ t: 'cap', a: [0, 0, 0], b: [0, -sp.th, 0], r1: sp.leg[0], r2: sp.leg[1], c: sk, pat: 'skin', k: 0.03 })
      .add({ t: 'ell', at: [0.025, -0.15, 0], r: [sp.leg[0] * 0.9, sp.leg[0] * 1.8, sp.leg[0] * 0.95], c: sk, pat: 'skin', k: 0.05 });
    sh.add({ t: 'cap', a: [0, 0, 0], b: [0, -sp.sh, 0], r1: sp.leg[2], r2: sp.leg[3], c: sk, pat: 'skin', k: 0.03 })
      .add({ t: 'ell', at: [-0.025, -0.12, 0], r: [sp.leg[2] * 0.85, sp.leg[2] * 1.6, sp.leg[2] * 0.85], c: sk, pat: 'skin', k: 0.05 });
    boot(sh, sp, sk, 'skin');
  }
  return S;
}

function head(H, sp) {
  const sk = sp.skin, f = sp.face || {};
  const jaw = f.jaw ?? 1, nose = f.nose ?? 1;
  H.add({ t: 'ell', at: [-0.012, 0.135, 0], r: [0.112, 0.124, 0.098], c: sk, pat: 'skin', k: 0.04 })
    .add({ t: 'ell', at: [0.055, 0.095, 0], r: [0.07, 0.085, 0.082], c: sk, pat: 'skin', k: 0.045 })
    .add({ t: 'cap', a: [0.0, 0.06, 0], b: [0.085 * jaw, 0.018, 0], r1: 0.066 * jaw, r2: 0.04 * jaw, c: sk, pat: 'skin', k: 0.035 })
    .add({ t: 'sph', at: [0.075, 0.105, 0.056], r: 0.03, c: sk, pat: 'skin', k: 0.03 })
    .add({ t: 'sph', at: [0.075, 0.105, -0.056], r: 0.03, c: sk, pat: 'skin', k: 0.03 })
    .add({ t: 'cap', a: [0.098, 0.155, -0.058], b: [0.098, 0.155, 0.058], r1: 0.022 * (f.brow ?? 1), c: sk, pat: 'skin', k: 0.03 })
    .add({ t: 'cap', a: [0.112, 0.14, 0], b: [0.138 + 0.01 * nose, 0.092, 0], r1: 0.012, r2: 0.018 * nose, c: sk, pat: 'skin', k: 0.018 })
    .add({ t: 'sph', at: [0.128, 0.09, 0.014], r: 0.011, c: sk, pat: 'skin', k: 0.01 }).add({ t: 'sph', at: [0.128, 0.09, -0.014], r: 0.011, c: sk, pat: 'skin', k: 0.01 })
    .add({ t: 'ell', at: [-0.01, 0.118, 0.1], r: [0.028, 0.04, 0.014], c: sk, pat: 'skin', k: 0.015 })
    .add({ t: 'ell', at: [-0.01, 0.118, -0.1], r: [0.028, 0.04, 0.014], c: sk, pat: 'skin', k: 0.015 })
    .sub({ t: 'sph', at: [0.118, 0.124, 0.042], r: 0.023, c: lerpC(sk, 0x000000, 0.55), k: 0.016 })
    .sub({ t: 'sph', at: [0.118, 0.124, -0.042], r: 0.023, c: lerpC(sk, 0x000000, 0.55), k: 0.016 })
    .sub({ t: 'cap', a: [0.132, 0.046, -0.03], b: [0.132, 0.046, 0.03], r1: 0.0075, c: 0x2a0d0b, k: 0.01 });
}

function fist(F, sp, side) {
  const y = -sp.fa, s = sp.hand, c = sp.gloves ?? sp.skin, pat = sp.gloves ? 'metal' : 'skin';
  F.add({ t: 'box', at: [0.012, y - 0.055 * s, 0], h: [0.042 * s, 0.05 * s, 0.036 * s], r: 0.024 * s, c, pat, k: 0.03 })
    .add({ t: 'cap', a: [0.04 * s, y - 0.035 * s, -0.026 * s * side], b: [0.04 * s, y - 0.035 * s, 0.026 * s * side], r1: 0.021 * s, c, pat, k: 0.02 })
    .add({ t: 'cap', a: [0.025 * s, y - 0.02 * s, 0.032 * s * side], b: [0.05 * s, y - 0.06 * s, 0.036 * s * side], r1: 0.014 * s, c, pat, k: 0.015 });
}
function boot(Sh, sp, c, pat) {
  const y = -sp.sh, s = sp.foot;
  Sh.add({ t: 'box', at: [0.045 * s, y - 0.03, 0], h: [0.11 * s, 0.045, 0.052 * s], r: 0.036, c, pat, k: 0.04 })
    .add({ t: 'cap', a: [0, y + 0.06, 0], b: [0.0, y - 0.02, 0], r1: sp.leg[3] * 1.15, c, pat, k: 0.03 });
}

// ---------- clothes, armour ----------
const D = {
  // cover a whole part sculpt: same shapes, a little bigger, in another paint
  sleeve(P, sp, len, r, c, pat, from = 0) { P.cover({ c, pat, puff: Math.max(0.01, r - sp.arm[0] * 0.8) * 0.6, below: -from + 0.001 > 0 ? undefined : -from, above: -len }); },
  torsoCoat(S, sp, c, pat, puff = 0.02) {
    S.torso.cover({ c, pat, puff, below: 0.47 });
    S.pelvis.cover({ c, pat, puff });
  },
  skirt(S, sp, top, bottom, rTop, rBot, c, pat, rag = 0.04, k = 0.04) {
    S.pelvis.add({ t: 'cap', a: [0, top, 0], b: [0, bottom, 0], r1: rTop, r2: rBot, c, pat, k, ragged: [bottom + rBot * 0.25, rag, 18], rough: [0.006, 22] });
  },
  belt(S, sp, c = C.leather) {
    S.pelvis.add({ t: 'cyl', at: [0, 0.07, 0], r: sp.pelvis[2] + 0.03, h: 0.03, e: 0.012, c, pat: 'rope', k: 0.01, rot: [0, 0, 0] })
      .add({ t: 'box', at: [sp.pelvis[0] + 0.04, 0.07, 0], h: [0.012, 0.03, 0.035], r: 0.008, c: C.steel, pat: 'metal', k: 0.005 });
  },
  trousers(S, sp, c, pat = 'cloth') { for (const P of [S.thN, S.thF]) P.cover({ c, pat, puff: 0.012 }); for (const P of [S.shN, S.shF]) P.cover({ c, pat, puff: 0.01, above: -sp.sh + 0.1 }); },
  boots(S, sp, c = C.leatherDark) {
    for (const P of [S.shN, S.shF]) {
      const y = -sp.sh;
      P.add({ t: 'box', at: [0.048, y - 0.028, 0], h: [0.118, 0.05, 0.058], r: 0.04, c, pat: 'rope', k: 0.03 })
        .add({ t: 'cap', a: [0, y + 0.17, 0], b: [0.0, y - 0.02, 0], r1: sp.leg[3] * 1.35, r2: sp.leg[3] * 1.3, c, pat: 'none', k: 0.03 })
        .add({ t: 'tor', at: [0, y + 0.17, 0], R: sp.leg[3] * 1.32, r: 0.012, c: lerpC(c, 0x000000, 0.2), pat: 'none', k: 0.01 });
    }
  },
  kettleHelm(H) {
    H.add({ t: 'ell', at: [-0.005, 0.182, 0], r: [0.145, 0.115, 0.13], c: C.steel, pat: 'metal', k: 0.01, above: 0.168 })
      .add({ t: 'cyl', at: [0.0, 0.172, 0], r: 0.205, h: 0.007, e: 0.006, c: C.steelDark, pat: 'metal', k: 0.01, rot: [0, 0, -0.1] })
      .add({ t: 'cap', a: [-0.005, 0.3, 0], b: [-0.005, 0.27, 0], r1: 0.012, c: C.steelDark, pat: 'metal', k: 0.01 })
      // a strap under the chin
      .add({ t: 'tor', at: [0.04, 0.09, 0], R: 0.085, r: 0.006, c: C.leatherDark, pat: 'rope', k: 0.004, rot: [Math.PI / 2, 0, 0.4] });
  },
  greatHelm(H) {
    const st = 0x7c827e, dk = 0x3e4441;
    // a flat-topped great helm, tapering a little toward the top, with a riveted brow band and a cross of reinforcement
    H.add({ t: 'fn', bounds: [[-0.17, -0.06, -0.17], [0.17, 0.33, 0.17]], c: st, pat: 'metal', k: 0.01,
      f: (x, y, z) => { const t = Math.max(0, Math.min(1, (y + 0.03) / 0.33)); const r = 0.148 - 0.022 * t * t; const q = Math.hypot((x - 0.008) * 1.0, z * 1.05) - r; return Math.max(q, Math.abs(y - 0.13) - 0.165) * 0.9 - 0.004; } })
      .add({ t: 'ell', at: [0.008, 0.29, 0], r: [0.128, 0.035, 0.12], c: st, pat: 'metal', k: 0.025 })
      .add({ t: 'cyl', at: [0.008, 0.2, 0], r: 0.149, h: 0.016, e: 0.006, c: dk, pat: 'metal', k: 0.004 })
      .add({ t: 'cyl', at: [0.008, 0.11, 0], r: 0.152, h: 0.02, e: 0.006, c: dk, pat: 'metal', k: 0.004 })
      .add({ t: 'box', at: [0.15, 0.06, 0], h: [0.012, 0.13, 0.017], r: 0.008, c: C.gold, pat: 'metal', k: 0.006 })
      .sub({ t: 'box', at: [0.16, 0.155, 0], h: [0.05, 0.013, 0.12], r: 0.004, c: 0x020202, k: 0.003 })
      .sub({ t: 'box', at: [0.16, 0.155, 0], h: [0.05, 0.03, 0.008], r: 0.003, c: 0x020202, k: 0.002 });
    for (let i = 0; i < 10; i++) { const a = -0.9 + i * 0.2; H.add({ t: 'sph', at: [0.008 + Math.cos(a) * 0.152, 0.2, Math.sin(a) * 0.152], r: 0.008, c: C.gold, pat: 'metal', k: 0.003 }); }
    for (let i = 0; i < 8; i++) H.sub({ t: 'sph', at: [0.135, 0.04 + (i % 4) * 0.022, 0.05 + Math.floor(i / 4) * 0.024], r: 0.0065, c: 0x020202, k: 0.002 });
  },
  hood(H, c, open = 0.6) {
    H.add({ t: 'ell', at: [-0.02, 0.15, 0], r: [0.15, 0.16, 0.135], c, pat: 'cloth', k: 0.02, rough: [0.006, 18] })
      .add({ t: 'cap', a: [-0.12, 0.12, 0], b: [-0.17, 0.28, 0], r1: 0.06, r2: 0.01, c, pat: 'cloth', k: 0.06 })
      .sub({ t: 'ell', at: [0.16, 0.1, 0], r: [0.12, 0.14 * open + 0.02, 0.09], c: 0x050605, k: 0.02 });
  },
  hair(H, c, beard = true) {
    H.add({ t: 'ell', at: [-0.03, 0.17, 0], r: [0.112, 0.1, 0.104], c, pat: 'cloth', k: 0.02, rough: [0.008, 30], ragged: [0.125, 0.015, 30] });
    if (beard) H.add({ t: 'cap', a: [0.0, 0.06, 0], b: [0.092, 0.012, 0], r1: 0.074, r2: 0.05, c, pat: 'cloth', k: 0.02, rough: [0.007, 45], ragged: [-0.2, 0, 1], below: 0.075 })
      .add({ t: 'cap', a: [0.122, 0.062, -0.035], b: [0.122, 0.062, 0.035], r1: 0.011, c, pat: 'cloth', k: 0.01, rough: [0.004, 60] })
      .sub({ t: 'cap', a: [0.135, 0.046, -0.026], b: [0.135, 0.046, 0.026], r1: 0.008, c: 0x2a0d0b, k: 0.006 });
  },
  scar(H, x0, y0, y1) { H.paint({ t: 'cap', a: [x0, y0, 0.03], b: [x0 + 0.01, y1, 0.07], r1: 0.006, c: 0x5a1e18, pat: 'none' }); },
};

// ---------- weapons (origin at the grip; the blade points +x when held) ----------
function weapon(kind) {
  const W = new Sculpt();
  if (kind === 'sword' || kind === 'longsword' || kind === 'rustSword' || kind === 'bloodDrinker') {
    const L = kind === 'longsword' ? 0.95 : kind === 'bloodDrinker' ? 0.8 : 0.72, w = 0.03;
    // blade colour: clean steel, rust (pitted brown patches), or the Blood-Drinker's dark red with bright veins
    const blade = kind === 'rustSword' ? (x, y, z) => vnoise(x * 40, y * 90, z * 40) > 0.1 ? 0x6e4a32 : 0x7d7468
      : kind === 'bloodDrinker' ? (x, y, z) => Math.abs(y - 0.012 * Math.sin(x * 40)) < 0.004 || Math.abs(y + 0.014 * Math.sin(x * 33 + 1)) < 0.003 ? 0xc43a3a : 0x4a0c0e
      : C.steel;
    W.add({ t: 'fn', bounds: [[0.05, -0.05, -0.02], [0.12 + L, 0.05, 0.02]], c: blade, pat: 'metal', k: 0.002,
      f: (x, y, z) => { const t = Math.max(0, Math.min(1, (x - 0.1) / L)); const hw = w * (1 - Math.pow(t, 6)) + 0.002; return Math.max(Math.abs(y) - hw, Math.abs(z) - 0.006 * (1 - t * 0.6) - Math.max(0, 0.004 - Math.abs(y) * 0.3), x - 0.1 - L, 0.1 - x) * 0.8; } })
      .paint({ t: 'box', at: [0.1 + L * 0.42, 0, 0], h: [L * 0.4, 0.005, 0.02], c: kind === 'bloodDrinker' ? 0x2a0507 : C.steelDark, pat: 'metal' })
      .add({ t: 'box', at: [0.09, 0, 0], h: [0.016, kind === 'longsword' ? 0.14 : 0.11, 0.018], r: 0.01, c: kind === 'longsword' ? C.gold : kind === 'bloodDrinker' ? 0x2a1a14 : C.steelDark, pat: 'metal', k: 0.006 })
      .add({ t: 'cyl', at: [0.0, 0, 0], r: 0.019, h: 0.085, e: 0.006, c: C.leather, pat: 'rope', k: 0.006, rot: [0, 0, Math.PI / 2] })
      .add({ t: 'sph', at: [-0.1, 0, 0], r: 0.03, c: kind === 'longsword' ? C.gold : C.steelDark, pat: 'metal', k: 0.008 });
    if (kind === 'longsword') W.add({ t: 'cyl', at: [-0.02, 0, 0], r: 0.019, h: 0.05, e: 0.006, c: C.leather, pat: 'rope', k: 0.006, rot: [0, 0, Math.PI / 2] });
    if (kind === 'bloodDrinker') W.add({ t: 'sph', at: [0.09, 0, 0], r: 0.022, c: 0xc43a3a, pat: 'none', k: 0.004 });
  } else if (kind === 'cleaver') { // a butcher's cleaver: short haft, a heavy square blade
    W.add({ t: 'cyl', at: [0.12, 0, 0], r: 0.022, h: 0.17, e: 0.008, c: 0x3e2a1c, pat: 'wood', k: 0.01, rot: [0, 0, Math.PI / 2] })
      .add({ t: 'box', at: [0.44, -0.04, 0], h: [0.16, 0.1, 0.008], r: 0.004, c: (x, y) => y < -0.12 ? 0xc9c5ba : vnoise(x * 50, y * 50, 0) > 0.35 ? 0x6e4a32 : 0xa9a59a, pat: 'metal', k: 0.004 })
      .sub({ t: 'cyl', at: [0.55, 0.02, 0], r: 0.016, h: 0.03, e: 0.002, c: 0x1a1a1a, k: 0.002, rot: [Math.PI / 2, 0, 0] });
  } else if (kind === 'pike') { // a pilgrim's pike: long, a steel spike, a red tassel under the head
    W.add({ t: 'cyl', at: [0.6, 0, 0], r: 0.019, h: 1.05, e: 0.006, c: 0x4b3520, pat: 'wood', k: 0.01, rot: [0, 0, Math.PI / 2] })
      .add({ t: 'fn', bounds: [[1.66, -0.04, -0.04], [2.0, 0.04, 0.04]], c: 0xb8b4aa, pat: 'metal', k: 0.003,
        f: (x, y, z) => { const t = Math.max(0, Math.min(1, (x - 1.68) / 0.3)); const r = 0.03 * (1 - t) + 0.001; return Math.max(Math.hypot(y, z) - r, 1.68 - x, x - 1.98) * 0.85; } })
      .add({ t: 'cyl', at: [1.66, 0, 0], r: 0.026, h: 0.04, e: 0.006, c: C.steelDark, pat: 'metal', k: 0.005, rot: [0, 0, Math.PI / 2] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; W.add({ t: 'cap', a: [1.6, 0, 0], b: [1.5 - (i % 2) * 0.03, Math.cos(a) * 0.04 - 0.05, Math.sin(a) * 0.04], r1: 0.012, r2: 0.006, c: 0x7a1e1e, pat: 'cloth', k: 0.01 }); }
  } else if (kind === 'maul') {
    W.add({ t: 'cyl', at: [0.25, 0, 0], r: 0.024, h: 0.5, e: 0.01, c: C.wood, pat: 'wood', k: 0.01, rot: [0, 0, Math.PI / 2] })
      .add({ t: 'cyl', at: [-0.05, 0, 0], r: 0.028, h: 0.12, e: 0.01, c: C.leather, pat: 'rope', k: 0.01, rot: [0, 0, Math.PI / 2] })
      .add({ t: 'box', at: [0.78, 0, 0], h: [0.1, 0.13, 0.1], r: 0.025, c: C.steelDark, pat: 'metal', k: 0.01, rough: [0.006, 12] })
      .add({ t: 'cyl', at: [0.78, 0, 0], r: 0.115, h: 0.02, e: 0.008, c: C.steel, pat: 'metal', k: 0.01, rot: [0, 0, 0] })
      .add({ t: 'cyl', at: [0.78, 0.1, 0], r: 0.115, h: 0.015, e: 0.006, c: C.steel, pat: 'metal', k: 0.01 })
      .add({ t: 'cyl', at: [0.78, -0.1, 0], r: 0.115, h: 0.015, e: 0.006, c: C.steel, pat: 'metal', k: 0.01 });
  } else if (kind === 'censer') {
    W.add({ t: 'cyl', at: [0.25, 0, 0], r: 0.03, h: 0.42, e: 0.01, c: C.wood, pat: 'wood', k: 0.01, rot: [0, 0, Math.PI / 2] })
      .add({ t: 'ell', at: [0.75, 0, 0], r: [0.14, 0.12, 0.12], c: C.bronze, pat: 'metal', k: 0.02 })
      .add({ t: 'tor', at: [0.66, 0, 0], R: 0.1, r: 0.016, c: C.bronze, pat: 'metal', k: 0.01, rot: [0, 0, Math.PI / 2] });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; W.sub({ t: 'sph', at: [0.79, Math.cos(a) * 0.1, Math.sin(a) * 0.1], r: 0.02, c: 0x2a1a08, k: 0.006 }); }
  } else if (kind === 'axe') { // a woodsman's axe: ash haft, a bearded iron head
    W.add({ t: 'cyl', at: [0.28, 0, 0], r: 0.02, h: 0.4, e: 0.008, c: C.wood, pat: 'wood', k: 0.01, rot: [0, 0, Math.PI / 2] })
      .add({ t: 'cyl', at: [-0.04, 0, 0], r: 0.024, h: 0.07, e: 0.008, c: C.leather, pat: 'rope', k: 0.01, rot: [0, 0, Math.PI / 2] })
      // the bit faces -y: forward, toward the foe, when held (December 22: it was on the back of the haft)
      .add({ t: 'fn', bounds: [[0.52, -0.24, -0.02], [0.72, 0.02, 0.02]], c: (x, y) => y < -0.19 ? C.steel : C.steelDark, pat: 'metal', k: 0.004,
        f: (x, yy, z) => { const y = -yy; const t = Math.max(0, Math.min(1, (y - 0.0) / 0.22)); const hw = 0.035 + 0.06 * t * t; return Math.max(Math.abs(x - 0.6 - 0.015 * t) - hw, Math.abs(z) - 0.012 * (1 - t * 0.7), -y, y - 0.22) * 0.85; } });
  } else if (kind === 'spear') { // a long ash spear with a leaf blade
    W.add({ t: 'cyl', at: [0.45, 0, 0], r: 0.019, h: 0.85, e: 0.006, c: C.wood, pat: 'wood', k: 0.01, rot: [0, 0, Math.PI / 2] })
      .add({ t: 'fn', bounds: [[1.28, -0.05, -0.02], [1.6, 0.05, 0.02]], c: C.steel, pat: 'metal', k: 0.003,
        f: (x, y, z) => { const t = Math.max(0, Math.min(1, (x - 1.3) / 0.28)); const hw = 0.045 * Math.sin(Math.PI * Math.pow(t, 0.7)) + 0.001; return Math.max(Math.abs(y) - hw, Math.abs(z) - 0.008, 1.3 - x, x - 1.58) * 0.85; } })
      .add({ t: 'cyl', at: [1.29, 0, 0], r: 0.024, h: 0.035, e: 0.006, c: C.steelDark, pat: 'metal', k: 0.005, rot: [0, 0, Math.PI / 2] });
  } else if (kind === 'flail') { // a short haft, a chain, a spiked iron ball
    W.add({ t: 'cyl', at: [0.16, 0, 0], r: 0.022, h: 0.24, e: 0.008, c: C.wood, pat: 'wood', k: 0.01, rot: [0, 0, Math.PI / 2] });
    for (let i = 0; i < 4; i++) W.add({ t: 'tor', at: [0.43 + i * 0.045, -i * 0.02, 0], R: 0.022, r: 0.007, c: C.steelDark, pat: 'metal', k: 0.003, rot: [i % 2 ? Math.PI / 2 : 0, 0, 0] });
    W.add({ t: 'sph', at: [0.68, -0.1, 0], r: 0.085, c: C.steelDark, pat: 'metal', k: 0.01, rough: [0.004, 20] });
    for (let i = 0; i < 10; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + 0.5) / 10); const d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; W.add({ t: 'cap', a: [0.68 + d[0] * 0.07, -0.1 + d[1] * 0.07, d[2] * 0.07], b: [0.68 + d[0] * 0.13, -0.1 + d[1] * 0.13, d[2] * 0.13], r1: 0.016, r2: 0.002, c: C.steel, pat: 'metal', k: 0.004 }); }
  } else if (kind === 'staff') { // a gnarled staff, held mid-shaft
    W.add({ t: 'cap', a: [-0.75, 0, 0], b: [0.85, 0, 0], r1: 0.026, r2: 0.022, c: C.wood, pat: 'wood', k: 0.01, rough: [0.006, 18] })
      .add({ t: 'sph', at: [0.88, 0, 0], r: 0.05, c: C.wood, pat: 'wood', k: 0.02, rough: [0.01, 14] })
      .add({ t: 'cyl', at: [0, 0, 0], r: 0.03, h: 0.07, e: 0.008, c: C.leather, pat: 'rope', k: 0.01, rot: [0, 0, Math.PI / 2] });
  } else if (kind === 'bow') { // a war bow held at the grip: limbs up and down, the string toward the archer (-x)
    W.add({ t: 'fn', bounds: [[-0.16, -0.66, -0.03], [0.04, 0.66, 0.03]], c: (x, y) => Math.abs(y) < 0.07 ? C.leather : C.wood, pat: 'wood', k: 0.004,
      f: (x, y, z) => { const t = Math.min(1, Math.abs(y) / 0.62); const th = 0.022 - 0.013 * t; return Math.max(Math.abs(x + 0.13 * t * t) - th, Math.abs(z) - 0.014, Math.abs(y) - 0.62) * 0.8; } })
      .add({ t: 'cap', a: [-0.13, 0.61, 0], b: [-0.13, -0.61, 0], r1: 0.0055, c: 0xcfc2a0, pat: 'rope', k: 0.002 })
      .add({ t: 'cyl', at: [0.0, 0, 0], r: 0.026, h: 0.06, e: 0.006, c: C.leatherDark, pat: 'rope', k: 0.006 });
  } else if (kind === 'hook') { // a meat hook on a pole
    W.add({ t: 'cyl', at: [0.33, 0, 0], r: 0.021, h: 0.4, e: 0.008, c: C.wood, pat: 'wood', k: 0.01, rot: [0, 0, Math.PI / 2] });
    let prev = null;
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI / 2 - i / 14 * Math.PI * 1.55, p = [0.74 + Math.cos(a) * 0.12, -0.12 + Math.sin(a) * 0.12, 0];
      if (prev) W.add({ t: 'cap', a: prev, b: p, r1: 0.024 - i * 0.0012, r2: 0.023 - i * 0.0012, c: C.steelDark, pat: 'metal', k: 0.006 });
      prev = p;
    }
    W.add({ t: 'cap', a: prev, b: [prev[0] + 0.03, prev[1] + 0.06, 0], r1: 0.008, r2: 0.002, c: C.steel, pat: 'metal', k: 0.004 })
      .add({ t: 'cyl', at: [0.72, 0, 0], r: 0.03, h: 0.03, e: 0.006, c: C.steelDark, pat: 'metal', k: 0.006, rot: [0, 0, Math.PI / 2] });
  } else if (kind === 'shield') { // heater shield: face +z, held on the forearm
    W.add({ t: 'fn', bounds: [[-0.24, -0.3, -0.08], [0.24, 0.3, 0.08]], c: (x, y, z) => { const e = heater(x, y); return e > -0.025 ? C.steelDark : C.steel; }, pat: 'metal', k: 0.004,
      f: (x, y, z) => { const d2 = heater(x, y); const bz = z + 0.32 * x * x; return Math.max(d2, Math.abs(bz) - 0.012 + Math.min(0, d2) * 0.0) * 0.9; } })
      .add({ t: 'sph', at: [0, 0.06, 0.012], r: 0.035, c: C.steelDark, pat: 'metal', k: 0.01 });
  }
  return W;
}
function heater(x, y) { const R = 0.62; const c = Math.hypot(Math.abs(x) + (R - 0.21), y - 0.18) - R; return Math.max(Math.abs(x) - 0.21, y - 0.24, c); }

// ---------- the rig ----------
export class Rig {
  constructor(spec, dress, { weapon: wk, offhand } = {}) {
    const sp = this.sp = Object.assign({}, BASE, spec);
    const S = anatomy(sp);
    dress?.(S, sp);
    this.S = S;
    const res = sp.res;
    const M = (sc, r = res, thick = 0.011) => partMesh(sc.mesh(r), { thick });
    const root = this.root = new THREE.Group();
    const J = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    this.pelvis = J(root, 0, sp.hipY, 0); this.pelvis.add(M(S.pelvis));
    this.spine = J(this.pelvis, 0, 0.06, 0); this.spine.add(M(S.torso));
    this.neck = J(this.spine, 0.03, 0.55, 0); this.headMesh = M(S.head, Math.min(res, 0.008), 0.009); this.neck.add(this.headMesh);
    this.shN = J(this.spine, -0.01, 0.4, sp.sw); this.shF = J(this.spine, -0.01, 0.4, -sp.sw);
    this.uaN = this.shN; this.uaN.add(M(S.uaN)); this.uaF = this.shF; this.uaF.add(M(S.uaF));
    this.elN = J(this.shN, 0, -sp.ua, 0); this.elN.add(M(S.faN)); this.elF = J(this.shF, 0, -sp.ua, 0); this.elF.add(M(S.faF));
    this.hipN = J(this.pelvis, 0, -0.03, sp.hw); this.hipN.add(M(S.thN)); this.hipF = J(this.pelvis, 0, -0.03, -sp.hw); this.hipF.add(M(S.thF));
    this.knN = J(this.hipN, 0, -sp.th, 0); this.knN.add(M(S.shN)); this.knF = J(this.hipF, 0, -sp.th, 0); this.knF.add(M(S.shF));
    this.handN = J(this.elN, 0.012, -sp.fa - 0.055 * sp.hand, 0); this.handF = J(this.elF, 0.012, -sp.fa - 0.055 * sp.hand, 0);
    // glowing eyes
    const em = new THREE.MeshBasicMaterial({ color: sp.eyes, fog: true });
    const irisM = new THREE.MeshBasicMaterial({ color: 0x120c08, fog: true });
    this.eyes = [0.042, -0.042].map(z => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 12, 10), sp.eyeGlow ? em : new THREE.MeshToonMaterial({ color: 0xcfc6ac }));
      e.position.set(0.106, 0.124, z); this.neck.add(e);
      if (!sp.eyeGlow && sp.eyes) { const i = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 6), irisM); i.position.set(0.012, 0, 0); e.add(i); }
      return e;
    });
    if (sp.eyes === 0x000000) for (const e of this.eyes) e.visible = false;
    if (sp.eyeGlow) for (const e of this.eyes) { const s = glowSprite(sp.eyes, 0.09); e.add(s); }
    if (wk) { this.weapon = M(weapon(wk), 0.007, 0.008); this.handN.add(this.weapon); }
    if (offhand === 'shield') { this.offhand = M(weapon(offhand), 0.008, 0.009); this.offhand.position.set(0.03, -sp.fa * 0.55, -0.085); this.offhand.rotation.y = Math.PI; this.elF.add(this.offhand); }
    else if (offhand) { this.offhand = M(weapon(offhand), 0.008, 0.009); this.handF.add(this.offhand); }
    this.root.scale.setScalar(sp.scale ?? 1);
  }
  // sit the rig in a pose; values in radians. Angles about z swing a limb forward (+) or back (-).
  pose(p) {
    const r = (o, v) => { if (!v) return; o.rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); };
    r(this.pelvis, p.pelvis); r(this.spine, p.spine); r(this.neck, p.neck);
    r(this.shN, p.shN); r(this.shF, p.shF); r(this.elN, p.elN); r(this.elF, p.elF);
    r(this.hipN, p.hipN); r(this.hipF, p.hipF); r(this.knN, p.knN); r(this.knF, p.knF);
    r(this.handN, p.handN); r(this.handF, p.handF);
    if (p.drop != null) this.pelvis.position.y = this.sp.hipY - p.drop;
    // keep the feet on the ground
    this.root.updateMatrixWorld(true);
    return this;
  }
  // cut a part off: returns the cut-off group (moved to the world) and leaves a meat-and-bone cap
  sever(joint, scene) {
    const g = this[joint]; if (!g) return null;
    const world = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    g.updateMatrixWorld(true); g.matrixWorld.decompose(world, q, s);
    const parent = g.parent;
    const piece = new THREE.Group(); piece.position.copy(world); piece.quaternion.copy(q); piece.scale.copy(s);
    for (const c of [...g.children]) piece.add(c);
    scene.add(piece);
    const r = joint.startsWith('el') ? this.sp.arm[2] : joint.startsWith('kn') ? this.sp.leg[2] : joint === 'neck' ? this.sp.neck : this.sp.arm[0];
    // a cap on the body at the cut, and one on the piece
    const cap = stumpCap(r * 1.05);
    cap.position.copy(g.position); cap.rotation.copy(g.rotation); parent.add(cap);
    const cap2 = stumpCap(r * 1.05); cap2.rotation.x = Math.PI; piece.add(cap2);
    return piece;
  }
}

const CAPS = new Map();
export const addCap = (key, geo) => CAPS.set(key, geo); // baked ones (props.bin)
export function capGeo(r) {
  const key = r.toFixed(3);
  if (!CAPS.has(key)) { // sculpting one takes 15 to 40 ms, which froze the fight at the first cut limb: bake.mjs makes them all
    const S = new Sculpt()
      .add({ t: 'ell', at: [0, -0.01, 0], r: [r * 1.05, r * 0.45, r * 1.05], c: C.meat, pat: 'skin', k: 0.01, rough: [r * 0.12, 1 / r * 1.5] })
      .add({ t: 'cyl', at: [0.0, 0.005, 0.0], r: r * 0.3, h: r * 0.32, e: r * 0.12, c: C.bone, pat: 'none', k: 0.005 })
      .paint({ t: 'ell', at: [0, 0.01, 0], r: [r * 0.75, r * 0.5, r * 0.75], c: 0x5e0d0d, pat: 'skin' })
      .paint({ t: 'cyl', at: [0.0, 0.005, 0.0], r: r * 0.31, h: r * 0.4, c: C.bone, pat: 'none' });
    CAPS.set(key, S.mesh(Math.max(0.004, r / 10)));
  }
  return CAPS.get(key);
}
function stumpCap(r) { return partMesh(capGeo(r), { thick: 0.007 });
}

let GLOW_TEX = null;
export function glowSprite(color, size) {
  if (!GLOW_TEX) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); GLOW_TEX = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size);
  return s;
}

// ---------- the cast ----------
// each entry calls MAKE(spec, dress, opts): normally that builds a Rig, but defOf() captures the arguments instead,
// so the game can sculpt the same parts onto its own body rig (js/sculpt/dress25.js)
let MAKE = (spec, dress, opts) => new Rig(spec, dress, opts);
export function defOf(kind) {
  const prev = MAKE; let out = null;
  MAKE = (spec, dress, opts) => (out = { spec: Object.assign({}, BASE, spec), dress, opts: opts || {} });
  try { CAST[kind]?.(); } finally { MAKE = prev; }
  return out;
}
export { anatomy, weapon as sculptWeapon, stumpCap, C as PAINT, D as DRESS, lerpC, heater };
// for cast members defined in other files (js/sculpt/cast2.js)
export const make = (spec, dress, opts) => MAKE(spec, dress, opts);
export const CAST = {
  // the player's body in the game: a commoner in a linen shirt, braies and foot wraps. Every bought piece
  // (js/sculpt/gear25.js) is a separate shell over this, so any mix of gear shows.
  hostBase() {
    return MAKE({ skin: 0xa98a70, eyes: 0x9dff9d, eyeGlow: true, chest: [0.16, 0.18, 0.215], arm: [0.078, 0.06, 0.062, 0.046], face: { jaw: 1.1, brow: 1.2 } }, (S, sp) => {
      const linen = 0x9a8c74, braies = 0x5a5246;
      S.torso.cover({ c: linen, pat: 'cloth', puff: 0.012, below: 0.45 });
      S.pelvis.cover({ c: linen, pat: 'cloth', puff: 0.014 });
      D.skirt(S, sp, 0.02, -0.16, 0.16, 0.19, linen, 'cloth', 0.03, 0.03); // the shirt's tail
      for (const U of [S.uaN, S.uaF]) D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.012, linen, 'cloth');
      for (const F of [S.faN, S.faF]) F.cover({ c: linen, pat: 'cloth', puff: 0.01, above: -sp.fa * 0.35, ragged: [-sp.fa * 0.35, 0.02, 30] });
      for (const P of [S.thN, S.thF]) P.cover({ c: braies, pat: 'cloth', puff: 0.01 });
      for (const P of [S.shN, S.shF]) P.cover({ c: braies, pat: 'cloth', puff: 0.008, above: -sp.sh + 0.16 });
      // foot wraps: rags bound round the foot and ankle
      for (const P of [S.shN, S.shF]) { const y = -sp.sh; P.cover({ c: 0x6a5e4c, pat: 'rope', puff: 0.008, below: y + 0.16 }); for (let i = 0; i < 3; i++) P.add({ t: 'tor', at: [0.005, y + 0.05 + i * 0.04, 0], R: sp.leg[3] * 1.2, r: 0.007, c: 0x4a3f32, pat: 'rope', k: 0.004, rot: [0, 0, 0.25 * (i % 2 ? 1 : -1)] }); }
      D.belt(S, sp, C.leather);
      D.hair(S.head, C.hair, true); D.scar(S.head, 0.09, 0.2, 0.13);
    });
  },
  // the player's body: a broad guard, possessed (green eyes), mail under a dark surcoat
  host() {
    return MAKE({ skin: 0xa98a70, eyes: 0x9dff9d, eyeGlow: true, chest: [0.16, 0.18, 0.215], arm: [0.078, 0.06, 0.062, 0.046], face: { jaw: 1.1, brow: 1.2 } }, (S, sp) => {
      D.torsoCoat(S, sp, C.mail, 'mail', 0.018);
      D.sleeve(S.uaN, sp, sp.ua, sp.arm[0] + 0.016, C.mail, 'mail'); D.sleeve(S.uaF, sp, sp.ua, sp.arm[0] + 0.016, C.mail, 'mail');
      D.sleeve(S.faN, sp, sp.fa * 0.5, sp.arm[2] + 0.014, C.mail, 'mail'); D.sleeve(S.faF, sp, sp.fa * 0.5, sp.arm[2] + 0.014, C.mail, 'mail');
      // leather bracers
      for (const F of [S.faN, S.faF]) F.add({ t: 'cap', a: [0, -sp.fa * 0.45, 0], b: [0, -sp.fa + 0.01, 0], r1: sp.arm[2] + 0.014, r2: sp.arm[3] + 0.016, c: C.leather, pat: 'rope', k: 0.01 });
      // a dark teal surcoat, open at the sides, ragged
      S.torso.paint({ t: 'box', at: [0.12, 0.2, 0], h: [0.14, 0.32, 0.135], c: 0x23302c, pat: 'cloth' })
        .paint({ t: 'box', at: [-0.14, 0.2, 0], h: [0.12, 0.32, 0.135], c: 0x23302c, pat: 'cloth' });
      S.pelvis.add({ t: 'box', at: [0.13, -0.2, 0], h: [0.02, 0.24, 0.125], r: 0.015, c: 0x23302c, pat: 'cloth', k: 0.03, ragged: [-0.42, 0.04, 16], rot: [0, 0, 0.12] })
        .add({ t: 'box', at: [-0.13, -0.2, 0], h: [0.02, 0.24, 0.125], r: 0.015, c: 0x23302c, pat: 'cloth', k: 0.03, ragged: [-0.42, 0.04, 16], rot: [0, 0, -0.12] });
      D.skirt(S, sp, 0.0, -0.2, 0.17, 0.2, C.mail, 'mail', 0.0, 0.03);
      D.belt(S, sp);
      D.trousers(S, sp, 0x2e2a26); D.boots(S, sp);
      D.hair(S.head, 0x2b221b, false);
      D.scar(S.head, 0.09, 0.19, 0.08);
      // stubble
    }, { weapon: 'longsword' });
  },
  // Militia: kettle hat, quilted gambeson, red ragged tabard, short sword
  grunt() {
    return MAKE({ skin: C.skin, face: { nose: 1.1 } }, (S, sp) => {
      D.torsoCoat(S, sp, C.gamb, 'quilt', 0.028);
      for (const [U, F] of [[S.uaN, S.faN], [S.uaF, S.faF]]) { D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.024, C.gamb, 'quilt'); D.sleeve(F, sp, sp.fa - 0.02, sp.arm[2] + 0.02, C.gamb, 'quilt'); }
      S.torso.paint({ t: 'box', at: [0.13, 0.22, 0], h: [0.12, 0.32, 0.12], c: C.red, pat: 'cloth' })
        .paint({ t: 'box', at: [-0.15, 0.22, 0], h: [0.1, 0.32, 0.12], c: C.red, pat: 'cloth' });
      D.skirt(S, sp, 0.02, -0.26, 0.17, 0.215, C.gamb2, 'quilt', 0.02);
      S.pelvis.add({ t: 'box', at: [0.17, -0.2, 0], h: [0.018, 0.26, 0.11], r: 0.012, c: C.red, pat: 'cloth', k: 0.03, ragged: [-0.45, 0.06, 14], rot: [0, 0, 0.18] })
        .add({ t: 'box', at: [-0.17, -0.2, 0], h: [0.018, 0.26, 0.11], r: 0.012, c: C.red, pat: 'cloth', k: 0.03, ragged: [-0.45, 0.06, 14], rot: [0, 0, -0.18] });
      D.belt(S, sp); D.trousers(S, sp, 0x4a3a2c); D.boots(S, sp);
      D.hair(S.head, C.hair, true); D.kettleHelm(S.head);
    }, { weapon: 'sword' });
  },
  // Templar: great helm, mail, red surcoat with a gold cross, steel shield
  knight() {
    return MAKE({ skin: C.skin, scale: 1.12, chest: [0.16, 0.18, 0.21], gloves: C.steelDark, eyes: 0x000000 }, (S, sp) => {
      D.torsoCoat(S, sp, C.mail, 'mail', 0.02);
      for (const [U, F] of [[S.uaN, S.faN], [S.uaF, S.faF]]) { D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.018, C.mail, 'mail'); D.sleeve(F, sp, sp.fa - 0.02, sp.arm[2] + 0.016, C.mail, 'mail'); U.add({ t: 'ell', at: [0, -0.02, 0], r: [0.1, 0.07, 0.1], c: C.steel, pat: 'metal', k: 0.01, above: -0.04 }); }
      const cross = (x, y, z) => (Math.abs(z) < 0.028 && y > 0.06 && y < 0.42) || (Math.abs(y - 0.3) < 0.028 && Math.abs(z) < 0.1) ? C.gold : C.red;
      S.torso.cover({ c: (x, y, z) => x > 0.08 ? cross(x, y, z) : C.red, pat: 'cloth', puff: 0.032, below: 0.47, ragged: [0.0, 0, 1] });
      S.pelvis.add({ t: 'box', at: [0.14, -0.27, 0], h: [0.018, 0.34, 0.13], r: 0.012, c: C.red, pat: 'cloth', k: 0.03, ragged: [-0.58, 0.05, 12], rot: [0, 0, 0.14] })
        .add({ t: 'box', at: [-0.14, -0.27, 0], h: [0.018, 0.34, 0.13], r: 0.012, c: C.red, pat: 'cloth', k: 0.03, ragged: [-0.58, 0.05, 12], rot: [0, 0, -0.14] });
      D.skirt(S, sp, 0.0, -0.3, 0.16, 0.185, C.mail, 'mail', 0.0, 0.03);
      D.skirt(S, sp, 0.06, -0.5, 0.2, 0.25, C.red, 'cloth', 0.07, 0.03);
      S.pelvis.sub({ t: 'box', at: [0.25, -0.45, 0], h: [0.12, 0.2, 0.03], r: 0.01, k: 0.01 });
      D.belt(S, sp, C.leatherDark);
      for (const P of [S.thN, S.thF]) P.cover({ c: C.mail, pat: 'mail', puff: 0.014 });
      for (const P of [S.shN, S.shF]) P.cover({ c: C.mail, pat: 'mail', puff: 0.01 }).add({ t: 'cap', a: [0.02, 0.0, 0], b: [0.02, -sp.sh + 0.06, 0], r1: sp.leg[2] + 0.018, r2: sp.leg[3] + 0.016, c: C.steel, pat: 'metal', k: 0.02, ahead: -0.02 })
        .add({ t: 'sph', at: [0.04, 0.0, 0], r: 0.06, c: C.steel, pat: 'metal', k: 0.01 });
      D.boots(S, sp, C.steelDark);
      D.greatHelm(S.head);
    }, { weapon: 'sword', offhand: 'shield' });
  },
  // Ghoul: starved grey-green body, ribs, a skull face with too many teeth, long claws, a rag
  ghoul() {
    return MAKE({ skin: C.ghoul, scale: 0.92, eyes: 0xe8f0c8, eyeGlow: true, chest: [0.12, 0.15, 0.16], belly: [0.09, 0.12, 0.11], pelvis: [0.1, 0.09, 0.13],
      arm: [0.045, 0.034, 0.036, 0.027], leg: [0.06, 0.042, 0.042, 0.03], ua: 0.34, fa: 0.33, th: 0.46, sh: 0.45, neck: 0.04, face: { jaw: 1.25, nose: 0.6, brow: 1.5 } }, (S, sp) => {
      for (let i = 0; i < 4; i++) for (const zs of [1, -1]) S.torso.add({ t: 'cap', a: [0.06, 0.38 - i * 0.055, 0.02 * zs], b: [-0.03, 0.36 - i * 0.06, 0.15 * zs], r1: 0.017, c: C.ghoul, pat: 'skin', k: 0.02 });
      S.torso.sub({ t: 'ell', at: [0.12, 0.1, 0], r: [0.04, 0.08, 0.07], c: lerpC(C.ghoul, 0x000000, 0.3), k: 0.04 });
      for (let i = 0; i < 6; i++) S.torso.add({ t: 'sph', at: [-0.12, 0.08 + i * 0.065, 0], r: 0.022, c: C.ghoul, pat: 'skin', k: 0.02 });
      // skull face: sunken cheeks, open jaw with teeth
      S.head.sub({ t: 'sph', at: [0.08, 0.075, 0.075], r: 0.03, c: lerpC(C.ghoul, 0x000000, 0.35), k: 0.03 }).sub({ t: 'sph', at: [0.08, 0.075, -0.075], r: 0.03, c: lerpC(C.ghoul, 0x000000, 0.35), k: 0.03 })
        .sub({ t: 'ell', at: [0.13, 0.04, 0], r: [0.05, 0.022, 0.05], c: 0x1a0606, k: 0.01 });
      for (let i = 0; i < 7; i++) { const z = -0.042 + i * 0.014; S.head.add({ t: 'cap', a: [0.13 - Math.abs(z) * 0.5, 0.062, z], b: [0.135 - Math.abs(z) * 0.5, 0.038, z], r1: 0.005, r2: 0.002, c: C.bone, pat: 'none', k: 0.002 }).add({ t: 'cap', a: [0.13 - Math.abs(z) * 0.5, 0.018, z], b: [0.135 - Math.abs(z) * 0.5, 0.04, z], r1: 0.005, r2: 0.002, c: C.bone, pat: 'none', k: 0.002 }); }
      for (const zs of [1, -1]) S.head.add({ t: 'cap', a: [-0.01, 0.13, 0.095 * zs], b: [-0.07, 0.2, 0.13 * zs], r1: 0.02, r2: 0.004, c: C.ghoul, pat: 'skin', k: 0.02 });
      // claws instead of fists
      for (const [F, side] of [[S.faN, 1], [S.faF, -1]]) for (let i = 0; i < 4; i++) { const z = (-0.024 + i * 0.016) * side; F.add({ t: 'cap', a: [0.01, -sp.fa - 0.06, z], b: [0.07, -sp.fa - 0.15, z * 1.4], r1: 0.009, r2: 0.003, c: lerpC(C.ghoul, C.bone, 0.3), pat: 'none', k: 0.01 }); }
      D.skirt(S, sp, 0.03, -0.2, 0.12, 0.15, C.redDeep, 'cloth', 0.08);
      S.torso.add({ t: 'cap', a: [-0.1, 0.42, 0.12], b: [0.08, 0.05, -0.1], r1: 0.03, c: C.redDeep, pat: 'cloth', k: 0.02, rough: [0.01, 20] });
    });
  },
  // Brute: a giant in a black hood, stitched pale skin, chains across the chest, a maul
  brute() {
    return MAKE({ skin: C.brute, scale: 1.3, eyes: 0xff4a3a, eyeGlow: true, chest: [0.2, 0.22, 0.27], belly: [0.19, 0.19, 0.22], pelvis: [0.15, 0.12, 0.2], sw: 0.29, hw: 0.12,
      arm: [0.105, 0.085, 0.085, 0.065], leg: [0.11, 0.085, 0.085, 0.06], ua: 0.32, fa: 0.3, neck: 0.08, hand: 1.4, foot: 1.2, hipY: 0.92 }, (S, sp) => {
      // stitches
      const stitch = (P, a, b) => P.paint({ t: 'cap', a, b, r1: 0.008, c: 0x2a1810, pat: 'none' });
      stitch(S.torso, [0.2, 0.18, 0.05], [0.14, 0.38, 0.18]); stitch(S.uaN, [0.08, -0.05, 0.05], [0.07, -0.22, 0.09]); stitch(S.torso, [0.16, 0.1, -0.1], [0.19, 0.25, -0.04]);
      // chains across the chest
      for (let i = 0; i < 11; i++) { const t = i / 10; S.torso.add({ t: 'tor', at: [0.2 - Math.abs(t - 0.5) * 0.12, 0.48 - t * 0.42, -0.24 + t * 0.48], R: 0.028, r: 0.009, c: C.steelDark, pat: 'metal', k: 0.004, rot: [i % 2 ? Math.PI / 2 : 0, 0.6, 0.9] }); }
      // leather apron and belt
      S.pelvis.add({ t: 'box', at: [0.17, -0.22, 0], h: [0.02, 0.3, 0.17], r: 0.015, c: C.leather, pat: 'rope', k: 0.03, ragged: [-0.5, 0.05, 10], rot: [0, 0, 0.15] });
      D.skirt(S, sp, 0.03, -0.18, 0.2, 0.24, C.leatherDark, 'cloth', 0.05);
      D.belt(S, sp, C.leatherDark);
      D.trousers(S, sp, 0x2a2622); D.boots(S, sp);
      D.hood(S.head, C.black, 0.45);
      S.torso.add({ t: 'ell', at: [-0.02, 0.52, 0], r: [0.17, 0.08, 0.24], c: C.black, pat: 'cloth', k: 0.05, rough: [0.01, 14] });
      // bracers
      for (const F of [S.faN, S.faF]) F.add({ t: 'cyl', at: [0, -sp.fa * 0.62, 0], r: sp.arm[2] + 0.02, h: 0.07, e: 0.015, c: C.leatherDark, pat: 'rope', k: 0.01 });
    }, { weapon: 'maul' });
  },
  // The Bell Abbot: a towering hooded abbot in a mitre, a huge bronze bell on its back, candles, a censer-mace
  bellAbbot() {
    return MAKE({ skin: 0x8a7a6a, scale: 2.0, eyes: 0xff3a2a, eyeGlow: true, chest: [0.17, 0.2, 0.24], sw: 0.25, res: 0.012, hand: 1.3 }, (S, sp) => {
      const robe = 0x3a1517, stole = (x, y, z) => (Math.abs(y - 0.25) < 0.02 && Math.abs(x - 0.16) < 0.03) || (Math.abs(x - 0.16) < 0.012 && Math.abs(y - 0.25) < 0.06) ? C.gold : 0x6e1a17;
      D.torsoCoat(S, sp, robe, 'cloth', 0.035);
      S.torso.paint({ t: 'box', at: [0.14, 0.2, 0.08], h: [0.1, 0.35, 0.05], c: stole, pat: 'cloth' }).paint({ t: 'box', at: [0.14, 0.2, -0.08], h: [0.1, 0.35, 0.05], c: stole, pat: 'cloth' });
      // the robe falls to the ground and hides the legs
      // the robe: a cone with deep vertical folds that open toward the hem
      S.pelvis.add({ t: 'fn', bounds: [[-0.55, -0.98, -0.55], [0.55, 0.12, 0.55]], c: robe, pat: 'cloth', k: 0.05, ragged: [-0.92, 0.08, 9],
        f: (x, y, z) => { const t = Math.max(0, Math.min(1, (0.05 - y) / 0.87)); const a = Math.atan2(z, x); const R = 0.2 + 0.22 * t + (0.012 + 0.035 * t) * Math.sin(a * 9 + t * 1.5); return Math.max((Math.hypot(x - 0.02 * t, z) - R) * 0.8, y - 0.08, -0.95 - y); } })
        .add({ t: 'box', at: [0.3, -0.45, 0.1], h: [0.02, 0.42, 0.05], r: 0.01, c: 0x6e1a17, pat: 'cloth', k: 0.03, ragged: [-0.88, 0.05, 12], rot: [0, 0, 0.3] })
        .add({ t: 'box', at: [0.3, -0.45, -0.1], h: [0.02, 0.42, 0.05], r: 0.01, c: 0x6e1a17, pat: 'cloth', k: 0.03, ragged: [-0.88, 0.05, 12], rot: [0, 0, 0.3] });
      for (const [U, F] of [[S.uaN, S.faN], [S.uaF, S.faF]]) { D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.04, robe, 'cloth'); F.add({ t: 'cap', a: [0, 0, 0], b: [0, -sp.fa + 0.02, 0], r1: sp.arm[2] + 0.04, r2: sp.arm[3] + 0.08, c: robe, pat: 'cloth', k: 0.03, ragged: [-sp.fa - 0.02, 0.03, 20] }); }
      // hood and mitre
      D.hood(S.head, robe, 0.7);
      S.head.add({ t: 'fn', bounds: [[-0.15, 0.2, -0.16], [0.15, 0.62, 0.16]], c: (x, y, z) => (Math.abs(z) < 0.018 && y > 0.3 && y < 0.52) || (Math.abs(y - 0.42) < 0.018 && Math.abs(z) < 0.07) ? C.red : 0xd8ccb0, pat: 'cloth', k: 0.02,
        f: (x, y, z) => { const t = Math.max(0, Math.min(1, (y - 0.24) / 0.34)); const w = 0.13 * (1 - t * t * 0.85); return Math.max(Math.abs(z) - w, Math.abs(x + 0.01) - 0.09 * (1 - t * 0.7), 0.24 - y, y - 0.58 - 0.0) * 0.8; } });
      // the bell on its back, hanging from a yoke
      // a real bell profile: domed crown, a slim waist, a flared lip
      const bellR = (y) => { const t = Math.max(0, Math.min(1, (0.6 - y) / 0.48)); return 0.11 + 0.05 * t + 0.13 * Math.pow(t, 3.2); };
      S.torso.add({ t: 'fn', bounds: [[-0.6, 0.08, -0.33], [0.06, 0.68, 0.33]], pat: 'metal', k: 0.01,
        c: (x, y, z) => vnoise(x * 9, y * 34, z * 9) > 0.42 ? 0x4f7a66 : (vnoise(x * 30, y * 30, z * 30) > 0.5 ? 0x5e4420 : C.bronze),
        f: (x, y, z) => { const r = Math.hypot(x + 0.27, z); const side = (r - bellR(y)) * 0.85; const top = Math.hypot(r, Math.max(0, y - 0.6)) - 0.11; return Math.min(Math.max(side, 0.12 - y, y - 0.6), y > 0.6 ? top : 1e9); } })
        .sub({ t: 'cap', a: [-0.27, 0.48, 0], b: [-0.27, 0.05, 0], r1: 0.05, r2: 0.25, c: 0x1c1208, k: 0.01 })
        .add({ t: 'tor', at: [-0.27, 0.11, 0], R: 0.29, r: 0.025, c: C.bronze, pat: 'metal', k: 0.01 })
        .add({ t: 'cap', a: [-0.27, 0.72, -0.32], b: [-0.27, 0.72, 0.32], r1: 0.03, c: C.wood, pat: 'wood', k: 0.01 });
      for (let i = 0; i < 5; i++) for (const zs of [1, -1]) S.torso.add({ t: 'tor', at: [-0.24 + i * 0.012, 0.7 - i * 0.025, (0.24 - i * 0.035) * zs], R: 0.022, r: 0.007, c: C.steelDark, pat: 'metal', k: 0.003, rot: [i % 2 ? Math.PI / 2 : 0, 0, 0.5] });
      // candles on the shoulders, wax dripping
      for (const [x, z, h] of [[-0.02, 0.2, 0.1], [0.04, 0.24, 0.07], [-0.06, -0.2, 0.12], [0.02, -0.24, 0.08]]) {
        S.torso.add({ t: 'cyl', at: [x, 0.5 + h / 2, z], r: 0.022, h: h / 2, e: 0.008, c: C.wax, pat: 'none', k: 0.01 })
          .add({ t: 'cap', a: [x + 0.02, 0.5 + h, z], b: [x + 0.03, 0.44, z + 0.01], r1: 0.009, r2: 0.012, c: C.wax, pat: 'none', k: 0.01 });
      }
      for (const F of [S.faN, S.faF]) F.add({ t: 'tor', at: [0, -sp.fa * 0.3, 0], R: sp.arm[2] + 0.03, r: 0.012, c: C.steelDark, pat: 'metal', k: 0.01 });
    }, { weapon: 'censer', flames: [[-0.02, 0.63, 0.2], [0.04, 0.6, 0.24], [-0.06, 0.65, -0.2], [0.02, 0.61, -0.24]] });
  },
};
// flames for the abbot's candles (added after the rig is built)
export function abbotFlames(rig) {
  for (const [x, z, h] of [[-0.02, 0.2, 0.1], [0.04, 0.24, 0.07], [-0.06, -0.2, 0.12], [0.02, -0.24, 0.08]]) {
    const s = glowSprite(0xffc070, 0.09); s.position.set(x, 0.5 + h + 0.03, z); rig.spine.add(s);
    const s2 = glowSprite(0xff7a30, 0.16); s2.position.copy(s.position); rig.spine.add(s2);
  }
}

// ---------- props ----------
// the sculpts alone, for baking (js/sculpt/dress25.js propGeo)
export const PROP_SCULPTS = {
  rock(seed = 1, size = 0.5) {
    return new Sculpt().add({ t: 'ell', at: [0, size * 0.55, 0], r: [size * 1.1, size * 0.7, size * 0.9], c: (x, y, z) => (y > size * (0.85 + 0.25 * vnoise(x * 6 + seed, 0, z * 6)) ? C.moss : C.stone), pat: 'stone', k: 0.05, rough: [size * 0.16, 2.2 / size + seed * 0.1] })
      .add({ t: 'ell', at: [size * 0.5, size * 0.35, size * 0.2], r: [size * 0.55, size * 0.45, size * 0.5], c: C.stone, pat: 'stone', k: 0.08, rough: [size * 0.1, 3 / size] })
      .add({ t: 'ell', at: [-size * 0.45, size * 0.3, -size * 0.25], r: [size * 0.45, size * 0.38, size * 0.42], c: C.stone, pat: 'stone', k: 0.08, rough: [size * 0.12, 2.6 / size + seed * 0.2] });
  },
  keg() {
    const S = new Sculpt().add({ t: 'barrel', at: [0, 0.34, 0], r: 0.22, bulge: 0.05, h: 0.33, e: 0.01, c: C.wood, pat: 'wood', k: 0.01 })
      .sub({ t: 'cyl', at: [0, 0.68, 0], r: 0.2, h: 0.025, e: 0.005, c: 0x3a2818, k: 0.005 });
    for (const y of [0.06, 0.24, 0.44, 0.62]) S.add({ t: 'tor', at: [0, y, 0], R: 0.22 + 0.05 * (1 - Math.pow((y - 0.34) / 0.33, 2)), r: 0.014, c: C.steelDark, pat: 'metal', k: 0.004 });
    S.add({ t: 'tor', at: [0, 0.34, 0], R: 0.272, r: 0.03, c: 0xa0281c, pat: 'cloth', k: 0.006 })
      .add({ t: 'cap', a: [0.05, 0.64, 0], b: [0.1, 0.8, 0.02], r1: 0.01, c: 0x6a5838, pat: 'rope', k: 0.004 })
      // a painted skull on the side: blasting powder
      .paint({ t: 'ell', at: [0, 0.45, 0.27], r: [0.07, 0.07, 0.05], c: C.bone, pat: 'none' })
      .paint({ t: 'sph', at: [-0.025, 0.46, 0.29], r: 0.018, c: 0x1a1a1a, pat: 'none' }).paint({ t: 'sph', at: [0.025, 0.46, 0.29], r: 0.018, c: 0x1a1a1a, pat: 'none' });
    return S;
  },
};
export const PROPS = {
  rock(seed = 1, size = 0.5) { return partMesh(PROP_SCULPTS.rock(seed, size).mesh(size / 22), { thick: 0.016 }); },
  keg() {
    const m = partMesh(PROP_SCULPTS.keg().mesh(0.009), { thick: 0.012 });
    const spark = glowSprite(0xffb050, 0.16); spark.position.set(0.1, 0.8, 0.02); m.add(spark);
    return m;
  },
  lanternPost() {
    const S = new Sculpt().add({ t: 'box', at: [0, 1.3, 0], h: [0.07, 1.3, 0.07], r: 0.02, c: C.wood, pat: 'wood', k: 0.01, rough: [0.006, 10] })
      .add({ t: 'box', at: [0.35, 2.5, 0], h: [0.42, 0.05, 0.05], r: 0.015, c: C.wood, pat: 'wood', k: 0.01 })
      .add({ t: 'cap', a: [0.05, 2.15, 0], b: [0.35, 2.47, 0], r1: 0.03, c: C.wood, pat: 'wood', k: 0.01 })
      .add({ t: 'box', at: [0.65, 2.18, 0], h: [0.09, 0.12, 0.09], r: 0.01, c: C.black, pat: 'metal', k: 0.005 })
      .sub({ t: 'box', at: [0.65, 2.18, 0], h: [0.07, 0.09, 0.1], r: 0.005, c: 0xc8ffb0, k: 0.002 })
      .sub({ t: 'box', at: [0.65, 2.18, 0], h: [0.1, 0.09, 0.07], r: 0.005, c: 0xc8ffb0, k: 0.002 })
      .add({ t: 'cap', a: [0.65, 2.3, 0], b: [0.65, 2.36, 0], r1: 0.1, r2: 0.01, c: C.black, pat: 'metal', k: 0.005 })
      .add({ t: 'cap', a: [0.65, 2.36, 0], b: [0.65, 2.45, 0], r1: 0.006, c: C.steelDark, pat: 'metal', k: 0.003 });
    const m = partMesh(S.mesh(0.012), { thick: 0.014 });
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), new THREE.MeshBasicMaterial({ color: 0xb8ff9a })); core.position.set(0.65, 2.18, 0); m.add(core);
    const g = glowSprite(0x9dff8a, 1.4); g.position.copy(core.position); m.add(g);
    return m;
  },
  bloodPool(r = 0.5, seed = 2) {
    const S = new Sculpt().add({ t: 'fn', bounds: [[-r * 1.4, -0.02, -r * 1.4], [r * 1.4, 0.03, r * 1.4]], c: 0x4a0808, pat: 'none', k: 0.01,
      f: (x, y, z) => { const a = Math.atan2(z, x); const rr = r * (0.75 + 0.3 * Math.sin(a * 3 + seed) + 0.15 * Math.sin(a * 7 + seed * 2)); return Math.max(Math.hypot(x, z) - rr, Math.abs(y) - 0.008); } });
    const m = partMesh(S.mesh(0.02), { thick: 0 });
    m.castShadow = false;
    return m;
  },
};
