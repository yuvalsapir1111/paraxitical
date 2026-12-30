// The Tower's film, some twenty seconds: what a climb is, for somebody who has never played a game (December 30, Omer: "more showing than text"). The Tower stands cut open
// like a doll's house, so that up is up. One body, one jar of green fire: every floor won fills it. Then the choice, and both ways it can end: he walks out with
// all of it, or he climbs once more, dies, and the jar breaks. No voice; the few words are the game's (js/ui/towerlesson.js, which plays four pieces of this).
import { R, THREE, V, person, foe, stand, act, blend, keyed, gait, idle, halo, lit, flick } from './falls.js';
import { stage, mist, dust, cam } from './sons.js';
import { flames } from '../world/set25.js';
import { clamp, mix, smooth, noise, fbm, rng, mesh, paint, PAT, TAU } from './props.js';

const GREEN = 0x3cff70, WARM = 0xffa04c, RED = 0xff3a20, H = 3.1, W = 3.6, N = 5, UP = [-0.1, 3.2], BACK = -1.12; // H: a floor's height; W: half its width; UP: where the stairs begin and end; BACK: how deep they stand
const p1 = V(), p2 = V(), p3 = V(), PI = Math.PI, LEFT = -PI / 2 + 0.3, RIGHT = PI / 2 - 0.3;

