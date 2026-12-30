// The Flesh Colossus: the frailest of the sons, a thin monk he crept into, the hunger for faith; how he swallowed a whole monastery, brother after brother; and how he
// spits them out again, after you.
import { R, THREE, V, S, person, foe, stand, act, blend, keyed, gait, idle, bugs, child, along, halo, coil, spray, chestOf, lit, flick } from './falls.js';
import { boss, stage, mist, dust, cam, pose, breathe } from './sons.js';
import { ACT } from './moves.js';
import { clamp, mix, smooth, noise, rng, TAU } from './props.js';

const KINDS = ['flesh_maggot', 'flesh_half', 'flesh_throats', 'flesh_mantis', 'flesh_beetle', 'flesh_twins', 'flesh_moth'], GREEN = 0x3cff70, p1 = V(), p2 = V();
const colossus = (b, q, t, k = 1) => { breathe('colossus', q, t, k); pose(b, q); ACT.colossus(b, q); };
const church = (t, o = {}) => ({ key: [0xffc78a, 2.0], from: [-6, 9, 9], aim: [0, 1.5, 0], hemi: [0x8a8aa8, 0x4a3626, 0.9], moon: [0xffcf9a, 2.0], moonAt: [4, 8, -9], ...o });
const KNEEL = { hy: -0.43, hf: 0.02, hx: 0.04, fL: -0.42, fR: -0.40, yL: 0.05, yR: 0.05, tx: 0.14, nx: 0.4, lx: -0.62, el: -1.5, lz: 0.3, rx: -0.62, er: -1.5, rz: -0.3 };
const BROTHERS = 8;

