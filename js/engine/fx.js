// PARAXITICAL — gore and spell effects: blood, ground splats, gibs, organs, rings, lines, spikes.
import * as THREE from 'three';
import { R, toon, inked, worldToScreen, addShake } from './render.js';
import { TUNE } from '../game/data.js';
import { GFX } from './gfx.js';
import { LOOK25 } from '../sculpt/flag.js';
import { castGlint } from './spellfx/kit.js';
import { throwTrail, throwHit } from './spellfx/grasp.js';
import { bloodDrop } from './spellfx/leech.js';
import { skullBurst } from './spellfx/boil.js';
import { gate, shadowBurst } from './spellfx/blink.js';
import { initFlesh, clearFlesh, updateFlesh, dropGeo, dropMat, strings, meat, boneBurst } from './flesh.js';

const MAX_BLOOD = 2400, MAX_DECALS = 900, MAX_GIBS = 160;
export const FX = {
  blood: null, bloodData: null, bloodCount: 0, bloodNext: 0,
  decals: null, decalNext: 0,
  gibs: [], rings: [], lines: [], spikes: [], texts: [], timed: [], sprites: [],
  bloodColor: new THREE.Color(0x7a0f12),
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();

export function initFX() {
  const bg = LOOK25 ? dropGeo() : new THREE.IcosahedronGeometry(0.07, 0);
  const bm = LOOK25 ? dropMat() : new THREE.MeshBasicMaterial({ color: 0x8e1b1b, fog: true });
  FX.blood = new THREE.InstancedMesh(bg, bm, MAX_BLOOD);
  FX.blood.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  FX.blood.frustumCulled = false;
  FX.bloodData = new Float32Array(MAX_BLOOD * 8); // x y z vx vy vz life size
  FX.blood.count = 0; FX.blood.visible = false; // only the drops in the air are drawn (updateBlood)
  R.fx.add(FX.blood);

  // ground blood: 16 splat shapes (Kenney Splat Pack, CC0), one instanced mesh per shape, tinted per stain
  FX.splatTex = new THREE.TextureLoader().load('assets/vfx/kenney-splats.webp');
  FX.splatTex.colorSpace = THREE.SRGBColorSpace;
  const dm = new THREE.MeshBasicMaterial({ map: FX.splatTex, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: true, depthWrite: false, opacity: 0.94 });
  FX.decalGeos = []; FX.decalMeshes = [];
  const per = Math.ceil(MAX_DECALS / 16);
  for (let k = 0; k < 16; k++) {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, ((k % 4) + uv.getX(j)) / 4, (3 - Math.floor(k / 4) + uv.getY(j)) / 4);
    FX.decalGeos.push(g);
    const im = new THREE.InstancedMesh(g, dm, per);
    im.frustumCulled = false; im.userData.next = 0; im.userData.cap = per;
    im.setColorAt(0, FX.bloodColor); im.count = 0; im.visible = false; // counts the stains on the ground (decal)
    R.fx.add(im); FX.decalMeshes.push(im);
  }
  FX.poolMat = new THREE.MeshBasicMaterial({ map: FX.splatTex, color: LOOK25 ? 0x160302 : 0x6a0a0e, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, transparent: true, depthWrite: false, opacity: 0.9 });
  FX.pools = [];
  if (LOOK25) initFlesh();
  initSprites();
}

export function clearFX() {
  for (let i = 0; i < MAX_BLOOD; i++) FX.bloodData[i * 8 + 6] = 0;
  for (const im of FX.decalMeshes) { im.count = im.userData.next = 0; im.visible = false; }
  for (const p of FX.pools) p.obj.parent?.remove(p.obj);
  FX.pools.length = 0;
  FX.blood.count = 0; FX.blood.visible = false;
  for (const g of FX.gibs) g.obj.parent?.remove(g.obj);
  FX.gibs.length = 0;
  for (const r of FX.rings) { r.obj.parent?.remove(r.obj); RING_POOL.push(r.obj); }
  for (const l of FX.lines) { l.obj.parent?.remove(l.obj); LINE_POOL.push(l.obj); }
  for (const arr of [FX.rings, FX.lines, FX.spikes, FX.timed]) { for (const r of arr) { r.obj?.parent?.remove(r.obj); r.off?.(); } arr.length = 0; }
  for (const t of FX.texts) dropText(t.el);
  FX.texts.length = 0;
  for (const sp of FX.sprites) { sp.obj.parent?.remove(sp.obj); SPRITE_POOL[sp.obj.userData.atlas].push(sp.obj); }
  FX.sprites.length = 0;
  if (!SPRITE_CLASSIC) flushSprites();
  clearFloors();
  if (LOOK25) clearFlesh();
}

// ---------- Blood ----------
export function blood(pos, n, dir = null, speed = 6, spread = 1) {
  n = Math.round(n * TUNE.gore * GFX.fxMul); // Low graphics: fewer drops
  if (LOOK25) strings(pos, n, dir, speed, spread);
  const d = FX.bloodData;
  for (let k = 0; k < n; k++) {
    const i = FX.bloodNext; FX.bloodNext = (FX.bloodNext + 1) % MAX_BLOOD;
    const o = i * 8;
    d[o] = pos.x + (Math.random() - 0.5) * 0.2; d[o + 1] = pos.y + (Math.random() - 0.5) * 0.2; d[o + 2] = pos.z + (Math.random() - 0.5) * 0.2;
    const sp = speed * (0.4 + Math.random() * 0.8);
    let vx = (Math.random() - 0.5) * 2 * spread, vy = Math.random() * 1.2 + 0.2, vz = (Math.random() - 0.5) * spread;
    if (dir) { vx += dir.x * 1.6; vy += dir.y * 1.6; vz += (dir.z || 0); }
    const len = Math.hypot(vx, vy, vz) || 1;
    d[o + 3] = vx / len * sp; d[o + 4] = vy / len * sp; d[o + 5] = vz / len * sp;
    d[o + 6] = 2.5;
    d[o + 7] = 0.6 + Math.random() * 1.4;
  }
}
// the film's blood is old and brown: it lies in the dirt like a stain, not like paint
const DECAL_REDS = (LOOK25 ? [0x3c0b08, 0x340907, 0x480e0a, 0x2a0706, 0x40100b] : [0x7a0c10, 0x5e080c, 0x8e1418, 0x4a0609, 0x6a0a0e]).map(c => new THREE.Color(c));
export function decal(x, z, size = 1) {
  if (TUNE.gore <= 0) return;
  const im = FX.decalMeshes[Math.floor(Math.random() * 16)];
  const i = im.userData.next; im.userData.next = (i + 1) % im.userData.cap;
  im.count = Math.max(im.count, i + 1); im.visible = true;
  _e.set(0, Math.random() * 6.28, 0); _q.setFromEuler(_e);
  const sx = size * (0.6 + Math.random() * 0.8);
  _s.set(sx * (1 + Math.random() * 0.6), 1, sx * 1.2);
  _p.set(x, 0.045 + Math.random() * 0.01, Math.max(-5, Math.min(4.8, z)));
  _m.compose(_p, _q, _s);
  im.setMatrixAt(i, _m); im.setColorAt(i, DECAL_REDS[Math.floor(Math.random() * DECAL_REDS.length)]);
  im.instanceMatrix.addUpdateRange(i * 16, 16); im.instanceMatrix.needsUpdate = true; // this stain only
  im.instanceColor.addUpdateRange(i * 3, 3); im.instanceColor.needsUpdate = true;
}

function updateBlood(dt) {
  const d = FX.bloodData; let n = 0; // the live drops, packed together
  for (let i = 0; i < MAX_BLOOD; i++) {
    const o = i * 8;
    if (d[o + 6] <= 0) continue;
    d[o + 6] -= dt;
    d[o + 4] -= 22 * dt;
    d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
    if (d[o + 1] < 0.04) {
      if (Math.random() < 0.35) decal(d[o], d[o + 2], 0.12 + d[o + 7] * 0.12);
      d[o + 6] = 0;
    }
    if (d[o + 6] <= 0) continue;
    const s = d[o + 7];
    _p.set(d[o], d[o + 1], d[o + 2]);
    // stretch along velocity for a liquid streak look
    const vl = Math.hypot(d[o + 3], d[o + 4]);
    _e.set(0, 0, Math.atan2(d[o + 4], d[o + 3]));
    _q.setFromEuler(_e);
    _s.set(s * (1 + Math.min(2.5, vl * 0.12)), s, s);
    _m.compose(_p, _q, _s);
    FX.blood.setMatrixAt(n++, _m);
  }
  FX.blood.count = n; FX.blood.visible = n > 0;
  if (n) { const a = FX.blood.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, n * 16); a.needsUpdate = true; }
}

// ---------- Gibs (detached parts and organs) ----------
export function addGib(obj, vel, ang, radius = 0.2, bleed = 1.2) {
  if (obj.parent !== R.fx) R.fx.attach(obj);
  FX.gibs.push({ obj, vel: vel.clone(), ang: ang.clone(), radius, bleed, life: 0, rest: 0, bounced: 0 });
  while (FX.gibs.length > (GFX.low ? 50 : GFX.mid ? MAX_GIBS * 0.65 : MAX_GIBS)) {
    const g = FX.gibs.shift();
    g.obj.parent?.remove(g.obj);
  }
}

