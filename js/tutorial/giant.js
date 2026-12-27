// PARAXITICAL — the giant, the swarm and the mage, at the end of the opening's first fight (js/tutorial/opening.js).
// The story is Omer's (December 25), and nothing in it may jump: everybody walks, crawls, rises or falls to where they are.
//   1 enter   the body stands where it killed its last foe. A giant walks in from the left, at a giant's pace, and stops
//   2 swarm   it lifts its hook, and the dead climb out of the ground, more and more. The player fights on with all it has
//             (the grip works), but they are too many: the body goes down
//   3 worm    the worm crawls out of it, away from the giant. The swarm shrinks back from the green light, then closes in on it
//   4 mage    before they reach it, a mage comes down in a beam of light and throws them back
//   5 purge   he ends them all in a few seconds with the high gifts: GROUND, VORTEX, SMITE, SEVER. The giant runs off to the left
//   6 revive  he walks to the broken body and lights it; the worm crawls back in and the body gets up
//   7 word    YOU ARE THE CHOSEN ONE. YOU WILL SURPASS MY POWERS. Time to read it, and he is gone in a flash of light
// The giant gets away: it is the first of the three great ones the run is about, and BEAT ALL 3 shows it again.
import { BAKED } from '../sculpt/dress25.js';
import { LOOK25 } from '../sculpt/flag.js';
import { R, addShake, addKick, screenToWorld, worldToScreen } from '../engine/render.js';
import { blood, bossAuraFx, dustFx, floatText, groundShockFx, magicFx, possessFx, ring } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { V, ARENA, LANE, flat } from '../battle/parts.js';
import { Battle } from '../battle/combat.js';
import { newWorm, wormShown, skyBeam } from './crawl.js';
import { glowOf } from './coach.js';

const LINE = ['YOU ARE THE CHOSEN ONE.', 'YOU WILL SURPASS MY POWERS.'];
const PACE = 3;            // the giant's walk
const AWAY = 7.5;          // how far from the body it stops
const RISERS = ['ghoul', 'grunt', 'ghoul', 'zealot', 'grunt', 'ghoul'];
const MOST = 13;           // of the swarm on their feet at once
const HOLD_OUT = 6;        // seconds of swarm before the body can fall
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export function startGiant(app, done) {
  const b = app.battle, g = app.game, h = b.host;
  app.firstFight = null; app.coach.clear(); app.teach.clear();
  b.nextWave = () => {}; b.lessonSlow = 0; b.noFoeIntro = true;
  b.spawnQueue.length = 0; for (const e of [...b.enemies]) if (!e.dead) { e.remove(); b.enemies.splice(b.enemies.indexOf(e), 1); } // (none in the real opening; the Dev Tool comes here mid-fight)
  const S = app.giant = { done, id: g.decree.steps[0].boss, phase: 'enter', t: 0, steps: 0, home: h.pos.x, n: 0, calls: 0, cast: 0, dom: [] };
  const uh = b.updateHost.bind(b), ue = b.updateEnemy.bind(b);
  b.updateHost = (dt) => hostTurn(S, b, h, uh, dt);
  b.updateEnemy = (e, dt) => { if (e === S.boss || e === S.mage) return; if (S.down && !e.dead && !e.airborne && !(e.rise > 0) && !(e.down > 0) && !(e.getup > 0) && !(e.stun > 0)) stalk(S, h, e, dt); else ue(e, dt); };
  // every blow of the swarm counts the same, whoever strikes it: the body goes down when the story wants it to, and by a real blow
  b.hurtHost = (dmg, src) => {
    if (S.phase !== 'swarm') return;
    const was = h.hp; Battle.prototype.hurtHost.call(b, 0.5, src);
    const least = S.t < HOLD_OUT ? 0.16 : 0; h.hp = Math.max(h.hpMax * Math.max(least, 0.01), was - h.hpMax * (S.t > HOLD_OUT + 3 ? 0.3 : 0.07));
    if (!least && h.hp <= h.hpMax * 0.02) S.struck = src || S.boss;
  };
  // the mage's own storm never touches him, nor the giant that has to get away
  for (const k of ['damage', 'kill', 'severActor', 'launch']) { const f = b[k].bind(b); b[k] = (e, ...a) => (e === S.mage || e === S.boss ? 0 : f(e, ...a)); }
  // and a crowd that shoves and a storm that pulls move nobody of the story: they are where they went themselves
  const shove = b.separate.bind(b);
  b.separate = () => { shove(); if (S.down) h.pos.x = S.lies; if (S.mage && S.stands != null) S.mage.pos.x = S.stands; if (S.boss && S.boss.at != null) S.boss.pos.x = S.boss.at; };
  // the fight's own camera, until the worm is out. Then it holds everybody of the story in the picture, and glides
  const frame = b.frameFight.bind(b);
  b.frameFight = () => {
    frame(); if (!S.worm && !S.mage) return;
    const at = [S.mage && S.phase !== 'gone' ? S.mage.pos.x : S.at ?? S.out, h.pos.x]; if (!S.flee) at.push(S.boss.pos.x);
    R.camTargetX = clamp((Math.min(...at) + Math.max(...at)) / 2, -9, 9); R.spread = S.flee ? 1.31 : 1.39; if (S.flee) R.lift = 1.1;
  };
  g.ui.bossBar = () => {}; // (back in stopGiant)
}

