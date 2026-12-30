// PARAXITICAL 3D — the rest of the cast: the three later bosses.
// Same body plan and conventions as js/sculpt/models.js (faces +x, +z toward the camera, near side = left).
// Parts that move on their own (wings) are extra sculpts listed in opts.attach: name -> [joint part, [x, y, z]];
// js/sculpt/dress25.js hangs them on that part's joint.
import { CAST, make, PAINT as C, DRESS as D, lerpC } from './models.js';

function robe(S, c, len = 0.95, wide = 0.22) {
  S.pelvis.add({ t: 'fn', bounds: [[-0.6, -len - 0.03, -0.6], [0.6, 0.12, 0.6]], c, pat: 'cloth', k: 0.05, ragged: [-len + 0.03, 0.08, 9],
    f: (x, y, z) => { const t = Math.max(0, Math.min(1, (0.05 - y) / (len - 0.08))); const a = Math.atan2(z, x); const R = 0.2 + wide * t + (0.012 + 0.035 * t) * Math.sin(a * 9 + t * 1.5); return Math.max((Math.hypot(x - 0.02 * t, z) - R) * 0.8, y - 0.08, -len - y); } });
}
<<<<<<< HEAD
// three claws at the end of a forearm
=======
// long, hooked fingers instead of a fist
>>>>>>> origin/main
function talons(F, sp, side, c) {
  for (let i = 0; i < 3; i++) { const z = (-0.02 + i * 0.02) * side; F.add({ t: 'cap', a: [0.01, -sp.fa - 0.06, z], b: [0.06, -sp.fa - 0.14, z * 1.3], r1: 0.01, r2: 0.003, c, pat: 'metal', k: 0.01 }); }
}
// a hook on a chain, hanging from a belt
function hangingHook(S, x, z, len) {
  for (let i = 0; i < 4; i++) S.pelvis.add({ t: 'tor', at: [x, 0.02 - i * 0.04, z], R: 0.018, r: 0.006, c: C.steelDark, pat: 'metal', k: 0.003, rot: [i % 2 ? Math.PI / 2 : 0, 0, 0] });
  let prev = [x, 0.02 - len, z];
  S.pelvis.add({ t: 'cap', a: [x, -0.12, z], b: prev, r1: 0.008, c: C.steelDark, pat: 'metal', k: 0.004 });
  for (let i = 1; i <= 8; i++) { const a = Math.PI - i / 8 * Math.PI * 1.3, p = [x + 0.05 + Math.cos(a) * 0.05, 0.02 - len + Math.sin(a) * -0.05 - 0.0, z]; S.pelvis.add({ t: 'cap', a: prev, b: p, r1: 0.011, r2: 0.009, c: C.steel, pat: 'metal', k: 0.004 }); prev = p; }
}