const ORG = {};
function organAssets() {
  if (ORG.geos) return ORG;
  ORG.geos = [
    new THREE.CapsuleGeometry(0.07, 0.35, 3, 6),
    new THREE.IcosahedronGeometry(0.12, 0),
    new THREE.CapsuleGeometry(0.06, 0.22, 3, 6),
    new THREE.SphereGeometry(0.1, 6, 5),
  ];
  ORG.mats = (LOOK25 ? [0x5e2228, 0x3e0c0f, 0x6e4038, 0x2c090b] : [0xb5566a, 0x6e1018, 0xc98a8a, 0x4a0d12]).map((c, i) => toon(c, { rimStr: i < 3 ? 0.3 : 0.2 }));
  return ORG;
}
// The sausages (shapes 0 and 2) stay in every body whatever else is made to look real: they are the joke (December 26, Ofek).
// `only`: just the sausages
export function organs(pos, n, dir = null, speed = 8, only = false) {
  n = Math.round(n * Math.min(2, TUNE.gore));
  const A = organAssets();
  for (let i = 0; i < n; i++) {
    const real = LOOK25 && !only && Math.random() < 0.55, k = LOOK25 ? (Math.random() < 0.5 ? 0 : 2) : Math.floor(Math.random() * A.geos.length);
    const m = real ? meat() : inked(A.geos[k], A.mats[k], true, 0.02);
    m.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3));
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    R.fx.add(m);
    const v = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5 + 0.4, (Math.random() - 0.5) * 1.2);
    if (dir) v.add(new THREE.Vector3(dir.x, dir.y, 0).multiplyScalar(1.4));
    v.normalize().multiplyScalar(speed * (0.5 + Math.random() * 0.7));
    addGib(m, v, new THREE.Vector3(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7), 0.1, 0.6);
  }
}
// Guts: a few long sausage pieces flung out together.
export function guts(pos, dir = null, speed = 7) {
  organs(pos, 3, dir, speed, LOOK25);
  blood(pos, 30, dir, speed + 2, 1.2);
}

// a thing that has come to rest on the ground stops casting a shadow: it lies on it, and each one costs a draw or two
export const noShadow = (o) => o.traverse(q => { q.castShadow = false; });
function updateGibs(dt) {
  for (let i = FX.gibs.length - 1; i >= 0; i--) {
    const g = FX.gibs[i];
    g.life += dt;
    const o = g.obj;
    if (g.rest < 1) {
      g.vel.y -= 24 * dt;
      o.position.addScaledVector(g.vel, dt);
      o.rotation.x += g.ang.x * dt; o.rotation.y += g.ang.y * dt; o.rotation.z += g.ang.z * dt;
      if (o.position.z > 3) { o.position.z = 3; g.vel.z *= -0.4; }
      if (o.position.z < -4) { o.position.z = -4; g.vel.z *= -0.4; }
      if (Math.abs(o.position.x) > 18.5) { o.position.x = Math.sign(o.position.x) * 18.5; g.vel.x *= -0.35; if (Math.abs(g.vel.x) > 3) decal(o.position.x * 0.98, o.position.z, 0.5); }
      if (o.position.y < g.radius) {
        const impact = -g.vel.y;
        o.position.y = g.radius;
        g.vel.y = impact > 2 ? impact * 0.3 : 0;
        g.vel.x *= 0.55; g.vel.z *= 0.55;
        g.ang.multiplyScalar(0.55);
        if (impact > 3 && g.bounced < 3) { decal(o.position.x, o.position.z, 0.35 + g.radius * 1.5); g.bounced++; }
        if (impact < 2 && Math.hypot(g.vel.x, g.vel.z) < 0.4) g.rest += dt * 3;
      }
      // bleeding trail while flying
      if (g.bleed > 0 && g.life < g.bleed && Math.random() < 0.5 * TUNE.gore) {
        blood(o.position, 1, g.vel.clone().multiplyScalar(-0.05), 1.5, 0.4);
      }
    }
    if (g.rest >= 1 && !g.flat) { g.flat = true; noShadow(o); }
    if (g.life > 22) {
      o.position.y -= dt * 0.25; // sink into the ground
      if (g.life > 26) { o.parent?.remove(o); FX.gibs.splice(i, 1); }
    }
  }
}

// ---------- Rings, lines, spikes ----------
const ringGeo = new THREE.RingGeometry(0.85, 1, 48);
// rings and lines are pooled (they were made and thrown away on every hit: a new material, and for lines a new shape)
const RING_POOL = [], LINE_POOL = [], lineGeo = new THREE.PlaneGeometry(1, 1);
export function ring(pos, color = 0x7fbf8a, maxR = 5, dur = 0.5, flat = true) {
  const m = RING_POOL.pop() || new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false, fog: false }));
  m.material.color.set(color); m.material.opacity = 0.9; m.rotation.set(flat ? -Math.PI / 2 : 0, 0, 0); m.scale.setScalar(0.1);
  m.position.copy(pos);
  if (flat) m.position.y = Math.max(0.08, pos.y);
  R.fx.add(m);
  FX.rings.push({ obj: m, t: 0, dur, maxR });
}
export function line(a, b, color = 0xd8ffe0, width = 0.18, dur = 0.35) {
  const len = a.distanceTo(b);
  const m = LINE_POOL.pop() || new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true }));
  m.material.color.set(color); m.material.opacity = 1; m.rotation.set(0, 0, 0); m.scale.set(len, width, 1);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.position.z += 0.3;
  m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  R.fx.add(m);
  FX.lines.push({ obj: m, t: 0, dur, width });
  // glow core
  return m;
}
let spikeGeo = null, spikeMat = null;
export function spikes(pos, n = 5, radius = 1.6, life = 1.2) {
  if (LOOK25) { // the bones are drawn by flesh.js; these are only where they hurt (activeSpikesNear)
    boneBurst(pos, n, radius, life);
    for (let i = 0; i < n; i++) FX.spikes.push({ obj: { position: { x: pos.x + Math.cos((i / n) * Math.PI * 2 + Math.random() * 0.5) * Math.random() * radius }, scale: { y: 0.01 } }, t: 0, life, h: 0.7 + Math.random() * 0.9 });
    return;
  }
  if (!spikeGeo) { spikeGeo = new THREE.ConeGeometry(0.16, 1.6, 5); spikeGeo.translate(0, 0.8, 0); spikeMat = toon(0xc9c2b0, { rimStr: 0.5 }); }
  for (let i = 0; i < n; i++) {
    const s = inked(spikeGeo, spikeMat, true, 0.025);
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const r = Math.random() * radius;
    s.position.set(pos.x + Math.cos(a) * r, 0, Math.max(-2.4, Math.min(2.4, pos.z + Math.sin(a) * r * 0.6)));
    s.rotation.set((Math.random() - 0.5) * 0.6, Math.random() * 6, (Math.random() - 0.5) * 0.6);
    s.scale.set(1, 0.01, 1);
    const h = 0.7 + Math.random() * 0.9;
    R.fx.add(s);
    FX.spikes.push({ obj: s, t: 0, life, h });
  }
}

// Generic timed object (vortex visuals etc.) with an update callback.
export function timed(obj, dur, update) {
  if (obj) R.fx.add(obj);
  const e = { obj, t: 0, dur, update };
  FX.timed.push(e);
  return e;
}

// ---------- Floating text ----------
// (December 22 polish) the elements are reused, and numbers pop: a springy swell, a small sideways arc, a fall at the end
const TEXT_POOL = [];
let textSide = 1; // numbers leap to one side and the other in turn, clear of the body and of each other
function dropText(el) { el.style.display = 'none'; if (TEXT_POOL.length < 48) TEXT_POOL.push(el); else el.remove(); }
export function floatText(pos, text, cls = '') {
  const el = TEXT_POOL.pop() || document.createElement('div');
  el.className = 'ftext ' + cls;
  el.textContent = text;
  el.style.display = ''; el.style.opacity = '0';
  if (!el.parentNode) document.getElementById('ftexts')?.appendChild(el);
  const num = /^[0-9]+$/.test(text), crit = cls.includes('crit');
  FX.texts.push({ el, pos: pos.clone(), t: 0, dur: cls.includes('big') ? 1.6 : num ? 0.85 : 1.0, num,
    side: num ? (textSide = -textSide) : 0, big: !num ? 1 : crit ? 1.5 : 1.15, pop: crit ? 1.0 : num ? 0.65 : 0.4 });
}

