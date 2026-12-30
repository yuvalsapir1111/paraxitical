// PARAXITICAL, the opening film: the Lord fades, for the children he tore out of his own soul have betrayed him. Three of them must die.
// The words are Yuval's (js/tutorial/film.js writes them over the picture). Filmed with the game's own engine, sets and great ones; everything
// is a function of t, in seconds.
import * as THREE from 'three';
import { R, render } from '../engine/render.js';
import { clearWorld } from '../world/scenes.js';
import { loadSet, placeSet } from '../world/set25.js';
import { BAKED } from '../sculpt/dress25.js';
import { makeBossBody } from '../battle/actors.js';
import { BOSSES } from '../game/data.js';
import { newWorm } from '../tutorial/crawl.js';
import { V, clamp, mix, smooth, noise, fbm, fogCard, motes, paint, mesh, PAT, TAU } from './props.js';
import { filmEye, filmTear } from './eye.js';
import { POSES, CAMS, LIGHT, ACT } from './moves.js';

const L = []; let at = 0; const shot = (id, len, o = {}) => { L.push({ id, a: at, b: at += len, ...o }); };
shot('wake', 6.1); shot('wane', 5.6); shot('tether', 5.5, { snap: 3.4 }); shot('rage', 5.2);
shot('in:mother', 1.6); shot('in:colossus', 1.6); shot('in:abbot', 1.8);
shot('fade', 4.4); shot('black', 2.4);
shot('mother', 2.1); shot('colossus', 2.1); shot('abbot', 2.2);
shot('worm', 7.2); shot('grow', 1.9);
shot('heart:mother', 1.1); shot('heart:colossus', 1.1); shot('heart:abbot', 1.2);
shot('three', 5.1); shot('last', 5.0); shot('drop', 4.6);
export const SHOTS = L, DUR = at;
export const S = { stages: {}, over: null };

const lerpKeys = (K, t, dims) => { // cubic through keys [t, {…}, ease]
  let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const A = K[i], B = K[Math.min(K.length - 1, i + 1)]; let k = B[0] > A[0] ? clamp((t - A[0]) / (B[0] - A[0])) : 0; const e = B[2] || 's';
  k = e === 's' ? k * k * (3 - 2 * k) : e === 'in' ? k * k * k : e === 'in2' ? k * k : e === 'out' ? 1 - (1 - k) ** 3 : k; const o = {}; for (const n of dims) o[n] = mix(A[1][n] ?? 0, B[1][n] ?? 0, k); return o;
};
const dimsOf = (K) => [...new Set(K.flatMap(k => Object.keys(k[1])))];
const cam = (px, py, pz, lx, ly, lz, fov, o = {}) => ({ px, py, pz, lx, ly, lz, fov, ...o });

// ---------- where the lens stands ----------
const LENS = {
  wake: [[0, cam(0, 4.2, 40, 0.5, 18.5, -40, 38)], [5.4, cam(0, 5.4, 30, 0.5, 23, -40, 38), 'l']],
  wane: [[0, cam(0, 24, 6, 0.5, 42.5, -50, 40)], [5.6, cam(0, 25.5, -5, 0.5, 42.5, -50, 38), 'l']],
  tether: [[0, cam(0, 6, 40, 0.5, 25, -50, 44)], [3.4, cam(0, 6.5, 36, 0.5, 26, -50, 44), 'l'], [5.6, cam(0, 7, 33, 0.5, 27.5, -50, 43), 'out']],
  rage: [[0, cam(-1, 26, -8, 0.4, 43, -50, 40)], [2.0, cam(-0.6, 26, -13, 0.4, 43, -50, 39), 'l'], [2.25, cam(-0.4, 26.5, -20, 0.4, 43, -50, 38), 'out'], [5.2, cam(0, 26.5, -21.5, 0.4, 43, -50, 38), 'l']],
  fade: [[0, cam(0.4, 26, -10, 0.5, 43, -50, 40)], [4.4, cam(0.2, 25, 8, 0.5, 42.5, -50, 40), 's']],
  last: [[0, cam(0, 26, -9, 0.3, 43, -50, 39)], [2.6, cam(0, 26.4, -5, 0.35, 43, -50, 39)], [5.0, cam(0, 29, 34, 0.5, 42.6, -50, 41), 's']],
  drop: [[0, cam(0, 5, 34, 0.4, 24, -50, 46)], [1.5, cam(0, 4.6, 33, 0.4, 23, -50, 46), 'l'], [2.7, cam(-0.4, 3.6, 31.5, -0.6, 9.8, 0, 44), 'in2'], [4.6, cam(-0.4, 3.5, 31, -0.6, 9.8, 0, 44), 'l']],
  black: [[0, cam(0, 4, 60, 0, 4, 90, 30)]],
  mother: [[0, cam(-0.55, 4.15, 3.7, 1.32, 4.32, 0.55, 33, { lens: 0.05, roll: 0.03 })], [0.9, cam(-0.62, 3.9, 4.3, 1.3, 4.2, 0.5, 33, { lens: 0.05, roll: 0.015 }), 'l'], [2.1, cam(-0.2, 1.5, 8.6, 1.35, 3.0, 0, 37, { lens: 0.04 }), 's']],
  colossus: [[0, cam(0.95, 1.05, 4.6, -1.55, 3.6, 0.3, 42, { lens: 0.05, roll: -0.03 })], [0.9, cam(1.05, 1.2, 5.0, -1.5, 3.7, 0.3, 42, { lens: 0.05, roll: -0.02 }), 'l'], [2.1, cam(0.5, 1.4, 8.8, -1.5, 3.4, 0, 40, { lens: 0.04 }), 's']],
  abbot: [[0, cam(-0.5, 4.5, 3.9, 1.6, 4.75, 0.5, 33, { lens: 0.05, roll: 0.02 })], [0.9, cam(-0.4, 4.2, 4.4, 1.6, 4.7, 0.5, 33, { lens: 0.05 }), 'l'], [2.2, cam(-0.3, 1.3, 9.2, 1.7, 3.35, 0, 38, { lens: 0.04 }), 's']],
  worm: [[0, cam(1.7, 0.42, 14.2, -0.2, 2.6, 0, 40, { lens: 0.02 })], [7.2, cam(1.1, 0.5, 12.6, -0.2, 3.1, 0, 40, { lens: 0.02 }), 'l']],
  grow: [[0, cam(-1.9, 0.32, 12.6, 0.05, 1.25, 8.0, 40, { lens: 0.02 })], [1.8, cam(-1.7, 0.28, 12.2, 0.0, 1.4, 8.0, 40, { lens: 0.02 }), 'out']],
  three: [[0, cam(0, 0.8, 13.2, 0, 4.2, 0, 42, { lens: 0.02 })], [5, cam(0, 0.9, 11.6, 0, 4.4, 0, 42, { lens: 0.02 }), 'l']],
};
// the chest of each: close, and closer still when their hearts are asked for
const CHEST = { mother: { x: 0, y: 0.52, f: 0.40, s: 0.34 }, colossus: { x: 0, y: 0.45, f: 0.62, s: 0.42 }, abbot: { x: 0, y: 0.42, f: 0.46, s: 0.36 } };

