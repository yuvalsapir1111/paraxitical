// The Mother of Hooks: a young woman, the Lord's first daughter in her chest, strung up and thrown to the sea by raving madmen; what came back up; and everything
// that ever drowned, sent after you.
import { R, THREE, V, S, person, foe, stand, act, blend, keyed, gait, idle, torches, upright, sea, spray, tresses, shafts, halo, coil, chestOf, lit, flick } from './falls.js';
import { boss, stage, mist, dust, cam } from './sons.js';
import { ACT, POSES } from './moves.js';
import { pose, lerpKeys, dimsOf, breathe } from './sons.js';
import { clamp, mix, smooth, noise, chain, sag, mesh, paint, PAT, TAU } from './props.js';

const KINDS = ['sea_shackled', 'sea_netted', 'sea_cannon', 'sea_octopus', 'sea_anchor', 'sea_crab', 'sea_helmsman', 'sea_jelly'], MOB = ['host_butcher', 'host_guard', 'host_hunter', 'host_gravedigger', 'host_pilgrim', 'host_ringer'];
const GREEN = 0x3cff70, Z = [0, 0, 0, 0], FOLD = { xaN: Z, xaF: Z, xbN: Z, xbF: Z }, DRY = { drift: Z, hair: [0, 0, 0, 1] }, WET = { hair: Z, drift: [0, 0, 0, 1] };
const p1 = V(), p2 = V(), hand = (b, s, o) => { b['hand' + s].updateWorldMatrix(true, false); return b['hand' + s].getWorldPosition(o); };
// what the wind does to her hair and shift
const wind = (t, k = 1) => ({ hair: [0.1 * k + 0.05 * k * Math.sin(t * 2.3), 0.05 * Math.sin(t * 1.3), (0.10 + 0.05 * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 7.3)) * k, 1], drift: Z });
const BOUND = { hy: -0.02, fL: 0.05, fR: -0.05, tx: 0.1, nx: 0.08, lx: -0.62, el: -0.95, lz: 0.42, rx: -0.62, er: -0.95, rz: -0.42 };
const HUNG = { hy: 0, fL: -0.05, fR: 0.06, yL: 0.02, yR: 0.05, tx: -0.08, nx: 0.42, lx: -2.95, el: -0.12, lz: -0.2, rx: -2.95, er: -0.12, rz: 0.2 };
const mother = (b, q, t, k = 1) => { breathe('mother', q, t, k); pose(b, q); ACT.mother(b, q); };
const arms = (t, k, open = 0) => { const w = (a, i) => a + 0.09 * k * Math.sin(t * 1.9 + i * 1.7) + 0.04 * k * Math.sin(t * 4.3 + i); return { xaFx: w(-0.35 * open, 0), xaFy: w(0.2 * open, 1), xaNx: w(-0.35 * open, 2), xaNy: w(-0.2 * open, 3), xbFx: w(-0.5 * open, 4), xbFy: w(0.25 * open, 5), xbNx: w(-0.5 * open, 6), xbNy: w(-0.25 * open, 7) }; };
const night = (t, o = {}) => ({ key: [0xffb070, 1.5], from: [-6, 9, 9], aim: [0, 1.5, 0], hemi: [0x6f88b4, 0x3a3028, 0.95], moon: [0x9fc0ff, 3.4], moonAt: [5, 9, -9], ...o });