// ---------- the Tower, cut open ----------
// a wall of blocks: every stone a little in or out, and of its own grey
function blocks(w, h, seed = 1, o = {}) {
  const bw = 0.62, bh = 0.31, g = new THREE.PlaneGeometry(w, h, Math.ceil(w * 26), Math.ceil(h * 26)), P = g.attributes.position, tone = []; 
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) + w / 2, y = P.getY(i) + h / 2, r = Math.floor(y / bh), q = x / bw + (r % 2) * 0.5, c = Math.floor(q), u = Math.abs(q - c - 0.5) * 2, v = Math.abs(y / bh - r - 0.5) * 2, own = noise(c * 7.3 + seed * 11, r * 5.1, 3); const gap = Math.max(smooth(0.86, 0.97, u), smooth(0.74, 0.95, v)); P.setZ(i, own * 0.035 + fbm(x * 3, y * 3, seed) * 0.03 - gap * 0.06); tone.push((0.82 + own * 0.34) * (1 - gap * 0.55)); }
  g.computeVertexNormals(); paint(g, o.color ?? 0x6a6154, PAT.stone, 0.35, 3); const C = g.attributes.color; for (let i = 0; i < C.count; i++) C.setXYZ(i, C.getX(i) * tone[i], C.getY(i) * tone[i], C.getZ(i) * tone[i]); return mesh(g);
}
function slab(w, h, d, x, y, z, color = 0x574e43, pat = PAT.stone) { const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.ceil(w * 8)), Math.max(1, Math.ceil(h * 8)), Math.max(1, Math.ceil(d * 8))), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), k = 0.016 * noise((a + x) * 5, (b + y) * 5, (c + z) * 5); P.setXYZ(i, a + k, b + k, c + k); } g.computeVertexNormals(); const m = mesh(paint(g, color, pat, 0.45, 4)); m.position.set(x, y, z); return m; }
function build(st) {
  const g = new THREE.Group(), fires = [];
  for (let n = 0; n < N; n++) {
    const y = n * H, wall = blocks(W * 2, H, n + 1); wall.position.set(0, y + H / 2, -1.66); g.add(wall);
    // the floor: whole in front, open at the back where the stairs come up
    g.add(slab(W * 2 + 0.9, 0.26, 1.9, 0, y - 0.13, 0.35, 0x6e6252)); if (n) g.add(slab(W + 1.0, 0.26, 1.05, -W / 2 + 0.3, y - 0.13, -1.12, 0x6e6252), slab(0.5, 0.26, 1.05, W - 0.05, y - 0.13, -1.12, 0x6e6252)); else g.add(slab(W * 2 + 0.9, 0.26, 1.05, 0, y - 0.13, -1.12, 0x6e6252));
    // the outer walls, cut: the blocks are seen in the cut
    for (const s of [-1, 1]) { const door = n === 0 && s === 1, r0 = door ? 8 : 0; for (let r = r0; r < 10; r++) { const hh = H / 10, k = noise(r * 3.7, n * 5 + s, 2); g.add(slab(0.5 + k * 0.05, hh - 0.022, 2.95, s * (W + 0.22), y + hh * (r + 0.5) - 0.02, -0.18 + k * 0.03, r % 2 ? 0x5e5548 : 0x6b6051)); } }
    // stairs
    const S = 13; for (let i = 0; i < S; i++) { const x = mix(UP[0], UP[1], (i + 0.5) / S), top = (i + 1) / S * H; if (n < N - 1) g.add(slab((UP[1] - UP[0]) / S + 0.03, 0.2, 0.92, x, y + top - 0.1, BACK, 0x7a6c58)); }
    // a banner, and two flames
    fires.push([-2.9, y + 1.85, -1.42, 0.8], [0.55, y + 1.95, -1.42, 0.0], [-0.75, y + 1.85, -1.42, 0.8]); for (const x of [-2.9, -0.75]) { const c = mesh(paint(new THREE.CylinderGeometry(0.09, 0.05, 0.16, 12, 2), 0x2a2622, PAT.metal, 0.3)); c.position.set(x, y + 1.74, -1.44); g.add(c); }
  }
  // the teeth on the top, and the road outside
  for (let i = -3; i <= 3; i++) g.add(slab(0.62, 0.7, 0.5, i * 1.2, N * H + 0.3, -1.6)); g.add(slab(W * 2 + 0.9, 0.3, 3, 0, N * H - 0.1, -0.2));
  const G = new THREE.PlaneGeometry(60, 26, 240, 110).rotateX(-PI / 2), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, -0.03 + 0.1 * fbm(x * 0.6, 0, z * 0.6) * smooth(4.2, 7, Math.abs(x)) - (Math.abs(x) < 4.3 ? 0.3 : 0)); } G.computeVertexNormals(); g.add(mesh(paint(G, 0x2c2a22, PAT.stone, 0.7, 1.8)));
  // the door frame, and the town he goes home to
  g.add(slab(0.2, 2.5, 0.22, W + 0.5, 1.2, 1.18, 0x4a3524, PAT.wood), slab(0.2, 2.5, 0.22, W + 0.5, 1.2, -1.4, 0x4a3524, PAT.wood), slab(0.26, 0.24, 2.9, W + 0.5, 2.45, -0.1, 0x4a3524, PAT.wood));
  const win = new THREE.MeshBasicMaterial({ color: 0xffb060 }); for (const [x, z, w, h] of [[8.4, -4.2, 2.6, 2.4], [11.6, -5.2, 3, 3], [15, -4.6, 2.8, 2.2]]) { g.add(slab(w, h, 2, x, h / 2, z, 0x3a342c)); const r = mesh(paint(new THREE.CylinderGeometry(0.02, w * 0.78, 1.7, 4, 6).rotateY(PI / 4), 0x231d1a, PAT.wood, 0.5)); r.position.set(x, h + 0.82, z); g.add(r); for (const d of [-0.28, 0.28]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.5), win); o.position.set(x + d * w, h * 0.55, z + 1.04); g.add(o); } }
  st.add(g); st.add(flames(fires.filter(f => f[3])));
}

