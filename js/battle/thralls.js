// PARAXITICAL — Battle, Summon Thrall (until December 29 "Puppet", and still `puppet` in the code and the saves): a spiral drawn
// anywhere calls three thralls out of the ground. They are the bodies the worm wore before (a young worm gets nameless dead), and
// they fight beside the body for a while, then go back under.
// They live in a list of their own (this.thralls), never in this.enemies: so no gift, throw, click or keg of the player can touch them.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R, addShake, worldToScreen, pxPerUnit } from '../engine/render.js';
import { blood, bloodMist, decal, dustFx, floatText, ring, puppetFx } from '../engine/fx.js';
import { CLASSES, THRALL } from '../game/data.js';
import { SFX, sfxAt } from '../engine/audio.js';
import { LOOK25 } from '../sculpt/flag.js';
import { V, clamp, ARENA, LANE, flat, Actor } from './parts.js';
import { makeHostBody } from './actors.js';

const DEEP = 2.1; // m under the ground
const DEAD = { name: 'Thrall', hp: 40, dmg: 6, speed: 2.3, range: 1.5, cd: 1.15, weight: 'light', scale: 1, voice: 'ogre' }; // about as strong as a common foe of the fight, so they keep up with the years
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const glow = (a, k) => { for (const m of a.body.mats || []) { const u = m.userData.u; if (u?.uGlow) u.uGlow.value = k; } };

export class BattleThralls {
  castPuppet() {
    const h = this.host;
    if (!this.has('puppet') || h.dead || this.result || !this.ready('puppet')) return;
    this.startCd('puppet');
    const tier = this.spellTier('puppet') || 1, worn = (this.run.stats.hosts || []).slice(-THRALL.n).reverse(), secs = THRALL.secs[tier - 1] * (this.mods.thrallDur || 1);
    for (const t of this.thralls) this.sinkThrall(t); // never more than one band
    // two climb out on the side of the nearest foe, one behind the body
    const near = this.enemies.filter(e => !e.dead && !(e.ally > 0)).sort((a, b) => flat(a.pos, h.pos) - flat(b.pos, h.pos))[0], way = Math.sign(near ? near.pos.x - h.pos.x : h.facing) || 1;
    for (let i = 0; i < THRALL.n; i++) this.raiseThrall(worn[i], h.pos.x + way * [1.7, -1.5, 3][i % 3], [0.55, -0.5, -0.95][i % 3], way, secs, tier);
    floatText(h.center.add(V(0, 1.5, 0)), 'RISE', 'green big');
    this.castFlourish(V(h.pos.x + way * 1.5, 1, LANE));
    addShake(0.3); SFX.puppet(); SFX.slam?.();
    this.stats.puppets += THRALL.n; this.run.stats.puppets += THRALL.n; this.earned();
    this.game.ui.tutorialDone('puppet');
  }

  raiseThrall(was, x, zOff, way, secs, tier) {
    const st = this.enemyStats(DEAD), def = DEAD;
    const body = makeHostBody({ stats: { might: 10, vigor: 10 }, look: Math.floor(Math.random() * 64), weapon: pick(['sword', 'axe', 'spear']), archetype: was?.archetype || pick(Object.keys(CLASSES)) }, this.world, null);
    const t = new Actor(body, { x: clamp(x, -ARENA + 1, ARENA - 1), z: LANE, facing: way, team: 'host', kind: 'thrall', def, ...st, hp: st.hp * THRALL.hp, dmg: st.dmg * THRALL.dmg[tier - 1], speed: THRALL.speed, weight: 'light' });
    t.thrall = true; t.tier = tier; t.ally = secs;
    if (body.u25) body.u25.uAge.value = 1; // long dead
    body.setEyes('green'); body.zOff = zOff; glow(t, THRALL.glow);
    t.rise = 1; t.pos.y = -DEEP; t.attackCd = 0;
    this.thralls.push(t); t.sync();
    dustFx(V(t.pos.x, 0, LANE), 7, 1.8, 0x3a2c1e); decal(t.pos.x, LANE, 1.1); ring(V(t.pos.x, 0.1, LANE), 0x9dffb0, 2, 0.5); puppetFx(V(t.pos.x, 1.1, LANE + 0.9));
  }

