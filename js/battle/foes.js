// PARAXITICAL — what each foe does besides its plain blow (December 29: the voted people of the three lands, ENEMIES in js/game/data.js).
//   shot   how a shooter or a flyer shoots (SHOTS, and the shot... methods)
//   skill  a trick of its own: now and then, in place of a blow (SKILL, and the do... methods). Shown first, struck later: whoever is
//          grabbed, thrown, stunned or grounded in between never gets to it
//   own    a second one, for a foe that stands in front and may strike (January 2, Yuval: "more special and different attacks for the ordinary foes")
//   trait  something about it that is always so (turnBlow, foeBlow, foeDies)
// Everything here hurts through hurtHost and damage, like any other blow. These methods are part of the Battle class (combat.js joins them in).
import * as THREE from 'three';
import { R, addShake, toon } from '../engine/render.js';
import { blood, decal, dustFx, floatText, floorFx, groundShockFx, line, metalSparkFx, ring, sprite, timed } from '../engine/fx.js';
import { SFX, sfxAt } from '../engine/audio.js';
import { ENEMIES, foeOf } from '../game/data.js';
import { V, ARENA, LANE, clamp, flat, toward, Ribbon, Chain } from './parts.js';

const at = (x) => sfxAt(x, R.camX || 0), rnd = (a, b) => a + Math.random() * (b - a);
const EMBER = 0xff7a2a, SMOKE = 0x6e675c, BILE = 0x6a4a1e, COLD = 0x8fd0ff, GOLD = 0xffd9a0, STONE = 0x8a857c;

// ---------- poses (js/battle/motion.js, mode 'act'): one while it winds up, one as it lets go ----------
const AIM = { hy: -0.12, hw: 0.15, tx: 0.06, ty: -0.05, ny: -0.1, rx: -1.5, er: -0.03, rz: 0.04, lx: -1.15, el: -0.75, lz: 0.28, fL: 0.32, fR: -0.3 };
const KICK = { ...AIM, hf: -0.13, tx: -0.13, ty: -0.12, nx: -0.05, rx: -1.62, er: -0.1, fL: 0.28, fR: -0.36 };
const SING0 = { hy: -0.14, tx: 0.3, nx: 0.2, lx: -0.6, el: -1.2, lz: -0.1, rx: -0.7, er: -1.2, fL: 0.2, fR: -0.2 }, SING1 = { hy: -0.02, tx: -0.2, nx: -0.38, lx: -0.8, el: -0.9, lz: -0.1, rx: -1.2, er: -0.5, rz: 0.5, fL: 0.26, fR: -0.24 };
const SWING0 = { hy: -0.1, hw: 0.5, tx: -0.12, ty: 0.7, ny: -0.7, lx: -1.1, el: -0.5, rx: 1.0, er: -0.15, rz: 0.25, fL: 0.22, fR: -0.26 }, SWING1 = { hy: -0.1, hf: 0.06, hw: -0.25, tx: 0.2, ty: -0.4, ny: 0.3, lx: 0.3, el: -0.9, lz: -0.3, rx: -1.75, er: -0.1, rz: 0.02, fL: 0.24, fR: -0.22 };
const CALL = { tx: -0.12, nx: -0.12, lx: -1.25, el: -0.35, lz: -0.55, rx: -1.25, er: -0.35, rz: 0.55, fL: 0.2, fR: -0.2 }, CAST = { tx: 0.22, nx: -0.2, lx: -1.5, el: -0.05, lz: -0.2, rx: -1.5, er: -0.05, rz: 0.2, fL: 0.24, fR: -0.22 };
const REAR = { tx: -0.22, nx: -0.1, lx: -2.3, el: -0.5, lz: -0.5, rx: -2.3, er: -0.5, rz: 0.5 };
const SPIT0 = { tx: -0.3, nx: -0.42, lx: 0.35, el: -0.9, lz: -0.5, rx: 0.35, er: -0.9, rz: 0.5 }, SPIT1 = { tx: 0.42, nx: -0.2, lx: 0.5, el: -0.6, lz: -0.6, rx: 0.5, er: -0.6, rz: 0.6 };
const HURL0 = { hy: -0.1, hf: -0.12, hw: 0.45, tx: -0.22, ty: 0.55, nx: 0.05, ny: -0.5, lx: -1.35, el: -0.4, lz: 0.05, rx: -2.85, er: -1.25, rz: 0.3, wx: -0.3, fL: 0.3, fR: -0.28 }, HURL1 = { hy: -0.13, hf: 0.14, hw: -0.25, hx: 0.08, tx: 0.34, ty: -0.45, nx: -0.25, ny: 0.35, lx: 0.3, el: -0.8, lz: -0.3, rx: -1.5, er: -0.1, rz: 0.02, wx: 0.4, fL: 0.4, fR: -0.26 }; // over the shoulder
const CHANT = { hy: -0.05, tx: -0.2, nx: -0.32, lx: -2.2, el: -0.8, lz: -0.6, rx: -2.2, er: -0.8, rz: 0.6, fL: 0.16, fR: -0.16 }, AMEN = [SWING1, { hy: -0.12, hf: 0.1, hw: 0.3, tx: 0.24, ty: 0.55, nx: -0.15, ny: -0.35, lx: -1.75, el: -0.1, lz: 0.02, rx: 0.25, er: -0.9, rz: 0.3, fL: 0.3, fR: -0.24 }]; // the Two Deacons, one arm and then the other
const HORN0 = { tx: -0.12, ty: 0.05, nx: -0.08, lx: -0.6, el: -0.9, lz: -0.5, rx: -1.15, er: -1.15, rz: -0.22 }, HORN1 = { tx: 0.06, ty: 0.05, nx: 0.02, lx: -0.9, el: -0.5, lz: -0.8, rx: -1.35, er: -1.0, rz: -0.26 };
const OVER = { hy: -0.06, hf: -0.1, hx: -0.04, tx: -0.24, nx: 0.12, lx: -2.6, el: -0.9, lz: 0.1, rx: -2.75, er: -1.1, rz: 0.1, wx: -0.4, fL: 0.26, fR: -0.26 }, SLAM = { hy: -0.24, hf: 0.16, hx: 0.16, tx: 0.55, nx: -0.4, lx: -0.8, el: -0.25, lz: 0.05, rx: -0.85, er: -0.15, rz: 0.02, wx: 0.6, fL: 0.42, fR: -0.28 };
const COIL = { hy: -0.16, hf: -0.08, hw: -0.35, tx: 0.12, ty: -0.45, nx: -0.05, ny: 0.4, lx: -0.7, el: -1.5, lz: 0.1, rx: -0.3, er: -1.2, rz: 0.2, fL: 0.2, fR: -0.3 }, BASH = { hy: -0.16, hf: 0.2, hw: 0.4, hx: 0.08, tx: 0.24, ty: 0.55, nx: -0.15, ny: -0.5, lx: -1.55, el: -0.55, lz: 0.05, rx: 0.2, er: -0.9, rz: 0.2, fL: 0.44, fR: -0.26 };
const OPEN = { hy: -0.1, hf: -0.04, tx: -0.08, nx: -0.05, lx: -1.3, el: -0.5, lz: -0.7, rx: -1.3, er: -0.5, rz: 0.7, fL: 0.28, fR: -0.24 }, HOLD = { hy: -0.1, hf: 0.1, tx: 0.2, nx: -0.25, lx: -1.55, el: -0.35, lz: 0.2, rx: -1.55, er: -0.35, rz: -0.2, fL: 0.34, fR: -0.26 };
const LOW = { hy: -0.26, hf: 0.05, hx: 0.2, tx: 0.7, nx: -0.6, lx: -0.5, el: -1.2, lz: -0.2, rx: -0.5, er: -1.2, rz: 0.2, fL: 0.34, fR: -0.34 };
export const SPEW = { hy: -0.08, hf: 0.08, tx: 0.34, nx: -0.35, lx: 0.5, el: -0.35, lz: -0.75, rx: 0.5, er: -0.35, rz: 0.75, fL: 0.1, fR: -0.1 }, FEED = { hy: -0.04, tx: 0.18, nx: 0.18, lx: -1.15, el: -0.5, lz: -0.45, rx: -1.15, er: -0.5, rz: 0.45, fL: 0.08, fR: -0.08 }; // (the Colossus)