// ---------- the jar he carries: glass in an iron cage, and the fire in it ----------
function jar() {
  const g = new THREE.Group(), glass = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24).scale(1, 1.15, 1), new THREE.MeshStandardMaterial({ color: 0x9fe8b8, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.1, depthWrite: false })), iron = 0x4a4038;
  const fire = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18).scale(1, 1.1, 1), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uF: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 p,n,v; void main(){ p=position; vec4 q=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-q.xyz; gl_Position=projectionMatrix*q; }',
    fragmentShader: 'varying vec3 p,n,v; uniform float uT,uF; void main(){ float lv=-.2+uF*.42+.018*sin(p.x*30.+uT*7.); float a=smoothstep(lv+.02,lv-.02,p.y); float f=pow(abs(dot(normalize(n),normalize(v))),1.5); vec3 c=mix(vec3(.05,.75,.25),vec3(.75,1.,.7),f*f); gl_FragColor=vec4(c*a*(.35+.6*f),1.); }' }));
  g.add(fire, glass); for (let i = 0; i < 3; i++) { const t = mesh(paint(new THREE.TorusGeometry(0.212, 0.012, 8, 40).scale(1, 1.15, 1), iron, PAT.metal, 0.3)); t.rotation.y = i * PI / 3; g.add(t); } for (const y of [0.235, -0.235]) { const c = mesh(paint(new THREE.CylinderGeometry(0.075, 0.095, 0.05, 16), iron, PAT.metal, 0.3)); c.position.y = y; g.add(c); } const r = mesh(paint(new THREE.TorusGeometry(0.06, 0.011, 8, 20), iron, PAT.metal, 0.3)); r.position.y = 0.31; g.add(r); g.fire = fire.material.uniforms; g.whole = [fire, glass]; return g;
}
// the green fire that leaves a fallen foe and flies into the jar
function wisps(n = 16, seed = 3) {
  const r = rng(seed), L = Array.from({ length: n }, () => { const m = halo(GREEN, 1, 1.4); m.k = { a: r() * TAU, d: r() * 0.45, h: 0.5 + r() * 1.1, s: 0.13 + r() * 0.13 }; return m; }), g = new THREE.Group(); g.add(...L);
  g.fly = (t, from, to) => L.forEach((m) => { const q = m.k, u = clamp((t - q.d) / 0.75), e = u * u * (3 - 2 * u); if (t < 0 || u >= 1) return m.at(p3, 0, 0); p3.copy(from).lerp(to, e); p3.y += Math.sin(u * PI) * q.h * 0.8; p3.x += Math.sin(u * PI) * Math.cos(q.a) * 0.45; p3.z += Math.sin(u * PI) * Math.sin(q.a) * 0.3 + 0.1; m.at(p3, q.s * (0.8 + 0.6 * Math.sin(u * PI)) * smooth(0, 0.12, u + 0.04), 0.75); }); return g;
}
function shards(n = 60, seed = 8) { // what is left of the glass
  const r = rng(seed), g = new THREE.TetrahedronGeometry(0.05), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xb8f0c8, roughness: 0.15, metalness: 0.1, emissive: 0x1c5a30 }), n), D = Array.from({ length: n }, () => ({ v: V((r() - 0.5) * 4, 1 + r() * 3, (r() - 0.3) * 3), s: 0.4 + r() * 1.3, a: r() * 9 })), o = new THREE.Object3D(); m.frustumCulled = false;
  m.tick = (t, at, floor) => { m.visible = t > 0; D.forEach((d, i) => { const e = Math.min(t, 0.75); o.position.set(at.x + d.v.x * e, Math.max(floor + 0.03, at.y + d.v.y * e - 5.5 * t * t), at.z + d.v.z * e); o.rotation.set(d.a + e * 9, d.a * 2 + e * 7, 0); o.scale.setScalar(d.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; return m;
}

// arrows that run along a way: down to the door, or up
const DOWN = [[1.45, H + 0.55], [2.3, H + 0.55], [3.05, H + 0.2], [2.35, H - 0.62], [1.6, H - 1.5], [1.1, H - 2.3], [1.9, 0.5], [2.8, 0.5], [3.7, 0.5], [4.6, 0.5], [5.5, 0.5]], CLIMB = [[1.5, H + 1.6], [2.05, H + 2.2], [2.6, H + 2.85], [2.5, H + 3.7], [1.65, H + 3.75], [0.8, H + 3.75]];
function way(P, color) {
  const g = new THREE.Group(), sh = new THREE.Shape([[-0.2, -0.3], [0.0, -0.3], [0.26, 0], [0.0, 0.3], [-0.2, 0.3], [0.06, 0]].map(([x, y]) => new THREE.Vector2(x, y))), geo = new THREE.ShapeGeometry(sh);
  P.forEach(([x, y], i) => { const [a, b] = i < P.length - 1 ? [P[i], P[i + 1]] : [P[i - 1], P[i]], m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false })); m.position.set(x, y, 1.1); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); m.renderOrder = 10; g.add(m); });
  g.run = (t, k) => { g.visible = k > 0; g.children.forEach((m, i) => { const u = (t * 1.5 - i / g.children.length + 9) % 1; m.material.opacity = k * smooth(0, 0.08, t - i * 0.05) * (0.7 + 0.3 * Math.exp(-u * 3.2)); m.scale.setScalar(1.3 + 0.25 * Math.exp(-u * 5)); }); }; return g;
}

