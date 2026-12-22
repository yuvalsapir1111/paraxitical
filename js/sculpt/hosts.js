// PARAXITICAL 3D — one body per host class, matching the painted portraits (assets/portraits/*.png), so the body
// the player picks looks like the face on its card (December 22, Yuval: "character choice should feel unique").
// Every class keeps the base host's proportions (js/sculpt/models.js hostBase): bought armour is sculpted over that
// body (js/sculpt/gear25.js), so it still fits. What differs: face, skin, hair and beard, clothes, and the hat or
// hood. The hat is its own part ('hat', hung on the head): js/sculpt/dress25.js leaves it off when a helmet is bought.
// Same conventions as models.js: faces +x, +z toward the camera; the head's origin is the top of the neck.
import { vnoise } from './sdf.js';
import { CAST, make, PAINT as C, DRESS as D, lerpC } from './models.js';

const BODY = { eyes: 0x9dff9d, eyeGlow: true, chest: [0.16, 0.18, 0.215], arm: [0.078, 0.06, 0.062, 0.046] };
// a point on the front of the chest (for pendants, beads, crosses): x on the chest's surface plus `off`
const chestX = (y, z, off = 0.03) => 0.01 + 0.16 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.3) / 0.18) ** 2 - (z / 0.215) ** 2)) + off;
const mottle = (a, b, f = 60, t = 0.2) => (x, y, z) => vnoise(x * f, y * f, z * f) > t ? b : a;

// shirt, sleeves to the elbow or wrist, and legs: the common clothes most classes start from
function shirt(S, sp, c, { long = true, pat = 'cloth', tail = true } = {}) {
  S.torso.cover({ c, pat, puff: 0.012, below: 0.45 });
  S.pelvis.cover({ c, pat, puff: 0.014 });
  if (tail) D.skirt(S, sp, 0.02, -0.16, 0.16, 0.19, c, pat, 0.03, 0.03);
  for (const U of [S.uaN, S.uaF]) D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.012, c, pat);
  if (long) for (const F of [S.faN, S.faF]) F.cover({ c, pat, puff: 0.01, above: -sp.fa * 0.8 });
}
function legs(S, sp, c, boots = C.leatherDark) { D.trousers(S, sp, c); if (boots) D.boots(S, sp, boots); }
function wraps(S, sp, c = 0x6a5e4c) {
  for (const P of [S.shN, S.shF]) { const y = -sp.sh; P.cover({ c, pat: 'rope', puff: 0.008, below: y + 0.16 }); for (let i = 0; i < 3; i++) P.add({ t: 'tor', at: [0.005, y + 0.05 + i * 0.04, 0], R: sp.leg[3] * 1.2, r: 0.007, c: lerpC(c, 0x000000, 0.3), pat: 'rope', k: 0.004, rot: [0, 0, 0.25 * (i % 2 ? 1 : -1)] }); }
}
// a robe to mid-shin, with wide sleeves
function robe(S, sp, c, len = -0.62) {
  D.torsoCoat(S, sp, c, 'cloth', 0.02);
  D.skirt(S, sp, 0.04, len, 0.17, 0.25, c, 'cloth', 0.05, 0.04);
  for (const U of [S.uaN, S.uaF]) D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.02, c, 'cloth');
  for (const F of [S.faN, S.faF]) F.add({ t: 'cap', a: [0, -0.02, 0], b: [0, -sp.fa * 0.7, 0], r1: sp.arm[2] + 0.02, r2: sp.arm[2] + 0.045, c, pat: 'cloth', k: 0.02, rough: [0.004, 30] });
}
function scarf(S, c) {
  S.torso.add({ t: 'tor', at: [0.01, 0.49, 0], R: 0.075, r: 0.032, c, pat: 'cloth', k: 0.02, rough: [0.006, 30], rot: [0, 0, 0.15] })
    .add({ t: 'cap', a: [0.08, 0.47, 0.04], b: [0.17, 0.3, 0.07], r1: 0.026, r2: 0.02, c, pat: 'cloth', k: 0.02, rough: [0.005, 30] });
}
// beads or a cord round the neck down the chest, with something hanging at the bottom
function necklace(S, c, bead = 0.011, depth = 0.2, n = 16) {
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI, z = 0.1 * Math.cos(a), y = 0.47 - depth * Math.sin(a);
    S.torso.add({ t: 'sph', at: [chestX(y, z, 0.035), y, z], r: bead, c, pat: 'none', k: 0.004 });
  }
}
// bare chin stubble and short hair painted on, for bald or cropped heads
const stubble = (H, c) => H.paint({ t: 'cap', a: [0.0, 0.055, 0], b: [0.09, 0.02, 0], r1: 0.08, r2: 0.055, c, pat: 'skin' });
// long hair down the back and over the ears
function longHair(H, c, len = 0.2) {
  D.hair(H, c, false);
  H.add({ t: 'cap', a: [-0.07, 0.16, 0], b: [-0.1, 0.16 - len, 0], r1: 0.1, r2: 0.07, c, pat: 'cloth', k: 0.04, rough: [0.01, 30] });
  for (const z of [0.085, -0.085]) H.add({ t: 'cap', a: [0.01, 0.17, z], b: [0.0, 0.17 - len * 0.6, z * 1.1], r1: 0.035, r2: 0.022, c, pat: 'cloth', k: 0.03, rough: [0.006, 40] });
}
// a hat as its own part: on the head, left off under a bought helmet
const hat = (fn) => ({ parts: { hat: fn }, attach: { hat: ['head', [0, 0, 0]] } });