Object.assign(CAST, {
  // The Mother of Hooks: tall and gaunt in a sea-green hooded robe, two more arms from the back, hooks on chains
  motherHooks() {
    return make({ skin: 0x7f8f88, scale: 1.45, eyes: 0x8affd0, eyeGlow: true, chest: [0.13, 0.17, 0.17], belly: [0.1, 0.14, 0.12], arm: [0.05, 0.04, 0.042, 0.032], ua: 0.36, fa: 0.34, neck: 0.045, face: { jaw: 1.2, nose: 0.8 } }, (S, sp) => {
      const rb = 0x233532, rb2 = 0x16211f;
      D.torsoCoat(S, sp, rb, 'cloth', 0.024);
      robe(S, rb, 0.95, 0.24);
      for (const [U, F] of [[S.uaN, S.faN], [S.uaF, S.faF]]) { D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.03, rb, 'cloth'); F.add({ t: 'cap', a: [0, 0, 0], b: [0, -sp.fa * 0.55, 0], r1: sp.arm[2] + 0.03, r2: sp.arm[3] + 0.06, c: rb, pat: 'cloth', k: 0.03, ragged: [-sp.fa * 0.55, 0.03, 20] }); talons(F, sp, 1, lerpC(sp.skin, 0x000000, 0.3)); }
      D.hood(S.head, rb2, 0.65);
      S.head.add({ t: 'cap', a: [-0.13, 0.2, 0], b: [-0.34, 0.06, 0], r1: 0.05, r2: 0.012, c: rb2, pat: 'cloth', k: 0.05 });
      // two more arms out of the back, each ending in a hook
      for (const s of [1, -1]) {
        const sh = [-0.1, 0.4, 0.12 * s], el = [-0.3, 0.25, 0.26 * s], wr = [-0.18, -0.05, 0.3 * s];
        S.torso.add({ t: 'cap', a: sh, b: el, r1: 0.045, r2: 0.036, c: sp.skin, pat: 'skin', k: 0.03 })
          .add({ t: 'cap', a: el, b: wr, r1: 0.036, r2: 0.026, c: sp.skin, pat: 'skin', k: 0.02 });
        let prev = wr;
        for (let i = 1; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI * 1.4, p = [wr[0] + 0.07 + Math.cos(a) * 0.07, wr[1] - 0.12 + Math.sin(a) * 0.07, wr[2]]; S.torso.add({ t: 'cap', a: prev, b: p, r1: 0.016, r2: 0.014, c: C.steelDark, pat: 'metal', k: 0.005 }); prev = p; }
      }
      hangingHook(S, 0.12, 0.16, 0.3); hangingHook(S, 0.06, -0.19, 0.4); hangingHook(S, -0.14, 0.12, 0.34);
      S.pelvis.add({ t: 'tor', at: [0, 0.05, 0], R: sp.pelvis[2] + 0.04, r: 0.014, c: C.leatherDark, pat: 'rope', k: 0.006 });
    }, { weapon: 'hook' });
  },
  // The Choir Colossus: a vast, bald singer, his body grown over with the heads of his choir, every mouth open
  choirColossus() {
    const skin = 0xb59a8a, pale = 0xc9ac98;
    return make({ skin, scale: 1.9, eyes: 0xfff0b0, eyeGlow: true, chest: [0.24, 0.24, 0.31], belly: [0.26, 0.24, 0.32], pelvis: [0.2, 0.14, 0.26], sw: 0.32, hw: 0.14,
      arm: [0.11, 0.09, 0.09, 0.07], leg: [0.12, 0.095, 0.095, 0.07], ua: 0.3, fa: 0.28, neck: 0.09, hand: 1.4, foot: 1.3, hipY: 0.9, res: 0.012, face: { jaw: 1.3 } }, (S, sp) => {
      // the singing mouth
      S.head.sub({ t: 'ell', at: [0.13, 0.04, 0], r: [0.06, 0.045, 0.045], c: 0x1a0505, k: 0.015 });
      // the choir: small heads pushing out of the chest and belly, mouths open
      const spots = [[0.32, 0.12], [0.4, -0.1], [0.26, -0.2], [0.18, 0.2], [0.12, -0.05], [0.42, 0.18], [0.05, 0.2], [0.02, -0.18], [0.3, 0.0], [0.15, 0.08], [0.22, -0.26], [0.36, 0.25]];
      spots.forEach(([y, z], i) => {
        const R = y > 0.2 ? sp.chest : sp.belly, ry = y > 0.2 ? 0.3 : 0.1;
        const x = R[0] * Math.sqrt(Math.max(0.05, 1 - (z / R[2]) ** 2 - ((y - ry) / R[1]) ** 2)) + 0.025;
        const s = 1.1 + (i % 3) * 0.15;
        S.torso.add({ t: 'ell', at: [x, y, z], r: [0.055 * s, 0.065 * s, 0.052 * s], c: pale, pat: 'skin', k: 0.025 })
          .sub({ t: 'ell', at: [x + 0.05 * s, y - 0.025 * s, z], r: [0.014 * s, 0.016 * s, 0.013 * s], c: 0x3a0a0a, k: 0.006 })
          .sub({ t: 'sph', at: [x + 0.05 * s, y + 0.018 * s, z + 0.02 * s], r: 0.008 * s, c: 0x3a2a24, k: 0.004 })
          .sub({ t: 'sph', at: [x + 0.05 * s, y + 0.018 * s, z - 0.02 * s], r: 0.008 * s, c: 0x3a2a24, k: 0.004 });
      });
      // a choir robe from the waist down, a stole, bare feet
      robe(S, 0x4a2020, 0.9, 0.3);
      S.torso.add({ t: 'tor', at: [0.0, 0.5, 0], R: 0.2, r: 0.04, c: 0xd8ccb0, pat: 'cloth', k: 0.03, rot: [0, 0, -0.3] });
      for (const s of [1, -1]) S.torso.add({ t: 'cap', a: [0.15, 0.52, 0.12 * s], b: [0.3, 0.0, 0.14 * s], r1: 0.035, c: 0x7c1d19, pat: 'cloth', k: 0.02 });
      S.pelvis.add({ t: 'tor', at: [0, 0.06, 0], R: sp.pelvis[2] + 0.03, r: 0.02, c: 0x9a8a64, pat: 'rope', k: 0.008 });
    });
  },
  // The Rival: another host, armoured, red-cloaked, a crown of iron spikes and the red worm in its skull
  rivalParasite() {
    return make({ skin: 0x9a8a7a, scale: 1.08, eyes: 0xff3a2a, eyeGlow: true, chest: [0.16, 0.18, 0.21], gloves: C.steelDark, face: { jaw: 1.15, brow: 1.3 } }, (S, sp) => {
      const plate = 0x5e6468, red = 0x6a1414;
      D.torsoCoat(S, sp, C.mail, 'mail', 0.018);
      S.torso.add({ t: 'ell', at: [0.03, 0.28, 0], r: [0.19, 0.22, 0.24], c: plate, pat: 'metal', k: 0.03, below: 0.44, above: 0.06 })
        .paint({ t: 'box', at: [0.2, 0.25, 0], h: [0.06, 0.22, 0.03], c: red, pat: 'cloth' });
      for (const [U, F] of [[S.uaN, S.faN], [S.uaF, S.faF]]) {
        D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.016, C.mail, 'mail');
        U.add({ t: 'ell', at: [0, -0.02, 0], r: [0.12, 0.09, 0.12], c: plate, pat: 'metal', k: 0.01, above: -0.06 });
        for (let i = 0; i < 3; i++) U.add({ t: 'cap', a: [-0.02 + i * 0.03, 0.05, 0], b: [-0.04 + i * 0.03, 0.15, 0], r1: 0.016, r2: 0.002, c: C.steelDark, pat: 'metal', k: 0.006 });
        F.add({ t: 'cap', a: [0, -sp.fa * 0.25, 0], b: [0, -sp.fa + 0.01, 0], r1: sp.arm[2] + 0.02, r2: sp.arm[3] + 0.02, c: plate, pat: 'metal', k: 0.01 });
      }
      // a torn red cloak down the back
      S.torso.add({ t: 'box', at: [-0.2, 0.0, 0], h: [0.025, 0.5, 0.2], r: 0.02, c: red, pat: 'cloth', k: 0.05, ragged: [-0.5, 0.1, 10], rot: [0, 0, -0.12] });
      D.skirt(S, sp, 0.02, -0.3, 0.16, 0.2, C.mail, 'mail', 0.02, 0.03);
      D.skirt(S, sp, 0.05, -0.42, 0.19, 0.24, red, 'cloth', 0.08, 0.03);
      D.belt(S, sp, C.leatherDark);
      for (const P of [S.thN, S.thF]) P.cover({ c: C.mail, pat: 'mail', puff: 0.014 });
      for (const P of [S.shN, S.shF]) P.add({ t: 'cap', a: [0.02, 0.0, 0], b: [0.02, -sp.sh + 0.06, 0], r1: sp.leg[2] + 0.02, r2: sp.leg[3] + 0.018, c: plate, pat: 'metal', k: 0.02 });
      D.boots(S, sp, C.steelDark);
      // bare-headed, a crown of iron spikes, a long scar
      D.hair(S.head, 0x1a1210, false);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; S.head.add({ t: 'cap', a: [-0.012 + Math.cos(a) * 0.105, 0.2, Math.sin(a) * 0.1], b: [-0.012 + Math.cos(a) * 0.12, 0.3 + (i % 2) * 0.05, Math.sin(a) * 0.115], r1: 0.014, r2: 0.002, c: C.steelDark, pat: 'metal', k: 0.006 }); }
      S.head.add({ t: 'tor', at: [-0.012, 0.2, 0], R: 0.108, r: 0.014, c: C.steelDark, pat: 'metal', k: 0.006 });
      D.scar(S.head, 0.085, 0.22, 0.06);
    }, { weapon: 'axe' });
  },
});
