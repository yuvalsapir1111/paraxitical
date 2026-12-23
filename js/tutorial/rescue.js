// PARAXITICAL — the saviour scene, played at the end of the third and last tutorial fight (js/tutorial/firstfight.js).
// The player clears that fight's waves on their own. As the last foe is about to fall, an ambush of foes far beyond the
// body's strength pours in from both sides; the body is beaten to the ground and sight turns red. A green beam
// falls from the sky, one of the Lord's great worm-ridden casters descends in it and kills every foe with a
// different high gift (smite, vortex, sever, boil, puppet, leech, ground, and a last wrath). He leans over the
// body and heals it (+100 HP), it rises, he says "You will one day be as strong as me, worm." / "For now, bide
// your time.", and the two walk off to the hamlet. Skippable from the fall onward.
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { ring, blood, magicFx, floatText } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { glow } from '../engine/textures.js';
import { Battle } from '../battle/combat.js';
import { worldToScreen } from '../engine/render.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// December 18: a bigger ambush, with bug-men and two Great Ones (the Great Ones fall to one blow: this is a show)
const AMBUSH = ['knight', 'locust', 'brute', 'mantis', 'BOSS:choirColossus', 'knight', 'wasp', 'beetle', 'grunt', 'locust', 'BOSS:bellAbbot', 'brute', 'mantis', 'ghoul', 'knight', 'locust'];
const LINES = ['YOU WILL ONE DAY BE AS STRONG AS ME, WORM.', 'FOR NOW, BIDE YOUR TIME.'];

// the moment to spring the ambush: the last tutorial fight's last wave is out and at most one foe still stands
export function rescueDue(app) {
  const b = app.battle, g = app.game;
  if (!b || b.result || app.rescue || g.meta.introSeen || !g.run.tutorial) return false;
  if (b.waveIdx < b.waves.length - 1 || b.spawnQueue.length) return false;
  return b.enemies.filter(e => !e.dead && !(e.ally > 0)).length <= 1;
}

export function startRescue(app) {
  const b = app.battle, g = app.game;
  app.firstFight = null;
  if (app.teach.lessonNow) app.teach.endLesson(false); app.teach.clear(); // no lesson cards over the story
  const prevAll = g.devAllSpells, prevCd = g.devNoCd;
  const S = app.rescue = { phase: 'ambush', t: 0, pt: 0, n: 0, step: 0, prevAll, prevCd, dom: [] };
  b.nextWave = () => {}; // the show decides when the fight ends
  b.noFoeIntro = true; // bug-men in the ambush are not "met" yet: their NEW FOE moment waits for a real fight
  // a Great One killed here gives no XP and does not count as a boss slain
  const bd = b.bossDeath.bind(b);
  b.bossDeath = (e) => { const k = b.stats.bossKilled, xp = b.stats.xp; bd(e); b.stats.bossKilled = k; b.stats.xp = xp; };
  b.inputLock = false;
  // the body is beaten down, but cannot die here
  b.hurtHost = (dmg, src) => {
    if (S.phase !== 'ambush' && S.phase !== 'fallen') return;
    const h = b.host, floor = h.hpMax * (S.phase === 'fallen' ? 0.02 : 0.06);
    Battle.prototype.hurtHost.call(b, Math.min(dmg, Math.max(0, h.hp - floor)), src);
  };
  // the host and the saviour are moved by the scene, not by the fight's AI
  const uh = b.updateHost.bind(b), ue = b.updateEnemy.bind(b);
  b.updateHost = (dt) => S.hostCtl ? S.hostCtl(b.host, dt) : uh(dt);
  b.updateEnemy = (e, dt) => e === S.champ && S.champCtl ? S.champCtl(e, dt) : ue(e, dt);
  app.ui.waveText('AMBUSH');
  SFX.bossRoar?.();
  addDom(S, 'div', 'rescue-red');
}

function addDom(S, tag, cls, text) {
  const el = document.createElement(tag); el.className = cls; if (text) el.textContent = text;
  // overlays go on the page itself: children of #ui get its entry animation, which pins their opacity
  (tag === 'button' ? document.getElementById('ui') : document.body).appendChild(el); S.dom.push(el); S[cls] = el; return el;
}
const alive = (b, S) => b.enemies.filter(e => !e.dead && e !== S.champ);
const foes = (b, S) => alive(b, S).filter(e => !(e.ally > 0));
function center(list) { const c = V(0, 1.2, 0); for (const e of list) { c.x += e.pos.x / list.length; c.z += e.pos.z / list.length; } return c; }

