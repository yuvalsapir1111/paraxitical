// PARAXITICAL — the autobattle: host and enemy AI, telekinesis gestures, gore physics, bosses.
// The Battle class is split by feature: this file holds the fight's core (setup, the update loop, the host, enemies,
// damage and death, thrown bodies, cooldowns, the end). grab.js, spells.js, bosses.js and input.js add the rest.
import * as THREE from 'three';
import { R, R as R_, addShake, addKick, addImpact, toon } from '../engine/render.js';
import { LOOK25 } from '../sculpt/flag.js';
import { handRune, kill } from '../engine/spellfx/kit.js';
import { blood, decal, guts, organs, ring, line, floatText, activeSpikesNear, hitFx, hurtFx, dustFx, kegFx, fuseFx, bloodSpray, bloodMist, bloodPool, metalSparkFx, hurlTrailFx, stepDustFx, groundShockFx, bossDeathFx, ambientFx, castSigilFx, hurlImpactFx } from '../engine/fx.js';
import { makeEnemyBody, makeHostBody, makeBossBody } from './actors.js';
import { TUNE, RULES, CROWD, ENEMIES, BOSSES, landAt, SPELLS, THROW, ELITE, VOWS, GIFT_OF, ATTRITION, SHADE, PEAL } from '../game/data.js';
import { SFX, sfxAt, setMuffle, riseMusic } from '../engine/audio.js';
import { fightHurt } from '../engine/stats.js';
const at = (x) => sfxAt(x, R.camX || 0);
import { glow } from '../engine/textures.js';
import { V, clamp, ARENA, LANE, PROP_REST, BACK, FRONT, flat, toward, hasRelic, Actor, PropBody } from './parts.js';
import { Ragdoll } from './ragdoll.js';
import { tearOut } from './soul.js';
import { BattleMoves, MOVE } from './moves.js';
import { BattleGrab } from './grab.js';
import { BattleSpells } from './spells.js';
import { BattleBlink } from './blink.js';
import { BattleShield } from './shield.js';
import { BattleThralls } from './thralls.js';
import { BattleBosses } from './bosses.js';
import { BattleFoes, SHOTS } from './foes.js';
import { BattleVermin } from './vermin.js';
import { BattleEntrance } from './entrance.js';
import { BattleHarvest } from './harvest.js';
import { BattleGather } from './gather.js';
import { BattleQuake } from './quake.js';
import { BattlePhase2 } from './phase2.js';
import { BattleTurnFilm } from './turnfilm.js';
import { BattleCoward } from './coward.js';
import { BattleInput } from './input.js';
import { mixin } from '../engine/mixin.js';

const _X = new THREE.Vector3(1, 0, 0), _d = new THREE.Vector3();

// ---------- Battle ----------
export class Battle {
  constructor(game, mission) {
    this.game = game;
    this.run = game.run;
    this.hostData = game.host;
    this.cls = game.host.archetype; // the body's own gift (see CLASSES)
    this.world = game.world;
    this.mission = mission;
    this.land = mission?.land || landAt(mission?.place); // whose people come (PEOPLE in data.js)
    // the air of the place: embers and ash where something burns, low mist everywhere else
    this.ambient = /Burning|Siege|Fall of|Storming/.test(mission?.title || '') || mission?.type === 'siege' ? 'fire' : 'mist';
    this.t = 0;
    this.enemies = [];
    this.thralls = [];    // Summon Thrall: they are not in this.enemies, so no gift can hit them (js/battle/thralls.js)
    this.corpses = [];
    this.arrows = [];
    this.vortexes = [];
    this.burnLines = [];
    this.chains = [];
    this.tethers = [];    // Leech: blood lines from foes to the host, draining over time
    this.cds = {};        // seconds left before each spell answers again
    this.cdMax = {};      // the full length of the current cooldown (for the HUD dial)
    this.waveIdx = -1;
    this.spawnQueue = [];
    this.waveDelay = 1.2;
    this.result = null;
    this.endT = 0;
    this.timeScale = 1;
    this.slowmo = 0;
    this.stats = { kills: 0, creative: 0, rends: 0, puppets: 0, combo: 0, maxCombo: 0, xp: 0, le: 0, plunder: 0, style: 0, bossKilled: false, tome: false };
    this.comboT = 0;
    this.grab = null;     // { actors: [], offsets: [], tendrils: [] }
    this.pointer = { x: 0, y: 0, down: false, world: V(), hist: [], stroke: [], downT: 0, shakeDir: 0, shakeX: 0, rev: [] };
    this.clicks = { id: null, n: 0, t: 0 }; // fast clicks on one foe (Boil)
    this.chanceUsed = false; this.asking = null; // Second Chance (js/battle/spells.js)
    this.cocoon = 0;
    this.decoy = null;    // Blink: the shadow left behind (js/battle/blink.js)
    this.hostCast = 0;
    this.bossActor = null;
    this.rocks = [];
    this.mods = game.parasiteMods();
    this.buildHost();
    this.buildWaves();
    this.spawnProps();
    this.tendrilFx = [];
    if (mission?.boss && mission.decree) this.wantSecond(mission.boss);
  }

  spellTier(id) { return this.run.spells[id] || 0; }
  throwTier() { return this.run.throwLv || (this.game.devAllSpells ? 1 : 0); } // Grasp's Throw path
  has(id) { return this.spellTier(id) > 0 || this.game.devAllSpells; }

  // ---------- setup ----------
  buildHost() {
    const h = this.hostData;
    const eff = this.game.hostEffective();
    this.eff = eff;
    const body = makeHostBody(h, this.world, this.run.parasite);
    const a = new Actor(body, { x: LOOK25 ? -3 : -9, z: 0, facing: 1, team: 'host', kind: 'host', hp: eff.hpMax, dmg: eff.dmg, speed: eff.move, range: eff.range, cd: 1 / eff.atkSpeed, weight: 'heavy' });
    a.hp = clamp(h.hp ?? eff.hpMax, 1, eff.hpMax);
    a.hp = eff.hpMax; // full heal between missions
    this.host = a;
  }

  // type: a kind of foe, or figures of the same shape (a thrall's, js/battle/thralls.js)
  enemyStats(type, mulHp = 1) {
    const d = ENEMIES[type] || type;
    const m = this.mission;
    const yearF = 1 + (this.run.year / RULES.runYears) * 1.3;
    const diffF = 0.9 + m.difficulty * 0.15;
    const k = TUNE.difficulty * TUNE.enemyStats * yearF * diffF * (m.wagerK || 1); // a bigger wager brings stronger foes
    const H = d.weight === 'heavy' && this.game.constructor.heavyScale ? this.game.constructor.heavyScale(this.game.heavyK())  : { hp: 1, armor: 1, dmg: 1 };
    return { hp: d.hp * k * mulHp * (m.hpMul || 1) * H.hp, dmg: d.dmg * (0.8 + 0.35 * k) * (m.dmgMul || 1) * H.dmg, speed: d.speed, range: d.range, cd: d.cd, armor: (d.armor || 0) * H.armor };
  }

  buildWaves() {
    this.waves = this.mission.waves; // [[type, type, ...], ...]
  }

  spawnEnemy(type, side = 1, extra = {}) {
    const d = ENEMIES[type];
    const st = this.enemyStats(type, extra.hpMul || 1);
    const body = makeEnemyBody(type, this.world, extra.body || {});
    const x = LOOK25 ? side * (ARENA + 0.8 + Math.random() * 1.2) : side * (ARENA - 0.5 - Math.random() * 1.5); // through the gold doors at the sides
    if (extra.elite) { body.inner.scale.multiplyScalar(1.22); body.scale *= 1.22; st.dmg *= ELITE.dmgMul; }
    const a = new Actor(body, { x, z: LOOK25 ? LANE : (Math.random() - 0.5) * 3, facing: -side, team: 'enemy', kind: type, def: d, ...st, weight: d.weight, armor: st.armor ?? d.armor });
    a.entering = LOOK25 ? 1.1 : 0.6;
    if (extra.rise) this.riseFrom(a);
    if (extra.elite) {
      // the Tower's elite: bigger, much tougher, red-eyed, with a blood-red halo so it can't be missed
      a.elite = true; body.setEyes('red');
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xff3030, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.set(3.2, 3.6, 1); halo.position.set(0, 1.2, -0.2); body.root.add(halo); a.eliteHalo = halo;
      this.game.ui.waveText('ELITE ' + (d.name || type).toUpperCase());
    }
    else this.nameFoe(type);
    this.enemies.push(a);
    return a;
  }

  // the opening's rescuer: a robed human caster (not an enemy model). The Lord's Eye that sent him opens in the sky (js/tutorial/giant.js).
  // Fights as an ally of the worm.
  spawnChampion(x = -13) {
    const d = { name: 'The Mage', dmg: 12, speed: 1.6, range: 1.7, cd: 1.5, weight: 'heavy', voice: 'ogre' };
    const look = { stats: { might: 13, vigor: 12, grace: 12 }, look: 2, weapon: 'staff', upgrades: {},
      gear: LOOK25 ? { head: 'thornCrown', chest: 'templarPlate', shoulders: 'spikedPauldrons', legs: 'chausses', feet: 'sabatons' } : {} }; // the sculpted saviour wears the finest the Lord can give
    const body = makeHostBody(look, this.world, this.run.parasite);
    body.inner.scale.multiplyScalar(1.3); body.scale = 1.3;
    const a = new Actor(body, { x, z: 0, facing: 1, team: 'enemy', kind: 'champion', def: d, hp: 5000, dmg: d.dmg * 3, speed: d.speed * 1.8, range: d.range, cd: d.cd, weight: 'heavy', armor: 0.4 });
    a.ally = 999; a.champion = true;
    body.setEyes?.('green');
    this.enemies.push(a);
    return a;
  }

  // staged: its entrance (entrance.js) shows the name, the roar and the hint in its own time
  spawnBoss(id, { staged = false, x = LOOK25 ? 10.5 : 14 } = {}) {
    const d = BOSSES[id];
    const body = makeBossBody(id, this.world);
    body.inner.scale.setScalar(d.scale);
    body.scale = d.scale;
    const k = TUNE.difficulty * TUNE.enemyStats * (1 + this.run.year / RULES.runYears * 0.9) * (0.85 + this.mission.difficulty * 0.08); 
    const kw = this.mission.wagerK || 1, M = this.mission; // on a Hard job the Great One comes weaker; the later ones of a Decree stronger
    const a = new Actor(body, { x, z: LOOK25 ? LANE : -0.5, facing: x < 0 ? 1 : -1, team: 'enemy', kind: id, def: d, hp: d.hp * k * kw * (M.bossK || 1), dmg: d.dmg * (0.6 + 0.4 * k) * Math.sqrt(kw) * (M.bossDmg || 1), speed: d.speed, range: d.range, cd: d.cd, weight: 'colossal' });
    a.scale = d.scale;
    a.boss = { id, t: 0, abilityT: 5, summonT: 10, phase2: false, cracks: 0 };
    this.enemies.push(a);
    this.bossActor = a;
    if (!staged) {
      this.game.ui.bossBar(d.name, d.title, 1);
      this.game.ui.banner(d.name, d.title);
      this.game.ui.hint(d.hint, 6);
      SFX.bossRoar();
    }
    if (id === 'motherHooks') this.motherBrood(a);
    return a;
  }