const WHIRL = { hy: -0.06, hw: 0.1, tx: -0.08, nx: -0.1, lx: -0.9, el: -0.8, lz: -0.5, rx: -2.9, er: -0.25, rz: 0.15, fL: 0.26, fR: -0.26 }, GNAW = { hy: -0.1, hf: 0.16, hx: 0.12, tx: 0.5, nx: -0.45, lx: -1.5, el: -0.7, lz: 0.1, rx: -1.5, er: -0.7, rz: -0.1, fL: 0.3, fR: -0.3 }, TEAR = { ...GNAW, tx: 0.3, nx: 0.25, ny: 0.5 };
const GLORY = { hy: 0.02, tx: -0.28, nx: -0.4, lx: -1.5, el: -0.15, lz: -1.25, rx: -1.5, er: -0.15, rz: 1.25, fL: 0.12, fR: -0.12 }, SHEARS = { hy: -0.16, hf: -0.1, tx: -0.05, nx: -0.15, lx: -1.5, el: -0.5, lz: -1.5, rx: -1.5, er: -0.5, rz: 1.5, fL: 0.3, fR: -0.3 }, SNIP = { hy: -0.18, hf: 0.22, hx: 0.1, tx: 0.35, nx: -0.3, lx: -1.5, el: 0, lz: 0.55, rx: -1.5, er: 0, rz: -0.55, fL: 0.46, fR: -0.3 };
const NOD0 = { hy: -0.08, hf: -0.1, tx: -0.45, nx: -0.45, lx: -1.9, el: -1.7, lz: -0.5, rx: -1.9, er: -1.7, rz: 0.5, fL: 0.2, fR: -0.24 }, NOD1 = { hy: -0.16, hf: 0.14, tx: 0.6, nx: 0.45, lx: -1.5, el: -1.7, lz: -0.5, rx: -1.5, er: -1.7, rz: 0.5, fL: 0.36, fR: -0.26 };
const ROLL0 = { hy: -0.16, hw: -0.55, tx: 0.2, ty: -0.8, ny: 0.7, rx: -0.5, er: -1.0, rz: 0.3, lx: 1.1, el: -0.2, lz: -0.3, fL: 0.3, fR: -0.28 }, ROLL1 = { hy: -0.2, hf: 0.12, hw: 0.3, tx: 0.35, ty: 0.45, nx: -0.3, ny: -0.3, rx: 0.4, er: -0.8, rz: 0.4, lx: -1.3, el: -0.05, fL: 0.42, fR: -0.28 };

export const SHOTS = { cannon: [AIM, KICK], bile: [SING0, SING1], coals: [SWING0, SWING1], spark: [CALL, CAST], dust: [REAR, CAST], lead: [SPIT0, SPIT1], horn: [HORN0, HORN1], psalm: null };

// hit: when it strikes, t: when it is over (s). near, far: from how far. cd: seconds to the next one. turn: only one whose turn it is to strike.
// alone: seconds in which nobody else does the same (as: the same as what). dmg: times its plain blow. uses: so many times in its life.
// wait: a thing to throw (thing...), only for one who stands close by and waits for its turn: whoever may strike, strikes (December 30, Yuval)
const THROW = { a: HURL0, b: HURL1, hit: 0.75, t: 1.2, near: 1.5, far: 3.7, cd: 5, wait: true, uses: 2, as: 'throw', alone: 3, dmg: 0.5 };
const SKILL = {
  link:     THROW, bone: THROW, plate: THROW,
  grubs:    { ...THROW, dmg: 0.25 }, // (and what bites after it lands)
  litany:   { a: CHANT, b: CHANT, hit: 0.8, t: 2.3, near: 0, far: 2.3, cd: 8, turn: true, dmg: 0.3 },
  net:      { a: SWING0, b: SWING1, hit: 0.65, t: 1.15, near: 2.2, far: 7, cd: 9, alone: 6 },
  lash:     { a: SWING0, b: HOLD, hit: 0.5, t: 1.0, near: 1.9, far: 3.8, cd: 5, alone: 1.5, dmg: 1 },
  anchor:   { a: OVER, b: SLAM, hit: 0.9, t: 1.6, near: 1.4, far: 4.4, cd: 7, dmg: 1.0 },
  grip:     { a: OPEN, b: HOLD, hit: 0.6, t: 2.5, near: 0, far: 2.5, cd: 10, turn: true, dmg: 0.3 },
  bash:     { a: COIL, b: BASH, hit: 0.5, t: 1.05, near: 0, far: 2.4, cd: 6.5, turn: true, dmg: 0.7 },
  ram:      { a: LOW, b: LOW, hit: 0.75, t: 2.3, near: 3, far: 9, cd: 8, dmg: 1.3, pass: true },
  cross:    { a: OVER, b: SLAM, hit: 0.35, t: 0.95, near: 1.6, far: 10, cd: 99, dmg: 2.2, pass: true, once: 0.45 }, // once: only its first blow, and only so many of them
  quake:    { a: OVER, b: SLAM, hit: 0.95, t: 1.7, near: 0, far: 4.8, cd: 7, dmg: 0.95 },
  feathers: { a: REAR, b: CAST, hit: 0.75, t: 1.6, near: 0, far: 10, cd: 9, dmg: 0.55 },
  whirl:    { a: WHIRL, b: SLAM, hit: 1.0, t: 1.65, near: 0, far: 2.9, cd: 5, turn: true, soon: true, dmg: 1.1 },
  spew:     { a: SPIT0, b: SPIT1, hit: 0.65, t: 1.55, near: 0, far: 2.7, cd: 5.5, turn: true, soon: true, dmg: 0.22 },
  gnaw:     { a: LOW, b: GNAW, hit: 0.5, t: 2.4, near: 0, far: 3.8, cd: 6, turn: true, soon: true, dmg: 0.4 },
  glory:    { a: GLORY, b: GLORY, hit: 0.9, t: 1.4, near: 0, far: 2.5, cd: 6.5, turn: true, soon: true, alone: 4, as: 'daze', dmg: 0.5 },
  wheel:    { a: ROLL0, b: ROLL1, hit: 0.6, t: 2.4, near: 0, far: 6, cd: 7.5, alone: 3, dmg: 0.75 },
  scissor:  { a: SHEARS, b: SNIP, hit: 0.6, t: 1.1, near: 0, far: 2.9, cd: 4.5, turn: true, soon: true, dmg: 1.35 },
  toll:     { a: NOD0, b: NOD1, hit: 0.65, t: 1.15, near: 0, far: 2.2, cd: 6, turn: true, soon: true, alone: 4, as: 'daze', dmg: 0.45 },
  stomp:    { a: OVER, b: SLAM, hit: 1.05, t: 1.9, near: 0, far: 2.8, cd: 7.5, turn: true, dmg: 1.0 },
};

// ---------- the few shapes that fly, or roll ----------
const BLOW_SOUND = { chain: () => SFX.clink(), whip: () => SFX.squelch(0.7), pinch: () => SFX.crunch(0.4), gnash: () => SFX.squelch(0.5), butt: () => SFX.thud(0.5), clang: () => SFX.bell(0.25), wheel: () => SFX.thud(0.5), gate: () => SFX.clink(), heave: () => SFX.clink() };
let NET = null; const BALL = new THREE.SphereGeometry(1, 10, 8), RINGS = new THREE.TorusGeometry(1, 0.05, 6, 36), LUMP = new THREE.IcosahedronGeometry(1, 0);
// solid: a thing that glows by itself, cloth: seen from both sides, light: only light, dull: lit like everything else
const MATS = new Map(), SHEET = { transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true };
const mat = (kind, color) => { const k = kind + color; if (!MATS.has(k)) MATS.set(k, kind === 'dull' ? toon(color) : new THREE.MeshBasicMaterial(kind === 'solid' ? { color } : kind === 'cloth' ? { color, ...SHEET } : { color, ...SHEET, opacity: 0.7, blending: THREE.AdditiveBlending })); return MATS.get(k); };
function netShape() { // knotted rope: rings and spokes, hanging in a little
  if (NET) return NET;
  const P = [], rope = (a, b) => { const d = b.clone().sub(a), n = V(-d.y, d.x, 0).setLength(0.016), q = [a.clone().add(n), a.clone().sub(n), b.clone().add(n), b.clone().add(n), a.clone().sub(n), b.clone().sub(n)]; for (const p of q) P.push(p.x, p.y, p.z); };
  const p = (r, i) => { const a = i / 12 * 6.283; return V(Math.cos(a) * r, Math.sin(a) * r, -0.35 * r * r); };
  for (let i = 0; i < 12; i++) for (let j = 1; j <= 4; j++) { rope(p(j / 4, i), p(j / 4, i + 1)); rope(p((j - 1) / 4, i), p(j / 4, i)); }
  NET = new THREE.BufferGeometry(); NET.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return NET;
}
// what those who wait throw. Its own size is about a hand and a half; it is built once and copied
const THINGS = {
  link: () => [0, 1].map(i => { const m = part(new THREE.TorusGeometry(0.095, 0.032, 6, 14), mat('dull', 0xa58a6a), 1); m.scale.y = 1.5; m.position.y = i * 0.22 - 0.11; m.rotation.y = i * 1.3; return m; }),
  bone: () => [part(new THREE.CylinderGeometry(0.024, 0.03, 0.34, 7), mat('dull', 0xc4b48c), 1), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { const m = part(BALL, mat('dull', a > 0 ? 0xc4b48c : 0x8a3a30), 0.042); m.position.set(b * 0.03, a * 0.17, 0); return m; })],
  plate: () => [part(new THREE.CylinderGeometry(0.17, 0.11, 0.035, 20), mat('dull', 0xa87428), 1), part(new THREE.TorusGeometry(0.17, 0.018, 6, 24), mat('dull', 0xffd27a), 1), part(new THREE.TorusGeometry(0.085, 0.01, 6, 20), mat('dull', 0xe0aa50), 1)].map((m, i) => { m.rotation.x = i ? 0 : Math.PI / 2; return m; }),
  knife: () => [part(new THREE.BoxGeometry(0.05, 0.3, 0.012), mat('dull', 0x8a7f74), 1), part(new THREE.CylinderGeometry(0.022, 0.026, 0.15, 7), mat('dull', 0x4b2f1d), 1), part(new THREE.BoxGeometry(0.11, 0.024, 0.03), mat('dull', 0x6b5f50), 1)].map((m, i) => { m.position.y = [0.17, -0.07, 0.01][i]; return m; }), // (only dropped: coward.js)
  grubs: () => Array.from({ length: 7 }, (_, i) => { const m = part(BALL, mat('dull', i % 3 ? 0xd8c8a4 : 0xb99a78), 1), a = i * 2.4; m.scale.set(0.034, 0.075, 0.034); m.position.set(Math.cos(a) * 0.07, (i % 3 - 1) * 0.06, Math.sin(a) * 0.05); m.rotation.set(a, 0, a * 1.7); return m; }),
}, MADE = {};
export const thing = (id) => (MADE[id] ||= new THREE.Group().add(...THINGS[id]())).clone();
const part = (geo, m0, size) => { const m = new THREE.Mesh(geo, m0); m.scale.setScalar(size); return m; };