const _sc = { x: 0, y: 0 };
export function updateFX(dt) {
  updateBlood(dt);
  if (LOOK25) updateFlesh(dt);
  updateSprites(dt);
  updateFloors(dt);
  for (const p of FX.pools) if (p.t < p.dur) { p.t = Math.min(p.dur, p.t + dt); const g = Math.sqrt(0.08 + 0.92 * p.t / p.dur); p.obj.scale.set(p.sx * g, 1, p.sz * g); }
  updateGibs(dt);
  for (let i = FX.rings.length - 1; i >= 0; i--) {
    const r = FX.rings[i]; r.t += dt;
    const k = r.t / r.dur;
    r.obj.scale.setScalar(0.1 + k * r.maxR);
    r.obj.material.opacity = 0.9 * (1 - k);
    if (k >= 1) { r.obj.parent?.remove(r.obj); RING_POOL.push(r.obj); FX.rings.splice(i, 1); }
  }
  for (let i = FX.lines.length - 1; i >= 0; i--) {
    const l = FX.lines[i]; l.t += dt;
    const k = l.t / l.dur;
    l.obj.material.opacity = 1 - k;
    l.obj.scale.y = l.width * (1 - k * 0.8);
    if (k >= 1) { l.obj.parent?.remove(l.obj); LINE_POOL.push(l.obj); FX.lines.splice(i, 1); }
  }
  for (let i = FX.spikes.length - 1; i >= 0; i--) {
    const s = FX.spikes[i]; s.t += dt;
    const grow = Math.min(1, s.t / 0.08);
    const sink = s.t > s.life ? (s.t - s.life) / 0.4 : 0;
    s.obj.scale.y = Math.max(0.01, s.h * grow * (1 - sink));
    if (sink >= 1) { s.obj.parent?.remove(s.obj); FX.spikes.splice(i, 1); }
  }
  for (let i = FX.timed.length - 1; i >= 0; i--) {
    const e = FX.timed[i]; e.t += dt;
    if (e.update) e.update(e, dt);
    if (e.t >= e.dur || e.done) { e.obj?.parent?.remove(e.obj); FX.timed.splice(i, 1); }
  }
  for (let i = FX.texts.length - 1; i >= 0; i--) {
    const t = FX.texts[i]; t.t += dt;
    const k = t.t / t.dur;
    _p.copy(t.pos);
    if (t.num) { _p.x += t.side * (0.25 + 1.15 * k); _p.y += 1.9 * k * (1.55 - 1.7 * k); } else _p.y += k * 1.2;
    worldToScreen(_p, _sc);
    const sc = t.big * (1 + t.pop * Math.exp(-t.t * 13) * Math.cos(t.t * 24));
    t.el.style.transform = `translate(${_sc.x.toFixed(1)}px, ${_sc.y.toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
    t.el.style.opacity = String(1 - Math.max(0, (k - 0.6) / 0.4));
    if (k >= 1) { dropText(t.el); FX.texts.splice(i, 1); }
  }
}

export function activeSpikesNear(x, z, r) {
  for (const s of FX.spikes) {
    if (s.t < s.life && s.obj.scale.y > 0.3 && Math.abs(s.obj.position.x - x) < r) return s;
  }
  return null;
}

// ---------- Sprite effects (Kenney Particle Pack, CC0: assets/vfx) ----------
// One 4x4 atlas of white-on-clear particle sprites, tinted per use. Hits, sparks, dust, lightning, swirls.
// Damage upgrades show here: the stronger the host's hits, the bigger, hotter and more sparky each blow.
// two atlases: 0 = Particle Pack (white, tinted), 1 = fire and smoke (Smoke Particles pack in colour, plus white flames)
const CELL = { slash: 0, slashWide: 1, scratch: 2, star: 3, starRing: 4, bolt: 5, boltB: 6, web: 7, smoke: 8, puff: 9, twirl: 10, magic: 11, ringT: 12, glow: 13, streak: 14, burst: 15,
  // atlas 3: the spell set (Kenney Particle Pack, CC0): sigils, runes, halos, auras, arcs, long bolts, crescents, scorch
  sigil5: 48, sigil7: 49, rune: 50, cross: 51, flareStar: 52, halo: 53, ringHard: 54, ringBand: 55, aura: 56, auraB: 57, arc: 58, arcB: 59, boltLong: 60, boltSide: 61, crescent: 62, scorch: 63,
  splat: 32, boom: 16, boomB: 17, boomC: 18, boomD: 19, flash: 20, flashB: 21, flashC: 22, flashD: 23, soot: 24, sootB: 25, sootC: 26, sootD: 27, flame: 28, flameB: 29, fire: 30, fireB: 31 };
const SPRITE_POOL = [[], [], [], []], MAX_SPRITES = 520;
// Drawn in batches (December 22 polish): every sprite was its own THREE.Sprite with its own material, so a busy fight
// drew several hundred of them one call at a time. Now each live sprite is a light record (the same shape as before:
// obj.position, obj.scale, obj.material.rotation/opacity/color) and they are drawn as camera-facing instances, one batch
// per atlas x blend x depth test, so at most 16 draw calls. ?sprites=classic keeps the old way for comparing.
const SPRITE_CLASSIC = typeof location !== 'undefined' && new URLSearchParams(location.search).get('sprites') === 'classic';
const BATCH_CAP = 384, BATCHES = new Map();
const SPRITE_VS = `
attribute vec3 iPos; attribute vec3 iSize; attribute vec4 iCol; attribute vec2 iUV;
varying vec2 vUv; varying vec4 vCol;
void main() {
  vUv = uv * 0.25 + iUV; vCol = iCol;
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  float c = cos(iSize.z), s = sin(iSize.z);
  vec2 p = position.xy * iSize.xy;
  mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  gl_Position = projectionMatrix * mv;
}`;
const SPRITE_FS = `
uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;
void main() {
  vec4 t = texture2D(map, vUv);
  gl_FragColor = vec4(t.rgb * vCol.rgb, t.a * vCol.a);
  if (gl_FragColor.a < 0.002) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function spriteBatch(a, add, depth) {
  const key = a * 4 + (add ? 2 : 0) + (depth ? 1 : 0);
  let b = BATCHES.get(key);
  if (b) return b;
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
  const attr = (n, k) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(BATCH_CAP * k), k); at.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, at); return at; };
  b = { pos: attr('iPos', 3), size: attr('iSize', 3), col: attr('iCol', 4), uv: attr('iUV', 2), n: 0 };
  geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: atlases[a] } }, vertexShader: SPRITE_VS, fragmentShader: SPRITE_FS,
    transparent: true, depthWrite: false, depthTest: depth, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: true });
  b.mesh = new THREE.Mesh(geo, mat); b.mesh.frustumCulled = false; b.mesh.renderOrder = add ? 6 : 5;
  b.geo = geo;
  BATCHES.set(key, b);
  return b;
}
export const spriteSample = () => spriteBatch(0, true, true).mesh; // to build their one program ahead of time (warm.js)
// a stand-in with the parts of THREE.Sprite the effects touch
function spriteRec(a) {
  return { position: new THREE.Vector3(), scale: new THREE.Vector3(1, 1, 1), parent: null, userData: { atlas: a, cell: 0, add: true, depth: true },
    material: { rotation: 0, opacity: 0, color: new THREE.Color() } };
}
function flushSprites() {
  for (const b of BATCHES.values()) b.n = 0;
  for (const s of FX.sprites) {
    const o = s.obj, u = o.userData;
    if (!u.rec || o.material.opacity <= 0.002) continue;
    const b = spriteBatch(u.atlas, u.add, u.depth);
    if (b.n >= BATCH_CAP) continue;
    const i = b.n++, m = o.material, c = m.color, i3 = i * 3, i4 = i * 4, i2 = i * 2;
    b.pos.array[i3] = o.position.x; b.pos.array[i3 + 1] = o.position.y; b.pos.array[i3 + 2] = o.position.z;
    b.size.array[i3] = o.scale.x; b.size.array[i3 + 1] = o.scale.y; b.size.array[i3 + 2] = m.rotation;
    b.col.array[i4] = c.r; b.col.array[i4 + 1] = c.g; b.col.array[i4 + 2] = c.b; b.col.array[i4 + 3] = m.opacity;
    const ci = u.cell & 15;
    b.uv.array[i2] = (ci % 4) * 0.25; b.uv.array[i2 + 1] = 0.75 - Math.floor(ci / 4) * 0.25;
  }
  for (const b of BATCHES.values()) {
    b.geo.instanceCount = b.n;
    if (b.n) {
      for (const at of [b.pos, b.size, b.col, b.uv]) { at.clearUpdateRanges(); at.addUpdateRange(0, b.n * at.itemSize); at.needsUpdate = true; }
      if (b.mesh.parent !== R.fx) R.fx.add(b.mesh);
    }
  }
}
const atlases = [];
let atlas = null;
function initSprites() {
  for (const f of ['kenney-particles.webp', 'kenney-fire-smoke.webp']) {
    const t = new THREE.TextureLoader().load('assets/vfx/' + f); t.colorSpace = THREE.SRGBColorSpace; atlases.push(t);
  }
  atlases.push(FX.splatTex); // 2 = the blood splats
  { const t = new THREE.TextureLoader().load('assets/vfx/kenney-spells.webp'); t.colorSpace = THREE.SRGBColorSpace; atlases.push(t); } // 3 = the spell set
  atlas = atlases[0];
}
function makeSprite(a) {
  if (!SPRITE_CLASSIC) { const r = spriteRec(a); r.userData.rec = true; return r; }
  const t = atlases[a].clone(); t.repeat.set(0.25, 0.25); t.needsUpdate = true;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  sp.renderOrder = 5; sp.userData.atlas = a;
  return sp;
}
// cell: a CELL name. o: size (or w/h), color, add (additive glow, default true), opacity, life, grow, rot, spin, vel, drag, gravity
const BOLTS = new Set(['bolt', 'boltB', 'boltLong', 'boltSide', 'arc', 'arcB']);
export function sprite(cell, pos, o = {}) {
  if (FX.noBolts && BOLTS.has(cell)) return null; // (no lightning in the tutorial: December 28, Ofek)
  if (!atlas || FX.sprites.length >= (GFX.low ? 180 : GFX.mid ? MAX_SPRITES * 0.65 : MAX_SPRITES)) return null;
  const ci = cell === 'splat' ? 32 + Math.floor(Math.random() * 16) : CELL[cell] ?? 0, a = ci >> 4, i = ci & 15;
  const obj = SPRITE_POOL[a].pop() || makeSprite(a);
  const m = obj.material;
  m.color.set(o.color ?? 0xffffff);
  m.rotation = o.rot || 0; m.opacity = 0;
  if (obj.userData.rec) { const u = obj.userData; u.cell = i; u.add = o.add !== false; u.depth = o.depthTest ?? true; }
  else {
    m.map.offset.set((i % 4) * 0.25, 0.75 - Math.floor(i / 4) * 0.25);
    m.blending = o.add === false ? THREE.NormalBlending : THREE.AdditiveBlending;
    m.depthTest = o.depthTest ?? true;
    R.fx.add(obj);
  }
  const w = o.w ?? o.size ?? 1, h = o.h ?? o.size ?? 1;
  obj.scale.set(w, h, 1); obj.position.copy(pos);
  const sp = { obj, t: 0, life: o.life ?? 0.25, w, h, op: o.opacity ?? 1, grow: o.grow ?? 0.4, spin: o.spin || 0,
    vel: o.vel ? o.vel.clone() : null, drag: o.drag ?? 0, gravity: o.gravity ?? 0, flick: o.flicker || 0, inT: o.fadeIn ?? 0.08 };
  FX.sprites.push(sp);
  return sp;
}
// ---------- Floor marks: textured planes lying on the ground (spell circles, scorch) ----------
const FLOOR_POOL = [], floorGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function floorFx(cell, pos, o = {}) {
  const ci = CELL[cell] ?? 48, a = ci >> 4, i = ci & 15;
  let m = FLOOR_POOL.pop();
  if (!m) {
    const t = atlases[a].clone(); t.repeat.set(0.25, 0.25); t.needsUpdate = true;
    m = new THREE.Mesh(floorGeo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
    m.renderOrder = 4;
  }
  if (m.material.map.source !== atlases[a].source) { m.material.map = atlases[a].clone(); m.material.map.repeat.set(0.25, 0.25); m.material.map.needsUpdate = true; }
  m.material.map.offset.set((i % 4) * 0.25, 0.75 - Math.floor(i / 4) * 0.25);
  m.material.color.set(o.color ?? 0x9dffb0);
  m.material.blending = o.add === false ? THREE.NormalBlending : THREE.AdditiveBlending;
  m.material.opacity = 0;
  m.position.set(pos.x, 0.06 + (o.lift || 0), Math.max(-2.6, Math.min(2.6, pos.z || 0)));
  m.rotation.set(0, o.rot ?? Math.random() * 6.28, 0);
  const w = o.size ?? 3;
  m.scale.set(w, 1, w * (o.squash ?? 1));
  R.fx.add(m);
  const f = { obj: m, t: 0, life: o.life ?? 1, w, sq: o.squash ?? 1, op: o.opacity ?? 0.85, grow: o.grow ?? 0.2, spin: o.spin ?? 0, inT: o.fadeIn ?? 0.12 };
  FX.floors = FX.floors || []; FX.floors.push(f);
  return f;
}
function updateFloors(dt) {
  const L = FX.floors; if (!L) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i]; f.t += dt;
    const k = f.t / f.life;
    if (k >= 1) { f.obj.parent?.remove(f.obj); FLOOR_POOL.push(f.obj); L.splice(i, 1); continue; }
    const g = 1 + f.grow * k;
    f.obj.scale.set(f.w * g, 1, f.w * f.sq * g);
    f.obj.rotation.y += f.spin * dt;
    f.obj.material.opacity = f.op * Math.min(1, k / Math.max(0.001, f.inT)) * (1 - Math.max(0, (k - 0.55) / 0.45));
  }
}
export function clearFloors() { for (const f of FX.floors || []) { f.obj.parent?.remove(f.obj); FLOOR_POOL.push(f.obj); } if (FX.floors) FX.floors.length = 0; }
function updateSprites(dt) {
  for (let i = FX.sprites.length - 1; i >= 0; i--) {
    const s = FX.sprites[i]; s.t += dt;
    const k = s.t / s.life;
    if (k >= 1) { s.obj.parent?.remove(s.obj); SPRITE_POOL[s.obj.userData.atlas].push(s.obj); FX.sprites.splice(i, 1); continue; }
    if (s.vel) { s.vel.y -= s.gravity * dt; s.vel.multiplyScalar(Math.max(0, 1 - s.drag * dt)); s.obj.position.addScaledVector(s.vel, dt); }
    const g = 1 + s.grow * k;
    s.obj.scale.set(s.w * g, s.h * g, 1);
    s.obj.material.rotation += s.spin * dt;
    const a = Math.min(1, k / Math.max(0.001, s.inT)) * (1 - Math.max(0, (k - 0.35) / 0.65));
    s.obj.material.opacity = s.op * a * (s.flick ? 0.55 + 0.45 * Math.random() : 1);
  }
  if (!SPRITE_CLASSIC) flushSprites();
}
const HIT_TINT = [0xe8e0cc, 0xe8e0cc, 0xffc24a, 0xff7a2a, 0xff4a1a];
// A melee blow lands. tier 1 = a plain body, 2 = sharpened, 3 = well armed, 4 = a terror. dir.x is the swing's side.
export function hitFx(pos, dir, tier = 1, crit = false) {
  tier = Math.max(1, Math.min(4, tier));
  const side = Math.sign(dir?.x || 1), col = HIT_TINT[tier];
  const k = 0.75 + tier * 0.22;
  // the swing's arc, facing the blow
  sprite(tier >= 3 ? 'slashWide' : 'slash', pos, { size: 1.7 * k, color: col, life: 0.16, grow: 0.5, rot: side > 0 ? Math.PI / 2 : -Math.PI / 2, opacity: 0.9 });
  sprite('star', pos, { size: (crit ? 2.4 : 1.2) * k, color: crit ? 0xffffff : col, life: crit ? 0.2 : 0.12, grow: 0.3, rot: Math.random() * 0.6 });
  if (tier >= 3 || crit) sprite('burst', pos, { size: 1.6 * k, color: col, life: 0.22, grow: 0.8, opacity: 0.8, rot: Math.random() * 6 });
  if (tier >= 4) sprite('ringT', pos, { size: 1.2, color: col, life: 0.28, grow: 2.2, opacity: 0.7 });
  // sparks fly off the far side
  const n = (tier - 1) * 3 + (crit ? 4 : 0);
  for (let j = 0; j < n; j++) {
    const a = (Math.random() - 0.5) * 1.8, sp = 6 + Math.random() * 7;
    const v = new THREE.Vector3(Math.cos(a) * side * sp, Math.sin(a) * sp + 2, (Math.random() - 0.5) * 2);
    sprite('streak', pos, { w: 0.18, h: 0.7, color: j % 2 ? 0xfff0c0 : col, life: 0.22 + Math.random() * 0.15, grow: -0.6, vel: v, drag: 4, gravity: 14, rot: Math.atan2(v.y, v.x) - Math.PI / 2, fadeIn: 0.01 });
  }
}
// steel on steel: a white-hot glint and sparks that bounce back toward the striker, falling under gravity
export function metalSparkFx(pos, dir, k = 1) {
  const back = -Math.sign(dir?.x || 1);
  sprite('star', pos, { size: 1.5 + 0.7 * k, color: 0xfff6d8, life: 0.11, grow: 0.2, rot: Math.random(), fadeIn: 0.01 });
  sprite('glow', pos, { size: 2 + 0.8 * k, color: 0xffc860, life: 0.16, grow: 0.2, opacity: 0.75, fadeIn: 0.01 });
  const n = Math.round(8 + 7 * k);
  for (let j = 0; j < n; j++) {
    const a = (Math.random() - 0.35) * 1.6, sp = 7 + Math.random() * 9;
    const v = new THREE.Vector3(Math.cos(a) * sp * (Math.random() < 0.75 ? back : -back), Math.sin(a) * sp + 3, (Math.random() - 0.5) * 3);
    sprite('streak', pos, { w: 0.14 + Math.random() * 0.08, h: 0.55 + Math.random() * 0.45, color: j % 3 ? 0xffe9a0 : 0xffffff, life: 0.3 + Math.random() * 0.3, grow: -0.7, vel: v, drag: 1.2, gravity: 22, rot: Math.atan2(v.y, v.x) - Math.PI / 2, fadeIn: 0.01 });
  }
}
// ---------- Spell dressing ----------
// The gifts' looks in the 3D game are js/engine/spellfx/, a file for each; what follows here is mostly the classic look's
// Grasp: a green glow on each held body, with motes that run along the tendril from the hand
export function graspFx(at, hand) {
  // a soft green halo on the held body. It used to be added every frame at full size, and the overlapping copies
  // burned into a big white ball: now a small, faint one at most every 70 ms, whatever the frame rate (about 3 overlap)
  const now = performance.now();
  if (now - (graspFx.last || 0) > 70) graspFx.last = now, sprite('glow', at, { size: 1.1, color: 0x50ff82, life: 0.2, grow: 0, opacity: 0.16, fadeIn: 0.03 });
  if (Math.random() < 0.5) {
    const u = Math.random(), p = hand.clone().lerp(at, u);
    const v = at.clone().sub(hand).normalize().multiplyScalar(3 + Math.random() * 3);
    sprite('star', p, { size: 0.35 + Math.random() * 0.25, color: 0xc8ffd4, life: 0.25, grow: -0.4, vel: v, fadeIn: 0.02 });
  }
}
// Hurl: a green streak along the path of a thrown body, longer the faster it flies
export function hurlTrailFx(pos, vel) {
  if (LOOK25) return throwTrail(pos, vel);
  const sp = Math.hypot(vel.x, vel.y);
  sprite('streak', pos, { w: 0.5 + sp * 0.02, h: 0.8 + sp * 0.09, color: 0x9dffb0, life: 0.16, grow: -0.5, opacity: 0.75, rot: Math.atan2(vel.y, vel.x) - Math.PI / 2, fadeIn: 0.01 });
  if (Math.random() < 0.4) sprite('star', pos, { size: 0.4, color: 0xe8ffe8, life: 0.2, grow: -0.5, vel: vel.clone().multiplyScalar(-0.08), fadeIn: 0.01 });
}
// Leech: one drop of blood carried along the line (its caller moves it); returns the sprite
export function leechDropFx(pos) {
  if (LOOK25) return bloodDrop(pos);
  return sprite('splat', pos, { size: 0.32 + Math.random() * 0.12, color: 0xc0181c, add: false, life: 30, grow: 0, opacity: 0.95, rot: Math.random() * 6, fadeIn: 0.001 });
}
export function leechSipFx(pos) { sprite('glow', pos, { size: 1.2, color: 0xff3a3a, life: 0.2, grow: 0.3, opacity: 0.6, fadeIn: 0.01 }); }
// Boil, h 0..1 (the body itself reddens, js/sculpt/look.js): smoke off its head and shoulders, then bubbles that swell on it and break
export function boilFx(c, h, dt, scale = 1) {
  if (LOOK25) return;
  const some = (rate) => Math.random() < rate * dt, r = (k) => (Math.random() - 0.5) * k, at = (x, y, z) => new THREE.Vector3(c.x + x * scale, c.y + y * scale, c.z + z);
  const clamp01 = (v) => Math.max(0, Math.min(1, v)), smoke = clamp01((h - 0.28) / 0.45), bubble = clamp01((h - 0.6) / 0.3);
  if (smoke && some(9 + smoke * 26)) sprite(Math.random() < 0.6 ? 'smoke' : 'puff', at(r(0.8), 0.2 + Math.random() * 0.8, 0.55), { size: (0.6 + smoke * 0.7) * scale, color: Math.random() < 0.4 ? 0xa39a94 : 0x5d5654, add: false, opacity: 0.16 + 0.2 * smoke, life: 1.1 + Math.random() * 0.5, grow: 1.9, vel: new THREE.Vector3(r(0.5), 1.5 + smoke * 1.2, 0), rot: Math.random() * 6, spin: r(1.6), fadeIn: 0.12 });
  if (bubble && some(8 + bubble * 34)) { // a bubble: its rim and the light on it
    const s = (0.2 + Math.random() * 0.34) * scale, p = at(r(1), r(1.7), 0.75), v = new THREE.Vector3(r(0.4), 0.5 + Math.random() * 0.9, 0), o = { life: 0.45, grow: 0.8, vel: v, fadeIn: 0.12 };
    sprite('halo', p, { ...o, size: s, color: 0xffb090, opacity: 1 });
    sprite('glow', p.clone().add(new THREE.Vector3(-s * 0.16, s * 0.16, 0.02)), { ...o, size: s * 0.3, color: 0xfff0e0, opacity: 1 });
  }
}
// the worm takes a body: a burst of green worm-light (the possession scene)
export function possessFx(pos, k = 1) { // k: smaller in a close-up
  sprite('flash', pos, { size: 3.5 * k, life: 0.25, grow: 0.6, opacity: 0.7, fadeIn: 0.01 });
  sprite('burst', pos, { size: 4 * k, color: 0x9dffb0, life: 0.5, opacity: 0.4 + 0.6 * (k === 1), grow: 1.2, rot: Math.random() * 6, fadeIn: 0.01 });
  sprite('ringT', pos, { size: 1.5 * k, color: 0x9dffb0, life: 0.7, grow: 4, opacity: 0.8, fadeIn: 0.01 });
  sprite('magic', pos, { size: 2.6 * k, color: 0xc8ffd4, life: 0.9, grow: 0.4, spin: 4, fadeIn: 0.02 });
  for (let j = 0; j < 18; j++) {
    const a = Math.random() * Math.PI * 2, sp = (4 + Math.random() * 6) * k, v = new THREE.Vector3(Math.cos(a) * sp, Math.sin(a) * sp, 0);
    sprite('streak', pos, { w: 0.15 * k, h: 0.7 * k, color: 0x9dffb0, life: 0.5 + Math.random() * 0.3, grow: -0.6, vel: v, drag: 2.5, rot: a - Math.PI / 2, fadeIn: 0.01 });
  }
}
// ---------- Heavy things ----------
// a footfall of something huge: a scuff of dust at its feet
export function stepDustFx(pos, scale = 1) {
  sprite(Math.random() < 0.5 ? 'puff' : 'smoke', new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.6, 0.3, pos.z + 0.5), { size: 0.9 * scale, color: 0x6e5f4c, add: false, opacity: 0.45, life: 0.6, grow: 1.2, vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.6, 0), drag: 2, rot: Math.random() * 6, fadeIn: 0.05 });
}
// a huge weapon meets the ground: a shock ring and a skirt of dust
export function groundShockFx(pos, scale = 1) {
  // it lies on the floor: standing up, the floor cut the big ones off in a straight line
  if (LOOK25) floorFx('ringT', pos, { size: 2.2 * scale, color: 0xd8c8a0, life: 0.35, grow: 2.2, opacity: 0.7, fadeIn: 0.01 });
  else sprite('ringT', new THREE.Vector3(pos.x, 0.5, pos.z + 0.6), { w: 2.2 * scale, h: 0.7 * scale, color: 0xd8c8a0, life: 0.35, grow: 2.2, opacity: 0.7, fadeIn: 0.01 });
  dustFx(pos, 6, 1.4 * scale);
}
// a boss gathers itself: a dark, turning aura (call every frame or so while it charges)
export function bossAuraFx(pos, scale = 1, color = 0x1a0a14) {
  const a = Math.random() * Math.PI * 2, r = 1.6 * scale;
  sprite(Math.random() < 0.5 ? 'smoke' : 'puff', new THREE.Vector3(pos.x + Math.cos(a) * r, pos.y + Math.sin(a) * r * 0.8, pos.z + 0.4), { size: 1.4 * scale, color, add: false, opacity: 0.55, life: 0.6, grow: -0.5, vel: new THREE.Vector3(-Math.cos(a) * r * 1.6, -Math.sin(a) * r * 1.3, 0), spin: 3, rot: Math.random() * 6, fadeIn: 0.15 });
  if (Math.random() < 0.3) sprite('twirl', pos, { size: 3.4 * scale, color: LOOK25 ? 0xb03018 : 0xff3040, life: 0.4, grow: -0.4, spin: 8, opacity: LOOK25 ? 0.09 : 0.35, fadeIn: 0.1 });
}
// a boss dies: a great white flash, a ring of shockwaves and a wall of dust
export function bossDeathFx(pos, scale = 1) {
  sprite('flash', pos, { size: 9 * scale, life: 0.4, grow: 0.5, opacity: 0.9, fadeIn: 0.01 });
  for (let j = 0; j < 3; j++) sprite('ringT', pos, { size: 2 * scale, color: j ? 0x9dffb0 : 0xffffff, life: 0.6 + j * 0.25, grow: 7 + j * 3, opacity: 0.8, fadeIn: 0.01 });
  sprite('burst', pos, { size: 7 * scale, color: 0xffe0b0, life: 0.5, grow: 1, fadeIn: 0.01, rot: Math.random() * 6 });
  dustFx(pos, 14, 3);
  bloodMist(pos, 1.6);
}
// ---------- The air of a place ----------
// called each frame by the battle: embers and ash where it burns, low mist elsewhere. kind: 'fire' | 'mist'
export function ambientFx(kind, dt, camX = 0) {
  if (GFX.low) dt *= 0.3; // Low graphics: a little air, not a lot
  if (kind === 'fire') {
    if (Math.random() < dt * 9) { const v = new THREE.Vector3((Math.random() - 0.3) * 1.2, 1.2 + Math.random() * 1.6, 0); sprite(LOOK25 ? 'glow' : 'star', new THREE.Vector3(camX + (Math.random() - 0.5) * 34, Math.random() * 2, -2 + Math.random() * 5), { size: (0.18 + Math.random() * 0.2) * (LOOK25 ? 0.6 : 1), color: Math.random() < 0.5 ? 0xff8a30 : 0xffc060, life: 3 + Math.random() * 2, grow: -0.6, vel: v, opacity: 0.9, flicker: 1, fadeIn: 0.1 }); }
    if (Math.random() < dt * 5) sprite(LOOK25 ? 'puff' : 'splat', new THREE.Vector3(camX + (Math.random() - 0.5) * 34, 9 + Math.random() * 3, -3 + Math.random() * 6), { size: 0.12 + Math.random() * 0.1, color: 0x8a8680, add: false, life: 6, grow: 0, opacity: 0.7, vel: new THREE.Vector3(0.6 + Math.random() * 0.6, -1.4 - Math.random(), 0), spin: 2, fadeIn: 0.1 });
  } else if (kind === 'mist' && !LOOK25) { // (the film sets bring their own mist)
    if (Math.random() < dt * 2.2) sprite(Math.random() < 0.5 ? 'smoke' : 'puff', new THREE.Vector3(camX + (Math.random() - 0.5) * 40, 0.3 + Math.random() * 0.6, -3 + Math.random() * 7), { w: 7 + Math.random() * 5, h: 2 + Math.random() * 1.2, color: 0xc8d4cc, add: false, life: 9 + Math.random() * 4, grow: 0.3, opacity: 0.13, vel: new THREE.Vector3(0.5 + Math.random() * 0.4, 0, 0), fadeIn: 0.3, depthTest: true });
  }
}
// a foe's blow lands on the host: a red claw mark
export function hurtFx(pos, side = 1) {
  sprite('scratch', pos, { size: 1.3, color: 0xff2a2a, life: 0.22, grow: 0.25, rot: side > 0 ? 0 : Math.PI / 2, opacity: 0.85 });
}
// dust kicked up where something heavy lands
export function dustFx(pos, n = 4, size = 1.4, color = 0x6e5f4c) {
  for (let j = 0; j < n; j++) {
    const v = new THREE.Vector3((Math.random() - 0.5) * 5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5);
    sprite(j % 2 ? 'smoke' : 'puff', new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.8, 0.4 + Math.random() * 0.4, pos.z), { size: size * (0.7 + Math.random() * 0.6), color, add: false, opacity: 0.55, life: 0.7 + Math.random() * 0.5, grow: 1.1, vel: v, drag: 3, spin: (Math.random() - 0.5) * 2, rot: Math.random() * 6, fadeIn: 0.05 });
  }
}
// a textured lightning bolt from the sky to x (on top of the drawn strike)
export function boltFx(x, z = 0, color = 0xdfffe6) {
  if (LOOK25) return dustFx(new THREE.Vector3(x, 0, z), 6, 2.2, 0x3b3a30);
  for (let j = 0; j < 3; j++) sprite(j % 2 ? 'boltB' : 'bolt', new THREE.Vector3(x + (Math.random() - 0.5) * 0.6, 9, z + 0.5), { w: 3.2, h: 19, color, life: 0.32, grow: 0, opacity: 0.95, flicker: 1, fadeIn: 0.01 });
  sprite('web', new THREE.Vector3(x, 1, z + 0.6), { size: 6, color, life: 0.4, grow: 0.3, flicker: 1, fadeIn: 0.01 });
  sprite('glow', new THREE.Vector3(x, 1, z + 0.6), { size: 7, color: 0x9dffb0, life: 0.5, grow: 0.4, opacity: 0.8, fadeIn: 0.01 });
  dustFx(new THREE.Vector3(x, 0, z), 6, 2.2, 0x3b3a30);
}
// green worm-magic: a glint where a gift takes hold
export function magicFx(pos, color = 0x9dffb0, size = 1.6) {
  sprite('magic', pos, { size, color, life: 0.35, grow: 0.5, spin: 3, opacity: 0.9 });
  sprite('glow', pos, { size: size * 1.4, color, life: 0.4, grow: 0.2, opacity: 0.5 });
}
// a swirl that turns in place for dur seconds (Vortex)
export function swirlFx(pos, radius, dur, color = 0x9dffb0) {
  if (LOOK25) return;
  sprite('twirl', pos, { size: radius * 2.4, color, life: dur, grow: 0, spin: -7, opacity: 0.55, fadeIn: 0.1 });
  sprite('twirl', pos, { size: radius * 1.6, color: 0xe8ffe8, life: dur, grow: 0, spin: -11, opacity: 0.35, fadeIn: 0.1, rot: 2 });
}

