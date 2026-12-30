// PARAXITICAL — Battle, a great one's entrance: the fight holds its breath, the camera finds the boss as it walks in, it
// roars, its name lands and its song, low while it walked, strikes up again. A click (or Space, Enter, Esc) skips it.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R, addShake, addImpact } from '../engine/render.js';
import { ring, ambientFx, stepDustFx, groundShockFx, bossAuraFx, dustFx } from '../engine/fx.js';
import { BOSSES } from '../game/data.js';
import { SFX, stopMusic, lowMusic } from '../engine/audio.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { V, clamp } from './parts.js';

// seconds from the start: it stops walking, it roars, the fight goes on
const STOP = 1.7, ROAR = 2.15, END = 4.1;
const FROM = LOOK25 ? 14.5 : 17, TO = LOOK25 ? 7.5 : 9; // how far from the middle it walks in from, and where it stops
const AGAIN = 1.4; // a great one met before comes in this much faster

export class BattleEntrance {
  bossEntrance(id) {
    if (this.host.dead || this.result) return this.spawnBoss(id);
    const met = this.game.meta.bossesSeen.includes(id);
    // whatever the worm holds is let go, and a stroke half drawn is forgotten
    this.releaseGrab(true);
    Object.assign(this.pointer, { down: false, mode: 'none', stroke: [], hist: [] });
    const side = this.host.pos.x > 3 ? -1 : 1; // never on top of the host
    const e = this.spawnBoss(id, { staged: true, x: side * FROM });
    this.entrance = { id, e, side, met, t: 0, k: met ? AGAIN : 1, stepT: 0.1, roared: false };
    if (!lowMusic(id)) stopMusic(); // its song drops low under its footsteps (another song falls silent: a great one that came unannounced)
    this.game.ui.bossStage(id);
    return e;
  }

  updateEntrance(rawDt) {
    const S = this.entrance, e = S.e, dt = Math.min(rawDt, 0.05), h = this.host;
    S.t += rawDt * S.k;
    this.t += dt;
    ambientFx(this.ambient, rawDt, R.camX || 0);
    // the boss and whatever is chained to it walk in together
    const walking = S.t < STOP, dx = walking ? -S.side * (FROM - TO) / STOP * dt * S.k : 0;
    for (const a of this.enemies) {
      if (a.dead) { this.updateEnemy(a, dt); continue; }
      if (a === e || this.chains.some(c => c.to === a)) { a.pos.x += dx; a.facing = -S.side; a.mode = walking ? 'walk' : a === e ? 'cast' : 'idle'; }
      else a.mode = 'idle';
    }
    if (walking && (S.stepT -= dt * S.k) <= 0) {
      S.stepT = 0.5; SFX.step?.(1); addShake(0.16); stepDustFx(e.pos, e.scale || 1);
    }
    if (!walking && !S.roared) bossAuraFx(e.center.clone().setZ(e.pos.z + 0.5), (e.scale || 1) * 0.7, 0x14080e); // it draws breath
    if (S.t >= ROAR && !S.roared) this.bossRoars();
    // the host stands and faces it
    if (!h.dead) { h.mode = 'idle'; h.attackT = -1; h.facing = S.side; }
    this.updateCorpses(dt); this.updateArrows(dt); this.updateProps(dt); this.updateChains(dt);
    R.camTargetX = clamp(e.pos.x, -10, 10); R.camTargetZ = e.pos.z; R.spread = clamp((e.scale || 1) * 0.6, 1, 1.5) * (LOOK25 ? BATTLE_ZOOM : 1); R.lift = clamp((e.scale || 1) - 0.9, 0, 1.6); // a giant is looked up at, whole
    R.punchTarget = S.roared ? (LOOK25 ? 0.24 : 0.42) : walking ? 0.12 : LOOK25 ? 0.18 : 0.3;
    this.animateActor(h, dt);
    for (const t of this.thralls) { t.mode = 'idle'; t.look(e.pos.x - t.pos.x, 0); this.animateActor(t, dt); } // (their time stands still too)
    for (const a of this.enemies) this.animateActor(a, dt);
    this.game.ui.hud(this);
    if (S.t >= END) this.endEntrance();
  }

  bossRoars() {
    const S = this.entrance, e = S.e;
    S.roared = true;
    SFX.bossRoar();
    addShake(1.2); addImpact(0.9);
    groundShockFx(V(e.pos.x, 0, e.pos.z), e.scale || 1);
    dustFx(e.pos, 8, 1.8);
    ring(e.center, 0xc43a3a, LOOK25 ? 6 : 11, 0.9, false);
    this.game.ui.bossNamed(S.id);
    this.game.ui.app?.setMusic(S.id); // its own song, at full strength again
  }

  skipEntrance() {
    const S = this.entrance;
    if (!S || S.t < 0.3) return; // a click left over from the fight does not skip it by accident
    S.e.pos.x = S.side * TO;
    if (!S.roared) this.bossRoars();
    this.endEntrance();
  }

  endEntrance() {
    const S = this.entrance, d = BOSSES[S.id];
    this.entrance = null;
    R.punchTarget = 0;
    S.e.mode = 'idle';
    this.game.ui.bossStageEnd();
    this.game.ui.bossBar(d.name, d.title, 1, !S.met); // the painted card says what it does, the first time
    this.game.ui.hint(d.hint, 6);
  }
}
