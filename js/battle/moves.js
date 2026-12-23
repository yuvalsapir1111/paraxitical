// PARAXITICAL — Battle, movement on the floor of the box: steering the host, the dodge, who may strike and who circles,
// foes climbing out of the ground, keeping bodies apart, and framing it all for the camera.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R } from '../engine/render.js';
import { decal, ring, floatText, dustFx } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { LOOK25 } from '../sculpt/flag.js';
import { V, clamp, ARENA, BACK, FRONT, flat, toward } from './parts.js';

export const MOVE = {
  steer: 1.35, minSpeed: 3.6,   // steered steps are quicker than the body's own, never slower than this
  handsOff: 1.2,                // seconds without a key before the host fights by itself again
  dodgeSpeed: 13, dodgeT: 0.26, safeT: 0.34, dodgeCd: 1.3,
  strikers: 2,                  // melee foes that may strike the host at the same time (a Great One is always free to)
  ringNear: 2.7, ringFar: 3.7,  // where the others wait
};

export class BattleMoves {
  // ---------- steering ----------
  // the player's wish this frame: { x, z, on } while steering or just after, null when the body fights by itself
  readSteer(dt) {
    const app = this.game.ui.app, K = app?.keys;
    if (!LOOK25 || !K || this.inputLock || this.result || app.battle !== this) return null;
    const w = !this.game.devAllSpells; // with the developer's spell keys on, only the arrows steer
    const x = ((K.arrowright || (w && K.d)) ? 1 : 0) - ((K.arrowleft || (w && K.a)) ? 1 : 0), z = ((K.arrowdown || (w && K.s)) ? 1 : 0) - ((K.arrowup || (w && K.w)) ? 1 : 0);
    if (x || z) { this.steerT = MOVE.handsOff; this.steered = true; const l = Math.hypot(x, z); return { x: x / l, z: z / l, on: true }; }
    this.steerT = Math.max(0, (this.steerT || 0) - dt);
    return this.steerT > 0 ? { x: 0, z: 0, on: false } : null;
  }
  // under the player's hand: walk where told; strike by itself at anyone within the blade's reach
  hostSteered(h, m, target, dt) {
    const close = target && !(target.def?.flying && target.pos.y > 2.4) && flat(target.pos, h.pos) <= this.hostReach(target);
    if (m.on) { h.go(m.x, m.z, Math.max(MOVE.minSpeed, h.speed * MOVE.steer) * dt); h.mode = 'walk'; h.look(m.x, m.z); }
    else h.mode = this.grab || this.hostCast > 0 ? 'grip' : 'idle';
    if (target && (close || !m.on)) h.look(target.pos.x - h.pos.x, target.pos.z - h.pos.z);
    if (close && h.attackCd <= 0) { h.attackT = 0; h.hitDone = false; SFX.swing(clamp(h.cd / 0.9, 0.7, 1.4)); }
  }
  hostReach(e) { const h = this.host; return h.range * (this.hostData.traits.includes('longArm') ? 1.35 : 1) + (e?.weight === 'colossal' ? e.scale * 0.45 : 0); }

  // ---------- the dodge ----------
  // a quick sidestep the way the player steers, or straight away from the nearest foe. Nothing can touch the body in it
  dodge() {
    const h = this.host;
    if (!LOOK25 || h.dead || this.result || this.inputLock || this.hostPassive || this.dodgeCd > 0 || h.stun > 0 || h.pull) return;
    const s = this.readSteer(0); let x = s?.x || 0, z = s?.z || 0;
    if (!x && !z) {
      let near = null, nd = 1e9; for (const e of this.enemies) if (!e.dead && !(e.ally > 0)) { const d = flat(e.pos, h.pos); if (d < nd) { nd = d; near = e; } }
      if (near) { const t = toward(near.pos, h.pos); x = t.x; z = t.z; } else x = -h.hx;
    }
    this.steerT = MOVE.handsOff; this.dodgeCd = MOVE.dodgeCd; this.dodges = (this.dodges || 0) + 1;
    h.dash = { x, z, t: MOVE.dodgeT }; h.safeT = MOVE.safeT; h.attackT = -1; h.look(x, z);
    dustFx(h.pos, 5, 1.3); SFX.hurl?.();
    this.game.ui.tutorialDone?.('dodge');
  }
  // true while the dash carries the body
  updateDodge(h, dt) {
    if (this.dodgeCd > 0) this.dodgeCd -= dt;
    if (h.safeT > 0) h.safeT -= dt;
    const D = h.dash; if (!D) { h.lean = (h.lean || 0) * Math.max(0, 1 - dt * 12); return false; }
    D.t -= dt; const k = clamp(D.t / MOVE.dodgeT, 0, 1);
    h.go(D.x, D.z, MOVE.dodgeSpeed * (0.45 + 0.55 * k) * dt); h.mode = 'walk'; h.lean = 0.55 * Math.sin(Math.min(1, 1 - k + 0.15) * Math.PI);
    if (D.t <= 0) h.dash = null;
    return true;
  }
  slipped(h) {
    if (this.t - (this.slipT ?? -9) < 0.5) return;
    this.slipT = this.t; floatText(h.center.add(V(0, 0.9, 0)), 'DODGED', 'grey');
  }

