// PARAXITICAL — Battle, the end of a won fight: the body raises its free hand and the souls of the slain come to it. They peel out of the
// corpses, hang over them for a moment, drift across the field and are drawn into the palm, one after the other, quicker and quicker. Each one
// is life essence: a counter over the hand climbs with it. With the last one the hand closes, and the victory board comes.
// A click (or Space, Enter, Esc) makes them rush in. A great one of a decree has an ending of its own (harvest.js), and so has the classic look.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import * as THREE from 'three';
import { R, addShake, addImpact, addKick, worldToScreen } from '../engine/render.js';
import { floorFx, sprite } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { GFX } from '../engine/gfx.js';
import { LOOK25 } from '../sculpt/flag.js';
import { ARENA, LANE, V, clamp } from './parts.js';
import { halo } from './harvestparts.js';

const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, r1 = () => Math.random() * 2 - 1;
const TEAL = 0x4fe8c4, BLUE = 0x3aa6e0, PALE = 0xc9fff0;
// seconds from the victory: the hand goes up, the first soul leaves its body, the first is in the palm; how long a soul takes to rise;
// after the last one the hand closes, and that is held until the board comes
const T = { raise: 0.35, first: 0.7, reach: 2.75, rise: 0.95, close: 0.2, hold: 1.25 };
const MOST = 18; // more dead than this share a soul between them

// how the body holds itself (js/battle/motion.js says what each joint is)
const CALL = { hy: -0.02, hx: -0.05, tx: -0.16, ty: 0.1, nx: -0.34, ny: 0.1, lx: -2.37, lz: 0, el: 0, rx: 0.12, er: -0.4, rz: 0.34, wx: 0.3, fL: 0.24, fR: -0.26 };
const TAKE = { ...CALL, hy: -0.06, tx: -0.1, nx: -0.38, lx: -2.05, el: -0.34 }; // a soul goes in: the arm gives a little
const WIND = { ...CALL, hy: 0.02, tx: -0.3, nx: -0.45, lx: -2.6, el: 0 }; // the last one: it stretches up
const FIST = { hy: -0.12, hf: 0.04, hx: 0.06, tx: 0.16, ty: 0.12, nx: 0.12, ny: -0.1, lx: -0.72, lz: 0.16, el: -2.0, rx: 0.2, er: -0.6, rz: 0.42, wx: 0.3, fL: 0.3, fR: -0.3 }; // and closes the hand before its chest