export default {
  need: ['motherHooks', 'film_maiden', ...KINDS, ...MOB],
  fade: (t) => smooth(0, 0.55, t) * (1 - smooth(8.62, 8.84, t) * (1 - smooth(8.9, 9.3, t))) * (1 - smooth(21.15, 21.45, t)),
  async sets() {
    // the quay, by night
    await stage('quay', 'hooks', (st) => { 
      st.girl = person('film_maiden'); st.add(st.girl.root); st.mob = MOB.map((k) => { const b = person(k); st.add(b.root); return b; }); torches(st, st.mob);
      st.ch = [0, 1].map(() => st.add(chain([V(0, 0, 0), V(0, 1, 0)], 0.075))); st.coil = st.add(coil()); st.glow = st.add(halo(GREEN, 1)); mist(st, [[0, 0.8, 3.2, 16, 2.6, 0x2a3a48, 0.32, 2], [-3, 1.2, -2.6, 16, 3.4, 0x31424e, 0.4, 7]]); dust(st, 240, [[-7, 0, -4], [7, 6, 5]], 0xffa860, 0.014, 5, 0.9);
    });
    // black water, from above
    await stage('drop', null, (st) => {
      st.girl = person('film_maiden'); st.add(st.girl.root); st.locks = st.add(tresses(110, 0.8)); st.sea = st.add(sea(260, 260, { deep: 0x050d12, moon: 0x86a2ba, fire: 0xff8a3a }), (t) => st.sea.tick(t)); st.sp = [st.add(spray(620, 7, { up: 6.4, out: 1.3, size: 0.034, r: 0.45, k: 0.5 })), st.add(spray(420, 9, { up: 3.2, out: 3.0, size: 0.026, r: 0.7, k: 0.45 }))]; st.ch = [0, 1].map(() => st.add(chain([V(0, 0, 0), V(0, 1, 0)], 0.075)));
    });
    // and under it
    await stage('deep', null, (st) => {
      const bg = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uG: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; uniform float uG; void main(){ float u=p.y*.5+.5; vec3 c=mix(vec3(.002,.006,.010),vec3(.024,.080,.115),pow(u,3.2)*1.35); c=mix(c,vec3(.01,.09,.045),uG*(1.-u)*.6); gl_FragColor=vec4(c,1.); }' })); bg.renderOrder = -5; st.add(bg); st.bg = bg;
      st.girl = person('film_maiden'); st.add(st.girl.root); st.locks = st.add(tresses(150, 0.95)); st.coil = st.add(coil()); st.glow = st.add(halo(GREEN, 1)); st.sh = st.add(shafts([[-2.6, 4.2, -3, 1.6, 11, 0.24], [-0.6, 4.6, -4, 2.4, 12, 0.2], [1.6, 4.4, -2.6, 1.1, 11, 0.16], [3.4, 4.4, -4.5, 2.2, 12, 0.12], [0.4, 4.4, 0.9, 0.7, 10, 0.2]], 0x3f7f96, 0.3), (t) => st.sh.tick(t));
      st.ch = [0, 1].map(() => st.add(chain([V(0, 0, 0), V(0, 1, 0)], 0.075))); dust(st, 520, [[-5, -3, -4], [5, 6, 3]], 0x9fd0dc, 0.013, 5, 1.6); dust(st, 160, [[-1.2, -2, -1], [1.2, 6, 1.2]], 0xc8e8f0, 0.03, 15, 7);
      st.jel = [0, 1, 2].map(() => { const b = foe('sea_jelly'); st.add(b.root); return b; });
    });
    // the same quay, drowned
    await stage('flood', null, (st) => { for (const o of S.stages.quay.built) st.add(o.clone());
      st.m = boss('motherHooks', 0, -0.6, 0.1); st.add(st.m.root); st.sea = st.add(sea(60, 30, { deep: 0x06141a, alpha: '1.' }), (t) => st.sea.tick(t)); st.sea.position.y = 0.62;
      st.sp = [st.add(spray(1500, 3, { up: 8, out: 2.4, size: 0.027, r: 1.1, k: 0.5, spread: 0.6 })), st.add(spray(1000, 5, { up: 4.5, out: 4.0, size: 0.022, r: 1.4, k: 0.42, spread: 0.7 }))]; st.drip = st.add(spray(500, 11, { up: -0.2, out: 0.35, size: 0.016, r: 1.3, k: 0.4, spread: 1.7, g: 7 }));
      st.p = ['sea_octopus', 'sea_octopus', 'sea_jelly', 'sea_jelly', 'sea_netted', 'sea_shackled'].map((k) => { const b = foe(k); st.add(b.root); return b; }); st.glow = st.add(halo(GREEN, 1)); mist(st, [[0, 1.2, 2.6, 18, 2.4, 0x35505c, 0.35, 2], [2, 1.6, -3, 18, 4, 0x3a5562, 0.42, 7]]);
    });
    // the shore where all ships end: her host
    await stage('shore', 'wreck', (st) => {
      st.m = boss('motherHooks', 0.2, -4.4, 0); st.add(st.m.root); st.sea = st.add(sea(60, 30, { deep: 0x071318, alpha: '.93' }), (t) => st.sea.tick(t)); st.sea.position.y = 0.2; st.p = ROW.map(([k, x, z, v, u]) => { const b = foe(k); b.at = { x, z, v, u }; st.add(b.root); return b; }); st.glow = st.add(halo(GREEN, 1));
      mist(st, [[0, 1.1, 2.4, 18, 2.6, 0x35505c, 0.3, 2], [-3, 1.5, -1.4, 18, 3.6, 0x3a5562, 0.5, 7], [3, 1.9, -5.4, 20, 4.4, 0x3f5c6a, 0.55, 12]]); dust(st, 200, [[-7, 0, -4], [7, 6, 5]], 0x8fb8c8, 0.013, 5, 0.3);
    });
  },
  shots: [
    // "The Mother of Hooks." a girl in irons at the end of the quay
    { id: 'girl', len: 2.5, st: 'quay', N: 7, cam: [[0, cam(1.9, 1.35, 5.6, -0.15, 1.75, -0.6, 36, { lens: 0.05 })], [2.5, cam(1.15, 1.45, 3.6, -0.05, 1.62, -0.4, 33, { lens: 0.05 }), 'l']], go(t, lt, st) {
      const g = stand(st.girl, 0, 0, -0.4, 0.35); act(g, t, { ...BOUND, ...FOLD, ...wind(t), nx: mix(0.36, 0.02, smooth(0.7, 2.2, lt)), ny: mix(-0.25, 0.15, smooth(0.6, 2.3, lt)), tz: 0.03 * Math.sin(t * 1.3), tx: 0.1 + 0.03 * Math.sin(t * 3) });
      mobStand(st, t, [[-2.6, 0.5, 1.7], [-3.6, -1.1, 1.3], [2.9, -1.7, -0.9], [3.7, -0.5, -1.3], [-1.9, -2.3, 0.7], [1.9, -2.7, -0.5]]); irons(st, V(-3.4, 3.6, -2.2), V(3.4, 3.6, -2.2), 0.9); worm(st, t, 0.35 + 0.25 * Math.sin(t * 4), 0.075);
      const f = flick(t); lit(night(t, { fill: [0xff8a3c, 9 * f, [-2.4, 2.6, 1.0], 12], edge: [0xff9a50, 7 * flick(t, 3), [2.8, 2.5, -1.4], 11], spot: [GREEN, 0.5, chestOf(g, 0.3, 0.5, p1), 3] })); } },
    // "My first daughter." what lives in her
    { id: 'heart', len: 2.1, st: 'quay', N: 9, cam: [[0, cam(0.62, 1.72, 1.55, 0.02, 1.56, -0.4, 34, { lens: 0.035 })], [2.1, cam(0.4, 1.66, 1.2, 0.02, 1.57, -0.4, 33, { lens: 0.035 }), 'l']], go(t, lt, st) {
      const g = stand(st.girl, 0, 0, -0.4, 0.12), k = smooth(0.1, 1.1, lt); act(g, t, { ...BOUND, ...FOLD, ...wind(t), lx: -0.35, el: -0.7, rx: -0.35, er: -0.7, nx: mix(0.05, 0.3, smooth(0.5, 1.3, lt)), ny: mix(0.12, -0.05, k), tx: 0.05 + 0.03 * Math.sin(t * 4) });
      mobStand(st, t, [[-2.2, -1.6, 0.9], [-3.4, -2.1, 0.8], [2.1, -2.0, -0.7], [3.2, -1.6, -0.9], [-1.3, -3.0, 0.4], [1.3, -3.2, -0.3]]); irons(st, V(-3.4, 3.4, -2.2), V(3.4, 3.4, -2.2), 0.9); worm(st, t, k * (0.62 + 0.18 * Math.sin(t * 7)), 0.085, 2.1);
      lit(night(t, { fill: [0xff8a3c, 7 * flick(t), [-2.2, 2.5, 0.6], 10], edge: [0xff9a50, 7 * flick(t, 3), [2.2, 2.4, -1.6], 10], spot: [GREEN, 0.55 * k * (0.85 + 0.15 * Math.sin(t * 7)), chestOf(g, 0.34, 0.42, p1), 3.2] })); } },
    // "Strung up ..." by raving madmen
    { id: 'strung', len: 2.15, st: 'quay', cam: [[0, cam(-1.15, 0.8, 4.7, 0.05, 2.2, -1.2, 46, { lens: 0.04, roll: -0.03 })], [2.15, cam(-0.75, 0.75, 4.3, 0.05, 2.95, -1.2, 47, { lens: 0.04, roll: 0.02 }), 'l']], hand: 2.2, go(t, lt, st) {
      const tug = lt * 1.65, up = (Math.floor(tug) + smooth(0, 0.62, tug % 1)) * 0.52 + 0.05, sw = 0.09 * Math.sin(t * 3.4), g = stand(st.girl, sw * 0.6, up, -1.2, 0.2 + 0.25 * Math.sin(t * 1.7)), kick = 1 - smooth(1.2, 2.1, lt) * 0.6; g.root.rotation.z = sw;
      act(g, t, { ...HUNG, ...FOLD, hair: [0.05, 0, -sw * 2, 1], drift: Z, fL: -0.05 + 0.22 * Math.sin(t * 9) * kick, fR: 0.05 - 0.22 * Math.sin(t * 9 + 0.6) * kick, yL: 0.08 + 0.07 * Math.sin(t * 9 + 1), yR: 0.08 + 0.07 * Math.sin(t * 9 + 2.4), tx: -0.1 + 0.12 * Math.sin(t * 5), ny: 0.4 * Math.sin(t * 4), nx: 0.25 + 0.2 * Math.sin(t * 5.3) });
      mobStand(st, t, [[-1.55, 2.2, 2.75], [-2.7, 0.8, 2.1], [2.1, 1.7, -2.7], [2.9, 0.2, -2.0], [-1.9, -0.9, 1.6], [1.75, -0.9, -1.5]], 1); irons(st, V(-0.35, 8, -1.3), V(0.35, 8, -1.3), 0); worm(st, t, 0.7 + 0.3 * Math.sin(t * 9), 0.085);
      const f = flick(t * 1.4); lit(night(t, { fill: [0xff7a30, 15 * f, [-1.6, 2.4, 2.4], 13], edge: [0xff8a3c, 13 * flick(t, 3), [2.2, 2.3, 1.6], 12], spot: [GREEN, 0.6, chestOf(g, 0.3, 0.5, p1), 3.4] })); } },
    // "... and thrown into the ocean by raving madmen." she falls away from us
    { id: 'thrown', len: 2.15, st: 'drop', cam: (lt) => { const y = Math.max(0, 8.6 - 1.5 * lt - 8.4 * lt * lt), k = smooth(0.95, 2.1, lt); return cam(1.5 - 0.3 * k, 9.3 - 1.6 * k, 3.5 + 0.1 * k, 0, mix(y - 0.35, 0.2, smooth(0.6, 0.9, lt)), -0.25, 43 - 3 * k, { lens: 0.02, roll: 0.08 - 0.12 * lt / 2.15 }); }, shake: (lt) => 0.5 * Math.exp(-Math.max(0, lt - 0.86) * 7) * (lt > 0.86 ? 1 : 0), go(t, lt, st) {
      const y = 8.0 - 1.5 * lt - 8.4 * lt * lt, hit = lt - 0.88, g = stand(st.girl, 0.1, Math.max(y, -4), -0.15, 0.6 + lt * 1.6); g.root.visible = y > -1.6; g.root.rotation.set(-0.9 - lt * 0.5, 0, 0.35 * lt); act(g, t, { ...FOLD, hair: Z, drift: Z, tx: 0.3, nx: -0.5, lx: -2.4 + 0.3 * Math.sin(t * 11), lz: -0.5, el: -0.5, rx: -2.1 + 0.3 * Math.sin(t * 12 + 1), rz: 0.6, er: -0.4, fL: 0.25 * Math.sin(t * 8), fR: -0.25 * Math.sin(t * 8), yL: 0.12, yR: 0.2 });
      st.locks.visible = g.root.visible; st.locks.lay(g, t * 3, V(0.1, 1, 0.1), 0.25);
      for (const [i, s] of [[0, 'L'], [1, 'R']]) { hand(g, s, p1); p2.copy(p1).add(V(i ? 0.5 : -0.4, 1.9 + lt * 2, 0.25 + i * 0.2)); st.ch[i].userData.lay([p1, p1.clone().lerp(p2, 0.4).add(V(0.14 * Math.sin(t * 9 + i), 0, 0.12)), p2]); st.ch[i].visible = p1.y > -0.6; }
      st.sp.forEach((s, i) => s.tick(hit - i * 0.05)); const k = smooth(0, 0.1, hit); st.sea.foam(0, 0.1, -0.4, 0.5 + 2.3 * (1 - Math.exp(-Math.max(0, hit) * 1.9)), k * (1 - smooth(0.5, 1.6, hit) * 0.65)); st.sea.foam(1, -0.1, -0.3, 0.25 + 1.0 * (1 - Math.exp(-Math.max(0, hit) * 1.5)), k * 0.8); st.sea.u.uFP.value.set(-3, 5, 4); st.sea.u.uF.value.setRGB(1.0, 0.42, 0.14).multiplyScalar(0.55 * flick(t));
      lit(night(t, { key: [0xff9a58, 2.6 * flick(t)], from: [-6, 12, 7], aim: [0, 2, 0], hemi: [0x6f8cb8, 0x101820, 0.9], moon: [0x9fc0ff, 3], moonAt: [4, 9, -5] })); } },
    // "Her power was corrupted, and she came out changed ..."
    { id: 'deep', len: 3.8, st: 'deep', cam: [[0, cam(-0.5, 0.2, 5.0, 0, 1.5, 0, 38, { lens: 0.02 })], [1.5, cam(0.45, 1.1, 3.6, 0, 1.45, 0, 36, { lens: 0.03 })], [2.7, cam(0.25, 0.95, 3.9, 0, 1.75, 0, 37, { lens: 0.03 })], [3.8, cam(0.12, 1.15, 3.0, 0, 1.98, 0, 37, { lens: 0.03 }), 'in2']], go(t, lt, st) {
      const k = smooth(0.5, 1.7, lt), b = smooth(1.7, 3.0, lt), g = stand(st.girl, 0.05 * Math.sin(t), mix(1.5, 0.15, 1 - Math.exp(-lt * 1.3)) + b * 0.25, 0, 0.35 - 0.3 * b, 1); g.root.rotation.set(mix(-0.75, 0.02, smooth(0, 2.4, lt)), 0, 0.14 * Math.sin(t * 0.9) * (1 - b));
      const w = (i, a) => a + 0.12 * Math.sin(t * 2.2 + i * 1.3), arm = (i, a, o) => { const q = smooth(0, 1, (b * 1.35 - i * 0.1)); return [w(i, -0.5 + 0.45 * q) * q, w(i + 2, o * (1.1 - q)) * q, 0, q]; }, jolt = b > 0 && b < 1 ? Math.sin(t * 34) * 0.05 * (1 - b) : 0;
      act(g, t, { ...blend({ tx: 0.3, nx: 0.45, lx: -1.5, lz: -0.6, el: -0.35, rx: -1.75, rz: 0.55, er: -0.3, fL: 0.1, fR: -0.15, yL: 0.1, yR: 0.2 }, { tx: -0.38, nx: -0.55, lx: 0.35, lz: -1.15, el: -0.5, rx: 0.35, rz: 1.15, er: -0.5, fL: -0.05, fR: 0.06, yL: 0.02, yR: 0.08 }, smooth(1.4, 2.3, lt)), hair: Z, drift: Z, xaN: arm(0, 0, -1), xaF: arm(1, 0, 1), xbN: arm(2, 0, -1), xbF: arm(3, 0, 1), tz: jolt }); st.locks.lay(g, t, V(0.25 * Math.sin(t * 0.8), 1 - 0.55 * b, -0.35 * b), 0.3 + 0.75 * b);
      for (const [i, s] of [[0, 'L'], [1, 'R']]) { hand(g, s, p1); p2.copy(p1).add(V((i ? 0.7 : -0.7) + 0.2 * Math.sin(t + i), -2.6, 0.2)); const off = V((i ? 1 : -1) * b * 1.2, -b * 5, 0); st.ch[i].userData.lay([p1.clone().add(off), p1.clone().lerp(p2, 0.5).add(V(0.2 * Math.sin(t * 1.4 + i), 0.15, 0.1)).add(off), p2.clone().add(off)]); }
      st.jel.forEach((j, i) => { const a = [[-5.4, 0.2, -6.4, 0.3], [5.0, -0.6, -5.6, 1.9], [2.7, 2.6, -8.5, 3.1]][i]; stand(j, a[0] + 0.3 * Math.sin(t * 0.7 + a[3]), a[1] - 1.2 + lt * 0.42 * (1 + i * 0.2), a[2], -a[0] * 0.2); act(j, t * 0.8 + a[3], idle(t, a[3]));  });
      const beat = 0.7 + 0.3 * Math.sin(t * 6), G = k * beat + b * 1.1; chestOf(g, 0.34, 0.12, p1); st.sh.tick(t, 0.32 * (1 - 0.45 * b)); st.bg.material.uniforms.uG.value = 0.35 * b; st.pt = { p: p1.clone(), G, t, b };
      lit({ key: [0x7fb6cc, 1.5], from: [2, 12, 3], aim: [0, 1.4, 0], hemi: [0x4a8299, 0x0c1a20, 0.75], moon: [0x86c4e0, 1.8], moonAt: [-3, 9, -5], spot: [GREEN, 0.85 * G, V(p1.x, p1.y, p1.z + 0.6), 6], fill: [GREEN, 1.6 * b, [0, 1.7, -1.3], 6], edge: [0xa8e4ff, 2.6, [1.8, 3.4, -1.6], 9] }); },
      late(t, lt, st) { const q = st.pt; st.coil.at(q.p, 0.1 * (1 + 0.5 * q.b), Math.min(1.4, q.G) * (1 - q.b * 0.3), q.t); st.glow.at(q.p, 0.9 + 1.0 * q.b, q.G * 0.07); } },
    // she breaks the water
    { id: 'rise', len: 2.35, st: 'flood', cam: [[0, cam(-0.9, 1.0, 6.4, 0, 2.0, -0.6, 44, { lens: 0.03 })], [2.35, cam(-0.55, 1.05, 5.7, 0, 3.35, -0.6, 45, { lens: 0.03, roll: 0.02 }), 'out']], shake: (lt) => 0.55 * Math.exp(-Math.abs(lt - 0.4) * 3), go(t, lt, st) {
      const e = smooth(0.12, 1.25, lt), y = mix(-5.4, -0.35, 1 - (1 - e) ** 2.2), m = st.m; m.root.position.y = y; const o = smooth(0.5, 1.6, lt), K = POSES.mother, q = lerpKeys(K, mix(-2.2, -0.3, o), K.dims ||= dimsOf(K)); Object.assign(q, arms(t, 1, o), { nx: mix(0.5, -0.12, smooth(0.6, 1.5, lt)), ny: 0.1, tx: mix(0.35, -0.2, o) }); q.gy += y; q.ay += y; q.gz -= 0.6; q.az -= 0.6; mother(m, q, t);
      surf(st, lt, t, 0.32, smooth(0.15, 0.5, lt)); st.p.forEach((b) => { b.root.visible = false; }); st.pt = null; lit(night(t, { key: [0x9fc4e0, 1.6], from: [-6, 9, 9], aim: [0, 3, 0], hemi: [0x6f98b4, 0x20303a, 1.0], moon: [0xa8ccff, 4.4], spot: [0x6fe8a0, 2.6 * smooth(0.5, 1.3, lt), chestOf(m, 0.12, 1.0, p1), 7], fill: [0x4fae8a, 4, [0, 0.9, 1.6], 8] })); }, late(t, lt, st) { st.glow.at(chestOf(st.m, 0.4, 0.5, p1), 1.1, 0.07 * smooth(0.5, 1.2, lt)); } },
    // "drunk with influence over the creatures of the sea."
    { id: 'court', len: 1.85, st: 'flood', cam: [[0, cam(2.0, 2.4, 4.6, 0.1, 3.5, -0.6, 42, { lens: 0.045 })], [1.85, cam(0.7, 1.7, 5.9, 0.0, 3.1, -0.6, 45, { lens: 0.035 }), 'l']], go(t, lt, st) {
      const m = st.m; m.root.position.y = -0.35; const s = Math.sin(t * 1.6), q = { gx: 2.5 + 0.1 * s, gy: 3.9, gz: 0.4, dx: 0.35, dy: 0.93, dz: 0.05, ax: -2.4 - 0.12 * s, ay: 4.3 + 0.15 * s, az: 0.5, tx: -0.2 + 0.03 * s, ty: 0.1 * s, tz: 0.06 * Math.sin(t * 1.1), nx: -0.16, ny: 0.35 * Math.sin(t * 1.3), nz: 0.14 * Math.sin(t * 1.6), hf: -0.06, ...arms(t, 1.6, 0.9) }; mother(m, q, t); surf(st, lt + 2.35, t, 0.32, 1);
      const P = [[-2.5, 0.9, 0.5], [2.6, 0.7, -0.5], [-3.1, -0.9, 0.7], [3.3, -1.2, -0.6], [-1.35, 2.1, 0.5], [1.75, 2.2, -0.5]]; st.p.forEach((b, i) => { const [x, z, yaw] = P[i], fly = i === 2 || i === 3, u = smooth(0.05 + i * 0.09, 1.0 + i * 0.09, lt); b.root.visible = true; stand(b, x, fly ? mix(-1.4, 1.9, u) + 0.12 * Math.sin(t * 2 + i) : mix(-2.1, -0.32, u), z, yaw + Math.PI * (i > 3 ? 0.8 : 0.35) * Math.sign(-x)); act(b, t, idle(t, i * 2, i < 2 ? { lx: -2.2, rx: -2.2, el: -0.5, er: -0.5, lz: -0.3, rz: 0.3, nx: -0.4, tx: -0.1 } : { nx: -0.3 })); if (!fly) st.sea.foam(4 + i, x, z, 0.62, u * 0.8); });
      lit(night(t, { key: [0x9fc4e0, 1.5], from: [6, 9, 9], aim: [0, 2.5, 0], hemi: [0x6f98b4, 0x20303a, 1.0], moon: [0xa8ccff, 4.2], spot: [0x6fe8a0, 2.8 + 0.7 * Math.sin(t * 5), chestOf(m, 0.12, 1.0, p1), 8], fill: [0x4fae8a, 5, [0, 0.9, 2.2], 9] })); }, late(t, lt, st) { st.glow.at(chestOf(st.m, 0.4, 0.5, p1), 1.1, 0.07); } },
    // "Now she sends all that has drowned after you."
    { id: 'host', len: 4.7, st: 'shore', N: 5, cam: [[0, cam(-1.6, 1.25, 5.9, 0.1, 2.5, -3, 44, { lens: 0.03 })], [2.2, cam(-0.5, 1.15, 5.9, 0.05, 2.05, -3, 45, { lens: 0.03 })], [4.7, cam(0.25, 1.4, 6.3, 0.05, 1.85, -3, 47, { lens: 0.03, roll: -0.03 })]], shake: (lt) => 0.25 * smooth(3.4, 4.4, lt), go(t, lt, st) {
      const m = st.m, o = smooth(0.15, 1.0, lt); m.root.position.y = -0.1; const q = { gx: 2.3, gy: 3.6, gz: -3.6, dx: 0.25, dy: 0.96, dz: 0.05, ...{ ax: mix(-1.4, -0.75, o), ay: mix(4.9, 3.55, o), az: mix(-4.2, -1.9, o) }, tx: mix(-0.22, 0.2, o), ty: 0.2 * o, nx: -0.12, ny: 0.05, hf: 0.08 * o, ...arms(t, 1.3, 1 - 0.5 * o) }; mother(m, q, t); m.yaw.rotation.y = 0.05;
      let i = 0; for (const b of st.p) { const a = b.at, v = a.v, go = Math.max(0, lt + 0.6), d = v * go, z = a.z + d, last = b === st.p[0]; let y = a.k === 'fly' ? 0 : -0.04; stand(b, a.x * (1 - 0.05 * lt), 0, z, -a.x * 0.05); const leap = last ? smooth(3.55, 4.5, lt) : 0, claw = clamp((lt - 1.2 + a.u * 0.4) / 1.4);
        if (b.kind === 'sea_jelly') { b.root.position.y = 1.35 + 0.18 * Math.sin(t * 1.8 + a.u * 9); act(b, t, idle(t, a.u * 7, { lx: -0.9, rx: -0.9, el: -0.4, er: -0.4 })); } else { const big = b.kind === 'sea_anchor' || b.kind === 'sea_crab'; let P = gait(b, d, v, { u: a.u, heavy: big ? 1 : 0, claw: ['sea_shackled', 'sea_netted', 'sea_octopus'].includes(b.kind) ? 0.35 + 0.65 * claw : 0 }); if (leap) { P = blend(P, { hy: 0.05, tx: 0.62, nx: -0.62, lx: -1.75, lz: -0.35, el: -0.25, rx: -1.95, rz: 0.35, er: -0.2, fL: -0.45, yL: 0.3, fR: -0.7, yR: 0.35 }, leap); b.root.position.set(mix(b.root.position.x, 0.28, leap), -0.62 * leap, z + 1.0 * leap * leap); } act(b, t, P); st.sea.foam(i % 12, b.root.position.x, b.root.position.z, big ? 0.62 : 0.46, i < 12 ? 0.75 : 0); i++; } }
      lit(night(t, { key: [0xa8c4d8, 1.7], from: [-7, 9, 11], aim: [0, 1.5, 0], hemi: [0x7698b4, 0x20303a, 1.15], moon: [0xa8ccff, 4.6], moonAt: [5, 8, -11], spot: [0x6fe8a0, 3.4, V(0.2, 2.6, -2.9), 9], fill: [0x86b8c0, 4.5, [0.4, 1.6, 4.4], 10] })); }, late(t, lt, st) { st.glow.at(chestOf(st.m, 0.4, 0.5, p1), 1.1, 0.07); } },
  ],
};
// kind, x, z at the start, pace, where in the step
const ROW = [['sea_shackled', 0.55, -0.2, 0.78, 0.1], ['sea_netted', -1.5, 0.0, 0.8, 0.6], ['sea_octopus', 1.9, -0.2, 0.75, 0.35], ['sea_helmsman', -3.0, -1.2, 0.8, 0.2], ['sea_cannon', 3.3, -1.2, 0.72, 0.8], ['sea_anchor', -1.9, -2.6, 0.72, 0.5], ['sea_crab', 2.2, -2.8, 0.72, 0.05], ['sea_jelly', -3.7, -2.4, 0.6, 0.3], ['sea_jelly', 3.9, -2.6, 0.6, 0.7], ['sea_shackled', -0.45, -2.2, 0.8, 0.75], ['sea_netted', 4.6, -2.2, 0.7, 0.15], ['sea_shackled', -4.7, -2.6, 0.72, 0.45]];

