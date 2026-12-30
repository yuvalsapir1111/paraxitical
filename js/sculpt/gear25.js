// PARAXITICAL 2.5D — every buyable armour piece (GEAR in js/game/data.js), sculpted as separate shells over the base host
// (CAST.hostBase in models.js). A piece is a set of part sculpts named like the body's parts (torso, pelvis, head,
// uaN/uaF upper arms, faN/faF forearms, thN/thF thighs, shN/shF shins with the feet); the game hangs each on the
// same joint as the part it covers, so any mix of gear shows, animates and is cut off with the limb.
// Part space as in models.js: the body faces +x, +z is the near (camera) side, each part hangs from its joint.
import { Sculpt, vnoise } from './sdf.js';
import { DRESS as D, PAINT as C, lerpC } from './models.js';

// A shell: the base part's own surface pushed out by `puff`, optionally clipped (above/below/ahead/ragged/rough).
function shell(base, o) {
  const [mn, mx] = base.bounds(), p = o.puff ?? 0.02;
  return { t: 'fn', bounds: [mn.map(v => v - p - 0.01), mx.map(v => v + p + 0.01)], f: (x, y, z) => base.eval(x, y, z, false) - p, k: 0.01, ...o };
}
const NEW = () => new Sculpt();
const ARMS = [['uaN', 'faN', 1], ['uaF', 'faF', -1]], LEGS = [['thN', 'shN'], ['thF', 'shF']];

// a coat (gambeson, hauberk): torso, a skirt to the thigh, sleeves; returns the part sculpts
function coat(S, sp, c, pat, puff, { skirt = -0.3, fore = 0.55 } = {}) {
  const P = {};
  P.torso = NEW().add(shell(S.torso, { c, pat, puff, below: 0.46 }));
  P.pelvis = NEW().add(shell(S.pelvis, { c, pat, puff: puff + 0.004 }))
    .add({ t: 'cap', a: [0, 0.02, 0], b: [0, skirt, 0], r1: sp.pelvis[2] + puff + 0.01, r2: sp.pelvis[2] + puff + 0.045, c, pat, k: 0.03, ragged: [skirt + 0.03, 0.012, 22] })
    .sub({ t: 'box', at: [0.25, skirt - 0.02, 0], h: [0.08, 0.14, 0.018], r: 0.01, k: 0.01 }); // a slit at the front for the stride
  for (const [U, F] of ARMS) {
    P[U] = NEW().add(shell(S[U], { c, pat, puff: puff * 0.8 }));
    P[F] = NEW().add(shell(S[F], { c, pat, puff: puff * 0.7, above: -sp.fa * fore }));
  }
  return P;
}