  nextWave() {
    this.waveIdx++;
    this.shieldUsed = false; // the guard raises the shield again
    this.blockAt = 0;
    const isBossWave = this.mission.boss && this.waveIdx === this.waves.length;
    { const n = this.waves.length + (this.mission.boss ? 1 : 0); if (!this.game.ui.app?.intro) this.game.ui.wavePips(Math.min(this.waveIdx, n), n, !!this.mission.boss); }
    if (this.waveIdx >= this.waves.length + (this.mission.boss ? 1 : 0)) { this.win(); return; }
    if (isBossWave) {
      this.game.ui.waveText(this.mission.decree ? 'THE GREAT ONE' : 'A SHADE');
      SFX.wave?.();
      this.spawnQueue.push({ t: 1.2, boss: this.mission.boss });
      return;
    }
    const list = this.waves[this.waveIdx];
    riseMusic(this.waves.length < 2 ? 1 : this.waveIdx / (this.waves.length - 1)); // the song builds up to the last wave
    if (this.waveIdx > 0) SFX.wave?.();
    this.game.ui.waveText(`WAVE ${this.waveIdx + 1} / ${this.waves.length + (this.mission.boss ? 1 : 0)}`);
    if (this.waveIdx === 0 && this.mission.attrition) this.game.ui.hint('<b>LONG FIGHT</b><br>Kill with your gifts to heal', 5);
    let t = 0.6;
    const gentle = !!this.run.slow && this.run.missionsDone < 1; // the first real fight: from one side, one after another
    const bothSides = !gentle && (this.waveIdx > 0 || Math.random() < 0.6) && Math.random() < 0.75;
    list.forEach((type, i) => {
      const side = bothSides && i % 2 === 1 ? -1 : 1;
      this.spawnQueue.push({ t, type, side, rise: LOOK25 && !gentle && !ENEMIES[type].flying && Math.random() < 0.3 }); // some climb out of the ground behind the fight
      t += gentle ? 0.45 + Math.random() * 0.35 : 0.28 + Math.random() * 0.3;
    });
    if (this.mission.elite && this.waveIdx === this.waves.length - 1) this.spawnQueue.push({ t: t + 0.8, type: this.mission.elite, side: 1, elite: true }); // the Tower's elite joins the last wave
  }

  // ---------- main update ----------
  update(rawDt) {
    if (this.finished) return;
    if (this.decoy && (this.result || this.entrance || this.turning || this.harvest)) this.endDecoy();
    if (this.entrance) return this.updateEntrance(rawDt); // a great one is walking in: the fight waits
    if (this.turning) return this.updateTurning(rawDt); // a great one changes: the fight waits (js/battle/phase2.js)
    if (this.harvest) return this.updateHarvest(rawDt); // a great one is dead: the worm is cut out of it
    let dt = rawDt * TUNE.gameSpeed;
    if (this.slowmo > 0) { this.slowmo -= rawDt; dt *= 0.25; }
    // gift recharges keep real time while a lesson slows the world: slowed, a 5 s Grasp took about 28 s to come back
    // after a missed try (December 20 playtest, Rotem)
    const cdDt = Math.min(dt, 0.05);
    // while a new gift is being taught the world slows, so the gesture can be tried calmly (js/tutorial/teach.js decides when)
    if (this.lessonSlow) dt *= this.lessonSlow;
    if (this.hitstop > 0) { this.hitstop -= rawDt; dt *= 0.05; }
    dt = Math.min(dt, 0.05);
    this.t += dt;
    if (this.result) this.endT += rawDt;
    ambientFx(this.ambient, rawDt, R_.camX || 0);
    // low health: a heartbeat and a red pulse at the edges of sight
    if (!this.result && this.host && !this.host.dead) {
      const k = this.host.hp / this.host.hpMax;
      if (k < 0.35 && (this.dripT = (this.dripT || 0) - dt) <= 0) { // a badly hurt body drips as it fights
        this.dripT = 0.12 + k * 0.8 + Math.random() * 0.2;
        blood(this.host.center.clone().add(V((Math.random() - 0.5) * 0.5, (Math.random() - 0.3) * 0.8, 0)), 2, V(0, -0.5, 0), 1.2, 0.3);
      }
      setMuffle(k < 0.3 ? Math.min(0.75, (0.3 - k) / 0.3 * 0.9 + 0.15) : 0);
      R.hurtTarget = k < 0.35 ? Math.min(1, (0.35 - k) / 0.3) : 0;
      if (k < 0.3) {
        this.beatT = (this.beatT || 0) - rawDt;
        if (this.beatT <= 0) { this.beatT = 0.55 + k * 2; SFX.heartbeat(1 - k); this.game.ui.hurtFlash(0.25 + (0.3 - k) * 1.2); }
      }
    }

    else { setMuffle(0); R.hurtTarget = 0; }
    // waves
    if (!this.result) {
      const alive = this.enemies.filter(e => !e.dead && !(e.ally > 0)).length;
      if (alive === 0 && this.spawnQueue.length === 0) {
        this.waveDelay -= dt;
        if (this.waveDelay <= 0) {
          if (this.waveIdx >= 0 && !this.host.dead && !this.mission.attrition) this.host.hp = Math.min(this.host.hpMax, this.host.hp + this.host.hpMax * 0.1);
          this.nextWave();
          this.waveDelay = 1.6;
        }
      }
      for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
        const s = this.spawnQueue[i];
        s.t -= dt;
        if (s.t <= 0) {
          this.spawnQueue.splice(i, 1);
          if (s.boss) { this.bossEntrance(s.boss); return; }
          else { const a = this.spawnEnemy(s.type, s.side, s.elite ? { elite: true, hpMul: ELITE.hpMul } : { rise: s.rise }); if (s.hard && a) a.dmg *= s.hard; }
        }
      }
    }

    // spell cooldowns
    for (const k in this.cds) if (this.cds[k] > 0) this.cds[k] = Math.max(0, this.cds[k] - (this.lessonSlow ? cdDt : dt));
    if (this.grab && this.grab.t > this.holdMax()) {
      floatText(this.grab.actors[0].center.add(V(0, 1.4, 0)), 'YOUR GRIP SLIPS', 'grey');
      this.releaseGrab(true);
      this.pointer.mode = 'none';
    }

    this.updateSteer(dt);
    this.pickAttackers();
    if (!this.gather) this.updateHost(dt);
    for (const e of this.enemies) this.updateEnemy(e, dt);
    this.bloody(dt);
    if (LOOK25) this.updateCoward(dt); if (this.stats.fled) this.enemies = this.enemies.filter(e => !e.fled);
    this.updateThralls(dt);
    this.updatePress();
    this.updateGrab(dt);
    this.updateArrows(dt);
    this.updateFoes(dt);
    this.updateVermin(dt);
    this.updateVortexes(dt);
    this.updateDecoy(dt);
    this.updateBurnLines(dt);
    this.updateChains(dt);
    this.updateTethers(dt);
    this.separate();
    this.updateCorpses(dt);
    this.updateRocks(dt);
    this.updateProps(dt); this.updateQuake(dt);
    if (LOOK25) { this.holdLine(); this.pairUp(dt); }