// ---------- what they do ----------
const HOLD = { lx: -0.95, el: -0.75, lz: -0.32 }; // the arm that carries the jar
const READY = { hy: -0.05, fL: 0.2, fR: -0.2, tx: 0.12, nx: -0.04, rx: -0.55, er: -1.0, rz: 0.2, ...HOLD }, WIND = { hy: -0.03, fL: 0.12, fR: -0.28, tx: -0.2, ty: 0.45, nx: 0.05, rx: -2.85, er: -0.9, rz: 0.25, ...HOLD }, CUT = { hy: -0.13, fL: 0.42, fR: -0.3, tx: 0.48, ty: -0.4, nx: -0.2, rx: -0.75, er: -0.1, rz: -0.1, ...HOLD };
const strike = (t, at) => keyed([[at - 0.62, READY], [at - 0.2, WIND], [at, CUT, 'in2'], [at + 0.22, CUT], [at + 0.75, READY]], t);
const MENACE = { hy: -0.06, fL: 0.22, fR: -0.18, tx: 0.22, nx: -0.12, lx: -1.15, el: -0.7, rx: -1.25, er: -0.6 };
// down he goes, by his heels, away from the blow (s: which way)
function fall(b, t, s) { const k = clamp(t / 0.62), e = k * k; b.root.rotation.z = s * (e * 1.5 - 0.09 * Math.sin(clamp((t - 0.62) / 0.25) * PI)); }
const carry = (st, b, size, full, t) => { const j = st.jar; b.handL.updateWorldMatrix(true, false); b.handL.getWorldPosition(p1); j.visible = true; j.whole.forEach(o => { o.visible = true; }); j.scale.setScalar(size); j.position.set(p1.x + 0.02, p1.y - 0.3 * size, p1.z + 0.08); j.rotation.set(0.06 * Math.sin(t * 5), 0.4, 0.1 * Math.sin(t * 4.2)); j.fire.uT.value = t; j.fire.uF.value = full; return j.position; };
const jarLight = (st, full, k = 1) => [GREEN, (0.3 + 1.7 * full) * k, V(st.jar.position.x, st.jar.position.y + 0.15, st.jar.position.z + 0.45), 5.5];
const base = (o = {}) => ({ key: [0xffd2a0, 1.5], from: [-6, 14, 13], aim: [0, 3, 0], hemi: [0x8088a8, 0x4a3a2c, 0.75], moon: [0x86a8e0, 1.4], moonAt: [7, 12, -9], ...o });
function rest(st, t, down = 0) { // everybody in his place; down: how many floors are already won
  st.w.forEach(w => w.fly(-1)); st.shards.visible = false; st.puff.at(p1, 0, 0); st.ways.forEach(w => { w.visible = false; });
  st.foes.forEach((b, i) => { b.root.visible = i >= down; b.root.rotation.z = 0; const F = PLACE[i]; stand(b, F[0], i * H, 0.25, F[2] ?? RIGHT, F[1]); act(b, t + i * 3, i > 1 ? idle(t, i * 4, { ...MENACE, tx: 0.16 + 0.03 * Math.sin(t * 2 + i) }) : idle(t, i * 4, { tx: 0.14 })); }); st.me.root.rotation.z = 0; st.me.root.visible = true;
}
const PLACE = [[-1.75, 1], [-1.35, 1.05], [-1.15, 0.93], [-0.8, 1.0], [0.2, 0.85]];
// up the stairs of floor n: k 0..1, the end of it is the floor above
function climb(b, n, k, dist) { const x = mix(UP[0] - 0.25, UP[1] + 0.12, k), y = n * H + H * clamp((x - UP[0]) / (UP[1] - UP[0])); stand(b, x, y, BACK, RIGHT, 1); const P = gait(b, dist, 2.6, { nod: -0.1 }); act(b, dist, { ...P, ...HOLD, tx: P.tx + 0.16, yL: P.yL * 1.6 + 0.03, yR: P.yR * 1.6 + 0.03 }); }

