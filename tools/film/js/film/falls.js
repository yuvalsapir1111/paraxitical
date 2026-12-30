// PARAXITICAL, how three children fell: the film of each great one, some twenty seconds (tools/film/falls/README.md). The Lord tells it in
// Yuval's words and voice; the picture shows what he says: who they were, what was done to them or by them, and everybody they now send after you.
// Here is what the three films share: bodies that walk and act as a plain function of time, water, fire, bugs, light and the lens. Each film is a file of
// its own (fall_mother.js, fall_colossus.js, fall_abbot.js): its stages, and a list of shots. Filmed with the game's own engine, sets and people.
import { R, THREE, V, S, lerpKeys, dimsOf, Mean, HAL } from './sons.js';
import { clearWorld } from '../world/scenes.js';
import { render } from '../engine/render.js';
import { BAKED, dress25 } from '../sculpt/dress25.js';
import { flames } from '../world/set25.js';
import { Body, makeEnemyBody } from '../battle/actors.js';
import { verminSample } from '../battle/vermin.js';
import { ENEMIES } from '../game/data.js';
import { clamp, mix, smooth, noise, fbm, NOISE, rng, TAU, paint, mesh, PAT } from './props.js';
export { R, THREE, V, S, ENEMIES, lerpKeys, dimsOf };

const FILMS = { mother: './fall_mother.js', colossus: './fall_colossus.js', abbot: './fall_abbot.js', tower: './tower.js', win: './win.js' };
let F = null; // the film: { need: [kinds], sets(), shots: [{ id, a, b, st, cam: keys, go(t, lt, k), light, lens, shake(lt), samples }], fade(t) }

