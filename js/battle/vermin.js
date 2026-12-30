// PARAXITICAL — vermin: the bugs that live in the Flesh Colossus. They crawl in and out of all his mouths; he spits them at the body,
// and those that nobody kills run back and are eaten, and heal him (eatBug). A Maggot Novice bursts into a few of its own (foes.js).
// They are no enemies: nothing aims at them and no wave waits for them. Whatever strikes the ground near them kills them (squash).
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { blood, decal, floatText, sprite } from '../engine/fx.js';
import { SFX, sfxAt } from '../engine/audio.js';
import { V, ARENA, clamp } from './parts.js';

// how many come out at once (more in his second half), how long they hunt before they run back (s), what one eaten bug heals (share of his
// health), what one bite costs the body, how often they bite (s)
export const VERMIN = { spew: 8, more: 4, hunt: 5.5, heal: 0.017, bite: 0.7, every: 0.7 };
const MOST = 72, FLOOR = 0.03, rnd = (a, b) => a + Math.random() * (b - a);

// ---------- how a bug looks: one shape for all of them, a unit long, its head to +x ----------
let GEO = null, MAT = null;
function bugGeo() {
  if (GEO) return GEO;
  const P = [], N = [], C = [], I = [];
  const put = (g, m, c) => { const o = P.length / 3; g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(...c); } for (const k of g.index.array) I.push(k + o); };
  const M = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
  const ball = () => new THREE.SphereGeometry(1, 9, 7), rod = () => new THREE.CylinderGeometry(1, 0.5, 1, 4), shell = [0.055, 0.02, 0.014], meat = [0.2, 0.045, 0.035], black = [0.022, 0.012, 0.01];
  put(ball(), M(-0.17, 0.13, 0, 0.33, 0.13, 0.2), shell); put(ball(), M(-0.17, 0.165, 0, 0.3, 0.115, 0.012), black); // the wing cases and the seam between them
  put(ball(), M(0.17, 0.12, 0, 0.13, 0.1, 0.14), meat); put(ball(), M(0.34, 0.1, 0, 0.1, 0.075, 0.095), shell);
  for (const z of [1, -1]) {
    put(ball(), M(0.39, 0.13, 0.06 * z, 0.03, 0.03, 0.03), [0.5, 0.2, 0.05]); put(rod(), M(0.47, 0.08, 0.035 * z, 0.016, 0.13, 0.016, 0, 0.3 * z, -1.4), black);
    for (let i = 0; i < 3; i++) { const x = 0.16 - 0.17 * i; put(rod(), M(x, 0.15, 0.2 * z, 0.017, 0.2, 0.017, z * 1.1, 0, 0.25 - 0.25 * i), black); put(rod(), M(x + 0.06 - 0.06 * i, 0.09, 0.33 * z, 0.013, 0.24, 0.013, -z * 0.55, 0, 0.2 - 0.2 * i), black); }
  }
  GEO = new THREE.BufferGeometry(); GEO.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); GEO.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); GEO.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); GEO.setIndex(I);
  return GEO;
}
function herd(n) {
  const m = new THREE.InstancedMesh(bugGeo(), MAT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.15 }), n);
  m.frustumCulled = false; m.count = 0; m.raycast = () => {}; return m;
}
export const verminSample = () => { const m = herd(1); m.count = 1; return m; }; // (js/engine/warm.js builds their program ahead of time)

// ---------- his mouths, and what crawls out of them ----------
// where they are on the sculpt [x, y, z, how wide], the great one in his chest first; the one in his face hangs on the head
const MOUTHS = [[0.37, 0.183, 0, 0.15], [0.21, 0.306, 0.327, 0.1], [0.206, 0.268, -0.34, 0.11], [0.265, 0.067, 0.244, 0.09], [0.272, 0.041, -0.236, 0.1], [0.311, -0.034, 0.001, 0.08], [0.103, 0.094, -0.375, 0.09], [0.244, 0.388, 0.177, 0.07], [0.234, 0.401, -0.184, 0.06],
  [0.159, -0.081, 0.273, 0.07], [0.165, -0.091, -0.26, 0.07], [-0.098, 0.177, 0.371, 0.08], [-0.114, 0.202, -0.366, 0.08], [-0.055, -0.039, 0.347, 0.07], [-0.047, 0.593, 0.232, 0.08], [-0.07, 0.595, -0.245, 0.09], [-0.263, 0.596, 0.035, 0.08]];
const own = (v) => V(-v.z, v.y, v.x); // sculpt axes -> the joint's own
const mouthOf = (e, m, out = 0) => e.body.torso.localToWorld(V(-m[2], m[1], m[0] + out));