    // combo decay
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.stats.combo = 0; }
    if (this.cocoon > 0) {
      this.cocoon -= dt;
      if (this.cocoonMesh) { this.cocoonMesh.position.copy(this.host.center); this.cocoonMesh.rotation.y += dt * 2; this.cocoonMesh.material.opacity = 0.35 + Math.sin(this.t * 10) * 0.1; }
      if (this.cocoon <= 0 && this.cocoonMesh) { this.cocoonMesh.parent?.remove(this.cocoonMesh); this.cocoonMesh = null; }
    }
    // spell light decay
    R.spellLight.intensity = Math.max(0, R.spellLight.intensity - dt * 60);

    // camera follows the action loosely
    if (this.gather) {} // (it has a camera of its own)
    else if (LOOK25) this.frameFight();
    else R.camTargetX = clamp(this.host.dead ? this.host.pos.x : this.host.pos.x * 0.45 + (this.grab ? this.grab.actors[0].pos.x * 0.25 : 0), -4, 4);

    // animate all bodies and sync roots
    if (this.gather) this.updateGather(rawDt); else if (!this.staged) this.animateActor(this.host, dt);
    for (const e of this.enemies) this.animateActor(e, dt);
    for (const t of this.thralls) this.animateActor(t, dt);

    // lord's eye follows the action
    this.game.ui.hud(this);
  }

  // ---------- host ----------
  updateHost(dt) {
    const h = this.host;
    if (h.dead) { if (!this.staged) this.updateFall(h, dt); return; }
    if (this.hostCast > 0) this.hostCast -= dt;
    if (this.cls === "pilgrim" && h.hp < h.hpMax) h.hp = Math.min(h.hpMax, h.hp + h.hpMax * 0.008 * dt);
    if (h.stun > 0) { h.stun -= dt; h.mode = 'stun'; return; }
    if (this.hostPassive) { h.mode = this.grab || this.hostCast > 0 ? 'grip' : 'idle'; h.look(1, 0.25); h.target = null; return; } // the practice yard: only the worm works
    if (h.pull) { // dragged by a hook
      h.pull.t -= dt;
      h.pos.x += (h.pull.x - h.pos.x) * Math.min(1, dt * 6); h.pos.z += ((h.pull.z ?? h.pos.z) - h.pos.z) * Math.min(1, dt * 6);
      h.mode = 'flail';
      if (h.pull.t <= 0) h.pull = null;
      return;
    }
    // a foe the host has chased for seconds without closing in is out of its reach (thrown past the wall, left hanging
    // after a grab...): skip it for a while, so the host never walks on the spot at the edge of the field
    const now = this.t;
    const foes = this.enemies.filter(e => !e.dead && !(e.ally > 0) && !e.grabbed && !(e.entering > 0.3) && !(e.skipUntil > now) && !e.away && !e.boss?.turn && !e.spared); // (nobody strikes at what is out of reach, or at one who has given up: coward.js)
    let target = null, best = 1e9;
    for (const e of foes) {
      const d = flat(e.pos, h.pos) + (e.airborne ? 6 : 0) + (e.fly || e.def?.flying && e.pos.y > 2.4 ? 8 : 0);
      if (d < best) { best = d; target = e; }
    }
    h.target = target;
    const lag = h.slowT > 0 ? 0.6 : 1; // tangled, stung or covered in dust (js/battle/foes.js)
    if (h.attackT >= 0) {
      const glory = this.cls === "squire" ? 1 + Math.min(0.4, this.stats.combo * 0.04) : 1;
      h.attackT += dt * lag * glory / Math.max(0.25, h.cd * 0.8);
      h.mode = 'attack';
      const aim = this.backingOff() || target;
      if (aim && flat(aim.pos, h.pos) < 4) h.look(aim.pos.x - h.pos.x, aim.pos.z - h.pos.z);
      if (!h.hitDone && h.attackT > 0.55) {
        h.hitDone = true;
        this.hostStrike();
      }
      if (h.attackT >= 1) { h.attackT = -1; h.attackCd = h.cd * 0.25; }
      return;
    }
    h.attackCd -= dt;
    if (!target) {
      // nothing to strike just now: hold the ground and face the nearest foe. It used to walk back to the left of the
      // field, which looked like running away whenever every foe was out of reach for a moment (December 22 playtest)
      let near = null, nd = 1e9;
      for (const e of this.enemies) if (!e.dead && !(e.ally > 0)) { const d = flat(e.pos, h.pos); if (d < nd) { nd = d; near = e; } }
      if (near) h.look(near.pos.x - h.pos.x, near.pos.z - h.pos.z);
      h.mode = this.grab || this.hostCast > 0 ? 'grip' : 'idle';
      return;
    }
    const to = toward(h.pos, target.pos), reach = this.hostReach(target);
    h.look(to.x, to.z);
    if (target.fly || target.def?.flying && target.pos.y > 2.4) { h.mode = (this.grab || this.hostCast > 0) ? 'grip' : 'idle'; return; } // out of reach: wait for it to swoop, or pull it down
    if (to.d > reach) {
      const C = h.chase && h.chase.e === target ? h.chase : (h.chase = { e: target, best: to.d, t: 0 });
      if (to.d < C.best - 0.3) { C.best = to.d; C.t = 0; } else if ((C.t += dt) > 2.5) { target.skipUntil = now + 4; h.chase = null; this.unstick(target); }
      h.go(to.x, to.z, h.speed * lag * dt);
      h.mode = 'walk';
    } else if (h.attackCd <= 0) {
      h.attackT = 0; h.hitDone = false; h.aim = target;
      at(h.pos.x); SFX.swing(clamp(h.cd / 0.9, 0.7, 1.4));
    } else h.mode = (this.grab || this.hostCast > 0) ? 'grip' : 'idle';
  }

  // a living foe out of place: pull it back inside the field and let it fall to the ground
  unstick(e) {
    if (e.dead || e.grabbed) return;
    e.keepIn(1);
    if (!e.def?.flying && e.pos.y > 0.05 && !e.airborne) { e.airborne = true; e.vel.set(0, 0, 0); }
  }

  // the shooter this swing was started on. It walks backwards the whole time, and used to step out of the blow: a swing that
  // has begun at one always lands (December 25). Not when it was lifted, thrown or carried far off in the meantime
  backingOff() {
    const h = this.host, e = h.aim;
    return e?.def?.ranged && !e.dead && !(e.ally > 0) && !e.grabbed && !e.airborne && e.pos.y < 2.5 && flat(e.pos, h.pos) < this.hostReach(e) + 2.5 ? e : null;
  }

  hostStrike() {
    const h = this.host, eff = this.eff, aim = this.backingOff();
    // whoever stands in the arc of the swing
    const targets = this.enemies.filter(e => {
      if (e.dead || e.ally > 0 || e.grabbed || e.pos.y >= 2.5 || e.away || e.fly || e.spared) return false;
      if (e === aim) return true;
      const to = toward(h.pos, e.pos); return to.d < this.hostReach(e) + 0.6 && (to.d < 0.9 || to.x * h.hx + to.z * h.hz > 0.3);
    });
    targets.sort((a, b) => (b === aim) - (a === aim) || flat(a.pos, h.pos) - flat(b.pos, h.pos));
    this.squash(h.pos.x + h.hx * 0.7, 1.5); // the vermin round its feet
    const cleave = targets.slice(0, eff.cleave);
    for (let i = 0; i < cleave.length; i++) {
      const e = cleave[i];
      let dmg = h.dmg * (i === 0 ? 1 : 0.5);
      if (this.cls === "butcher" && h.hp < h.hpMax * 0.3) dmg *= 1.5;
      const crit = Math.random() < eff.crit;
      if (crit) dmg *= 2;
      if (eff.down && !e.boss && (e.down > 0 || e.pinT > 0)) dmg *= 1 + eff.down; // the Gravedigger's Spade
      if (i === 0) this._lastCrit = crit;
      if (eff.bane && e.boss) dmg *= 1 + eff.bane; // the Templar's sword
      if (!eff.sunder) dmg *= 1 - e.armor;
      this.damage(e, dmg, { cause: 'melee', dir: V(h.hx, 0.3, h.hz), crit, source: 'host' });
      // how hard this body hits shows on every blow: upgrades and weapons make the flash bigger, hotter and sparkier
      const b = eff.dmgBoost || 1;
      hitFx(e.center.clone().add(V(-h.hx * 0.2, 0.2, 0.6 - h.hz * 0.2)), V(h.hx, 0, h.hz), i > 0 ? 1 : b >= 1.9 ? 4 : b >= 1.5 ? 3 : b >= 1.2 ? 2 : 1, crit);
      if (e.armor > 0.2) metalSparkFx(e.center.clone().add(V(-h.hx * 0.35, 0.3, 0.7)), V(h.hx, 0, h.hz), Math.min(1.5, e.armor * 2)); // steel rings and sparks
      if (eff.lifesteal && !h.dead) h.hp = Math.min(h.hpMax, h.hp + dmg * eff.lifesteal);
    }
    if (cleave.length) {
      // the blow lands: a beat of hit-stop (longer for a crit or a kill), a shove of the view the way it went
      const e0 = cleave[0], killed = e0.dead, b = eff.dmgBoost || 1;
      at(e0.pos.x); SFX.hit(e0.armor > 0.2, clamp(0.85 + (b - 1) * 0.5 + (this._lastCrit ? 0.3 : 0), 0.8, 1.5));
      this.hitstop = Math.max(this.hitstop || 0, this._lastCrit ? 0.085 : killed ? 0.065 : 0.04);
      addKick(h.facing * (this._lastCrit ? 0.22 : 0.12), -0.04);
      if (this._lastCrit) { addShake(0.18); addImpact(0.35); }
    }
    if (eff.peal && cleave.length && (this.peals = (this.peals || 0) + 1) % eff.peal === 0) this.tollOut(PEAL.r, PEAL.stun);
    if (eff.drag && cleave.length && (this.drags = (this.drags || 0) + 1) % eff.drag === 0) this.hookFarthest();
    // widow: finish the weak; bell-ringer: every 6th blow tolls
    if (this.cls === 'widow') for (const e of cleave) if (!e.dead && !e.boss && e.hp < e.hpMax * 0.15) { floatText(e.center.add(V(0, 1, 0)), 'MERCY', 'crit'); this.damage(e, e.hp + 1, { cause: 'melee', dir: V(h.hx, 0.3, h.hz), source: 'host' }); }
    if (this.cls === 'ringer' && cleave.length && (this.tolls = (this.tolls || 0) + 1) % 6 === 0) {
      SFX.bell(0.6); ring(V(h.pos.x, 0.1, h.pos.z), 0xc9a24a, 8, 0.6);
      for (const e of this.enemies) if (!e.dead && !e.boss && flat(e.pos, h.pos) < 4.5) e.stun = Math.max(e.stun || 0, 1.4);
      floatText(h.center.add(V(0, 1.2, 0)), 'TOLL', 'green');
    }
  }

  // ---------- enemies ----------
  updateEnemy(e, dt) {
    if (e.act && (e.dead || e.grabbed || e.airborne || e.stun > 0 || e.down > 0 || e.pinT > 0 || e.boil > 0 || this.staged)) this.endAct(e); // torn out of its trick
    if (e.boss && !e.dead) { // half of its health is gone: it changes, and nothing of the usual holds for it (js/battle/phase2.js)
      if (e.boss.turn) return this.updateTurn(e, dt);
      if (!e.boss.phase2 && e.hp < e.hpMax * 0.5 && !this.host.dead && !this.result && this.canTurn(e)) { e.boss.phase2 = true; return this.startTurn(e); }
    }
    if (e.entering > 0) e.entering -= dt;
    if (e.cook > 0 || e.boil > 0 || e.heat > 0) this.simmer(e, dt);
    if (e.rise > 0) { this.updateRise(e, dt); return; }
    if (e.pinT > 0) { e.pinT -= dt; if (Math.random() < dt * 3) ring(V(e.pos.x, 0.08, e.pos.z), 0x9dffb0, 1.4, 0.25); }
    if (e.dead) { this.updateFall(e, dt); if (e.airborne) this.updateAirborne(e, dt); return; }
    // only the very heaviest shake the ground as they walk
    if ((e.boss || (e.scale || 1) >= 1.3) && e.mode === 'walk' && !e.airborne && !e.grabbed && (e.stepT = (e.stepT || 0) - dt * (e.speed || 1)) <= 0) {
      e.stepT = 0.9 * (e.scale || 1); stepDustFx(e.pos, e.scale || 1); if (e.boss) addShake(0.06);
      at(e.pos.x); SFX.step?.(e.boss ? 1 : 0.7);
    }
    if (e.boil > 0) {
      e.boil -= dt;
      if (Math.random() < 0.3) blood(e.center, 1, V(0, 1, 0), 3, 0.5);
      e.stun = Math.max(e.stun || 0, 0.1); // it writhes, and strikes nobody
      if (e.boil <= 0) this.boilBurst(e);
      if (e.dead) return;
    }
    if (e.grabbed) { e.mode = 'flail'; return; }
    if (e.airborne) { this.updateAirborne(e, dt); return; }
    if (!e.def?.flying && !e.fly && e.pos.y > 0.05) { e.airborne = true; e.vel.set(0, 0, 0); return; } // never left hanging in the air
    if (e.def?.flying && (e.down > 0 || e.getup > 0 || e.stun > 0) && e.pos.y > 0) e.pos.y = Math.max(0, e.pos.y - 6 * dt); // stunned wings: it drops
    if (e.down > 0) { e.down -= dt; e.mode = 'down'; e.fall = Math.min(1, e.fall + dt * 6); if (e.down <= 0) { e.getup = 0.45; } return; }
    if (e.getup > 0) { e.getup -= dt; e.fall = Math.max(0, e.fall - dt * 3); e.mode = 'stun'; return; }
    e.fall = Math.max(0, e.fall - dt * 4);
    if (e.drag) return this.updateDrag(e, dt);
    if (e.stun > 0) { e.stun -= dt; e.mode = 'stun'; return; }
    if (e.dummy && !(e.ally > 0) && !this.fooled(e)) { // a practice target: it just stands there (or goes for Blink's shadow), and walks back to its place when thrown out of it
      e.attackT = -1;
      const dx = e.slot - e.pos.x, dz = -e.pos.z, d = Math.hypot(dx, dz), off = d > (e.homing ? 0.15 : 2);
      e.homing = off; e.mode = off ? 'walk' : 'idle';
      if (off) { const s = Math.min(d, 4.5 * dt) / d; e.pos.x += dx * s; e.pos.z += dz * s; e.look(dx, dz); } else e.look(this.host.pos.x - e.pos.x, this.host.pos.z - e.pos.z);
      return;
    }
    if (this.staged) return this.standBack(e, dt);
    if (e.boss) { this.updateBoss(e, dt); if (e.dead || e.bossBusy || e.eating || e.skipAI) { e.skipAI = false; return; } }

    // spikes field damages walkers
    if (this.spikeField > 0 && !e.thrall) {
      const s = activeSpikesNear(e.pos.x, e.pos.z, 0.9);
      if (s && this.t - (e.spikeHit || -9) > 1) { e.spikeHit = this.t; this.damage(e, 30 * this.spellMul(), { cause: 'spikes', dir: V(0, 1, 0), source: 'spell' }); if (e.dead) return; }
    }

    if (e.scared && !(e.ally > 0)) return this.cower(e, dt); // his nerve is gone (coward.js)

    // pick target
    let target;
    if (e.ally > 0) {
      target = this.preyOf(e);
      if (!target) { e.mode = 'idle'; return; }
    } else {
      target = this.fooled(e) ? this.decoy : this.host;
      let best = flat(target.pos, e.pos);
      for (const o of this.friends()) { const d = flat(o.pos, e.pos); if (d < best - 1) { best = d; target = o; } }
      if (this.host.dead) { e.mode = 'idle'; return; }
    }
    const to = toward(e.pos, target.pos), ad = to.d;
    e.look(to.x, to.z);
    const reach = e.range * e.scale ** 0.5 + (e.mid ? MOVE.midReach : 0) + (target.weight === 'colossal' ? target.scale * 0.4 : 0);
    const def = e.def || {};
    if (def.flying) { // hover height and the swoop clock run all the time, spitting or not
      e.swoopT = (e.swoopT ?? 3 + Math.random() * 3) - dt;
      if (e.swoopT < 0 && !e.swoop && e.attackT < 0) { e.swoop = true; e.swoopT = 2.2; }
      else if (e.swoopT < 0 && e.swoop) { e.swoop = false; e.swoopT = 5 + Math.random() * 3; }
      const want = e.swoop ? 1.1 : 3.6 + Math.sin(this.t * 2.3 + e.id) * 0.35;
      e.pos.y += (want - e.pos.y) * Math.min(1, dt * (e.swoop ? 4 : 2));
    }
    if (e.attackT >= 0) {
      e.attackT += dt / Math.max(0.3, e.cd * 0.7);
      const shoots = def.ranged && !e.swoop;
      const aim = shoots && SHOTS[def.shot]; // the poses it shoots with (a bow has its own)
      e.mode = aim ? 'act' : shoots ? 'shoot' : 'attack';
      if (aim) { e.pose = aim[e.attackT < 0.75 ? 0 : 1]; e.rate = e.attackT < 0.75 ? 8 : e.attackT < 0.85 ? 30 : 5; }
      if (!e.hitDone && e.attackT > (shoots ? 0.75 : 0.55)) {
        e.hitDone = true;
        if (shoots) this.shoot(e, target);
        else if (ad < reach + 0.7) this.enemyHit(e, target);
      }
      if (e.attackT >= 1) { e.attackT = -1; e.attackCd = e.cd * (0.6 + Math.random() * 0.6); }
      return;
    }
    e.attackCd -= dt;
    if ((def.skill || def.own) && this.trick(e, target, to, dt)) return;
    // flyers hover out of reach and spit; now and then they swoop low to sting, and can be hit
    if (def.flying) {
      e.mode = 'idle';
      if (e.swoop) {
        if (ad > reach) e.go(to.x, to.z, e.speed * 2.2 * dt);
        else if (e.attackCd <= 0) { e.attackT = 0; e.hitDone = false; }
      } else {
        if (ad < 5) e.go(-to.x, -to.z, e.speed * dt);
        else if (ad > 9) e.go(to.x, to.z, e.speed * dt);
        if (ad >= 2 && ad <= 12 && e.attackCd <= 0) { e.attackT = 0; e.hitDone = false; this.takeAim(e, target); } // shoots even while backing off
      }
      return;
    }
    if (def.ranged) {
      // backed against the wall it stands and shoots, instead of walking into the wall forever (December 22)
      const cornered = Math.abs(e.pos.x - to.x * 0.3) > ARENA - 0.7 || !LOOK25 && (e.pos.z - to.z * 0.3 < BACK + 0.05 || e.pos.z - to.z * 0.3 > FRONT - 0.05);
      if (ad < 6 && !cornered) { e.go(-to.x, -to.z, e.speed * 0.8 * dt); e.mode = 'walk'; }
      else if (ad > 10 || e.entering > 0) { e.go(to.x, to.z, e.speed * dt); e.mode = 'walk'; }
      else if (e.attackCd <= 0) { e.attackT = 0; e.hitDone = false; this.takeAim(e, target); }
      else e.mode = 'idle';
      return;
    }
    if (def.lunge) { e.lungeCd = (e.lungeCd ?? 1.5) - dt; if (e.lungeT > 0) e.lungeT -= dt; }
    if (def.lunge && e.lungeCd <= 0 && ad > reach && ad < 5 && this.mayStrike(e) && !(e.ally > 0)) {
      e.lungeT = 0.32; e.lungeCd = 3 + Math.random() * 1.5; // it waits, then crosses the gap in one leap
      line(e.center, e.center.add(V(to.x * 3, 0, to.z * 3)), 0xb8a888, 0.06, 0.2);
    }
    if (e.round) { this.goRound(e, dt); return; } // on its way round the host
    if (LOOK25 && target === this.host && !this.mayStrike(e)) { this.waitTurn(e, dt); return; } // three strike at a time, the rest wait beside and behind them (and some throw things: SKILL in foes.js)
    if (ad > reach) {
      const sp = e.speed * (e.ally > 0 ? 1.2 : 1) * (e.lungeT > 0 ? 4 : 1);
      e.go(to.x, to.z, sp * dt);
      e.mode = 'walk';
    } else if (e.attackCd <= 0) { e.attackT = 0; e.hitDone = false; if (target === this.host) this.warnBlow(e); if (Math.random() < 0.18) { at(e.pos.x); SFX.voice?.(def.voice, 0.6); } }
    else e.mode = 'idle';
  }

  enemyHit(e, target) {
    if (target === this.decoy) return this.hitDecoy(e);
    let dmg = e.dmg;
    if (e.boss || (e.scale || 1) >= 1.3) { groundShockFx(V(e.pos.x + e.hx * (e.range || 1.6) * 0.8, 0, e.pos.z + e.hz * (e.range || 1.6) * 0.8), e.scale || 1); addShake(0.18); } // the maul meets the earth
    at(target.pos.x);
    if (target === this.host) {
      this.hurtHost(dmg, e); this.foeBlow(e);
    } else {
      this.damage(target, dmg * 1.4, { cause: e.thrall ? 'puppet' : 'melee', dir: V(e.hx, 0.3, e.hz), source: e.thrall ? 'thrall' : 'enemy' });
      SFX.hit(target.armor > 0.2);
    }
  }

  // slow: no blow, but what goes on hurting (teeth of bugs, a puddle, a grip): no shield is raised against it
  hurtHost(dmg, src, slow = false) {
    const h = this.host;
    if (h.dead || this.result || this.harvest || this.asking || this.game.devGod) return;
    if (this.cocoon > 0) { floatText(h.center, 'WARDED', 'green'); return; }
    if (this.cls === "hunter" && Math.random() < 0.25) { floatText(h.center.add(V(0, 0.8, 0)), "DODGED", "green"); return; }
    if (this.cls === "guard" && !this.shieldUsed && !slow) { this.shieldUsed = true; floatText(h.center.add(V(0, 0.8, 0)), "BLOCKED", "green"); SFX.clink(); return; }
    if (this.eff.shield && !slow && !(dmg = this.shieldBlow(dmg, src))) return;
    dmg *= this.eff.dmgTaken * TUNE.blows * (LOOK25 && !src?.boss ? CROWD.blows : 1);
    if (this.eff.ward && (src ? src.boss : this.mission.boss)) dmg *= 1 - this.eff.ward; // the Templar's armour, against a great one
    h.hp -= dmg; fightHurt(h, dmg, src);
    if (this.eff.thorns && src && src.team === 'enemy' && !src.dead && src !== h) { this.damage(src, dmg * this.eff.thorns, { cause: 'melee', dir: V(Math.sign(src.pos.x - h.pos.x) || 1, 0.3, 0), source: 'host' }); }
    h.body.setFlash(0.8, 0xff3030);
    hurtFx(h.center.clone().add(V(0, 0.2, 0.6)), src ? Math.sign(h.pos.x - src.pos.x) : 1);
    blood(h.center, 8, V(src ? Math.sign(h.pos.x - src.pos.x) : 0, 0.4, 0), 5, 0.6);
    if (dmg >= 1) floatText(h.center.add(V(0, 0.6, 0)), Math.round(dmg).toString(), 'red'); // (never a red 0)
    this.game.ui.hurtFlash(clamp(dmg / h.hpMax * 4, 0.2, 1));
    if (dmg >= h.hpMax * 0.1) this.game.ui.bigHurt?.(clamp(dmg / h.hpMax * 3, 0.5, 1)); // a heavy blow: the edges of sight flash red
    addShake(0.15 + dmg / h.hpMax);
    { const away = src ? Math.sign(h.pos.x - src.pos.x) || 1 : 1, k = dmg / h.hpMax;
      at(h.pos.x); SFX.hurt?.(clamp(0.6 + k * 4, 0.6, 1.5));
      addKick(away * (0.12 + Math.min(0.3, k * 1.5)), -0.06);
      if (k > 0.12) { this.hitstop = Math.max(this.hitstop || 0, 0.06); addImpact(0.25 + k); } }
    { const away = src ? Math.sign(h.pos.x - src.pos.x) || 1 : 1; h.body.recoil?.(away, clamp(0.35 + dmg / h.hpMax * 3, 0.35, 1));
      if (src && src.weight !== 'light') { h.pos.x += away * 0.5; h.shove(0, away * 0.5); } }
    if (h.hp <= 0) {
      h.hp = 0;
      if (this.chanceLeft(src)) return;
      this.hostDies(src);
    }
  }

  hostDies(src) {
    const h = this.host;
    h.dead = true; h.hp = 0;
    h.mode = 'dead';
    this.releaseGrab(true);
    if (this.canStage?.()) { // thrown off its feet, away from the blow: the scene in js/battle/wither.js (js/main.js starts it after this frame)
      const way = src && src !== h ? Math.sign(h.pos.x - src.pos.x) || -h.facing : this.shotFrom || -h.facing;
      this.staged = way; h.body.setFlash(0.9, 0xff3030);
      blood(h.center, 50, V(way * 0.8, 0.6, 0), 8, 1.4); addShake(1); addKick(way * 0.4, -0.05); addImpact(0.8); SFX.hostDeath();
      return this.lose();
    }
    // a brutal end
    if (src && src.weight !== 'light' || Math.random() < 0.5) {
      if (Math.random() < 0.5) h.body.sever('head', V(-h.facing * 3, 7, 1), 14);
      else h.body.splitTorso(V(-h.facing * 3, 6, 0));
    }
    if (h.body.sculpted) new Ragdoll(h, V(src ? Math.sign(h.pos.x - src.pos.x) || 1 : -h.facing, 0.2, 0), 3);
    blood(h.center, 50, V(0, 1, 0), 8, 1.4);
    this.slowmo = 1.6;
    addShake(1); addImpact(0.8); R.hurtTarget = 1;
    SFX.hostDeath();
    this.lose();
  }

  // the host lies dying (js/battle/wither.js): whoever is left lets its blow end, then backs away from the place, and only looks on
  standBack(e, dt) {
    if (e.attackT >= 0) { e.hitDone = true; if ((e.attackT += dt / Math.max(0.3, e.cd * 0.7)) < 1) return; }
    e.attackT = -1; e.bossBusy = false; e.mode = 'idle';
    const S = this.stage; if (!S) return;
    const from = S.x + (S.way > 0 ? -1.7 : -2.6) - e.scale * 0.5, to = S.x + (S.way > 0 ? 2.6 : 1.7) + e.scale * 0.5, x = e.pos.x;
    e.look(S.x - x || 1, 0);
    if (x <= from || x >= to) return;
    const left = from < -ARENA + 1 ? false : to > ARENA - 1 ? true : x - from < to - x;
    e.pos.x += (left ? -1 : 1) * Math.min(4.5 * dt, left ? x - from : to - x); e.mode = 'walk';
  }

  // ---------- damage and death ----------
  spellMul() { return (this.mods.spellDmg || 1) * (this.cls === "witch" ? 1.25 : 1) * (hasRelic(this.run, "bellShard") ? 1.15 : 1) * (1 + (this.eff.gift || 0)); }

  damage(e, dmg, o = {}) {
    if (e.prop) return;
    if (e.dead && !e.corpse) return;
    if (e.dead) { // corpses just splatter
      blood(e.center, 6, o.dir, 4, 0.8);
      if (o.dir) e.body.rag?.hit(o.dir, 1.6);
      return;
    }
    // a great one between its two bodies cannot be hurt
    if (this.untouched(e)) { if (!e.boss.turn) return; if (this.t - (e.immuneMsg || -9) > 0.8) { floatText(this.mid(e).add(V(0, e.scale * 0.6, 0)), 'UNTOUCHABLE', 'grey'); e.immuneMsg = this.t; } SFX.clink(); return; }
    // Mother of Hooks is immune while chained
    if (e.boss && e.boss.id === 'motherHooks' && this.chains.some(c => c.alive)) {
      if (this.t - (e.immuneMsg || 0) > 0.8) { floatText(e.center.add(V(0, e.scale * 0.6, 0)), 'CHAINED: IMMUNE', 'grey'); e.immuneMsg = this.t; }
      SFX.clink();
      return;
    }
    if (e.boss?.second) dmg *= e.boss.second.hurt * (o.cause === 'impact' || o.cause === 'crash' ? 1.5 : 1); // the bell is broken: whatever is thrown still hurts the most
    else if (e.boss && e.boss.id === 'bellAbbot' && o.cause !== 'impact') dmg *= 0.3;
    if (e.boss && e.boss.vulnerable > 0) dmg *= 1.5;
    dmg = this.turnBlow(e, dmg, o); // its shield, its shell, its stone (js/battle/foes.js)
    if (e.boss?.second) { const lim = e.hpMax * (e.boss.vulnerable > 0 ? 0.055 : 0.035); if (dmg > lim) dmg = lim + (dmg - lim) * 0.35; } // however strong the player has become, the second body does not fall in three blows
    if (e.boss && !e.boss.phase2 && e.hp - dmg < e.hpMax * 0.5 && this.canTurn(e)) dmg = Math.max(0, e.hp - e.hpMax * 0.5) + 0.01; // no blow is so hard that it skips the change
    if (e.scared && dmg > 0) dmg = Math.max(dmg, e.hp + 1); // one touch is enough
    at(e.pos.x);
    e.hp -= dmg;
    if (o.source === 'spell' || o.cause === 'impact') this.game.ui.wormHit?.(dmg, false, Math.sign(o.dir?.x || 0)); // the worm feels what its gifts do
    e.body.setFlash(o.crit ? 1 : 0.7, o.source === 'spell' || o.cause === 'impact' ? 0xc8ffd0 : 0xffffff);
    const dir = o.dir || V(0, 1, 0);
    if (!e.def?.bloodless) blood(e.center, Math.min(40, 4 + dmg * 0.25), dir, 4 + Math.min(8, dmg * 0.05), 0.8);
    if (!e.def?.bloodless) bloodSpray(e.center, dir, Math.min(1, dmg / 45));
    if (dmg >= 6) floatText(e.center.add(V(0, 0.7 * e.scale, 0)), Math.round(dmg).toString(), o.crit ? 'crit' : (o.source === 'spell' || o.cause === 'impact' ? 'green' : ''));
    if (o.cause === 'melee' && e.light && !e.airborne && dmg > e.hpMax * 0.25) { e.pos.x += dir.x * 0.4; e.shove(0, dir.x * 0.4); }
    if (o.dir && !e.boss) { // the body gives way under the blow: only seen, it stands where it stood
      const k = clamp(0.6 + dmg / Math.max(60, e.hpMax) * 1.6, 0.6, 1.25) * (o.crit ? 1.25 : 1) * (e.weight === 'heavy' ? 0.7 : 1);
      e.body.recoil?.(dir.x, k); if (!e.airborne && !e.grabbed) e.shove(Math.sign(dir.x) * 5.5 * k);
    }
    if (e.boss) this.game.ui.bossBar(null, null, Math.max(0, e.hp / e.hpMax));
    if (e.boss && this.mission.attrition && o.source === 'spell') { // a Great One has no crowd to feed on: every tenth of its health torn off by gifts mends twice
      for (e.bled = (e.bled || 0) + dmg; e.bled >= e.hpMax * 0.1; e.bled -= e.hpMax * 0.1) this.mend(2);
    }
    if (e.hp <= 0) this.kill(e, o.cause || 'melee', dir, dmg, o);
    else if (o.cause === 'melee' && o.crit && e.light && Math.random() < 0.5 * TUNE.gore) {
      const limb = Math.random() < 0.6 ? 'armR' : 'armL';
      e.body.sever(limb, V(dir.x * 4, 5, 1));
    }
    if (!e.dead) { this.foeHurt(e); if (e.boss) this.jolt(e, dmg, o.cause); }
  }

  kill(e, cause, dir = V(0, 1, 0), dmg = 0, o = {}) {
    if (e.dead) return;
    if (e.thrall) return this.thrallEnds(e, dir);
    at(e.pos.x);
    if (!e.boss && Math.random() < 0.45) SFX.voice?.(e.def?.voice, 0.8);
    e.dead = true; e.hp = 0;
    e.attackT = -1; this.foeDies(e, cause);
    if (e.ally > 0) e.body.setEyes(null);
    const b = e.body;
    const goreRoll = Math.random() < 0.85 * Math.min(1, TUNE.gore + 0.3);
    const creative = ['impact', 'vortex', 'rend', 'sever', 'spikes', 'boil', 'crash', 'puppet', 'burn', 'leech', 'smite', 'blink'].includes(cause);
    if (creative && e.team === 'enemy') this.game.ui.wormHit?.(dmg, true, Math.sign(dir.x));
    let corpse = true;
    if (e.boss) {
      this.bossDeath(e);
      corpse = false;
    } else if (cause === 'rend') { // torn apart: nothing is left in the grip
      corpse = false;
      this.tornApart(e);
    } else if (cause === 'vortex' || cause === 'boil' || (cause === 'impact' && dmg > 70)) {
      b.explode(dir, cause === 'boil' ? 11 : 9);
      bloodMist(e.center, 1.1);
      corpse = false;
      SFX.splatter(1);
    } else if (cause === 'smite') {
      b.explode(V(dir.x * 0.5, 1, 0), 15);
      bloodMist(e.center, 1.2);
      organs(e.center, 3, V(dir.x * 0.3, 1, 0), 13);
      blood(e.center, 32, V(0, 1, 0), 14, 2);
      corpse = false;
      SFX.splatter(1);
    } else if (cause === 'impact' || cause === 'crash') {
      if (goreRoll) { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const l = b.nextLimb(); if (l) b.sever(l, dir.clone().multiplyScalar(6).add(V(0, 5, 0))); } }
      if (dmg > 45) { b.splitTorso(dir.clone().multiplyScalar(5).add(V(0, 6, 0))); bloodMist(e.center, 0.8); corpse = false; }
      SFX.splatter(0.7);
    } else if (cause === 'melee' || cause === 'puppet') {
      if (goreRoll) {
        const r = Math.random();
        if (r < 0.4) b.sever('head', V(dir.x * 5, 7, (Math.random() - 0.5) * 3), 16);
        else if (r < 0.65) b.splitTorso(V(dir.x * 3, 5, 0));
        else if (r < 0.85) b.sever(Math.random() < 0.5 ? 'armL' : 'armR', V(dir.x * 4, 6, 1));
      }
      SFX.splatter(0.5);
    } else if (cause === 'spikes') {
      b.sever(b.nextLimb() || 'head', V(0, 8, 0));
      guts(e.center, V(0, 1, 0), 5);
    }
    e.corpse = corpse && b.attached.torso;
    if (e.corpse && !e.def?.bloodless) setTimeout(() => { if (this.corpses.includes(e) && !e.airborne && !e.grabbed) bloodPool(e.pos.x, e.pos.z, 1.2 + (e.scale || 1) * 0.6); }, 700); // it bleeds out where it lies
    e.mode = 'dead';
    // killed in the hand (a slam, a blood line, a blow): the hand keeps the body, until the player lets go or the time is up. It opened here by itself,
    // and the foe slipped out of it (December 30, Ofek). A body in pieces is let go; Rend's is dropped where the shake was read (js/battle/input.js)
    if (this.grab?.actors.includes(e)) { if (cause === 'rend') e.grabbed = false; else if (!e.corpse) { this.dropFromGrip(e); e.airborne = false; } } else e.grabbed = false;
    if (b.sculpted && !e.boss && b.root.parent) new Ragdoll(e, dir, clamp(1.6 + dmg * 0.03, 1.6, 4.2)); // it goes down by its own weight
    if (e.corpse) {
      this.corpses.push(e); e.corpseT = 0;
      const fx = e.pos.x, heavy = e.weight !== 'light', armored = (e.armor || 0) > 0.2;
      setTimeout(() => { if (!e.airborne && !e.grabbed && !this.result) { at(fx); SFX.fall?.(heavy ? 1 : 0.7, armored); } }, 260 + Math.random() * 120);
    }
    // rewards
    if (e.team === 'enemy' && !e.isPuppetOrigin) {
      const d = e.def || {};
      const xp = (d.xp || 3) * (creative ? 1.5 : 1);
      this.stats.kills++;
      this.stats.xp += xp;
      const le = Math.round((d.plunder || 1) * 1.5 * (this.cls === "gravedigger" ? 1.5 : 1)) + RULES.lePerKill + (this.mods.killLE || 0); // plunder is now life essence
      this.stats.le += le; this.slew(e, le);
      if (creative) { this.stats.creative++; this.stats.style += 1; }
      this.contractKill(e, cause, false, o.gift);
      if (this.mission.attrition && !(e.ally > 0) && (creative || o.source === 'enemy')) this.mend(); // killed by a gift, or by a thrall
      if ((o.source === 'spell' || (!o.source && (cause === 'rend' || cause === 'sever' || cause === 'boil'))) && !(e.ally > 0)) this.giftKill(e);
      if (this.mods.killHeal && !this.host.dead) this.host.hp = Math.min(this.host.hpMax, this.host.hp + this.mods.killHeal);
      this.stats.combo++; this.comboT = 2.2;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
      if (this.stats.combo >= 3) this.game.ui.combo(this.stats.combo);
      if (!this.game.run?.tutorial && (this.stats.combo === 6 || this.stats.combo === 12)) this.game.ui.lordSay('pleased');
    }
    addShake(creative ? 0.35 : 0.15);
    if (creative && dmg > 30) { this.hitstop = Math.max(this.hitstop || 0, 0.07); addImpact(0.3); }
  }

  // Rend's kill: every part still on the body flies its own way, with its insides, a red cloud and a floor full of blood
  tornApart(e) {
    const b = e.body, c = e.center.clone(), z = e.scale || 1;
    for (const n of ['head', 'armL', 'armR', 'legL', 'legR']) {
      const a = Math.random() * 6.28, sp = 6 + Math.random() * 6;
      b.sever(n, V(Math.cos(a) * sp, 6 + Math.random() * 7, Math.sin(a) * sp * 0.4), 20);
    }
    b.splitTorso(V((Math.random() - 0.5) * 6, 10, 0));
    organs(c, 7, null, 11); guts(c, V(0, 1, 0), 8);
    blood(c, 70, null, 11, 2.4); blood(c, 40, V(0, 1, 0), 13, 1.4);
    bloodMist(c, 1.3 * Math.min(1.4, z)); bloodSpray(c, V(1, 0.4, 0), 1); bloodSpray(c, V(-1, 0.4, 0), 1);
    for (let i = 0; i < 5; i++) decal(e.pos.x + (Math.random() - 0.5) * 3.4, e.pos.z + (Math.random() - 0.5) * 2, 0.7 + Math.random() * 0.8);
    bloodPool(e.pos.x, e.pos.z, 1.6 * z);
    SFX.splatter(1); addShake(0.35);
  }

  // a job of attrition: what a gift kills closes some of the body's wounds
  mend(k = 1) {
    const h = this.host; if (h.dead || h.hp >= h.hpMax) return;
    const n = Math.min(h.hpMax - h.hp, h.hpMax * ATTRITION.mend * k); h.hp += n; this.stats.mended = (this.stats.mended || 0) + n;
    floatText(h.center.add(V(0, 1.1, 0)), '+' + Math.max(1, Math.round(n)), 'green');
  }

  bossDeath(e) {
    const b = e.body;
    this.stats.bossKilled = true;
    this.stats.xp += Math.round(e.def.xp * (this.mission.shade ? SHADE.pay : 1)); this.clearSecond();
    if (this.canHarvest(e)) return this.startHarvest(e); // a real one is cut open for the worm in it
    this.slowmo = 2.0;
    addShake(1.6); addImpact(1);
    SFX.bossDeath();
    for (let i = 0; i < 4; i++) setTimeout(() => { const c = e.center.add(V((Math.random() - 0.5) * 2, Math.random() * 2, 0)); blood(c, 80, V((Math.random() - 0.5) * 2, 1, 0), 12, 2); organs(c, 6, null, 10); }, i * 180);
    if (this.mission.decree && this.run.decreeId === 'bells') tearOut(e); // a real one of the three traitors: what the Lord wants back tears itself out
    b.explode(V(0, 1, 0), 14);
    bossDeathFx(e.center.clone().setZ(e.pos.z + 0.6), Math.min(1.6, (e.scale || 1) * 0.7));
    ring(e.center, 0x9dffb0, 14, 1.2, false);
    this.game.ui.bossBar(null, null, 0);
    this.game.ui.banner('DEVOURED', e.def.name);
    // its chains and summons die with it
    for (const c of this.chains) c.alive = false;
  }

  updateFall(e, dt) {
    if (e.dead) {
      e.fall = Math.min(1, e.fall + dt * 3.5);
      e.mode = 'dead';
      if (!e.airborne && !e.grabbed && e.pos.y > 0) { e.pos.y = Math.max(0, e.pos.y - dt * 8); }
    }
  }

  updateCorpses(dt) {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.corpseT += dt;
      // a body that has lain still a while stops casting a shadow (eleven fewer draws each in the shadow pass);
      // picked up or thrown, it casts again
      const still = c.corpseT > 2.5 && !c.airborne && !c.grabbed;
      if (still !== !!c.shadowOff) {
        c.shadowOff = still;
        c.body.root?.traverse(o => { if (!o.isMesh) return; if (still) { o.userData.cs = o.castShadow; o.castShadow = false; } else if (o.userData.cs != null) o.castShadow = o.userData.cs; });
      }
      if (c.corpseT > 30 || !c.corpse) {
        if (c.corpseT > 30) { c.pos.y -= dt * 0.3; if (c.corpseT > 33) { c.remove(); c.corpse = false; } }
        if (!c.corpse) { this.corpses.splice(i, 1); }
      }
    }
    // too many bodies: the oldest sink into the ground instead of vanishing at once
    { let over = this.corpses.filter(c => c.corpseT <= 30).length - 20;
      for (const c of this.corpses) { if (over <= 0) break; if (c.corpseT <= 30 && !c.grabbed && !c.airborne) { c.corpseT = 30; over--; } } }
    while (this.corpses.length > 30) { const c = this.corpses.shift(); c.remove(); c.corpse = false; }
    // forget fully removed dead enemies
    this.enemies = this.enemies.filter(e => !e.dead || e.corpse || e.fall < 1 || e.airborne || (e.removeT = (e.removeT || 0) + dt) < 18 || (e.remove(), false));
  }

  // ---------- arena objects ----------
  spawnProps() {
    this.props = [];
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const kind = Math.random() < 0.4 ? 'keg' : 'stone';
      const x = -8 + i * (16 / n) + Math.random() * 3;
      const a = new Actor(new PropBody(kind), { x, z: LOOK25 ? LANE : (Math.random() - 0.5) * 2.6, team: 'prop', kind, hp: 1, weight: 'light' });
      a.prop = kind; a.mode = 'idle';
      this.props.push(a);
    }
  }
  updateProps(dt) {
    for (const p of this.props) {
      if (p.airborne && !p.grabbed) this.updateAirborne(p, dt);
      // once lifted it flies in the fighters' own plane, so what it seems to hit is what it hits
      const zt = p.grabbed || p.airborne ? 0 : LOOK25 ? PROP_REST : 1.1;
      p.body.zOff += (zt - p.body.zOff) * Math.min(1, dt * 8);
      p.sync();
    }
    for (const p of this.props) if (p.gone) p.remove();
    this.props = this.props.filter(p => !p.gone);
    // until the worm has blown one up, the kegs call out to it
    const meta = this.game.meta;
    if (!meta.seenTips?.prop && !this.mission.lesson && !this.game.ui.app?.training && !this.grab && !this.game.devAllSpells && (this.propCueT = (this.propCueT ?? 2) - dt) <= 0) {
      this.propCueT = 4;
      for (const p of this.props) if (p.prop === 'keg' && !p.airborne) { floatText(p.center.add(V(0, 1.1, 0)), 'GRAB · THROW', 'green'); ring(V(p.pos.x, 0.1, p.pos.z + p.body.zOff), 0xff7a2a, 1.4, 0.5); }
    }
  }
  // a powder keg bursts on any hard landing
  kegBlast(p) {
    if (p.gone) return;
    p.gone = true; p.airborne = false;
    if (this.grab && this.grab.actors.includes(p)) this.dropFromGrip(p);
    const c = p.center;
    ring(V(c.x, 0.1, c.z), 0xff7a2a, 6, 0.5); ring(c, 0xffb050, 5, 0.4, false);
    kegFx(c); this.squash(c.x, 4.2);
    decal(c.x, c.z, 2.2);
    addShake(0.9); this.hitstop = 0.08;
    at(c.x); SFX.keg ? SFX.keg() : (SFX.thud(1), SFX.crunch(1));
    addKick(0, 0.25); addImpact(0.6);
    floatText(c.add(V(0, 1, 0)), 'BOOM', 'crit big');
    for (const o of this.enemies) {
      if (o.dead || o.grabbed) continue;
      const d = LOOK25 ? flat(o.pos, c) : Math.hypot(o.pos.x - c.x, (o.pos.z - c.z) * 0.6);
      if (d > 4.2) continue;
      const to = toward(c, o.pos), dir = V(to.x, 0.8, to.z);
      this.damage(o, (60 - d * 8) * this.spellMul(), { cause: 'impact', dir, source: 'spell' });
      if (!o.dead && o.light) this.launch(o, V(dir.x * 9, 8, dir.z * 9));
      else if (!o.dead && o.weight === 'heavy') { o.stun = Math.max(o.stun || 0, 1.5); }
    }
    if (this.game.meta.seenTips && !this.game.meta.seenTips.prop) { this.game.meta.seenTips.prop = true; this.game.saveMeta(); }
  }

  // ---------- physics of thrown bodies ----------
  updateAirborne(e, dt) {
    e.vel.y -= 26 * dt;
    // never stuck in the air (December 18: two bodies knocked each other up again and again in the practice yard, and hung
    // there out of reach): a body aloft for over 4 seconds simply drops
    if (this.t - (e.whirlT ?? -9) < 0.3) e.airT = 0; // held up by a Vortex on purpose
    if ((e.airT = (e.airT || 0) + dt) > 4 && !e.grabbed) { e.pos.y = Math.min(e.pos.y, 0); e.vel.set(0, Math.min(0, e.vel.y), 0); }
    if (!e.prop && e.vel.length() > 10 && (!LOOK25 || this.t - (e.thrownT ?? -9) < 1.2 && this.t - (e.whirlT ?? -9) > 0.5)) hurlTrailFx(e.center.clone().setZ(e.pos.z + 0.6), e.vel); // a streak behind a hurled body
    if (e.prop === 'keg' && !e.gone && (e.fuseT = (e.fuseT || 0) - dt) <= 0) { e.fuseT = 0.045; fuseFx(e.center); } // lit in flight
    e.pos.addScaledVector(e.vel, dt);
    e.spin += e.vel.x * dt * -0.35;
    e.mode = 'flail';
    const sp = e.vel.length();
    // collide with other actors (bonecrash)
    // (bodies spinning in a Vortex only jostle: they don't crash into each other, or it becomes a blender)
    // a stone or keg let go too softly still hurts whoever it lands on (a falling rock is a rock), it just knocks no one down.
    // So does one thrown too slowly to crash (December 22: Omri's soft throws landed on foes for 0 and the stone looked spent)
    if (e.prop && (e.weakToss || sp <= 7) && !e.spent && sp > 2.5) {
      for (const o of this.enemies) {
        if (o === e || o.grabbed || o.dead || o.champion || (o.ally > 0) || o.away) continue;
        if (o.lastCrash === e.id && this.t - o.lastCrashT < 0.6) continue; // it just crashed into this one at speed
        const r = 0.75 * (e.scale + o.scale), dx = o.pos.x - e.pos.x, dy = (o.pos.y + 1 * o.scale) - (e.pos.y + 1 * e.scale);
        if (Math.abs(o.pos.z - e.pos.z) > (LOOK25 ? 0.7 : 1.8) + o.scale || dx * dx + dy * dy >= r * r) continue;
        if (e.prop === 'keg') { this.kegBlast(e); return; }
        this.damage(o, Math.max(14, sp * 2.2) * this.spellMul(), { cause: 'crash', dir: V(Math.sign(e.vel.x) || 1, 0.3, 0), source: 'spell' });
        o.body.setFlash?.(0.6, 0xffffff); SFX.thud(0.6); dustFx(o.center, 3, 1);
        e.spent = true; e.vel.x *= -0.3; break;
      }
    }
    if (sp > 7 && !e.weakToss && !e.spent && !(this.t - (e.whirlT ?? -9) < 0.3)) {
      const eHeavy = e.weight === 'heavy';
      for (const o of this.enemies) {
        if (o === e || o.away || o.grabbed || (o.dead && !o.corpse) || o.lastCrash === e.id && this.t - o.lastCrashT < 0.4) continue;
        if (e.lastCrash === o.id && this.t - e.lastCrashT < 0.6) continue; // the body that just knocked this one can't be knocked straight back
        const r = 0.75 * (e.scale + o.scale) * (o.weight === 'colossal' ? 0.9 : 1);
        const dx = o.pos.x - e.pos.x, dy = (o.pos.y + 1 * o.scale) - (e.pos.y + 1 * e.scale);
        if (Math.abs(o.pos.z - e.pos.z) > (LOOK25 ? 0.7 : 1.8) + o.scale) continue;
        if (dx * dx + dy * dy < r * r) {
          o.lastCrash = e.id; o.lastCrashT = this.t; e.lastCrash = o.id; e.lastCrashT = this.t;
          const reLaunch = !(o.airborne && (o.knockN || 0) >= 2); // a body already knocked twice in this flight is hurt, not thrown again
          const hurt = THROW.hurt[this.throwTier()] * this.eff.hurl;
          let dmg = sp * 1.5 * hurt * this.spellMul() * (e.prop === "stone" ? 1.8 : 1);
          const dir = V(e.vel.x, 0, e.vel.z).normalize().setY(0.3);
          let stop = false; // a wall: the flying body ends its run here
          if (o.boss && o.boss.id === 'bellAbbot' && !o.boss.second && !o.boss.turn) {
            dmg *= 4; o.boss.cracks++;
            SFX.bell(0.6);
            floatText(o.center.add(V(0, o.scale * 0.6, 0)), 'THE BELL CRACKS', 'green big');
            if (o.body.bellMat) o.body.bellMat.color.lerp(new THREE.Color(0x7a1a1a), 0.15);
            ring(o.center, 0xc9a24a, 6, 0.5, false);
            this.damage(o, dmg, { cause: 'impact', dir, source: 'spell' });
            stop = true;
          } else if (o.weight === 'colossal') {
            this.damage(o, dmg, { cause: 'impact', dir, source: 'spell' });
            stop = true;
          } else if (!o.dead) {
            this.damage(o, dmg * 0.8, { cause: 'crash', dir, source: 'spell' });
            const oHeavy = o.weight === 'heavy';
            if (!o.dead && (!oHeavy || eHeavy) && !reLaunch) { /* hurt only */ }
            else if (!o.dead && (!oHeavy || eHeavy)) { o.knockN = (o.knockN || 0) + 1; this.launch(o, V(e.vel.x * 0.6, Math.abs(e.vel.y) * 0.4 + 5, e.vel.z * 0.6)); if (oHeavy) { floatText(o.center.add(V(0, o.scale * 1.2, 0)), 'HEAVY DOWN', 'green big'); if (e.heavyScored === false) { e.heavyScored = true; this.game.ui.app?.trainingCast?.('heavyHurl'); } } } // knocked down
            else if (!o.dead) { // only a heavy can drop a heavy: this one staggers and stands. (No TOO HEAVY over it: the number says that it hurt)
              o.pos.x += dir.x * 0.5; o.pos.z += dir.z * 0.5; o.body.setFlash?.(0.6, 0xffffff);
              stop = true;
            }
            else if (o.dead && o.corpse && reLaunch) { o.knockN = (o.knockN || 0) + 1; this.launch(o, V(e.vel.x * 0.6, 5, e.vel.z * 0.6)); }
          } else if (reLaunch) { o.knockN = (o.knockN || 0) + 1; this.launch(o, V(e.vel.x * 0.6, 4, e.vel.z * 0.6)); }
          this.damage(e, sp * 1.2 * hurt * this.spellMul(), { cause: 'crash', dir: dir.clone().negate(), source: 'spell' });
          if (e.prop === 'keg') { this.kegBlast(e); break; }
          if (e.loose) { this.crumble(e); this.hitstop = 0.05; addShake(0.25); break; }
          // a hurled body bowls on through light foes, losing a little speed each time
          e.vel.multiplyScalar(stop ? 0.3 : 0.8);
          SFX.crunch(Math.min(1, sp / 30));
          addShake(0.25);
          blood(e.center.lerp(o.center, 0.5), 25, dir, 8, 1.2);
          this.hitstop = 0.05;
          if (this.throwTier() >= 3 && sp > 15) this.meteor(e.center);
          if (stop) { e.spent = true; break; } // stopped by a wall: it hits nothing more until it lands
          if (e.vel.length() <= 7) break;
        }
      }
    }
    // walls
    if (Math.abs(e.pos.x) > ARENA) {
      const imp = Math.abs(e.vel.x);
      e.pos.x = Math.sign(e.pos.x) * ARENA;
      if (imp > 8) this.impact(e, imp * 1.1, V(-Math.sign(e.pos.x), 0.2, 0));
      e.vel.x *= -0.25;
    }
    { const b = BACK - 0.6, f = FRONT + 0.5; // the back of the box and its gilded lip
      if (e.pos.z < b || e.pos.z > f) { const imp = Math.abs(e.vel.z), s = e.pos.z < b ? 1 : -1; e.pos.z = s > 0 ? b : f; if (imp > 8) this.impact(e, imp * 1.1, V(0, 0.2, s)); e.vel.z *= -0.25; } }
    // ground
    if (e.pos.y <= 0) {
      const imp = Math.hypot(e.vel.y, e.vel.x * 0.5, e.vel.z * 0.5);
      e.pos.y = 0;
      // impaled on a spike field
      if (this.spikeField > 0 && activeSpikesNear(e.pos.x, e.pos.z, 1.0) && !e.dead) {
        this.damage(e, 60 * this.spellMul(), { cause: 'spikes', dir: V(0, 1, 0), source: 'spell' });
      }
      if (imp > 9) this.impact(e, imp, V(Math.sign(e.vel.x) * 0.5, 1, 0));
      if (Math.abs(e.vel.y) > 5) { e.vel.y = -e.vel.y * 0.22; e.vel.x *= 0.5; e.vel.z *= 0.5; }
      else {
        e.airborne = false; e.weakToss = false; e.spent = false; e.vel.set(0, 0, 0); e.spin = 0; e.knockN = 0; e.airT = 0;
        if (!e.dead && !e.prop) { e.down = 0.9; e.fall = 1; if (e.doomed) this.damage(e, 9999, { cause: 'impact', source: 'spell' }); }
      }
    }
  }

  impact(e, speed, dir) {
    if (e.prop) { if (e.prop === "keg") this.kegBlast(e); else { SFX.thud(Math.min(1, speed / 30)); addShake(0.2); dustFx(e.pos, 4, 1.3); } return; }
    const dmg = Math.pow(Math.max(0, speed - 7), 1.35) * 2.4 * THROW.hurt[this.throwTier()] * this.eff.hurl * this.spellMul() * (e.weight === 'heavy' ? 0.8 : 1);
    blood(e.center, 20 + dmg * 0.4, dir, 6 + dmg * 0.04, 1.2);
    decal(e.pos.x, e.pos.z, 0.8 + Math.min(2, dmg / 40));
    if (dmg > 3) { hitFx(e.center.clone().add(V(0, 0, 0.6)), dir, dmg > 40 ? 4 : dmg > 20 ? 3 : 2, false); dustFx(e.pos, dmg > 25 ? 5 : 3, 1.2 + Math.min(1, dmg / 60)); }
    addShake(Math.min(0.8, dmg / 80));
    SFX.thud(Math.min(1, speed / 30));
    if (dmg > 3) this.damage(e, dmg, { cause: 'impact', dir, source: 'spell' });
    if (!e.dead && speed > 18 && Math.random() < 0.6 * TUNE.gore) { const l = e.body.nextLimb(); if (l && l !== 'head') e.body.sever(l, dir.clone().multiplyScalar(5).add(V(0, 4, 0))); }
    if (dmg > 25) this.hitstop = 0.07;
    this.squash(e.pos.x, 1.1);
    if (dmg > 12) hurlImpactFx(V(e.pos.x, 0.4, e.pos.z), Math.min(1.6, 0.7 + dmg / 60));
    if (this.throwTier() >= 3 && speed > 16) this.meteor(e.center);
  }

  meteor(p) {
    ring(V(p.x, 0.1, p.z), 0x9dffb0, 5, 0.4);
    for (const o of this.enemies) if (!o.dead && !o.grabbed && flat(o.pos, p) < 2.6 && o !== this.host && !o.champion) this.damage(o, 20 * this.spellMul(), { cause: 'impact', dir: V(Math.sign(o.pos.x - p.x), 1, 0), source: 'spell' });
  }

  launch(e, v) {
    if (e.weight === 'colossal') return;
    if (!e.airborne) e.airT = 0;
    e.airborne = true; e.down = 0; e.stun = Math.max(e.stun, 0);
    e.vel.copy(v);
    if (e.pos.y < 0.05) e.pos.y = 0.05;
  }

  // ---------- arrows, and whatever else is shot or thrown (lob, js/battle/foes.js) ----------
  fireArrow(e, target, mul = 1) {
    const from = e.center.add(V(e.hx * 0.4, 0.3, e.hz * 0.4));
    const to = target.center;
    const dx = to.x - from.x;
    const t = clamp(flat(to, from) / 16, 0.4, 1.2);
    const vx = dx / t, vy = (to.y - from.y + 0.5 * 12 * t * t) / t;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04), toon(0x2a2018));
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), toon(0xaaaaaa)); tip.position.x = 0.38; m.add(tip);
    m.position.copy(from);
    R.fx.add(m);
    this.arrows.push({ m, vel: V(vx, vy, (to.z - from.z) / t), life: 4, stuck: false, team: e.ally > 0 ? 'host' : 'enemy', dmg: e.dmg * mul, decoy: target === this.decoy ? target : null });
    at(from.x); SFX.bow();
  }
  updateArrows(dt) {
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      if (!a.stuck) {
        a.vel.y -= (a.g ?? 12) * dt;
        a.m.position.addScaledVector(a.vel, dt);
        if (!a.glob) a.m.quaternion.setFromUnitVectors(_X, _d.copy(a.vel).normalize()); else if (a.turn) a.m.rotation.z += a.turn * dt;
        a.trail?.(a.m.position, dt); let hit = false;
        if (a.decoy && a.decoy === this.decoy && flat(a.m.position, a.decoy.pos) < 0.4) { this.hitDecoy({ pos: V(a.m.position.x - a.vel.x, 0, 0) }); a.life = 0; } // (shot at Blink's shadow)
        else if (a.team === 'enemy' && !this.host.dead) {
          const c = this.host.center;
          if (flat(a.m.position, c) < 0.6 && Math.abs(a.m.position.y - c.y) < 1.0) {
            this.shotFrom = Math.sign(a.vel.x); if (a.dmg) this.hurtHost(a.dmg, null); this.shotFrom = 0; a.life = 0; hit = true;
          }
          const t = a.life > 0 && this.friends().find(o => o.thrall && flat(a.m.position, o.pos) < 0.6 && Math.abs(a.m.position.y - o.center.y) < 1); // a thrall in the way takes it
          if (t && a.dmg) { this.damage(t, a.dmg * 1.4, { cause: 'melee', dir: V(Math.sign(a.vel.x), 0, 0), source: 'enemy' }); a.life = 0; }
        } else if (a.team === 'host') {
          for (const o of this.enemies) if (!o.dead && !(o.ally > 0) && flat(a.m.position, o.pos) < 0.6 && Math.abs(a.m.position.y - o.center.y) < 1) { this.damage(o, a.dmg * 1.4, { cause: 'melee', dir: V(Math.sign(a.vel.x), 0, 0) }); a.life = 0; break; }
        }
        if (a.m.position.y <= 0.05) { a.stuck = true; a.m.position.y = 0.1; if (a.glob) a.life = 0; else { at(a.m.position.x); SFX.arrowHit?.(false); } }
        if (a.glob && a.life <= 0) a.land?.(a.m.position.x, a.m.position.y, hit);
      }
      if (a.life <= 0) { a.m.parent?.remove(a.m); this.arrows.splice(i, 1); }
    }
  }

  separate() {
    if (LOOK25) { this.separateLine(); return; }
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i]; if (a.dead || a.airborne || a.grabbed) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]; if (b.dead || b.airborne || b.grabbed) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
        const r = 0.55 * (a.scale + b.scale);
        if (Math.abs(dx) < r && Math.abs(dz) < 0.8) {
          const push = (r - Math.abs(dx)) * 0.5;
          const s = Math.sign(dx) || (Math.random() - 0.5);
          if (a.weight !== 'colossal') a.pos.x -= s * push * 0.5;
          if (b.weight !== 'colossal') b.pos.x += s * push * 0.5;
          // one walking into another's back steps aside onto another lane and goes round it, instead of
          // walking on the spot behind it (December 22 playtest: fighters "stuck on things")
          const zs = Math.sign(dz) || (a.id < b.id ? 1 : -1);
          a.pos.z -= zs * (a.mode === 'walk' ? 0.04 : 0.01); b.pos.z += zs * (b.mode === 'walk' ? 0.04 : 0.01);
        }
      }
      a.pos.x = clamp(a.pos.x, -ARENA, ARENA);
      a.pos.z = clamp(a.pos.z, -2, 2);
    }
    // host does not walk through enemies
    const h = this.host;
    for (const e of list) {
      if (e.dead || e.airborne || e.grabbed || e.ally > 0) continue;
      if (e.pos.y > 1.6) continue; // a flyer hovering overhead is no wall
      const dx = e.pos.x - h.pos.x, r = 0.45 * (1 + e.scale), dz = e.pos.z - h.pos.z;
      if (Math.abs(dx) < r && Math.abs(dz) < 1) {
        h.pos.x -= (Math.sign(dx) || 1) * (r - Math.abs(dx)) * 0.5;
        // the host walks round a foe it isn't fighting (one it gave up on, one still coming in) instead of into its back
        if (h.target && e !== h.target && h.mode === 'walk') h.pos.z = clamp(h.pos.z - (Math.sign(dz) || 1) * 0.05, -2, 2);
      }
    }
    h.pos.x = clamp(h.pos.x, -ARENA + 0.5, ARENA - 0.5);
  }

  // ---------- animation ----------
  animateActor(a, dt) {
    const st = { mode: a.mode, pose: a.pose, rate: a.rate, panic: !!a.scared, t: Math.max(0, a.attackT), speed: a.mode === 'walk' ? a.speed / 2.2 : 1, facing: a.facing, hx: a.hx, hz: a.hz };
    // one-handed casting: the off hand reaches for the spell while the sword hand keeps fighting
    if (a === this.host && (a.mode === 'grip' || this.grab || this.hostCast > 0) && !a.dead && a.stun <= 0 && !a.pull) {
      const tgt = this.grab ? this.grab.actors[0].center : this.castAt || a.center;
      st.reach = true;
      st.aimX = flat(tgt, a.pos); st.aimY = tgt.y - (a.pos.y + 1.6);
      st.strain = this.grab ? Math.min(1, this.grab.t / this.holdMax()) : 0;
      if (a.mode !== 'attack' && a.mode !== 'walk') {
        st.mode = 'grip';
        a.look(tgt.x - a.pos.x, tgt.z - a.pos.z); st.facing = a.facing; st.hx = a.hx; st.hz = a.hz;
      }
    }
    if (a.boss && a.bossBusy) st.mode = 'cast';
    a.body.animate(dt, st);
    a.settle(dt); a.sync();
  }

  // ---------- cooldowns ----------
  ready(id, quiet = false) {
    if (this.game.devNoCd || !(this.cds[id] > 0)) return true;
    if (!quiet && performance.now() - (this._fizzleT || 0) > 450) {
      this._fizzleT = performance.now();
      this.game.ui.onCooldown(id, this.cds[id]);
      SFX.fizzle();
    }
    return false;
  }
  cdMul(id) {
    const m = this.mods;
    const own = id === 'grasp' ? m.graspCost : id === 'rend' ? m.rendCost : 1;
    return (TUNE.cooldowns ?? 1) * (this.eff.cdMul || 1) * (own || 1);
  }
  startCd(id, sec = SPELLS[id].cd) {
    this.giftUsed(id);
    if (this.game.devNoCd) return;
    const t = sec * this.cdMul(id);
    this.cds[id] = t; this.cdMax[id] = Math.max(t, 0.01);
  }
  holdMax() { return SPELLS.grasp.hold + ((this.spellTier('grasp') || 1) - 1) * 1.5 + (hasRelic(this.run, 'hookChain') ? 3 : 0); }
  cdFrac(id) { return this.cds[id] > 0 ? this.cds[id] / this.cdMax[id] : 0; }

  castFlourish(at) {
    this.hostCast = 0.6;
    this.castAt = at.clone();
    R.spellLight.position.copy(at).add(V(0, 1, 3));
    R.spellLight.intensity = 40;
    if (LOOK25 && !this.host.dead) handRune(this.host.body.handPos()); // a hoop of runes opens round the hand
    castSigilFx(at.clone().add(V(0, 0, 0.6)), 0x9dffb0, 1.4); // the worm's turning sigil wherever a gift takes hold
  }

  // ---------- contracts ----------
  // a count went up that may have woken a new parasite: it is told at that very blow
  earned() { this.game.checkUnlocks(); if (this.run.unlockNews?.length) this.game.ui.app?.tellUnlocks(); }
  // every cast passes here once: what this worm leans on (the next bet may forbid it), and a bet to win without this gift is broken by it
  giftUsed(id) {
    const r = this.run, c = this.contract; (r.casts = r.casts || {})[id] = (r.casts[id] || 0) + 1;
    if (c?.vow !== 'without' || c.spell !== id || c.broken) return;
    c.broken = true; floatText(this.host.center.add(V(0, 1.8, 0)), 'BET LOST', 'red big'); SFX.deny?.();
    this.game.ui.contractHUD?.(c);
  }
  contractKill(e, cause, caught = false, gift = GIFT_OF[cause]) {
    if (e.eliteHalo) e.eliteHalo.visible = false;
    const c = this.contract; if (!c) return;
    if (c.vow) return caught ? null : this.vowKill(c, e, gift);
    if (cause === 'vortex' && !caught) return; // the Vortex contract counts foes caught, not killed
    // 'pinned': any kill of a foe still pinned by Ground, however it dies. A slam also counts the foes that die under the one slammed
    if (c.cause && (c.cause === cause || (c.cause === 'impact' && cause === 'crash') || (c.cause === 'pinned' && e.pinT > 0 && !caught)) && c.got < c.n) {
      c.got++;
      floatText(e.center.add(V(0, 1.6, 0)), c.got >= c.n ? 'BET WON' : `${c.got} / ${c.n}`, 'green');
      if (c.got >= c.n) SFX.coin?.();
    } else return;
    this.game.ui.contractHUD?.(c);
  }
  vowKill(c, e, gift) {
    if (!c.n || c.got >= c.n) return;
    const was = c.got;
    if (c.vow === 'kinds') { const S = c.gifts = c.gifts || new Set(); if (gift) S.add(gift); c.got = S.size; }
    else { c.times = (c.times || []).filter(t => this.t - t <= VOWS.burst.secs); c.times.push(this.t); c.got = Math.max(c.got, c.times.length); } // (the best so far)
    if (c.got === was) return;
    if (c.got >= c.n) SFX.coin?.();
    if (c.got >= c.n || c.vow === 'kinds') floatText(e.center.add(V(0, 1.6, 0)), c.got >= c.n ? 'BET WON' : `${c.got} / ${c.n}`, 'green');
    this.game.ui.contractHUD?.(c);
  }

  // ---------- end ----------
  win() {
    if (this.result) return;
    this.result = { win: true };
    this.slowmo = Math.max(this.slowmo, 0.8);
    this.game.ui.waveText('VICTORY');
    R.punchTarget = 0.14; addShake(0.5);
    document.getElementById('hint')?.classList.remove('show'); this.game.ui.clearGhost?.();
    document.body.classList.add('victory');
    SFX.victory();
    if (this.canGather()) { this.slowmo = Math.min(this.slowmo, 0.35); this.startGather(); } // their souls come to the hand
  }
  lose() {
    if (this.result) return;
    this.result = { win: false }; this.clearThralls();
    this.game.ui.waveText('YOUR HOST IS DEAD');
    this.slowmo = Math.max(this.slowmo, 1.2); R.punchTarget = 0.2;
    document.getElementById('hint')?.classList.remove('show'); this.game.ui.clearGhost?.();
    document.body.classList.add('dying');
  }
  get finished() { return this.result && (this.gather ? this.gather.done : this.endT > 2.4); } // (the souls come first: gather.js)

  dispose() {
    R.punchTarget = 0; R.punch = 0; R.hurtTarget = 0; R.impact = 0; setMuffle(0); document.body.classList.remove('dying', 'victory');
    this.releaseGrab(true); this.clearSecond(); this.endHarvest(); this.endGather();
    for (const e of this.enemies) e.remove();
    this.clearThralls(); this.clearVermin();
    for (const p of this.props || []) p.remove();
    this.host.remove(); for (const a of this.fallen || []) a.remove(); // (fallen: the bodies nobody lives in, js/tutorial/giant.js)
    for (const e of this.enemies) if (e.act) this.endAct(e); // (what it had in the air goes with it)
    for (const a of this.arrows) a.m.parent?.remove(a.m);
    for (const v of this.vortexes) kill(v.g);
    for (const c of this.chains) c.rb.dispose();
    this.tidyDrags(true);
    for (const t of this.tethers) { t.rb.dispose(); t.core.dispose(); }
    for (const r of this.rocks) r.m.parent?.remove(r.m);
    if (this.cocoonMesh) this.cocoonMesh.parent?.remove(this.cocoonMesh);
    this.endDecoy(); this.clearDropped();
    R.spellLight.intensity = 0;
  }
}
mixin(Battle, BattleMoves, BattleGrab, BattleSpells, BattleBlink, BattleThralls, BattleShield, BattleBosses, BattleFoes, BattleVermin, BattleEntrance, BattleHarvest, BattleGather, BattleQuake, BattlePhase2, BattleTurnFilm, BattleCoward, BattleInput);
