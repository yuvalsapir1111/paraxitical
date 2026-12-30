// PARAXITICAL — a great one goes down by its own weight (js/battle/ragdoll.js), but where the scene needs it: on its back, its belly to the sky, for the
// worm is cut out of it there. So the whole fall is worked out before it starts, more than once if it has to be, and the first that ends well is shown.
// Once it lies, its trunk stays and its arms, legs and head are loose: they jump when the blade goes in and when the worm is torn out (jolt).
// Used by the harvest (js/battle/harvest.js) and by the films (tools/film/js/film/win.js)
import * as THREE from 'three';
import { Ragdoll, PT } from './ragdoll.js';

const { PEL, NECK, HEAD, SHL, SHR, ELL, ELR, HAL, HAR, HIL, HIR, KNL, KNR, FOL, FOR } = PT, H = 1 / 120, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TRUNK = [PEL, NECK, SHL, SHR, HIL, HIR], LIMBS = [HEAD, ELL, ELR, HAL, HAR, KNL, KNR, FOL, FOR];
// how thick each lies on the floor (of its own height): hips, chest, head, arms. (its sculpt's back, or what it is dressed in)
const THICK = { motherHooks: [0.19, 0.13, 0.12, 0.05], choirColossus: [0.24, 0.2, 0.13, 0.06], bellAbbot: [0.17, 0.17, 0.13, 0.07], rivalParasite: [0.16, 0.15, 0.12, 0.06] };
const dice = (n) => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// The points tremble against each other and the floor for a second or more before they come to rest. A dead weight does not: once it has struck the floor its fall is
// smoothed, and within CALM seconds it is where it will lie, and still.
const CALM = 0.7;
function calmed(F, hit) {
  const end = F.at(-1), n1 = Math.min(F.length - 1, hit + Math.round(CALM / H)), out = F.slice(0, n1 + 1);
  for (let n = hit + 1; n <= n1; n++) {
    const u = (n - hit) / Math.max(1, n1 - hit), w = u * u * (3 - 2 * u), r = Math.min(12, (n - hit) >> 1, F.length - 1 - n), P = new Float64Array(end.length); let all = 0;
    for (let k = -r; k <= r; k++) { const g = 1 - Math.abs(k) / (r + 1), Q = F[n + k]; all += g; for (let i = 0; i < P.length; i++) P[i] += Q[i] * g; }
    for (let i = 0; i < P.length; i++) P[i] = P[i] / all * (1 - w) + end[i] * w; out[n] = P;
  }
  return out;
}