export function updateRescue(app, dt) {
  const S = app.rescue, b = app.battle, g = app.game; if (!S || !b) return;
  S.t += dt; S.pt += dt;
  const h = b.host;
  const go = (p) => { S.phase = p; S.pt = 0; S.step = 0; };
  const red = (v) => { if (S['rescue-red']) S['rescue-red'].style.opacity = v; };

  if (S.phase === 'ambush') {
    // foes far beyond this body pour in from both sides
    if (S.n < AMBUSH.length && (S.spawnT = (S.spawnT ?? 0) - dt) <= 0) {
      S.spawnT = 0.28;
      const kind = AMBUSH[S.n], side = S.n % 2 ? -1 : 1;
      if (kind.startsWith('BOSS:')) {
        // a Great One, quietly: no banner, bar or tip, no gifts of its own; a sliver of health, so one blow ends it
        const ui = g.ui, keep = [ui.bossBar, ui.banner, ui.hint]; ui.bossBar = ui.banner = ui.hint = () => {};
        try { const e = b.spawnBoss(kind.slice(5)); e.pos.x = side * 12.5; e.facing = -side; e.hp = e.hpMax = 30; e.boss.abilityT = 999; e.boss.summonT = 999; e.dmg *= 1.5; e.body.setEyes?.('red'); }
        finally { [ui.bossBar, ui.banner, ui.hint] = keep; }
      } else {
        const e = b.spawnEnemy(kind, side);
        e.dmg *= 3; e.hp = e.hpMax = e.hpMax * 1.5; e.entering = 0.2; e.body.setEyes('red');
      }
      S.n++;
    }
    if (S.pt > 2.2 && !S.said) { S.said = true; app.ui.waveText('TOO MANY TO BEAT'); }
    if (S.pt > 7 || h.hp <= h.hpMax * 0.07) {
      // the body falls
      go('fallen');
      app.intro = S; // the worm can do nothing now
      b.releaseGrab(true); b.inputLock = true;
      h.hp = Math.min(h.hp, h.hpMax * 0.05);
      S.hostCtl = (a, dt) => { a.fall = Math.min(1, a.fall + dt * 3); a.mode = 'down'; };
      SFX.hostDeath?.(); app.ui.waveText('YOUR HOST IS FALLING');
      document.body.classList.add('dying');
      const skip = addDom(S, 'button', 'btn intro-skip', 'Skip ▸▸'); skip.dataset.act = 'rescueSkip';
      app.ui.act('rescueSkip', () => finish(app));
    }
    return;
  }
  if (S.phase === 'fallen') {
    red(Math.min(0.9, S.pt / 2.6));
    if ((S.beatT = (S.beatT ?? 0) - dt) <= 0) { S.beatT = 0.7; SFX.heartbeat?.(0.9); }
    if (S.pt > 2.8) {
      // a green beam from the sky beside the body
      go('beam');
      const x = Math.max(-13, Math.min(13, h.pos.x + (h.pos.x > 8 ? -2.8 : 2.8))), z = h.pos.z;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(x, 20, z); m.scale.set(0.05, 1, 0.05); R.fx.add(m);
      const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xc8ffd0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      core.position.set(x, 1.2, z + 0.4); core.scale.set(4, 4, 1); R.fx.add(core);
      S.beam = { m, core, x, z };
      SFX.lord?.(); SFX.possess?.();
      app.ui.waveText('THE LORD SENDS HELP'); // December 19 playtest: "it isn't clear that someone comes to rescue you"
    }
    return;
  }
  const B = S.beam;
  if (B && S.phase !== 'leave') { // the beam pulses, then thins away once he has landed
    const k = S.phase === 'beam' ? Math.min(1, S.pt / 0.5) : Math.max(0, 1 - (S.landT ? (S.t - S.landT) / 1.6 : 0));
    const w = (0.15 + 0.85 * k) * (1 + Math.sin(S.t * 18) * 0.06);
    B.m.scale.set(w, 1, w); B.m.material.opacity = 0.42 * k; B.core.material.opacity = 0.8 * k;
    R.spellLight.position.set(B.x, 3, B.z + 3); R.spellLight.intensity = Math.max(R.spellLight.intensity, 60 * k);
    if (k <= 0 && S.landT) { B.m.parent?.remove(B.m); B.core.parent?.remove(B.core); B.m.geometry.dispose(); S.beam = null; }
  }
  if (S.phase === 'beam') {
    if (S.pt > 0.6 && !S.champ) {
      const c = S.champ = b.spawnChampion(B.x);
      c.pos.y = 9; c.pos.z = B.z; c.facing = Math.sign(h.pos.x - B.x) || -1; c.speed = 0;
      S.champCtl = (a, dt) => { a.mode = S.champMode || 'idle'; };
      c.body.setFlash(1, 0x9dffb0);
    }
    if (S.champ) {
      const c = S.champ;
      c.pos.y = Math.max(0, c.pos.y - dt * 7.5);
      c.mode = 'idle';
      if (c.pos.y <= 0) {
        // he lands: a shockwave throws every foe near him down, and sight clears
        S.landT = S.t; go('purge');
        ring(c.center, 0x9dffb0, 9, 0.8, false); ring(c.center, 0xffffff, 5, 0.4, true);
        R.shake = Math.min(1.6, (R.shake || 0) + 1.2); SFX.slam?.(1.2);
        for (const e of foes(b, S)) if (Math.abs(e.pos.x - c.pos.x) < 7) { e.down = 1.4; e.fall = 1; e.attackT = -1; e.pos.x += Math.sign(e.pos.x - c.pos.x) * 1.2; }
        app.ui.waveText("ONE OF THE LORD'S OWN");
        g.devAllSpells = true; g.devNoCd = true;
      }
    }
    return;
  }
  if (S.champ) S.champ.body.setFlash(0.25 + 0.15 * Math.sin(S.t * 5), 0x9dffb0);
  if (S.landT) { red(Math.max(0, 0.9 - (S.t - S.landT) / 1.2)); if (S.t - S.landT > 1.2) document.body.classList.remove('dying'); }

  if (S.phase === 'purge') {
    const c = S.champ, F = foes(b, S), at = (e) => e.center.clone();
    const heavy = F.find(e => e.weight !== 'light') || F[0];
    const far = [...F].sort((a, z) => Math.abs(z.pos.x - c.pos.x) - Math.abs(a.pos.x - c.pos.x));
    // every blow a different high gift
    const cast = [
      [0.7, 'SMITE', () => { if (F.length) b.castSmite(center(F.slice(0, 4))); }],
      [1.9, 'VORTEX', () => { if (far[0]) b.castVortex(at(far[0])); }],
      [3.1, 'SEVER', () => { const xs = F.map(e => e.pos.x); if (xs.length) { const z = center(F).z; b.castSever(V(Math.min(...xs) - 3, 1.6, z), V(Math.max(...xs) + 3, 1.1, z), true); } }],
      [4.2, 'BOIL', () => { if (heavy) b.castBoil(heavy); }],
      [5.1, 'PUPPET', () => { const e = F.find(f => f !== heavy); if (e) b.castPuppet(e); }],
      [6.0, 'LEECH', () => { b.castLeech(F.slice(0, 3)); }],
      [6.9, 'GROUND', () => { b.castGround(F.slice(0, 3)); }],
      [8.0, 'WRATH', () => { // the last: every foe still standing is struck from the sky at once
        alive(b, S).forEach((e, i) => setTimeout(() => { if (!e.dead && app.rescue === S) { ring(e.center, 0x9dffb0, 3, 0.4, false); b.kill(e, 'smite', V(Math.sign(e.pos.x - c.pos.x), 1, 0), 120); } }, i * 140));
      }],
    ];
    S.champMode = S.castT > 0 ? 'cast' : 'idle';
    S.castT = (S.castT || 0) - dt;
    while (S.step < cast.length && S.pt >= cast[S.step][0]) {
      const [, name, f] = cast[S.step++];
      S.castT = 0.7;
      const tgt = F.length ? center(F) : c.center; c.facing = Math.sign(tgt.x - c.pos.x) || c.facing;
      magicFx(c.center.clone().add(V(c.facing * 0.4, 0.8, 0.6)), 0x9dffb0, 2);
      floatText(c.center.add(V(0, 2.2, 0)), name, 'green big');
      try { f(); } catch (e) { console.warn(e); }
    }
    if (S.step >= cast.length && S.pt > 9.4 && !alive(b, S).length) {
      go('heal');
      g.devAllSpells = S.prevAll; g.devNoCd = S.prevCd;
      S.champMode = 'walk';
      S.side = Math.sign(c.pos.x - h.pos.x) || 1;
    }
    if (S.pt > 14) for (const e of alive(b, S)) b.kill(e, 'smite'); // never hang
    return;
  }
  if (S.phase === 'heal') {
    const c = S.champ, tx = h.pos.x + S.side * 1.05;
    c.facing = -S.side;
    if (Math.abs(c.pos.x - tx) > 0.08 && !S.leanT) { c.pos.x += Math.sign(tx - c.pos.x) * Math.min(2.2 * dt, Math.abs(tx - c.pos.x)); S.champMode = 'walk'; return; }
    S.champMode = 'idle'; S.leanT = (S.leanT || 0) + dt;
    lean(c, Math.min(1, S.leanT / 0.6));
    if (S.leanT > 0.9 && !S.healed) {
      // he heals the body
      S.healed = true;
      const p = h.center.clone();
      magicFx(p.clone().add(V(0, 0.2, 0.6)), 0x9dffb0, 2.2); ring(p, 0x9dffb0, 3, 0.6, false);
      h.hp = Math.min(h.hpMax, h.hp + 100);
      h.body.setFlash(0.9, 0x9dffb0);
      floatText(p.add(V(0, 1.5, 0)), '+100 HP', 'green big');
      SFX.possess?.();
    }
    if (S.leanT > 2.0) { go('rise'); }
    return;
  }
  if (S.phase === 'rise') {
    const c = S.champ;
    lean(c, Math.max(0, 1 - S.pt / 0.6));
    S.hostCtl = (a, dt) => { a.fall = Math.max(0, a.fall - dt * 1.4); a.mode = a.fall > 0.05 ? 'stun' : 'idle'; a.facing = S.side; };
    // he speaks
    const line = S.pt > 1.2 && S.pt < 4.6 ? LINES[0] : S.pt >= 4.9 && S.pt < 8 ? LINES[1] : null;
    say(S, c, line);
    if (S.pt > 8.2) { say(S, c, null); go('leave'); addDom(S, 'div', 'rescue-fade'); }
    return;
  }
  if (S.phase === 'leave') {
    // the two walk off toward the hamlet together
    const c = S.champ;
    S.hostCtl = (a, dt) => { a.facing = -1; a.mode = 'walk'; a.pos.x -= 2.1 * dt; };
    S.champMode = 'walk'; c.facing = -1; c.pos.x -= 2.1 * dt;
    if (S['rescue-fade']) S['rescue-fade'].style.opacity = Math.min(1, S.pt / 2.2);
    if (S.pt > 2.6) finish(app);
  }
}