// ---------- who moves how ----------
function hostTurn(S, b, h, uh, dt) {
  if (S.down) { // on the floor, until the worm is back in it
    b.hostCast = 0; h.slide = (h.slide || 0) * Math.max(0, 1 - dt * 5); h.pos.x += h.slide * dt; h.keepIn(1.5); S.lies = h.pos.x;
    if (S.up == null) { h.fall = Math.min(1, h.fall + dt * 2.8); h.mode = 'down'; } else { const k = S.up; h.fall = 1 - ease(k); h.mode = k < 0.75 ? 'stun' : 'idle'; if (k >= 1 && S.mage) h.look(S.mage.pos.x - h.pos.x, 0); }
    return;
  }
  const near = b.enemies.some(e => !e.dead && !e.boss && !e.grabbed && !(e.rise > 0.2) && flat(e.pos, h.pos) < 2.8);
  if (S.phase === 'swarm' && (near || h.attackT >= 0)) { uh(dt); h.pos.x = clamp(h.pos.x, S.home - 1.2, S.home + 1.2); return; } // it holds its ground
  if (b.hostCast > 0) b.hostCast -= dt;
  h.mode = b.grab ? 'grip' : 'idle'; h.attackT = -1;
  if (S.boss && !b.grab) h.look(S.boss.pos.x - h.pos.x, 0); // it has seen the giant
}
// the swarm and the worm: first they shrink back from its light, facing it, then they come for it, slowly, from both sides
function stalk(S, h, e, dt) {
  const at = S.worm ? S.worm.pos.x : h.pos.x, dx = at - e.pos.x, d = Math.abs(dx), dir = Math.sign(dx) || 1;
  e.look(dir, 0); e.attackT = -1; e.fall = Math.max(0, e.fall - dt * 4);
  const back = S.phase === 'worm' ? S.t < 1.7 : S.phase === 'fall', slot = 2.6 + (e.id % 5) * 0.75;
  if (back && d < slot + 1) { e.pos.x -= dir * 2.2 * dt; e.mode = 'walk'; e.speed = 1.6; } else if (!back && d > slot * 0.55 + 0.9) { e.pos.x += dir * 1.5 * dt; e.mode = 'walk'; e.speed = 1.5; } else e.mode = 'idle';
  e.keepIn();
}
function bossWalk(S, e, dir, sp, dt) {
  e.facing = dir; e.pos.x += dir * sp * dt; e.mode = 'walk'; e.speed = sp;
  if ((S.stepT = (S.stepT ?? 0.3) - dt * sp) <= 0) { S.stepT = 1.9; groundShockFx(e.pos, 0.7); addShake(0.14); SFX.step?.(1); }
}
// the giant lifts its hook, and a few more dead climb out of the ground between it and the body, and then behind the body too
function call(S, b, n) {
  const e = S.boss, h = b.host, dir = Math.sign(h.pos.x - e.pos.x) || 1;
  S.calls++; S.cast = 0.9; SFX.wave?.(); addShake(0.3); ring(V(e.pos.x, 0.1, 0), 0xb03018, 5, 0.6);
  for (let i = 0; i < n && S.n < 60; i++) {
    const f = b.spawnEnemy(RISERS[S.n++ % RISERS.length], -dir); b.riseFrom(f); f.hp = f.hpMax = 16;
    const behind = S.calls > 1 && i % 2, x = behind ? h.pos.x + dir * (3.4 + Math.random() * 3.6) : h.pos.x - dir * (3 + Math.random() * 4);
    f.pos.x = clamp(x, -ARENA + 1, ARENA - 1); f.look(h.pos.x - f.pos.x, 0); f.rise = 1 + i * 0.12;
  }
}
const swarm = (S, b) => b.enemies.filter(e => !e.dead && e !== S.boss && e !== S.mage);
const mid = (L) => V(L.reduce((s, e) => s + e.pos.x, 0) / L.length, 1.2, LANE);