  // ---------- the crowd ----------
  // The nearest melee foes strike; the others keep their distance and circle, so a crowd is a threat you can read
  // instead of a pile that kills in two seconds. A striker keeps its turn until it is stopped or left behind.
  pickAttackers() {
    if (!LOOK25) return;
    const h = this.host.pos, Q = [];
    for (const e of this.enemies) {
      const ok = !e.dead && !(e.ally > 0) && !e.boss && !e.def?.ranged && !e.def?.flying && !e.grabbed && !e.airborne && !(e.stun > 0) && !(e.down > 0) && !(e.rise > 0) && !e.dummy;
      if (!ok) { e.turn = false; continue; }
      const d = flat(e.pos, h); if (d > 6) e.turn = false;
      Q.push([d - (e.turn ? 1.6 : 0), e]);
    }
    Q.sort((a, b) => a[0] - b[0]);
    Q.forEach(([, e], i) => { const was = e.turn; e.turn = i < MOVE.strikers; if (e.turn && !was) e.attackCd = Math.max(e.attackCd, 0.25); });
  }
  mayStrike(e) { return !LOOK25 || e.turn || !!e.boss || e.ally > 0 || e.attackT >= 0; }
  prowl(e, dt) {
    const h = this.host.pos, to = toward(h, e.pos), want = MOVE.ringNear + ((e.id * 0.37) % 1) * (MOVE.ringFar - MOVE.ringNear);
    if (to.d > want + 1.4) { e.go(-to.x, -to.z, e.speed * dt); e.mode = 'walk'; return; }
    // round the host, away from the nearest neighbour, so they spread all about it
    let side = e.id % 2 ? 1 : -1, nd = 2.4;
    for (const o of this.enemies) if (o !== e && !o.dead && !o.grabbed) { const d = flat(o.pos, e.pos); if (d < nd) { nd = d; side = Math.sign((o.pos.x - e.pos.x) * to.z - (o.pos.z - e.pos.z) * to.x) || side; } }
    const pull = clamp(want - to.d, -1, 1), tx = -to.z * side, tz = to.x * side;
    const x = to.x * pull + tx * 0.5, z = to.z * pull + tz * 0.5, b0 = e.pos.x, b1 = e.pos.z;
    e.go(x, z, e.speed * 0.55 * dt);
    e.mode = Math.hypot(e.pos.x - b0, e.pos.z - b1) > e.speed * 0.15 * dt ? 'walk' : 'idle';
  }
  // the moment before a blow falls: the body flares warm for a blink, so it can be stepped out of
  warnBlow(e) {
    e.body.setFlash?.(0.4, 0xffb060);
    if (e.boss || (e.scale || 1) >= 1.25) ring(V(e.pos.x + e.hx * e.range * 0.8, 0.08, e.pos.z + e.hz * e.range * 0.8), 0xc0502a, 1.2 * (e.scale || 1), 0.45);
  }