const pick = (...a) => a[Math.floor(Math.random() * a.length)];
// a powder keg goes up: flash, fireball, embers, flames that burn on the ground, then a column of black smoke
export function kegFx(c) {
  const at = (dx, dy, dz = 0.8) => new THREE.Vector3(c.x + dx, c.y + dy, c.z + dz);
  sprite('flash', at(0, 0.3, 1), { size: 4, life: 0.16, grow: 0.6, opacity: 0.9, fadeIn: 0.01 });
  sprite('glow', at(0, 0.3, 1), { size: 6, color: 0xff7a20, life: 0.35, grow: 0.3, opacity: 0.6, fadeIn: 0.01 });
  for (let j = 0; j < 5; j++) {
    const v = new THREE.Vector3((Math.random() - 0.5) * 7, 2 + Math.random() * 4, (Math.random() - 0.5) * 1.5);
    sprite(pick('boom', 'boomB', 'boomC', 'boomD'), at((Math.random() - 0.5) * 1.2, Math.random() * 0.8, 0.9 + j * 0.02), { size: 3 + Math.random() * 1.6, add: false, life: 0.55 + Math.random() * 0.25, grow: 0.9, vel: v, drag: 4, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 2, fadeIn: 0.02 });
  }
  for (let j = 0; j < 14; j++) { // embers
    const a = Math.random() * Math.PI, sp = 8 + Math.random() * 10;
    const v = new THREE.Vector3(Math.cos(a) * sp, Math.sin(a) * sp + 3, (Math.random() - 0.5) * 3);
    sprite('streak', at(0, 0.4, 1), { w: 0.16, h: 0.6, color: j % 3 ? 0xffa040 : 0xfff0a0, life: 0.5 + Math.random() * 0.5, grow: -0.7, vel: v, drag: 1.5, gravity: 16, rot: Math.atan2(v.y, v.x) - Math.PI / 2, fadeIn: 0.01 });
  }
  for (let j = 0; j < 8; j++) { // flames left burning where it burst
    const x = (j / 7 - 0.5) * 3.4 + (Math.random() - 0.5) * 0.4;
    sprite(pick('flame', 'flameB', 'fire', 'fireB'), new THREE.Vector3(c.x + x, 0.9 + Math.random() * 0.3, c.z + 0.7), { w: 1.5 + Math.random() * 0.7, h: 2.2 + Math.random() * 1.2, color: pick(0xff7a20, 0xffa040, 0xff5a10), life: 2 + Math.random() * 1.4, grow: -0.6, vel: new THREE.Vector3(0, 0.5, 0), flicker: 1, fadeIn: 0.12 });
  }
  for (let j = 0; j < 11; j++) { // the smoke rises after the fire, in a column that leans and spreads
    const v = new THREE.Vector3((Math.random() - 0.3) * 1.2, 1.2 + j * 0.35 + Math.random() * 0.8, 0);
    sprite(pick('soot', 'sootB', 'sootC', 'sootD'), at((Math.random() - 0.5) * 1.8, 0.5 + Math.random() * 0.6, 0.6), { size: 2 + Math.random() * 1.6, add: false, opacity: 0.85, life: 2.6 + Math.random() * 1.6, grow: 1.6, vel: v, drag: 0.25, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 0.8, fadeIn: 0.15 + j * 0.03 });
  }
}
// a lit keg in flight: fuse sparks and a thin trail of smoke
export function fuseFx(pos) {
  sprite(pick('soot', 'sootB', 'sootC'), new THREE.Vector3(pos.x, pos.y + 0.3, pos.z + 0.4), { size: 1 + Math.random() * 0.5, add: false, opacity: 0.8, life: 0.8 + Math.random() * 0.4, grow: 1.8, vel: new THREE.Vector3(0, 1.2, 0), rot: Math.random() * 6, fadeIn: 0.04 });
  sprite(pick('flame', 'fire'), new THREE.Vector3(pos.x, pos.y + 0.5, pos.z + 0.5), { w: 0.6, h: 0.9, color: 0xffa040, life: 0.14, grow: -0.3, flicker: 1, fadeIn: 0.01 });
  sprite('star', new THREE.Vector3(pos.x, pos.y + 0.55, pos.z + 0.55), { size: 0.6, color: 0xffd080, life: 0.08, grow: 0, flicker: 1, fadeIn: 0.01 });
  if (Math.random() < 0.5) { const v = new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, 0); sprite('streak', new THREE.Vector3(pos.x, pos.y + 0.5, pos.z + 0.5), { w: 0.1, h: 0.35, color: 0xfff0a0, life: 0.25, grow: -0.6, vel: v, gravity: 12, rot: Math.atan2(v.y, v.x) - Math.PI / 2, fadeIn: 0.01 }); }
}