// ---------- the souls ----------
// All of them are one mesh (one draw): each is a ribbon that follows its head like a rope in water, and the head itself, a pale face turned to the camera
const KNOTS = 20, PER = KNOTS * 2 + 4, _a = V(), _b = V(), _s = V();
let mat = null;
const soulMat = () => (mat ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 1 }, uP: { value: 1 } },
  vertexShader: 'attribute vec4 k; attribute vec2 w; varying vec4 vk; varying vec2 vw; void main(){ vk = k; vw = w; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  // k: along (0 head .. 1 tail) and across for the ribbon, x and y for the head; which of the two; a number of its own. w: strength, how bright
  fragmentShader: `uniform float uT, uK, uP; varying vec4 vk; varying vec2 vw;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec3 teal = vec3(.08, .82, .60), blue = vec3(.05, .34, .78), pale = vec3(.74, 1., .93), c; float a;
      if (vk.z < .5) { // the ribbon: a few strands that wave about, green at the head and blue at the end
        float u = vk.x, v = vk.y, s = vk.w * 17.;
        float wave = (n(vec2(u * 4. - uT * 1.6, s)) - .5) * 1.1 * u;
        float strands = n(vec2((v + wave) * 3.4 + s, u * 3. - uT * 1.9)) * .75 + n(vec2((v + wave) * 8. - s, u * 6. - uT * 3.1)) * .4;
        float body = exp(-pow(abs(v + wave * .6) * 2.1, 2.)), core = exp(-pow(abs(v + wave) * 6., 2.)) * (1. - u);
        a = (body * smoothstep(.2, .95, strands) * .85 + core * .7) * pow(1. - u, 1.15) * smoothstep(0., .05, u + .03);
        c = mix(mix(teal, blue, smoothstep(.05, .75, u)), pale, core * .75 * uP);
      } else { // the head: a glow, and in it a face with hollow eyes and an open mouth
        vec2 p = vk.xy; float s = vk.w * 9.; p.x += (n(vec2(p.y * 2.5 - uT * 2.2, s)) - .5) * .16;
        float jaw = smoothstep(.05, -.6, p.y), r = length(vec2(p.x * (1.35 + jaw * .75), p.y * .84 - .02)), rag = (n(vec2(p.x * 6. + s, p.y * 3. - uT * 2.6)) - .5) * .22 * jaw, skull = 1. - smoothstep(.3, .56, r + rag);
        float gl = exp(-dot(p, p) * 4.2) * .42;
        vec2 e = vec2(abs(p.x) - .15, p.y - .1 + abs(p.x) * .35); float eyes = smoothstep(.15, .05, length(e * vec2(.95, 1.15))), mouth = smoothstep(.13, .04, length((p - vec2(0., -.3)) * vec2(1.55, .55)));
        float holes = clamp(eyes + mouth, 0., 1.), lit = .4 + .6 * n(p * vec2(6., 3.5) + vec2(s, -uT * 1.4));
        a = (gl * .9 + skull * (.25 + lit * .5) * (1. - holes * .95)) * (1. - smoothstep(.75, 1., length(p)));
        c = mix(mix(blue, teal, smoothstep(-.7, .1, p.y)), pale, clamp(skull * lit * .8 - holes * .7, 0., 1.) * uP);
      }
      gl_FragColor = vec4(c * vw.y * uK, clamp(a * vw.x, 0., 1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
class Wisps {
  constructor(n) {
    this.n = n; const g = this.g = new THREE.BufferGeometry(), v = n * PER, idx = []; this.p = new Float32Array(v * 3); this.k = new Float32Array(v * 4); this.w = new Float32Array(v * 2);
    for (let s = 0; s < n; s++) {
      const o = s * PER, seed = Math.random();
      for (let i = 0; i < KNOTS; i++) for (const j of [0, 1]) this.k.set([i / (KNOTS - 1), j * 2 - 1, 0, seed], (o + i * 2 + j) * 4);
      for (let i = 0; i < KNOTS - 1; i++) { const q = o + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      const q = o + KNOTS * 2; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y], i) => this.k.set([x, y, 1, seed], (q + i) * 4)); idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
    }
    const at = (name, arr, size) => { const a = new THREE.BufferAttribute(arr, size); if (name !== 'k') a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }; at('position', this.p, 3); at('k', this.k, 4); at('w', this.w, 2); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, soulMat()); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.raycast = () => {};
  }
  // S: { knots: [Vector3], size, a: strength, hot: brightness }
  set(s, S) {
    const P = this.p, W = this.w, o = s * PER, K = S.knots, z = S.size, cam = R.camera.position;
    for (let i = 0; i < KNOTS; i++) {
      const c = K[i]; _a.subVectors(K[Math.max(0, i - 1)], K[Math.min(KNOTS - 1, i + 1)]); _b.subVectors(cam, c); _s.crossVectors(_a, _b); const l = _s.length(), u = i / (KNOTS - 1);
      _s.multiplyScalar(l > 1e-6 ? z * 0.46 * (0.55 + 0.75 * Math.sin(Math.min(1, u * 2.4 + 0.25) * Math.PI * 0.5)) * (1 - u * 0.55) / l : 0);
      const q = (o + i * 2) * 3; P[q] = c.x - _s.x; P[q + 1] = c.y - _s.y; P[q + 2] = c.z - _s.z; P[q + 3] = c.x + _s.x; P[q + 4] = c.y + _s.y; P[q + 5] = c.z + _s.z;
    }
    _a.setFromMatrixColumn(R.camera.matrixWorld, 0); _b.setFromMatrixColumn(R.camera.matrixWorld, 1); const h = K[0], tilt = S.tilt || 0, cs = Math.cos(tilt), sn = Math.sin(tilt);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y], i) => { const X = (x * cs - y * sn) * z * 0.62, Y = (x * sn + y * cs) * z * 0.62, q = (o + KNOTS * 2 + i) * 3; for (const [j, e] of [[0, 'x'], [1, 'y'], [2, 'z']]) P[q + j] = h[e] + _a[e] * X + _b[e] * Y; });
    for (let i = 0; i < PER; i++) { W[(o + i) * 2] = i < KNOTS * 2 ? S.a : S.a * (S.face ?? 1); W[(o + i) * 2 + 1] = S.hot; }
  }
  flush(t) { soulMat().uniforms.uT.value = t; soulMat().uniforms.uK.value = R.composer ? 1.5 : 1; soulMat().uniforms.uP.value = R.composer ? 1 : 0.35; // (no film on Low: the same light would come out white)
    this.g.attributes.position.needsUpdate = this.g.attributes.w.needsUpdate = true; }
  remove() { this.mesh.removeFromParent(); this.g.dispose(); }
}
export const soulSample = () => new Wisps(1).mesh; // (js/engine/warm.js builds its program ahead of time)

export class BattleGather {
  // who died here for the worm, and what each was worth (js/battle/combat.js, kill)
  slew(e, le) { const S = this.slain ||= []; if (S.length < 60) S.push({ e, le, z: e.scale || 1 }); else S[this.stats.kills % 60].le += le; } // (the title's fight never ends)
  canGather() { const h = this.host, b = h.body; return LOOK25 && !!this.slain?.length && !this.harvest && !h.dead && !this.staged && b.sculpted && !!b.knL && !b.rag && !!b.handL && !!b.attached.armL; }

  startGather() {
    const h = this.host, r = this.run, pot = this.mission.tower ? r.tower?.le || 0 : r.le; // (in the Tower it all goes into the pot)
    // whatever the worm holds is let go
    this.releaseGrab(true); Object.assign(this.pointer, { down: false, mode: 'none', stroke: [], hist: [] }); this.hostCast = 0; this.lessonSlow = 0; h.pull = null; h.stun = 0; h.attackT = -1; h.target = null;
    // too many dead: some share a soul
    const n = Math.min(this.slain.length, GFX.low ? 12 : MOST), souls = [];
    this.slain.forEach((d, i) => { const s = souls[i % n]; if (!s) souls.push({ ...d }); else { s.le += d.le; if (!s.e.corpse && d.e.corpse) s.e = d.e; s.z = Math.max(s.z, d.z); } });
    const from = this.soulPay?.from ?? pot, to = this.soulPay?.to ?? pot + this.stats.le, worth = souls.reduce((a, s) => a + s.le, 0) || 1;
    for (const s of souls) s.from = this.bodyAt(s.e);
    souls.sort((a, b) => Math.abs(a.from.x - h.pos.x) - Math.abs(b.from.x - h.pos.x)); // the nearest come first
    const span = n > 1 ? clamp(n * 0.24, 0.5, 2.1) : 0; let sum = 0;
    souls.forEach((s, i) => {
      const k = n > 1 ? i / (n - 1) : 0; sum += s.le;
      Object.assign(s, { i, k, at: T.reach + span * Math.pow(k, 0.72), sum: i === n - 1 ? to : Math.round(mix(from, to, sum / worth)), size: 0.84 * clamp(0.75 + s.z * 0.25, 0.85, 1.7) * (1 + r1() * 0.08), seed: Math.random() * 9, side: r1(), a: 0, hot: 1, knots: Array.from({ length: KNOTS }, () => s.from.clone()) });
      s.go = Math.max(T.first + Math.random() * 0.25, s.at - T.rise - 1.75 - Math.random() * 0.35); s.up = s.from.clone().add(V(r1() * 0.35, 1.15 + Math.random() * 0.75, 0.25 + r1() * 0.2));
    });
    const mean = souls.reduce((a, s) => a + s.from.x, 0) / n, W = new Wisps(n), glow = halo(TEAL); R.fx.add(W.mesh); if (!glow.parent) R.fx.add(glow);
    this.gather = { t: 0, real: 0, rate: 1, souls, W, glow, way: Math.sign(mean - h.pos.x) || h.facing || 1, mean, from, to, shown: from, goal: from, got: 0, last: T.reach + span, pulse: 0, hand: null, mote: 0, done: false };
    this.game.ui.soulCount?.(from); SFX.soulsCall?.(T.reach + span);
  }

  // where a dead one lies. Of one that burst there is nothing left but the place
  bodyAt(e) {
    const p = V(e.pos.x, 0.3, e.pos.z), T0 = e.body?.torso;
    if (e.corpse && T0 && e.body.root?.parent) { T0.updateWorldMatrix(true, false); T0.getWorldPosition(p); p.y += 0.1; }
    p.x = clamp(p.x, -ARENA - 1, ARENA + 1); p.y = clamp(p.y, 0.25, 2.2); if (![p.x, p.y, p.z].every(Number.isFinite)) p.set(this.host.pos.x, 0.3, 0); return p;
  }

  // called at the end of Battle.update, every frame after the victory. Nothing in it may ever hold up the board
  updateGather(rawDt) {
    const G = this.gather; if (!G || G.done) return;
    try { this.gatherStep(G, Math.min(rawDt, 0.05)); } catch (err) { console.warn('gather', err); G.done = true; }
  }
  gatherStep(G, real) {
    const h = this.host, b = h.body, dt = real * G.rate; G.real += real; G.t += dt; const t = G.t, end = G.last + T.close; G.pulse = Math.max(0, G.pulse - dt * 4.5);
    // ---------- the body ----------
    h.pos.y = Math.max(0, h.pos.y - 9 * real); h.mode = 'idle'; h.look(G.way, G.way > 0 ? 0.15 : 0.5);
    const pose = t < T.raise ? null : t < G.last - 0.12 ? (G.pulse > 0.55 ? TAKE : { ...CALL, lx: CALL.lx + Math.sin(t * 2.1) * 0.05, tz: Math.sin(t * 1.4) * 0.03 }) : t < end ? WIND : FIST;
    if (pose && pose !== FIST) pose.lz = (G.way > 0 ? 0.4 : -0.65) + (pose === TAKE || pose === WIND ? 0 : Math.sin(t * 9) * 0.012 * (1 + G.got * 0.12)); // the free hand is the far one when it looks to the right: it reaches across, or the head would hide it
    b.animate(dt, pose ? { mode: 'act', pose, rate: pose === FIST ? 17 : pose === WIND ? 12 : pose === TAKE ? 16 : t < 1 ? 5.5 : 8, facing: h.facing, hx: h.hx, hz: h.hz } : { mode: 'idle', t: 0, speed: 1, facing: h.facing, hx: h.hx, hz: h.hz });
    h.settle(real); h.sync();
    b.root.updateMatrixWorld(true); const hand = G.hand = b.handL.localToWorld(V(0, -0.14, 0.04));
    // ---------- the souls ----------
    for (const s of G.souls) this.soulFlies(G, s, t, dt, hand);
    G.W.flush(t);
    // ---------- the hand: it glows with what is in it, and calls ----------
    const on = ease((t - T.raise) / 0.6), full = G.got / G.souls.length, shut = t > end ? Math.exp(-(t - end) * 2.6) : 1, beat = 0.5 + 0.5 * Math.sin(t * 7);
    G.glow.visible = true; G.glow.position.copy(hand); G.glow.position.z += 0.15; G.glow.scale.setScalar((0.45 + 0.45 * full + 0.5 * G.pulse + 0.08 * beat) * on * (t > end ? 0.5 + shut : 1)); G.glow.material.opacity = clamp((0.4 + 0.35 * full + 0.3 * G.pulse) * on * shut, 0, 1);
    const L = R.spellLight; L.color.setHex(TEAL); L.position.copy(hand).add(V(0, 0.15, 1.1)); L.intensity = (2.5 + 3.5 * full + 5 * G.pulse) * on * shut;
    if (t > T.raise + 0.2 && t < G.last && (G.mote -= dt) <= 0) { // motes are drawn to the palm from all round
      G.mote = (GFX.low ? 0.1 : 0.045) / (GFX.fxMul || 1); const a = Math.random() * 6.28, d = 0.7 + Math.random() * 0.8, p = hand.clone().add(V(Math.cos(a) * d, Math.sin(a) * d, r1() * 0.3));
      sprite('flareStar', p, { size: 0.16 + Math.random() * 0.12, color: Math.random() < 0.6 ? TEAL : BLUE, life: 0.42, grow: -0.6, vel: hand.clone().sub(p).multiplyScalar(2.3), opacity: 0.8, fadeIn: 0.08 });
    }
    if (!G.shut && t >= end) this.handShuts(G, hand);
    // ---------- the counter ----------
    G.shown += (G.goal - G.shown) * (1 - Math.exp(-real * 22)); if (Math.abs(G.goal - G.shown) < 0.6) G.shown = G.goal;
    const at = worldToScreen(hand); this.game.ui.soulCountAt?.(at.x, at.y, Math.round(G.shown), Math.round(G.shown - G.from), t > T.raise + 0.35);
    // ---------- the camera: near enough to see the hand, with room for those that come ----------
    R.camTargetX = clamp(h.pos.x + G.way * clamp(Math.abs(G.mean - h.pos.x) * 0.4, 0.5, 2.1), -7.5, 7.5); R.camTargetZ = LANE; R.spread = t > end ? 0.68 : 0.77; R.lift = 0.5;
    if (t > end + T.hold) G.done = true;
  }

  // one soul: it peels out of the body, hangs there, drifts over in an arc and is drawn in
  soulFlies(G, s, t, dt, hand) {
    const age = t - s.go, K = s.knots; if (age < 0) return;
    if (!s.out) { // it leaves: the body shines once and is empty
      s.out = true; for (const k of K) k.copy(s.from); if (s.e.corpse) s.e.body.setFlash?.(0.7, TEAL); SFX.soulRise?.(s.i);
      sprite('aura', s.from.clone().setZ(s.from.z + 0.3), { size: 1.5 * s.size, color: TEAL, life: 0.6, grow: 0.5, opacity: 0.4, spin: 1.2, fadeIn: 0.12 });
    }
    const p = K[0], fly = s.at - s.go - T.rise, sway = Math.sin(t * 2.3 + s.seed);
    if (!s.in) {
      const up = clamp(age / T.rise, 0, 1), k = clamp((age - T.rise * 0.8) / (fly + T.rise * 0.2), 0, 1), q = Math.pow(k, 1.9), far = 1 - q;
      _a.lerpVectors(s.from, s.up, 1 - Math.pow(1 - up, 2.2)); _a.x += sway * 0.13 * up; _a.y += Math.sin(t * 1.7 + s.seed * 2) * 0.07 * up;
      _b.set(mix(s.up.x, hand.x, 0.55), Math.max(s.up.y, hand.y) + 0.35 + 0.55 * Math.abs(s.side), 0.5 + s.side * 0.5); // the top of the arc
      p.set(0, 0, 0).addScaledVector(_a, far * far).addScaledVector(_b, 2 * far * q).addScaledVector(hand, q * q);
      const w = Math.sin(clamp((k - 0.35) / 0.65, 0, 1) * Math.PI) * 0.3, turn = t * 6.5 + s.seed; p.x += Math.cos(turn) * w * 0.6; p.y += Math.sin(turn) * w; // it winds round the way in
      const near = ease((k - 0.86) / 0.14); s.size0 ??= s.size; s.size = s.size0 * (1 - 0.72 * near) * (0.55 + 0.45 * ease(up * 1.3)); s.a = ease(age / 0.35) * 0.95; s.hot = 1 + 0.5 * near; s.face = 1; s.tilt = sway * 0.16 - clamp((hand.x - p.x) * 0.05, -0.3, 0.3) * k;
      s.drag = mix(0.085, 0.15, q) * (1 - near * 0.5) * s.size0 / 0.84;
      if (Math.random() < dt * 9 * (GFX.fxMul || 1)) sprite('flareStar', K[6 + Math.floor(Math.random() * 10)], { size: 0.13 + Math.random() * 0.1, color: Math.random() < 0.5 ? TEAL : BLUE, life: 0.7, grow: -0.5, vel: V(r1() * 0.15, 0.25, 0), opacity: 0.7, fadeIn: 0.1 });
      if (t >= s.at) this.soulTaken(G, s, hand);
    } else { p.copy(hand); s.drag *= Math.exp(-dt * 13); s.a = Math.max(0, s.a - dt * 2.6); s.face = 0; } // the tail runs in after it
    // the tail: a rope that follows the head, and hangs down a little while it is slow
    const h = Math.min(dt, 0.05);
    for (let i = 1; i < KNOTS; i++) {
      const c = K[i], u = i / KNOTS; if (!s.in) { c.y -= h * 0.75 * u * (1 - 0.7 * clamp((age - T.rise) / 1.2, 0, 1)); c.x += Math.sin(t * 3.1 + s.seed + i * 0.55) * h * 0.55 * u; c.z += Math.cos(t * 2.4 + s.seed + i * 0.4) * h * 0.2 * u; }
      _a.subVectors(c, K[i - 1]); const l = _a.length(); if (l > s.drag) c.copy(K[i - 1]).addScaledVector(_a, s.drag / l); if (c.y < 0.08) c.y = 0.08;
    }
    G.W.set(s.i, s);
  }

  soulTaken(G, s, hand) {
    const lastOne = s.i === G.souls.length - 1; s.in = true; G.got++; G.pulse = 1; G.goal = s.sum;
    SFX.soulIn?.(s.k, lastOne); this.game.ui.soulCountHit?.(lastOne); addKick(0, -0.035); this.host.body.setFlash(0.22, TEAL);
    const p = hand.clone().setZ(hand.z + 0.3); sprite('burst', p, { size: 0.9 + 0.5 * s.k, color: PALE, life: 0.2, grow: 0.7, opacity: 0.75, rot: Math.random() * 6, fadeIn: 0.01 }); sprite('star', p, { size: 0.8 + 0.5 * s.k, color: TEAL, life: 0.26, grow: 0.6, opacity: 0.8, fadeIn: 0.01 });
  }

  // the last one is in: the hand closes on them all
  handShuts(G, hand) {
    G.shut = true; G.goal = G.to; G.pulse = 1; SFX.soulsShut?.(); this.game.ui.soulCountEnd?.(); addShake(0.32); addImpact(0.35); addKick(0, -0.16); this.host.body.setFlash(0.6, TEAL);
    const p = hand.clone().setZ(hand.z + 0.35), x = this.host.pos.x; sprite('flash', p, { size: 1.7, color: PALE, life: 0.2, grow: 0.5, opacity: 0.7, fadeIn: 0.01 }); sprite('burst', p, { size: 2.6, color: TEAL, life: 0.45, grow: 0.8, opacity: 0.8, rot: 1, fadeIn: 0.01 }); sprite('star', p, { size: 2.4, color: PALE, life: 0.32, grow: 0.5, opacity: 0.9, fadeIn: 0.01 });
    floorFx('ringHard', V(x, 0, 0.1), { size: 1.6, color: TEAL, life: 0.7, grow: 3.4, opacity: 0.55, fadeIn: 0.02 }); const n = Math.round(26 * (GFX.fxMul || 1));
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1.6 + Math.random() * 2.6; sprite('flareStar', p, { size: 0.2 + Math.random() * 0.16, color: i % 3 ? TEAL : PALE, life: 0.6 + Math.random() * 0.5, grow: -0.5, vel: V(Math.cos(a) * v, Math.sin(a) * v + 0.6, r1()), drag: 2.2, opacity: 0.9, fadeIn: 0.02 }); }
  }

  // the rest rush in. (not in the first moments: the player is still clicking from the fight)
  rushGather() { const G = this.gather; if (G && !G.done && G.real > 1.1) G.rate = G.t < G.last ? 3.4 : 2.2; }
  endGather() { const G = this.gather; if (!G) return; this.gather = null; G.W.remove(); G.glow.removeFromParent(); G.glow.material.dispose(); R.spread = 1; R.lift = 0; R.spellLight.intensity = 0; R.spellLight.color.setHex(0x7fbf8a); }
}