export function updateGiant(app, dt) {
  const S = app.giant, b = app.battle; if (!S || !b) return;
  const h = b.host, go = (p) => { S.phase = p; S.t = 0; };
  tell(S, app, b, h, go, dt);
  if (S.boss) S.boss.at = S.boss.pos.x; if (S.mage) S.stands = S.mage.pos.x;
}
function tell(S, app, b, h, go, dt) {
  S.t += dt; S.worm?.layout(dt);
  const e = S.boss, m = S.mage;

  if (S.phase === 'enter') {
    if (!e) { // steps in the ground, before anything is seen
      if (S.t > 0.3 + S.steps * 0.55 && S.steps < 2) { S.steps++; addShake(0.15 + S.steps * 0.1); SFX.step?.(1); }
      if (S.t < 1.3 || (LOOK25 && BAKED.lazy && !BAKED.lazyReady && !BAKED.has(S.id) && S.t < 25)) return; // (the great ones' models load last; never waited for without end: then it is sculpted here)
      const ui = app.ui, keep = [ui.banner, ui.hint], brood = b.motherBrood; ui.banner = ui.hint = () => {}; b.motherBrood = () => {}; // quietly: no name, no tip, no brood
      try {
        const x = screenToWorld(0, innerHeight * 0.6, V(), LANE).x - 3.2; // just out of sight, whatever the screen
        const a = S.boss = b.spawnBoss(S.id, { x: Math.min(x, h.pos.x - AWAY) }); a.entering = 0; a.pos.z = LANE; a.facing = 1; a.boss.quiet = true; a.hp = a.hpMax = 1e6;
      } finally { [ui.banner, ui.hint] = keep; b.motherBrood = brood; }
      return;
    }
    const stop = Math.min(Math.max(-ARENA + 1.5, h.pos.x - AWAY), h.pos.x - 4.8); // (never on top of a body that stands far to the left)
    if (e.pos.x < stop) return bossWalk(S, e, 1, PACE, dt);
    if (!S.roar) { S.roar = true; S.t = 0; e.mode = 'idle'; e.facing = Math.sign(h.pos.x - e.pos.x) || 1; }
    if (S.t > 0.35) { SFX.bossRoar(); go('swarm'); call(S, b, 3); }
    return;
  }

  if (S.phase === 'swarm') { // the player still plays: every throw counts, and it is never enough
    S.cast -= dt; e.mode = S.cast > 0 ? 'cast' : 'idle'; e.facing = Math.sign(h.pos.x - e.pos.x) || 1;
    if (S.cast > 0) bossAuraFx(e.center.clone().setZ(0.5), e.scale * 0.7);
    if (S.t > S.calls * 1.35 && swarm(S, b).length < MOST) call(S, b, Math.min(5, 2 + S.calls));
    if (!S.struck) return;
    // the body goes down
    app.intro = S; b.releaseGrab(true); b.pointer.mode = 'none'; b.inputLock = true;
    S.down = true; h.attackT = -1; h.slide = (Math.sign(h.pos.x - S.struck.pos.x) || 1) * 3; h.hp = h.hpMax; // (whole again only for the screen's sake: no red pulse, no dulled sound over what follows)
    h.body.setEyes(null); h.body.setFlash(1, 0xff3030); wormShown(h.body, false);
    blood(h.center, 40, V(Math.sign(h.slide), 0.6, 0), 7, 1.2); addShake(0.8); addKick(Math.sign(h.slide) * 0.3, -0.1); b.hitstop = 0.12; SFX.crunch(1); SFX.hostDeath();
    document.getElementById('hud')?.classList.add('scene'); // the bars of a dead body mean nothing now
    return go('fall');
  }

  if (S.phase !== 'purge' && !S.flee) { e.mode = 'idle'; e.facing = Math.sign(h.pos.x - e.pos.x) || 1; }
  const f = h.facing > 0 ? 1 : -1, chestX = h.pos.x - f * 1.15, // it lies on its back, its head away from where it looked
    out = Math.sign(h.pos.x - e.pos.x) || 1; // the way out: away from the giant

  if (S.phase === 'fall') { if (S.t > 1.1) go('worm'); }
  else if (S.phase === 'worm') {
    if (!S.worm) { const w = S.worm = newWorm(chestX, LANE, out); w.eaten = w.length; w.pos.y = 0.5; S.out = clamp(chestX + out * 2.9, -ARENA + 2, ARENA - 2); SFX.squelch(0.9); ring(V(chestX, 0.1, 0), 0x9dffb0, 3.4, 0.7); R.spellLight.position.set(chestX, 1.5, 2); R.spellLight.intensity = 30; }
    const w = S.worm; w.eaten = Math.max(0, w.eaten - dt * 1.9); w.crawl(V(S.out, 0, LANE), dt, 1.9);
    if (S.t > 2.5 && !S.beam) { S.beam = true; S.at = clamp(S.out + out * 1.5, -ARENA + 1, ARENA - 1); skyBeam(S.at, LANE, 1.9); SFX.possess?.(); SFX.lord?.(); }
    if (S.t > 3) {
      const c = S.mage = b.spawnChampion(S.at); c.body.inner.scale.multiplyScalar(1.15); c.scale = c.body.scale *= 1.15; c.pos.y = 12; c.mode = 'idle'; c.look(e.pos.x - S.at, 0);
      if (c.body.wormTail) c.body.wormTail.scale.multiplyScalar(2); // a worm sits on his neck, like the player's
      glowOf(c, 0.14); go('land');
    }
  } else if (S.phase === 'land') { // down the beam, and the ground throws back whoever stands near
    m.pos.y = Math.max(0, m.pos.y - dt * (6 + m.pos.y * 2.2));
    if (m.pos.y <= 0.02) {
      m.pos.y = 0;
      ring(V(m.pos.x, 0.1, 0), 0x9dffb0, 8, 0.7); ring(m.center, 0x9dffb0, 4, 0.5, false); magicFx(m.center.clone().setZ(0.8), 0x9dffb0, 2.4); dustFx(m.pos, 8, 2); addShake(1); b.hitstop = 0.08; SFX.slam?.(1.2);
      for (const o of swarm(S, b)) { o.hp = o.hpMax = 60; o.rise = 0; o.pos.y = Math.max(0, o.pos.y); const d = o.pos.x - m.pos.x, k = Math.max(0.35, 1 - Math.abs(d) / 9); b.launch(o, V((Math.sign(d) || 1) * 9 * k, 6 * k, 0)); }
      b.staged = true; // (no tips over a storm that is not the player's)
      b.has = () => true; b.ready = () => true; b.startCd = () => {}; b.spellTier = b.throwTier = () => 3; // all the gifts there are, at their highest
      go('purge'); S.step = 0;
    }
  } else if (S.phase === 'purge') purge(S, b, dt, go);
  else if (S.phase === 'revive') { // he walks over, and lights the body; the worm goes home
    const spot = clamp(h.pos.x + out * 2.4, -ARENA - 0.6, ARENA + 0.6), dx = spot - m.pos.x, w = S.worm;
    if (!S.lit && Math.abs(dx) > 0.15) { m.look(dx, 0); m.pos.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.4 * dt); m.mode = 'walk'; m.speed = 2.2; S.t = 0; }
    else {
      m.look(chestX - m.pos.x, 0);
      if (!S.lit) { S.lit = true; S.t = 0; skyBeam(chestX, LANE, 2.4); SFX.whisper?.(); }
      m.mode = S.t < 2.2 ? 'cast' : 'idle';
      if (S.t < 2.2 && (S.glowT = (S.glowT || 0) - dt) <= 0) { S.glowT = 0.28; magicFx(V(chestX, 0.7, 0.8), 0x9dffb0, 1.2); ring(V(chestX, 0.1, 0), 0x9dffb0, 2, 0.6); }
      R.spellLight.position.set(chestX, 1.6, 2.2); R.spellLight.intensity = Math.max(R.spellLight.intensity, 26 * Math.max(0, 1 - Math.abs(S.t - 1.2) / 1.6));
    }
    if (w && S.t > 0.3) { // back the way it came, onto the chest and in
      const d = Math.abs(w.pos.x - chestX);
      if (d > 0.12 && !w.home) w.crawl(V(chestX, 0, LANE), dt, 3.4, d < 0.9 ? 0.45 : 0);
      else { if (!w.home) { w.home = true; SFX.squelch(1); SFX.chomp?.(); } w.eaten += dt * 4.6; }
      if (w.eaten >= w.length) {
        w.remove(); S.worm = null; S.up = 0;
        h.body.setEyes('green'); h.body.setFlash(1, 0x9dffb0); wormShown(h.body, true);
        const c = V(chestX, 1, 0); possessFx(c, 0.45); ring(c.clone().setY(0.1), 0x9dffb0, 3, 0.7); SFX.possess(); addShake(0.4);
      }
    }
    if (S.up != null) { S.up = Math.min(1, S.up + dt / 1.25); if (S.up >= 1 && (S.stood = (S.stood || 0) + dt) > 0.5) go('word'); }
  } else if (S.phase === 'word') {
    m.look(h.pos.x - m.pos.x, 0); m.mode = 'idle';
    if (!S.say && S.t > 0.2) { S.say = add(S, 'mage-say', `<b>${LINE[0]}</b><b>${LINE[1]}</b>`); SFX.say('chosen', 0.1); }
    if (S.say) { const p = worldToScreen(m.pos.clone().setY(3.9 * m.scale)), w = S.say.offsetWidth / 2 + 16; S.say.style.left = clamp(p.x, w, innerWidth - w - 110) + 'px'; S.say.style.top = Math.max(p.y, S.say.offsetHeight + 12) + 'px'; }
    if (S.t > 2.5) S.say?.classList.add('two');
    if (S.t > 6.2) { S.say.classList.add('out'); go('gone'); }
  } else if (S.phase === 'gone') { // a flash of light, and nobody stands there any more
    if (S.t > 0.3 && !S.left) { S.left = true; possessFx(m.center.clone().setZ(0.8), 0.9); ring(V(m.pos.x, 0.1, 0), 0x9dffb0, 5, 0.6); R.spellLight.position.copy(m.center).add(V(0, 0, 3)); R.spellLight.intensity = 70; SFX.possess(); m.body.setFlash(1, 0xeafff0); }
    if (S.left) { const k = clamp(1 - (S.t - 0.3) / 0.22, 0, 1); m.body.root.scale.set(Math.max(0.02, k), 1 + (1 - k) * 0.7, Math.max(0.02, k)); if (!k) m.body.root.visible = m.body.shadow.visible = false; }
    if (S.t > 1.5) finish(app);
  }
  if (S.flee && !S.fled) { // it has seen enough
    bossWalk(S, e, -1, 6, dt);
    if (e.pos.x < screenToWorld(0, innerHeight * 0.6, V(), LANE).x - 3.5) { S.fled = true; e.body.root.visible = e.body.shadow.visible = false; }
  }
}