export class Fall {
  // a: the actor ({ body, pos, scale }), way: where it falls to (1 or -1), hitAt: seconds until its back strikes the floor. seed: another fall. ms: how long it may look for a good one
  constructor(a, id, way, hitAt, seed = 1, ms = Infinity) {
    const r = this.r = new Ragdoll(a, V(way, 0, 0), 0), T = THICK[id] || THICK.rivalParasite; this.way = way; this.t = 0; this.hitAt = hitAt; this.left = 0; this.acc = 0;
    for (const i of [PEL, HIL, HIR]) r.R[i] = T[0]; for (const i of [NECK, SHL, SHR]) r.R[i] = T[1]; r.R[HEAD] = T[2]; for (const i of [ELL, ELR, HAL, HAR]) r.R[i] = T[3];
    const from = r.P.slice(), t0 = performance.now(); let best = null;
    for (let n = 0; n < 14; n++) { const f = this.dream(from, seed * 97 + n); if (!best || f.good > best.good) best = f; if (best.good >= 0.95 || (best.good > 0.65 && performance.now() - t0 > ms)) break; }
    this.F = best.frames; this.hit = best.hit; this.good = best.good; r.P.set(from); r.O.set(from); r.Q.set(from);
    r.b.fallen = this; r.step = (dt) => this.step(dt); // (the body asks its ragdoll to move: Body.animate)
  }
  // one whole fall, from the way it knelt until it lies still
  dream(from, seed) {
    const r = this.r, k = r.k, R = dice(seed), w = this.way, r1 = () => R() * 2 - 1, frames = []; r.P.set(from); r.O.set(from); r.Q.set(from); r.still = 0;
    const lean = (1.0 + 0.35 * R()) * k, roll = 0.25 * r1() * k; for (const [i, q] of [[HEAD, 1.15], [NECK, 1], [SHL, 0.95], [SHR, 0.95], [ELL, 0.6], [ELR, 0.6], [HAL, 0.3 + 0.4 * R()], [HAR, 0.3 + 0.4 * R()], [PEL, 0.35], [HIL, 0.35], [HIR, 0.35]]) r.kick(i, w * lean * q, 0.1 * k, (i === SHL || i === ELL || i === HAL ? roll : i === SHR || i === ELR || i === HAR ? roll : roll * 0.5) + (i >= ELL && i <= HAR ? 0.9 * k * Math.sign(r.P[i * 3 + 2] - r.P[2] || 1) * (0.4 + R()) : 0));
    for (const i of [FOL, FOR, KNL, KNR]) r.kick(i, -w * (1.1 + 0.9 * R()) * k, (i === FOL || i === FOR ? 0.7 : 0.2) * k, 0.25 * r1() * k); // the legs slide out from under it
    let hit = 0, calm = 0; const P = r.P, chest = r.R[SHL] * k;
    for (let n = 0; n < 420 && calm < 20; n++) { const e = r.sub(0); frames.push(P.slice()); if (!hit && Math.min(P[SHL * 3 + 1], P[SHR * 3 + 1]) < chest * 1.2) hit = n + 1; calm = hit && e < 0.35 ? calm + 1 : 0; }
    // how good it is: on its back (its own front looks up), its head away from who killed it, no arm over the belly
    const q = (i, c) => P[i * 3 + c], ax = q(HIR, 0) - q(HIL, 0), az = q(HIR, 2) - q(HIL, 2), ux = q(NECK, 0) - q(PEL, 0), uz = q(NECK, 2) - q(PEL, 2), up = (az * ux - ax * uz) / (Math.hypot(ax, az, q(HIR, 1) - q(HIL, 1)) * Math.hypot(ux, uz, q(NECK, 1) - q(PEL, 1)) || 1), away = ux * w / (Math.hypot(ux, uz) || 1);
    // (an arm on our side of it hides the cut wherever along the belly it lies)
    const mx = q(PEL, 0) + ux * 0.4, mz = q(PEL, 2) + uz * 0.4, clear = Math.min(...[ELL, ELR, HAL, HAR].map(i => (q(i, 2) > mz ? Math.abs(q(i, 0) - mx) * (i === HAL || i === HAR ? 0.8 : 1.6) : Math.hypot(q(i, 0) - mx, q(i, 2) - mz)))) / (0.3 * k);
    // it ends on the line of the fight, wherever it rolled: what it drifted aside is taken back while it falls
    const off = mz - this.r.bz, over = hit || frames.length - 1; frames.forEach((F, n) => { const g = Math.min(1, n / over), z = off * g * g * (3 - 2 * g); for (let i = 2; i < F.length; i += 3) F[i] -= z; });
    return { frames: calmed(frames, over), hit: over, good: (up > 0.75 ? 1 : up) * (away > 0.9 ? 1 : 0.5 * away) * Math.min(1, 0.5 + 0.5 * clear) };
  }
  get over() { return this.F.length - 1; }
  set(n) { const r = this.r, F = this.F, i = Math.max(0, Math.min(F.length - 1, Math.floor(n))), j = Math.min(F.length - 1, i + 1), k = Math.min(1, Math.max(0, n - i)); r.Q.set(F[i]); r.P.set(F[j]); r.pose(k); r.O.set(r.P); }
  // where the body is `t` seconds after it began to fall (a film's clock can ask for any moment)
  see(t) { const n = t < this.hitAt ? t / this.hitAt * this.hit : this.hit + (t - this.hitAt) / H; this.set(n); return n >= this.over; }
  // as it will lie in the end
  rested(f) { this.set(this.over); this.r.b.root.updateMatrixWorld(true); const x = f(); this.see(this.t); this.r.b.root.updateMatrixWorld(true); return x; }
  end() { this.t = this.hitAt + this.over * H; this.set(this.over); this.r.P.set(this.F[this.over]); this.r.O.set(this.r.P); this.r.Q.set(this.r.P); }
  // a pull at it: every loose limb jumps (k: how hard)
  jolt(k = 1, up = 1) { if (this.t < this.hitAt) return; const r = this.r, z = r.k; this.left = 1.6; for (const i of LIMBS) r.kick(i, (Math.random() - 0.5) * 1.6 * k * z, (0.55 + 0.9 * Math.random()) * up * k * z * (i === HEAD ? 0.7 : 1), (Math.random() - 0.5) * 1.4 * k * z); }
  // the light in it goes out: 0..1, `u` seconds after it struck the floor (it flickers once more)
  static glow(u) { const k = Math.max(0, Math.min(1, 1 - (u - 0.15) / 0.75)); return k * k * (u > 0.15 && k > 0 ? 0.55 + 0.45 * Math.sin(u * 31) : 1); }
  step(dt) {
    this.t += dt; const r = this.r, b = r.b; if (this.t < this.hitAt + 1.2) b.dim?.(Fall.glow(this.t - this.hitAt)); else if (!this.dark) { this.dark = true; b.dim?.(0); }
    if (!this.lies) { this.lies = this.see(this.t); if (this.lies) { this.rest = this.F[this.over]; this.end(); } return; }
    if (!(this.left > 0)) return; this.left -= dt; this.acc += Math.min(dt, 0.05);
    while (this.acc >= H) { this.acc -= H; r.sub(0); for (const i of TRUNK) for (let c = i * 3; c < i * 3 + 3; c++) r.P[c] = r.O[c] = r.Q[c] = this.rest[c]; }
    r.pose(this.acc / H); b.root.updateMatrixWorld(true);
  }
}