// the skin as a cloud of points to walk on: skin(p) is the nearest place on it and the way it faces, or null when p is off it
const SKINS = new WeakMap();
function skinOf(geo) {
  if (SKINS.has(geo)) return SKINS.get(geo);
  const p = geo.attributes.position, n = geo.attributes.normal, C = 0.035, H = new Map(), key = (x, y, z) => (x + 64) * 16384 + (y + 64) * 128 + z + 64;
  for (let i = 0; i < p.count; i++) { const k = key(Math.floor(p.getX(i) / C), Math.floor(p.getY(i) / C), Math.floor(p.getZ(i) / C)); if (!H.has(k)) H.set(k, []); H.get(k).push(i); }
  const skin = (v, P, N) => {
    const cx = Math.floor(v.x / C), cy = Math.floor(v.y / C), cz = Math.floor(v.z / C); let w = 0; P.set(0, 0, 0); N.set(0, 0, 0);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const i of H.get(key(cx + a, cy + b, cz + c)) || []) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = (x - v.x) ** 2 + (y - v.y) ** 2 + (z - v.z) ** 2, k = 1 / (d * d + 1e-8); // the nearest points weigh by far the most
      w += k; P.x += x * k; P.y += y * k; P.z += z * k; N.x += n.getX(i) * k; N.y += n.getY(i) * k; N.z += n.getZ(i) * k;
    }
    if (!w) return false; P.multiplyScalar(1 / w); N.normalize(); return true;
  };
  SKINS.set(geo, skin); return skin;
}
const _p = V(), _n = V(), _w = V(), _x = V(), _y = V(), _z = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V();
export function infest(body, n = 30) {
  const geo = body.fused?.flatMap(f => f.parts).find(p => p.id === 'torso')?.geo; if (!geo) return;
  const skin = skinOf(geo), mesh = herd(n), L = Array.from({ length: n }, (_, i) => ({ mo: MOUTHS[i % MOUTHS.length], wait: rnd(0, 4), size: rnd(0.06, 0.1), v: rnd(0.09, 0.18), a: rnd(0, 6.28), turn: i % 2, p: null }));
  body.torso.add(mesh); body.crawlers = mesh;
  const an = body.animate.bind(body); let odd = 0;
  body.animate = (dt, st) => {
    an(dt, st); if (!body.torso.parent) return; odd ^= 1; let k = 0;
    for (const c of L) {
      if ((c.wait -= dt) > 0) continue;
      if (!c.p) { // it comes out of the dark of a mouth
        const o = V(c.mo[0], c.mo[1], c.mo[2]); c.out = V(o.x, 0, o.z).normalize(); c.p = o.addScaledVector(c.out, -0.07); c.n = c.out.clone(); c.h = V(rnd(-0.5, 0.5), rnd(-0.7, 1.3), rnd(-1, 1)).normalize(); c.way = 0; c.life = rnd(4, 9);
      }
      if (c.way < 0.09) { c.way += c.v * dt * 0.9; c.p.addScaledVector(c.out, c.v * dt * 0.9).addScaledVector(c.h, c.v * dt * 0.5); }
      else {
        c.a += rnd(-4.5, 4.5) * dt; c.h.addScaledVector(_x.crossVectors(c.n, c.h).normalize(), Math.sin(c.a) * 2.2 * dt).normalize();
        _w.copy(c.p).addScaledVector(c.h, c.v * (Math.sin(c.a * 3) > 0.8 ? 0.05 : 1) * dt); // now and then it stops, and listens
        if (c.turn !== odd) c.p.copy(_w); // (each looks for the skin every second frame)
        else if (skin(_w, _p, _n)) { c.p.lerp(_p, 0.8); c.n.lerp(_n, 0.4).normalize(); c.h.addScaledVector(c.n, -c.h.dot(c.n)).normalize(); } else c.h.negate();
        if ((c.life -= dt) < 0) { c.p = null; c.wait = rnd(0.3, 2); c.mo = MOUTHS[Math.floor(Math.random() * MOUTHS.length)]; continue; }
      }
      const grow = Math.min(1, c.life * 2); // (it slips back under the skin)
      _y.copy(own(c.n)); _x.copy(own(c.h)); _x.addScaledVector(_y, -_x.dot(_y)).normalize(); _z.crossVectors(_x, _y);
      mesh.setMatrixAt(k++, _m.makeBasis(_x, _y, _z).scale(_s.setScalar(c.size * grow)).setPosition(own(c.p)));
    }
    mesh.count = k; mesh.instanceMatrix.needsUpdate = true;
  };
}