// ---------- what the shots of the quay share ----------
function mobStand(st, t, P, rage = 0) { // [x, z, yaw] each: they shout, shake their brands and their fists
  st.mob.forEach((b, i) => { const [x, z, yaw] = P[i], s = i * 2.3, a = Math.sin(t * (4.2 + rage * 3) + s), c = Math.sin(t * (3.1 + rage * 2) + s * 1.7); stand(b, x, 0, z, yaw + 0.08 * Math.sin(t * 1.1 + s));
    act(b, t + s, { hy: -0.03 + 0.02 * a * rage, fL: 0.12, fR: -0.12, tx: 0.08 + 0.05 * c + rage * 0.06 * a, ty: 0.1 * c, nx: -0.12 - 0.2 * rage + 0.05 * a, ny: 0.1 * c, rx: -1.7 - 0.55 * rage + 0.16 * a, er: -0.75 + 0.15 * a, rz: 0.25, lx: rage ? -2.0 + 0.45 * c : -0.3 + 0.1 * c, el: rage ? -0.9 + 0.3 * c : -0.5, lz: -0.25 }); upright(b.torch, V(0.12 * Math.sin(t * 5 + s), 1, 0.12 * c)); });
  st.torch();
}
function irons(st, A, B, drop) { const g = st.girl; for (const [i, s, to] of [[0, 'L', B], [1, 'R', A]]) { hand(g, s, p1); const q = p1.clone(); st.ch[i].userData.lay(drop ? sag(q, to, drop) : [q, q.clone().lerp(to, 0.5), to]); } }
function worm(st, t, k, size, wide = 1.2) { chestOf(st.girl, 0.34, 0.12, p1); st.coil.at(p1, size, k * 0.9, t); st.glow.at(p1, wide * 0.55, k * 0.06); st.girlGlow = k; }
function surf(st, lt, t, h, k) { // the water round her, and what runs off her
  const [a, b] = st.sp; a.position.set(0, st.sea.position.y, -0.4); b.position.set(0, st.sea.position.y, -0.3); a.tick(lt - h + 0.06); b.tick(lt - h - 0.02); st.drip.position.set(0, 4.6, -0.3); st.drip.tick(lt < 2.3 ? (lt - 0.8) * 1.1 : -1);
  st.sea.foam(0, 0, -0.6, mix(0.7, 1.55, smooth(0, 0.9, lt - h)), k * 0.95); st.sea.foam(1, 0, -0.5, 0.7 + 3.2 * (1 - Math.exp(-Math.max(0, lt - h) * 1.2)), k * 0.7 * (1 - smooth(1.2, 3, lt))); st.sea.u.uFP.value.set(0, 3, 0.5); st.sea.u.uF.value.setRGB(0.12, 0.7, 0.3).multiplyScalar(0.5 * k); for (let i = 4; i < 10; i++) st.sea.foam(i, 0, 0, 1, 0);
}