function boss(id, x, z, yaw) {
  const b = makeBossBody(id), sc = BOSSES[id].scale; b.inner.scale.setScalar(sc); b.root.position.set(x, 0, z); b.yaw.rotation.y = yaw; b.sc = sc * 1.2075; return b;
}
function pose(b, P) { // P: the joints, in radians and body units
  const sp = b.sp25; b.hips.position.set(P.hs || 0, sp.hipY + (P.hy || 0), P.hf || 0); b.hips.rotation.set(P.hx || 0, P.hw || 0, P.hz || 0);
  b.torso.rotation.set(P.tx || 0, P.ty || 0, P.tz || 0); b.head.rotation.set(P.nx || 0, P.ny || 0, P.nz || 0);
  b.armL.rotation.set(P.lx || 0, P.ly || 0, P.lz || 0); b.armR.rotation.set(P.rx || 0, P.ry || 0, P.rz || 0); b.elL.rotation.x = P.el || 0; b.elR.rotation.x = P.er || 0; b.handL.rotation.x = P.wl || 0; b.handR.rotation.x = P.wx || 0;
  b.legL.rotation.x = b.legR.rotation.x = -(P.hx || 0); b.knL.rotation.x = b.knR.rotation.x = 0.05;
  for (const k in b.pivots || {}) { const p = b.pivots[k], r = p.userData.r0 ||= p.rotation.clone(); p.rotation.set(r.x + (P[k + 'x'] || 0), r.y + (P[k + 'y'] || 0), r.z + (P[k + 'z'] || 0)); }
}
// what is built by chance, built the same in every process: once to fill the caches (the first of a kind draws more numbers than the next), and then for good, with dice of its own
const WARM = new Set(); let nth = 0;
export function same(key, make) { if (!WARM.has(key)) { WARM.add(key); make(); } const keep = Math.random; Math.random = dice(++nth * 7919); try { return make(); } finally { Math.random = keep; } }
// A film is shot by several processes side by side, so whatever is built by chance has to come out the same in each of them: its dice start again with every stage.
// (Without it a dead body lay a little differently in every second picture, and seemed to tremble.)
const dice = (n) => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
async function stage(name, set, build, sky = [1.7, 2.7]) {
  const g = new THREE.Group(); g.name = name; R.scene.add(g); let s = null;
  if (set) { const W = R.world; R.world = g; s = await loadSet(set); placeSet(s); R.world = W; }
  const built = [...g.children], c = g.children.find(o => o.name === 'sky'); if (c && set !== 'town') { c.scale.set(sky[0], sky[1], 1); c.position.y = -2.05 + 5.1 * sky[1]; }
  const st = S.stages[name] = { g, name, built, ticks: [], set: s }; const add = (o, tick) => { g.add(o); if (tick) st.ticks.push(tick); return o; }; st.add = add; Math.random = dice([...name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)); await build(st, add, g); g.visible = false; return st;
}
const mist = (st, list) => { for (const [x, y, z, w, h, c, k, s] of list) { const f = fogCard(w, h, c, k, s); f.position.set(x, y, z); st.add(f, (t) => f.tick(t)); } };
const dust = (st, n, box, c, size, seed, rise) => { const m = motes(n, box, c, size, seed, rise); st.add(m, (t) => m.tick(t)); };

// ---------- a worm that somebody carries, or the one that listens ----------
function worm(st) { const keep = R.fx; R.fx = new THREE.Group(); const w = newWorm(0, 0, 1); R.fx = keep; st.add(w.g); w.speed = 0; w.g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return w; }
const spiral = () => { const P = []; let a = Math.PI / 2; for (let i = 0; i < 60; i++) { const r = 0.62 - 0.42 * i / 59; P.push(V(Math.cos(a) * r, 0.18, Math.sin(a) * r)); a += 0.05 / r; } return P; };
const glowCard = (color) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 }, uC: { value: new THREE.Color(color) } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float uK; uniform vec3 uC; void main(){ float d=length(u); gl_FragColor=vec4(uC*(exp(-d*d*5.)*.55+exp(-d*d*38.)*.9)*max(0.,1.-d)*uK,1.); }' })); m.renderOrder = 9; return m; };
const _p = V(), _d = V(), _h = V(), _up = V(0, 1, 0), _q = new THREE.Quaternion();
export const beat = (t) => { const u = (t * 1.25) % 1; return Math.exp(-((u - 0.08) ** 2) * 260) + 0.65 * Math.exp(-((u - 0.30) ** 2) * 260); }; // two knocks, 75 in a minute