// he bends over the body: the torso folds forward, the near hand reaches down
function lean(c, k) {
  const bd = c.body; if (!bd?.torso) return;
  bd.torso.rotation.x = Math.max(bd.torso.rotation.x, 0.85 * k); // absolute: the body's easing reads it back next frame
  if (bd.armL) bd.armL.rotation.x = bd.armL.rotation.x * (1 - k) + (-0.7) * k;
  if (bd.inner) bd.inner.position.y -= 0.12 * k;
}
// what he says, in a bubble over his head
function say(S, c, text) {
  let el = S.bubble;
  if (!text) { if (el) el.classList.remove('show'); return; }
  if (!el) el = S.bubble = addDom(S, 'div', 'rescue-say');
  if (el.textContent !== text) { el.textContent = text; el.classList.add('show'); }
  const p = worldToScreen(c.center.clone().add(V(0, 1.9 * (c.scale || 1), 0)));
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
}

// end the scene: the first fight counts as won and the body arrives in the hamlet
export function finish(app) {
  const S = app.rescue, b = app.battle, g = app.game; if (!S || !b) return;
  for (const el of S.dom) el.remove();
  if (S.beam) { S.beam.m.parent?.remove(S.beam.m); S.beam.core.parent?.remove(S.beam.core); }
  g.devAllSpells = S.prevAll; g.devNoCd = S.prevCd;
  document.body.classList.remove('dying', 'victory');
  app.rescue = null; app.intro = null;
  b.host.hp = Math.max(b.host.hp, Math.min(b.host.hpMax, 100));
  b.result = { win: true };
  g.meta.introSeen = true; g.saveMeta();
  // the Lord speaks once the body reaches the hamlet
  (app.news = app.news || []).push({ lord: 'SERVE ME, WORM. GROW GREAT, AS HE DID.' }, { lord: 'FAIL ME, AND YOUR GREEN FIRE GOES OUT. FOREVER.' });
  app.finishBattle(true);
}