// ---------- More blood (Kenney Splat Pack, CC0) ----------
const REDS = [0x8e1418, 0x6e0c10, 0xa01a1e, 0x58080c];
// a spray of blood in the air where a blow lands, thrown the way the blow went. k: 0..1 by damage
export function bloodSpray(pos, dir, k = 0.5) {
  if (TUNE.gore <= 0 || LOOK25) return; // (the strings that every spill throws say it better)
  const n = Math.round((1 + 3 * k) * Math.min(2, TUNE.gore));
  for (let j = 0; j < n; j++) {
    const v = new THREE.Vector3((dir?.x || 0) * (4 + 7 * k) + (Math.random() - 0.5) * 3, (dir?.y || 0.3) * 3 + Math.random() * 3, (Math.random() - 0.5) * 1.5);
    sprite('splat', new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.3, pos.y + (Math.random() - 0.5) * 0.4, pos.z + 0.5), { size: 0.35 + 0.75 * k * (0.6 + Math.random() * 0.6), color: pick(...REDS), add: false, opacity: 0.9, life: 0.2 + 0.15 * k, grow: 1.1, vel: v, drag: 5, gravity: 10, rot: Math.random() * 6, fadeIn: 0.01 });
  }
}
// a body bursts: a red cloud hangs a moment, with big splats thrown wide
export function bloodMist(pos, k = 1) {
  if (TUNE.gore <= 0) return;
  if (LOOK25) {
    strings(pos, 40 * Math.min(1, TUNE.gore) * GFX.fxMul, null, 6.5, 1.5);
    for (let j = 0; j < 4; j++) sprite('smoke', new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.7, pos.y + (Math.random() - 0.5) * 0.6, pos.z - 0.2), { size: (0.7 + Math.random() * 0.5) * k, color: 0x3a0507, add: false, opacity: 0.42, life: 0.5, grow: 1.2, vel: new THREE.Vector3((Math.random() - 0.5) * 3, 0.8, 0), drag: 2, rot: Math.random() * 6 });
    return;
  }
  for (let j = 0; j < 5; j++) {
    const v = new THREE.Vector3((Math.random() - 0.5) * 3, 0.6 + Math.random() * 1.4, 0);
    sprite(j % 2 ? 'smoke' : 'puff', new THREE.Vector3(pos.x + (Math.random() - 0.5) * 1, pos.y + (Math.random() - 0.5) * 0.8, pos.z + 0.6), { size: (1.8 + Math.random() * 1.4) * k, color: pick(0x7a0a0e, 0x5a070a, 0x8e1216), add: false, opacity: 0.7, life: 0.9 + Math.random() * 0.6, grow: 1.4, vel: v, drag: 2, rot: Math.random() * 6, spin: (Math.random() - 0.5), fadeIn: 0.02 });
  }
  for (let j = 0; j < 6; j++) {
    const a = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 6;
    sprite('splat', new THREE.Vector3(pos.x, pos.y, pos.z + 0.6), { size: (0.8 + Math.random() * 0.9) * k, color: pick(...REDS), add: false, opacity: 0.9, life: 0.35, grow: 1.4, vel: new THREE.Vector3(Math.cos(a) * sp, Math.sin(a) * sp + 2, 0), drag: 4, gravity: 12, rot: Math.random() * 6, fadeIn: 0.01 });
  }
}
// a pool of blood that slowly spreads under a corpse
export function bloodPool(x, z, size = 1.6) {
  if (TUNE.gore <= 0) return;
  const obj = new THREE.Mesh(FX.decalGeos[Math.floor(Math.random() * 16)], FX.poolMat);
  obj.position.set(x, 0.05, Math.max(-5, Math.min(4.8, z)));
  obj.rotation.y = Math.random() * 6.28; obj.scale.set(0.01, 1, 0.01);
  R.fx.add(obj);
  FX.pools.push({ obj, t: 0, dur: 3 + Math.random() * 2, sx: size * (1 + Math.random() * 0.5), sz: size * (1.4 + Math.random() * 0.4) });
  while (FX.pools.length > 24) { const o = FX.pools.shift(); o.obj.parent?.remove(o.obj); }
}