// ---------- the threads between the Eye and its children ----------
function tether(end, bend, seed) {
  const a = V(0.5, 42, -46), pts = Array.from({ length: 12 }, (_, i) => { const k = i / 11; return a.clone().lerp(end, k).add(V(Math.sin(k * 7 + seed) * bend * k * (1 - k) * 2, -Math.sin(k * Math.PI) * 5 + Math.sin(k * 11 + seed) * 0.8 * (1 - k), 0)); });
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 1, 14, false), N = g.attributes.normal, P = g.attributes.position; // (the middle of the tube, and which way its wall is: the shader gives it its width)
  for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) - N.getX(i), P.getY(i) - N.getY(i), P.getZ(i) - N.getZ(i));
  const mat = (w, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uSnap: { value: -1 }, uW: { value: w }, uK: { value: k }, uIn: { value: 0 }, uS: { value: seed } },
    vertexShader: 'varying vec3 vN,vV; varying vec2 u; uniform float uT,uSnap,uW,uS; void main(){ u=uv; vec3 p=position; float s=u.x, m=s*(1.-s)*4.; p.x+=sin(s*9.-uT*1.3+uS)*.7*m; p.y+=sin(s*7.+uT*1.1+uS*2.)*.6*m; if(uSnap>0.){ float w=smoothstep(0.,.6,s)*exp(-uSnap*1.1); p.x+=sin(s*16.-uSnap*13.+uS)*5.*w; p.y+=cos(s*13.-uSnap*11.)*4.*w; } float r=uW*(.45+.75*s)*(1.+.25*sin(s*60.-uT*7.+uS)); p+=normal*r; vec4 q=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'varying vec3 vN,vV; varying vec2 u; uniform float uT,uSnap,uK,uIn,uS; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); if(u.x>uIn) discard; float cut=uSnap>0.?mix(.62,.05,1.-exp(-uSnap*1.7)):2.; if(u.x>cut) discard; float pulse=.55+.9*pow(.5+.5*sin(u.x*26.+uT*5.+uS),6.); float h=uSnap>0.?1.-exp(-uSnap*5.):0.; vec3 c=mix(vec3(.16,.95,.32),vec3(1.,.16,.05),h); float tip=uSnap>0.?exp(-(cut-u.x)*26.)*3.:exp(-(uIn-u.x)*30.)*2.*step(uIn,.999); gl_FragColor=vec4(c*(pow(f,1.6)*pulse+tip)*uK*(uSnap>0.?exp(-uSnap*.55):1.),1.); }' });
  const o = new THREE.Group(); for (const [w, k] of [[0.26, 1.5], [0.95, 0.22]]) { const m = new THREE.Mesh(g, mat(w, k)); m.frustumCulled = false; m.renderOrder = 7; o.add(m); }
  o.tick = (t, snap, grown) => { for (const m of o.children) { const u = m.material.uniforms; u.uT.value = t; u.uSnap.value = snap; u.uIn.value = grown; } }; return o;
}