export default {
  need: ['choirColossus', 'film_monk', 'film_brotherA', 'film_brotherB', ...KINDS],
  fade: (t) => smooth(0, 0.6, t) * (1 - smooth(17.3, 17.52, t) * (1 - smooth(17.58, 17.8, t))) * (1 - smooth(21.95, 22.25, t)) * (t > 12.4 && t < 17.55 ? 1 - 0.34 * smooth(12.6, 16.6, t) : 1),
  async sets() {
    await stage('church', 'celest', (st) => {
      st.monk = person('film_monk'); st.add(st.monk.root); st.br = Array.from({ length: BROTHERS }, (_, i) => { const b = person(i % 3 === 1 ? 'film_brotherB' : 'film_brotherA'); st.add(b.root); return b; });
      st.worm = st.add(child(0.034, { color: 0x4f9a5c, pale: 0xcfe0a8, glow: 0.14 })); st.coil = st.add(coil()); st.glow = st.add(halo(GREEN, 1)); st.m = boss('choirColossus', 0, 0, 0); st.add(st.m.root); st.m.full = st.m.inner.scale.x;
      // the shadow of what he is to be: flat and black, on the wall
      st.sh = boss('choirColossus', 0, -3.1, 0); st.add(st.sh.root); st.sh.root.traverse(o => { if (o.isMesh) { shade(o); o.castShadow = false; } if (o.isSprite) o.visible = false; }); st.sh.full = st.sh.inner.scale.x;
      st.gore = Array.from({ length: BROTHERS }, (_, i) => st.add(spray(150, 40 + i, { up: 2.6, out: 1.9, size: 0.02, r: 0.25, k: 0.9, color: 0x5a0d0a, normal: true, spread: 0.18 }))); dust(st, 260, [[-6, 0, -4], [6, 5, 7]], 0xffc070, 0.012, 5, 0.6); mist(st, [[0, 0.7, -2.4, 18, 2.4, 0x5a4634, 0.28, 3]]);
    });
    await stage('maw', 'maw', (st) => {
      st.m = boss('choirColossus', 0, -2.9, 0); st.add(st.m.root); st.p = ROW.map(([k, x, z, v, u]) => { const b = foe(k); b.at = { x, z, v, u }; st.add(b.root); return b; }); st.bugs = st.add(bugs(BUGS.length)); st.gush = [0, 1, 2].map((i) => st.add(spray(420, 60 + i, { up: 1.8, out: 1.0, dz: 4.6, dx: (i - 1) * 1.6, size: 0.024, r: 0.16, k: 0.85, color: 0x4d0b08, normal: true, spread: 1.6 })));
      mist(st, [[0, 0.9, 1.4, 18, 2.6, 0x5a2420, 0.3, 2], [-3, 1.4, -2.0, 18, 3.6, 0x6a2c24, 0.45, 7]]); dust(st, 220, [[-7, 0, -4], [7, 6, 5]], 0xff7a50, 0.013, 5, 0.7);
    });
  },
  shots: [
    // "The Flesh Colossus." a worm as long as a finger, in a great clean church
    { id: 'nave', len: 3.1, st: 'church', N: 6, cam: [[0, cam(1.0, 1.0, 5.7, 0.15, 0.36, 2.0, 46, { lens: 0.02, focus: 2.4 })], [3.1, cam(0.5, 0.2, 4.95, 0.02, 0.27, 2.6, 40, { lens: 0.022, focus: 1.35 })]], go(t, lt, st) {
      quiet(st, t); crawl(st, t, 0.3 + lt * 0.12, 0, -1.0); lit(church(t, { spot: [GREEN, 0.5, V(st.worm.mid.x, 0.35, st.worm.mid.z), 2.4], fill: [0xff9a4c, 3.2 * flick(t), [-2.4, 2.4, 1.0], 11] })); st.glow.at(p1.copy(st.worm.mid).setY(0.1), 0.45, 0.05); } },
    // "The frailest of my sons." it trembles; somebody comes to pray
    { id: 'frail', len: 2.9, st: 'church', N: 8, cam: [[0, cam(0.52, 0.13, 5.62, -0.02, 0.13, 4.72, 34, { lens: 0.022, focus: 0.95 })], [1.9, cam(0.46, 0.13, 5.55, -0.02, 0.16, 4.70, 34, { lens: 0.022, focus: 0.95 }), 'l'], [2.9, cam(0.42, 0.15, 5.52, -0.02, 0.30, 4.3, 37, { lens: 0.022, focus: 1.9 })]], hand: 0.35, go(t, lt, st) {
      quiet(st, t); crawl(st, t, 0.66 + 0.05 * smooth(0, 0.8, lt), smooth(0.9, 1.5, lt)); const m = st.monk, d = Math.min(1, lt / 1.55), z = mix(1.2, 3.35, d), k = smooth(1.6, 2.5, lt); m.root.visible = true; stand(m, -0.12, 0, z, 0.08, 1); act(m, t, blend(gait(m, z, 1.2, { nod: 0.25 }), { ...KNEEL, hz: 0 }, k));
      lit(church(t, { spot: [GREEN, 0.42, V(st.worm.head.x + 0.1, 0.34, st.worm.head.z + 0.2), 1.6], fill: [0xff9a4c, 3.4 * flick(t), [-1.4, 1.6, 4.0], 8] })); st.glow.at(p1.copy(st.worm.mid).setY(0.1), 0.3, 0.05); } },
    // "He took the body of a monk."
    { id: 'taken', len: 2.65, st: 'church', N: 6, cam: [[0, cam(0.85, 0.62, 5.75, -0.05, 0.62, 3.5, 41, { lens: 0.028 })], [1.1, cam(0.66, 0.8, 5.5, -0.1, 0.92, 3.4, 37, { lens: 0.028 })], [2.65, cam(0.34, 0.92, 5.2, -0.1, 1.05, 3.3, 35, { lens: 0.028 })]], go(t, lt, st) {
      quiet(st, t); const m = st.monk, hit = smooth(1.02, 1.2, lt), o = smooth(1.05, 1.6, lt), tr = hit * (1 - 0.6 * smooth(1.7, 2.6, lt)); m.root.visible = true; stand(m, -0.12, 0, 3.35, 0.08, 1);
      act(m, t, blend({ ...KNEEL, nx: 0.4 + 0.02 * Math.sin(t * 2) }, { ...KNEEL, tx: -0.3 + 0.05 * tr * Math.sin(t * 31), nx: -0.62 + 0.06 * tr * Math.sin(t * 27), nz: 0.12 * Math.sin(t * 9) * tr, lx: -0.55, el: -0.75, lz: -0.75, rx: -0.55 + 0.1 * tr * Math.sin(t * 29), er: -0.75, rz: 0.75 }, o));
      const w = st.worm, k = smooth(0, 1.08, lt), way = CLIMB; w.visible = lt < 1.12; w.lay((s, out) => { way(mix(-0.05, 1.0, k) * 0.72 + s * 0.27, out); out.x += 0.02 * Math.sin(s * 12 - t * 12) * (1 - k * 0.7); return out; }, t * 1.6);
      st.k = { g: smooth(0.98, 1.3, lt) * (0.85 + 0.15 * Math.sin(t * 9)) }; lit(church(t, { spot: [GREEN, 0.3 + 1.5 * st.k.g, chestOf(m, 0.32, 0.55, p1), 4], fill: [0xff9a4c, 4.2 * flick(t), [-1.9, 1.9, 5.0], 9], edge: [0xffb46a, 3, [1.6, 2.3, 2.0], 7] })); },
      late(t, lt, st) { chestOf(st.monk, 0.32, 0.13, p1); st.coil.at(p1, 0.085, st.k.g * 0.75, t); st.glow.at(p1, 1.1, st.k.g * 0.09); } },
    // "But religion is the most corrupting of powers." he preaches, and what stands behind him on the wall is not a thin man's shadow
    { id: 'zeal', len: 3.75, st: 'church', N: 5, cam: [[0, cam(-0.75, 1.15, 4.6, 0.02, 1.5, -1.7, 40, { lens: 0.03 })], [3.75, cam(-0.1, 0.85, 4.1, 0.02, 2.25, -1.7, 50, { lens: 0.03 })]], go(t, lt, st) {
      const m = st.monk, g = smooth(0.4, 3.5, lt), beat = Math.sin(t * 7); st.worm.visible = false; st.m.root.visible = false; m.root.visible = true; stand(m, 0, 0, -1.7, 0.1 + 0.12 * Math.sin(t * 1.3), 1 + 0.12 * g); m.torso.scale.set(1 + 0.62 * g + 0.04 * beat * g, 1 + 0.1 * g, 1 + 0.75 * g + 0.05 * beat * g); m.head.scale.set(1 / m.torso.scale.x, 1 / m.torso.scale.y, 1 / m.torso.scale.z);
      act(m, t, blend({ hy: -0.02, fL: 0.05, fR: -0.05, tx: 0.05, nx: -0.1, lx: -1.0, el: -0.9, lz: -0.2, rx: -1.0, er: -0.9, rz: 0.2 }, { hy: -0.02, fL: 0.1, fR: -0.1, tx: -0.24 + 0.04 * Math.sin(t * 5), nx: -0.12, ny: 0.12 * Math.sin(t * 2.2), lx: -2.15 + 0.12 * Math.sin(t * 3.1), el: -0.35, lz: -0.75, rx: -2.15 + 0.12 * Math.sin(t * 2.7 + 1), er: -0.35, rz: 0.75 }, smooth(0.1, 1.0, lt)));
      st.br.forEach((b, i) => { b.root.visible = true; const q = i % 2 ? 1 : -1, r = i >> 1, x = q * (1.25 + r * 0.72), z = 0.5 + r * 0.55 + 0.1 * Math.sin(i * 5); stand(b, x, 0, z, Math.PI + q * 0.45, 1); act(b, t + i, { ...KNEEL, tx: 0.16 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.9 + i * 1.3)), nx: -0.05 + 0.15 * Math.sin(t * 1.9 + i), lx: -1.35, el: -0.75, lz: -0.05 }); });
      const s = st.sh, z = mix(0.3, 1.22, g ** 1.4); s.root.visible = true; s.inner.scale.setScalar(s.full * z); s.root.scale.set(1 + 0.03 * Math.sin(t * 13), 1, 1); s.root.position.set(0.1, -0.1, 0); colossus(s, { gx: -2.6 * z, gy: 3.6 * z + 0.2 * beat, gz: 0.4, ax: 2.7 * z, ay: 3.9 * z, az: 0.4, tx: -0.1, nx: -0.2, ny: 0.2 * Math.sin(t * 1.4) }, t); s.root.position.z = -3.55; s.root.scale.z = 0.03;
      const f = flick(t * 1.2); lit(church(t, { key: [0xffa860, 4.2 * f], from: [0.4, 1.1, 13], aim: [0, 2.2, -3], hemi: [0x7a7a98, 0x4a3022, 0.6], moon: [0xffcf9a, 1.2], fill: [0xff8a3c, 2.5 * f, [0, 0.9, 2.6], 9], spot: [GREEN, 0.5 + 0.35 * g, chestOf(m, 0.32, 0.6, p1), 2.6] })); },
      late(t, lt, st) { chestOf(st.monk, 0.32, 0.16, p1); const k = 0.7 + 0.3 * Math.sin(t * 7); st.coil.at(p1, 0.1 * (1 + 0.4 * lt / 3.7), 0.6 * k, t); st.glow.at(p1, 1.2, 0.07 * k); } },
    // "In his hunger for faith, he swallowed his entire monastery."
    { id: 'swallow', len: 5.15, st: 'church', N: 5, cam: [[0, cam(2.3, 1.5, 6.3, 0.0, 1.45, -1.0, 42, { lens: 0.03 })], [2.6, cam(0.9, 1.15, 6.0, 0, 1.75, -1.0, 44, { lens: 0.03 })], [5.15, cam(-0.2, 0.9, 5.0, 0, 2.5, -1.0, 50, { lens: 0.03 })]], shake: (lt) => EAT.reduce((a, e) => a + (lt > e ? 0.32 * Math.exp(-(lt - e) * 9) : 0), 0), go(t, lt, st) {
      const m = st.m, n = EAT.reduce((a, e) => a + smooth(e - 0.05, e + 0.3, lt), 0) / BROTHERS, gulp = EAT.reduce((a, e) => a + (lt > e ? Math.sin((lt - e) * 20) * Math.exp(-(lt - e) * 5) : 0), 0), sc = mix(0.5, 1.0, n), Z = -1.3; st.coil.visible = st.glow.visible = st.worm.visible = st.monk.root.visible = st.sh.root.visible = false; m.root.visible = true; m.inner.scale.set(m.full * sc * (1 + 0.05 * gulp), m.full * sc * (1 - 0.03 * gulp), m.full * sc * (1 + 0.05 * gulp)); m.root.position.set(0, 0, Z);
      // each hand is out for the next one, and takes him in
      const H = { L: V(1.6 * sc, 1.5 * sc, Z + 1.6 * sc), R: V(-1.6 * sc, 1.5 * sc, Z + 1.6 * sc) }; st.br.forEach((b, i) => {
        const s = i % 2 ? 1 : -1, e = EAT[i], far = 3.9 + 0.3 * (i >> 1), k = clamp(lt / (e - 0.42)), pull = smooth(e - 0.42, e + 0.02, lt), R0 = 1.25 * sc, x = s * mix(far, R0, k), z = mix(2.6 - (i >> 1) * 0.35, Z + 1.35 * sc, k); b.root.visible = lt < e + 0.02; const yaw = Math.atan2(-x, Z - z); stand(b, x * (1 - 0.7 * pull), 1.0 * sc * pull, mix(z, Z + 0.25, pull), yaw, 1 - 0.3 * pull); const d = (1 - k) * -4;
        act(b, t, blend(gait(b, d + 9, 0.9 + 0.2 * (i % 3), { u: i * 0.13, nod: -0.2 }), { hy: 0.02, tx: 0.7, nx: -0.7, lx: -2.6, el: -0.2, lz: -0.3, rx: -2.4, er: -0.3, rz: 0.4, fL: -0.35 + 0.3 * Math.sin(t * 20), fR: -0.35 - 0.3 * Math.sin(t * 20), yL: 0.25, yR: 0.3 }, pull));
        const near = smooth(e - 0.75, e - 0.35, lt) * (1 - smooth(e, e + 0.25, lt)); if (near > 0) H[s > 0 ? 'L' : 'R'].lerp(p1.set(b.root.position.x + s * 0.2, b.root.position.y + 1.2, b.root.position.z + 0.15), near); st.gore[i].position.set(s * 0.5 * sc, 1.5 * sc, Z + 0.85 * sc); st.gore[i].tick(lt - e + 0.02); });
      colossus(m, { gx: H.R.x, gy: H.R.y, gz: H.R.z, ax: H.L.x, ay: H.L.y, az: H.L.z, tx: 0.12 - 0.1 * n, nx: -0.1 - 0.25 * smooth(4.2, 5, lt), ny: 0.25 * Math.sin(t * 2.6), tz: 0.06 * Math.sin(t * 2.1), organx: 0.06 * gulp }, t);
      const dk = 1 - 0.55 * n, f = flick(t * 1.3); lit(church(t, { key: [0xffb070, 2.6 * dk], hemi: [0x8a7a88, 0x4a2a20, 0.85 * dk], moon: [0xff9a70, 2.2], fill: [0xff6a30, 5.5 * f * (0.6 + 0.4 * n), [0, 0.8, 2.6], 11], edge: [0xff4a28, 5 * n, [2.6, 3.2, -2.4], 9], spot: [0xff2a18, 2.2 * n + 0.6 * Math.abs(gulp), V(0, 1.9 * sc, Z + 1.9 * sc), 6] })); } },
    // "Now he spits them out and sends them after you."
    { id: 'spew', len: 4.85, st: 'maw', N: 5, cam: [[0, cam(1.1, 1.35, 4.9, 0.05, 2.55, -2.6, 46, { lens: 0.03 })], [1.6, cam(0.5, 1.05, 5.9, 0.05, 2.1, -2.6, 48, { lens: 0.03 })], [4.85, cam(-0.1, 1.15, 6.2, 0, 1.75, -2.6, 49, { lens: 0.03, roll: 0.03 })]], shake: (lt) => 0.3 * smooth(0.1, 0.4, lt) * (1 - smooth(1.2, 2, lt)) + 0.2 * smooth(3.6, 4.6, lt), go(t, lt, st) {
      const m = st.m, o = smooth(0.0, 0.3, lt), h = Math.sin(t * 15) * (1 - smooth(1.4, 2.2, lt)); colossus(m, { gx: -2.5, gy: 2.6 + 0.4 * Math.sin(t * 2.3), gz: -1.0, ax: 2.6, ay: 2.8 + 0.4 * Math.sin(t * 2 + 1), az: -1.0, tx: mix(-0.3, 0.3, o) + 0.05 * h, hf: 0.1 * o, nx: mix(-0.4, -0.15, o) + 0.08 * h, ny: 0.2 * Math.sin(t * 3), organx: 0.12 * h }, t);
      st.gush.forEach((g, i) => { g.position.set((i - 1) * 0.75, i === 1 ? 3.0 : 2.3, -1.7); g.tick(lt - 0.12 - i * 0.12); });
      BUGS.forEach((b, i) => { const a = lt - b.t0, fl = 0.62; if (a < 0) { st.bugs.put(i, 0, -9, 0, 0, 0.001); return; } const u = clamp(a / fl), x0 = b.m * 0.75, y0 = b.m ? 2.3 : 3.0, x1 = b.x, z1 = b.z; if (u < 1) st.bugs.put(i, mix(x0, x1, u), mix(y0, 0.04, u * u) + 0.5 * Math.sin(u * Math.PI) * b.h, mix(-1.7, z1, u), b.a * 6 + a * 14, b.s, 0, a * 11); else { const r = a - fl, z = z1 + r * b.v, x = x1 * (1 + 0.08 * r) + 0.22 * Math.sin(r * 2.2 + b.a * 9); st.bugs.put(i, x, 0.03, z, 0.35 * Math.cos(r * 2.2 + b.a * 9), b.s, r * 34 + i); } }); st.bugs.done();
      for (const b of st.p) { const a = b.at, born = a.u * 0.9, q = smooth(0.15 + born * 0.6, 1.1 + born * 0.6, lt), d = Math.max(0, lt - 0.5 - born * 0.5) * a.v, z = a.z + d, big = b.kind === 'flesh_beetle' || b.kind === 'flesh_twins'; stand(b, a.x * mix(0.35, 1, q), 0, mix(-2.2, z, q), -a.x * 0.05, mix(0.55, 1, q)); const leap = b.kind === 'flesh_mantis' ? smooth(3.75, 4.6, lt) : 0, claw = clamp((lt - 1.4) / 1.5);
        if (b.kind === 'flesh_moth') { b.root.position.y = mix(0.4, 1.7, q) + 0.2 * Math.sin(t * 2.2 + a.u * 9); act(b, t, idle(t, a.u * 7, { lx: -0.9, rx: -0.9 })); }
        else { let P = blend({ hy: -0.34, tx: 1.0, nx: -0.3, lx: -0.9, el: -0.6, rx: -0.9, er: -0.6, fL: 0.1, fR: -0.2 }, gait(b, d, a.v, { u: a.u, heavy: big ? 1 : 0, claw: ['flesh_maggot', 'flesh_half', 'flesh_mantis'].includes(b.kind) ? 0.3 + 0.7 * claw : 0 }), smooth(0.75 + born * 0.6, 1.5 + born * 0.6, lt)); if (leap) { P = blend(P, { hy: 0.03, tx: 0.55, nx: -0.5, lx: -1.95, lz: -0.3, el: -0.35, rx: -2.1, rz: 0.3, er: -0.3, fL: -0.45, yL: 0.3, fR: -0.7, yR: 0.35 }, leap); b.root.position.set(mix(b.root.position.x, -0.05, leap), -0.95 * leap, z + 0.9 * leap * leap); } act(b, t, P); } }
      const f = flick(t * 1.4); lit({ key: [0xffa070, 2.2], from: [-7, 10, 11], aim: [0, 1.5, 0], hemi: [0x8a6a78, 0x4a241c, 1.0], moon: [0xff8a60, 3.4], moonAt: [5, 8, -11], fill: [0xff7040, 5.5 * f, [0.5, 1.3, 4.4], 11], edge: [0xff5030, 6, [-2.8, 3, -3.6], 10], spot: [0x8fe88a, 1.2, V(0, 2.4, -1.2), 6] }); } },
  ],
};
// when each brother is swallowed
export const EAT = [0.85, 1.35, 1.95, 2.4, 2.95, 3.35, 3.8, 4.2];
const CLIMB = along([V(0.55, 0.03, 4.75), V(0.3, 0.03, 4.35), V(0.12, 0.04, 4.02), V(-0.02, 0.16, 3.86), V(-0.1, 0.42, 3.78), V(-0.12, 0.62, 3.68), V(-0.13, 0.8, 3.6), V(-0.1, 0.92, 3.55)]);
const ROW = [['flesh_mantis', 0.5, 0.0, 0.85, 0.1], ['flesh_maggot', -1.35, 0.3, 0.8, 0.45], ['flesh_half', 1.75, -0.1, 0.8, 0.3], ['flesh_throats', -2.9, -0.6, 0.75, 0.2], ['flesh_beetle', 2.9, -1.3, 0.7, 0.55], ['flesh_twins', -1.75, -1.9, 0.7, 0.7], ['flesh_moth', -3.6, -1.6, 0.6, 0.35], ['flesh_moth', 3.7, -1.8, 0.6, 0.65], ['flesh_maggot', 4.2, -0.4, 0.75, 0.8], ['flesh_half', -4.3, -0.2, 0.75, 0.9]];
const _r = rng(77), BUGS = Array.from({ length: 170 }, () => ({ t0: 0.15 + _r() ** 1.3 * 2.6, m: Math.floor(_r() * 3) - 1, x: (_r() - 0.5) * 6.4, z: -1.2 + _r() * 2.6, v: 1.5 + _r() * 1.5, s: 0.5 + _r() * 0.55, a: _r(), h: _r() }));

