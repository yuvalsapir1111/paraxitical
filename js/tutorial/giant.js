// PARAXITICAL — the giant, the swarm and the mage, at the end of the opening's first fight (js/tutorial/opening.js).
// The story is Omer's (December 25; the three traitors are the film's, December 27), and nothing in it may jump: everybody walks, crawls, rises or falls to where they are.
//   1 enter   the body stands where it killed its last foe. A giant walks in from the left, at a giant's pace, stops, and its name
//             lands: the Mother of Hooks
//   2 swarm   it lifts its hook, and the dead climb out of the ground, more and more. The player fights on with all it has
//             (the grip works), but they are too many: the body goes down
//   3 worm    the worm crawls out of it, away from the giant. The swarm shrinks back from the green light, then closes in on it
//   4 mage    before they reach it, a mage comes down in a beam of light and throws them back
//   5 purge   USE MY POWER: three of the highest gifts, one after the other, each made by the player's own hand and each the end of a
//             whole crowd: the Eye's lightning, the green whirl, and the cut that goes through everybody (show.js; December 28, Ofek). The giant runs
//             off to the left before the last one. Whoever does nothing watches the mage do it himself
//   6 dead    THAT BODY IS DEAD: it burns to ash. TAKE A NEW ONE: three fall out of the light, each under a tag that says what it is
//             good at. A click picks one, the worm crawls in by itself (crawl.js) and it gets up (December 27, Ofek; Omer agreed)
//   7 word    the player's new body asks: WHO ARE YOU? The big Eye opens in the sky behind the mage: THE EYE SENT ME. Then, by themselves:
//             ONE DAY, YOU WILL BE AS STRONG AS ME. BUT NOW... GO. KILL THE WORMS OF YOUR THREE TRAITOR BROTHERS. (December 28,
//             Ofek: never two of them on the screen at once). Time to read each, and he is gone in a flash of light
// The giant gets away: it is the first of the three great ones the run is about, and KILL THE 3 TRAITORS shows it again.
import { BAKED } from '../sculpt/dress25.js';
import { LOOK25 } from '../sculpt/flag.js';
import { R, addShake, addKick, screenToWorld, worldToScreen } from '../engine/render.js';
import { blood, bossAuraFx, clearFX, dustFx, groundShockFx, magicFx, possessFx, ring } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { V, ARENA, LANE, flat, Actor } from '../battle/parts.js';
import { makeHostBody } from '../battle/actors.js';
import { Battle } from '../battle/combat.js';
import { newWorm, wormShown, skyBeam, startCrawl } from './crawl.js';
import { glowOf } from './coach.js';
import { skyEye } from './tear.js';
import { drill, show } from './show.js';
import { GLYPH } from '../ui/glyphs.js';

const DEAD = ['THAT BODY IS DEAD.', 'TAKE A NEW ONE.'], NEAR = 2.4, APART = 3.4; // the first of the three lies this far from the worm, and they lie this far from each other
// who says it ('me': the player's body), what, from when to when (as long as his voice needs), and the mage's recorded line
const TALK = [['me', 'WHO ARE YOU?', 0.5, 2.4], ['mage', 'THE EYE SENT ME.', 2.7, 5, 'eye'], ['mage', 'ONE DAY, YOU WILL BE<br>AS STRONG AS ME.', 5.3, 9.3, 'strong'], ['mage', 'BUT NOW...', 9.6, 11.3, 'now'],
  ['mage', 'GO. KILL THE WORMS<br>OF YOUR THREE TRAITOR BROTHERS.', 11.6, 16.1, 'go']];
const PACE = 3;            // the giant's walk
const AWAY = 7.5;          // how far from the body it stops
const RISERS = ['soldier', 'soldier', 'fast', 'soldier', 'soldier', 'fast']; // its own people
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
  b.updateEnemy = (e, dt) => { if (e === S.boss || e === S.mage) return; if (S.down && !e.dead && !e.airborne && !(e.rise > 0) && !(e.down > 0) && !(e.getup > 0) && !(e.stun > 0)) (S.phase === 'purge' ? drill(S, b, e, dt) : stalk(S, h, e, dt)); else ue(e, dt); };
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
  b.separate = () => { if (S.phase !== 'purge') shove(); if (S.down) h.pos.x = S.lies; if (S.mage && S.stands != null) S.mage.pos.x = S.stands; if (S.boss && S.boss.at != null) S.boss.pos.x = S.boss.at; };
  // the fight's own camera, until the worm is out. Then it holds everybody of the story in the picture, and glides
  const frame = b.frameFight.bind(b);
  b.frameFight = () => {
    frame(); if (!S.worm && !S.mage) return;
    const at = [S.mage && S.phase !== 'gone' ? S.mage.pos.x : S.at ?? S.out, b.host.pos.x]; if (!S.flee) at.push(S.boss.pos.x);
    R.camTargetX = clamp((Math.min(...at) + Math.max(...at)) / 2, -9, 9); R.spread = S.flee ? 1.31 : 1.39; if (S.flee) R.lift = 1.1;
  };
  g.ui.bossBar = () => {}; // (back in stopGiant)
}

