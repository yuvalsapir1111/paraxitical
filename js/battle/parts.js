// PARAXITICAL — the pieces a battle is made of: Actor (anyone on the field), PropBody (kegs, rocks), Ribbon (glowing
// tendrils and chains), and small shared helpers.
import * as THREE from 'three';
import { R, toon, inked } from '../engine/render.js';
import { LOOK25 } from '../sculpt/flag.js';
import { propMesh } from '../sculpt/dress25.js';
import { claimGlows, claimDisc } from '../engine/swarm.js';
import { dropStreak } from './motion.js';
export const hasRelic = (run, k) => !!run.relics?.includes(k);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// the field is one straight line (December 24, Omer): x runs left to right, and nobody steps into or out of the screen.
// LANE is where that line lies on the floor of the relic box (z runs from the back wall toward the camera); every fighter,
// thrown body, stone and spell is on it. Only the classic look still has a strip of depth, from BACK to FRONT.
export const LANE = 0, ARENA = LOOK25 ? 14 : 18.2, BACK = LOOK25 ? LANE : -2, FRONT = LOOK25 ? LANE : 2;
// how far apart two things stand on the floor, whichever way
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// the unit direction on the floor from a to b (its own heading when they stand on one spot)
export const toward = (a, b, out = {}) => { const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z); out.x = l > 1e-4 ? x / l : 1; out.z = l > 1e-4 ? z / l : 0; out.d = l; return out; };
const _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _Z = new THREE.Vector3(0, 0, 1);
// ---------- Glowing ribbon (telekinesis tendrils, chains) ----------
export class Ribbon {
  constructor(n = 24, width = 0.08, color = 0x8cff9c, additive = true) {
    this.n = n; this.width = width;
    const pos = new Float32Array(n * 2 * 3);
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }));
    this.mesh.frustumCulled = false;
    R.fx.add(this.mesh);
  }
  set(points, widthFn) {
    const p = this.mesh.geometry.attributes.position.array;
    for (let i = 0; i < this.n; i++) {
      const a = points[i], b = points[Math.min(this.n - 1, i + 1)], c = points[Math.max(0, i - 1)];
      let dx = b.x - c.x, dy = b.y - c.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = this.width * (widthFn ? widthFn(i / (this.n - 1)) : 1);
      p[i * 6] = a.x - dy * w; p[i * 6 + 1] = a.y + dx * w; p[i * 6 + 2] = a.z;
      p[i * 6 + 3] = a.x + dy * w; p[i * 6 + 4] = a.y - dx * w; p[i * 6 + 5] = a.z;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
  dispose() { this.mesh.parent?.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

// ---------- Actor ----------
let ACTOR_ID = 1;
export class Actor {
  constructor(body, opts) {
    this.id = ACTOR_ID++;
    this.body = body;
    this.pos = V(opts.x ?? 0, 0, opts.z ?? 0);
    this.vel = V();
    this.hx = 1; this.hz = 0; this.facing = opts.facing ?? -1; // the way it looks: a direction on the floor (look), and its left or right (facing)
    this.team = opts.team;           // 'host' | 'enemy'
    this.kind = opts.kind;           // enemy type id, 'host' or boss id
    this.def = opts.def;
    this.hpMax = this.hp = opts.hp;
    this.dmg = opts.dmg; this.speed = opts.speed; this.range = opts.range; this.cd = opts.cd;
    this.weight = opts.weight;       // light | heavy | colossal
    this.armor = opts.armor || 0;
    this.scale = body.scale;
    body.inBattle = true;           // its blade leaves a streak (js/battle/motion.js)
    this.mode = 'walk'; this.modeT = 0;
    this.attackT = -1; this.attackCd = Math.random() * 0.8;
    this.stun = 0; this.down = 0;
    this.airborne = false; this.grabbed = false;
    this.dead = false; this.corpse = false; this.corpseT = 0;
    this.ally = 0;                  // puppet timer
    this.boil = 0;
    this.fall = 0;
    this.spin = 0;
    this.lastHit = 0;
    this.slide = 0; this.slideV = 0; // a blow shoves the picture of the body, never its place: it slides back
    this.rendCount = 0;
    R.actors.add(body.root);
    R.actors.add(body.shadow);
    claimGlows(body.root);
    if (body.shadow.geometry.parameters?.radius) claimDisc(body.shadow, body.shadow.geometry.parameters.radius);
    this.sync();
  }
  get facing() { return this._f; }
  set facing(v) { this._f = v; if (v && Math.sign(this.hx) !== v) { this.hx = v; this.hz = 0; } }
  // turn to look along a direction on the floor
  look(x, z) { const l = Math.hypot(x, z); if (l < 1e-4) return; this.hx = x / l; this.hz = z / l; if (Math.abs(this.hx) > 0.05) this._f = Math.sign(this.hx); }
  // walk along the floor, kept inside the field
  go(x, z, step) { this.pos.x += x * step; this.pos.z += z * step; if (!(this.entering > 0)) this.keepIn(); }
  keepIn(m = 0.5) { this.pos.x = clamp(this.pos.x, -ARENA + m, ARENA - m); this.pos.z = clamp(this.pos.z, BACK, FRONT); }
  get center() { return V(this.pos.x, this.pos.y + 1.05 * this.scale, this.pos.z); }
  get light() { return this.weight === 'light'; }
  grabbable() {
    if (this.weight === 'colossal') return false;
    if (this.dead) return this.corpse;
    // a heavy foe must be off its feet: pinned by Ground, knocked down, or in the air. Wounds and a daze are not enough (December 25,
    // Omer: it used to be liftable under 35% health or while stunned, so a few bodies hurled into it made it look like Hurl lifts heavies)
    if (this.weight === 'heavy') return this.pinT > 0 || this.down > 0 || this.airborne;
    return true;
  }
  // struck along the line of the fight. `from`: it has just been moved by that much, and is seen sliding there
  shove(v, from = 0) { this.slideV += v; this.slide -= from; }
  settle(dt) {
    if (!this.slide && !this.slideV) return;
    const h = Math.min(dt, 0.034); this.slideV += (-this.slide * 130 - this.slideV * 19) * h; this.slide = clamp(this.slide + this.slideV * h, -0.9, 0.9);
    if (Math.abs(this.slide) < 0.002 && Math.abs(this.slideV) < 0.02) this.slide = this.slideV = 0;
  }
  sync() {
    const r = this.body.root, rag = this.body.rag;
    if (rag) { rag.shade(this.body.shadow, this.scale); return; } // it lies where it fell (js/battle/ragdoll.js)
    r.position.copy(this.pos);
    r.position.x += this.slide;
    r.position.z += this.body.zOff || 0;
    // a body falls straight back from the way it looks; one flung through the air tumbles on top of that
    r.quaternion.setFromAxisAngle(_ax.set(-this.hz, 0, this.hx), this.fall * 1.5);
    if (this.spin) r.quaternion.premultiply(_q.setFromAxisAngle(_Z, this.spin));
    if (this.fall > 0) r.position.y += this.fall * 0.22 * this.scale;
    const sh = this.body.shadow;
    sh.position.set(this.pos.x + this.slide, 0.03, this.pos.z + (this.body.zOff || 0));
    const k = clamp(1 - this.pos.y / 8, 0.25, 1);
    sh.scale.setScalar(k * this.scale * (1 + this.fall * 0.8));
    sh.material.opacity = 0.35 * k;
  }
  remove() {
    this.body.rag?.dispose(); dropStreak(this.body); this.soul?.drop();
    this.body.root.parent?.remove(this.body.root);
    this.body.shadow.parent?.remove(this.body.shadow);
  }
}


// ---------- Arena objects: things the worm can lift and throw ----------
// one lying on the ground is drawn a step behind the line, so the fighters walk past it and never through it
export const PROP_REST = -1.15;
export class PropBody {
  constructor(kind) {
    this.kind = kind; this.scale = 0.65; this.attached = {}; this.zOff = LOOK25 ? PROP_REST : 1.1;
    this.root = new THREE.Group();
    let mesh;
    if (LOOK25) { // the sculpted keg and boulders, centred so they tumble about their middle when thrown
      const k = kind === 'keg' ? 'keg' : 'rock' + Math.floor(Math.random() * 4);
      mesh = new THREE.Group();
      const m = propMesh(k); mesh.add(m);
      if (kind === 'keg') {
        m.scale.setScalar(2.0); m.position.y = -0.68; mesh.position.y = 0.68;
        // the red band glows: it will go off
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 6, 28), new THREE.MeshBasicMaterial({ color: 0x8a2a0e, transparent: true, opacity: 0.7, depthWrite: false }));
        band.rotation.x = Math.PI / 2; band.position.y = 0.0; mesh.add(band);
      } else {
        m.scale.setScalar(0.85); m.position.y = -0.32; mesh.position.y = 0.4; mesh.rotation.y = Math.random() * 6;
      }
    } else if (kind === 'keg') {
      mesh = inked(new THREE.CylinderGeometry(0.62, 0.55, 1.35, 14), toon(0x6a3a1a));
      for (const y of [-0.42, 0.42]) { const b2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 20), toon(0x2a2a2a)); b2.rotation.x = Math.PI / 2; b2.position.y = y; mesh.add(b2); }
      const skull = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), toon(0xffd27a, { emissive: 0xff7a1a, emissiveIntensity: 1.2 })); skull.position.set(0, 0.05, 0.63); mesh.add(skull);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.07, 6, 20), toon(0xc0301a, { emissive: 0xff3010, emissiveIntensity: 1.4 }));
      band.rotation.x = Math.PI / 2; mesh.add(band);
      mesh.position.y = 0.68;
    } else {
      mesh = inked(new THREE.DodecahedronGeometry(0.7, 0), toon(0x6a6a60, { emissive: 0x1a3a22, emissiveIntensity: 0.6 }));
      mesh.position.y = 0.62; mesh.rotation.set(Math.random(), Math.random(), 0);
    }
    this.mesh = mesh; this.root.add(mesh);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
  }
  animate() {} setFlash() {} setHeat() {} nextLimb() { return null; } sever() { return false; } splitTorso() { return false; } explode() {}
}
