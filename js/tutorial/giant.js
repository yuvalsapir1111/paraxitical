// PARAXITICAL — the giant, at the end of the opening's first fight (js/tutorial/opening.js), about nine seconds, no words.
// The player has just learned to throw and feels strong. Then something far bigger walks in, breaks the body with one blow
// and walks away. It is the first of the three great ones the whole run is about (the opening's last picture shows it again).
// The worm is alive: it needs a new body, and that is the next thing that happens (changeBody).
import { BAKED } from '../sculpt/dress25.js';
import { LOOK25 } from '../sculpt/flag.js';
import { addShake, addKick } from '../engine/render.js';
import { blood, dustFx, ring, stepDustFx } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { V } from '../battle/parts.js';

export function startGiant(app, done) {
  const b = app.battle, g = app.game, id = g.decree.steps[0].boss;
  app.firstFight = null; app.coach.clear(); app.teach.clear();
  b.releaseGrab(true); b.pointer.mode = 'none'; b.inputLock = true;
  b.nextWave = () => {}; b.lessonSlow = 0;
  const S = app.giant = app.intro = { done, id, phase: 'wait', t: 0, steps: 0 };
  b.hostPassive = true; // the body stops and stares
  const uh = b.updateHost.bind(b), ue = b.updateEnemy.bind(b);
  b.updateHost = (dt) => (S.hit ? fallen(b.host, dt) : uh(dt));
  b.updateEnemy = (e, dt) => { if (e !== S.boss) ue(e, dt); };
  g.ui.bossBar = () => {}; // (back in stopGiant)
}
function fallen(h, dt) { h.mode = 'down'; h.fall = Math.min(1, h.fall + dt * 4); h.pos.x += (h.slide || 0) * dt; h.slide = (h.slide || 0) * Math.max(0, 1 - dt * 4); h.keepIn(1.5); }

export function updateGiant(app, dt) {
  const S = app.giant, b = app.battle; if (!S || !b) return;
  const h = b.host, go = (p) => { S.phase = p; S.t = 0; };
  S.t += dt;
  if (S.phase === 'wait') { // the ground shakes before anything is seen
    if (S.t > 0.4 + S.steps * 0.6 && S.steps < 3) { S.steps++; addShake(0.18 + S.steps * 0.1); SFX.step?.(1); }
    if (S.t < 1.9 || (LOOK25 && !BAKED.lazyReady && BAKED.lazy)) return; // (the great ones' models load last)
    const ui = app.ui, keep = [ui.banner, ui.hint], brood = b.motherBrood; ui.banner = ui.hint = () => {}; b.motherBrood = () => {}; // quietly: no name, no tip, no brood
    try { const e = S.boss = b.spawnBoss(S.id); e.entering = 0; e.pos.x = h.pos.x + 13; e.pos.z = 0; e.facing = -1; e.boss.quiet = true; e.boss.abilityT = e.boss.summonT = 999; }
    finally { [ui.banner, ui.hint] = keep; b.motherBrood = brood; }
    SFX.bossRoar(); go('come'); return;
  }
  const e = S.boss, d = e.pos.x - h.pos.x, near = 2.4 + e.scale * 0.45;
  const walk = (dir, sp) => {
    e.facing = dir; e.pos.x += dir * sp * dt; e.mode = 'walk'; e.speed = sp;
    if ((S.stepT = (S.stepT || 0) - dt) <= 0) { S.stepT = 0.5; stepDustFx(e.pos, e.scale); addShake(0.16); SFX.step?.(1); }
  };
  if (S.phase === 'come') {
    h.look(1, 0);
    if (d > near) walk(-1, 4.6); else { e.mode = 'idle'; go('strike'); }
  } else if (S.phase === 'strike') { // a slow swing, and one blow
    e.mode = 'attack'; e.attackT = Math.min(1, S.t / 1.15);
    if (!S.hit && e.attackT > 0.55) {
      S.hit = true; h.slide = -9; h.hp = 0; h.body.setEyes(null); h.body.setFlash(1, 0xff3030);
      blood(h.center, 40, V(-1, 0.6, 0), 8, 1.3); dustFx(h.pos, 7, 1.8); ring(V(h.pos.x, 0.1, h.pos.z), 0xff6a4a, 4, 0.5);
      addShake(1); addKick(-0.5, -0.1); b.hitstop = 0.12; SFX.slam?.(1.2); SFX.crunch(1); SFX.hostDeath();
    }
    if (S.t > 1.7) { e.attackT = -1; go('look'); }
  } else if (S.phase === 'look') { e.mode = 'idle'; if (S.t > 0.7) go('leave'); }
  else if (S.phase === 'leave') { walk(1, 6.5); if (S.t > 2) finish(app); }
}
function finish(app) { const S = app.giant; stopGiant(app); S.done?.(); }
export function stopGiant(app) { if (!app.giant) return; delete app.game.ui.bossBar; app.giant = null; app.intro = null; }