const ONCE = {}, once = (k, make) => (ONCE[k] ||= make()).clone();
const ironBall = () => once('ball', () => { const g = new THREE.Group(), iron = mat('dull', 0x4a4440), tip = mat('dull', 0x8a8076); g.add(part(BALL, iron, 0.17)); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0]]) { const m = part(new THREE.ConeGeometry(0.035, 0.1, 5), tip, 1), d = V(x, y, z).normalize(); m.position.copy(d).multiplyScalar(0.19); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); g.add(m); } return g; });
const shipWheel = () => once('wheel', () => { const g = new THREE.Group(), wood = mat('light', 0x2f7f9c), brass = mat('light', 0x5fb0d8); g.add(part(new THREE.TorusGeometry(0.42, 0.05, 7, 26), wood, 1), part(new THREE.TorusGeometry(0.42, 0.018, 5, 26), brass, 1)); g.children[1].position.z = 0.05; const hub = part(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), brass, 1); hub.rotation.x = Math.PI / 2; g.add(hub); for (let i = 0; i < 4; i++) { const m = part(new THREE.CylinderGeometry(0.026, 0.026, 1.24, 6), wood, 1); m.rotation.z = i * Math.PI / 4; g.add(m); } return g; });

export class BattleFoes {
  // ---------- once a frame ----------
  // later: something of this fight that happens in a moment, in the fight's own time (it waits while the fight stands still)
  later(secs, fn) { (this.due ||= []).push({ t: secs, fn }); }
  updateFoes(dt) {
    if (this.due?.length) for (const d of this.due.splice(0)) { d.t -= dt; if (d.t > 0) this.due.push(d); else d.fn(); }
    if (this.host.slowT > 0) { this.host.slowT -= dt; if (Math.random() < dt * 9) sprite('puff', V(this.host.pos.x + rnd(-0.4, 0.4), 0.3, 0.5), { size: 0.5, color: 0x5a5448, add: false, opacity: 0.35, life: 0.5, grow: 0.8 }); }
    this.updatePatches(dt);
  }
  // the people of this land for a list of roles, the kinds of one role in turn
  foesFor(roles) { const n = {}; return roles.map(r => foeOf(this.land, r, n[r] = (n[r] ?? -1) + 1)); }
  get tricky() { return this.tricks ??= this.game.foesTricky(); }
  get strikers() { return this._strikers ??= this.game.strikers(); }

  // ---------- what can happen to the body ----------
  hostOpen() { return !this.host.dead && !this.result && !(this.cocoon > 0) && !this.hostPassive; }
  stunHost(secs, text) { if (!this.hostOpen()) return; this.host.stun = Math.max(this.host.stun || 0, secs); this.host.attackT = -1; if (text) floatText(this.host.center.add(V(0, 1, 0)), text, 'grey'); }
  slowHost(secs) { if (!this.hostOpen()) return; if (!(this.host.slowT > 0) && this.t - (this.slowMsg ?? -9) > 4) { this.slowMsg = this.t; floatText(this.host.center.add(V(0, 1, 0)), 'SLOWED', 'grey'); } this.host.slowT = Math.max(this.host.slowT || 0, secs); }
  knockHost(e, d) { const h = this.host; if (!this.hostOpen()) return; h.attackT = -1; h.pull = { x: clamp(h.pos.x + (Math.sign(h.pos.x - e.pos.x) || 1) * d, -ARENA + 0.6, ARENA - 0.6), z: LANE, t: 0.28 }; }
  // a blow on a stretch of ground: the body and its thralls. True when the body was in it
  strikeAt(x, r, dmg, e, foesToo = 0) {
    let hit = false; const h = this.host;
    if (!h.dead && Math.abs(h.pos.x - x) < r && h.pos.y < 1.5) { this.hurtHost(dmg, e && !e.dead ? e : null); hit = true; }
    for (const o of this.friends()) if (Math.abs(o.pos.x - x) < r) this.damage(o, dmg * 1.4, { cause: 'melee', dir: V(Math.sign(o.pos.x - x) || 1, 0.4, 0), source: 'enemy' });
    if (foesToo) for (const o of this.enemies) if (!o.dead && o !== e && !o.boss && !o.grabbed && !(o.ally > 0) && Math.abs(o.pos.x - x) < r && o.pos.y < 2) this.damage(o, dmg * foesToo, { cause: 'melee', dir: V(Math.sign(o.pos.x - x) || 1, 0.6, 0), source: 'enemy' });
    return hit;
  }

  // ---------- ground that hurts: coals, lead, bile, a cloud of dust ----------
  patch(x, o) { const L = this.patches ||= []; if (L.length > 14) L.shift(); L.push({ x: clamp(x, -ARENA, ARENA), t: 0, r: 0.7, secs: 2.5, dps: 2, ...o }); }
  updatePatches(dt) {
    const L = this.patches; if (!L?.length) return;
    const h = this.host; let worst = 0, sum = 0, slow = 0;
    for (const p of L) {
      p.t += dt; const fade = Math.min(1, (p.secs - p.t) / 0.6);
      if (!h.dead && Math.abs(h.pos.x - p.x) < p.r + 0.2 && h.pos.y < 1) { worst = Math.max(worst, p.dps); sum += p.dps; slow = Math.max(slow, p.slow || 0); }
      if (Math.random() > dt * (p.kind === 'dust' ? 26 : 11) * fade) continue;
      const q = V(p.x + rnd(-p.r, p.r), 0.08, rnd(-0.5, 0.7));
      if (p.kind === 'dust') sprite('puff', q.setY(rnd(0.3, 2.3)), { size: rnd(0.7, 1.3), color: [0xb08a55, 0x8f6a45, 0xc7a878][Math.floor(Math.random() * 3)], add: false, opacity: 0.3 * fade, life: 1.1, grow: 0.8, vel: V(rnd(-0.4, 0.4), rnd(-0.2, 0.3), 0) });
      else if (p.kind === 'bile') sprite('puff', q, { size: rnd(0.2, 0.4), color: BILE, add: false, opacity: 0.55 * fade, life: 0.7, grow: 0.6, vel: V(0, 0.5, 0) });
      else { sprite(Math.random() < 0.6 ? 'flame' : 'glow', q.setY(0.2), { size: rnd(0.25, 0.5), color: p.kind === 'lead' ? 0xffa050 : EMBER, opacity: 0.8 * fade, life: 0.4, grow: 0.3, vel: V(0, rnd(0.6, 1.4), 0) }); }
    }
    this.patches = L.filter(p => p.t < p.secs);
    if (sum && (this.patchT = (this.patchT || 0) - dt) <= 0) { this.patchT = 0.5; if (slow) this.slowHost(slow); this.hurtHost(Math.min(sum, worst * 1.6) * 0.5, null, true); } // (a heap of coals burns little more than one)
  }

