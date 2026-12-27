// PARAXITICAL, Three Tolls: the prologue filmed with the game's own engine, sets and (new) bosses. Everything is a function of t, in seconds.
import * as THREE from 'three';
import { R, render } from '../engine/render.js';
import { clearWorld } from '../world/scenes.js';
import { loadSet, placeSet } from '../world/set25.js';
import { BAKED } from '../sculpt/dress25.js';
import { makeBossBody } from '../battle/actors.js';
import { BOSSES } from '../game/data.js';
import { newWorm } from '../tutorial/crawl.js';
import { V, clamp, mix, smooth, noise, greatBell, yoke, chain, sag, fogCard, motes, impact, puffs, bellR, BELL_H, TAU } from './props.js';
import { filmEye, filmTear } from './eye.js';
import { POSES, CAMS, LIGHT, ACT } from './moves.js';

export const DUR = 16.9, SHOTS = [
  { id: 'eye0', a: 0, b: 2.4 }, { id: 'mother', a: 2.4, b: 5.1, hit: 4.6 }, { id: 'eye1', a: 5.1, b: 6.4 }, { id: 'colossus', a: 6.4, b: 8.9, hit: 8.4 },
  { id: 'eye2', a: 8.9, b: 10.1 }, { id: 'abbot', a: 10.1, b: 13.2, hit: 12.7 }, { id: 'eye3', a: 13.2, b: 16.91 }];
export const S = { stages: {}, cam: { p: V(), l: V(), fov: 30, roll: 0, focus: 8, lens: 0 }, over: null };
const lerpKeys = (K, t, dims) => { // cubic through keys [t, {…}, ease]
  let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const A = K[i], B = K[Math.min(K.length - 1, i + 1)]; let k = B[0] > A[0] ? clamp((t - A[0]) / (B[0] - A[0])) : 0; const e = B[2] || 's';
  k = e === 's' ? k * k * (3 - 2 * k) : e === 'in' ? k * k * k : e === 'in2' ? k * k : e === 'out' ? 1 - (1 - k) ** 3 : e === 'l' ? k : k; const o = {}; for (const n of dims) o[n] = mix(A[1][n] ?? 0, B[1][n] ?? 0, k); return o;
};
const dimsOf = (K) => [...new Set(K.flatMap(k => Object.keys(k[1])))];

function boss(id, x, z, yaw) {
  const b = makeBossBody(id), sc = BOSSES[id].scale; b.inner.scale.setScalar(sc); b.root.position.set(x, 0, z); b.yaw.rotation.y = yaw; b.sc = sc * 1.2075;
  b.root.traverse(o => { if (o.isSprite) o.userData.op = o.material.opacity; }); return b;
}
function pose(b, P) { // P: the joints, in radians and body units
  const sp = b.sp25; b.hips.position.set(P.hs || 0, sp.hipY + (P.hy || 0), P.hf || 0); b.hips.rotation.set(P.hx || 0, P.hw || 0, P.hz || 0);
  b.torso.rotation.set(P.tx || 0, P.ty || 0, P.tz || 0); b.head.rotation.set(P.nx || 0, P.ny || 0, P.nz || 0);
  b.armL.rotation.set(P.lx || 0, P.ly || 0, P.lz || 0); b.armR.rotation.set(P.rx || 0, P.ry || 0, P.rz || 0); b.elL.rotation.x = P.el || 0; b.elR.rotation.x = P.er || 0; b.handL.rotation.x = P.wl || 0; b.handR.rotation.x = P.wx || 0;
  b.legL.rotation.x = b.legR.rotation.x = -(P.hx || 0); b.knL.rotation.x = b.knR.rotation.x = 0.05;
  for (const k in b.pivots || {}) { const p = b.pivots[k], r = p.userData.r0 ||= p.rotation.clone(); p.rotation.set(r.x + (P[k + 'x'] || 0), r.y + (P[k + 'y'] || 0), r.z + (P[k + 'z'] || 0)); }
}