// ---------- bodies ----------
const WORLD = { palette: { cloth: 0x4a4a46, stone: 0x6a6a64 } };
const bare = (b) => { b.shadow.visible = false; b.inBattle = false; b.root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return b; };
// a film's own person (tools/foes/folk.py), or one of the host bodies with a weapon in the hand
export function person(kind, o = {}) { const b = new Body({ skin: 0xb3a28c, cloth: 0x4a4a46, cloth2: 0x2a2c2e, metal: 0x7d8589, head: 'bare', weapon: 'none' }); if (!dress25(b, kind, { weapon: o.weapon || 'none', skin: o.skin, bulk: o.bulk })) throw new Error('no body ' + kind); b.kind = kind; if (kind.startsWith('host_')) for (const e of b.eyes || []) { while (e.children.length) e.remove(e.children[0]); e.material = new THREE.MeshStandardMaterial({ color: 0x9a907c, roughness: 0.35 }); } return bare(b); }
export function foe(kind) { const b = makeEnemyBody(kind, WORLD); if (!b.sculpted) throw new Error('no foe ' + kind); b.kind = kind; b.def = ENEMIES[kind]; return bare(b); }
export const stand = (b, x, y, z, yaw, s) => { b.root.position.set(x, y, z); b.yaw.rotation.y = yaw; if (s) b.root.scale.setScalar(s); return b; };
// every joint at once (the names are those of js/battle/motion.js; ly ry: the arms turned, too). t only stirs what stirs by itself
export function act(b, t, P) {
  if (b.motion) b.motion.t = t - 1; b._wt = t - 1 + (b.seed || 0); const yaw = b.yaw.rotation.y; b.animate(1, { mode: 'act', pose: P, rate: 1e3, speed: 0 }); b.yaw.rotation.y = yaw;
  if (P.ly) b.armL.rotation.y = P.ly; if (P.ry) b.armR.rotation.y = P.ry; if (P.wl) b.handL.rotation.x = P.wl; b.elL.rotation.z = P.elz || 0; b.elR.rotation.z = P.erz || 0;
  for (const k in b.pivots || {}) { const p = b.pivots[k], q = P[k]; if (!q) continue; const r = p.userData.r0 ||= p.rotation.clone(); p.rotation.set(r.x + (q[0] || 0), r.y + (q[1] || 0), r.z + (q[2] || 0)); if (q[3] != null) p.scale.setScalar(Math.max(1e-3, q[3])); }
}
export const blend = (A, B, k) => { const o = {}; for (const n of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[n] ?? 0, b = B[n] ?? 0; o[n] = Array.isArray(a) || Array.isArray(b) ? (k < 0.5 ? a : b) : mix(a, b, k); } return o; };
// poses in time: [[t, pose, ease], ...]
export function keyed(K, t) { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const A = K[i], B = K[Math.min(K.length - 1, i + 1)]; let k = B[0] > A[0] ? clamp((t - A[0]) / (B[0] - A[0])) : 0; const e = B[2] || 's'; k = e === 's' ? k * k * (3 - 2 * k) : e === 'in' ? k * k * k : e === 'in2' ? k * k : e === 'out' ? 1 - (1 - k) ** 3 : k; return blend(A[1], B[1], k); }
// a step after a step, by the way it has come (world units): the feet stay where they are put
const sm = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export function gait(b, dist, v = 1.3, o = {}) {
  const sp = b.sp25, k = b.fit.scale.y * b.inner.scale.y * b.root.scale.y; v /= k; const A = clamp(0.22 + v * 0.1, 0.24, 0.46), D = clamp(0.66 - v * 0.03, 0.54, 0.66), L = sp.th + sp.sh, u = (((dist / k) * D / (2 * A * (sp.stride || 1)) + (o.u || 0)) % 1 + 1) % 1, heavy = o.heavy || 0;
  const a = u * TAU, s = Math.cos(a - 0.35), c2 = Math.cos(a * 2 - 0.5), at = (u) => (u < D ? A * (1 - 2 * u / D) : -A + 2 * A * sm((u - D) / (1 - D))), up = (u) => (u < D ? 0 : (0.1 + v * 0.018) * Math.sin(Math.PI * Math.pow((u - D) / (1 - D), 0.8))), u2 = (u + 0.5) % 1;
  const P = { hy: -0.012 - (L - Math.sqrt(L * L - A * A)) * (0.62 + 0.38 * Math.cos(a * 2)) * (1 + heavy * 0.35), hf: 0.03, hx: 0.05, hw: s * 0.13, hz: Math.sin(a) * (0.05 + heavy * 0.05), fL: at(u), yL: up(u), fR: at(u2), yR: up(u2) };
  Object.assign(P, { tx: 0.12 + (o.lean || 0) + v * 0.018 + c2 * 0.03, ty: -s * 0.24, tz: -P.hz * 1.1, ny: s * 0.1 + (o.look || 0), nz: -P.hz * 0.4, lx: s * 0.52 + 0.02, el: -0.45 - Math.max(0, -s) * 0.45, lz: -0.1, rx: -s * 0.2 - 0.28, er: -0.8 + s * 0.14, rz: 0.12, wx: 0.35 }); P.nx = -P.tx * 0.55 - c2 * 0.03 + (o.nod || 0);
  if (o.claw) { P.lx = mix(P.lx, -1.25 + s * 0.18, o.claw); P.el = mix(P.el, -0.55, o.claw); P.rx = mix(P.rx, -1.35 - s * 0.18, o.claw); P.er = mix(P.er, -0.5, o.claw); P.tx += 0.12 * o.claw; P.nx -= 0.1 * o.claw; }
  return P;
}
export const idle = (t, seed = 0, o = {}) => { const q = t * 1.7 + seed, br = Math.sin(q), sh = Math.sin(q * 0.37); return { hy: -0.03 + br * 0.005, hf: sh * 0.03, hz: sh * 0.03, fL: 0.08, fR: -0.08, tx: 0.08 + br * 0.025, tz: -sh * 0.03, nx: -0.05 + 0.02 * Math.sin(q - 0.6), ny: 0.06 * Math.sin(q * 0.23), lx: -0.1 + br * 0.02, el: -0.35, lz: -0.1, rx: -0.12 + br * 0.02, er: -0.4, rz: 0.1, ...o }; };