  // ---------- shooting ----------
  // something thrown: it lands where the target stands now. land(x, y): what happens there, whether it hit somebody or the floor
  lob(e, target, mesh, { from = e.center.add(V(e.hx * 0.5, 0.3, e.hz * 0.5)), to = target.center, v = 12, g = 12, dmg = 0, land = null, trail = null, turn = 0, life = 4 } = {}) {
    const t = clamp(flat(to, from) / v, 0.28, 1.4); mesh.position.copy(from); R.fx.add(mesh);
    this.arrows.push({ m: mesh, vel: V((to.x - from.x) / t, (to.y - from.y + 0.5 * g * t * t) / t, (to.z - from.z) / t), g, life, stuck: false, team: e.ally > 0 ? 'host' : 'enemy', dmg, glob: true, land, trail, turn, decoy: target === this.decoy ? target : null });
  }
  // it has begun to aim: what the player can see of it in time
  takeAim(e, target) {
    e.mark = target.pos.x;
    if (e.def.shot === 'spark') { ring(V(e.mark, 0.08, 0), COLD, 1.3, 0.9); floorFx('halo', V(e.mark, 0, 0), { size: 2.6, color: COLD, life: 0.9, opacity: 0.6, grow: -0.3 }); }
    else if (e.def.shot === 'cannon') for (let i = 0; i < 8; i++) this.later(i * 0.12, () => { if (e.attackT >= 0 && !e.dead) sprite('star', this.muzzle(e), { size: 0.3, color: 0xffb060, life: 0.2, vel: V(rnd(-1, 1), rnd(0.5, 2), 0), gravity: 6 }); }); // the fuse
  }
  muzzle(e, d = 0.7) { const b = e.body; return b.elR && b.attached.armR ? b.elR.localToWorld(V(0, -d, 0.02)) : e.center.add(V(e.hx * 0.7, 0.2, 0)); }
  shoot(e, target) { at(e.pos.x); this['shot_' + e.def.shot](e, target); }