export const GEAR_PIECES = {
  // ---- chest ----
  gambeson(S, sp) { return coat(S, sp, 0x8a7a5e, 'quilt', 0.03, { skirt: -0.26, fore: 0.8 }); },
  hauberk(S, sp) {
    const P = coat(S, sp, 0x666e73, 'mail', 0.02, { skirt: -0.34, fore: 0.5 });
    P.torso.add({ t: 'tor', at: [0.02, 0.5, 0], R: 0.09, r: 0.03, c: 0x666e73, pat: 'mail', k: 0.03 }); // a rolled mail collar
    return P;
  },
  barbedMail(S, sp) {
    const P = coat(S, sp, 0x5e656b, 'mail', 0.022, { skirt: -0.32, fore: 0.5 });
    // hooks woven through the rings, rust-red at the tips
    for (let i = 0; i < 26; i++) {
      const a = (i * 2.4) % (Math.PI * 2), y = 0.06 + (i * 0.137 % 1) * 0.36, r = 0.19 + 0.02 * Math.sin(y * 9);
      const x = Math.cos(a) * r * 0.95, z = Math.sin(a) * r * 1.15;
      P.torso.add({ t: 'cap', a: [x * 0.92, y, z * 0.92], b: [x * 1.18, y + 0.03, z * 1.18], r1: 0.009, r2: 0.002, c: (px, py, pz) => Math.hypot(px, pz) > r * 1.08 ? 0x7a1e1e : 0x8a8f92, pat: 'metal', k: 0.004 });
    }
    return P;
  },
  templarPlate(S, sp) {
    const P = coat(S, sp, 0x4e5358, 'mail', 0.018, { skirt: -0.3, fore: 0.45 });
    const cross = (x, y, z) => x > 0.06 && ((Math.abs(z) < 0.03 && y > 0.08 && y < 0.42) || (Math.abs(y - 0.3) < 0.03 && Math.abs(z) < 0.11)) ? 0x8e1b1b : 0x7f868a;
    // the breastplate over the mail, from the belly to the collarbone, with a ridge down the middle
    P.torso.add(shell(S.torso, { c: cross, pat: 'metal', puff: 0.032, above: 0.06, below: 0.42 }))
      .add({ t: 'cap', a: [0.2, 0.08, 0], b: [0.21, 0.4, 0], r1: 0.012, c: cross, pat: 'metal', k: 0.03, ahead: 0.05 });
    // faulds: three bands of plate over the hips
    for (let i = 0; i < 3; i++) P.pelvis.add({ t: 'cap', a: [0, 0.03 - i * 0.07, 0], b: [0, -0.04 - i * 0.07, 0], r1: sp.pelvis[2] + 0.035 + i * 0.01, r2: sp.pelvis[2] + 0.042 + i * 0.012, c: i % 2 ? 0x7a8084 : 0x8f9599, pat: 'metal', k: 0.004 });
    for (const [U] of ARMS) P[U].add({ t: 'ell', at: [0, -0.02, 0], r: [0.1, 0.075, 0.1], c: 0x8f9599, pat: 'metal', k: 0.01, above: -0.05 });
    return P;
  },
  // ---- head ----
  leatherCap(S) {
    return { head: NEW().add({ t: 'ell', at: [-0.015, 0.185, 0], r: [0.138, 0.112, 0.124], c: 0x6b4a2a, pat: 'rope', k: 0.02, above: 0.16 })
      .add({ t: 'tor', at: [-0.01, 0.163, 0], R: 0.124, r: 0.012, c: 0x4a3020, pat: 'rope', k: 0.01, rot: [0, 0, 0.12] })
      .add({ t: 'cap', a: [-0.1, 0.16, 0.09], b: [-0.08, 0.08, 0.11], r1: 0.02, r2: 0.012, c: 0x6b4a2a, pat: 'rope', k: 0.02 })
      .add({ t: 'cap', a: [-0.1, 0.16, -0.09], b: [-0.08, 0.08, -0.11], r1: 0.02, r2: 0.012, c: 0x6b4a2a, pat: 'rope', k: 0.02 }) };
  },
  sallet(S) {
    const st = 0x8f969c, dk = 0x5d6368;
    return { head: NEW()
      .add({ t: 'ell', at: [-0.01, 0.17, 0], r: [0.15, 0.13, 0.136], c: st, pat: 'metal', k: 0.01, above: 0.115 })
      // the swept tail over the nape
      .add({ t: 'cap', a: [-0.06, 0.17, 0], b: [-0.21, 0.08, 0], r1: 0.12, r2: 0.05, c: st, pat: 'metal', k: 0.04, above: 0.07, rough: [0.0, 1] })
      .add({ t: 'cyl', at: [-0.01, 0.128, 0], r: 0.152, h: 0.012, e: 0.005, c: dk, pat: 'metal', k: 0.006 })
      // the visor down to the nose, with a narrow eye-slit
      .add({ t: 'ell', at: [0.06, 0.15, 0], r: [0.1, 0.06, 0.125], c: st, pat: 'metal', k: 0.02, ahead: 0.03 })
      .sub({ t: 'box', at: [0.15, 0.135, 0], h: [0.06, 0.01, 0.1], r: 0.004, c: 0x050505, k: 0.003 })
      .add({ t: 'cap', a: [-0.01, 0.3, 0], b: [0.09, 0.27, 0], r1: 0.012, c: dk, pat: 'metal', k: 0.02 }) };
  },
  greatHelm() { const H = NEW(); D.greatHelm(H); return { head: H }; },
  thornCrown() {
    const H = NEW();
    for (let i = 0; i < 22; i++) { // a braided ring of thorn branches, blood running from under it
      const a0 = i / 22 * Math.PI * 2, a1 = a0 + 0.5, y = 0.225 + 0.012 * Math.sin(i * 1.7), R = 0.118;
      H.add({ t: 'cap', a: [-0.01 + Math.cos(a0) * R, y, Math.sin(a0) * R], b: [-0.01 + Math.cos(a1) * R, y + 0.01 * Math.sin(i), Math.sin(a1) * R], r1: 0.013, c: 0x8a6a48, pat: 'wood', k: 0.008 });
      if (i % 2 === 0) H.add({ t: 'cap', a: [-0.01 + Math.cos(a0) * R, y, Math.sin(a0) * R], b: [-0.01 + Math.cos(a0 + 0.2) * (R + 0.045), y + 0.025 * Math.cos(i), Math.sin(a0 + 0.2) * (R + 0.045)], r1: 0.008, r2: 0.0015, c: 0xb09a78, pat: 'wood', k: 0.004 });
    }
    for (const z of [0.07, -0.05, 0.02]) H.add({ t: 'cap', a: [0.1, 0.19, z], b: [0.11, 0.12 - Math.abs(z) * 0.4, z * 1.05], r1: 0.006, r2: 0.003, c: 0x7a1e1e, pat: 'none', k: 0.004 });
    return { head: H };
  },
  // ---- shoulders (on the upper arms; side = +1 near, -1 far) ----
  paddedPauldrons() {
    const P = {};
    for (const [U, , side] of ARMS) P[U] = NEW().add({ t: 'ell', at: [0, -0.01, 0.01 * side], r: [0.14, 0.1, 0.135], c: 0x7a6a52, pat: 'quilt', k: 0.02, above: -0.08 })
      .add({ t: 'ell', at: [0, -0.08, 0.02 * side], r: [0.13, 0.06, 0.128], c: 0x5a4a38, pat: 'quilt', k: 0.02, above: -0.12 });
    return P;
  },
  ironPauldrons() {
    const P = {};
    for (const [U, , side] of ARMS) {
      const S = P[U] = NEW();
      for (let i = 0; i < 3; i++) S.add({ t: 'ell', at: [0, -0.005 - i * 0.045, 0.012 * side], r: [0.145 - i * 0.01, 0.1 - i * 0.012, 0.14 - i * 0.01], c: i % 2 ? 0x5d6368 : 0x6c7479, pat: 'metal', k: 0.004, above: -0.05 - i * 0.045 });
      for (const a of [-0.6, 0, 0.6]) S.add({ t: 'sph', at: [Math.sin(a) * 0.13, 0.0, Math.cos(a) * 0.13 * side], r: 0.009, c: 0x3a3e42, pat: 'metal', k: 0.003 });
    }
    return P;
  },
  spikedPauldrons() {
    const P = {};
    for (const [U, , side] of ARMS) {
      const S = P[U] = NEW().add({ t: 'ell', at: [0, -0.01, 0.012 * side], r: [0.148, 0.105, 0.142], c: 0x4e5358, pat: 'metal', k: 0.01, above: -0.08 });
      for (const [a, b] of [[0, 0.6], [0.7, 0.4], [-0.7, 0.4], [0, 1.1]]) {
        const d = [Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b) * side];
        S.add({ t: 'cap', a: [d[0] * 0.11, -0.01 + d[1] * 0.08, d[2] * 0.11], b: [d[0] * 0.22, -0.01 + d[1] * 0.2, d[2] * 0.22], r1: 0.022, r2: 0.002, c: 0xc9c4b8, pat: 'none', k: 0.006 });
      }
    }
    return P;
  },
  bannerPauldron(S, sp) {
    const P = this.ironPauldrons();
    // a pole strapped to the back with a ragged red banner
    P.torso = NEW().add({ t: 'cap', a: [-0.2, -0.05, -0.06], b: [-0.2, 1.05, -0.08], r1: 0.016, c: C.wood, pat: 'wood', k: 0.01 })
      .add({ t: 'sph', at: [-0.2, 1.07, -0.08], r: 0.024, c: C.gold, pat: 'metal', k: 0.01 })
      .add({ t: 'cap', a: [-0.2, 0.98, -0.08], b: [-0.2, 0.98, 0.26], r1: 0.01, c: C.wood, pat: 'wood', k: 0.01 })
      .add({ t: 'box', at: [-0.21, 0.78, 0.09], h: [0.008, 0.2, 0.17], r: 0.006, c: (x, y, z) => Math.abs(y - 0.8) < 0.018 && Math.abs(z - 0.09) < 0.11 ? C.gold : 0x7a1e1e, pat: 'cloth', k: 0.01, ragged: [0.0, 0, 1], rough: [0.004, 18] })
      .sub({ t: 'box', at: [-0.21, 0.56, 0.09], h: [0.03, 0.04, 0.025], r: 0.01, k: 0.02 })
      .add({ t: 'tor', at: [-0.17, 0.32, 0], R: 0.19, r: 0.01, c: C.leatherDark, pat: 'rope', k: 0.005, rot: [0.3, 0, Math.PI / 2] });
    return P;
  },
  // ---- legs ----
  breeches(S, sp) {
    const P = {};
    for (const [T, Sh] of LEGS) { P[T] = NEW().add(shell(S[T], { c: 0x4a4f4c, pat: 'cloth', puff: 0.014 })); P[Sh] = NEW().add(shell(S[Sh], { c: 0x4a4f4c, pat: 'cloth', puff: 0.012, above: -sp.sh + 0.2, rough: [0.003, 30] })); }
    return P;
  },
  chausses(S, sp) {
    const P = {};
    for (const [T, Sh] of LEGS) { P[T] = NEW().add(shell(S[T], { c: 0x6c7479, pat: 'mail', puff: 0.018 })); P[Sh] = NEW().add(shell(S[Sh], { c: 0x6c7479, pat: 'mail', puff: 0.016, above: -sp.sh + 0.12 })); }
    return P;
  },
  splintGreaves(S, sp) {
    const P = {};
    for (const [, Sh] of LEGS) {
      const G = P[Sh] = NEW(), r = sp.leg[2] + 0.02;
      for (const a of [-0.9, -0.3, 0.3, 0.9]) G.add({ t: 'cap', a: [Math.cos(a) * r, -0.04, Math.sin(a) * r], b: [Math.cos(a) * (r - 0.03), -sp.sh + 0.12, Math.sin(a) * (r - 0.03)], r1: 0.014, r2: 0.01, c: 0xd8cdb4, pat: 'none', k: 0.006, rough: [0.002, 40] });
      for (const y of [-0.08, -0.2, -0.3]) G.add({ t: 'tor', at: [0, y, 0], R: sp.leg[2] + 0.012 - (y + 0.08) * 0.05, r: 0.008, c: 0x4a3020, pat: 'rope', k: 0.004 });
      G.add({ t: 'ell', at: [0.045, 0.0, 0], r: [0.04, 0.05, 0.05], c: 0xd8cdb4, pat: 'none', k: 0.01 }); // a knee-bone cap
    }
    return P;
  },
  // ---- feet (on the shins, the foot is at the bottom: y = -sh) ----
  sandals(S, sp) {
    const P = {};
    for (const [, Sh] of LEGS) {
      const y = -sp.sh, G = P[Sh] = NEW().add({ t: 'box', at: [0.048, y - 0.07, 0], h: [0.125, 0.008, 0.06], r: 0.006, c: 0x4a3020, pat: 'rope', k: 0.005 });
      for (let i = 0; i < 4; i++) G.add({ t: 'tor', at: [0.06 - i * 0.03 + 0.06, y - 0.035, 0], R: 0.056, r: 0.007, c: 0x7a5232, pat: 'rope', k: 0.004, rot: [0, 0, Math.PI / 2 + 0.3] });
      for (let i = 0; i < 4; i++) G.add({ t: 'tor', at: [0, y + 0.04 + i * 0.055, 0], R: sp.leg[3] * 1.25 + i * 0.004, r: 0.007, c: 0x7a5232, pat: 'rope', k: 0.004, rot: [0, 0, (i % 2 ? 1 : -1) * 0.2] });
    }
    return P;
  },
  hobnails(S, sp) {
    const P = {};
    for (const [, Sh] of LEGS) {
      const y = -sp.sh;
      P[Sh] = NEW().add(shell(S[Sh], { c: 0x4a3020, pat: 'rope', puff: 0.016, below: y + 0.17 }))
        .add({ t: 'box', at: [0.05, y - 0.068, 0], h: [0.13, 0.012, 0.064], r: 0.01, c: 0x2a1a10, pat: 'none', k: 0.008 })
        .add({ t: 'tor', at: [0, y + 0.165, 0], R: sp.leg[3] * 1.45, r: 0.012, c: 0x2a1a10, pat: 'rope', k: 0.006 });
    }
    return P;
  },
  runners(S, sp) {
    const P = {};
    for (const [, Sh] of LEGS) {
      const y = -sp.sh;
      P[Sh] = NEW().add(shell(S[Sh], { c: 0x5a3a22, pat: 'rope', puff: 0.016, below: y + 0.33 }))
        .add({ t: 'tor', at: [0, y + 0.32, 0], R: sp.leg[2] * 1.32, r: 0.013, c: C.gold, pat: 'metal', k: 0.005 })
        .add({ t: 'cap', a: [0.07, y + 0.3, 0], b: [0.1, y + 0.24, 0], r1: 0.035, r2: 0.02, c: 0x5a3a22, pat: 'rope', k: 0.02 }); // the folded-down cuff
    }
    return P;
  },
  sabatons(S, sp) {
    const P = {};
    for (const [, Sh] of LEGS) {
      const y = -sp.sh, G = P[Sh] = NEW().add(shell(S[Sh], { c: 0x6c7479, pat: 'metal', puff: 0.02, below: y + 0.13 }));
      for (let i = 0; i < 4; i++) G.add({ t: 'cyl', at: [0.05 + i * 0.035, y - 0.01 - i * 0.004, 0], r: 0.062 - i * 0.004, h: 0.008, e: 0.004, c: 0x5d6368, pat: 'metal', k: 0.004, rot: [0, 0, -1.2], above: y - 0.05 });
    }
    return P;
  },
};
export const GEAR_IDS = Object.keys(GEAR_PIECES);
// game weapon id (GEAR) -> sculpted weapon
export const WEAPON_OF = { rustSword: 'rustSword', woodAxe: 'axe', oldSpear: 'spear', cleaver: 'cleaver', pike: 'pike', longsword: 'longsword', bloodDrinker: 'bloodDrinker', maul: 'maul', flail: 'flail', hollowStaff: 'staff', drownedHook: 'hook', spade: 'spade', twinKnives: 'knife', clapper: 'clapper' };
// held in the other hand too, when no shield is on that arm
export const PAIR = { twinKnives: 'knife' };
export const SHIELD_OF = { barrelLid: 'lid', templarShield: 'shield', bellShield: 'bellShield', drownedMirror: 'mirror' };

// sculpt one piece against the base host's dressed part sculpts (S, sp from models.js anatomy + CAST.hostBase)
export function sculptPiece(id, S, sp) { return GEAR_PIECES[id]?.call(GEAR_PIECES, S, sp) || {}; } // (what came after December 30 exists only as baked models)
export { lerpC, vnoise };
