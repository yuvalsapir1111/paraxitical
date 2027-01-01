// PARAXITICAL — Battle, the last one: when a single small foe is left in the last wave of a fight, his nerve breaks. He drops what he holds, stands
// shaking, and then runs for the edge of the field (December 31, Yuval). The body lets him go; whether he gets away is up to the worm.
// One touch kills him. Whoever gets away is no kill and leaves no essence, and the fight is won all the same.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R } from '../engine/render.js';
import { dustFx } from '../engine/fx.js';
import { SFX, sfxAt } from '../engine/audio.js';
import { release25 } from '../sculpt/dress25.js';
import { LOOK25 } from '../sculpt/flag.js';
import { TUNE } from '../game/data.js';
import { V, ARENA, LANE } from './parts.js';
import { thing } from './foes.js';

// alone: seconds until he sees that nobody is left. shake: how long he only shakes. fast: how he runs (his own pace times this, within `run`).
// inside: so far from the edge at least, or he would be gone before anyone saw him. bet: he could still win a bet for the player, so he stays, and after so long the body walks up and ends it
export const COWARD = { alone: 0.25, shake: 1.7, fast: 1.7, run: [4.6, 5.4], bet: 7, gone: 2.6, inside: 3 };
const CRINGE = { hy: -0.2, hf: -0.12, hx: 0.08, tx: 0.42, nx: 0.05, lx: -1.75, el: -1.95, lz: 0.42, rx: -1.75, er: -1.95, rz: -0.42, fL: 0.1, fR: -0.2 };
const HOLDS = { link: 'link', bone: 'bone', plate: 'plate', grubs: 'grubs' }; // what they throw is what they drop; the others had a knife

export class BattleCoward {
  // The body gets redder with every kill of the fight, up to a limit, as far as the Gore setting allows (December 31, Yuval). It comes home clean:
  // the town and every new fight build the body anew
  bloody(dt) {
    const u = this.host.body?.u25?.uGore; if (!u) return;
    const k = Math.min(1, TUNE.gore) * Math.pow(Math.min(1, this.stats.kills / 16), 0.75);
    if (Math.abs(k - u.value) > 0.002) u.value += (k - u.value) * Math.min(1, dt * 3);
  }

  // the only one left, small, on his feet and with nobody else to come
  lastOne() {
    if (!LOOK25 || this.result || this.host.dead || this.hostPassive || this.staged || this.run.tutorial || this.mission.boss || this.spawnQueue.length) return null;
    const n = this.waves.length; if (!n || this.waveIdx !== n - 1 || this.waves[n - 1].length < 2) return null;
    const left = this.enemies.filter(e => !e.dead && !(e.ally > 0)), e = left[0]; if (left.length !== 1) return null;
    return e.light && !e.elite && !e.boss && !e.dummy && !e.def?.ranged && !e.def?.flying ? e : null;
  }
  betNeeds() { const c = this.contract; return !!c?.n && c.vow !== 'burst' && c.got === c.n - 1; } // he is the last chance to win it