// ---------- who moves how ----------
function hostTurn(S, b, h, uh, dt) {
  if (b.host !== h) { b.host.mode = 'idle'; b.host.fall = 0; b.host.attackT = -1; b.host.look(S.mage.pos.x - b.host.pos.x, 0); return; } // the new body, and nobody left to fight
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
    const f = b.spawnEnemy(b.foesFor(RISERS)[S.n++ % RISERS.length], -dir); b.riseFrom(f); f.hp = f.hpMax = 16;
    const behind = S.calls > 1 && i % 2, x = behind ? h.pos.x + dir * (3.4 + Math.random() * 3.6) : h.pos.x - dir * (3 + Math.random() * 4);
    f.pos.x = clamp(x, -ARENA + 1, ARENA - 1); f.look(h.pos.x - f.pos.x, 0); f.rise = 1 + i * 0.12;
  }
}
const swarm = (S, b) => b.enemies.filter(e => !e.dead && e !== S.boss && e !== S.mage);

export function updateGiant(app, dt) {
  const S = app.giant, b = app.battle; if (!S || !b) return;
  const h = b.host, go = (p) => { S.phase = p; S.t = 0; };
  tell(S, app, b, h, go, dt);
  if (S.boss) S.boss.at = S.boss.pos.x; if (S.mage) S.stands = S.mage.pos.x;
  if (!LOOK25 && S.mage && ['purge', 'dead', 'word'].includes(S.phase)) R.camTargetX = (S.mage.pos.x + b.host.pos.x) / 2; // (the classic look has no camera of its own for this)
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
    if (S.t > 0.35) { SFX.bossRoar(); go('swarm'); call(S, b, 3); const d = app.game.decree.steps[0]; app.ui.bigWord(d.name.toUpperCase(), 'slow', d.kin); } // (the first name the film said)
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
    if (!S.worm) { const w = S.worm = newWorm(chestX, LANE, out, b.run.parasite); w.eaten = w.length; w.pos.y = 0.5; S.out = clamp(chestX + out * 2.9, -ARENA + 2, ARENA - 2); SFX.squelch(0.9); ring(V(chestX, 0.1, 0), 0x9dffb0, 3.4, 0.7); R.spellLight.position.set(chestX, 1.5, 2); R.spellLight.intensity = 30; }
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
      b.noTips = true; // (no tips over a storm that is not the player's; not `staged`, which is for the body's own death and stops drawing it)
      b.has = () => true; b.ready = () => true; b.startCd = () => {}; b.spellTier = (id) => ({ smite: 2 }[id] || 3); // all the gifts there are (one Eye, wide enough for the crowd)
      b.castFlourish = () => {}; // (the sign of the player's own worm: this is not its power)
      go('purge');
    }
  } else if (S.phase === 'purge') { // his power, in the player's hand
    if (!S.ask) { S.ask = add(S, 'mage-say', '<b>USE MY POWER.</b>'); SFX.lord?.(); SFX.mage('power'); }
    overHead(S.ask, m); if (show(S, app, b, dt)) go('dead');
  }
  else if (S.phase === 'dead') newBodies(S, app, b, h, dt, go, out);
  else if (S.phase === 'word') {
    m.look(b.host.pos.x - m.pos.x, 0); m.mode = 'idle';
    const n = S.said || 0, L = TALK[n]; if (!S.eye && n > 0) { S.eye = skyEye(m.pos.x + (R.camTargetX - m.pos.x) * 0.5, true); if (!LOOK25) S.eye.position.y -= 1.3; S.dom.push({ remove: S.eye.leave }); SFX.lord(); }
    if (L && !S.say && S.t > L[2]) { S.say = add(S, 'mage-say ' + (L[0] === 'me' ? 'me' : 'under'), `<b>${L[1]}</b>${n === TALK.length - 1 ? `<i>${GLYPH.soul.repeat(3)}</i>` : ''}`); if (L[0] === 'me') SFX.whisper?.(); else SFX.mage(L[4]); }
    if (S.say) { if (L[0] === 'me') overHead(S.say, b.host, 3); else atFeet(S.say, m); }
    if (S.say && S.t > L[3]) { const old = S.say; old.classList.add('out'); setTimeout(() => old.remove(), 350); S.say = null; S.said = n + 1; if (S.said === TALK.length) go('gone'); }
  } else if (S.phase === 'gone') { // a flash of light, and nobody stands there any more
    if (S.t > 0.3 && !S.left) { S.left = true; possessFx(m.center.clone().setZ(0.8), 0.9); ring(V(m.pos.x, 0.1, 0), 0x9dffb0, 5, 0.6); R.spellLight.position.copy(m.center).add(V(0, 0, 3)); R.spellLight.intensity = 70; SFX.possess(); m.body.setFlash(1, 0xeafff0); }
    if (S.left) { const k = clamp(1 - (S.t - 0.3) / 0.22, 0, 1); m.body.root.scale.set(Math.max(0.02, k), 1 + (1 - k) * 0.7, Math.max(0.02, k)); if (!k) m.body.root.visible = m.body.shadow.visible = false; }
    if (S.t > 1.5) finish(app);
  }
  if (S.eye) { const L = S.eye.hold; L.lid += ((S.phase === 'word' ? 1 : 0.02) - L.lid) * Math.min(1, dt * 5); }
  if (S.flee && !S.fled) { // it has seen enough
    bossWalk(S, e, -1, 6, dt);
    if (e.pos.x < screenToWorld(0, innerHeight * 0.6, V(), LANE).x - 3.5) { S.fled = true; e.body.root.visible = e.body.shadow.visible = false; }
  }
}