// every blow a different high gift, each where most of them stand
function purge(S, b, dt, go) {
  const m = S.mage, e = S.boss, L = swarm(S, b), side = (s) => { const A = L.filter(o => (o.pos.x - m.pos.x) * s > 0); return A.length ? A : L; }, big = L.filter(o => o.pos.x < m.pos.x).length * 2 >= L.length ? -1 : 1;
  const G = [
    [0.55, 'GROUND', () => { const A = side(-big).slice().sort((p, q) => flat(p.pos, m.pos) - flat(q.pos, m.pos)); b.castGround(A.slice(0, 3)); return A; }],
    [1.35, 'VORTEX', () => { const A = side(big); b.castVortex(mid(A)); const v = b.vortexes.at(-1); if (v) v.dur = 2.2; return A; }],
    [2.7, 'SMITE', () => { const A = side(-big); b.castSmite(mid(A)); return A; }],
    [3.9, 'SEVER', () => { const x = L.map(o => o.pos.x); b.castSever(V(Math.min(...x) - 3, 1.5, LANE), V(Math.max(...x) + 3, 1.2, LANE)); return L; }],
  ];
  S.castT = (S.castT || 0) - dt; m.mode = S.castT > 0 ? 'cast' : 'idle';
  if (!S.flee) { e.mode = S.t < 0.5 ? 'stun' : 'idle'; e.facing = Math.sign(m.pos.x - e.pos.x) || 1; }
  while (S.step < G.length && S.t >= G[S.step][0]) {
    const [, name, cast] = G[S.step++]; if (!L.length) continue;
    const at = cast(); S.castT = 0.75; m.look(mid(at).x - m.pos.x, 0);
    magicFx(m.center.clone().add(V(m.facing * 0.5, 0.8, 0.6)), 0x9dffb0, 2); floatText(m.center.add(V(0, 2.4, 0)), name, 'green big');
  }
  if (S.t > 3 && !S.flee) { S.flee = true; S.stepT = 0; SFX.bossRoar(); e.body.setFlash(0.7, 0x9dffb0); }
  if (S.t > 4.5) for (const o of L) if ((S.lastT = (S.lastT || 0) - dt) <= 0) { S.lastT = 0.1; ring(o.center, 0x9dffb0, 3, 0.4, false); b.kill(o, 'smite', V(Math.sign(o.pos.x - m.pos.x), 1, 0), 120); } // whoever is left
  if (S.t > 5.4 && !L.length) { b.vortexes.forEach(v => { v.t = Math.max(v.t, v.dur); }); go('revive'); }
}
function add(S, cls, html) { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; document.body.appendChild(el); S.dom.push(el); return el; }

function finish(app) { const S = app.giant; stopGiant(app); S.done?.(); }
export function stopGiant(app) {
  const S = app.giant; if (!S) return;
  for (const el of S.dom) el.remove(); S.worm?.remove();
  document.getElementById('hud')?.classList.remove('scene');
  delete app.game.ui.bossBar; app.giant = null; app.intro = null;
}
