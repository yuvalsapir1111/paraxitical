// PARAXITICAL — Battle, movement along the line of the fight: who may strike and who waits,
// foes climbing out of the ground, keeping bodies apart, and framing it all for the camera.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R } from '../engine/render.js';
import { decal, ring, dustFx } from '../engine/fx.js';
import { LOOK25 } from '../sculpt/flag.js';
import { V, clamp, ARENA, LANE, flat, toward } from './parts.js';

export const MOVE = {
  // (how many may strike at the same time, and how hard: CROWD in js/game/data.js)
  midBehind: 0.3, midReach: 0.8, // the third on one side strikes from between the two in front: so close behind them (times both their sizes), with so much more reach
  beside: 1.95, waitNear: 2.5, waitGap: 1.25, waitFar: 10, // where the others wait: beside the one who strikes, or behind it, and the room between two
  shoulder: 0.5,                // two abreast: one is drawn this far in front of the line, the other as far behind it (only drawn: everybody still stands on the line)
  goRound: 1.05,                // drawn this far behind the line while it walks round the host to its other side
  roundMore: 3,                 // so many more foes on one side than on the other, and one of them goes round
};

export class BattleMoves {
  // The body walks and strikes by itself; the player has only the mouse (December 24, Ofek: the steering keys and the dodge are gone)
  hostReach(e) { const h = this.host; return h.range + (e?.weight === 'colossal' ? e.scale * 0.45 : 0); }