// ---------- a new body, and the player's own choice ----------
function newBodies(S, app, b, h, dt, go, out) {
  const m = S.mage, w = S.worm, g = app.game, N = S.fresh ??= [];
  if (!S.room) { // where they will lie: on the side the giant came from. If the field ends too soon there, the worm and the mage make room
    S.room = true; const far = S.out - out * (NEAR + 2 * APART + 2.4); S.out += out * Math.max(0, 1 - ARENA - far * out); S.at = S.out + out * 1.9;
    S.tell = add(S, 'mage-say', `<b>${DEAD[0]}</b>`); SFX.lord?.(); SFX.mage('dead');
  }
  overHead(S.tell, m); w.crawl(V(S.out, 0, LANE), dt, 3.4);
  const dx = S.at - m.pos.x; if (Math.abs(dx) > 0.12) { m.look(dx, 0); m.pos.x += Math.sign(dx) * Math.min(Math.abs(dx), 3.2 * dt); m.mode = 'walk'; m.speed = 3; } else { m.look(-out, 0); m.mode = S.t > 1.5 && S.t < 3.6 ? 'cast' : 'idle'; }
  // the old one burns black and falls to ash
  const k = ease((S.t - 0.4) / 1.1), down = ease((S.t - 1.3) / 1);
  if (!S.ash) {
    h.body.setFlash(k, 0x070504); h.pos.y = -0.9 * down; if (k > 0.4 && (S.ashT = (S.ashT || 0) - dt) <= 0) { S.ashT = 0.12; dustFx(V(h.pos.x + (Math.random() - 0.5) * 2.4, 0, LANE), 2, 1.1, 0x2a2622); }
    if (down >= 1) { S.ash = true; h.body.root.visible = h.body.shadow.visible = false; }
  }
  if (S.t > 1.7 && !S.swept) { // a wave of his light, and nothing is left lying on the field
    S.swept = true; clearFX(); addShake(0.4); SFX.possess?.();
    ring(V(m.pos.x, 0.1, 0), 0x9dffb0, 18, 0.8); magicFx(m.center.clone().setZ(0.8), 0x9dffb0, 2.4); R.spellLight.position.copy(m.center).add(V(0, 0, 3)); R.spellLight.intensity = 60;
  }
  if (S.swept) { for (const c of b.corpses) c.remove(); b.corpses.length = 0; for (const e of b.enemies) if (e.dead && !e.gone) { e.gone = true; e.remove(); e.removeT = 99; } } // (the last ones may still be in the air)
  // three others, one after the other, down a beam each
  if (N.length < 3 && S.t > 0.2 + N.length * 0.3) { // (made ahead of time, one at a time, high out of the picture)
    const i = N.length, data = (S.cands ??= g.newBodies())[i], body = makeHostBody(data, b.world, b.run.parasite);
    const a = new Actor(body, { x: S.out - out * (NEAR + (2 - i) * APART), z: 0, facing: out, team: 'host', kind: 'host', hp: h.hpMax, dmg: h.dmg, speed: h.speed, range: h.range, cd: h.cd, weight: 'heavy' });
    a.data = data; a.pos.y = 40; a.fall = 1; a.mode = 'down'; body.setEyes(null); wormShown(body, false); N.push(a); (b.fallen ??= []).push(a);
  }
  if (S.t > 2.1 && !S.asked) { S.asked = true; SFX.mage('new'); S.tell.innerHTML = `<b>${DEAD[1]}</b>`; S.tell.forW = 0; }
  N.forEach((a, i) => {
    const t = S.t - 2.2 - i * 0.3; if (t > 0 && a.pos.y > 0) {
      if (!a.falls) { a.falls = true; a.pos.y = 11; skyBeam(a.pos.x - out * 1.1, LANE, 1.3); }
      a.pos.y = Math.max(0, a.pos.y - dt * 17); if (!a.pos.y) { dustFx(a.pos, 7, 1.7); addShake(0.3); SFX.thud?.(1); }
    }
    a.fall = 1; a.body.animate(dt, { mode: 'down', facing: a.facing, speed: 1, t: 0 }); a.sync();
  });
  if (S.t < 3.6 || N.length < 3 || N.some(a => a.pos.y > 0)) return;
  S.worm = null;
  startCrawl(app, { pick: true, worm: w, bodies: N.map(a => ({ a, data: a.data })), cx: (N[0].pos.x - out * 2.5 + m.pos.x + out) / 2, zoom: (LOOK25 ? 0.94 : 0.8) * clamp(Math.max(innerWidth / innerHeight, LOOK25 ? 1.6 : 0) / 1.75, 0.6, 1), dir: -out, // (a window narrower than 1.6 already has a wider lens)
   
    onFrame: (d, C) => { m.mode = 'idle'; m.body.animate(d, { mode: 'idle', facing: m.facing, speed: 1, t: 0 }); m.sync(); overHead(S.tell, m); if (C.target) S.tell.classList.add('out'); },
    onEnter: ({ a, data }) => {
      b.fallen = [h, ...N.filter(o => o !== a)]; b.host = a; S.down = false; a.mode = 'idle'; a.fall = 0;
      g.count('body_lost', { cause: 'opening', body: g.host?.archetype || 'none' }); g.count('body_taken', { body: data.archetype, number: 2, after_death: true, opening: true });
      g.host = Object.assign(data, { hp: null, possessedYear: g.run.year }); app.state = 'battle'; b.pointer.mode = 'none'; go('word');
    } });
}