  updateThralls(dt) {
    if (!this.thralls.length) return;
    for (const t of [...this.thralls]) {
      if (t.sink > 0) { // back under the ground
        t.sink -= dt * 1.6; const k = clamp(1 - t.sink, 0, 1); t.mode = 'idle'; t.pos.y = -DEEP * k * k; glow(t, THRALL.glow * (1 + k * 2));
        if (Math.random() < dt * 14) dustFx(V(t.pos.x + (Math.random() - 0.5) * 0.8, 0, t.pos.z + 0.3), 1, 1.1, 0x3a2c1e);
        if (t.sink <= 0) t.over = true;
        continue;
      }
      if (this.result) { this.sinkThrall(t); continue; }
      if (!(t.rise > 0)) {
        t.ally -= dt;
        if (t.ally <= 0) { this.thrallEnds(t); continue; }
        if (t.ally < 1.5) glow(t, THRALL.glow * (1.6 + Math.sin(t.ally * 16))); // its time is almost up
      }
      this.updateEnemy(t, dt);
    }
    this.thralls = this.thralls.filter(t => { if (t.over) t.remove(); return !t.over; });
  }
  sinkThrall(t) { if (t.over || t.sink > 0) return; t.ally = 0; t.rise = 0; t.attackT = -1; t.airborne = false; t.sink = 1; }
  // its time is up, or a foe struck it down (`dir`: the way of the blow). At the third level it bursts, on foes only
  thrallEnds(t, dir = null) {
    if (t.over || t.sink > 0) return;
    const c = t.center, burst = t.tier >= 3; t.ally = 0;
    if (dir || burst) {
      t.dead = t.over = true; t.body.explode(dir || V(0, 1, 0), burst ? 11 : 7); blood(c, 25, V(0, 1, 0), 8, 1.2); bloodMist(c, 0.8);
      sfxAt(t.pos.x, R.camX || 0); SFX.splatter(burst ? 1 : 0.6);
    } else this.sinkThrall(t);
    if (!burst) return;
    ring(c, 0x9dffb0, THRALL.reach * 1.3, 0.5, false); ring(V(t.pos.x, 0.1, t.pos.z), 0x9dffb0, THRALL.reach, 0.4); addShake(0.35);
    for (const e of [...this.enemies]) if (!e.dead && !e.grabbed && !(e.ally > 0) && flat(e.pos, t.pos) < THRALL.reach * (e.boss ? 1.4 : 1)) this.damage(e, THRALL.burst * this.spellMul(), { cause: 'puppet', dir: V(Math.sign(e.pos.x - c.x) || 1, 1, 0), source: 'spell' });
  }
  clearThralls() { for (const t of this.thralls) t.remove(); this.thralls.length = 0; }

  // whoever fights on the worm's side: the thralls, and the champion of a story
  friends() { return [...this.enemies.filter(e => e.ally > 0), ...this.thralls].filter(a => !a.dead && !(a.sink > 0) && !(a.rise > 0)); }
  // whom an ally goes for: the nearest foe within reach of a blade, rather one no other thrall has taken. The Mother of Hooks can't be hurt while her brood lives: the brood first
  preyOf(a) {
    const s = this.steerTarget; if (s && !s.dead && !s.grabbed) return s;
    const safe = (e) => e.away || e.boss?.turn || e.boss?.id === 'motherHooks' && this.chains.some(c => c.alive);
    let best = 1e9, prey = null;
    for (const e of this.enemies) {
      if (e === a || e.dead || e.ally > 0 || e.grabbed || e.rise > 0 || e.pos.y > 2.4) continue;
      const d = flat(e.pos, a.pos) + (safe(e) ? 50 : 0) + (!e.boss && this.thralls.some(t => t !== a && t.prey === e && !t.over) ? 1.5 : 0) - (a.prey === e ? 0.5 : 0);
      if (d < best) { best = d; prey = e; }
    }
    return a.prey = prey;
  }
  // the mouse held still on a foe sends the thralls at it (a shape being drawn sends them nowhere)
  updateSteer(dt) {
    const P = this.pointer, was = this.steerTarget; this.steerTarget = null;
    if (!P.down || P.mode !== 'stroke' || !this.thralls.length || performance.now() - P.downT < 350) return;
    const a = P.stroke[0]; if (!a || P.stroke.some(p => Math.hypot(p.x - a.x, p.y - a.y) > 30)) return;
    let best = 3 * pxPerUnit(); const sc = { x: 0, y: 0 };
    for (const e of this.enemies) {
      if (e.dead || e.ally > 0 || e.grabbed) continue;
      worldToScreen(e.center, sc); const d = Math.hypot(sc.x - P.x, sc.y - P.y); if (d < best) { best = d; this.steerTarget = e; }
    }
    const t = this.steerTarget; if (!t) return;
    if ((this.steerFx = (this.steerFx || 0) - dt) <= 0) { this.steerFx = 0.3; ring(V(t.pos.x, 0.08, t.pos.z), 0x9dffb0, 1.8, 0.3); }
    if (t !== was) floatText(t.center.add(V(0, 1.3, 0)), 'KILL HIM', 'green');
  }
}