function shade(o) { // the same body, with no light of its own: a hole in the wall
  const m = o.material, was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), n = o.material = m.clone(); n.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace(/}\s*$/, ' gl_FragColor=vec4(.010,.005,.004,1.); }'); }; n.customProgramCacheKey = () => (key ? key() : '') + 'shade';
}
function quiet(st, t) { // the brothers at their prayers, far off
  st.monk.root.visible = st.m.root.visible = st.sh.root.visible = false; st.monk.torso.scale.setScalar(1); st.monk.head.scale.setScalar(1); st.worm.visible = true; st.coil.visible = false; for (const g of st.gore) g.visible = false;
  st.br.forEach((b, i) => { b.root.visible = true; const s = i % 2 ? 1 : -1, r = i >> 1; stand(b, s * (1.7 + r * 1.05), 0, -1.7 - (r % 2) * 0.7, Math.PI - s * 0.15, 1); act(b, t * 0.6 + i, { ...KNEEL, tx: 0.2 + 0.06 * Math.sin(t * 1.2 + i), nx: 0.2, lx: -1.3, el: -0.8, lz: 0 }); });
}
function crawl(st, t, k, up, dz = 0) { // over the flags: a hump runs along it; up: it lifts its head and looks
  st.worm.lay((s, o) => { const u = k + (s - 1) * 0.36, x = mix(0.85, -0.45, u) - 0.05 + 0.045 * Math.sin(u * 17 + 0.5), z = mix(4.5, 4.85, u) + 0.06 * Math.sin(u * 11), hump = Math.max(0, Math.sin(s * 9 - t * 5.5)) ** 2 * 0.028 * (1 - up); const l = smooth(0.62, 1, s) * up; o.set(x - 0.02 * l + 0.012 * up * l * Math.sin(t * 21), 0.034 + hump + 0.15 * l, z + dz + 0.03 * l + 0.01 * l * Math.sin(t * 17)); return o; }, t);
}