// ---------- The gifts, in the 3D look (Kenney Particle Pack, CC0, atlas 3) ----------
// Every gift has its own mark: a turning sigil where it takes hold, and a shape that says what it does.
const G = 0x9dffb0, G2 = 0xc8ffd4, GD = 0x2f8a46;
const vv = (x, y, z) => new THREE.Vector3(x, y, z);
// a gift takes hold: a small turning sigil and a glint (replaces the old plain glint)
export function castSigilFx(pos, color = G, size = 1.5) {
  if (LOOK25) return castGlint(pos);
  sprite('sigil5', pos, { size: size * 1.3, color, life: 0.5, grow: 0.35, spin: 2.5, opacity: 0.8, fadeIn: 0.05 });
  sprite('flareStar', pos, { size: size * 0.9, color: G2, life: 0.22, grow: 0.3, opacity: 0.9, fadeIn: 0.01 });
  sprite('aura', pos, { size: size * 1.6, color, life: 0.35, grow: 0.25, opacity: 0.35, spin: 1, fadeIn: 0.02 });
}
// Grasp takes a body: a hard ring snaps shut around it, a seven-point sigil under its feet
export function graspStartFx(c, floor) {
  if (LOOK25) return;
  sprite('ringHard', c, { size: 2.2, color: G, life: 0.3, grow: -0.6, opacity: 0.6, fadeIn: 0.01 });
  sprite('arcB', c, { size: 2.2, color: G2, life: 0.18, grow: 0.2, flicker: 1, rot: Math.random() * 6, fadeIn: 0.01 });
  floorFx('sigil7', floor, { size: 2.6, color: G, life: 0.9, grow: 0.15, spin: 2, opacity: 0.6 });
}
// while a body is held: now and then a little crackle of worm-lightning on it
export function graspHoldFx(c) {
  if (LOOK25) return;
  if (Math.random() < 0.06) sprite(Math.random() < 0.5 ? 'arc' : 'arcB', c, { size: 1.4 + Math.random() * 0.8, color: G2, life: 0.1, grow: 0, flicker: 1, rot: Math.random() * 6, opacity: 0.8, fadeIn: 0.01 });
}
// Hurl lets go: a crescent of force thrown the way the body flies
export function hurlReleaseFx(c, vel) {
  if (LOOK25) return;
  const sp = Math.hypot(vel.x, vel.y); if (sp < 10) return;
  const ang = Math.atan2(vel.y, vel.x);
  sprite('crescent', c, { size: 2.2 + sp * 0.04, color: G, life: 0.26, grow: 0.7, rot: ang - Math.PI / 4, opacity: 0.85, fadeIn: 0.01, vel: vel.clone().multiplyScalar(0.12), drag: 4 });
  sprite('ringBand', c, { size: 1.2, color: G2, life: 0.22, grow: 2.2, opacity: 0.55, fadeIn: 0.01 });
}
// a thrown body lands hard: a band of shock and a pale flare
export function hurlImpactFx(pos, k = 1) {
  if (LOOK25) return throwHit(pos, k);
  sprite('ringBand', vv(pos.x, pos.y, pos.z + 0.6), { size: 1.4 * k, color: G, life: 0.3, grow: 2.4, opacity: 0.6, fadeIn: 0.01 });
  floorFx('halo', pos, { size: 2.4 * k, color: G, life: 0.45, grow: 0.9, opacity: 0.55 });
}
// Rend: red crescents tear across the body, a hot flare where it gives
export function rendFx(c) {
  for (let j = 0; j < 2; j++) sprite('crescent', c, { size: 2.4 + j * 0.6, color: j ? 0xff5040 : 0xffd0c0, life: 0.22 + j * 0.06, grow: 0.5, rot: Math.random() * 6, spin: (j ? -1 : 1) * 9, opacity: 0.9, fadeIn: 0.01 });
  sprite('flareStar', c, { size: 2.2, color: 0xffb0a0, life: 0.18, grow: 0.4, fadeIn: 0.01 });
  sprite('aura', c, { size: 3, color: 0xa01010, add: false, life: 0.5, grow: 0.6, opacity: 0.35, fadeIn: 0.02 });
}
// Ground: the Eye presses down: a column of light falls, a five-point circle burns into the floor, a shock band runs out
export function groundFx(pos) {
  if (LOOK25) return floorFx('scorch', pos, { size: 2.2, color: 0x0a0f0b, add: false, life: 3, grow: 0.1, opacity: 0.6 });
  sprite('boltLong', vv(pos.x, 4.5, pos.z + 0.6), { w: 1.6, h: 9, color: G2, life: 0.2, grow: 0, flicker: 1, opacity: 0.7, fadeIn: 0.01 });
  sprite('aura', vv(pos.x, 1.2, pos.z + 0.6), { w: 2.6, h: 4, color: G, life: 0.35, grow: 0.3, opacity: 0.45, fadeIn: 0.01 });
  floorFx('sigil5', pos, { size: 4.2, color: G, life: 1.4, grow: 0.1, spin: -1.2, opacity: 1 });
  floorFx('halo', pos, { size: 3.6, color: GD, life: 1.2, grow: 0.15, opacity: 0.8 });
  floorFx('ringBand', pos, { size: 1.5, color: G2, life: 0.45, grow: 3.2, opacity: 0.7 });
  floorFx('scorch', pos, { size: 2.2, color: 0x0a0f0b, add: false, life: 3, grow: 0.1, opacity: 0.6 });
}
// a stomp on a pinned body: a smaller circle and shock
export function stompFx(pos, n = 1) {
  if (LOOK25) return;
  floorFx('halo', pos, { size: 1.6 + n * 0.25, color: G, life: 0.4, grow: 1.4, opacity: 0.7 });
  sprite('flareStar', vv(pos.x, 0.6, pos.z + 0.6), { size: 1.4, color: G2, life: 0.15, grow: 0.3, fadeIn: 0.01 });
}
// Vortex: a dark aura turning against the swirl, a seven-point sigil spinning at its heart, arcs crackling at the rim.
// Returns an updater for the caller to run each frame with the vortex's state.
export function vortexOpenFx(pos, radius) {
  if (LOOK25) return;
  sprite('ringHard', vv(pos.x, pos.y, pos.z + 0.4), { size: radius * 0.6, color: G2, life: 0.35, grow: 3, opacity: 0.8, fadeIn: 0.01 });
  sprite('flareStar', vv(pos.x, pos.y, pos.z + 0.4), { size: radius * 0.8, color: G2, life: 0.25, grow: 0.4, fadeIn: 0.01 });
}
export function vortexTickFx(pos, radius, fury = 1) {
  if (LOOK25) return;
  if (Math.random() < 0.35) sprite('auraB', vv(pos.x, pos.y, pos.z + 0.3), { size: radius * 2.1, color: GD, life: 0.5, grow: -0.15, spin: -3 * fury, rot: Math.random() * 6, opacity: 0.35, fadeIn: 0.15 });
  if (Math.random() < 0.12) sprite('sigil7', vv(pos.x, pos.y, pos.z + 0.35), { size: radius * 0.9, color: G, life: 0.6, grow: 0, spin: 5 * fury, rot: Math.random() * 6, opacity: 0.5, fadeIn: 0.2 });
  if (Math.random() < 0.18 * fury) { const a = Math.random() * 6.28, r = radius * (0.7 + Math.random() * 0.3); sprite(Math.random() < 0.5 ? 'arc' : 'arcB', vv(pos.x + Math.cos(a) * r, pos.y + Math.random() * 0.8, pos.z + Math.sin(a) * r), { size: 1.2 + Math.random(), color: G2, life: 0.12, grow: 0, flicker: 1, rot: a, fadeIn: 0.01 }); }
}
// Leech: a red sigil marks each drained body; the host glows red as it drinks
export function leechMarkFx(c) {
  if (LOOK25) return;
  sprite('sigil7', c, { size: 1.8, color: 0xff3a3a, life: 0.8, grow: 0.2, spin: -3, opacity: 0.75, fadeIn: 0.05 });
  sprite('ringHard', c, { size: 2.6, color: 0xff5050, life: 0.3, grow: -0.6, opacity: 0.7, fadeIn: 0.01 });
}
export function leechDrinkFx(c) { if (!LOOK25) sprite('aura', c, { size: 2.2, color: 0xff2a2a, life: 0.35, grow: 0.3, opacity: 0.3, spin: 1, fadeIn: 0.05 }); }
// Smite: the Eye marks the spot (a circle on the floor), then textured bolts, side-arcs and a scorched ring
export function smiteMarkFx(x, R0, z = 0) { if (LOOK25) return; floorFx('sigil7', vv(x, 0, z), { size: R0 * 2, color: G, life: 0.55, grow: -0.25, spin: 4, opacity: 1, fadeIn: 0.3 }); floorFx('halo', vv(x, 0, z), { size: R0 * 1.8, color: G, life: 0.55, grow: -0.4, opacity: 0.7, fadeIn: 0.3 }); }
export function smiteStrikeFx(x, R0, z = 0) {
  if (LOOK25) return;
  for (let j = 0; j < 2; j++) sprite('boltLong', vv(x + (Math.random() - 0.5) * 0.5, 9, z + 0.7), { w: 2.4, h: 19, color: j ? G : 0xffffff, life: 0.26, grow: 0, flicker: 1, opacity: 0.95, fadeIn: 0.01 });
  for (let j = 0; j < 3; j++) sprite('boltSide', vv(x + (j - 1) * R0 * 0.6, 0.5 + Math.random() * 0.4, z + 0.8), { w: R0 * 1.4, h: 0.9, color: G2, life: 0.18, grow: 0.2, flicker: 1, rot: (Math.random() - 0.5) * 0.4, fadeIn: 0.01 });
  sprite('flareStar', vv(x, 0.8, z + 0.8), { size: R0 * 2, color: 0xffffff, life: 0.2, grow: 0.4, fadeIn: 0.01 });
  floorFx('ringBand', vv(x, 0, z), { size: R0, color: G2, life: 0.5, grow: 2.4, opacity: 0.8 });
  floorFx('scorch', vv(x, 0, z), { size: R0 * 1.4, color: 0x050806, add: false, life: 5, grow: 0.05, opacity: 0.7 });
}
// Sever: a bright seam with flares along its length
export function severFx(A, B) {
  if (LOOK25) return;
  for (let j = 0; j < 6; j++) {
    const u = 0.2 + j * 0.12, p = A.clone().lerp(B, u); p.z += 0.4;
    if (Math.abs(p.x) > 19 || p.y < 0 || p.y > 9) continue;
    sprite('flareStar', p, { size: 0.9 + Math.random() * 0.6, color: j % 2 ? 0xffffff : G2, life: 0.18 + Math.random() * 0.1, grow: 0.2, fadeIn: 0.01, rot: Math.atan2(B.y - A.y, B.x - A.x) });
  }
}
// Boil: the burst is a red flare, a ring, a cloud of steam and the last bubbles flying off
export function boilBurstFx(c) {
  if (LOOK25) return skullBurst(c);
  sprite('flareStar', c, { size: 3.6, color: 0xffc0a0, life: 0.22, grow: 0.4, fadeIn: 0.01 });
  sprite('ringBand', c, { size: 1.6, color: 0xff4a2a, life: 0.3, grow: 3, opacity: 0.45, fadeIn: 0.01 });
  for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28; sprite('puff', c, { size: 1.5, color: 0x9a8f88, add: false, opacity: 0.3, life: 1.1, grow: 1.7, vel: vv(Math.cos(a) * 4, Math.sin(a) * 3 + 1, 0), drag: 3, rot: Math.random() * 6, fadeIn: 0.02 }); }
  for (let j = 0; j < 12; j++) { const a = Math.random() * 6.28, k = 3 + Math.random() * 5; sprite('halo', c, { size: 0.25 + Math.random() * 0.35, color: 0xffb090, life: 0.4 + Math.random() * 0.3, grow: 0.8, vel: vv(Math.cos(a) * k, Math.sin(a) * k + 1.5, 0), drag: 2, fadeIn: 0.02 }); }
}
// Summon Thrall: a green sigil turns where one climbs out
export function puppetFx(c) {
  sprite('sigil7', c, { size: 2.6, color: G, life: 0.6, grow: -0.4, spin: 6, opacity: 0.9, fadeIn: 0.02 });
  sprite('cross', c, { size: 2.4, color: G2, life: 0.3, grow: 0.3, fadeIn: 0.01 });
}

