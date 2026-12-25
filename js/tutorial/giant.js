// PARAXITICAL — the giant and the mage, at the end of the opening's first fight (js/tutorial/opening.js), about 15 seconds.
// The player has just learned to HOLD and THROW and feels strong. The story, in five pictures a small child can follow
// (December 25, Omer: longer, and the strong mage is back; he had been left out of the opening earlier that day):
//   1 a giant walks in; the body hits it and nothing happens: too strong
//   2 one blow breaks the body. The little worm crawls out, all alone, and the giant lifts its weapon over it
//   3 a mage falls from the sky in a green light and stops the blow
//   4 he beats the giant with the player's own move, only bigger: he HOLDs it in the same green light, slams it down twice,
//     and THROWs it away over the edge of the world
//   5 he has a worm on his neck and the same green edge as the player's body. The YOU arrow over the worm grows a line that
//     runs up to him: YOU, ONE DAY! (he says it too)
// The giant is thrown away, not killed: it is the first of the three great ones the run is about, and the opening's last
// picture (BEAT ALL 3) shows it again. That one is the player's.
import { BAKED } from '../sculpt/dress25.js';
import { LOOK25 } from '../sculpt/flag.js';
import { R, addShake, addKick, worldToScreen } from '../engine/render.js';
import { blood, dustFx, ring, stepDustFx, hitFx, graspStartFx, graspHoldFx, hurlReleaseFx, hurlTrailFx, magicFx } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { V, Ribbon, LANE } from '../battle/parts.js';
import { newWorm, wormShown, skyBeam } from './crawl.js';
import { glowOf } from './coach.js';

const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// the mage's hold on the giant: when (seconds into it) the giant is how high, and how far it leans toward him
const SWING = [[0, 0], [0.75, 4.2], [1.0, 4.4], [1.16, 0], [1.6, 4.2], [1.78, 4.4], [1.94, 0], [2.6, 4.6], [2.85, 4.4]];
const SLAMS = [1.16, 1.94], LET_GO = 2.85;
const BESIDE = 2.1; // how far from the worm he lands: close, but its YOU stays readable

export function startGiant(app, done) {
  const b = app.battle, g = app.game, id = g.decree.steps[0].boss;
  app.firstFight = null; app.coach.clear(); app.teach.clear();
  b.releaseGrab(true); b.pointer.mode = 'none'; b.inputLock = true;
  b.nextWave = () => {}; b.lessonSlow = 0;
  const S = app.giant = app.intro = { done, id, phase: 'wait', t: 0, steps: 0, hits: 0, slams: 0, dom: [], ribs: [] };
  const h = b.host, ue = b.updateEnemy.bind(b), an = b.animateActor.bind(b);
  b.spawnQueue.length = 0; for (const e of [...b.enemies]) if (!e.dead) { e.remove(); b.enemies.splice(b.enemies.indexOf(e), 1); } // (none in the real opening; the Dev Tool comes here mid-fight)
  // everybody in it is moved by the scene, not by the fight
  b.updateHost = (dt) => { if (S.hit) fallen(h, dt); else S.hostDo?.(h, dt); };
  b.updateEnemy = (e, dt) => { if (e !== S.boss && e !== S.mage) ue(e, dt); };
  b.animateActor = (a, dt) => {
    if (a !== S.mage || !S.aim) return an(a, dt);
    a.body.animate(dt, { mode: 'grip', reach: true, strain: 0.4, t: 0, speed: 1, aimX: Math.abs(S.aim.x - a.pos.x), aimY: S.aim.y - (a.pos.y + 1.6 * a.scale), facing: a.facing, hx: a.hx, hz: a.hz }); a.sync();
  };
  b.frameFight = () => { R.camTargetX = S.cam ?? h.pos.x; R.camTargetZ = LANE; R.spread = 1.08; R.lift = S.lift ?? 1.1; };
  g.ui.bossBar = () => {}; // (back in stopGiant)
}
function fallen(h, dt) { h.mode = 'down'; h.fall = Math.min(1, h.fall + dt * 4); h.pos.x += (h.slide || 0) * dt; h.slide = (h.slide || 0) * Math.max(0, 1 - dt * 4); h.keepIn(1.5); }