  updateCoward(dt) {
    for (const d of this.dropped || []) this.fallDown(d, dt);
    const C = this.coward;
    if (C) { if (C.e.dead) this.coward = null; return; }
    const e = this.lastOne(); if (!e) { this.aloneT = 0; return; }
    if ((this.aloneT = (this.aloneT || 0) + dt) < COWARD.alone || this.host.attackT >= 0 || e.attackT >= 0 || e.act || e.grabbed || e.airborne || e.rise > 0 || e.entering > 0 || e.stun > 0 || e.down > 0 || e.getup > 0 || e.pinT > 0 || e.boil > 0 || e.drag || e.pos.y > 0.05 || Math.abs(e.pos.x) > ARENA - COWARD.inside) return;
    this.coward = { e }; e.scared = { t: 0, run: 0, cry: 0.35 }; e.spared = true; e.turn = false; e.round = 0;
    this.letFall(e); sfxAt(e.pos.x, R.camX || 0); SFX.whimper(e.def?.voice);
  }
  // instead of everything else he does (updateEnemy). He may be lifted, thrown or pinned in between: then he goes on where he was
  cower(e, dt) {
    const S = e.scared, h = this.host.pos, away = Math.sign(e.pos.x - h.x) || 1; S.t += dt;
    e.attackT = -1; if ((S.cry -= dt) <= 0) { S.cry = 0.45 + Math.random() * 0.5; sfxAt(e.pos.x, R.camX || 0); SFX.whimper(e.def?.voice); }
    if (!S.run && S.t > COWARD.shake) { if (!this.betNeeds()) { S.run = away; e.spared = true; } else if (S.t > COWARD.bet) e.spared = false; }
    if (S.run) { // out through the gold doors
      e.entering = 0.5; e.look(S.run, 0); e.go(S.run, 0, Math.min(COWARD.run[1], Math.max(COWARD.run[0], e.speed * COWARD.fast)) * dt); e.mode = 'walk';
      if (Math.random() < dt * 9) dustFx(V(e.pos.x, 0, LANE), 1, 0.6);
      if (Math.abs(e.pos.x) > ARENA + COWARD.gone) { this.coward = null; this.stats.fled = (this.stats.fled || 0) + 1; e.fled = true; e.remove(); } // (taken off the list after everybody has moved: combat.js)
      return;
    }
    const q = Math.sin(S.t * 58) * 0.055, p = Math.sin(S.t * 41 + 1) * 0.045, P = S.pose ||= {};
    Object.assign(P, CRINGE); P.lx += q; P.rx -= p; P.tx += p * 0.6; P.nz = q * 1.3; P.hz = p * 0.5; P.hy += q * 0.12;
    e.look(-away, 0); e.mode = 'act'; e.pose = P; e.rate = S.t < 0.25 ? 14 : 60;
    if (S.t < 1.1 && Math.abs(e.pos.x - h.x) < 3.4) e.go(away, 0, 0.9 * dt); // a step or two back, out of the body's reach
  }

  // what he held leaves the hand, turns over once and lies there
  letFall(e) {
    const b = e.body, hand = b.attached?.armR && b.handR || b.attached?.armL && b.handL; if (!hand) return; // (the Half-Eaten Monk has only the left one)
    const id = HOLDS[e.def?.skill] || 'knife', own = b.weapon25 && b.attached.armR && b.weapon; let m;
    if (own) { release25(b, own); m = own; b.weapon = b.bow = null; b.root.updateMatrixWorld(true); R.fx.attach(m); }
    else { m = thing(id); m.scale.setScalar(1.25); b.root.updateMatrixWorld(true); m.position.set(0, -0.1, 0.05).applyMatrix4(hand.matrixWorld); m.rotation.set(0, 0, Math.random() * 3); R.fx.add(m); }
    (this.dropped ||= []).push({ m, id: own ? 'hook' : id, v: V(e.hx * 0.7, 1.3, 0.8), w: V(3, 1.5, -5 * e.hx), low: own ? 0.09 : 0.06, hops: 0 });
  }
  fallDown(d, dt) {
    if (d.still) return;
    d.v.y -= 11 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
    if (d.m.position.y > d.low) return;
    d.m.position.y = d.low; sfxAt(d.m.position.x, R.camX || 0);
    if (!d.hops) d.id === 'bone' ? SFX.crunch(0.4) : d.id === 'grubs' ? SFX.squelch(0.5) : SFX.clink();
    if (++d.hops > 2) { d.still = true; return; }
    d.v.set(d.v.x * 0.5, 1.5 / d.hops, d.v.z * 0.4); d.w.multiplyScalar(0.45);
  }
  clearDropped() { for (const d of this.dropped || []) d.m.removeFromParent(); this.dropped = null; }
}