// ---------- fire, water, blood, bugs ----------
// a brand held up in the right hand: a stick, and a flame at its end that follows it (one draw for all of a stage's flames)
export function torches(st, list, size = 0.95) {
  const tip = list.map(() => V()), m = flames(list.map(() => [0, 0, 0, size])); st.add(m); const at = m.geometry.attributes.aAt; at.setUsage(THREE.DynamicDrawUsage);
  list.forEach((b) => { const g = new THREE.Group(), s = mesh(paint(new THREE.CylinderGeometry(0.028, 0.02, 0.95, 8, 8), 0x4a3524, PAT.wood, 0.5, 9)), h = mesh(paint(new THREE.SphereGeometry(0.062, 14, 10).scale(1, 1.5, 1), 0x1c1310, PAT.cloth, 0.7, 14)); s.position.y = 0.2; h.position.y = 0.7; g.add(s, h); b.handR.add(g); b.torch = g; });
  st.torch = () => { list.forEach((b, i) => { b.torch.updateWorldMatrix(true, false); tip[i].set(0, 0.8, 0).applyMatrix4(b.torch.matrixWorld); at.setXYZ(i, b.root.visible ? tip[i].x : 0, b.root.visible ? tip[i].y : -50, tip[i].z); }); at.needsUpdate = true; return tip; }; return m;
}
// the staff or the torch upright, whatever the arm does: turns `g` so that its +y looks along dir (world)
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), UP = V(0, 1, 0);
export const upright = (g, dir = UP) => { g.parent.updateWorldMatrix(true, false); g.parent.getWorldQuaternion(_q).invert(); g.quaternion.copy(_q).multiply(_q2.setFromUnitVectors(UP, V().copy(dir).normalize())); };
// the sea at night: slow swell, the moon in it, foam round whatever stands in it (uP: x z radius strength, eight of them)
export function sea(w = 60, d = 40, o = {}) {
  const g = new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2), u = { uT: { value: 0 }, uC: { value: new THREE.Color(o.deep ?? 0x071116) }, uM: { value: new THREE.Color(o.moon ?? 0x7f9db4) }, uL: { value: V(0.35, 0.45, -0.82).normalize() }, uK: { value: o.k ?? 1 }, uF: { value: new THREE.Color(o.fire ?? 0) }, uFP: { value: V(0, 1, 6) }, uP: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uFar: { value: new THREE.Color(o.far ?? 0x1a2a34) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true, vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 w; uniform float uT,uK; uniform vec3 uC,uM,uL,uF,uFP,uFar; uniform vec4 uP[12]; ${NOISE}
    float wv(vec2 p,float a,float k,float v,float s){ vec2 d=vec2(cos(a),sin(a)); float q=dot(p,d)*k+uT*v+s; return pow(.5+.5*sin(q+.6*sin(dot(p,vec2(-d.y,d.x))*k*.45+s)),1.6); }
    float hgt(vec2 p){ vec2 q=p+.55*vec2(n(p*.7+uT*.1),n(p*.7+9.-uT*.08)); return wv(q,.5,1.5,1.1,0.)*.30+wv(q,1.25,2.3,1.35,2.)*.18+wv(q,-.35,3.3,1.7,4.)*.10+wv(q,2.1,5.6,2.2,1.)*.05+wv(q,.1,8.3,2.8,5.)*.026+n(q*5.+uT*.6)*.045; }
    void main(){ vec2 p=w.xz; float e=.04, far=length(cameraPosition.xz-p), rough=${(o.calm ?? 1).toFixed(2)}/(1.+far*.05); float foam=0., rip=0.; for(int i=0;i<12;i++){ if(uP[i].w<=0.) continue; vec2 q=p-uP[i].xy; float d=length(q), a=uP[i].z; float edge=(.75+.5*n(q*3.+uT*.8+float(i)*7.)); foam+=uP[i].w*(.35+.95*n(q*11.-uT*.9)*n(q*4.3+uT*.4))*1.5*smoothstep(a*1.5*edge,a*.85*edge,d)*smoothstep(.40,.78,fb(q*3.4-uT*.5+float(i))*1.05+.16*n(q*19.+uT)+.10*smoothstep(a*1.2,a*.6,d)); rip+=uP[i].w*sin(d*9.-uT*7.)*exp(-d*1.1)*.06; }
      float h=hgt(p)+rip, hx=hgt(p+vec2(e,0.)), hz=hgt(p+vec2(0.,e)); vec3 N=normalize(vec3(-(hx-h+rip)*rough/e*.55,1.,-(hz-h+rip)*rough/e*.55)); vec3 v=normalize(cameraPosition-w), r=reflect(-v,N); float fr=.03+.97*pow(1.-max(dot(N,v),0.),5.);
      vec3 sky=mix(uFar,uM*.32,smoothstep(.0,.6,r.y)); vec3 c=uC*(.7+.6*h)+sky*fr*1.3; c+=uM*(pow(max(dot(r,uL),0.),70.)*1.9+pow(max(dot(r,uL),0.),9.)*.16);
      vec3 fl=uFP-w; float fd=length(fl); c+=uF*(pow(max(dot(r,fl/fd),0.),26.)*2.2+pow(max(dot(r,fl/fd),0.),5.)*.16)/(1.+fd*fd*.012); c+=mix(uM,vec3(1.),.35)*min(foam,1.)*.26; c=mix(c,uFar*.55,smoothstep(12.,38.,far)*.85); gl_FragColor=vec4(c*uK,${o.alpha ?? '.96'}); }` }));
  m.u = u; m.renderOrder = 2; m.frustumCulled = false; m.tick = (t) => { u.uT.value = t; }; m.foam = (i, x, z, r, k) => u.uP.value[i].set(x, z, r, k); return m;
}
// drops thrown up from a point and falling back; k: how much. dir: which way most of them go
export function spray(n, seed, o = {}) {
  const r = rng(seed), P = [], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const an = r() * TAU, up = (o.up ?? 4) * (0.35 + r() * 0.9), out = (o.out ?? 1.6) * (0.2 + r()), s = (o.size ?? 0.05) * (0.35 + r() ** 3 * 2.2), R0 = (o.r ?? 0.3) * Math.sqrt(r()); a.set([Math.cos(an) * R0, 0, Math.sin(an) * R0, s], i * 4); b.set([Math.cos(an) * out + (o.dx || 0), up, Math.sin(an) * out + (o.dz || 0), r() * (o.spread ?? 0.35)], i * 4); }
  g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { uT: { value: -1 }, uC: { value: new THREE.Color(o.color ?? 0x8fb0c4) }, uG: { value: o.g ?? 9 }, uK: { value: o.k ?? 0.5 } },
    vertexShader: 'attribute vec4 a,b; uniform float uT,uG; varying vec2 u; varying float f; void main(){ u=position.xy; float t=uT-b.w; vec3 p=a.xyz+b.xyz*t; p.y-=.5*uG*t*t; vec3 v=b.xyz-vec3(0.,uG*t,0.); f=t>0.&&p.y>-.15?1.-smoothstep(1.1,2.,t):0.; vec4 q=modelViewMatrix*vec4(p,1.); vec3 d=(modelViewMatrix*vec4(v,0.)).xyz; vec2 e=normalize(d.xy+1e-4); float l=1.+min(length(v)*.22,2.6); q.xy+=(e*position.y*l+vec2(-e.y,e.x)*position.x)*a.w*(f>0.?1.:0.); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'varying vec2 u; varying float f; uniform vec3 uC; uniform float uK; void main(){ float d=length(u); float a=smoothstep(1.,.2,d)*f*uK; gl_FragColor=vec4(uC,a); }' }));
  m.frustumCulled = false; m.renderOrder = 6; m.tick = (t) => { m.visible = t > 0; m.material.uniforms.uT.value = t; }; return m;
}
// a herd of the Colossus's bugs: put(i, x, y, z, yaw, size, phase, pitch)
export function bugs(n) {
  const one = verminSample(), m = new THREE.InstancedMesh(one.geometry, one.material, n); m.frustumCulled = false; m.castShadow = true; const p = V(), s = V(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), M = new THREE.Matrix4();
  m.put = (i, x, y, z, yaw, size, ph = 0, pitch = 0) => { e.set(Math.sin(ph) * 0.1, yaw - Math.PI / 2 + Math.sin(ph * 0.5) * 0.12, pitch); m.setMatrixAt(i, M.compose(p.set(x, y + Math.abs(Math.sin(ph)) * 0.02 * size * 4, z), q.setFromEuler(e), s.setScalar(size))); }; m.done = () => { m.instanceMatrix.needsUpdate = true; }; return m;
}
// light from above, in shafts (additive cards that turn to the lens only about their length)
export function shafts(list, color, k) {
  const g = new THREE.Group(), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: k }, uC: { value: new THREE.Color(color) } }, vertexShader: 'varying vec2 u; varying float s; void main(){ u=uv; s=modelMatrix[3][0]; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; varying float s; uniform float uT,uK; uniform vec3 uC; ${NOISE} void main(){ float e=smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x); float str=.35+.9*n(vec2(u.x*5.+s*3.+uT*.12,uT*.1)); float a=e*e*str*pow(u.y,1.4)*smoothstep(1.,.86,u.y); gl_FragColor=vec4(uC*a*uK,1.); }` });
  for (const [x, y, z, w, h, lean] of list) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); o.position.set(x, y, z); o.rotation.z = lean; o.renderOrder = 5; g.add(o); } g.tick = (t, K = k) => { mat.uniforms.uT.value = t; mat.uniforms.uK.value = K; }; g.u = mat.uniforms; return g;
}
// a soft light with nothing in it, turned to the lens
export function halo(color, k = 1, pow = 2.2) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: k }, uC: { value: new THREE.Color(color) } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uK; uniform vec3 uC; void main(){ float d=max(0.,1.-length(u)); gl_FragColor=vec4(uC*pow(d,${pow.toFixed(2)})*uK,1.); }` }));
  m.renderOrder = 8; m.frustumCulled = false; m.at = (p, s, K) => { m.position.copy(p); m.scale.setScalar(s); if (K != null) m.material.uniforms.uK.value = K; m.quaternion.copy(R.camera.quaternion); m.visible = s > 0 && (K ?? 1) > 0; }; return m;
}
// the Lord's child in somebody's chest: a coil of green light that shows through whatever they wear
export function coil(k = 1) {
  const g = new THREE.TubeGeometry(new THREE.LineCurve3(V(), V(0, 1, 0)), 90, 1, 8, false), n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = g.attributes.uv.getX(i); a[i * 2 + 1] = g.attributes.uv.getY(i) * TAU; } g.setAttribute('a', new THREE.BufferAttribute(a, 2));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: k }, uC: { value: new THREE.Color(0x3cff70) } },
    vertexShader: `attribute vec2 a; uniform float uT; varying float s,f; vec3 way(float s){ float w=s*8.6-uT*1.1, r=.95-.62*s+.05*sin(uT*3.+s*11.); return vec3(cos(w)*r,sin(w)*r*.92,.12*sin(s*9.+uT*2.)); }
      void main(){ s=a.x; vec3 p=way(s), d=normalize(way(s+.01)-p), o=normalize(cross(d,vec3(0.,0.,1.))), up=cross(o,d); float r=.115*pow(sin(clamp(s*.96+.04,0.,1.)*3.1416),.55)*(1.+.12*sin(s*60.-uT*9.)); vec3 q=o*cos(a.y)+up*sin(a.y); f=abs(q.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q*r,1.); }`,
    fragmentShader: 'varying float s,f; uniform float uK,uT; uniform vec3 uC; void main(){ float b=.35+.65*f+.35*sin(s*60.-uT*9.)*f; gl_FragColor=vec4(mix(uC,vec3(.85,1.,.85),f*f*.55)*b*uK,1.); }' }));
  m.renderOrder = 11; m.frustumCulled = false; m.at = (p, size, K, t) => { m.position.copy(p); m.scale.setScalar(size); m.quaternion.copy(R.camera.quaternion); m.material.uniforms.uT.value = t; m.material.uniforms.uK.value = K; m.visible = K > 0.002; }; return m;
}
export const chestOf = (b, up = 0.3, out = 0.14, o = V()) => { b.torso.updateWorldMatrix(true, false); return b.torso.localToWorld(o.set(0, up, out)); };

// one of the Lord's children, out in the open: lay(at, t): at(s) is the way its body lies, s from tail to head
export function child(r = 0.05, o = {}) {
  const SEG = 64, SIDE = 12, N = (SEG + 1) * SIDE, g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(N * 3), 3), col = new THREE.BufferAttribute(new Float32Array(N * 3), 3), ix = []; g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('color', col);
  for (let s = 0; s < SEG; s++) for (let k = 0; k < SIDE; k++) { const a = s * SIDE + k, b = s * SIDE + (k + 1) % SIDE; ix.push(a, b, a + SIDE, b, b + SIDE, a + SIDE); } g.setIndex(ix); const c0 = new THREE.Color(o.color ?? 0x2f9a55), c1 = new THREE.Color(o.pale ?? 0xb8e8b0), C = new THREE.Color();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, emissive: o.color ?? 0x2f9a55, emissiveIntensity: o.glow ?? 0.5, side: THREE.DoubleSide }), m = new THREE.Mesh(g, mat); m.castShadow = true; m.frustumCulled = false; const P = Array.from({ length: SEG + 1 }, () => V()), T = V(), A = V(), B = V(), n = V();
  m.lay = (at, t) => { for (let i = 0; i <= SEG; i++) at(i / SEG, P[i]); let v = 0;
    for (let i = 0; i <= SEG; i++) { const u = i / SEG; T.copy(P[Math.min(SEG, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); A.crossVectors(T, Math.abs(T.y) > 0.96 ? V(0, 0, 1) : UP).normalize(); B.crossVectors(A, T); const ring = 0.5 + 0.5 * Math.cos(u * TAU * 17), w = r * (Math.pow(Math.min(1, u * 2.4 + 0.02), 0.6)) * Math.pow(Math.min(1, (1.0 - u) * 11 + 0.05), 0.5) * (0.9 + 0.13 * (1 - ring) ** 2 + 0.10 * Math.sin(u * 9 - t * 6));
      for (let k = 0; k < SIDE; k++, v++) { const a = k / SIDE * TAU; n.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); pos.setXYZ(v, P[i].x + n.x * w, P[i].y + n.y * w, P[i].z + n.z * w); nor.setXYZ(v, n.x, n.y, n.z); C.copy(c0).lerp(c1, clamp(0.25 + 0.35 * Math.sin(a) * -1 + 0.4 * smooth(0.86, 1, u))).multiplyScalar(0.55 + 0.45 * (1 - ring * 0.8)); col.setXYZ(v, C.r, C.g, C.b); } }
    pos.needsUpdate = nor.needsUpdate = col.needsUpdate = true; }; m.head = P[SEG]; m.mid = P[SEG >> 1]; return m;
}
// a way along points, for child.lay: from a to b of it
export const along = (pts) => { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); return (k, o) => c.getPointAt(clamp(k), o); };

// long hair with no weight on it: strands that trail behind the way she goes. flow: where the water carries them (world), k: how far they spread
export function tresses(n = 130, len = 0.85, color = 0x1d120c) {
  const SEG = 16, SIDE = 5, r = rng(12), S0 = []; for (let i = 0; i < n; i++) { const a = (0.29 + 1.42 * (i + r() * 0.8) / n) * Math.PI, h = r() ** 0.7; S0.push({ d: V(Math.sin(a) * (0.55 + 0.45 * h), 0.95 - 0.95 * h, Math.cos(a) * (0.6 + 0.4 * h)).normalize(), l: len * (0.55 + 0.6 * r()), p: r() * TAU, q: r() * TAU, w: 0.6 + r() * 0.8, th: 0.55 + r() * 0.75 }); }
  const g = new THREE.BufferGeometry(), N = n * (SEG + 1) * SIDE, pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(N * 3), 3), ix = []; g.setAttribute('position', pos); g.setAttribute('normal', nor);
  for (let i = 0; i < n; i++) for (let s = 0; s < SEG; s++) for (let k = 0; k < SIDE; k++) { const a = (i * (SEG + 1) + s) * SIDE + k, b = (i * (SEG + 1) + s) * SIDE + (k + 1) % SIDE; ix.push(a, b, a + SIDE, b, b + SIDE, a + SIDE); } g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, side: THREE.DoubleSide })); m.frustumCulled = false; m.castShadow = true; const c = V(), dir = V(), out = V(), q = new THREE.Quaternion(), P = Array.from({ length: SEG + 1 }, () => V()), T = V(), A = V(), B = V();
  m.lay = (b, t, flow, spread = 0.5, R = 0.135) => {
    b.head.updateWorldMatrix(true, false); b.head.localToWorld(c.set(0, 0.19, -0.005)); b.head.getWorldQuaternion(q); let v = 0; const f = V().copy(flow).normalize();
    for (const s of S0) { out.copy(s.d).applyQuaternion(q); P[0].copy(c).addScaledVector(out, R); const st = s.l / SEG; for (let i = 1; i <= SEG; i++) { const u = i / SEG; dir.copy(out).multiplyScalar(spread * (1.5 - u) + 0.9 * Math.exp(-u * 7)).addScaledVector(f, 0.25 + 1.1 * u); dir.x += 0.75 * u * Math.sin(u * 5.2 * s.w - t * 1.7 + s.p); dir.y += 0.35 * u * Math.sin(u * 4.1 - t * 1.3 + s.q); dir.z += 0.75 * u * Math.sin(u * 4.6 * s.w - t * 1.45 + s.q); P[i].copy(P[i - 1]).addScaledVector(dir.normalize(), st); }
      for (let i = 0; i <= SEG; i++) { T.copy(P[Math.min(SEG, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); A.crossVectors(T, Math.abs(T.y) > 0.9 ? V(1, 0, 0) : UP).normalize(); B.crossVectors(T, A); const u = i / SEG, w = 0.0085 * s.th * (1 - u * 0.82); for (let k = 0; k < SIDE; k++, v++) { const a = k / SIDE * TAU, x = Math.cos(a), y = Math.sin(a), nx = A.x * x + B.x * y, ny = A.y * x + B.y * y, nz = A.z * x + B.z * y; pos.setXYZ(v, P[i].x + nx * w, P[i].y + ny * w, P[i].z + nz * w); nor.setXYZ(v, nx, ny, nz); } } }
    pos.needsUpdate = nor.needsUpdate = true; }; return m;
}

// ---------- the light of a shot: { key: [colour, strength], from, aim, hemi: [sky, ground, k], moon: [colour, k], moonAt, spot: [colour, k, at, reach], fill: [...], edge: [...] } ----------
export function lit(L) {
  const k = R.keyLight, set = (l, a) => { if (!a) { l.intensity = 0; return; } l.color.set(a[0]); l.intensity = a[1]; l.position.set(...(a[2].isVector3 ? a[2].toArray() : a[2])); l.distance = a[3] ?? 14; l.decay = a[4] ?? 1.4; };
  k.color.set(L.key[0]); k.intensity = L.key[1]; k.position.set(...(L.from || [-7, 13, 12])); k.target.position.set(...(L.aim || [0, 1.5, 0])); k.target.updateMatrixWorld(); R.hemi.color.set(L.hemi[0]); R.hemi.groundColor.set(L.hemi[1]); R.hemi.intensity = L.hemi[2];
  R.moonLight.color.set(L.moon[0]); R.moonLight.intensity = L.moon[1]; R.moonLight.position.set(...(L.moonAt || [7, 9, -12])); set(R.spellLight, L.spot); set(R.fill, L.fill); set(R.edge, L.edge);
}
export const flick = (t, s = 0) => 0.9 + 0.07 * Math.sin(t * 13 + s) + 0.05 * Math.sin(t * 22.7 + s * 2) + 0.03 * Math.sin(t * 5.1 + s);

// ---------- filming ----------
export async function setup(name) {
  await BAKED.promise; F = (await import(FILMS[name])).default; await BAKED.want(F.need); await BAKED.lazy; clearWorld(); // (all of them: what has loaded by now changes how a body is built, and every process has to build the same one)
  for (const g of [R.actors, R.fx]) while (g.children.length) g.remove(g.children[0]); R.animated.length = 0;
  R.keyLight.shadow.mapSize.set(2048, 2048); const sc = R.keyLight.shadow.camera; Object.assign(sc, { left: -9, right: 9, top: 8, bottom: -8, near: 2, far: 46 }); sc.updateProjectionMatrix(); R.keyLight.shadow.map?.dispose(); R.keyLight.shadow.map = null; R.keyLight.shadow.radius = 4; R.keyLight.shadow.bias = -0.0006;
  R.fill = new THREE.PointLight(0xffa050, 0, 40, 1.5); R.scene.add(R.fill); R.edge = new THREE.PointLight(0x7fa6e0, 0, 40, 1.3); R.scene.add(R.edge); R.scene.fog = null;
  await F.sets(); let at = 0; for (const s of F.shots) { s.a = at; s.b = at += s.len; }
  if (R.composer) { const c = R.composer; S.acc = new Mean(R.scene, R.camera); S.acc.setSize(c._width * c._pixelRatio, c._height * c._pixelRatio); c.passes[0] = S.acc; S.grade = c.grade; const go = S.acc.render.bind(S.acc); S.acc.render = (gl, w, read) => { S.gain = F.fade ? F.fade(S.t) : 1; go(gl, w, read); }; }
  return [Object.keys(S.stages), F.shots.map(s => [s.id, +s.a.toFixed(2), +s.b.toFixed(2)])];
}
const shotAt = (t) => F.shots.find(s => t < s.b) || F.shots.at(-1), _r = V(), _u = V(), _f = V();
const clock = (sh, at) => (sh.clock === undefined ? at : sh.clock + at - sh.a); // a shot with a clock of its own stays the same picture for picture when it moves in the film (by whole pictures): its frames need not be shot again
function place(at, i = 0, N = 1) {
  const sh = shotAt(at), st = S.stages[sh.st], lt = at - sh.a, t = clock(sh, at), c0 = R.camera; for (const k in S.stages) S.stages[k].g.visible = S.stages[k] === st;
  for (const f of R.animated) f(t + 40, 0); for (const f of st.ticks) f(t); st.all?.(t, lt, sh); sh.go(t, lt, st, lt / sh.len);
  const K = S.over?.cam || sh.cam, c = typeof K === 'function' ? K(lt, st) : lerpKeys(K, lt, K.dims ||= dimsOf(K)), shake = sh.shake ? sh.shake(lt) : 0, hand = sh.hand ?? 1;
  const sx = (noise(t * 1.1, 3) * 0.035 + noise(t * 2.7, 8) * 0.013) * hand + shake * Math.sin(t * 91) * 0.1, sy = (noise(t * 1.3, 13) * 0.035 + noise(t * 3.1, 18) * 0.013) * hand + shake * Math.sin(t * 77 + 1) * 0.1;
  c0.position.set(c.px + sx, c.py + sy, c.pz); c0.up.set(0, 1, 0); c0.fov = c.fov; c0.near = 0.08; c0.far = 400; c0.aspect = 16 / 9; c0.lookAt(c.lx + sx * 0.4, c.ly + sy * 0.4, c.lz); c0.rotateZ(c.roll || 0); c0.updateProjectionMatrix();
  const focus = c.focus || c0.position.distanceTo(_f.set(c.lx, c.ly, c.lz)), a = (c.lens ?? 0.03) * (N > 1 ? 1 : 0), an = i * 2.399963, rad = Math.sqrt((i + 0.5) / N) * a, dx = Math.cos(an) * rad, dy = Math.sin(an) * rad, e = c0.projectionMatrix.elements;
  c0.updateMatrix(); _r.setFromMatrixColumn(c0.matrix, 0); _u.setFromMatrixColumn(c0.matrix, 1); c0.position.addScaledVector(_r, dx).addScaledVector(_u, dy); if (N > 1) { e[8] += -e[0] * dx / focus + (HAL(i, 2) - 0.5) * 2 / 1280; e[9] += -e[5] * dy / focus + (HAL(i, 3) - 0.5) * 2 / 720; } c0.projectionMatrixInverse.copy(c0.projectionMatrix).invert(); c0.updateMatrixWorld(true);
  st.eyes?.(t, lt, sh); sh.late?.(t, lt, st); if (S.grade) { const u = S.grade.uniforms; u.uHurt.value = 0; u.uImpact.value = Math.min(1, shake * 0.6); }
  R.scene.updateMatrixWorld(true);
}
export function shoot(t, { N = 1, shutter = 0.5, fps = 24 } = {}) {
  const sh = shotAt(t); if (N === 'auto') N = sh.N || 4; S.t = t; const A = S.acc; A.N = N; A.at = (i, n) => { R.renderer.shadowMap.autoUpdate = i === 0; place(Math.max(sh.a, Math.min(sh.b - 1e-4, t + (n > 1 ? ((i + 0.5) / n - 0.5) * shutter / fps : 0))), i, n); };
  place(t, 0, 1); render(); R.renderer.shadowMap.autoUpdate = true; if (S.grade) S.grade.uniforms.uTime.value = t % 10; return true;
}