  // ---------- out of the ground ----------
  riseFrom(e) {
    const h = this.host.pos;
    e.pos.x = clamp(h.x + (Math.random() < 0.5 ? -1 : 1) * (3.5 + Math.random() * 4), -ARENA + 1.5, ARENA - 1.5);
    e.pos.z = h.z > -0.5 || Math.random() < 0.75 ? BACK + Math.random() * 0.8 : FRONT - Math.random() * 0.8;
    e.rise = 1; e.entering = 1.1; e.pos.y = -2.1 * e.scale; e.look(h.x - e.pos.x, h.z - e.pos.z);
    dustFx(V(e.pos.x, 0, e.pos.z), 7, 1.8, 0x3a2c1e); decal(e.pos.x, e.pos.z, 1.1);
  }
  updateRise(e, dt) {
    e.rise -= dt * 1.05; const k = clamp(1 - e.rise, 0, 1);
    e.pos.y = -2.1 * e.scale * (1 - k * k * (3 - 2 * k)); e.mode = k < 0.85 ? 'flail' : 'idle';
    if (Math.random() < dt * 14) dustFx(V(e.pos.x + (Math.random() - 0.5) * 0.8, 0, e.pos.z + 0.3), 1, 1.1, 0x3a2c1e);
    if (e.rise <= 0) { e.rise = 0; e.pos.y = 0; e.entering = 0; }
  }

  // ---------- room for everybody ----------
  separateFlat() {
    const L = this.enemies, h = this.host, up = (a) => !a.dead && !a.airborne && !a.grabbed && !(a.rise > 0);
    const part = (a, b, r, ka, kb) => {
      let dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d >= r) return;
      if (d < 0.01) { dx = Math.random() - 0.5; dz = Math.random() - 0.5; d = Math.hypot(dx, dz) || 1; }
      const p = (r - d) / d, sx = -dz * 0.25, sz = dx * 0.25; // pushed apart and a little sideways: they slip round each other
      a.pos.x -= (dx + sx) * p * ka; a.pos.z -= (dz + sz) * p * ka; b.pos.x += (dx + sx) * p * kb; b.pos.z += (dz + sz) * p * kb;
    };
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (!up(a)) continue;
      const flyA = a.pos.y > 1.6;
      for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (up(b) && flyA === b.pos.y > 1.6) part(a, b, 0.52 * (a.scale + b.scale), a.weight === 'colossal' ? 0 : 0.25, b.weight === 'colossal' ? 0 : 0.25); }
      if (!flyA && !(a.ally > 0) && !h.dead) part(h, a, 0.42 * (1 + a.scale), h.dash ? 0 : a.weight === 'colossal' ? 0.6 : 0.2, a.weight === 'colossal' ? 0 : 0.3);
      for (const p of this.props || []) if (!p.airborne && !p.grabbed && !flyA && a.weight !== 'colossal') part(p, a, 0.95 * a.scale, 0, 0.5);
      if (!(a.entering > 0)) a.keepIn(0.3);
    }
    if (!h.dead) for (const p of this.props || []) if (!p.airborne && !p.grabbed) part(p, h, 0.95, 0, 0.5);
    h.keepIn();
  }

  // ---------- the camera ----------
  // between the host and whoever it faces, stepping back when the fight spreads
  frameFight() {
    const h = this.host.pos; let sx = 0, sz = 0, w = 0, far = 0;
    for (const e of this.enemies) { if (e.dead || e.ally > 0) continue; const k = Math.max(0, 1 - flat(e.pos, h) / 13) + 0.05; sx += clamp(e.pos.x, -ARENA, ARENA) * k; sz += e.pos.z * k; w += k; }
    const mx = w ? sx / w : h.x, mz = w ? sz / w : h.z, held = this.grab?.actors[0]?.pos;
    let x = h.x * 0.68 + mx * 0.32, z = h.z * 0.6 + mz * 0.4;
    if (held) { x = x * 0.8 + held.x * 0.2; z = z * 0.8 + held.z * 0.2; }
    x = clamp(x, -6.5, 6.5);
    for (const e of this.enemies) if (!e.dead && !(e.ally > 0) && !(e.entering > 0)) { const d = Math.abs(e.pos.x - x); if (d < 12) far = Math.max(far, d + 0.6 + (e.boss ? 2 : 0)); }
    R.camTargetX = x; R.camTargetZ = z; const giant = this.enemies.some(e => e.boss && !e.dead && e.scale > 1.6);
    R.spread = clamp(Math.max(far, Math.abs(h.x - x) + 2) / 10.5, giant || held ? 1.08 : 1, 1.15);
    R.lift = held || this.enemies.some(e => e.airborne && e.pos.y > 2.5) ? 1.5 : giant ? 1.1 : 0.45; // room above for whoever is held up or flying
  }
}