async function stage(name, set, build, sky = [1.7, 2.7]) {
  const g = new THREE.Group(); g.name = name; R.scene.add(g); const W = R.world; R.world = g; const s = await loadSet(set); placeSet(s); R.world = W; const built = [...g.children];
  const c = g.children.find(o => o.name === 'sky'); if (c && set !== 'town') { c.scale.set(sky[0], sky[1], 1); c.position.y = -2.05 + 5.1 * sky[1]; }
  const st = S.stages[name] = { g, name, built, ticks: [], set: s }; const add = (o, tick) => { g.add(o); if (tick) st.ticks.push(tick); return o; }; st.add = add; await build(st, add, g); g.visible = false; return st;
}
// a bell on its beam, its chains going up out of the picture; ang: which way it is pushed
function hang(st, { x, y, z = 0, s = 1, turn = 0, away = 1, bell, dress }) {
  const rig = new THREE.Group(); rig.position.set(x, y, z); rig.rotation.y = turn; rig.scale.setScalar(s); const beam = yoke(4.2), B = greatBell(bell), sw = new THREE.Group(); beam.position.y = 0.32; B.position.y = -BELL_H - 0.1; sw.add(B); rig.add(beam, sw); st.add(rig);
  for (const q of [-1.75, 1.75]) rig.add(chain([V(q, 0.65, 0), V(q * 1.02, 3.5, -0.1), V(q * 1.05, 9, -0.2)], 0.24));
  dress?.(rig, sw, B); const D = B.userData; Object.assign(st, { bell: B, rig });
  st.ticks.push((t, age) => { const p = Math.max(0, age), idle = 0.012 * Math.sin(t * 1.6 + x), a = away * (0.30 * Math.exp(-1.0 * p) * Math.sin(p * 4.9) * (age > 0 ? 1 : 0)) + idle, buzz = age > 0 ? 0.006 * Math.exp(-7 * p) * Math.sin(p * 150) : 0; sw.rotation.z = a + buzz; beam.rotation.z = -buzz * 0.6 + a * 0.05; D.clapper.rotation.z = -a * 0.6 + away * -0.5 * Math.exp(-1.1 * p) * Math.sin(p * 6.2) * (age > 0 ? 1 : 0) + 0.02 * Math.sin(t * 2.1); D.fire.uK.value = age < 0 ? 0.0 : 1.9 * Math.exp(-p * 1.5) * (0.85 + 0.15 * Math.sin(p * 60)); D.fire.uTo.value = age < 0 ? 0 : 1.15 * smooth(-0.01, 0.13, p) + 0.02; });
}