  // ---------- the crowd ----------
  // Three strike at a time (two in the first jobs of a run): the nearest melee foe on each side, and then whoever is nearest. With three on one
  // side the third stands between the two in front, half a step behind, and reaches over their shoulders. The rest wait two abreast, beside and
  // behind them, and when one side is much fuller a foe walks round the host and comes at its back. So a crowd is a threat you can
  // read instead of a pile that kills in two seconds. A striker keeps its turn until it is stopped or left behind.
  pickAttackers() {
    if (!LOOK25) return;
    const h = this.host.pos, Q = []; let most = this.strikers;
    for (const e of this.enemies) {
      const ok = !e.dead && !(e.ally > 0) && !e.boss && !e.def?.ranged && !e.def?.flying && !e.grabbed && !e.airborne && !(e.stun > 0) && !(e.down > 0) && !(e.rise > 0) && !e.dummy && !e.scared && !this.fooled(e); // (whoever goes for Blink's shadow takes nobody's turn)
      if (!ok) { e.turn = e.mid = false; e.round = 0; continue; }
      if (e.act) { e.round = 0; if (e.turn) most--; continue; } // (busy with a trick: it keeps the turn it had)
      if (e.round && ((e.pos.x - h.x) * e.round > 1.5 || this.t > e.roundEnd)) { e.round = 0; e.lane = null; } // it is round (or could not get there)
      if (e.round) { e.turn = e.mid = false; continue; }
      const d = flat(e.pos, h); if (d > 6) e.turn = false;
      Q.push([d - (e.turn ? 1.6 : 0), e]);
    }
    Q.sort((a, b) => a[0] - b[0]);
    const side = (e) => (e.pos.x < h.x ? 0 : 1), first = [0, 1].map(s => Q.find(q => side(q[1]) === s)).filter(Boolean);
    const strike = new Set([...first, ...Q].slice(0, Math.max(0, most) + first.length).map(q => q[1])), row = [{}, {}]; let n = 0;
    for (const e of strike) if (n++ >= most) strike.delete(e);
    for (const s of [0, 1]) { // the places in front: one in each file, and the third between them
      const S = [...strike].filter(e => side(e) === s), mid = S.length > 2 ? S.find(e => e.mid) || S[S.length - 1] : null, front = S.filter(e => e !== mid);
      for (const e of S) e.mid = e === mid;
      if (front.length > 1 && front[0].lane && front[0].lane === front[1].lane) { const e = front[1].attackT < 0 ? front[1] : front[0]; e.lane = -e.lane; }
      for (const e of front) row[s][e.lane] = 1;
      row[s].deep = !!mid;
    }
    for (const [, e] of Q) {
      const was = e.turn; e.turn = strike.has(e); if (e.turn && !was) e.attackCd = Math.max(e.attackCd, 0.25);
      if (!e.turn) { e.mid = false; const r = row[side(e)]; e.deep = r.deep; e.row = r[e.lane] || 0; r[e.lane] = e.row + 1; e.behind = [...strike].some(o => !o.mid && side(o) === side(e) && o.lane === e.lane); }
    }
    this.sendRound(Q.map(q => q[1]), side);
  }
  // one side is much fuller than the other: the nearest who waits there walks round the host, one at a time
  sendRound(Q, side) {
    if (this.host.dead || this.t < (this.roundT || 0) || this.enemies.some(e => e.round)) return;
    const near = Q.filter(e => flat(e.pos, this.host.pos) < 6), left = near.filter(e => side(e) === 0).length, right = near.length - left;
    if (Math.abs(left - right) < MOVE.roundMore) return;
    const from = left > right ? 0 : 1, e = near.find(e => side(e) === from && !e.turn && e.attackT < 0); if (!e) return;
    if (Math.abs(this.host.pos.x + (from ? -1.6 : 1.6)) > ARENA - 0.6) return; // no room behind a host that stands at the wall
    e.round = from ? -1 : 1; e.roundEnd = this.t + 5; this.roundT = this.t + 1.2;
  }
  goRound(e, dt) { e.look(e.round, 0); e.go(e.round, 0, Math.max(e.speed, 2.2) * dt); e.mode = 'walk'; }
  mayStrike(e) { return !LOOK25 || e.turn || !!e.boss || e.ally > 0 || e.attackT >= 0 || this.fooled(e); }
  // wait for a turn: a place beside the one who strikes, or behind it
  waitTurn(e, dt) {
    const h = this.host.pos, to = toward(h, e.pos), r = e.row || 0, deep = e.deep ? 0.3 : 0, // (a step more room for the third)
      off = Math.min(MOVE.waitFar, e.behind ? MOVE.waitNear + deep + (r - 1) * MOVE.waitGap : MOVE.beside + deep + r * MOVE.waitGap) - to.d;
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
    const L = [...this.enemies, ...this.thralls], h = this.host, up = (a) => !a.dead && !a.away && !a.fly && !(a.sink > 0) && !a.airborne && !a.grabbed && !(a.rise > 0);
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
        if (a.ally > 0 !== b.ally > 0 && !bigA && !bigB) { part(a, b, 0.42 * (a.scale + b.scale), 0.2, 0.2); continue; } // a thrall and its prey stand toe to toe
        if (a.round || b.round || a.act?.K.pass || b.act?.K.pass) continue; // whoever goes round, or charges, passes them all
        part(a, b, (a.mid || b.mid ? MOVE.midBehind : a.lane && b.lane && a.lane !== b.lane ? 0.25 : 0.6) * (a.scale + b.scale), bigA ? 0 : 0.25, bigB ? 0 : 0.25);
      }
      if (!flyA && !(a.ally > 0) && !a.round && !h.dead) part(h, a, 0.42 * (1 + a.scale), bigA ? 0.6 : 0.2, bigA ? 0 : 0.3);
      if (!flyA && this.fooled(a)) part(this.decoy, a, 0.42 * (1 + a.scale), 0, 0.3); // round Blink's shadow, not in it
      if (!(a.entering > 0)) a.keepIn(0.3);
    }
    h.keepIn();
  }
  // Two abreast: every foe on foot is drawn a little in front of the line or a little behind it, and foes of the two files stand
  // shoulder to shoulder. It is only drawn: where a body stands, what hits it and where it flies is on the line, as before.
  pairUp(dt) {
    const h = this.host.pos, side = (e) => (e.pos.x < h.x ? -1 : 1), files = (e) => !e.dead && !e.boss && !e.champion && !(e.ally > 0) && !e.def?.flying && !e.dummy && e.weight !== 'colossal';
    const count = (s, l, not) => this.enemies.filter(o => o !== not && files(o) && o.lane === l && !o.round && side(o) === s).length;
    for (const e of this.enemies) {
      if (e.away) continue; // (on the ship, up in the air: js/battle/phase2.js says where)
      if (e.dead) { if (!e.airborne && !e.grabbed) continue; } else if (!files(e)) e.lane = 0;
      else if (!e.round && !e.grabbed && !e.airborne && e.attackT < 0) {
        const s = side(e), mine = e.lane ? count(s, e.lane, e) : 0, other = e.lane ? count(s, -e.lane, e) : 0;
        if (!e.lane) { const fresh = e.lane == null && !e.placed; e.lane = count(s, 1, e) <= count(s, -1, e) ? 1 : -1; if (fresh) { e.placed = true; e.body.zOff = e.lane * MOVE.shoulder; } }
        else if (!e.turn && mine > other + 1) e.lane = -e.lane; // the other file is shorter
      }
      const want = e.grabbed || e.airborne ? 0 : e.round ? -MOVE.goRound : e.mid ? 0 : (e.lane || 0) * MOVE.shoulder, z = e.body.zOff || 0; // lifted or flying it is on the line, so what it seems to hit is what it hits
      e.body.zOff = z + clamp(want - z, -1, 1) * Math.min(1, dt * (e.grabbed || e.airborne ? 8 : 3.5));
    }
  }
  // whatever pushed them, every body and object is on the line
  holdLine() {
    for (const L of [[this.host], this.enemies, this.thralls, this.props || []]) for (const a of L) if (a) { a.pos.z = LANE; a.vel.z = 0; }
  }

  // ---------- the camera ----------
  // between the host and whoever it faces, stepping back when the fight spreads
  frameFight() {
    const h = this.host.pos; let sx = 0, w = 0, far = 0;
    for (const e of this.enemies) { if (e.dead || e.ally > 0) continue; const k = Math.max(0, 1 - flat(e.pos, h) / 13) + 0.05; sx += clamp(e.pos.x, -ARENA, ARENA) * k; w += k; }
    const mx = w ? sx / w : h.x, held = this.grab?.actors[0]?.pos;
    let x = h.x * 0.68 + mx * 0.32;
    if (held) x = x * 0.8 + held.x * 0.2;
    const up = held || this.enemies.some(e => e.airborne && e.pos.y > 2.5);
    x = clamp(x, -6.5, 6.5);
    for (const e of this.enemies) if (!e.dead && !(e.ally > 0) && !(e.entering > 0)) { const d = Math.abs(e.pos.x - x); if (d < 12) far = Math.max(far, d + 0.6 + (e.boss ? 2 : 0)); }
    R.camTargetX = x; R.camTargetZ = LANE; const giant = this.enemies.some(e => e.boss && !e.dead && e.scale > 1.6);
    R.spread = clamp(Math.max(far, Math.abs(h.x - x) + 2) / 9, giant ? 1.2 : up ? 1.17 : 1, 1.32); // close while the fight is close, back for a spread one, a giant or a throw
    const high = this.enemies.some(e => e.boss && !e.dead && (e.away || e.fly)); if (high) R.spread = Math.max(R.spread, 1.3); // a great one on its ship, or on its wings
    R.lift = high ? 2.6 : up ? 2.1 : giant ? 1.7 : 0.75; // room above for whoever is held up or flying
  }
}