  shot_cannon(e, target) {
    const from = this.muzzle(e), x = target.pos.x; e.shove(-e.hx * 7); e.body.recoil?.(-e.hx, 0.6);
    SFX.thud(1); SFX.slam?.(); addShake(0.2);
    sprite('flash', from, { size: 1.5, color: 0xffd28a, life: 0.12, fadeIn: 0.01 }); for (let i = 0; i < 7; i++) sprite('smoke', from, { size: rnd(0.4, 0.9), color: SMOKE, add: false, opacity: 0.5, life: rnd(0.6, 1.1), grow: 1.4, vel: V(e.hx * rnd(0.5, 4), rnd(0, 1), 0), drag: 2 });
    this.lob(e, target, part(BALL, mat('dull', 0x2a2725), 0.13), { from, to: V(x, 0.6, LANE), v: 14, g: 6, trail: (p) => sprite('smoke', p, { size: 0.3, color: SMOKE, add: false, opacity: 0.35, life: 0.4, grow: 1 }), land: (cx) => { // it bursts, and it does not ask whom it hits
      const c = V(cx, 0.5, LANE); at(cx); SFX.thud(1); SFX.crunch(0.6); addShake(0.3); sprite('boom', c, { size: 2.6, life: 0.3, grow: 0.5, fadeIn: 0.01 }); sprite('burst', c, { size: 2, color: EMBER, life: 0.22, grow: 0.8, fadeIn: 0.01 });
      ring(V(cx, 0.1, LANE), EMBER, 1.7, 0.3); dustFx(c, 5, 1.5); decal(cx, LANE, 0.8); this.squash?.(cx, 1.6);
      if (this.strikeAt(cx, 1.5, e.dmg, e.ally > 0 ? null : e, 1.8)) this.host.body.recoil?.(Math.sign(cx - e.pos.x), 0.8);
    } });
  }
  shot_bile(e, target) { // one glob from every mouth, and the flies with them
    SFX.squelch(0.9); SFX.voice?.('beast', 0.6);
    for (let i = 0; i < 3; i++) {
      const to = target.center; to.x += (i - 1) * 1.1; to.y = i === 1 ? to.y : 0.2;
      this.lob(e, target, part(BALL, mat('dull', BILE), 0.13), { to, v: 10 + i, dmg: e.dmg * 0.5, trail: (p) => sprite('puff', V(p.x + rnd(-0.15, 0.15), p.y + rnd(-0.15, 0.15), p.z), { size: 0.12, color: 0x1a120c, add: false, opacity: 0.8, life: 0.35, vel: V(rnd(-1, 1), rnd(-1, 1), 0) }),
        land: (x) => { SFX.squelch(0.5); for (let k = 0; k < 4; k++) sprite('splat', V(x + rnd(-0.3, 0.3), 0.25, 0.3), { size: rnd(0.4, 0.7), color: BILE, add: false, opacity: 0.8, life: 0.5, vel: V(rnd(-1.5, 1.5), rnd(0.5, 2), 0), gravity: 6 }); floorFx('splat', V(x, 0, 0.2), { size: 1.5, color: BILE, add: false, life: 3, opacity: 0.75 }); this.patch(x, { kind: 'bile', r: 0.6, secs: 3, dps: e.dmg * 0.3, slow: 0.7 }); } });
    }
  }
  shot_coals(e, target) {
    SFX.swing(1); SFX.clink(); const from = this.muzzle(e, 0.9);
    for (let i = 0; i < 5; i++) {
      const to = target.center; to.x += (i - 2) * 0.55 + rnd(-0.2, 0.2); if (i % 2) to.y = 0.1;
      this.lob(e, target, part(LUMP, mat('solid', 0xff6a1c), rnd(0.05, 0.08)), { from, to, v: 9 + i * 0.8, dmg: e.dmg * 0.3, trail: (p) => sprite('glow', p, { size: 0.4, color: EMBER, life: 0.16, opacity: 0.7 }), land: (x) => { sprite('star', V(x, 0.3, 0.3), { size: 0.5, color: 0xffb060, life: 0.2 }); if (i % 2 === 0) { floorFx('scorch', V(x, 0, 0.2), { size: 1.1, color: 0x1a0c06, add: false, life: 2.8, opacity: 0.6 }); this.patch(x, { kind: 'coals', r: 0.45, secs: 2.6, dps: e.dmg * 0.4 }); } } });
    }
  }
  shot_psalm(e, target) { // every third time he has a whole verse on the string
    const n = this.tricky && (e.shots = (e.shots || 0) + 1) % 3 === 0 ? 3 : 1;
    if (n > 1) floatText(e.center.add(V(0, 1.2, 0)), 'AMEN', 'grey');
    for (let i = 0; i < n; i++) this.later(i * 0.13, () => { if (!e.dead && !target.dead) this.fireArrow(e, target, n > 1 ? 0.7 : 1); });
  }
  shot_spark(e) { // out of the rim of her bell into the ground: she marked the place while she lit up
    const x = e.mark, c = e.center, bolt = () => { let p = c.clone().add(V(rnd(-0.4, 0.4), -0.2, 0.2)); const n = 6, end = V(x + rnd(-0.5, 0.5), 0.05, 0.2); for (let i = 1; i <= n; i++) { const q = p.clone().lerp(end, 1 / (n - i + 1)); if (i < n) q.add(V(rnd(-0.25, 0.25), rnd(-0.15, 0.15), 0)); line(p, q, i % 2 ? COLD : 0xe8f8ff, 0.05, 0.14); p = q; } sprite('glow', end, { size: 1.6, color: COLD, life: 0.2, opacity: 0.8 }); };
    for (let i = 0; i < 4; i++) this.later(i * 0.07, bolt);
    SFX.clink(); SFX.fizzle(); ring(V(x, 0.08, 0), COLD, 1.4, 0.3);
    if (this.strikeAt(x, 1.25, e.dmg, e)) { this.slowHost(1.8); this.host.body.setFlash(0.9, COLD); }
  }
  shot_dust(e, target) { // it stings and it clings, but it never covers the player's eyes: a cloud no higher than a man
    const x = target.pos.x; SFX.swing(0.7);
    for (let i = 0; i < 16; i++) { const p = e.center.add(V(e.hx * 0.3, rnd(-0.4, 0.5), rnd(-0.5, 0.5))), t = rnd(0.5, 0.9); sprite('puff', p, { size: rnd(0.4, 0.8), color: [0xb08a55, 0x8f6a45, 0xc7a878][i % 3], add: false, opacity: 0.5, life: t, grow: 1, vel: V((x + rnd(-1, 1) - p.x) / t, (1 - p.y) / t, 0) }); }
    this.later(0.55, () => this.patch(x, { kind: 'dust', r: 1.5, secs: 3, dps: e.dmg * 0.5, slow: 0.9 }));
  }
  shot_lead(e, target) {
    SFX.boil?.(); const x = target.pos.x;
    for (let i = 0; i < 6; i++) this.later(i * 0.08, () => { if (e.dead || e.stun > 0) return; const to = V(x + (i - 2.5) * 0.28, i % 2 ? 1 : 0.1, LANE);
      this.lob(e, target, part(BALL, mat('solid', 0xff8a3a), rnd(0.06, 0.1)), { from: e.center.add(V(e.hx * 0.5, 0.35, 0)), to, v: 9, dmg: e.dmg * 0.28, trail: (p) => sprite('glow', p, { size: 0.35, color: EMBER, life: 0.2, opacity: 0.7 }), land: (px) => { sprite('puff', V(px, 0.3, 0.3), { size: 0.5, color: STONE, add: false, opacity: 0.5, life: 0.6, grow: 1, vel: V(0, 0.8, 0) }); if (i % 2 === 0) this.patch(px, { kind: 'lead', r: 0.4, secs: 1.8, dps: e.dmg * 0.35 }); } }); });
  }
  shot_horn(e, target) { // the last trumpet: rings of sound. The first of them strikes
    SFX.bell(0.35); SFX.wave?.(); const d = V(target.center.x - e.center.x, target.center.y - e.center.y, 0).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d);
    for (let i = 0; i < 4; i++) this.later(i * 0.11, () => { const m = part(RINGS, mat('light', GOLD), 0.2); m.quaternion.copy(q);
      this.lob(e, target, m, { v: 13, g: 0, life: 1.1, dmg: i ? 0 : e.dmg, turn: null, trail: (p, dt) => m.scale.addScalar(dt * 0.8), land: (x, y, hit) => { if (hit && !i) { this.knockHost(e, 0.9); sprite('burst', V(x, y, 0.6), { size: 1.6, color: GOLD, life: 0.25, fadeIn: 0.01 }); } } }); });
  }

  // ---------- tricks ----------
  // true: it is busy with one, or has just begun
  trick(e, target, to, dt) {
    if (e.act) { this.runAct(e, to, dt); return true; }
    if (!this.tricky || target !== this.host || e.ally > 0) return false;
    return (!!e.def.own && this.tryTrick(e, e.def.own, to, dt)) || (!!e.def.skill && this.tryTrick(e, e.def.skill, to, dt));
  }
  tryTrick(e, id, to, dt) {
    const K = SKILL[id], cds = e.skillCds ||= {}, used = e.used ||= {}; if (e.elite && K.once) return false;
    if (K.once) { e.first ??= Math.random() < K.once; if (!e.first) return false; }
    if (K.uses && (used[id] || 0) >= K.uses) return false;
    cds[id] = (cds[id] ?? (K.once ? 0 : K.cd * (K.soon ? rnd(0, 0.3) : K.wait ? rnd(0.3, 0.7) : rnd(0.1, 0.5)))) - dt; // (soon: most of them die young, and would never get to it)
    if (cds[id] > 0 || to.d < K.near || to.d > K.far || e.entering > 0 || e.round || K.turn && !this.mayStrike(e) || K.wait && (this.mayStrike(e) || !e.body.elR || !e.body.attached.armR) || !this.hostOpen() || this.host.stun > 0) return false;
    const last = this.lastTrick ||= {}, as = K.as || id; if (this.t < (last.any ?? 0) || this.t < (last[as] ?? 0)) return false; // one thing at a time, so it can be seen coming
    last.any = this.t + 0.8; last[as] = this.t + (K.alone || 0);
    cds[id] = K.cd * rnd(0.8, 1.3); used[id] = (used[id] || 0) + 1; e.act = { K, id, t: 0, done: false, x: this.host.pos.x }; e.first = false; if (K.wait) this.takeUp(e, e.act);
    this.warnBlow(e); at(e.pos.x); if (Math.random() < 0.6) SFX.voice?.(e.def.voice, 0.8);
    this['begin_' + id]?.(e, e.act, to); return true;
  }
  runAct(e, to, dt) {
    const A = e.act, K = A.K; A.t += dt; e.mode = 'act'; e.pose = A.t < K.hit ? K.a : K.b; e.rate = A.t < K.hit ? 8 : A.t < K.hit + 0.2 ? 30 : 5;
    this['run_' + A.id]?.(e, A, to, dt); if (e.act !== A) return;
    if (!A.done && A.t >= K.hit) { A.done = true; at(e.pos.x); A.K.wait ? this.hurl(e, A) : this['do_' + A.id]?.(e, A, to); }
    if (e.act === A && A.t >= K.t) this.endAct(e);
  }
  endAct(e) { const A = e.act; e.act = null; if (A.thing) { A.thing.removeFromParent(); A.thing = null; } e.attackCd = Math.max(e.attackCd, e.cd * 0.6); this['end_' + A.id]?.(e, A); }
  actDmg(e) { return e.dmg * e.act.K.dmg; }
  slam(e, x, k = 1) { groundShockFx(V(x, 0, LANE), k); addShake(0.35 * k); SFX.slam(); decal(x, LANE, 0.8); this.squash?.(x, 1.2); }

  // Those who wait for their turn throw what they have: a broken link of the Shackled's chain, a bone the Half-Eaten Monk has gnawed, a handful of
  // the Maggot Novice's own, a golden plate of the Gilded Saint. It is held up over the shoulder first, twice in a life, and a shield stops it
  takeUp(e, A) { const b = e.body, m = A.thing = thing(A.id); m.scale.setScalar(1.25); m.position.set(0, -0.1, 0.05); b.handR.add(m); sprite('star', this.muzzle(e), { size: 0.6, color: 0xffd0a0, life: 0.3 }); }
  hurl(e, A) {
    if (!A.thing) return; // (that arm is gone)
    const id = A.id, m = thing(id), from = this.muzzle(e), bug = e.dmg * 0.12; A.thing.removeFromParent(); A.thing = null; m.scale.setScalar(1.25); SFX.swing(0.8);
    this.lob(e, this.host, m, { from, v: 8.5, g: 11, dmg: this.actDmg(e), turn: id === 'plate' ? 16 : 11,
      trail: id === 'grubs' ? null : (p) => { if (Math.random() < 0.4) sprite('puff', p, { size: 0.16, color: id === 'plate' ? GOLD : STONE, add: id === 'plate', opacity: 0.35, life: 0.25 }); },
      land: (x, y, hit) => {
        at(x); const p = V(x, Math.max(0.15, y), 0.4);
        if (id === 'grubs') { SFX.squelch(0.8); blood(p, 6, V(0, 1, 0), 3, 0.6); for (let i = 0; i < 2; i++) this.addBug(p, V(rnd(-2, 2), rnd(1.5, 3), 0), { size: rnd(0.22, 0.3), life: 3.5, dmg: bug }); }
        else if (id === 'bone') { SFX.crunch(0.5); dustFx(p, 2, 0.6, 0xb7a67f); }
        else { SFX.clink(); if (hit) metalSparkFx(p, V(Math.sign(x - e.pos.x) || 1, 0.3, 0), 0.8); }
      } });
  }
  // the Two Deacons: they lift their arms and sing, and then four blows, one after the other, each a step further in
  do_litany(e, A) { A.next = A.t; A.n = 0; }
  run_litany(e, A, to, dt) {
    if (!A.done) { if (Math.random() < dt * 6) ring(e.center.add(V(0, 0.9, 0)), GOLD, 0.8, 0.35, false); return; }
    if (A.n < 4 && A.t >= A.next) { // (the pose first, the blow a moment later)
      if (to.d > 3.2) { A.n = 4; A.t = Math.max(A.t, A.K.t - 0.4); return; }
      const last = A.n === 3; A.side = A.n++ % 2; A.next = A.t + 0.3; at(e.pos.x); SFX.swing(1);
      this.later(0.1, () => { if (e.act !== A || flat(e.pos, this.host.pos) > 2.7) return; this.hurtHost(this.actDmg(e), e); this.knockHost(e, last ? 1 : 0.4); SFX.thud(last ? 0.8 : 0.4); if (last) SFX.bell(0.35); });
    }
    if (A.side != null) { e.pose = AMEN[A.side]; e.rate = 26; }
    if (A.n < 4 && to.d > 1.4) e.go(to.x, 0, 3 * dt);
  }
  // Netted: throws the net he drowned in
  do_net(e) {
    const m = part(netShape(), mat('cloth', 0x6e5f48), 0.25); SFX.swing(0.8);
    this.lob(e, this.host, m, { v: 9, g: 8, dmg: e.dmg * 0.4, turn: 5, trail: (p, dt) => m.scale.setScalar(Math.min(1, m.scale.x + dt * 1.3)), land: (x, y, hit) => {
      if (!hit || !this.hostOpen()) return; this.stunHost(1.1, 'NETTED'); SFX.squelch(0.6);
      const n = part(netShape(), mat('cloth', 0x6e5f48), 1); timed(n, 1.1, (ev) => { const c = this.host.center; n.position.set(c.x, c.y + 0.1, 0.55); n.rotation.set(-0.15, 0, 0.3); n.scale.set(0.8, 1.05, 1).multiplyScalar(ev.t > 0.95 ? 1 + (ev.t - 0.95) * 3 : 1); });
    } });
  }
  // the Drowned Preacher: one arm is longer than it looks
  do_lash(e, A, to) {
    SFX.swing(1.2); const rb = new Ribbon(16, 0.09, 0x4a3438, false), h = this.host, reach = Math.min(to.d + 0.3, A.K.far + 0.4), y = h.center.y;
    timed(null, 0.42, (ev) => { const k = Math.sin(Math.min(1, ev.t / 0.4) * Math.PI), a = this.muzzle(e, 0.5), pts = []; for (let i = 0; i < 16; i++) { const u = i / 15; pts.push(V(a.x + e.hx * reach * k * u, a.y + (y - a.y) * u + Math.sin(u * 7 - ev.t * 24) * 0.16 * u, 0.35)); } rb.set(pts, (u) => 1.25 - u); if (ev.t >= 0.4) rb.dispose(); });
    if (to.d < A.K.far + 0.4) { this.hurtHost(this.actDmg(e), e); if (this.hostOpen()) { h.pull = { x: h.pos.x - to.x * Math.min(0.9, to.d - 1.2), z: LANE, t: 0.25 }; h.attackT = -1; } SFX.squelch(0.8); }
  }
  // Anchor-Hand: the anchor comes down, and its chain drags the body in
  do_anchor(e, A, to) {
    const x = e.pos.x + to.x * Math.min(3, Math.max(1.6, to.d)); this.slam(e, x, 1.2);
    if (this.strikeAt(x, 1.3, this.actDmg(e), e) && this.hostOpen() && to.d > 2) {
      const h = this.host, rb = new Chain(); h.pull = { x: e.pos.x + to.x * 1.9, z: LANE, t: 0.5 }; h.attackT = -1; SFX.clink();
      timed(null, 0.5, (ev) => { const a = this.muzzle(e), pts = []; for (let i = 0; i < 12; i++) { const p = a.clone().lerp(h.center, i / 11); p.y -= Math.sin(i / 11 * Math.PI) * 0.15; pts.push(p); } rb.set(pts); if (ev.t >= 0.48) rb.dispose(); });
    }
  }
  // the Boatswain: a claw that holds on until a gift strikes him
  do_grip(e, A, to) {
    if (to.d > e.range * e.scale ** 0.5 + 0.9 || !this.hostOpen()) return this.endAct(e);
    A.held = true; this.hurtHost(e.dmg * 0.5, e); SFX.crunch(0.6); floatText(this.host.center.add(V(0, 1.3, 0)), 'HELD: STRIKE IT WITH A GIFT', 'red');
  }
  run_grip(e, A, to, dt) {
    if (!A.held) return; const h = this.host; if (h.dead || to.d > 3.4) return this.endAct(e);
    h.stun = Math.max(h.stun || 0, 0.12); h.attackT = -1;
    if ((A.bite = (A.bite ?? 0.55) - dt) <= 0) { A.bite = 0.55; this.hurtHost(this.actDmg(e), e, true); SFX.crunch(0.35); }
  }
  // the Gatekeeper: the gate, in the face
  do_bash(e, A, to) { if (to.d > 2.6) return; this.hurtHost(this.actDmg(e), e); this.knockHost(e, 1.3); SFX.thud(0.9); SFX.clink(); addShake(0.2); this.later(0.3, () => this.stunHost(0.45, 'STAGGERED')); }
  // Reliquary Beetle: head down, and straight through its own
  run_ram(e, A, to, dt) {
    if (A.t < A.K.hit) { if (Math.random() < dt * 14) dustFx(V(e.pos.x - to.x * 0.8, 0, LANE), 1, 1.2); return; }
    if (A.over) return; A.way ??= to.x; e.go(A.way, 0, e.speed * 5.5 * dt); // (straight on: whoever has blinked away behind it is missed)
    if (Math.random() < dt * 20) dustFx(e.pos, 1, 1.4);
    if (to.d < 1.7) { A.over = true; A.t = Math.max(A.t, A.K.t - 0.7); this.hurtHost(this.actDmg(e), e); this.knockHost(e, 1.8); addShake(0.4); SFX.crunch(0.9); SFX.thud(1); }
    else if (Math.abs(e.pos.x) > ARENA - 0.9 || A.way * to.x < 0 && to.d > 3) { A.over = true; this.endAct(e); e.stun = 1.3; floatText(e.center.add(V(0, 1.6, 0)), 'DAZED', 'green'); }
  }
  // Bell-Head: some of them come running with the cross off their own back
  begin_cross(e) { this.carryCross(e, true); SFX.clink(); }
  run_cross(e, A, to, dt) { // it pulls it free, runs, and only when it is there does the clock of the blow begin
    if (A.smash) return; A.t = 0; A.ran = (A.ran || 0) + dt; if (A.ran < 0.35) return;
    if (to.d < 1.9 || A.ran > 3.2) { A.smash = true; return; }
    e.go(to.x, 0, e.speed * 1.3 * dt); e.mode = 'walk';
  }
  do_cross(e, A, to) { this.slam(e, e.pos.x + to.x * 1.3, 0.8); if (to.d < 2.7) { this.hurtHost(this.actDmg(e), e); this.knockHost(e, 0.9); SFX.bell(0.5); this.later(0.3, () => this.stunHost(0.35)); } }
  end_cross(e) { this.carryCross(e, false); }
  carryCross(e, on) {
    const b = e.body, p = b.pivots?.cross; if (!p) return; const home = p.userData.home ||= { on: p.parent, at: p.position.clone(), turn: p.rotation.clone() };
    if (on && b.attached.armR) { b.handR.add(p); p.position.set(0, 0, 0); p.rotation.set(-Math.PI / 2 - 0.2, 0, 0); if (b.weapon) b.weapon.scale.setScalar(0.001); }
    else if (p.parent !== home.on && b.attached.armR && !e.dead) { home.on.add(p); p.position.copy(home.at); p.rotation.copy(home.turn); if (b.weapon) b.weapon.scale.setScalar(1); }
  }
  // the Unholy Templar: the ground splits in front of him
  do_quake(e, A, to) {
    this.slam(e, e.pos.x + to.x * 1.2, 1.2); const dmg = this.actDmg(e), x0 = e.pos.x + to.x * 1.2, way = to.x; let hit = false;
    for (let i = 0; i < 7; i++) this.later(i * 0.055, () => { const x = x0 + way * i * 0.62; dustFx(V(x, 0, LANE), 2, 1.1 + i * 0.05); floorFx('scorch', V(x, 0, rnd(-0.2, 0.3)), { size: 1.2, color: 0x120a08, add: false, life: 2.2, opacity: 0.7, grow: 0 }); sprite('streak', V(x, 0.5, 0.4), { w: 0.25, h: rnd(1, 1.7), color: 0xc0502a, life: 0.22, opacity: 0.6 }); if (!hit && this.strikeAt(x, 0.7, dmg, e)) { hit = true; this.stunHost(0.4); this.squash?.(x, 0.8); } });
  }
  // the Fallen Seraph: what is left of the wings still burns
  begin_feathers(e, A) { A.at = [0, 1, 2, 3, 4].map(i => this.host.pos.x + (i - 2) * 1.05 + rnd(-0.25, 0.25)); }
  do_feathers(e, A) {
    const dmg = this.actDmg(e); SFX.swing(0.7); for (const x of A.at) ring(V(x, 0.08, LANE), 0xc0502a, 0.8, 0.8);
    A.at.forEach((x, i) => this.later(0.45 + i * 0.12, () => { for (let k = 0; k < 4; k++) sprite('flame', V(x + rnd(-0.1, 0.1), 5 - k * 0.5, 0.3), { w: 0.35, h: 0.9, color: EMBER, life: 0.3, vel: V(0, -15, 0), opacity: 0.9 });
      this.later(0.28, () => { at(x); SFX.thud(0.4); sprite('burst', V(x, 0.4, 0.4), { size: 1.3, color: EMBER, life: 0.25, fadeIn: 0.01 }); this.strikeAt(x, 0.62, dmg, null); this.patch(x, { kind: 'coals', r: 0.35, secs: 1.4, dps: dmg * 0.3 }); }); }));
  }
  // the Stone Saint: no hurry, and nowhere to stand
  do_stomp(e, A, to) { this.slam(e, e.pos.x + to.x, 1.5); ring(V(e.pos.x, 0.1, LANE), STONE, 3, 0.4); if (this.strikeAt(e.pos.x, 3, this.actDmg(e), e)) this.stunHost(0.7, 'STAGGERED'); }

  // ---------- the second tricks (own): up close, by whoever's turn it is to strike ----------
  maw(e) { return e.body.attached.head ? e.body.head.getWorldPosition(V()).add(V(e.hx * 0.18, 0.08, 0.15)) : e.center; }
  // the Shackled: the ball on his chain goes round over his head, faster and faster, and then comes down
  begin_whirl(e, A) { A.ball = ironBall(); R.fx.add(A.ball); A.rope = new Chain(); }
  run_whirl(e, A, to, dt) {
    const hit = A.K.hit, drop = hit - 0.13, top = e.center.add(V(0, 1.15, 0)), p = A.ball.position, sp = (t) => 5 * t + 11 * t * t;
    const round = (t) => V(top.x + Math.cos(sp(t)) * 1.05 * e.hx, top.y + Math.sin(sp(t)) * 0.12, LANE + Math.sin(sp(t)) * 0.65);
    if (A.t < drop) { p.copy(round(A.t)); const n = Math.floor(sp(A.t) / 6.283); if (n !== A.n) { A.n = n; SFX.swing(0.6 + n * 0.15); } A.x = e.pos.x + to.x * clamp(to.d, 1.3, 2.3); if (Math.random() < dt * 40) sprite('puff', p, { size: 0.25, color: STONE, add: false, opacity: 0.3, life: 0.2, grow: 0.5 }); }
    else if (A.t < hit) p.lerpVectors(round(drop), V(A.x, 0.2, LANE + 0.1), (A.t - drop) / 0.13);
    else if (A.t > hit + 0.3) p.lerp(this.muzzle(e, 0.3).setY(0.4), Math.min(1, dt * 7));
    A.ball.rotation.z += dt * 9; const h = this.muzzle(e, 0.35), pts = []; for (let i = 0; i < 12; i++) { const q = h.clone().lerp(p, i / 11); q.y -= Math.sin(i / 11 * Math.PI) * 0.06; pts.push(q); } A.rope.set(pts);
  }
  do_whirl(e, A) { this.slam(e, A.x, 0.8); dustFx(V(A.x, 0, LANE), 4, 1.3); if (this.strikeAt(A.x, 1, this.actDmg(e), e)) { this.knockHost(e, 0.6); this.slowHost(1.2); } }
  end_whirl(e, A) { A.ball?.removeFromParent(); A.rope?.dispose(); }
  // the Maggot Novice: everything that lives in it, out of the mouth
  begin_spew() { SFX.squelch(0.8); }
  run_spew(e, A, to, dt) {
    if (!A.done) { if (Math.random() < dt * 14) sprite('puff', this.maw(e), { size: 0.2, color: BILE, add: false, opacity: 0.5, life: 0.3, vel: V(0, -0.8, 0) }); return; }
    if (A.t > A.K.hit + 0.6 || (A.next = (A.next ?? 0) - dt) > 0) return; A.next = 0.075; A.n = (A.n || 0) + 1; if (A.n % 2) SFX.squelch(0.5);
    const from = this.maw(e), to2 = V(from.x + e.hx * rnd(0.9, 2.5), rnd(0.1, 1), LANE), grub = A.n % 2 === 0, m = grub ? part(BALL, mat('dull', 0xd8c8a4), 1) : part(BALL, mat('dull', BILE), rnd(0.06, 0.1)); if (grub) m.scale.set(0.045, 0.1, 0.045);
    for (let i = 0; i < 2; i++) sprite('splat', from, { size: rnd(0.2, 0.4), color: i ? BILE : 0x8a6a30, add: false, opacity: 0.75, life: 0.35, grow: 1, vel: V(e.hx * rnd(3, 6), rnd(-1.5, 0.6), 0), gravity: 7 });
    const bug = A.n === 4; this.lob(e, this.host, m, { from, to: to2, v: 7, g: 9, dmg: this.actDmg(e), turn: 9, land: (x) => { sprite('splat', V(x, 0.2, 0.3), { size: rnd(0.3, 0.5), color: BILE, add: false, opacity: 0.7, life: 0.4 }); if (bug) { this.patch(x, { kind: 'bile', r: 0.9, secs: 2.6, dps: e.dmg * 0.25, slow: 0.5 }); floorFx('splat', V(x, 0, 0.2), { size: 2, color: BILE, add: false, life: 3, opacity: 0.8 }); this.addBug(V(x, 0.2, LANE), V(rnd(-1, 1), 2, 0), { size: 0.26, life: 3, dmg: e.dmg * 0.1 }); } } });
  }
  // the Half-Eaten Monk: a leap at the throat, and three bites that make him whole again. A gift tears him off
  run_gnaw(e, A, to, dt) {
    if (A.t < A.K.hit) return;
    if (!A.held) { // the leap
      if (A.t > A.K.hit + 0.45) return this.endAct(e);
      e.pose = HOLD; e.go(to.x, 0, Math.min(Math.max(0, to.d - 0.75), 9 * dt)); if (to.d > 1.15) return;
      A.held = true; A.bites = 0; A.next = 0.12; SFX.thud(0.4); floatText(this.host.center.add(V(0, 1.2, 0)), 'IT BITES', 'red'); return;
    }
    if (this.host.dead || to.d > 1.9) return this.endAct(e);
    e.pose = A.next > 0.24 ? TEAR : GNAW; e.rate = 22; if (to.d > 0.95) e.go(to.x, 0, 2 * dt);
    if ((A.next -= dt) > 0) return; if (A.bites++ >= 3) return this.endAct(e);
    A.next = 0.42; this.hurtHost(this.actDmg(e), e); SFX.crunch(0.45); SFX.squelch(0.6); blood(this.host.center.add(V(0, 0.35, 0.3)), 9, V(-e.hx, 0.5, 0), 4, 0.8);
    const n = Math.min(e.hpMax - e.hp, e.dmg * 0.8); if (n > 0.5) { e.hp += n; floatText(e.center.add(V(0, 0.9, 0)), '+' + Math.max(1, Math.round(n)), 'red'); }
  }
  // the Gilded Saint: his halo burns, and whoever looks at it sees nothing else
  run_glory(e, A, to, dt) { if (A.done || Math.random() > dt * 26) return; const a = rnd(0, 6.28), c = this.maw(e).add(V(-e.hx * 0.25, 0.15, 0)); sprite('glow', V(c.x + Math.cos(a) * 1.1, c.y + Math.sin(a) * 1.1, 0.2), { size: 0.3 + A.t * 0.4, color: GOLD, life: 0.3, opacity: 0.8, vel: V(-Math.cos(a) * 3.4, -Math.sin(a) * 3.4, 0) }); }
  do_glory(e) {
    const c = this.maw(e); SFX.bell(0.3); SFX.clink(); sprite('flash', c, { size: 2.2, color: 0xffe6a8, life: 0.14, fadeIn: 0.01 }); sprite('burst', c, { size: 2.6, opacity: 0.7, color: GOLD, life: 0.4, grow: 0.6, fadeIn: 0.01 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2; line(c, c.clone().add(V(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0)), i % 2 ? GOLD : 0xfff4d0, 0.05, 0.25); } ring(V(e.pos.x, 0.08, LANE), GOLD, 2.6, 0.4);
    if (this.strikeAt(e.pos.x, 2.5, this.actDmg(e), e)) { this.host.body.setFlash(1, 0xfff0c0); this.stunHost(0.7, 'BLINDED'); }
  }
  // the Helmsman: his own wheel is chained to his arm, but the ghost of his drowned ship's rolls out over the ground and comes home. Strike him down in between, and it is gone
  begin_wheel(e) { ring(V(e.pos.x, 0.08, LANE), COLD, 1.2, 0.5); }
  do_wheel(e, A, to) { A.way = to.x; A.far = clamp(to.d + 1.8, 3.2, 6.5); A.wheel = shipWheel(); R.fx.add(A.wheel); A.x0 = e.pos.x; SFX.swing(1); SFX.clink(); }
  run_wheel(e, A, to, dt) {
    if (!A.wheel) return; const u = (A.t - A.K.hit) / 1.5; if (u >= 1) { this.endAct(e); return; }
    const out = Math.sin(Math.min(1, u) * Math.PI), x = clamp(A.x0 + A.way * (0.6 + A.far * out), -ARENA, ARENA), dx = x - (A.px ?? x), back = u > 0.5; A.px = x; // (out, slower and slower, and home again)
    A.wheel.position.set(x, 0.62, LANE + 0.25); A.wheel.rotation.z -= dx / 0.6; if (Math.random() < dt * 30) sprite('glow', V(x + rnd(-0.3, 0.3), rnd(0.1, 1), LANE + 0.2), { size: rnd(0.3, 0.6), color: COLD, life: 0.35, opacity: 0.4, vel: V(0, 0.5, 0) }); if (Math.random() < dt * 9) dustFx(V(x, 0, LANE), 1, 0.7); if (A.back !== back) { A.back = back; A.struck = false; if (back) SFX.swing(0.7); }
    if (!A.struck && Math.abs(x - this.host.pos.x) < 0.65) { A.struck = true; at(x); this.hurtHost(this.actDmg(e), e); SFX.thud(0.7); SFX.crunch(0.4); if (this.hostOpen()) { const h = this.host; h.attackT = -1; h.pull = { x: clamp(h.pos.x + Math.sign(dx || A.way) * 0.7, -ARENA + 0.6, ARENA - 0.6), z: LANE, t: 0.22 }; } }
  }
  end_wheel(e, A) { if (A.wheel && (A.t - A.K.hit) / 1.5 < 0.95) sprite('burst', A.wheel.position, { size: 1.6, color: COLD, life: 0.3, fadeIn: 0.01 }); A.wheel?.removeFromParent(); }
  // the Praying Mantis: both blades wide open, one step in, and shut
  run_scissor(e, A, to, dt) { if (!A.done && A.t > 0.3 && to.d > 1.35) e.go(to.x, 0, 4.2 * dt); if (!A.done && !A.glint && A.t > 0.3) { A.glint = true; for (const s of [-1, 1]) sprite('star', e.center.add(V(e.hx * 0.3, 0.5, s * 0.5)), { size: 0.7, color: 0xffe0c0, life: 0.25 }); SFX.sever?.(); } }
  do_scissor(e, A, to) {
    const c = V(e.pos.x + to.x * Math.min(to.d, 1.6), this.host.center.y + 0.15, 0.7); SFX.swing(1.2); for (const s of [1, -1]) line(V(c.x - 0.8, c.y - 0.75 * s, c.z), V(c.x + 0.8, c.y + 0.75 * s, c.z), 0xffe6d0, 0.09, 0.2);
    if (to.d < 2.1) { this.hurtHost(this.actDmg(e), e); SFX.crunch(0.7); blood(this.host.center, 16, V(to.x, 0.6, 0), 6, 1); this.host.body.recoil?.(to.x, 0.9); }
  }
  // the Bell-Head: both fists on his own bell
  do_toll(e) {
    const c = this.maw(e); SFX.bell(0.7); addShake(0.15); for (let i = 0; i < 3; i++) this.later(i * 0.1, () => ring(c, GOLD, 2.3, 0.4, false));
    if (this.strikeAt(e.pos.x, 2.4, this.actDmg(e), e)) this.stunHost(0.55, 'DEAFENED');
  }

  // ---------- what is always so ----------
  // a blow on its way to a foe: what gets through its shield, its shell, its gilding or its stone
  turnBlow(e, dmg, o) {
    const d = e.def, blade = o.cause === 'melee' && o.source !== 'enemy' || o.source === 'thrall'; if (!d) return dmg;
    if (e.act?.held && o.source === 'spell') { this.endAct(e); e.stun = Math.max(e.stun || 0, 0.8); this.host.stun = 0; floatText(e.center.add(V(0, 1.4, 0)), 'IT LETS GO', 'green'); }
    const glance = (text, c) => { metalSparkFx(e.center.clone().add(V(-(o.dir?.x || 1) * 0.4, 0.2, 0.7)), o.dir || V(1, 0, 0), 0.7); if (this.t - (e.turnMsg ?? -9) > 1.2) { floatText(e.center.add(V(0, e.scale * 0.8, 0)), text, c || 'grey'); e.turnMsg = this.t; SFX.clink(); } };
    if (d.stone) {
      if (blade) dmg *= 0.65; else if (o.cause === 'impact' || o.cause === 'crash') { dmg *= 1.6; dustFx(e.center, 5, 1, STONE); if (dmg > 12) floatText(e.center.add(V(0, e.scale, 0)), 'CRACKED', 'green'); }
      dustFx(V(e.pos.x, 0, LANE), 1, 0.7, STONE);
    }
    const round = o.source === 'host' && this.eff.sunder; // the Flail goes round plates, shells and shields
    if (d.trait === 'gilt' && blade && !e.gilt && !round) { e.gilt = true; glance('GILDED'); sprite('burst', e.center.add(V(0, 0.3, 0.6)), { size: 1.4, color: GOLD, life: 0.25, fadeIn: 0.01 }); return dmg * 0.1; }
    if (blade && !round && !(e.down > 0) && !(e.stun > 0) && !e.airborne && Math.sign(o.dir?.x || 0) === -e.facing) {
      if (d.shell) { glance('SHELL'); return dmg * 0.3; }
      if (d.guard && Math.random() < d.guard) { glance('BLOCKED'); return dmg * 0.15; }
    }
    return dmg;
  }
  // its plain blow has landed on the body
  foeBlow(e) {
    const d = e.def; if (!d || e.boss) return;
    BLOW_SOUND[d.blow]?.(); if (!this.tricky) return;
    if (d.trait === 'tangle' && Math.random() < 0.4) this.slowHost(1.3); // its chain catches the legs
    else if (d.trait === 'feed' && e.hp < e.hpMax) { const n = Math.min(e.hpMax - e.hp, e.dmg * 1.2); e.hp += n; blood(this.host.center, 6, V(-e.hx, 0.4, 0), 4, 0.7); floatText(e.center.add(V(0, 0.9, 0)), '+' + Math.max(1, Math.round(n)), 'red'); SFX.chomp?.(); }
    else if (d.skill === 'feathers' && Math.random() < 0.4) this.knockHost(e, 0.9); // the whole wing
    if (d.trait === 'twice') this.later(0.24, () => { if (!e.dead && !(e.stun > 0) && !e.grabbed && !e.airborne && flat(e.pos, this.host.pos) < e.range + 1.2) { at(e.pos.x); SFX.hit(false); this.hurtHost(e.dmg * 0.6, e); } }); // and the other one
    if (d.dive && e.swoop) { this.slam(e, e.pos.x, 0.8); dustFx(e.pos, 4, 1.2, STONE); e.swoop = false; e.swoopT = 5; e.stun = 1.5; floatText(e.center.add(V(0, 1.2, 0)), 'GROUNDED', 'green'); } // it came down harder than it meant to
  }
  // it has been hurt and lives
  foeHurt(e) {
    if (e.def?.trait === 'twice' && !e.mad && e.hp < e.hpMax * 0.5) { e.mad = true; e.cd *= 0.7; e.speed *= 1.35; floatText(e.center.add(V(0, 1.5, 0)), 'FRENZY', 'red'); }
  }
  foeDies(e, cause) {
    if (e.act) this.endAct(e);
    if (e.def?.trait === 'burst' && this.tricky && cause !== 'smite' && cause !== 'boil' && !this.host.dead) for (let i = 0; i < 3; i++) this.addBug(e.center, V(rnd(-3, 3), rnd(2, 4), rnd(-1, 1)), { size: rnd(0.24, 0.32), life: 4.5, dmg: e.dmg * 0.12 });
  }
  // the first of a kind this run: its name, those who come together in one line
  nameFoe(type) {
    const r = this.game.run; if (this.noFoeIntro || !r || r.tutorial || this.game.ui.app?.battle !== this || r.metFoes?.[type]) return;
    const B = this.bossActor?.boss; if (B?.id === 'motherHooks' && (B.turn || B.second)) return; // (no names while the Mother has changed: they are told in a later job)
    r.metFoes = { ...r.metFoes, [type]: true }; const L = this.newNames ||= []; L.push(type); if (L.length > 1) return;
    const tell = () => { const now = L.slice(0, 2); if (this.result || !now.length) return; this.game.ui.waveText((now.length > 1 ? 'NEW FOES: ' : 'NEW FOE: ') + now.map(k => ENEMIES[k].name).join(', ')); this.later(2.4, () => { L.splice(0, now.length); if (L.length) tell(); }); };
    this.later(1.3, tell);
  }
}