export function updateGiant(app, dt) {
  const S = app.giant, b = app.battle; if (!S || !b) return;
  const h = b.host, go = (p) => { S.phase = p; S.t = 0; };
  S.t += dt;
  S.worm?.layout(dt);
  if (S.phase === 'wait') { // the ground shakes before anything is seen; the body backs off to the left, there has to be room
    S.hostDo = (a, dt) => { a.look(1, 0); if (a.pos.x > -1.5) { a.pos.x -= dt * Math.min(6, (a.pos.x + 1.5) * 1.2 + 1); a.mode = 'walk'; a.speed = 2; } else a.mode = 'idle'; };
    S.cam = Math.max(-6.5, Math.min(1, h.pos.x + 2));
    if (S.t > 0.3 + S.steps * 0.45 && S.steps < 3) { S.steps++; addShake(0.18 + S.steps * 0.1); SFX.step?.(1); }
    if (S.t < 1.25 || (LOOK25 && !BAKED.lazyReady && BAKED.lazy)) return; // (the great ones' models load last)
    const ui = app.ui, keep = [ui.banner, ui.hint], brood = b.motherBrood; ui.banner = ui.hint = () => {}; b.motherBrood = () => {}; // quietly: no name, no tip, no brood
    try { const e = S.boss = b.spawnBoss(S.id); e.entering = 0; e.pos.x = h.pos.x + 12; e.pos.z = 0; e.facing = -1; e.boss.quiet = true; e.boss.abilityT = e.boss.summonT = 999; }
    finally { [ui.banner, ui.hint] = keep; b.motherBrood = brood; }
    SFX.bossRoar(); go('come'); return;
  }
  const e = S.boss, near = 2.4 + e.scale * 0.45, m = S.mage;
  const walk = (dir, sp) => {
    e.facing = dir; e.pos.x += dir * sp * dt; e.mode = 'walk'; e.speed = sp;
    if ((S.stepT = (S.stepT || 0) - dt) <= 0) { S.stepT = 0.5; stepDustFx(e.pos, e.scale); addShake(0.16); SFX.step?.(1); }
  };
  const mark = (el, p) => { const s = worldToScreen(p); el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; return s; };

  if (S.phase === 'come') {
    S.hostDo = (a) => { a.look(1, 0); a.mode = 'idle'; };
    if (e.pos.x - h.pos.x > near) walk(-1, 6.4); else { e.mode = 'idle'; go('try'); }
  } else if (S.phase === 'try') { // the body hits it, twice, as hard as it can. Sparks, and the giant doesn't even move
    S.hostDo = (a) => { a.look(1, 0); a.mode = 'attack'; a.attackT = Math.min(1, (S.t % 0.55) / 0.5); };
    if (S.hits < 2 && S.t > 0.28 + S.hits * 0.55) {
      S.hits++; const at = V(h.pos.x + near * 0.6, 1.7, 0.9);
      hitFx(at, V(-1, 0.3, 0), 1, true); SFX.clink(); h.pos.x -= 0.25; b.hitstop = 0.05;
    }
    if (S.t > 1.15) { h.attackT = -1; S.hostDo = (a) => { a.mode = 'idle'; a.look(1, 0); }; go('strike'); }
  } else if (S.phase === 'strike') { // a slow swing, and one blow
    e.mode = 'attack'; e.attackT = Math.min(1, S.t / 1.05);
    if (!S.hit && e.attackT > 0.55) {
      S.hit = true; h.slide = -11; h.hp = h.hpMax; /* (broken all the same: this only keeps the low-health red, muffled sound and heartbeat out of the scene) */ h.body.setEyes(null); wormShown(h.body, false); h.body.setFlash(1, 0xff3030);
      blood(h.center, 40, V(-1, 0.6, 0), 8, 1.3); dustFx(h.pos, 7, 1.8); ring(V(h.pos.x, 0.1, h.pos.z), 0xff6a4a, 4, 0.5);
      addShake(1); addKick(-0.5, -0.1); b.hitstop = 0.12; SFX.slam?.(1.2); SFX.crunch(1); SFX.hostDeath();
      document.getElementById('hud')?.classList.add('scene'); // the bars of a dead body mean nothing now
    }
    if (S.t > 1.2) { e.attackT = -1; e.mode = 'idle'; go('alone'); }
  } else if (S.phase === 'alone') { // the worm crawls out, tiny; the giant comes a step closer and lifts its weapon over it
    if (!S.worm) { const x = h.pos.x + 0.7; S.worm = newWorm(x, 0, 1); S.worm.eaten = S.worm.length; S.wormX = x + 1.9; SFX.squelch(0.9); }
    const w = S.worm; w.eaten = Math.max(0, w.eaten - dt * 3.4); w.crawl(V(S.wormX, 0, 0), dt, 2.6);
    if (S.t < 0.9 && e.pos.x - S.wormX > 3.6) walk(-1, 2.6);
    else { e.facing = -1; e.mode = 'attack'; e.attackT = 0.42 * ease((S.t - 0.6) / 0.8); } // lifted, and held there
    if (S.t > 1.05 && !S.beam) { S.beam = true; skyBeam(S.wormX + BESIDE, 0, 1.5); SFX.possess?.(); }
    if (S.t > 1.5) { // out of the sky, between the two
      const c = S.mage = b.spawnChampion(S.wormX + BESIDE); c.body.inner.scale.multiplyScalar(1.25); c.scale = c.body.scale *= 1.25; c.pos.y = 11; c.facing = 1; c.look(1, 0); c.mode = 'idle';
      if (c.body.wormTail) c.body.wormTail.scale.multiplyScalar(2); // a worm sits on his neck, like the player's
      glowOf(c, 0.16); go('land');
    }
  } else if (S.phase === 'land') {
    if (!S.landed) {
      m.pos.y = Math.max(0, m.pos.y - dt * 30);
      if (m.pos.y <= 0) {
        S.landed = true; S.push = 13; e.attackT = -1; e.body.setFlash(1, 0x9dffb0);
        ring(m.center, 0x9dffb0, 5, 0.7, false); ring(m.center, 0xffffff, 2.5, 0.35); ring(V(m.pos.x, 0.1, 0), 0x9dffb0, 6, 0.6); magicFx(m.center.clone().add(V(1, 0.6, 0.6)), 0x9dffb0, 2.4); dustFx(m.pos, 8, 2);
        addShake(1.1); b.hitstop = 0.1; SFX.slam?.(1.2); SFX.good?.(); S.t = 0;
      }
    } else { // the giant is thrown back a few steps
      e.mode = 'stun'; e.pos.x += S.push * dt; S.push *= Math.max(0, 1 - dt * 5);
      if (S.t > 0.55) {
        S.x0 = e.pos.x; go('hold'); SFX.grab(); SFX.bossRoar(); graspStartFx(e.center.clone().setZ(1), e.pos);
        S.ribs = Array.from({ length: 6 }, (_, i) => new Ribbon(22, i % 3 ? 0.04 : 0.09, 0x3fd06a));
      }
    }
  } else if (S.phase === 'hold') { // the player's own move, on a giant
    let i = 0; while (i < SWING.length - 2 && S.t > SWING[i + 1][0]) i++;
    const [t0, y0] = SWING[i], [t1, y1] = SWING[i + 1], k = (S.t - t0) / (t1 - t0);
    e.pos.y = Math.max(0, y0 + (y1 - y0) * (y1 < y0 && !y1 ? k * k : ease(k)));
    e.mode = 'flail'; e.spin = Math.sin(S.t * 5) * 0.12 * Math.min(1, e.pos.y); e.pos.x = S.x0;
    tendrils(S, dt);
    if (S.slams < 2 && S.t >= SLAMS[S.slams]) {
      S.slams++; e.pos.y = 0; e.body.setFlash(0.5, 0xffffff);
      ring(V(e.pos.x, 0.1, 0), 0x9dffb0, 5.5, 0.45); dustFx(e.pos, 10, 2.6); hitFx(V(e.pos.x, 0.9, 1), V(0, 1, 0), 4, false);
      addShake(1); b.hitstop = 0.09; SFX.slam?.(1.2); SFX.crunch(1);
    }
    if (S.t >= LET_GO) {
      S.aim = null; m.mode = 'cast'; for (const r of S.ribs) r.dispose(); S.ribs = [];
      S.vel = V(13, 15, 0); hurlReleaseFx(e.center.clone().setZ(1), S.vel); SFX.hurl(); SFX.bossDeath?.(); addKick(0.5, 0.2); go('away');
    }
  } else if (S.phase === 'away') { // up and away, smaller and smaller, and a star where it was
    if (!S.gone) {
      e.pos.addScaledVector(S.vel, dt); S.vel.y -= 5 * dt; e.spin -= dt * 9; e.body.root.scale.setScalar(Math.max(0.05, 1 - S.t * 0.95)); hurlTrailFx(e.center.clone(), S.vel);
      S.lift = 2.4;
      const s = worldToScreen(e.center);
      if (S.t > 0.9 || s.x > innerWidth * 0.93 || s.y < innerHeight * 0.08) {
        S.gone = true; e.body.root.visible = e.body.shadow.visible = false;
        const st = add(S, 'giant-star', '<svg viewBox="-50 -50 100 100"><path d="M0 -48 L7 -7 L48 0 L7 7 L0 48 L-7 7 L-48 0 L-7 -7 Z"/></svg>');
        st.style.left = Math.min(innerWidth * 0.93, s.x) + 'px'; st.style.top = Math.max(innerHeight * 0.1, s.y) + 'px'; SFX.tick?.(1);
      }
    } else if (S.t > 1.1) { m.mode = 'idle'; m.look(-1, 0); S.lift = 0.6; go('word'); }
  } else if (S.phase === 'word') { // he turns to the little worm: that is who you will be
    m.look(-1, 0); m.mode = S.t > 3.3 ? 'cast' : 'idle';
    S.cam = (S.worm.pos.x + m.pos.x) / 2;
    if (S.t > 0.35 && !S.day) { S.day = add(S, 'one-day', '<svg><path class="od-back"/><path class="od-way"/></svg><div class="you-mark"><b>YOU, ONE DAY!</b><i></i></div>'); SFX.say('oneday', 0.15); }
    if (S.day) {
      const to = mark(S.day.querySelector('.you-mark'), m.pos.clone().setY(3.55 * m.scale)), from = worldToScreen(S.worm.pos.clone().setY(1.0)), z = innerWidth / 1400;
      const a = { x: from.x - 6 * z, y: from.y - 72 * z }, d = `M${a.x} ${a.y} Q${a.x - 30 * z} ${to.y - 20 * z} ${to.x - 175 * z} ${to.y - 34 * z}`;
      for (const p of S.day.querySelectorAll('path')) p.setAttribute('d', d);
      S.day.classList.toggle('out', S.t > 3.3);
      glowOf(m, 0.2 + 0.08 * Math.sin(S.t * 6));
    }
    if (S.t > 3.4) { if (!S.up) { S.up = 0.1; SFX.lord?.(); skyBeam(m.pos.x, 0, 1.1); } S.up += dt * 34; m.pos.y += S.up * dt; }
    if (S.t > 4.3) finish(app);
  }
}
// the same green threads the player's own grip has, from his hand to the giant
function tendrils(S, dt) {
  const m = S.mage, e = S.boss, hand = m.body.handPos?.() || m.center, end = e.center;
  S.aim = end; S.rt = (S.rt || 0) + dt;
  S.ribs.forEach((rb, k) => rb.set(Array.from({ length: rb.n }, (_, i) => {
    const u = i / (rb.n - 1), p = hand.clone().lerp(end, u), amp = Math.sin(u * Math.PI) * (0.3 + (k % 3) * 0.28);
    p.y += Math.sin(u * 9 + S.rt * (6 + k * 2) + k * 2) * amp; p.z += 0.9; return p;
  }), (u) => 0.5 + Math.sin(u * Math.PI)));
  graspHoldFx(end.clone().setZ(1.2));
  R.spellLight.position.copy(end).add(V(0, 0, 3)); R.spellLight.intensity = Math.max(R.spellLight.intensity, 30);
}
function add(S, cls, html) { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; document.body.appendChild(el); S.dom.push(el); return el; }

// the worm goes on into the choice of a new body
function finish(app) { const S = app.giant, w = S.worm; S.worm = null; stopGiant(app); S.done?.(w); }
export function stopGiant(app) {
  const S = app.giant; if (!S) return;
  for (const el of S.dom) el.remove(); for (const r of S.ribs) r.dispose(); S.worm?.remove();
  document.getElementById('hud')?.classList.remove('scene');
  delete app.game.ui.bossBar; app.giant = null; app.intro = null;
}
