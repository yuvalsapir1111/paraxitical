// PARAXITICAL — Battle, the ground shakes: while a great one lives and little is left to throw, the arena trembles, dust comes
// down where each stone will fall, and then the stones do (December 30, Yuval). They are loose masonry: one good throw and they
// are rubble, so the next quake has something to bring.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R, addShake } from '../engine/render.js';
import { sprite, floorFx, dustFx } from '../engine/fx.js';
import { SFX, sfxAt } from '../engine/audio.js';
import { V, LANE, Actor, PropBody } from './parts.js';
import { LOOK25 } from '../sculpt/flag.js';

// few: fewer things than this to throw and it is time. first / again: seconds of waiting. fill: how many lie there afterwards. warn: the shaking before they fall
export const QUAKE = { few: 3, first: 5, again: 9, fill: 4, warn: 1.25 };

export class BattleQuake {
  updateQuake(dt) {
    const e = this.bossActor, Q = this.quake;
    if (Q) return this.shaking(Q, dt);
    if (!e || e.dead || e.boss.quiet || e.boss.turn && e.away || this.result || this.host.dead || this.gather) return;
    if (this.props.filter(p => !p.gone).length >= QUAKE.few) return;
    if ((this.quakeT = (this.quakeT ?? QUAKE.first) - dt) <= 0) this.startQuake();
  }
  startQuake() {
    if (this.quake) return;
    this.quakeT = QUAKE.again;
    const h = this.host, e = this.bossActor, cx = R.camX || 0, at = [], left = this.props.filter(p => !p.gone).length;
    // where they come down: in sight, apart from each other, on nobody's head
    for (let k = 0; k < 60 && at.length < Math.max(2, QUAKE.fill - left); k++) {
      const x = Math.max(-11, Math.min(11, cx + (Math.random() - 0.5) * 17));
      if (Math.abs(x - h.pos.x) < 2 || (e && !e.dead && Math.abs(x - e.pos.x) < 2.4) || at.some(o => Math.abs(o - x) < 1.6) || this.props.some(p => !p.gone && Math.abs(p.pos.x - x) < 1.2)) continue;
      at.push(x);
    }
    if (!at.length) return;
    this.quake = { t: 0, at, fell: 0, dustT: 0 };
    sfxAt(cx, cx); SFX.quake();
    for (const x of at) { floorFx('scorch', V(x, 0, LOOK25 ? 0.4 : 1), { size: 1.7, color: 0x000000, add: false, opacity: 0.55, life: QUAKE.warn + 0.7, grow: 0.35, fadeIn: 0.5 }); floorFx('ringT', V(x, 0, LOOK25 ? 0.4 : 1), { size: 2.6, color: 0xc9b58e, opacity: 0.6, life: QUAKE.warn + 0.4, grow: -0.55, fadeIn: 0.3 }); }
  }
  shaking(Q, dt) {
    Q.t += dt;
    const k = Math.min(1, Q.t / 0.35) * (Q.t > QUAKE.warn + 0.5 ? 0 : 1), set = R.world.getObjectByName('set'), m = R.shakeMul ?? 1;
    if (k) R.shake = Math.max(R.shake, 0.42 * k * m); // it trembles steadily instead of piling up
    if (set) set.position.set(Math.sin(Q.t * 61) * 0.045 * k * m, Math.abs(Math.sin(Q.t * 47)) * 0.03 * k * m, 0); // the walls move against the fighters
    if ((Q.dustT -= dt) <= 0 && Q.t < QUAKE.warn + 0.2) { // grit out of the vault, thickest where a stone hangs loose
      Q.dustT = 0.03;
      const on = Math.random() < 0.75, x = on ? Q.at[Math.floor(Math.random() * Q.at.length)] + (Math.random() - 0.5) * 0.7 : (R.camX || 0) + (Math.random() - 0.5) * 22, bit = Math.random() < 0.45;
      sprite(bit ? 'splat' : 'puff', V(x, 5.5 + Math.random() * 2.5, on ? 0.2 : -2 + Math.random() * 3), { size: bit ? 0.13 + Math.random() * 0.16 : 0.9 + Math.random() * 0.8, color: bit ? 0x9a8b74 : 0xb3a488, add: false, opacity: bit ? 1 : on ? 0.62 : 0.3, life: 1, grow: bit ? 0 : 0.8, vel: V(0, bit ? -5 : -3, 0), gravity: bit ? 14 : 3 });
    }
    while (Q.fell < Q.at.length && Q.t > QUAKE.warn + Q.fell * 0.16) this.dropStone(Q.at[Q.fell++]);
    if (Q.t > QUAKE.warn + 1) { if (set) set.position.set(0, 0, 0); this.quake = null; }
  }
  dropStone(x) {
    const a = new Actor(new PropBody('stone'), { x, z: LOOK25 ? LANE : 0, team: 'prop', kind: 'stone', hp: 1, weight: 'light' });
    a.prop = 'stone'; a.mode = 'idle'; a.loose = true; a.pos.y = 11 + Math.random() * 1.5; a.vel.set(0, -5, 0); a.airborne = true; a.weakToss = true; a.spin = Math.random() * 6; a.body.zOff = 0;
    a.sync(); this.props.push(a);
  }
  // loose masonry after one good blow
  crumble(p) {
    if (p.gone) return;
    p.gone = true; p.airborne = false;
    const c = p.center, v = p.vel;
    SFX.crunch(0.8); dustFx(c, 6, 1.5);
    for (let i = 0; i < 9; i++) sprite('splat', c.clone().add(V((Math.random() - 0.5) * 0.6, (Math.random() - 0.3) * 0.6, 0.3)), { size: 0.12 + Math.random() * 0.22, color: [0x6b6154, 0x4a4238, 0x8a7d6a][i % 3], add: false, life: 0.7 + Math.random() * 0.3, grow: -0.3, vel: V((Math.random() - 0.5) * 9 - v.x * 0.12, 2 + Math.random() * 5, 0), gravity: 20, spin: 8 });
  }
}