const FOES = ['flesh_maggot', 'sea_shackled', 'church_templar', 'flesh_mantis', 'church_seraph'];
export default {
  need: ['host_squire', ...FOES],
  fade: (t) => smooth(0, 0.5, t) * (1 - smooth(END - 0.45, END - 0.05, t)),
  async sets() {
    await stage('tower', null, (st) => {
      build(st); st.me = person('host_squire', { weapon: 'sword' }); st.add(st.me.root); st.foes = FOES.map(k => { const b = foe(k); st.add(b.root); return b; }); st.jar = st.add(jar()); st.glow = st.add(halo(GREEN, 1)); st.w = [st.add(wisps(18, 3)), st.add(wisps(26, 9)), st.add(wisps(44, 21))]; st.shards = st.add(shards()); st.puff = st.add(halo(GREEN, 1, 1.2)); st.ways = [st.add(way(DOWN, 0x2fe86a)), st.add(way(CLIMB, 0xff2a12))];
      const sky = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), new THREE.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float m=length((u-vec2(.62,.52))*vec2(1.7,1.)); gl_FragColor=vec4(mix(vec3(.018,.03,.045),vec3(.05,.085,.11),smoothstep(.75,.3,u.y))+vec3(.10,.15,.17)*exp(-m*m*26.)+vec3(.75,.85,.85)*smoothstep(.0285,.0265,m),1.); }' })); sky.position.set(0, 12, -34); st.add(sky);
      mist(st, [[0, 1, -7, 44, 6, 0x35443f, 0.55, 3], [9, 0.8, -1.8, 26, 2.6, 0x46524a, 0.35, 14], [-10, 1, -2, 22, 3, 0x35443f, 0.4, 9]]); dust(st, 240, [[-5, 0, -1.6], [5, 12, 3]], 0xffc070, 0.012, 5, 0.5);
    });
  },
  shots: [
    // the Tower: in every room somebody waits, and a small man at its door
    { id: 'see', len: 2.7, st: 'tower', N: 4, cam: [[0, cam(0.9, 6.6, 22.5, 0.3, 6.5, 0, 38, { lens: 0.02 })], [0.7, cam(0.9, 6.5, 22, 0.3, 6.3, 0, 38, { lens: 0.02 })], [2.7, cam(0.7, 2.3, 9.4, 0.5, 1.6, 0, 37, { lens: 0.02 })]], go(t, lt, st) {
      rest(st, t); const d = lt * 1.75, x = 6.3 - d; stand(st.me, x, 0, 0.3, LEFT, 1); act(st.me, t, { ...gait(st.me, d, 1.75), ...HOLD }); carry(st, st.me, 0.85, 0.03, t); st.glow.at(st.jar.position, 0.4, 0.05);
      lit(base({ fill: [WARM, 9 * flick(t), [-0.6, 2.1, 1.6], 9], edge: [WARM, 8 * flick(t, 3), [-0.4, 2.1 + H, 1.6], 9], spot: [RED, 9 * (1 - smooth(1.5, 2.4, lt)), [0, 2.1 + H * 2.4, 1.8], 12] })); } },
    // floor 1 is won: its fire goes into the jar
    { id: 'one', len: 3.1, st: 'tower', N: 5, cam: [[0, cam(0.7, 1.75, 6.2, -0.55, 1.15, 0, 36, { lens: 0.025 })], [3.1, cam(0.35, 1.6, 4.9, -0.35, 1.15, 0, 36, { lens: 0.025 })]], shake: (lt) => (lt > 0.95 ? 0.5 * Math.exp(-(lt - 0.95) * 7) : 0), go(t, lt, st) {
      rest(st, t); const k = smooth(0, 0.55, lt), x = mix(1.1, -0.55, k), full = 0.42 * smooth(1.9, 2.6, lt), hit = lt - 0.95; stand(st.me, x, 0, 0.3, LEFT, 1); act(st.me, t, blend({ ...gait(st.me, 1.75 - x, 2.4), ...HOLD }, strike(lt, 0.95), smooth(0.25, 0.55, lt)));
      const f = st.foes[0]; if (hit > 0) { act(f, t, { ...MENACE, tx: -0.4, nx: -0.4, lx: -0.9, rx: -0.9 }); fall(f, hit, 1); } else act(f, t, blend(idle(t, 0), MENACE, smooth(0.1, 0.6, lt)));
      carry(st, st.me, mix(0.85, 1.05, smooth(1.9, 2.6, lt)), Math.max(0.03, full), t); st.w[0].fly(lt - 1.35, p2.set(-2.2, 0.5, 0.4), st.jar.position); st.glow.at(st.jar.position, 0.6 + full * 0.5, 0.1 + 0.3 * full + 0.3 * Math.exp(-(((lt - 2.1) * 4) ** 2)));
      lit(base({ fill: [WARM, 10 * flick(t), [-1.6, 2.2, 1.7], 8], spot: jarLight(st, full), edge: [WARM, 5 * flick(t, 2), [2.3, 2.3, 1.2], 6] })); } },
    // up: floor 2, a stronger one, and the jar is full
    { id: 'two', len: 4.1, st: 'tower', N: 5, cam: [[0, cam(1.3, 2.6, 7.0, 1.1, 2.0, 0, 38, { lens: 0.025 })], [1.35, cam(1.2, 4.9, 7.0, 1.1, 4.4, 0, 38, { lens: 0.025 })], [2.2, cam(0.7, 4.8, 5.9, -0.1, 4.25, 0, 36, { lens: 0.025 })], [4.1, cam(0.5, 4.7, 4.9, 0.05, 4.25, 0, 36, { lens: 0.025 })]], shake: (lt) => (lt > 2.45 ? 0.6 * Math.exp(-(lt - 2.45) * 7) : 0), go(t, lt, st) {
      rest(st, t, 1); const f = st.foes[1], hit = lt - 2.45, full = 0.42 + 0.53 * smooth(3.1, 3.75, lt), size = mix(1.05, 1.32, smooth(3.1, 3.75, lt));
      if (lt < 1.35) climb(st.me, 0, lt / 1.35, lt * 3.4); else { const k = smooth(1.35, 2.15, lt), x = mix(3.3, -0.12, k), z = mix(BACK, 0.3, smooth(0, 0.35, k)); stand(st.me, x, H, z, mix(RIGHT, LEFT, smooth(0, 0.18, k)), 1); act(st.me, t, blend({ ...gait(st.me, 3.3 - x, 3), ...HOLD }, strike(lt, 2.45), smooth(1.85, 2.15, lt))); }
      if (hit > 0) { act(f, t, { ...MENACE, tx: -0.4, nx: -0.4, lx: -0.9, rx: -0.9 }); fall(f, hit, 1); } else act(f, t, blend(idle(t, 4), MENACE, smooth(1.4, 2.1, lt)));
      carry(st, st.me, size, full, t); st.w[1].fly(lt - 2.75, p2.set(-1.8, H + 0.5, 0.4), st.jar.position); st.glow.at(st.jar.position, 0.7 + full * 0.5, 0.1 + 0.25 * full + 0.3 * Math.exp(-(((lt - 3.4) * 4) ** 2)));
      const y = H * smooth(0.5, 1.5, lt); lit(base({ aim: [0, 3 + y, 0], from: [-6, 14 + y, 13], fill: [WARM, 10 * flick(t), [-1.4, 2.2 + y, 1.7], 8], spot: jarLight(st, full), edge: [WARM, 6 * flick(t, 2), [2.3, 2.3 + y, 1.2], 6] })); } },
    // the choice, all of it in one picture: the open door below, and above somebody much bigger
    { id: 'choose', len: 3.0, st: 'tower', N: 4, cam: [[0, cam(0.7, 4.75, 7.2, 0.3, 4.4, 0, 38, { lens: 0.02 })], [1.1, cam(0.7, 4.8, 14.3, 0.9, 4.65, 0, 38, { lens: 0.02 })], [3.0, cam(0.7, 4.8, 13.9, 0.9, 4.65, 0, 38, { lens: 0.02 }), 'l']], go(t, lt, st) {
      rest(st, t, 2); const look = Math.sin(clamp((lt - 0.7) / 1.0) * PI), look2 = Math.sin(clamp((lt - 1.8) / 1.0) * PI); stand(st.me, 0.55, H, 0.35, 0.25 + 0.5 * look, 1); act(st.me, t, idle(t, 2, { ...HOLD, nx: 0.35 * look - 0.45 * look2, ny: 0.5 * look - 0.1 * look2 })); carry(st, st.me, 1.32, 0.95, t); st.glow.at(st.jar.position, 1.2, 0.35);
      const a = smooth(0.7, 1.1, lt), b = smooth(1.7, 2.1, lt); st.ways[0].run(lt - 0.8, a); st.ways[1].run(lt - 1.8, b); lit(base({ key: [0xffd2a0, 1.0], hemi: [0x8088a8, 0x4a3a2c, 0.6], fill: [0xffb860, 6 + 22 * a * flick(t), [3.2, 1.5, 1.7], 8], spot: jarLight(st, 0.95), edge: [RED, 3 + 30 * b * flick(t, 2), [-0.6, 2 * H + 1.7, 2.0], 9] })); } },
    // he leaves: all of it is his
    { id: 'leave', len: 3.0, st: 'tower', N: 5, cam: [[0, cam(8.0, 1.5, 5.6, 4.7, 1.2, 0, 38, { lens: 0.025 })], [3.0, cam(8.7, 1.35, 5.2, 6.35, 1.2, 0, 36, { lens: 0.025 })]], go(t, lt, st) {
      rest(st, t, 2); const d = lt * 1.45, x = 3.1 + d, up = smooth(1.5, 2.1, lt); stand(st.me, x, 0, 0.35, mix(RIGHT - 0.15, 0.45, up), 1); const P = gait(st.me, d, 1.45); act(st.me, t, { ...P, ...HOLD, lx: mix(HOLD.lx, -2.1, up), lz: mix(HOLD.lz, -0.75, up), el: mix(HOLD.el, -0.5, up), nx: P.nx - 0.25 * up }); carry(st, st.me, 1.32, 0.97, t); st.glow.at(st.jar.position, 1.2 + 0.3 * up, 0.3 + 0.1 * up);
      lit(base({ key: [0xffd8a8, 2.0], from: [12, 12, 12], aim: [6, 1, 0], fill: [0xffb860, 11 * flick(t), [3.4, 1.8, 1.3], 7], spot: jarLight(st, 0.97, 1.25), edge: [0xffb060, 9, [9.4, 2.4, -2.2], 9] })); } },
    // or he climbs once more: it kills him, and the jar breaks
    { id: 'climb', len: 5.2, st: 'tower', N: 5, cam: [[0, cam(1.5, H + 2.9, 7.0, 1.2, H + 2.4, 0, 38, { lens: 0.025 })], [1.25, cam(1.2, 2 * H + 1.6, 7.0, 0.9, 2 * H + 1.45, 0, 38, { lens: 0.025 })], [2.3, cam(0.9, 2 * H + 1.35, 6.2, 0.1, 2 * H + 1.5, 0, 38, { lens: 0.025 })], [3.1, cam(0.9, 2 * H + 1.2, 6.0, 0.5, 2 * H + 1.2, 0, 38, { lens: 0.025 })], [5.2, cam(1.1, 2 * H + 1.0, 4.6, 0.95, 2 * H + 0.65, 0, 36, { lens: 0.025 })]], shake: (lt) => (lt > 2.75 ? 1.0 * Math.exp(-(lt - 2.75) * 5) : 0) + (lt > 3.32 ? 0.5 * Math.exp(-(lt - 3.32) * 7) : 0), go(t, lt, st) {
      rest(st, t, 2); const y = 2 * H, f = st.foes[2], B = 2.75, hit = lt - B, dead = smooth(3.3, 4.1, lt);
      if (lt < 1.2) climb(st.me, 1, lt / 1.2, lt * 3.6); else { const k = smooth(1.2, 1.95, lt), x = mix(3.3, 0.62, k); stand(st.me, x + 0.35 * smooth(0, 0.3, hit), y, mix(BACK, 0.35, smooth(0, 0.35, k)), mix(RIGHT, LEFT, smooth(0, 0.18, k)), 1); act(st.me, t, hit > 0 ? blend(READY, { ...READY, tx: -0.45, nx: -0.5, lx: -1.6, rx: -1.7, el: -0.2, er: -0.3 }, smooth(0, 0.2, hit)) : blend({ ...gait(st.me, 3.3 - x, 3), ...HOLD }, { ...READY, tx: mix(0.12, -0.12, smooth(2.2, 2.7, lt)) }, smooth(1.7, 1.95, lt))); if (hit > 0) fall(st.me, hit, -1); }
      act(f, t, keyed([[1.3, MENACE], [B - 0.75, MENACE], [B - 0.22, { ...MENACE, tx: -0.3, ty: 0.35, nx: 0.1, rx: -2.9, er: -0.7, lx: -2.4, el: -0.8 }], [B, { ...MENACE, hy: -0.12, fL: 0.4, tx: 0.55, ty: -0.25, nx: -0.25, rx: -0.75, er: -0.15, lx: -0.8, el: -0.4 }, 'in2'], [B + 0.4, { ...MENACE, hy: -0.12, fL: 0.4, tx: 0.5, ty: -0.2, nx: -0.2, rx: -0.75, er: -0.15, lx: -0.8, el: -0.4 }], [B + 1.4, { ...MENACE, tx: 0.1 }]], lt));
      // the jar leaves his hand, and breaks on the floor
      const j = st.jar, G = V(1.95, y + 0.27, 0.95), q = hit / 0.57; if (hit <= 0) st.last = carry(st, st.me, 1.32, 0.97, t).clone(); else { const a = V(0.35, y + 1.05, 0.65); j.visible = q < 1; j.scale.setScalar(1.32); j.position.lerpVectors(a, G, clamp(q)); j.position.y += Math.sin(clamp(q) * PI) * 0.6; j.rotation.set(q * 3, 0, -q * 4); j.fire.uT.value = t; j.fire.uF.value = 0.97; }
      const br = lt - B - 0.57; st.shards.tick(br, G, y); st.w[2].fly(br < 0 ? -1 : br * 0.62, G, p2.set(1.6, y + 3.4, -0.6)); st.puff.at(G, br > 0 ? 0.6 + br * 3 : 0, br > 0 ? 1.4 * Math.exp(-br * 4) : 0); st.glow.at(j.position, hit < 0.57 ? 1.2 : 0, 0.35);
      const g = br < 0 ? 1 : Math.exp(-br * 1.5); lit(base({ key: [0xffd2a0, 1.4 * (1 - 0.6 * dead)], hemi: [0x8088a8, 0x4a3a2c, 0.7 * (1 - 0.55 * dead)], aim: [0, 3 + y, 0], from: [-6, 14 + y, 13], fill: [mixC(WARM, RED, smooth(1.0, 2.0, lt)), 11 * flick(t) * (1 - 0.35 * dead), [-1.6, y + 2.3, 1.7], 8], spot: br < 0 ? jarLight(st, 0.97) : [GREEN, 4 * g, [G.x, y + 0.7, G.z + 0.3], 6], edge: [RED, 7 * smooth(1, 2, lt), [2.4, y + 2.4, -0.4], 7] })); } },
  ],
};
const END = 2.7 + 3.1 + 4.1 + 3.0 + 3.0 + 5.2;
const mixC = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
