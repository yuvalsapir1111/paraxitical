// PARAXITICAL — Battle, movement along the line of the fight: who may strike and who waits,
// foes climbing out of the ground, keeping bodies apart, and framing it all for the camera.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R } from '../engine/render.js';
import { decal, ring, dustFx } from '../engine/fx.js';
import { LOOK25 } from '../sculpt/flag.js';
import { V, clamp, ARENA, LANE, flat, toward } from './parts.js';

export const MOVE = {
  strikers: 2,                  // melee foes that may strike the host at the same time (a Great One is always free to)
  waitNear: 2.7, waitGap: 1.4, waitFar: 10, // where the others wait: how far off the first stands, and the room between two
  crowdBlows: 1.4,              // on one line the body wastes no steps and fewer foes reach it: their blows land this much harder, so a fight costs what it did
};

export class BattleMoves {
  // The body walks and strikes by itself; the player has only the mouse (December 24, Ofek: the steering keys and the dodge are gone)
  hostReach(e) { const h = this.host; return h.range * (this.hostData.traits.includes('longArm') ? 1.35 : 1) + (e?.weight === 'colossal' ? e.scale * 0.45 : 0); }

  // ---------- the crowd ----------
  // The nearest melee foe on each side strikes (two from one side when the other is empty); the rest wait in a row behind it,
  // so a crowd is a threat you can read instead of a pile that kills in two seconds. A striker keeps its turn until it is stopped or left behind.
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
    const side = (e) => (e.pos.x < h.x ? 0 : 1), first = [0, 1].map(s => Q.find(q => side(q[1]) === s)).filter(Boolean);
    const strike = new Set([...first, ...Q].slice(0, MOVE.strikers + first.length).map(q => q[1])), row = [0, 0]; let n = 0;
    for (const e of strike) if (n++ >= MOVE.strikers) strike.delete(e);
    for (const [, e] of Q) { const was = e.turn; e.turn = strike.has(e); if (e.turn && !was) e.attackCd = Math.max(e.attackCd, 0.25); if (!e.turn) e.row = row[side(e)]++; }
  }
  mayStrike(e) { return !LOOK25 || e.turn || !!e.boss || e.ally > 0 || e.attackT >= 0; }
  // wait for a turn: a place in the row behind the one who strikes
  waitTurn(e, dt) {
    const h = this.host.pos, to = toward(h, e.pos), off = Math.min(MOVE.waitFar, MOVE.waitNear + (e.row || 0) * MOVE.waitGap) - to.d;
    e.mode = Math.abs(off) > (e.mode === 'walk' ? 0.1 : 0.45) ? 'walk' : 'idle';
    if (e.mode === 'walk') e.go(Math.sign(off) * to.x, 0, Math.min(Math.abs(off), e.speed * (off < -1.4 ? 1 : 0.55) * dt));
  }
  // the moment before a blow falls: the body flares warm for a blink, so the worm can pull it away in time
  warnBlow(e) {
    e.body.setFlash?.(0.4, 0xffb060);
    if (e.boss || (e.scale || 1) >= 1.25) ring(V(e.pos.x + e.hx * e.range * 0.8, 0.08, e.pos.z + e.hz * e.range * 0.8), 0xc0502a, 1.2 * (e.scale || 1), 0.45);
  }

  // ---------- out of the ground ----------
  riseFrom(e) {
    const h = this.host.pos;
    e.pos.x = clamp(h.x + (Math.random() < 0.5 ? -1 : 1) * (3.5 + Math.random() * 4), -ARENA + 1.5, ARENA - 1.5);
    e.pos.z = LANE;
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
  separateLine() {
    const L = this.enemies, h = this.host, up = (a) => !a.dead && !a.airborne && !a.grabbed && !(a.rise > 0);
    const part = (a, b, r, ka, kb) => {
      const dx = b.pos.x - a.pos.x, d = Math.abs(dx); if (d >= r) return;
      const p = (r - d) * (Math.sign(dx) || (a.id < b.id ? 1 : -1));
      a.pos.x -= p * ka; b.pos.x += p * kb;
    };
    const past = (a, big) => (h.pos.x - big.pos.x) * (a.pos.x - big.pos.x) < 0; // a small foe with a Great One between it and the host walks on past it
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (!up(a)) continue;
      const flyA = a.pos.y > 1.6, bigA = a.weight === 'colossal';
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j], bigB = b.weight === 'colossal'; if (!up(b) || flyA !== b.pos.y > 1.6) continue;
        if (bigA !== bigB && past(bigA ? b : a, bigA ? a : b)) continue;
        if (a.ally > 0 !== b.ally > 0 && !bigA && !bigB) { part(a, b, 0.42 * (a.scale + b.scale), 0.2, 0.2); continue; } // a puppet and its prey stand toe to toe
        part(a, b, 0.6 * (a.scale + b.scale), bigA ? 0 : 0.25, bigB ? 0 : 0.25);
      }
      if (!flyA && !(a.ally > 0) && !h.dead) part(h, a, 0.42 * (1 + a.scale), bigA ? 0.6 : 0.2, bigA ? 0 : 0.3);
      if (!(a.entering > 0)) a.keepIn(0.3);
    }
    h.keepIn();
  }
  // whatever pushed them, every body and object is on the line
  holdLine() {
    for (const L of [[this.host], this.enemies, this.props || []]) for (const a of L) if (a) { a.pos.z = LANE; a.vel.z = 0; }
  }

  // ---------- the camera ----------
  // between the host and whoever it faces, stepping back when the fight spreads
  frameFight() {
    const h = this.host.pos; let sx = 0, w = 0, far = 0;
    for (const e of this.enemies) { if (e.dead || e.ally > 0) continue; const k = Math.max(0, 1 - flat(e.pos, h) / 13) + 0.05; sx += clamp(e.pos.x, -ARENA, ARENA) * k; w += k; }
    const mx = w ? sx / w : h.x, held = this.grab?.actors[0]?.pos;
    let x = h.x * 0.68 + mx * 0.32;
    if (held) x = x * 0.8 + held.x * 0.2;
    x = clamp(x, -6.5, 6.5);
    for (const e of this.enemies) if (!e.dead && !(e.ally > 0) && !(e.entering > 0)) { const d = Math.abs(e.pos.x - x); if (d < 12) far = Math.max(far, d + 0.6 + (e.boss ? 2 : 0)); }
    R.camTargetX = x; R.camTargetZ = LANE; const giant = this.enemies.some(e => e.boss && !e.dead && e.scale > 1.6);
    R.spread = clamp(Math.max(far, Math.abs(h.x - x) + 2) / 10.5, giant || held ? 1.08 : 1, 1.15);
    R.lift = held || this.enemies.some(e => e.airborne && e.pos.y > 2.5) ? 1.5 : giant ? 1.1 : 0.45; // room above for whoever is held up or flying
  }
}