export class BattleVermin {
  addBug(p, v, o = {}) {
    const B = this.bugs ||= { list: [], mesh: herd(MOST), biteT: 0 }; if (B.list.length >= MOST) return;
    if (!B.mesh.parent) R.fx.add(B.mesh);
    B.list.push({ p: p.clone(), v: v.clone(), st: 'air', t: 0, size: rnd(0.3, 0.42), sp: rnd(2.2, 3.4), a: rnd(0, 6.28), spin: rnd(-9, 9), z: rnd(-0.55, 0.55), late: Math.random(), life: 6, dmg: VERMIN.bite, home: null, ...o });
  }
  // he bends forward and it pours out of him (called while he does: bosses.js)
  spewBug(e) {
    const m = MOUTHS[Math.random() < 0.6 ? 0 : 1 + Math.floor(Math.random() * 7)], p = mouthOf(e, m, 0.05), way = Math.sign(this.host.pos.x - e.pos.x) || 1;
    this.addBug(p, V(way * rnd(2.5, 7), rnd(1.5, 4), rnd(-1, 1)), { home: e, dmg: VERMIN.bite * this.bossPow() });
    blood(p, 5, V(way, 0.3, 0), 5, 0.8); sfxAt(p.x, R.camX || 0); SFX.squelch(0.7);
  }
  eatBug(e) {
    const heal = e.hpMax * VERMIN.heal; e.hp = Math.min(e.hpMax, e.hp + heal); e.boss.eatT = 0.35; e.boss.fed = (e.boss.fed || 0) + heal;
    this.game.ui.bossBar(null, null, e.hp / e.hpMax);
    sprite('glow', mouthOf(e, MOUTHS[0], 0.1), { size: 1.6, color: 0xff6a28, life: 0.3, opacity: 0.5, grow: 0.4 });
    if (this.t - (e.boss.chewT ?? -9) > 0.6) { e.boss.chewT = this.t; SFX.chomp(); floatText(e.center.add(V(0, 2.4, 0)), '+' + Math.round(e.boss.fed), 'red'); e.boss.fed = 0; }
  }
  // everything of theirs within r of x is crushed. How many
  squash(x, r) {
    const B = this.bugs; if (!B?.list.length) return 0;
    let n = 0; B.list = B.list.filter(o => { if (o.st === 'climb' || Math.abs(o.p.x - x) > r || o.p.y > 1.6) return true; n++; blood(o.p, 5, V(0, 1, 0), 3, 0.8); decal(o.p.x, o.p.z, 0.25); return false; });
    if (n) { sfxAt(x, R.camX || 0); SFX.squelch(Math.min(1.2, 0.5 + n * 0.12)); }
    return n;
  }
  updateVermin(dt) {
    const B = this.bugs; if (!B || !B.list.length && !B.mesh.count) return;
    const h = this.host; let biting = 0, k = 0;
    B.list = B.list.filter(o => {
      o.t += dt; const p = o.p, was = p.x, home = o.home && !o.home.dead ? o.home : null; let run = 0;
      if (o.st === 'air') { o.v.y -= 15 * dt; p.addScaledVector(o.v, dt); if (p.y < FLOOR && o.v.y < 0) { p.y = FLOOR; o.st = 'run'; } }
      else if (o.st === 'run') {
        if (home && o.t > VERMIN.hunt + o.late * 1.4) o.st = 'home';
        else if (this.result || !home && o.t > o.life) { blood(p, 2, V(0, 1, 0), 2, 0.5); return false; }
        const dx = h.pos.x - p.x, go = Math.sin(o.t * 5 + o.late * 40) > 0.75 ? 0.15 : 1;
        if (Math.abs(dx) > 0.35 + o.late * 0.4 || h.dead) run = (h.dead ? Math.sin(o.a + o.t) : Math.sign(dx)) * o.sp * go; else { biting += o.dmg; p.y = FLOOR + Math.abs(Math.sin(o.t * 14 + o.a)) * 0.12; }
      } else if (o.st === 'home') {
        if (!home) o.st = 'run'; else { const dx = home.pos.x + (o.late - 0.5) * 0.9 - p.x; if (Math.abs(dx) < 0.25) { o.st = 'climb'; o.k = 0; o.from = p.clone(); o.mo = MOUTHS[Math.floor(o.late * 9)]; } else run = Math.sign(dx) * o.sp * 1.7; }
      } else { // up his robe and into a mouth
        if (!home) { o.st = 'air'; o.v.set(0, 1, 0); } else { o.k += dt / 0.6; p.copy(o.from).lerp(mouthOf(home, o.mo), Math.min(1, o.k)); p.z += Math.sin(Math.min(1, o.k) * Math.PI) * 0.5; if (o.k >= 1) { this.eatBug(home); return false; } }
      }
      if (run) { p.x = clamp(p.x + run * dt, -ARENA, ARENA); p.y = FLOOR; p.z += (o.z + Math.sin(o.t * 6 + o.a) * 0.15 - p.z) * Math.min(1, dt * 3); }
      if (k < MOST) {
        if (o.st === 'air') _q.setFromEuler(new THREE.Euler(o.t * o.spin, 0, o.t * o.spin * 0.7)); else if (o.st === 'climb') _q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
        else { if (Math.abs(p.x - was) > 1e-4) o.yaw = p.x > was ? 0 : Math.PI; _q.setFromEuler(new THREE.Euler(0, (o.yaw || 0) + Math.sin(o.t * 9 + o.a) * 0.35, 0)); }
        B.mesh.setMatrixAt(k++, _m.compose(p, _q, _s.setScalar(o.size)));
      }
      return true;
    });
    B.mesh.count = k; B.mesh.instanceMatrix.needsUpdate = true;
    if (biting && (B.biteT -= dt) <= 0) { B.biteT = VERMIN.every; this.hurtHost(Math.min(biting, VERMIN.bite * 7), null, true); }
  }
  clearVermin() { this.bugs?.mesh.removeFromParent(); this.bugs?.mesh.dispose(); this.bugs = null; }
}