function host(face, skin, dress, opts = {}) { return make({ ...BODY, skin, face }, dress, opts); }

Object.assign(CAST, {
  // a big bald butcher: stubble, a grey shirt with rolled sleeves, a bloodied leather apron
  hostButcher: () => host({ jaw: 1.3, nose: 1.25, brow: 1.35 }, 0xb48068, (S, sp) => {
    shirt(S, sp, 0x6f6c66, { long: false });
    const apron = mottle(0x5a3a24, 0x6e1a14, 50, 0.45); // leather, blood dried on it
    S.torso.add({ t: 'box', at: [0.165, 0.2, 0], h: [0.02, 0.21, 0.12], r: 0.02, c: apron, pat: 'rope', k: 0.05 });
    S.torso.add({ t: 'cap', a: [0.17, 0.4, 0.1], b: [0.02, 0.52, 0.09], r1: 0.012, c: C.leatherDark, pat: 'rope', k: 0.01 })
      .add({ t: 'cap', a: [0.17, 0.4, -0.1], b: [0.02, 0.52, -0.09], r1: 0.012, c: C.leatherDark, pat: 'rope', k: 0.01 });
    S.pelvis.add({ t: 'box', at: [0.165, -0.22, 0], h: [0.02, 0.3, 0.15], r: 0.02, c: apron, pat: 'rope', k: 0.04, ragged: [-0.5, 0.03, 14], rot: [0, 0, 0.1] });
    D.belt(S, sp, C.leatherDark);
    legs(S, sp, 0x3e342c);
    stubble(S.head, 0x5a4a3c);
    S.head.add({ t: 'cap', a: [0.122, 0.062, -0.035], b: [0.122, 0.062, 0.035], r1: 0.01, c: 0x4a3a2e, pat: 'cloth', k: 0.01 }); // a thick moustache
    D.scar(S.head, 0.06, 0.22, 0.15);
  }),

  // an old gravedigger: a wide floppy hat, a red scarf, a patched dark coat, grey stubble
  hostGravedigger: () => host({ jaw: 0.95, nose: 1.35, brow: 1.3 }, 0xa48670, (S, sp) => {
    const coat = (x, y, z) => vnoise(x * 9 + 2, y * 9, z * 9) > 0.55 ? 0x54473a : vnoise(x * 11, y * 11 + 5, z * 11) > 0.6 ? 0x3e3a30 : 0x2f2924;
    D.torsoCoat(S, sp, coat, 'cloth', 0.022);
    D.skirt(S, sp, 0.04, -0.42, 0.18, 0.22, coat, 'cloth', 0.06, 0.04);
    for (const U of [S.uaN, S.uaF]) D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.018, coat, 'cloth');
    for (const F of [S.faN, S.faF]) F.cover({ c: coat, pat: 'cloth', puff: 0.014, above: -sp.fa * 0.85, ragged: [-sp.fa * 0.85, 0.02, 30] });
    scarf(S, 0x7a2018);
    D.belt(S, sp, 0x3a2a1e);
    legs(S, sp, 0x3a332b);
    stubble(S.head, 0x8a847a);
    S.head.add({ t: 'ell', at: [-0.03, 0.16, 0], r: [0.11, 0.08, 0.104], c: 0x8a847a, pat: 'cloth', k: 0.02, rough: [0.008, 30], below: 0.18 }); // grey hair under the hat
  }, hat((P) => {
    const felt = 0x3a3128;
    P.add({ t: 'ell', at: [-0.01, 0.235, 0], r: [0.13, 0.095, 0.125], c: felt, pat: 'cloth', k: 0.02, rough: [0.008, 16] })
      .add({ t: 'fn', bounds: [[-0.3, 0.1, -0.3], [0.3, 0.26, 0.3]], c: felt, pat: 'cloth', k: 0.02,
        f: (x, y, z) => { const r = Math.hypot(x + 0.01, z); const droop = 0.2 - 0.25 * Math.max(0, r - 0.12) ** 1.6 - 0.015 * vnoise(x * 14, 0, z * 14); return Math.max(Math.abs(y - droop) - 0.008, r - 0.25) * 0.8; } })
      .add({ t: 'cyl', at: [-0.01, 0.2, 0], r: 0.13, h: 0.014, e: 0.006, c: 0x241e19, pat: 'rope', k: 0.006 });
  })),

  // the guard: a kettle helm, a mail shirt, a red cape, a brown beard
  hostGuard: () => host({ jaw: 1.15, nose: 1.05, brow: 1.2 }, 0xa98a70, (S, sp) => {
    D.torsoCoat(S, sp, C.mail, 'mail', 0.018);
    for (const U of [S.uaN, S.uaF]) D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.016, C.mail, 'mail');
    for (const F of [S.faN, S.faF]) D.sleeve(F, sp, sp.fa * 0.5, sp.arm[2] + 0.014, C.mail, 'mail');
    D.skirt(S, sp, 0.0, -0.22, 0.17, 0.2, C.mail, 'mail', 0.0, 0.03);
    // a mail collar, and a red cape down the back
    S.torso.add({ t: 'cyl', at: [0.01, 0.5, 0], r: 0.1, h: 0.05, e: 0.03, c: C.mail, pat: 'mail', k: 0.03 });
    S.torso.add({ t: 'fn', bounds: [[-0.28, -0.4, -0.27], [-0.1, 0.52, 0.27]], c: C.red, pat: 'cloth', k: 0.03,
      f: (x, y, z) => { const back = -0.19 - 0.04 * (0.5 - y) - 0.015 * Math.sin(z * 30); return Math.max(Math.abs(x - back) - 0.014, Math.abs(z) - 0.2 - 0.05 * (0.5 - y), y - 0.5, -0.38 - y + 0.04 * vnoise(z * 12, 0, 1)) * 0.8; } });
    D.belt(S, sp); legs(S, sp, 0x2e2a26);
    D.hair(S.head, 0x4a3324, true);
  }, hat((P) => D.kettleHelm(P))),

  // the hunter: long black hair and beard, a wolf-fur mantle, a leather jerkin
  hostHunter: () => host({ jaw: 1.05, nose: 1.1, brow: 1.25 }, 0xa88468, (S, sp) => {
    const jerkin = 0x4a3426;
    D.torsoCoat(S, sp, jerkin, 'rope', 0.018);
    D.skirt(S, sp, 0.02, -0.2, 0.17, 0.2, jerkin, 'rope', 0.03, 0.03);
    for (const U of [S.uaN, S.uaF]) D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.012, 0x3e3a30, 'cloth');
    for (const F of [S.faN, S.faF]) F.add({ t: 'cap', a: [0, -sp.fa * 0.4, 0], b: [0, -sp.fa + 0.01, 0], r1: sp.arm[2] + 0.014, r2: sp.arm[3] + 0.016, c: C.leatherDark, pat: 'rope', k: 0.01 });
    const fur = (x, y, z) => vnoise(x * 70, y * 30, z * 70) > 0.3 ? 0x6e6052 : vnoise(x * 50 + 3, y * 50, z * 50) > 0.1 ? 0x4a4036 : 0x5c5044;
    S.torso.add({ t: 'ell', at: [-0.01, 0.44, 0], r: [0.21, 0.12, 0.3], c: fur, pat: 'cloth', k: 0.04, rough: [0.018, 26], above: 0.34 });
    for (const U of [S.uaN, S.uaF]) U.add({ t: 'ell', at: [0, 0.0, 0], r: [0.1, 0.07, 0.1], c: fur, pat: 'cloth', k: 0.02, rough: [0.014, 28], above: -0.05 });
    S.torso.add({ t: 'cap', a: [0.2, 0.42, 0.06], b: [0.22, 0.38, -0.06], r1: 0.018, c: C.bone, pat: 'none', k: 0.01 }); // a bone toggle
    D.belt(S, sp, C.leatherDark); legs(S, sp, 0x3a3328);
    longHair(S.head, 0x18130f, 0.24);
    S.head.add({ t: 'cap', a: [0.0, 0.06, 0], b: [0.092, 0.0, 0], r1: 0.078, r2: 0.05, c: 0x18130f, pat: 'cloth', k: 0.02, rough: [0.008, 45], below: 0.075 });
  }),

  // the monk: a tonsure, a dark habit, a rope belt, wooden rosary beads, a scar
  hostMonk: () => host({ jaw: 1.0, nose: 1.1, brow: 1.15 }, 0xb08a6c, (S, sp) => {
    const habit = 0x2f2620;
    robe(S, sp, habit, -0.7);
    S.torso.add({ t: 'cap', a: [-0.14, 0.46, -0.13], b: [-0.14, 0.46, 0.13], r1: 0.06, c: habit, pat: 'cloth', k: 0.05, rough: [0.006, 20] }); // the cowl, down
    S.pelvis.add({ t: 'tor', at: [0, 0.07, 0], R: sp.pelvis[2] + 0.04, r: 0.012, c: 0x9a8a62, pat: 'rope', k: 0.006 })
      .add({ t: 'cap', a: [sp.pelvis[0] + 0.05, 0.06, 0.05], b: [sp.pelvis[0] + 0.07, -0.3, 0.07], r1: 0.01, c: 0x9a8a62, pat: 'rope', k: 0.006 });
    necklace(S, 0x5a3a22, 0.012, 0.24);
    S.torso.add({ t: 'box', at: [chestX(0.21, 0, 0.04), 0.19, 0], h: [0.008, 0.04, 0.008], r: 0.003, c: 0x5a3a22, pat: 'wood', k: 0.003 })
      .add({ t: 'box', at: [chestX(0.21, 0, 0.04), 0.2, 0], h: [0.008, 0.008, 0.025], r: 0.003, c: 0x5a3a22, pat: 'wood', k: 0.003 });
    // the tonsure: a ring of hair round a bare crown
    S.head.add({ t: 'tor', at: [-0.015, 0.18, 0], R: 0.098, r: 0.026, c: 0x3a2a1e, pat: 'cloth', k: 0.02, rough: [0.006, 40], rot: [0, 0, 0.25] });
    D.scar(S.head, 0.1, 0.2, 0.12);
    wraps(S, sp, 0x4a3e30);
  }),

  // the pilgrim: gaunt, a brown hood and robe, a wooden cross on a cord
  hostPilgrim: () => host({ jaw: 0.85, nose: 1.3, brow: 1.3 }, 0xa89480, (S, sp) => {
    const robeC = 0x5a4632;
    robe(S, sp, robeC, -0.66);
    S.pelvis.add({ t: 'tor', at: [0, 0.07, 0], R: sp.pelvis[2] + 0.04, r: 0.011, c: 0x8a7a58, pat: 'rope', k: 0.006 });
    necklace(S, 0x3a2a1c, 0.006, 0.2, 22);
    const cx = chestX(0.24, 0, 0.045);
    S.torso.add({ t: 'box', at: [cx, 0.22, 0], h: [0.01, 0.055, 0.011], r: 0.003, c: 0x6b4a2e, pat: 'wood', k: 0.003 })
      .add({ t: 'box', at: [cx, 0.245, 0], h: [0.01, 0.011, 0.035], r: 0.003, c: 0x6b4a2e, pat: 'wood', k: 0.003 });
    stubble(S.head, 0x5a4a3c);
    wraps(S, sp, 0x5e5240);
  }, hat((P) => {
    D.hood(P, 0x5a4632, 0.65);
    P.add({ t: 'cap', a: [-0.08, 0.05, 0], b: [-0.13, -0.12, 0], r1: 0.11, r2: 0.15, c: 0x5a4632, pat: 'cloth', k: 0.05, rough: [0.006, 20] }); // falling onto the shoulders
  })),

  // the bell-ringer: a bandaged head, a coil of rope on the shoulder, a bell on a cord, a grey shirt
  hostRinger: () => host({ jaw: 0.88, nose: 1.2, brow: 1.2 }, 0xa4927e, (S, sp) => {
    shirt(S, sp, 0x5e5e58);
    // a coil of bell rope over the near shoulder and across the chest
    for (let i = 0; i < 3; i++) S.torso.add({ t: 'tor', at: [0.0, 0.3, 0.01 + i * 0.012], R: 0.21 - i * 0.008, r: 0.016, c: 0x9a8a62, pat: 'rope', k: 0.004, rot: [0, 0, -0.5] });
    necklace(S, 0x3a2a1c, 0.006, 0.2, 22);
    const bx = chestX(0.25, 0, 0.06);
    S.torso.add({ t: 'fn', bounds: [[bx - 0.05, 0.16, -0.05], [bx + 0.05, 0.27, 0.05]], c: C.bronze, pat: 'metal', k: 0.003,
      f: (x, y, z) => { const t = (0.265 - y) / 0.09; const r = 0.016 + 0.024 * t * t; return Math.max(Math.hypot(x - bx, z) - r, y - 0.265, 0.175 - y) * 0.85; } });
    D.belt(S, sp, 0x3a2a1e); legs(S, sp, 0x45403a, 0x2e2620);
    D.hair(S.head, 0x5a4a38, false);
    stubble(S.head, 0x6a5a48);
  }, hat((P) => {
    const linen = (x, y, z) => vnoise(x * 40, y * 40, z * 40) > 0.45 ? 0x8a3a2a : 0xc9bfa6; // old blood seeping through
    for (let i = 0; i < 4; i++) P.add({ t: 'tor', at: [-0.012, 0.15 + i * 0.03, 0], R: 0.112 - Math.abs(i - 1) * 0.008, r: 0.016, c: linen, pat: 'cloth', k: 0.01, rough: [0.003, 40], rot: [0.12 * (i % 2 ? 1 : -1), 0, 0.3 - i * 0.1] });
  })),

  // the squire: young, short brown hair, a red tabard with a gold cross, steel pauldrons
  hostSquire: () => host({ jaw: 0.95, nose: 0.9, brow: 1.0 }, 0xb8947a, (S, sp) => {
    D.torsoCoat(S, sp, C.gamb, 'quilt', 0.022);
    for (const U of [S.uaN, S.uaF]) { D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.018, C.gamb, 'quilt'); U.add({ t: 'ell', at: [0, -0.02, 0], r: [0.1, 0.075, 0.1], c: C.steel, pat: 'metal', k: 0.01, above: -0.05 }); }
    for (const F of [S.faN, S.faF]) D.sleeve(F, sp, sp.fa - 0.04, sp.arm[2] + 0.014, C.gamb, 'quilt');
    const cross = (x, y, z) => (Math.abs(z) < 0.026 && y > 0.08 && y < 0.42) || (Math.abs(y - 0.3) < 0.026 && Math.abs(z) < 0.09) ? C.gold : C.red;
    S.torso.cover({ c: (x, y, z) => x > 0.08 ? cross(x, y, z) : C.red, pat: 'cloth', puff: 0.034, below: 0.46 });
    S.pelvis.add({ t: 'box', at: [0.14, -0.22, 0], h: [0.018, 0.28, 0.13], r: 0.012, c: C.red, pat: 'cloth', k: 0.03, ragged: [-0.48, 0.04, 12], rot: [0, 0, 0.12] })
      .add({ t: 'box', at: [-0.14, -0.22, 0], h: [0.018, 0.28, 0.13], r: 0.012, c: C.red, pat: 'cloth', k: 0.03, ragged: [-0.48, 0.04, 12], rot: [0, 0, -0.12] });
    D.belt(S, sp); legs(S, sp, 0x4a3a2c);
    S.head.add({ t: 'ell', at: [-0.03, 0.17, 0], r: [0.112, 0.095, 0.104], c: 0x5a3a22, pat: 'cloth', k: 0.02, rough: [0.006, 34], ragged: [0.13, 0.012, 34] })
      .add({ t: 'ell', at: [0.06, 0.225, 0.02], r: [0.06, 0.03, 0.08], c: 0x5a3a22, pat: 'cloth', k: 0.03, rough: [0.005, 40] }); // a fringe
  }),

  // the widow: a black hood and veil over a white wimple, a red scarf, a black gown
  hostWidow: () => host({ jaw: 0.82, nose: 0.9, brow: 0.9 }, 0xb49884, (S, sp) => {
    const black = 0x1e1b1c;
    robe(S, sp, black, -0.72);
    scarf(S, 0x6e1a18);
    S.pelvis.add({ t: 'tor', at: [0, 0.07, 0], R: sp.pelvis[2] + 0.04, r: 0.012, c: 0x3a2a22, pat: 'rope', k: 0.006 });
    S.head.add({ t: 'ell', at: [-0.03, 0.17, 0], r: [0.11, 0.09, 0.104], c: 0x2a1f18, pat: 'cloth', k: 0.02 });
  }, hat((P) => {
    const black = 0x1e1b1c;
    P.add({ t: 'cap', a: [0.07, 0.205, -0.1], b: [0.07, 0.205, 0.1], r1: 0.02, c: 0xc8c0ae, pat: 'cloth', k: 0.02 }); // the wimple at the brow
    D.hood(P, black, 0.7);
    P.add({ t: 'cap', a: [-0.08, 0.1, 0], b: [-0.15, -0.2, 0], r1: 0.12, r2: 0.17, c: black, pat: 'cloth', k: 0.05, rough: [0.006, 18], ragged: [-0.18, 0.02, 20] });
  })),

  // the hedge-witch: pale, red hair falling out of a grey hood, herbs and charms on a cord, a grey-green cloak
  hostWitch: () => host({ jaw: 0.84, nose: 1.0, brow: 0.95 }, 0xc4b09a, (S, sp) => {
    const cloak = 0x3e4440;
    robe(S, sp, mottle(cloak, 0x343a36, 30, 0.3), -0.64);
    S.pelvis.add({ t: 'tor', at: [0, 0.07, 0], R: sp.pelvis[2] + 0.04, r: 0.012, c: C.leatherDark, pat: 'rope', k: 0.006 });
    // herbs, teeth and charms on a cord
    necklace(S, 0x3a2a1c, 0.006, 0.18, 22);
    const charms = [[0x6a7a3a, 0.012], [C.bone, 0.01], [0x7a5a2a, 0.014], [0x4f6a3a, 0.012], [C.bone, 0.009]];
    charms.forEach(([c, r], i) => { const a = (i + 1) / 6 * Math.PI, z = 0.1 * Math.cos(a), y = 0.47 - 0.18 * Math.sin(a) - 0.025; S.torso.add({ t: 'ell', at: [chestX(y, z, 0.045), y, z], r: [r, r * 1.6, r], c, pat: 'none', k: 0.004, rough: [0.002, 80] }); });
    longHair(S.head, 0x8a2e14, 0.26);
  }, hat((P) => {
    D.hood(P, 0x5c605a, 0.78);
    P.add({ t: 'cap', a: [-0.08, 0.05, 0], b: [-0.13, -0.12, 0], r1: 0.11, r2: 0.15, c: 0x5c605a, pat: 'cloth', k: 0.05, rough: [0.006, 20] });
  })),
});