export async function setup() {
  await BAKED.promise; await BAKED.lazy; clearWorld(); for (const g of [R.actors, R.fx]) { while (g.children.length) g.remove(g.children[0]); } R.animated.length = 0;
  R.keyLight.shadow.mapSize.set(2048, 2048); const sc = R.keyLight.shadow.camera; Object.assign(sc, { left: -8, right: 8, top: 7.5, bottom: -7.5, near: 2, far: 46 }); sc.updateProjectionMatrix(); R.keyLight.shadow.map?.dispose(); R.keyLight.shadow.map = null; R.keyLight.shadow.radius = 4; R.keyLight.shadow.bias = -0.0006;
  R.fill = new THREE.PointLight(0xffa050, 0, 40, 1.5); R.scene.add(R.fill); R.edge = new THREE.PointLight(0x7fa6e0, 0, 40, 1.3); R.scene.add(R.edge);
  const child = (name, set, id, x, yaw, fogs, m) => stage(name, set, (st) => {
    st.body = boss(id, x, 0, yaw); st.add(st.body.root); st.pose = POSES[name]; mist(st, fogs); dust(st, ...m);
    st.worm = worm(st); st.worm.g.traverse(o => { if (o.isMesh) { o.renderOrder = 10; o.castShadow = false; o.material = o.material.clone(); o.material.depthTest = o.isMesh && o.geometry === st.worm.body?.geo; o.material.depthFunc = THREE.AlwaysDepth; o.material.transparent = true; } }); st.worm.path = spiral(); st.worm.pos.copy(st.worm.path[0]); st.glow = st.add(glowCard(0x4dff7a));
  });
  await child('mother', 'vhal', 'motherHooks', 1.75, -1.05, [[0, 1.2, -3.2, 26, 5, 0x5b6a68, 0.55, 2], [2, 0.7, 2.6, 20, 2.4, 0x46524f, 0.42, 9], [-4, 3.4, -6.5, 24, 8, 0x4c5a58, 0.4, 5]], [420, [[-8, 0, -5], [8, 7, 5]], 0x9fb6a8, 0.016, 4, 0.1]);
  await child('colossus', 'celest', 'choirColossus', -1.9, 1.0, [[0, 1.0, -3.4, 26, 4.4, 0x4a3532, 0.5, 3], [-2, 0.6, 2.8, 20, 2.2, 0x3a2a28, 0.4, 12], [0, 6.5, -4.5, 26, 7, 0x40302c, 0.35, 7]], [520, [[-8, 0, -5], [8, 8, 5]], 0xffa65a, 0.018, 6, 0.3]);
  await child('abbot', 'oruth', 'bellAbbot', 2.0, -0.95, [[0, 1.2, -3.4, 26, 5, 0x4f5c72, 0.5, 4], [2, 0.6, 2.8, 20, 2.4, 0x3c4658, 0.42, 15], [-3, 5.4, -6, 26, 8, 0x46536a, 0.38, 8]], [560, [[-8, 0, -5], [8, 8, 5]], 0xffb46a, 0.018, 9, 0.35]);
  // the Eye, over the hamlet
  await stage('eye', 'town', (st) => {
    const e = st.eye = filmEye(220, 100); st.g.children.find(o => o.name === 'sky').visible = false; st.add(e, (t) => { e.u.uT.value = t; });
    mist(st, [[-14, 6, -20, 70, 16, 0x41524c, 0.55, 3], [18, 4, -9, 60, 9, 0x35443f, 0.5, 11], [0, 1.5, 4, 60, 5, 0x222b2a, 0.5, 21]]);
    dust(st, 300, [[-20, 0, -30], [20, 26, 12]], 0x9fdcae, 0.05, 2, 0.12);
    st.threads = [tether(V(-52, -3, 4), 9, 1), tether(V(5, -9, 26), 7, 4), tether(V(54, -2, 2), 9, 8)]; st.threads.forEach(o => st.add(o));
    st.glow = new THREE.PointLight(0x6aff8a, 0, 90, 1.2); st.glow.position.set(0.5, 34, -30); st.add(st.glow);
    st.tear = filmTear(); st.tear.renderOrder = 12; st.add(st.tear); st.worm = worm(st); st.worm.path = spiral(); st.worm.pos.copy(st.worm.path[0]); st.flash = st.add(glowCard(0x8dffa8)); st.trail = st.add(glowCard(0x4dff7a));
  });
  // nowhere: black ground and the Eye. Here the worm listens, and here the three stand together
  await stage('pit', null, (st) => {
    const e = st.eye = filmEye(220, 100); st.add(e, (t) => { e.u.uT.value = t + 30; });
    const g = new THREE.PlaneGeometry(70, 60, 280, 240).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i) - 8; P.setZ(i, z); P.setY(i, -0.03 + (0.42 * fbm(x * 0.5, 0, z * 0.5) + 0.13 * fbm(x * 2.1, 4, z * 2.1)) * (Math.hypot(x, z - 9.4) < 2.6 ? 0.25 : 1)); } g.computeVertexNormals();
    st.add(mesh(paint(g, 0x080706, PAT.stone, 0.7, 1.6)));
    mist(st, [[0, 1.6, -9, 60, 6, 0x35443f, 0.6, 3], [6, 0.9, -3, 40, 3, 0x2c3a35, 0.5, 14]]); dust(st, 260, [[-9, 0, -4], [9, 7, 13]], 0x9fdcae, 0.016, 12, 0.2);
    st.three = [['motherHooks', 'mother', -4.5, 0.35], ['bellAbbot', 'abbot', 0, 0], ['choirColossus', 'colossus', 4.5, -0.35]].map(([id, n, x, yaw], i) => { const b = boss(id, x, i === 1 ? -0.9 : 0, yaw); b.n = n; st.add(b.root); return b; });
    const w = st.worm = worm(st); w.path = Array.from({ length: 90 }, (_, i) => { const k = i * 0.05; return V(-0.35 + k * 0.66 + 0.07 * Math.sin(k * 1.8), 0.16, 8.9 + k * 0.40 - 0.10 * Math.sin(k * 1.7)); }); w.pos.copy(w.path[0]);
    st.near = new THREE.PointLight(0x9dffb0, 0, 9, 1.6); st.near.position.set(-1.6, 2.1, 10.6); st.add(st.near); st.back = new THREE.PointLight(0x6aff8a, 0, 60, 1.1); st.back.position.set(0, 9, -9); st.add(st.back);
  });
  if (R.composer) { const comp = R.composer; S.acc = new Mean(R.scene, R.camera); S.acc.setSize(comp._width * comp._pixelRatio, comp._height * comp._pixelRatio); comp.passes[0] = S.acc; S.grade = comp.grade; }
  return Object.keys(S.stages);
}
// the lens: every frame is the mean of a few moments and of a few places on the glass (blur of motion and of depth, and smooth edges)
class Quad { constructor(m) { this.material = m; this.s = new THREE.Scene(); this.s.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), { frustumCulled: false })); this.c = new THREE.Camera(); } render(gl) { const sm = gl.shadowMap, a = sm.autoUpdate; sm.autoUpdate = false; gl.render(this.s, this.c); sm.autoUpdate = a; } }
class Mean {
  constructor(scene, camera) { this.enabled = true; this.clear = false; this.renderToScreen = false; this.needsSwap = false; this.scene = scene; this.camera = camera; this.N = 1; this.at = () => {}; this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }); this.sum = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false });
    this.q = new Quad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 u; void main(){ gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(40.))*k,1.); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true })); }
  setSize(w, h) { this.rt.setSize(w, h); this.sum.setSize(w, h); }
  render(gl, _w, read) {
    const m = this.q.material, auto = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(this.sum); gl.setClearColor(0, 0); gl.clear();
    for (let i = 0; i < this.N; i++) { this.at(i, this.N); gl.setRenderTarget(this.rt); gl.clear(); gl.render(this.scene, this.camera); m.uniforms.t.value = this.rt.texture; m.uniforms.k.value = 1 / this.N; gl.setRenderTarget(this.sum); this.q.render(gl); }
    m.uniforms.t.value = this.sum.texture; m.uniforms.k.value = S.gain ?? 1; gl.setRenderTarget(read); gl.clear(); this.q.render(gl); gl.autoClear = auto;
  }
}
const HAL = (i, b) => { let f = 1, r = 0; i++; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const _r = V(), _u = V(), _f = V(), EYES = ['wake', 'wane', 'tether', 'rage', 'fade', 'last', 'drop'];
export const shotAt = (t) => SHOTS.find(s => t < s.b) || SHOTS.at(-1);
export function place(t, i = 0, N = 1) { // the whole scene as it is at t; i of N: which corner of the lens
  const sh = shotAt(t), [kind, who] = sh.id.split(':'), eye = EYES.includes(kind), st = S.stages[eye ? 'eye' : who || (S.stages[kind] ? kind : 'pit')], lt = t - sh.a, c0 = R.camera;
  for (const k in S.stages) S.stages[k].g.visible = S.stages[k] === st && kind !== 'black';
  for (const f of R.animated) f(t + 40, 0); for (const f of st.ticks) f(t);
  if (st.body) child(st, sh, kind, who || kind, t, lt); else if (!eye) pit(st, kind, t, lt);
  // the lens
  let c; const K = S.over?.cam || LENS[kind];
  if (K) c = lerpKeys(K, lt, K.dims ||= dimsOf(K));
  else { const h = kind === 'heart', k = lt / (sh.b - sh.a), dist = (h ? mix(2.5, 2.05, k) : mix(3.5, 3.1, k)) * (who === 'colossus' ? 1.25 : 1), side = who === 'colossus' ? 1 : -1; c = cam(_h.x + side * dist * (h ? 0.55 : 0.72), _h.y + (h ? -0.25 : 0.35), _h.z + dist * (h ? 0.95 : 0.85), _h.x, _h.y + (h ? 0.05 : 0.2), _h.z, h ? 34 : 40, { lens: 0.03, roll: side * 0.03 }); }
  const shake = kind === 'rage' ? 1.5 * Math.exp(-Math.max(0, lt - 2.1) * 1.6) * smooth(2.08, 2.15, lt) + 0.1 : kind === 'tether' ? 1.1 * Math.exp(-Math.max(0, lt - sh.snap) * 3) * (lt > sh.snap ? 1 : 0) : ['mother', 'colossus', 'abbot'].includes(kind) ? 0.9 * Math.exp(-lt * 7) : kind === 'heart' ? 0.25 * beat(t) : kind === 'drop' && lt > 2.75 ? 1.3 * Math.exp(-(lt - 2.75) * 3.5) : 0, big = eye ? 1 : 0.1;
  const sx = noise(t * 1.1, 3) * 0.04 + noise(t * 2.7, 8) * 0.015 + shake * Math.sin(t * 91) * big, sy = noise(t * 1.3, 13) * 0.04 + noise(t * 3.1, 18) * 0.015 + shake * Math.sin(t * 77 + 1) * big;
  c0.position.set(c.px + sx, c.py + sy, c.pz); c0.up.set(0, 1, 0); c0.fov = c.fov; c0.near = 0.1; c0.far = 400; c0.aspect = 16 / 9; c0.lookAt(c.lx + sx * 0.4, c.ly + sy * 0.4, c.lz); c0.rotateZ(c.roll || 0); c0.updateProjectionMatrix();
  const F = c0.position.distanceTo(_f.set(c.lx, c.ly, c.lz)), focus = kind === 'worm' ? 4.6 : F, a = (c.lens ?? 0) * (N > 1 ? 1 : 0), an = i * 2.399963, rad = Math.sqrt((i + 0.5) / N) * a, dx = Math.cos(an) * rad, dy = Math.sin(an) * rad, e = c0.projectionMatrix.elements;
  c0.updateMatrix(); _r.setFromMatrixColumn(c0.matrix, 0); _u.setFromMatrixColumn(c0.matrix, 1); c0.position.addScaledVector(_r, dx).addScaledVector(_u, dy); if (N > 1) { e[8] += -e[0] * dx / focus + (HAL(i, 2) - 0.5) * 2 / 1920; e[9] += -e[5] * dy / focus + (HAL(i, 3) - 0.5) * 2 / 1080; } c0.projectionMatrixInverse.copy(c0.projectionMatrix).invert(); c0.updateMatrixWorld(true);
  light(sh, kind, who || kind, t, lt);
  if (eye) { for (const o of st.built) { o.userData.vis ??= o.visible; o.visible = o.userData.vis && ['wake', 'tether', 'drop'].includes(kind); } sky(sh, kind, t, lt, st); }
  if (st.glow?.isMesh) st.glow.quaternion.copy(c0.quaternion);
  if (S.grade) { const u = S.grade.uniforms; u.uHurt.value = 0; u.uImpact.value = Math.min(1, shake * (eye ? 0.6 : 1)); }
  R.scene.updateMatrixWorld(true);
}
// one of the three, alone: q(uiet) in the dark with the worm in its chest, or rising into the light
function child(st, sh, kind, who, t, lt) {
  const b = st.body, alone = kind === who, P = st.pose, Dp = P.dims ||= dimsOf(P), first = P[0][0], q = lerpKeys(P, alone ? mix(first, -0.3, smooth(0.15, 1.9, lt)) : first + 0.2, Dp);
  breathe(who, q, t, alone ? 1 : 0.7); pose(b, q); ACT[who](b, q);
  const C = CHEST[who], w = st.worm, on = !alone; w.g.visible = st.glow.visible = on; b.root.updateMatrixWorld(true);
  b.torso.getWorldPosition(_p); b.head.getWorldPosition(_h); _h.sub(_p).multiplyScalar(C.y).add(_p); // the middle of the chest
  _d.set(who === 'colossus' ? 0.72 : -0.72, 0.1, 0.85).normalize(); _h.addScaledVector(_d, C.f * b.sc * 0.5);
  for (const o of st.built) if (o.name === 'sky') o.visible = alone;
  if (!on) return;
  const k = beat(t), s = C.s * (1 + 0.10 * k) * b.sc * 0.62; w.t = t; if (w.body) w.body.ph = t * 2.4; w.layout(0); w.g.scale.setScalar(s); w.g.quaternion.setFromUnitVectors(_up, _d); _q.setFromAxisAngle(_up, t * 0.35); w.g.quaternion.multiply(_q); w.g.position.copy(_h).addScaledVector(_d, -0.12 * s);
  st.glow.position.copy(_h).addScaledVector(_d, 0.1); st.glow.scale.setScalar((kind === 'heart' ? 1.5 : 1.25) * b.sc * 0.55 * (1 + 0.16 * k)); st.glow.material.uniforms.uK.value = (kind === 'heart' ? 0.30 : 0.24) + 0.42 * k; st.glow.material.uniforms.uC.value.set(kind === 'heart' ? 0xff3a20 : 0x4dff7a);
}
function breathe(id, q, t, k) { // nobody stands quite still
  q.tx = (q.tx || 0) + Math.sin(t * 2.3) * 0.02 * k; q.tz = (q.tz || 0) + Math.sin(t * 1.3 + 1) * 0.014; q.nx = (q.nx || 0) + Math.sin(t * 2.3 - 0.6) * 0.035; q.nz = (q.nz || 0) + Math.sin(t * 1.7) * 0.035;
  if (id === 'mother') for (const [n, p] of [['xaN', 0], ['xaF', 1.7], ['xbN', 3.1], ['xbF', 4.4]]) { q[n + 'x'] = (q[n + 'x'] || 0) + 0.06 * Math.sin(t * 2.6 + p); q[n + 'z'] = (q[n + 'z'] || 0) + 0.05 * Math.sin(t * 3.3 + p * 2); }
}
// nowhere: the worm before the Eye, or the three in front of it
function pit(st, kind, t, lt) {
  const three = kind === 'three', w = st.worm, u = st.eye.u; st.three.forEach(b => { b.root.visible = three; }); w.g.visible = !three; st.eye.position.set(0, three ? 21 : 23, -58);
  const P = three ? 0.85 * smooth(0.0, 0.7, lt) : 0; u.uShow.value = three ? 0.8 * smooth(0, 0.5, lt) : 0.92; u.uO.value = three ? 0.82 : mix(0.62, 0.95, smooth(0.2, 1.6, lt)); u.uP.value = P; u.uSq.value = 0; u.uRip.value = -1; u.uWell.value = 0; u.uPup.value = three ? 0.03 : 0.05 + 0.02 * smooth(3, 6, lt);
  u.uL.value.set(three ? 0.5 * Math.sin(lt * 1.25 - 0.6) : -0.05, three ? -0.55 : -0.7);
  if (three) for (const b of st.three) { const K = POSES[b.n], q = lerpKeys(K, K[0][0] + 0.3, K.dims ||= dimsOf(K)); breathe(b.n, q, t + b.root.position.x, 1); const o = {}; for (const n in q) if (!'gx gy gz dx dy dz ax ay az'.includes(n)) o[n] = q[n]; Object.assign(o, REST[b.n]); o.lx = (o.lx || 0) + 0.04 * Math.sin(t * 1.9 + b.sc); o.rx = (o.rx || 0) + 0.04 * Math.sin(t * 1.7 + 1); pose(b, o); }
  else { const G = kind === 'grow' ? mix(1, 1.75, smooth(0.1, 1.3, lt) + 0.04 * Math.sin(lt * 22) * smooth(0.1, 0.4, lt) * (1 - smooth(1, 1.4, lt))) : 1; w.g.scale.setScalar(G); w.g.position.set(-0.35 * (1 - G), 0, 8.9 * (1 - G)); w.t = t + 0.7; if (w.body) w.body.ph = t * 1.6; w.speed = kind === 'grow' ? 0.5 : 0.15; w.layout(0); }
  st.near.color.set(0x9dffb0); st.near.intensity = three ? 0 : kind === 'grow' ? 4.5 : 3.4; st.back.color.set(P > 0.1 ? 0xff3a18 : 0x6aff8a); st.back.intensity = three ? 95 * smooth(0, 0.7, lt) : 9;
}
const REST = { mother: { lx: -0.35, lz: 0.25, el: -0.6, rx: -0.45, rz: -0.2, er: -0.7 }, abbot: { lx: -0.4, el: -0.9, rx: -0.5, er: -0.7 }, colossus: { lx: -0.2, lz: 0.2, el: -0.5, rx: -0.2, rz: -0.2, er: -0.5 } };
function light(sh, kind, who, t, lt) {
  const k = R.keyLight, sp = R.spellLight, T = LIGHT[who], fk = T?.flicker ? 0.92 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 22.7) : 1; sp.intensity = 0; R.fill.intensity = R.edge.intensity = 0;
  if (T) { // a child: out of the dark with a blow of light, or in the dark, lit by what lives in it
    const alone = kind === who, on = alone ? smooth(0, 0.10, lt) : 0, red = kind === 'heart'; k.color.set(T.key[0]); k.position.set(...T.from); k.target.position.set(...T.aim); k.intensity = T.key[1] * fk * on * (1 + 1.6 * Math.exp(-lt * 6)) + (alone ? 0 : 0.28);
    R.hemi.color.set(T.hemi[0]); R.hemi.groundColor.set(T.hemi[1]); R.hemi.intensity = T.hemi[2] * (alone ? 0.15 + 0.7 * on : 0.13); R.moonLight.color.set(T.moon[0]); R.moonLight.intensity = T.moon[1] * (alone ? 0.4 + 0.6 * on : 0.65); R.moonLight.position.set(...(T.moonAt || [7, 9, -12]));
    if (!alone) { sp.color.set(red ? 0xff4a28 : 0x5dff86); sp.distance = 12; sp.decay = 1.5; sp.position.copy(_h).addScaledVector(_d, 0.75); sp.intensity = (red ? 1.6 : 1.3) + 3.4 * beat(t); }
  } else if (kind === 'three') { k.color.set(0xff9a70); k.position.set(-7, 9, 14); k.target.position.set(0, 2.6, 0); k.intensity = 1.5 * smooth(0, 0.6, lt); R.hemi.color.set(0x8a5a50); R.hemi.groundColor.set(0x2a1a14); R.hemi.intensity = 0.75; R.moonLight.color.set(0xff6a3a); R.moonLight.position.set(5, 12, -12); R.moonLight.intensity = 4.5 * smooth(0, 0.7, lt); }
  else if (kind === 'worm' || kind === 'grow') { k.color.set(0xcfeed6); k.position.set(-6, 9, 2); k.target.position.set(0, 0, 9); k.intensity = 0.8; R.hemi.color.set(0x5f8a72); R.hemi.groundColor.set(0x14201a); R.hemi.intensity = 0.4; R.moonLight.color.set(0x7dffa0); R.moonLight.position.set(0, 12, -14); R.moonLight.intensity = 2.4; }
  else { const E = LIGHT.eye; k.color.set(E.key[0]); k.position.set(...E.from); k.target.position.set(0, 2, 0); k.intensity = E.key[1]; R.hemi.color.set(E.hemi[0]); R.hemi.groundColor.set(E.hemi[1]); R.hemi.intensity = E.hemi[2]; R.moonLight.color.set(E.moon[0]); R.moonLight.intensity = E.moon[1]; R.moonLight.position.set(7, 9, -12); }
  k.target.updateMatrixWorld();
}
// ---------- the Eye: wakes, tired; fades; is betrayed; rages; almost goes out; and hopes ----------
const track = (K, t) => { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const A = K[i], B = K[Math.min(i + 1, K.length - 1)]; return B[0] > A[0] ? mix(A[1], B[1], smooth(A[0], B[0], t)) : A[1]; };
const MOOD = { // o: how open, P: how it hurts, k: how bright it still burns, x y: where it looks, p: its pupil
  wake: { o: [[0.7, 0], [1.7, 0.5], [2.2, 0.36], [3.2, 0.7], [5.4, 0.74]], P: [[0, 0]], k: [[0, 0], [1.6, 0.62], [5.4, 0.74]], x: [[1.6, 0], [2.0, -0.5], [3.3, -0.5], [3.7, 0.05]], y: [[1.4, -0.2], [2.0, -0.75], [3.6, -0.8]], p: [[0, 0.09], [3, 0.05]] },
  wane: { o: [[0, 0.8], [2.7, 0.78], [4.6, 0.38], [5.6, 0.34]], P: [[0, 0]], k: [[0, 0.85], [2.6, 0.8], [3.1, 0.55], [3.4, 0.7], [4.7, 0.34], [5.6, 0.3]], x: [[0, 0], [2.8, 0.05], [3.8, 0.2]], y: [[0, -0.35], [2.8, -0.35], [4.6, -0.8]], p: [[0, 0.05], [4.6, 0.11]] },
  tether: { o: [[0, 0.62], [2.6, 0.78], [3.4, 0.8], [3.49, 0.03], [3.9, 0.05], [4.55, 0.8]], P: [[3.35, 0], [3.47, 1], [5.6, 0.9]], k: [[0, 0.65], [2.6, 0.8], [3.4, 1]], x: [[0.4, -0.7], [1.2, -0.7], [1.5, 0.7], [2.3, 0.7], [2.7, 0]], y: [[0, -0.6]], p: [[0, 0.06], [3.45, 0.02], [5.6, 0.04]] },
  rage: { o: [[0, 0.7], [1.9, 0.62], [2.15, 1], [5.2, 0.96]], P: [[0, 0.75], [2.0, 0.8], [2.15, 1]], k: [[0, 1]], x: [[0, -0.4], [1.2, -0.4], [1.45, 0.45], [1.8, 0.45], [2.0, 0]], y: [[0, -0.3], [2.0, -0.1]], p: [[0, 0.035], [2.0, 0.035], [2.15, 0.014], [5.2, 0.022]] },
  fade: { o: [[0, 0.72], [1.9, 0.7], [3.6, 0.3], [4.75, 0.0]], P: [[0, 0.55], [2.0, 0.05]], k: [[0, 0.95], [2.0, 0.7], [4.2, 0.2], [4.85, 0]], x: [[0, 0], [2, 0.1]], y: [[0, -0.2], [2, -0.45], [4, -0.9]], p: [[0, 0.04], [4, 0.13]] },
  drop: { o: [[0, 0.92]], P: [[0, 0]], k: [[0, 1]], x: [[0, 0]], y: [[0, -0.2], [1, -0.7]], p: [[0, 0.055]] },
  last: { o: [[0, 0.8], [1.6, 0.92], [5, 0.92]], P: [[0, 0.25], [1.4, 0]], k: [[0, 0.9], [1.4, 1]], x: [[0, 0.05], [2, 0]], y: [[0, -0.4], [3, -0.12]], p: [[0, 0.03], [2, 0.054]] },
};
function sky(sh, kind, t, lt, st) {
  if (kind === 'fade') lt *= 5 / 4.4; const m = MOOD[kind], u = st.eye.u, P = track(m.P, lt), k = track(m.k, lt) * (['wane', 'fade'].includes(kind) ? 1 + 0.05 * noise(t * 7, 5) : 1), o = clamp(track(m.o, lt) + 0.012 * noise(t * 1.7, 9)), trem = kind === 'rage' ? 0.05 * smooth(2.08, 2.15, lt) : P * 0.012;
  const dim = kind === 'wake' || kind === 'tether' ? 0.35 + 0.65 * k : k;
  u.uO.value = o; u.uP.value = P; u.uSq.value = kind === 'tether' ? smooth(3.42, 3.49, lt) * (1 - smooth(3.85, 4.45, lt)) : kind === 'rage' ? 0.35 : 0; u.uL.value.set(track(m.x, lt) + Math.sin(t * 57) * trem, track(m.y, lt) + Math.sin(t * 49) * trem); u.uPup.value = track(m.p, lt); u.uShow.value = kind === 'wake' ? Math.min(dim, smooth(0, 1.4, lt)) : dim; u.uWell.value = kind === 'last' ? 1.25 * smooth(2.6, 4.2, lt) : 0;
  const r = kind === 'rage' ? lt - 2.12 : kind === 'tether' ? lt - sh.snap : -1; u.uRip.value = r > 0 && r < 0.7 ? 2.3 * r / 0.6 : -1;
  const far = kind === 'wake'; st.eye.scale.setScalar(far ? 0.72 : 1); st.eye.position.set(0.5, far ? 35.5 : 43, -51); if (kind === 'tether') { st.eye.position.y = 42; }
  st.glow.color.set(0x6aff8a).lerp(new THREE.Color(0xff3a18), P); st.glow.intensity = 260 * o * k + 200 * P;
  fall(st, kind, t, lt);
  st.threads.forEach((T, i) => { T.visible = kind === 'tether'; if (T.visible) T.tick(t, lt > sh.snap + i * 0.05 ? lt - sh.snap - i * 0.05 : -1, smooth(0.1 + i * 0.25, 1.3 + i * 0.25, lt)); });
}
const FALL = [1.35, 2.75]; // it lets go, it lands
function fall(st, kind, t, lt) {
  const on = kind === 'drop', T = st.tear, w = st.worm, q = clamp((lt - FALL[0]) / (FALL[1] - FALL[0])), g = smooth(0, 1.25, lt), air = on && lt < FALL[1]; T.visible = st.trail.visible = air && g > 0.02; w.g.visible = air && g > 0.3; st.flash.visible = on && lt >= FALL[1];
  R.spellLight.intensity = 0; if (!on) return; const C = R.camera.quaternion, k = q * q, p = _p.set(mix(-11.5, -0.6, k), mix(36.2, 1.6, k), mix(-44, 5, smooth(0, 1, k))), s = mix(5.2 * g, 1.5, smooth(0, 1, k)), y = 1 + 0.35 * smooth(0.02, 0.5, q);
  T.position.copy(p); T.scale.set(s / Math.sqrt(y), s * y, s / Math.sqrt(y)); T.material.uniforms.uT.value = t; T.material.uniforms.uA.value = smooth(0, 0.15, g);
  w.t = t; if (w.body) w.body.ph = t * 1.6; w.layout(0); w.g.scale.setScalar(s * 0.92); w.g.rotation.set(-Math.PI / 2, 0, t * 1.1); w.g.position.set(p.x, p.y - 0.42 * s, p.z);
  st.trail.quaternion.copy(C); st.trail.position.copy(p).add(_f.set(0, s * 1.2 * smooth(0, 0.3, q), -0.5)); st.trail.scale.set(s * 2.2, s * (2.2 + 4 * smooth(0, 0.4, q)), 1); st.trail.material.uniforms.uK.value = 0.5 * g;
  const a = lt - FALL[1]; st.flash.quaternion.copy(C); st.flash.position.set(-0.6, 1.2, 5.4); st.flash.scale.setScalar(4 + 26 * (1 - Math.exp(-Math.max(0, a) * 3))); st.flash.material.uniforms.uK.value = a >= 0 ? 3.2 * Math.exp(-a * 3.1) : 0;
  const L = R.spellLight; L.color.set(0x8dffa8); L.distance = 60; L.decay = 1.2; L.position.set(p.x, Math.max(2.5, p.y), p.z + 2); L.intensity = a >= 0 ? 420 * Math.exp(-a * 2.4) : 140 * g;
}
export function shoot(t, { N = 1, shutter = 0.5, fps = 24 } = {}) {
  const sh = shotAt(t); if (N === 'auto') { const [k] = sh.id.split(':'); N = k === 'black' ? 1 : k === 'drop' ? 4 : EYES.includes(k) ? 2 : ['worm', 'grow', 'three'].includes(k) ? 4 : 6; }
  const A = S.acc; A.N = N; A.at = (i, n) => place(Math.max(sh.a, Math.min(sh.b - 1e-4, t + (n > 1 ? ((i + 0.5) / n - 0.5) * shutter / fps : 0))), i, n);
  place(t, 0, 1); render(); if (S.grade) S.grade.uniforms.uTime.value = t % 10; return true;
}
// the middle of its chest, a little in front of it, where the light of the worm stands
export const chestAt = (b) => { const C = CHEST[b.n], p = V(), h = V(); b.root.updateMatrixWorld(true); b.torso.getWorldPosition(p); b.head.getWorldPosition(h); h.sub(p).multiplyScalar(C.y).add(p); h.z += C.f * b.sc * 0.5; return h; };
export { R, THREE, V, lerpKeys, dimsOf, cam, boss, pose, stage, mist, dust, worm, spiral, glowCard, tether, breathe, Mean, HAL }; // (falls.js films with them too)