// ---------- what is written over them ----------
// (a box is measured once for each window size: asking every frame makes the browser lay the whole page out again)
function sizeOf(el) { if (el.forW !== innerWidth) { el.forW = innerWidth; el.w2 = el.offsetWidth / 2; el.h1 = el.offsetHeight; } return el; }
function overHead(el, m, y = 3.9) { const p = worldToScreen(m.pos.clone().setY(y * m.scale)), w = sizeOf(el).w2 + 16; el.style.left = clamp(p.x, w, innerWidth - w - 110) + 'px'; el.style.top = Math.max(p.y, el.h1 + 12) + 'px'; }
// (under him, when the sky over him has the Eye in it)
function atFeet(el, m) { const p = worldToScreen(m.pos.clone().setY(-0.35)), w = sizeOf(el).w2 + 16; el.style.left = clamp(p.x, w, innerWidth - w) + 'px'; el.style.top = Math.min(p.y, innerHeight - el.h1 - 10) + 'px'; }
function add(S, cls, html) { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; document.body.appendChild(el); S.dom.push(el); return el; }

function finish(app) { const S = app.giant; stopGiant(app); S.done?.(); }
export function stopGiant(app) {
  const S = app.giant; if (!S) return;
  for (const el of S.dom) el.remove(); S.worm?.remove();
  document.getElementById('hud')?.classList.remove('scene');
  delete app.game.ui.bossBar; app.giant = null; app.intro = null;
}