export async function setup() {
  R.renderer.debug.checkShaderErrors = true;
  await BAKED.promise; await BAKED.lazy; clearWorld(); for (const g of [R.actors, R.fx]) { while (g.children.length) g.remove(g.children[0]); } R.animated.length = 0; S.now = 0;
  R.keyLight.shadow.mapSize.set(2048, 2048); const sc = R.keyLight.shadow.camera; Object.assign(sc, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 2, far: 46 }); sc.updateProjectionMatrix(); R.keyLight.shadow.map?.dispose(); R.keyLight.shadow.map = null; R.keyLight.shadow.radius = 4; R.keyLight.shadow.bias = -0.0006;
  R.fill = new THREE.PointLight(0xffa050, 0, 40, 1.5); R.scene.add(R.fill); R.edge = new THREE.PointLight(0x7fa6e0, 0, 40, 1.3); R.scene.add(R.edge);
  const fogs = (st, L) => { for (const [x, y, z, w, h, c, k, s] of L) { const f = fogCard(w, h, c, k, s); f.position.set(x, y, z); st.add(f, (t) => f.tick(t)); } };
  // I. the marsh: the Mother of Hooks
  await stage('mother', 'vhal', (st) => {
    st.body = boss('motherHooks', 1.75, 0, -1.05); st.add(st.body.root); st.pose = POSES.mother;
    hang(st, { x: -2.05, y: 5.35, z: 0.35, s: 1.12, turn: 0.18, away: -1, bell: { patina: 0.95, base: 0x7a5c34, crack: 1.02, seed: 3 }, dress(rig, sw) { for (const [a, b, d] of [[V(-0.9, 0.5, 0.35), V(0.85, 0.42, 0.42), 1.05], [V(-0.5, 0.52, 0.4), V(1.3, 0.5, 0.3), 1.5]]) rig.add(chain(sag(a, b, d), 0.13)); } });
    fogs(st, [[0, 1.2, -3.2, 26, 5, 0x5b6a68, 0.55, 2], [2, 0.7, 2.6, 20, 2.4, 0x46524f, 0.42, 9], [-4, 3.4, -6.5, 24, 8, 0x4c5a58, 0.4, 5]]);
    const m = motes(420, [[-8, 0, -5], [8, 7, 5]], 0x9fb6a8, 0.016, 4, 0.1); st.add(m, (t) => m.tick(t)); return st;
  });
  // II. the chapel: the Choir Colossus
  await stage('colossus', 'celest', (st) => {
    st.body = boss('choirColossus', -1.9, 0, 1.0); st.add(st.body.root); st.pose = POSES.colossus;
    hang(st, { x: 2.35, y: 5.55, z: 0.35, s: 1.15, turn: -0.15, away: 1, bell: { patina: 0.12, base: 0xa87634, crack: 1.95, seed: 8 } });
    fogs(st, [[0, 1.0, -3.4, 26, 4.4, 0x4a3532, 0.5, 3], [-2, 0.6, 2.8, 20, 2.2, 0x3a2a28, 0.4, 12], [0, 6.5, -4.5, 26, 7, 0x40302c, 0.35, 7]]);
    const m = motes(520, [[-8, 0, -5], [8, 8, 5]], 0xffa65a, 0.018, 6, 0.3); st.add(m, (t) => m.tick(t));
  });
  // III. the bell yard: the Bell Abbot
  await stage('abbot', 'oruth', (st) => {
    st.body = boss('bellAbbot', 2.0, 0, -0.95); st.add(st.body.root); st.pose = POSES.abbot;
    hang(st, { x: -2.35, y: 5.6, z: 0.3, s: 1.2, turn: 0.15, away: -1, bell: { patina: 0.4, base: 0x80592c, crack: 1.02, seed: 14 } });
    fogs(st, [[0, 1.2, -3.4, 26, 5, 0x4f5c72, 0.5, 4], [2, 0.6, 2.8, 20, 2.4, 0x3c4658, 0.42, 15], [-3, 5.4, -6, 26, 8, 0x46536a, 0.38, 8]]);
    const m = motes(560, [[-8, 0, -5], [8, 8, 5]], 0xffb46a, 0.018, 9, 0.35); st.add(m, (t) => m.tick(t));
  });
  { // the stump of a broken arch stands just behind the Abbot's head as he strikes: left out of the film
    const m = S.stages.abbot.built.find(o => o.name === 'set'), g = m.geometry.clone(), P = g.attributes.position, I = g.index.array, keep = [], v = V(); m.updateMatrixWorld(true);
    const inside = (i) => { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); return v.x > 3.3 && v.x < 5.3 && v.y > 7.1 && v.y < 9.4 && v.z > -7.3 && v.z < -5.2; };
    for (let i = 0; i < I.length; i += 3) if (!(inside(I[i]) && inside(I[i + 1]) && inside(I[i + 2]))) keep.push(I[i], I[i + 1], I[i + 2]); S.cut = (I.length - keep.length) / 3; g.setIndex(keep); m.geometry = g; }
  // the Eye, over the hamlet
  await stage('eye', 'town', (st) => {
    const e = st.eye = filmEye(220, 100); e.position.set(0.5, 43, -51); st.g.children.find(o => o.name === 'sky').visible = false; st.add(e, (t) => { e.u.uT.value = t; });
    st.tear = filmTear(); st.tear.renderOrder = 12; st.add(st.tear); st.fogs = []; for (const [x, y, z, w, h, c, k, s] of [[-14, 6, -20, 70, 16, 0x41524c, 0.55, 3], [18, 4, -9, 60, 9, 0x35443f, 0.5, 11], [0, 1.5, 4, 60, 5, 0x222b2a, 0.5, 21]]) { const f = fogCard(w, h, c, k, s); f.position.set(x, y, z); st.add(f, (t) => f.tick(t)); }
    const m = motes(300, [[-20, 0, -30], [20, 26, 12]], 0x9fdcae, 0.05, 2, 0.12); st.add(m, (t) => m.tick(t));
    { // the worm lies rolled up inside the tear, as in the game (js/tutorial/tear.js)
      const keep = R.fx; R.fx = new THREE.Group(); const w = st.worm = newWorm(0, 0, 1); R.fx = keep; st.add(w.g); let a = Math.PI / 2; const P = []; for (let i = 0; i < 60; i++) { const r = 0.6 - 0.19 * i / 59; P.push(V(Math.cos(a) * r, 0.18, Math.sin(a) * r)); a += 0.05 / r; } w.path = P; w.pos.copy(P[0]); w.speed = 0; w.g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } });
      st.live = (t, lt, g, T) => { w.g.visible = T.visible && g > 0.25; if (!w.g.visible) return; const s = T.scale.x * 0.98; w.t = t; if (w.body) w.body.ph = t * 1.4; w.layout(0); w.g.rotation.set(-Math.PI / 2, 0, 0.12 * Math.sin(t * 1.3)); w.g.scale.setScalar(s); w.g.position.copy(V(0, 0.18, 0).multiplyScalar(-s).applyEuler(w.g.rotation)).add(V(T.position.x, T.position.y - 0.42 * s, T.position.z));
        const L = R.spellLight; L.color.set(0xc8ffcf); L.distance = 60; L.decay = 1.2; L.position.set(T.position.x - 4, T.position.y + 5, T.position.z + 13); L.intensity = 520 * smooth(0.25, 0.9, g); };
    }
    st.glow = new THREE.PointLight(0x6aff8a, 0, 90, 1.2); st.glow.position.set(0.5, 34, -30); st.add(st.glow);
  });
  for (const n of ['mother', 'colossus', 'abbot']) { const st = S.stages[n], I = LIGHT[n]; st.fx = impact(V(...I.at), I.sparks, I.seed, V(...I.dir), I.k); st.add(st.fx, (t, age) => st.fx.tick(age, R.camera)); st.dust = puffs(V(I.at[0], 0.15, 0.6), 16, I.seed, I.dust, 1.5, V(4.4, 0.5, 1.6)); st.add(st.dust, (t, age) => st.dust.tick(age - 0.03, R.camera)); st.hook?.(st); }
  // the lens: every frame is the mean of a few moments and of a few places on the glass (blur of motion and of depth, and smooth edges)
  if (R.composer) {
    const comp = R.composer; S.acc = new Mean(R.scene, R.camera); S.acc.setSize(comp._width * comp._pixelRatio, comp._height * comp._pixelRatio); comp.passes[0] = S.acc; S.grade = comp.grade;
  }
  return Object.keys(S.stages);
}
class Quad { constructor(m) { this.material = m; this.s = new THREE.Scene(); this.s.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), { frustumCulled: false })); this.c = new THREE.Camera(); } render(gl) { const sm = gl.shadowMap, a = sm.autoUpdate; sm.autoUpdate = false; gl.render(this.s, this.c); sm.autoUpdate = a; } }
class Mean {
  constructor(scene, camera) { this.enabled = true; this.clear = false; this.renderToScreen = false; this.needsSwap = false; this.scene = scene; this.camera = camera; this.N = 1; this.at = () => {}; this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }); this.sum = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false });
    this.q = new Quad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 u; void main(){ gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(40.))*k,1.); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true })); }
  setSize(w, h) { this.rt.setSize(w, h); this.sum.setSize(w, h); }
  render(gl, _w, read) {
    const m = this.q.material, auto = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(this.sum); gl.setClearColor(0, 0); gl.clear();
    for (let i = 0; i < this.N; i++) { this.at(i, this.N); gl.setRenderTarget(this.rt); gl.clear(); gl.render(this.scene, this.camera); m.uniforms.t.value = this.rt.texture; m.uniforms.k.value = 1 / this.N; gl.setRenderTarget(this.sum); this.q.render(gl); }
    m.uniforms.t.value = this.sum.texture; m.uniforms.k.value = 1; gl.setRenderTarget(read); gl.clear(); this.q.render(gl); gl.autoClear = auto;
  }
}
const HAL = (i, b) => { let f = 1, r = 0; i++; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const _r = V(), _u = V(), _f = V();
export function place(t, i = 0, N = 1) { // the whole scene as it is at t; i of N: which corner of the lens
  const sh = SHOTS.find(s => t < s.b) || SHOTS.at(-1), eye = sh.id.startsWith('eye'), st = S.stages[eye ? 'eye' : sh.id], lt = t - sh.a, age = sh.hit ? t - sh.hit : -9;
  for (const k in S.stages) S.stages[k].g.visible = S.stages[k] === st; const cam = R.camera, C = S.cam;
  const K = S.over?.cam || CAMS[sh.id], D = K.dims ||= dimsOf(K), c = lerpKeys(K, lt, D), hurt = age >= 0 ? Math.exp(-age * 5.5) : 0;
  let sx = (noise(t * 1.1, 3) * 0.03 + noise(t * 2.7, 8) * 0.012) * (c.hand ?? 1), sy = (noise(t * 1.3, 13) * 0.03 + noise(t * 3.1, 18) * 0.012) * (c.hand ?? 1); const kick = hurt * (LIGHT[sh.id]?.shake ?? 0); sx += kick * Math.sin(t * 91) * 0.10; sy += kick * Math.sin(t * 77 + 1) * 0.10; if (eye) { const q = Math.exp(-lt * 3) * (c.sh || 0); sx += q * Math.sin(t * 83); sy += q * Math.sin(t * 71 + 2); }
  cam.position.set(c.px + sx, c.py + sy, c.pz); cam.up.set(0, 1, 0); cam.fov = c.fov; cam.near = 0.1; cam.far = 400; cam.aspect = 16 / 9; cam.lookAt(c.lx + sx * 0.4, c.ly + sy * 0.4, c.lz); cam.rotateZ((c.roll || 0) + kick * 0.012 * Math.sin(t * 63)); cam.updateProjectionMatrix();
  const F = c.focus || cam.position.distanceTo(_f.set(c.lx, c.ly, c.lz)), a = (c.lens ?? 0.02) * (N > 1 ? 1 : 0), an = i * 2.399963, rad = Math.sqrt((i + 0.5) / N) * a, dx = Math.cos(an) * rad, dy = Math.sin(an) * rad, e = cam.projectionMatrix.elements;
  cam.updateMatrix(); _r.setFromMatrixColumn(cam.matrix, 0); _u.setFromMatrixColumn(cam.matrix, 1); cam.position.addScaledVector(_r, dx).addScaledVector(_u, dy); if (N > 1) { e[8] += -e[0] * dx / F + (HAL(i, 2) - 0.5) * 2 / 1920; e[9] += -e[5] * dy / F + (HAL(i, 3) - 0.5) * 2 / 1080; } cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
  for (const f of R.animated) f(t + 40, 0); for (const f of st.ticks) f(t, age, lt);
  light(sh.id, t, lt, age, c);
  if (eye) { const near = sh.id === 'eye3'; for (const o of st.built) { o.userData.vis ??= o.visible; o.visible = o.userData.vis && !near; } sky(sh, t, lt, st, c); } // (so near to the Eye nothing of the town may show)
  else { const P = S.over?.pose || st.pose, Dp = P.dims ||= dimsOf(P); const q = lerpKeys(P, age, Dp); breathe(sh.id, q, t, age); pose(st.body, q); ACT[sh.id](st.body, q); for (const k in st.body.lit || {}) { const m = st.body.lit[k]; m.material.color.setScalar((k === 'flames' ? 1.6 : 1.15) * (0.86 + 0.14 * Math.sin(t * 19) + 0.08 * Math.sin(t * 31)) * (k === 'ember' && age > 0 ? 1 + 2.5 * Math.exp(-age * 3) : 1)); } st.live?.(t, age, lt, q); }
  R.scene.updateMatrixWorld(true);
}
function breathe(id, q, t, age) { // nobody stands quite still
  const b = Math.sin(t * 2.3), s = Math.sin(t * 1.3 + 1); q.tx = (q.tx || 0) + b * 0.018; q.tz = (q.tz || 0) + s * 0.012; q.nx = (q.nx || 0) + Math.sin(t * 2.3 - 0.6) * 0.03; q.nz = (q.nz || 0) + Math.sin(t * 1.7) * 0.03;
  const j = age > 0 ? Math.exp(-age * 9) : 0; q.tz += j * Math.sin(age * 70) * 0.05; q.nz += j * Math.sin(age * 82) * 0.12;
  if (id === 'mother') for (const [k, p] of [['xaN', 0], ['xaF', 1.7], ['xbN', 3.1], ['xbF', 4.4]]) { q[k + 'x'] = (q[k + 'x'] || 0) + 0.05 * Math.sin(t * 2.6 + p) + j * 0.1 * Math.sin(age * 60 + p); q[k + 'z'] = (q[k + 'z'] || 0) + 0.04 * Math.sin(t * 3.3 + p * 2); }
}
function light(id, t, lt, age, c) {
  const L = LIGHT[id.startsWith('eye') ? 'eye' : id], k = R.keyLight, fl = age >= 0 ? Math.exp(-age * 6.5) : 0, fk = 0.92 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 22.7);
  k.color.set(L.key[0]); k.intensity = L.key[1] * (L.flicker ? fk : 1); k.target.position.set(...(L.aim || [0, 2, 0])); k.position.set(...L.from); k.target.updateMatrixWorld(); R.hemi.color.set(L.hemi[0]); R.hemi.groundColor.set(L.hemi[1]); R.hemi.intensity = L.hemi[2]; R.moonLight.color.set(L.moon[0]); R.moonLight.intensity = L.moon[1]; R.moonLight.position.set(...(L.moonAt || [7, 9, -12]));
  const sp = R.spellLight; sp.color.set(0xffa95a); sp.distance = 30; sp.decay = 1.3; if (L.at) sp.position.set(L.at[0], L.at[1], L.at[2] + 0.9); sp.intensity = fl * (L.flash || 0);
  R.fill.color.set(L.fill?.[0] ?? 0xffa050); R.fill.intensity = (L.fill?.[1] ?? 0) * fk; if (L.fill) R.fill.position.set(...L.fill[2]); R.edge.color.set(L.edge?.[0] ?? 0x7fa6e0); R.edge.intensity = L.edge?.[1] ?? 0; if (L.edge) R.edge.position.set(...L.edge[2]);
  if (S.grade) { const u = S.grade.uniforms; u.uImpact.value = age >= 0 ? Math.exp(-age * 7) : id.startsWith('eye') && lt < 1 && id !== 'eye0' ? 0.8 * Math.exp(-lt * 5) : 0; u.uHurt.value = 0; }
}
// ---------- the Eye: wakes, is hurt three times, weeps ----------
function sky(sh, t, lt, st, c) {
  const n = +sh.id[3], u = st.eye.u, last = n === 3; let o, P, sq, look, pup;
  if (!n) { o = smooth(0.35, 1.05, lt) * 0.93 + 0.07 * smooth(1.05, 1.5, lt); const bl = smooth(1.52, 1.58, lt) * (1 - smooth(1.62, 1.74, lt)); o *= 1 - 0.0 * bl; P = 0; sq = 0; look = [mix(0, -0.55, smooth(0.95, 1.2, lt)) + mix(0, 0.95, smooth(1.62, 1.86, lt)), mix(-0.2, -0.75, smooth(0.95, 1.25, lt)) + 0.3 * smooth(1.62, 1.86, lt)]; pup = mix(0.11, 0.05, smooth(0.8, 1.6, lt)); }
  else {
    const flinch = smooth(0.03, 0.12, lt) * (1 - smooth(last ? 0.62 : 0.34, last ? 1.25 : 0.72, lt)), trem = Math.sin(lt * 46) * 0.035 * Math.exp(-lt * 2.2); o = clamp((1 - 0.10 * n) * (1 - flinch * 0.985) + trem * (1 - flinch) + (last ? 0.16 * smooth(1.2, 1.38, lt) * (1 - smooth(2.2, 2.9, lt)) - 0.04 * smooth(2.4, 3.2, lt) : 0)); sq = flinch;
    P = last ? smooth(0, 0.07, lt) * mix(1, 0.6, smooth(1.0, 1.9, lt)) * (1 - smooth(2.2, 3.1, lt)) : clamp(0.12 * (n - 1) + 0.25 + 0.8 * smooth(0, 0.07, lt) * (1 - smooth(0.5, 1.25, lt))); // (the third time it has had enough: angry until the words are said, then it calms down and its eye fills)
    pup = 0.052 - 0.028 * Math.exp(-lt * 1.6) + (last ? 0.03 * smooth(2.2, 3.1, lt) : 0);
    const dart = [0, 0.75, -0.8, 0.1][n], from = [0, -0.4, 0.45, -0.3][n]; look = [mix(from, dart, smooth(0.6, 0.85, lt)) + Math.sin(lt * 57) * 0.05 * Math.exp(-lt * 2), mix(0.1, last ? -0.55 : -0.35, smooth(0.6, 1.0, lt))]; if (last) look = [mix(-0.3, 0, smooth(1.0, 1.35, lt)) + Math.sin(lt * 57) * 0.05 * Math.exp(-lt * 2), mix(0.15, 0, smooth(1.0, 1.4, lt)) - 0.12 * smooth(2.3, 3.1, lt)];
  }
  u.uO.value = o; u.uP.value = P; u.uSq.value = sq; u.uL.value.set(...look); u.uPup.value = pup; u.uRip.value = n && lt < 0.7 ? 2.3 * (1 - lt / 0.42) : -1; u.uShow.value = n ? 1 : smooth(0.0, 0.9, lt);
  { const E = st.eye, k = n ? 1 : 0.72; E.scale.setScalar(k); E.position.set(0.5, n ? 43 : 35.5, -51); }
  const well = last ? 1.25 * smooth(2.25, 3.1, lt) : 0; u.uWell.value = well; st.glow.color.set(0x6aff8a).lerp(new THREE.Color(0xff3a18), P); st.glow.intensity = 260 * o * (n ? 1 : smooth(0.35, 1.2, lt)) + 200 * P;
  // the bead: at the lower lid, left of the middle; inside it the worm lies curled up
  const T = st.tear, g = 0; T.visible = g > 0.01; if (T.visible) { const E = st.eye, hx = 75 / 2.05, ex = -0.33, k = Math.max(0, 1 - ex * ex), by = mix(-0.075 * k + 0.0066, -0.335 * k ** 0.92 + 0.0066, clamp(o * 1.25)); const s = 7.2 * (0.08 + 0.92 * g); T.scale.set(s * (1 + 0.03 * Math.sin(t * 7)), s * (1 - 0.03 * Math.sin(t * 7)) * mix(0.8, 1.06, g), s); T.position.set(E.position.x + ex * hx, E.position.y + by * hx - s * mix(0.62, 1.18, g), E.position.z + 6); T.material.uniforms.uT.value = t; T.material.uniforms.uA.value = smooth(0, 0.12, g); }
  st.live?.(t, lt, g, T);
}
// how many moments make one frame: more where things fly or where the background is far out of focus
export function samples(t) { const s = SHOTS.find(s => t < s.b) || SHOTS.at(-1); if (!s.hit) return t - s.a < 0.35 && s.id !== 'eye0' ? 10 : 6; const h = t - s.hit; return h > -0.17 && h < 0.03 ? 56 : h > -0.3 && h < 0.35 ? 24 : t - s.a < 1.6 ? 20 : 12; }
export function shoot(t, { N = 1, shutter = 0.5, fps = 30 } = {}) {
  if (N === 'auto') N = samples(t);
  const A = S.acc; A.N = N; const sh = SHOTS.find(s => t < s.b) || SHOTS.at(-1); A.at = (i, n) => place(Math.max(sh.a, Math.min(sh.b - 1e-4, t + (n > 1 ? ((i + 0.5) / n - 0.5) * shutter / fps : 0))), i, n);
  place(t, 0, 1); render(); if (S.grade) S.grade.uniforms.uTime.value = t % 10; return true;
}
export { R, THREE, V };