// Blink: the body goes out where it stood, and a soft beam and a ring on the floor show where it stands now
export function blinkFx(from, to) {
  if (LOOK25) { gate(from, 0, 0.12); gate(to, 0.04, 0.4); return; }
  sprite('flareStar', vv(from.x, 1.1, from.z + 0.6), { size: 2.4, color: G2, life: 0.2, grow: 0.3, opacity: 0.8, fadeIn: 0.01 });
  sprite('glow', vv(to.x, 4, to.z - 0.3), { w: 1.5, h: 17, color: G, life: 0.5, grow: -0.35, opacity: 0.6, fadeIn: 0.01 });
  sprite('ringHard', vv(to.x, 1.1, to.z + 0.6), { size: 3, color: G2, life: 0.25, grow: -0.6, opacity: 0.7, fadeIn: 0.01 });
  floorFx('ringHard', to, { size: 3, color: G, life: 0.9, grow: 0.25, opacity: 1, fadeIn: 0.02 });
  floorFx('halo', to, { size: 3.4, color: GD, life: 0.9, grow: 0.2, opacity: 0.8, fadeIn: 0.02 });
}
// while the shadow stands: motes that rise out of it. (bare: the old 2D look has no mesh to copy, so there the shadow is a standing glow)
export function blinkTickFx(pos, bare) {
  if (bare && Math.random() < 0.3) sprite('glow', vv(pos.x, 1.05, pos.z + 0.2), { w: 1.3, h: 2.7, color: G, life: 0.4, grow: 0, opacity: 0.5 });
  if (Math.random() < 0.4) sprite('glow', vv(pos.x + (Math.random() - 0.5) * 0.9, 0.1 + Math.random() * 0.9, pos.z + 0.3), { size: 0.07 + Math.random() * 0.08, color: G2, life: 0.8, grow: -0.4, opacity: 0.9, vel: vv(0, 0.9 + Math.random(), 0) });
}
export function blinkHitFx(c, side) { sprite('crescent', c, { size: 1.7, color: G2, life: 0.2, grow: 0.5, rot: side > 0 ? 0 : Math.PI, opacity: 0.8, fadeIn: 0.01 }); sprite('puff', c, { size: 1.1, color: GD, life: 0.45, grow: 0.9, opacity: 0.5, vel: vv(side * 1.6, 0.5, 0), drag: 2 }); }
export function blinkFadeFx(pos) { for (let j = 0; j < 5; j++) sprite('puff', vv(pos.x + (Math.random() - 0.5) * 0.5, 0.4 + j * 0.35, pos.z + 0.3), { size: 0.9, color: GD, life: 0.6, grow: 0.9, opacity: 0.45, vel: vv((Math.random() - 0.5) * 0.8, 0.7, 0), rot: Math.random() * 6 }); }
// the third level: the shadow bursts
export function blinkBurstFx(pos, reach) {
  if (LOOK25) return shadowBurst(pos);
  const c = vv(pos.x, 1.1, pos.z + 0.6);
  sprite('flareStar', c, { size: 4.4, color: 0xffffff, life: 0.25, grow: 0.4, fadeIn: 0.01 });
  sprite('burst', c, { size: 3.4, color: G2, life: 0.35, grow: 0.7, opacity: 0.9, rot: Math.random() * 6, fadeIn: 0.01 });
  sprite('glow', c, { size: 5, color: G, life: 0.4, grow: 0.3, opacity: 0.7, fadeIn: 0.01 });
  floorFx('ringBand', pos, { size: reach * 0.7, color: G2, life: 0.5, grow: 1.9, opacity: 0.9, fadeIn: 0.02 });
  floorFx('halo', pos, { size: reach * 2, color: G, life: 0.6, grow: 0.1, opacity: 0.7, fadeIn: 0.02 });
}

export { addShake };
