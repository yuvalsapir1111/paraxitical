// PARAXITICAL — Battle, the cast spells: Ground, Vortex, Leech, Smite, Sever, Boil, and the Second Chance. (Blink: blink.js; Summon Thrall: thralls.js)
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import * as THREE from 'three';
import { R, R as R_, addShake, addImpact, worldToScreen, screenToWorld, screenToGround, pxPerUnit } from '../engine/render.js';
import { blood, decal, guts, organs, ring, line, spikes, timed, floatText, dustFx, boltFx, swirlFx, leechDropFx, leechSipFx, groundFx, stompFx, vortexOpenFx, vortexTickFx, leechMarkFx, leechDrinkFx, smiteMarkFx, smiteStrikeFx, severFx, boilFx, boilBurstFx } from '../engine/fx.js';
import { TUNE, LEECH, BOIL, SMITE, VORTEX, PASSIVES } from '../game/data.js';
import { SFX, sfxAt as at } from '../engine/audio.js';
import { glow } from '../engine/textures.js';
import { V, clamp, ARENA, LANE, flat, toward, Ribbon } from './parts.js';
import { LOOK25 } from '../sculpt/flag.js';
import { kill } from '../engine/spellfx/kit.js';
import { bellDrop } from '../engine/spellfx/ground.js';
import { mouth, vortexEnd } from '../engine/spellfx/vortex.js';
import { chalice, chaliceAt, cupSip, bloodSeal } from '../engine/spellfx/leech.js';
import { split, burning } from '../engine/spellfx/sever.js';
import { eyeOpen, eyeStrike, eyeStorm } from '../engine/spellfx/smite.js';
import { fireSkull } from '../engine/spellfx/boil.js';
import { GFX } from '../engine/gfx.js';
import { segIntersect } from './strokes.js';

export class BattleSpells {
  // ---------- Ground ----------
  castGround(targets) {
    if (!this.has('ground')) return;
    targets = targets.filter(t => !t.dead || t.corpse).slice(0, 3);
    if (!targets.length) return;
    // a body still pinned by your last Ground can be stomped again for free
    const pinned = targets.filter(t => t.pinT > 0 && !t.dead);
    if (pinned.length) { for (const e of pinned) this.stomp(e); this.game.ui.app?.trainingCast?.('ground'); return; } // (in the yard a stomp is a right swipe too)
    if (!this.ready('ground')) return;
    this.startCd('ground');
    const tier = this.spellTier('ground') || 1;
    for (const e of targets) {
      this.castFlourish(e.center);
      const wasAir = e.airborne || e.pos.y > 0.5;
      if (e.boss) {
        if (e.boss.id === 'rivalParasite' && e.bossBusy) {
          e.bossBusy = false; e.boss.castT = 0; e.stun = 3; e.boss.vulnerable = 3;
          this.damage(e, 120 * this.spellMul(), { cause: 'impact', gift: 'ground', dir: V(0, -1, 0), source: 'spell' });
          floatText(e.center.add(V(0, 2.5, 0)), 'INTERRUPTED', 'green big');
        } else if (!e.boss.turn && this.bringDown(e)) { // out of the air (js/battle/phase2.js)
          this.damage(e, 45 * this.spellMul(), { cause: 'ground', gift: 'ground', dir: V(0, -1, 0), source: 'spell' });
        } else {
          this.damage(e, 30 * this.spellMul(), { cause: 'impact', gift: 'ground', dir: V(0, -1, 0), source: 'spell' });
          e.stun = Math.max(e.stun, 0.6);
        }
      } else if (wasAir) {
        e.airborne = true;
        e.vel.set(e.vel.x * 0.3, -45, 0);
      } else {
        this.damage(e, 18 * this.spellMul(), { cause: 'impact', gift: 'ground', dir: V(0, -1, 0), source: 'spell' });
        if (!e.dead) { const N = 1 + this.eff.nail; /* the Grave Nail */ e.pinT = 2.6 * N; e.stomps = 0; e.stun = (e.weight === 'heavy' ? 2.6 : 1.8) * N; e.down = e.light ? 2.6 * N : 0; if (e.down) e.fall = 1; e.attackT = -1; if (!this.noTips) floatText(e.center.add(V(0, 1.2, 0)), 'PINNED: STOMP AGAIN', 'green'); }
      }
      if (LOOK25) bellDrop(e, 0); else ring(V(e.pos.x, 0.1, e.pos.z), 0x9dffb0, 3.5, 0.45);
      dustFx(e.pos, 7, 2); groundFx(e.pos); this.squash(e.pos.x, 2.4);
      decal(e.pos.x, e.pos.z, 1.2);
      blood(V(e.pos.x, 0.2, e.pos.z), 14, V(0, 1, 0), 5, 1.4);
      if (tier >= 2) {
        spikes(V(e.pos.x, 0, e.pos.z), tier >= 3 ? 9 : 6, 2.2, tier >= 3 ? 6 : 1.1);
        for (const o of this.enemies) if (o !== e && !o.dead && !o.grabbed && flat(o.pos, e.pos) < 2.4) this.damage(o, 25 * this.spellMul(), { cause: 'spikes', gift: 'ground', dir: V(0, 1, 0), source: 'spell' });
        if (tier >= 3) this.spikeField = 6;
      }
    }
    addShake(0.5);
    SFX.slam();
    this.hitstop = 0.06;
    this.game.ui.tutorialDone('ground');
  }

  // Stomp a pinned body again (free while the pin holds); each stomp hits harder.
  stomp(e) {
    const n = (e.stomps = (e.stomps || 0) + 1);
    const tier = this.spellTier('ground') || 1;
    const dmg = (12 + n * 4) * (tier >= 2 ? 1.25 : 1) * this.spellMul();
    this.castFlourish(e.center);
    this.damage(e, dmg, { cause: 'impact', gift: 'ground', dir: V(0, -1, 0), source: 'spell' });
    if (!e.dead) {
      e.down = Math.max(e.down, e.light ? Math.min(e.pinT, 1.2) : 0); e.stun = Math.max(e.stun, Math.min(e.pinT, 1.2)); e.attackT = -1;
      if (n >= 3 && Math.random() < 0.5 * TUNE.gore) { const l = e.body.nextLimb(); if (l) e.body.sever(l, V((Math.random() - 0.5) * 8, 6, 1), 14); }
    } else floatText(e.center.add(V(0, 1.2, 0)), `STOMPED ×${n}`, 'green big');
    if (LOOK25) bellDrop(e, n); else ring(V(e.pos.x, 0.1, e.pos.z), 0x9dffb0, 2 + n * 0.3, 0.35);
    stompFx(e.pos, n);
    dustFx(e.pos, 3 + n, 1.4 + n * 0.15);
    decal(e.pos.x, e.pos.z, 0.9 + n * 0.15);
    blood(V(e.pos.x, 0.3, e.pos.z), 16 + n * 4, V(0, 1, 0), 5, 1.4);
    if (tier >= 2) spikes(V(e.pos.x, 0, e.pos.z), 3, 1.4, 0.8);
    addShake(0.3 + n * 0.05);
    this.hitstop = Math.max(this.hitstop || 0, 0.05);
    SFX.slam(); SFX.crunch(0.7);
  }

  // ---------- Vortex ----------
  // It takes only whom the whirl visibly touches: VORTEX.reach times its radius (it was 1.6 until December 30, far outside the rings), and the
  // burst at the end of the highest level goes a little farther
  castVortex(at) {
    if (!this.has('vortex')) return;
    if (!this.ready('vortex')) return;
    this.startCd('vortex');
    const tier = this.spellTier('vortex') || 1;
    const pos = V(clamp(at.x, -ARENA + 2, ARENA - 2), LOOK25 ? 1.7 : clamp(at.y, 1.2, 6), LANE);
    const radius = VORTEX.radius[tier - 1], dur = tier >= 2 ? 4.4 : 3;
    const g = new THREE.Group(), ringsArr = [], halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x6aff8a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    let look = null; g.position.copy(pos);
    if (LOOK25) { look = mouth(g); g.position.y = 0.06; g.rotation.x = -Math.PI / 2; } // a worm's mouth, open in the floor
    else {
      g.add(new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x020403, transparent: true, opacity: 0.85, depthWrite: false })));
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1 + i * 0.35, 0.03 + i * 0.01, 4, 48, Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9dffb0 : 0x3a8a4a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
        g.add(r); ringsArr.push(r);
      }
      g.add(halo); g.position.z = 0.8;
    }
    const v = { pos, radius, dur, baseDur: dur, t: 0, tier, g, look, rings: ringsArr, halo, shredT: 0, stir: 0, spinDir: 1 };
    this.vortexes.push(v);
    R.fx.add(g);
    this.castFlourish(pos);
    swirlFx(V(pos.x, pos.y, pos.z + 0.4), radius * (LOOK25 ? 0.6 : 1), dur); vortexOpenFx(pos, radius);
    SFX.vortex(dur);
    addShake(0.4);
    this.game.ui.tutorialDone('vortex');
  }

  updateVortexes(dt) {
    for (let i = this.vortexes.length - 1; i >= 0; i--) {
      const v = this.vortexes[i];
      v.t += dt;
      const grow = Math.min(1, v.t / 0.3) * (v.t > v.dur - 0.3 ? Math.max(0, (v.dur - v.t) / 0.3) : 1);
      v.g.scale.setScalar(v.radius * 0.55 * grow);
      v.stir = Math.max(0, v.stir - dt * 0.7);
      if (this.pointer.mode === 'stir' && this.pointer.stirV === v) { const w = this.pointer.world; v.pos.x = clamp(v.pos.x + (w.x - v.pos.x) * dt * 1.2, -ARENA + 2, ARENA - 2); if (!LOOK25) v.pos.y = clamp(v.pos.y + (w.y - v.pos.y) * dt * 1.2, 1.2, 6); }
      v.g.position.x = v.pos.x; if (v.look) v.look(dt, 1 + v.stir, grow, v.spinDir); else v.g.position.y = v.pos.y;
      const fury = 1 + v.stir;
      v.rings.forEach((r, k) => { r.rotation.z += dt * (6 + k * 3) * (k % 2 ? -1 : 1) * fury * v.spinDir; });
      v.halo.scale.setScalar(4 * grow);
      if (grow > 0.5) vortexTickFx(v.pos, v.radius * 0.8, fury);
      R.spellLight.position.copy(v.pos).add(V(0, 0, 3));
      R.spellLight.intensity = Math.max(R.spellLight.intensity, 30 * grow);
      const dmgK = (this.mods.vortexDmg || 1) * this.spellMul() * fury;
      v.shredT -= dt;
      for (const e of this.enemies) {
        if (e.grabbed || e === this.host || e.champion) continue; // the rescuer in the opening story is never caught in his own spell
        if (e.dead && !e.corpse) continue;
        const c = e.center;
        const d = c.distanceTo(v.pos);
        if (d > v.radius * (e.weight === 'colossal' ? 1.2 : VORTEX.reach)) continue; // (a great one is wide: its middle may be a little outside)
        if (e.weight === 'colossal') {
          this.damage(e, 4 * dmgK * dt, { cause: 'vortex', dir: V(0, 1, 0), source: 'spell' }); e.vel.x *= 0.9;
          continue;
        }
        // drag in and spin around
        if (!e.airborne) this.launch(e, V(0, 3, 0));
        const toC = v.pos.clone().sub(c);
        const pull = (e.weight === 'heavy' ? 10 : 20) * grow * (1 + v.stir * 0.5), tang = V();
        if (LOOK25) { // round the lying whirlpool, seen from its side: to and fro along the line, a little lower going one way than the other
          if (this.t - (e.whirlT ?? -9) > 0.3) { e.whirlA = toC.x > 0 ? Math.PI : 0; e.whirlR = clamp(Math.abs(toC.x), 0.8, v.radius); }
          e.whirlR += (v.radius * (0.35 + (e.id % 4) * 0.12) - e.whirlR) * dt; e.whirlA += dt * v.spinDir * pull * 0.8 / Math.max(1.6, e.whirlR);
          tang.set(-Math.sin(e.whirlA) * v.spinDir, Math.cos(e.whirlA) * 0.3 * v.spinDir, 0);
          const want = V(toC.x + Math.cos(e.whirlA) * e.whirlR, toC.y + 0.3 + Math.sin(e.whirlA) * 0.55, 0).multiplyScalar(7).clampLength(0, 22);
          e.vel.lerp(want, Math.min(1, dt * 9));
        } else {
          tang.set(-toC.y, toC.x, 0).normalize().multiplyScalar(v.spinDir);
          e.vel.lerp(toC.normalize().multiplyScalar(pull * 0.6).add(tang.multiplyScalar(pull)), Math.min(1, dt * 5));
        }
        e.vel.y += 26 * dt; // cancel gravity
        e.spin += dt * 12;
        // a control spell: it holds them helpless and grinds a little; the real harm is what you do to them meanwhile
        e.whirlT = this.t;
        if (!e.dead && !e.vortexed && this.contract?.cause === 'vortex') { e.vortexed = true; this.contractKill(e, 'vortex', true); }
        if (!e.dead) { this.damage(e, (e.weight === 'heavy' ? 4 : 6) * dmgK * dt, { cause: 'vortex', dir: tang, source: 'spell' }); e.stun = Math.max(e.stun || 0, 0.6); e.attackT = -1; }
        // only the dead are shredded near the core
        if (e.dead && d < v.radius * 0.55 && v.shredT <= 0) {
          const l = e.body.nextLimb();
          if (l) { e.body.sever(l, tang.clone().multiplyScalar(14).add(V(0, 4, 0)), 22); SFX.rip(); }
          else if (e.corpse) { e.body.explode(tang, 10); e.corpse = false; }
          blood(c, 25, tang, 12, 1.5);
          if (Math.random() < 0.4) guts(c, tang, 10);
        }
      }
      if (v.shredT <= 0) { v.shredT = 0.28 / fury; if (grow > 0.5) this.squash(v.pos.x, v.radius); }
      // blood spirals out of the vortex
      if (Math.random() < 0.5) blood(v.pos.clone().add(V((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0)), 3, V((Math.random() - 0.5) * 2, 1, 0), 9, 1.5);
      if (v.t >= v.dur) {
        if (v.tier >= 3) {
          if (!LOOK25) ring(v.pos, 0x9dffb0, v.radius * VORTEX.burst, 0.6, false);
          for (const e of this.enemies) if (!e.dead && e !== this.host && !e.champion && e.center.distanceTo(v.pos) < v.radius * VORTEX.burst) {
            if (e.weight !== 'colossal') { this.launch(e, e.center.sub(v.pos).normalize().multiplyScalar(26)); }
            this.damage(e, 20 * dmgK, { cause: 'vortex', dir: V(0, 1, 0), source: 'spell' });
            e.stun = Math.max(e.stun || 0, 2.5);
          }
          blood(v.pos, 120, null, 14, 2.5);
          organs(v.pos, 6, null, 12);
          addShake(1);
          SFX.splatter(1);
        } else {
          // let go: dizzy foes drop out of it and stay stunned a while
          for (const e of this.enemies) if (e.airborne && this.t - (e.whirlT ?? -9) < 0.3) { e.vel.add(e.center.sub(v.pos).normalize().multiplyScalar(10)); if (!e.dead) e.stun = Math.max(e.stun || 0, v.tier >= 2 ? 2 : 1.4); }
        }
        if (LOOK25) vortexEnd(v.pos, v.radius * (v.tier >= 3 ? VORTEX.burst / 1.1 : 1)); // level 3 throws them out: a wider wave along the ground
        kill(v.g);
        this.vortexes.splice(i, 1);
      }
    }
  }

  // ---------- Sever ----------
  // Leech: an upward swipe hooks a blood line into the foes it passes and into the ones around them (LEECH in data.js). Each
  // line drinks for several seconds and the host regenerates from it. The first foes of a swipe that die on their lines,
  // however they die, each give the body a burst of health. A line breaks when its foe dies or gets too far away; at tier 3 a dead foe's line leaps to another.
  castLeech(targets) {
    if (!this.has('leech')) return;
    const free = (e) => !e.dead && !e.gone && !e.prop && !(e.ally > 0), hit = targets.filter(free);
    if (!hit.length || !this.ready('leech')) return;
    this.startCd('leech');
    const k = (this.spellTier('leech') || 1) - 1, h = this.host, near = (e) => Math.min(...hit.map(o => flat(o.pos, e.pos)));
    const around = this.enemies.filter(e => free(e) && !e.grabbed && !hit.includes(e) && near(e) < LEECH.reach).sort((a, b) => near(a) - near(b));
    const take = [...hit, ...around].slice(0, LEECH.foes); this.burstsLeft = LEECH.bursts;
    // a new swipe lets go of the foes it did not take: never more than LEECH.foes lines
    for (const L of this.tethers) if (!take.includes(L.e)) L.t = 0;
    for (const e of take) this.hookLine(e, LEECH.time[k]);
    floatText(h.center.add(V(0, LOOK25 ? 3.1 : 1.6, 0)), 'BLOOD LINE', 'red'); // (above the chalice, and the numbers beside it)
    SFX.squelch(1.1); addShake(0.12);
    this.castFlourish(hit[0].center);
    this.game.ui.tutorialDone('leech');
  }
  hookLine(e, dur) {
    const old = this.tethers.find(t => t.e === e), h = this.host;
    if (old) { old.t = old.dur = dur; return; }
    e.body.setFlash(0.8, 0xff3030);
    leechMarkFx(e.center.clone().setZ(e.pos.z + 0.9));
    blood(e.center, 10, V(Math.sign(h.pos.x - e.pos.x), 1, 0), 5, 0.7);
    if (LOOK25) { chalice(this, () => this.tethers.length || this.flights?.length); bloodSeal(e, () => this.tethers.some(t => t.e === e)); }
    this.tethers.push({ e, t: dur, dur, acc: 0, tick: 0, healAcc: 0, rb: new Ribbon(20, 0.15, 0x8a0c14, false), core: new Ribbon(20, 0.05, 0xff3a3a, true), ph: Math.random() * 6 });
  }
  // a foe died on a blood line: the first ones of each swipe (LEECH.bursts) give the body a burst of health
  leechBurst(L) {
    if (this.burstsLeft > 0) {
      const h = this.host, n = Math.max(0, Math.min(LEECH.burst, h.hpMax - h.hp));
      this.burstsLeft--; h.hp += n; this.stats.drunk = (this.stats.drunk || 0) + n;
      // two deaths at once are one number
      if (this.t - (this.burstT ?? -9) > 0.25) this.burstSum = 0;
      this.burstT = this.t; this.burstSum += n;
      if (n >= 1) floatText(h.center.add(LOOK25 ? V(-1.15, 2.1, 0) : V(0, 1.9, 0)), '+' + Math.round(this.burstSum), 'green big');
      const c = h.center.clone().setZ(h.pos.z + 0.45); if (LOOK25) cupSip(this, false); else { leechDrinkFx(c); leechSipFx(c); ring(h.center, 0xff3a3a, 1.5, 0.35, false); }
      h.body.setFlash(0.7, 0xff3030);
      SFX.gulp();
      this.bloodFlight(L.e.center.setZ(L.e.pos.z + 0.6));
    }
    if ((this.spellTier('leech') || 1) < 3) return;
    this.stats.le += LEECH.essence; floatText(L.e.center.add(V(0, 1.4, 0)), '+' + LEECH.essence, 'green');
    const from = L.e.pos, next = this.enemies.filter(e => !e.dead && !e.gone && !e.prop && !(e.ally > 0) && !e.grabbed && !this.tethers.some(t => t.e === e) && flat(e.pos, from) < LEECH.leap).sort((a, b) => flat(a.pos, from) - flat(b.pos, from))[0];
    if (next) this.hookLine(next, Math.max(3, L.t));
  }
  // the blood of a foe that died on a line is pulled out of it, curves through the air, faster and faster, and goes into the body.
  // Only a picture (December 27): the health was given at once
  bloodFlight(from) {
    this.flights = this.flights || [];
    const n = Math.round(22 * GFX.fxMul);
    for (let i = 0; i < n; i++) {
      const p = from.clone().add(V((Math.random() - 0.5) * 0.7, (Math.random() - 0.4) * 1.1, 0)), sp = leechDropFx(p); if (!sp) break;
      const s = (1.2 + Math.random() * 0.9) * (LOOK25 ? 0.55 : 1); sp.w *= s; sp.h *= s; if (!LOOK25) sp.obj.material.color.set(i % 3 ? 0x8e0d12 : 0xc0181c);
      this.flights.push({ sp, p, up: 0.9 + Math.random() * 1.5, t: -i * 0.018, dur: 0.5 + Math.random() * 0.12, last: i === n - 1 });
    }
  }
  updateFlights(dt) {
    const h = this.host;
    for (let i = (this.flights?.length || 0) - 1; i >= 0; i--) {
      const F = this.flights[i]; F.t += dt; const u = clamp(F.t / F.dur, 0, 1), k = u * u, to = LOOK25 ? chaliceAt(this).add(V(0, 0.4, 0)) : h.center.setZ(h.pos.z + 0.45);
      if (u >= 1 || h.dead) {
        F.sp.t = F.sp.life; this.flights.splice(i, 1);
        if (!h.dead) { if (F.last || Math.random() < 0.35) leechSipFx(to); if (F.last) { if (LOOK25) cupSip(this, true); leechDrinkFx(to); h.body.setFlash(0.8, 0xff3030); } }
        continue;
      }
      // drawn out of the body first (up), then pulled across
      const p = F.p.clone().lerp(to, k); p.y += Math.sin(Math.PI * Math.sqrt(k)) * F.up; F.sp.obj.position.copy(p);
    }
  }
  updateTethers(dt) {
    this.updateFlights(dt);
    const h = this.host, tier = this.spellTier('leech') || 1;
    let healed = 0;
    for (let i = this.tethers.length - 1; i >= 0; i--) {
      const L = this.tethers[i], e = L.e;
      L.t -= dt;
      const broken = e.dead || e.gone || h.dead || this.result || flat(e.pos, h.pos) > 16;
      if (broken || L.t <= 0) {
        for (const D of L.drops || []) D.sp.t = D.sp.life;
        L.rb.dispose(); L.core.dispose(); this.tethers.splice(i, 1);
        if (e.dead && !h.dead) this.leechBurst(L);
        continue;
      }
      // drain: a share of the foe's health per second, felt in half-second gulps
      const dps = (3 + e.hpMax * (e.boss ? 0.006 : 0.035)) * this.spellMul();
      L.acc += dps * dt; L.tick += dt;
      if (L.tick >= 0.5) {
        L.tick = 0;
        const d = Math.min(e.hp, L.acc); L.acc = 0;
        this.damage(e, d, { cause: 'leech', dir: V(0, 1, 0), source: 'spell' });
        // the host regenerates a share of its own health per line, so the heal is steady whatever it drinks from
        healed += h.hpMax * LEECH.sip[tier - 1] * 0.5;
        blood(e.center, 3, V(Math.sign(h.pos.x - e.pos.x), 0.6, 0), 3, 0.4);
      }
      // the line: sags between them, with pulses of blood running toward the host
      const a = e.center, b = LOOK25 ? chaliceAt(this).add(V(0.05, 0.5, 0)) : h.center, pts = [], fade = Math.min(1, L.t / 0.6, (L.dur - L.t) / 0.25);
      for (let k = 0; k < 20; k++) {
        const u = k / 19, p = a.clone().lerp(b, u);
        p.y += LOOK25 ? Math.sin(u * Math.PI) * (0.7 + 0.12 * Math.abs(a.x - b.x)) : -Math.sin(u * Math.PI) * 0.5 + Math.sin(u * 9 + this.t * 5 + L.ph) * 0.06; // (up to the chalice, or sagging to the body)
        if (!LOOK25) p.z = 0.8; pts.push(p);
      }
      L.rb.set(pts, (u) => LOOK25 ? 0.2 * fade * (0.6 + 0.4 * Math.sin(u * Math.PI)) : (0.55 + 0.6 * Math.max(0, Math.sin((u - this.t * 1.6) * Math.PI * 4)) ** 4) * fade);
      L.rb.mesh.material.opacity = 0.9 * fade;
      L.core.set(pts.map(p => p.clone().setZ(p.z + 0.02)), (u) => LOOK25 ? 0.3 * fade : (0.4 + 1.4 * Math.max(0, Math.sin((u - this.t * 1.6) * Math.PI * 4)) ** 6) * fade);
      // drops of blood carried down the line into the host
      L.drops = L.drops || [];
      if ((L.dropT = (L.dropT || 0) - dt) <= 0 && fade > 0.5) { L.dropT = 0.22 + Math.random() * 0.12; const d = leechDropFx(pts[0].clone().setZ(pts[0].z + 0.05)); if (d) L.drops.push({ u: 0, sp: d }); }
      for (let j = L.drops.length - 1; j >= 0; j--) {
        const D = L.drops[j]; D.u += dt * 1.1;
        if (D.u >= 1) { D.sp.t = D.sp.life; if (LOOK25) cupSip(this, false); else { leechSipFx(b.clone().setZ(b.z + 0.4)); if (Math.random() < 0.3) leechDrinkFx(b.clone().setZ(b.z + 0.45)); } L.drops.splice(j, 1); continue; }
        const f = D.u * 19, k0 = Math.floor(f), q = pts[k0].clone().lerp(pts[Math.min(19, k0 + 1)], f - k0);
        D.sp.obj.position.set(q.x, q.y, q.z + 0.06);
      }
      L.core.mesh.material.opacity = 0.8 * fade;
    }
    if (healed > 0 && !h.dead) {
      h.hp = Math.min(h.hpMax, h.hp + healed);
      this.leechShown = (this.leechShown || 0) + healed;
      if (this.t - (this.leechShownT || 0) > 1) {
        floatText(h.center.add(LOOK25 ? V(-1.15, 1.5, 0) : V(0, 1.6, 0)), '+' + Math.round(this.leechShown), 'green');
        this.leechShown = 0; this.leechShownT = this.t;
      }
    }
  }

  // Smite: a zigzag calls green fire down from the Eye
  castSmite(at) {
    if (!this.has('smite') || !this.ready('smite')) return;
    this.startCd('smite');
    const tier = this.spellTier('smite') || 1;
    const R = SMITE.radius[tier - 1];
    // a jagged bolt from the sky to the ground, redrawn each flicker
    const z = LANE;
    const bolt = (x, w, color, dur) => {
      let p = V(x + (Math.random() - 0.5) * 3, 18, z);
      for (let k = 1; k <= 9; k++) {
        const q = k === 9 ? V(x, 0.1, z) : V(x + (Math.random() - 0.5) * (2.4 - k * 0.2), 18 - k * 2, z);
        line(p, q, color, w, dur); p = q;
        if (Math.random() < 0.35 && k < 8) { const f = q.clone().add(V((Math.random() - 0.5) * 4, -1.5 - Math.random() * 2, 0)); line(q, f, color, w * 0.45, dur * 0.8); }
      }
    };
    const strike = (x) => {
      if (this.result && !this.result.win) return;
      // 1. the warning: the Eye looks down, a column of light narrows on the spot
      const look = LOOK25 ? eyeOpen(x, R, z) : null;
      if (!LOOK25) { ring(V(x, 0.1, z), 0x9dffb0, R * 0.6, 0.38); smiteMarkFx(x, R, z); line(V(x, 18, z), V(x, 0.1, z), 0x9dffb0, 0.06, 0.38); }
      R_.spellLight.position.set(x, 8, z + 3); R_.spellLight.intensity = 25;
      SFX.vortex?.(0.4);
      setTimeout(() => {
        if (this.result && !this.result.win) return;
        // 2. the strike
        const top = V(x, 18, z), foot = V(x, 0.1, z);
        if (LOOK25) { look(); eyeStrike(x, R, z); eyeStorm(x, R, z); }
        else { line(top, foot, 0xffffff, 0.5, 0.25); line(top, foot, 0x9dffb0, 1.5, 0.45); line(top, foot, 0x2f8a46, 3, 0.3); ring(foot, 0xe8ffe8, R * 2.2, 0.55); ring(foot, 0x9dffb0, R * 1.4, 0.4); ring(V(x, 1.4, z), 0x9dffb0, R * 1.2, 0.35, false); }
        boltFx(x, z); smiteStrikeFx(x, R, z); this.squash(x, R);
        for (let f = 0; f < 4; f++) setTimeout(() => { if (!LOOK25) bolt(x, 0.16, f % 2 ? 0xe8ffe8 : 0x9dffb0, 0.12); R_.spellLight.intensity = 90 - f * 15; }, f * 70);
        decal(x, z, 2.2); decal(x - 1, z + 0.4, 1.2); decal(x + 1, z - 0.3, 1.2);
        R_.spellLight.position.set(x, 4, z + 3); R_.spellLight.intensity = 110;
        addShake(1.1); this.hitstop = Math.max(this.hitstop || 0, 0.13);
        R_.punchTarget = 0.12; setTimeout(() => { if (!this.result) R_.punchTarget = 0; }, 260);
        addImpact(0.8), SFX.smite ? (SFX.smite(), SFX.splatter(0.8)) : (SFX.thud(1.4), SFX.bell(0.6), SFX.splatter(0.8));
        blood(V(x, 0.4, z), 16, V(0, 1, 0), 12, 2.2);
        for (const o of this.enemies) {
          if (o.dead || o.grabbed || o.ally > 0 || flat(o.pos, foot) > R * (o.boss ? 1.4 : 1)) continue;
          const side = Math.sign(o.pos.x - x) || 1, near = 1 - Math.min(1, flat(o.pos, foot) / R), oz = toward(foot, o.pos).z;
          this.damage(o, (o.boss ? SMITE.boss : SMITE.dmg + SMITE.near * near) * this.spellMul(), { cause: 'smite', dir: V(side * 0.4, 1, 0), source: 'spell' });
          if (o.dead || o.boss) { if (!o.dead) { o.stun = Math.max(o.stun || 0, 0.8); o.body.setFlash(1, 0x9dffb0); } continue; }
          // the survivors are thrown into the air, burning, and lose a piece of themselves
          o.body.setFlash(1, 0x9dffb0);
          o.stun = Math.max(o.stun || 0, tier >= 2 ? 2.8 : 1.8);
          if (o.weight !== 'colossal') this.launch(o, V(side * (5 + 6 * near), (o.weight === 'heavy' ? 9 : 15) + 6 * near, oz * 5));
          o.spin = (o.spin || 0) + side * 6;
          if (o.weight !== 'heavy' || Math.random() < 0.5) { const l = o.body.nextLimb(); if (l && l !== 'torso') { o.body.sever(l, V(side * 4 + (Math.random() - 0.5) * 6, 14 + Math.random() * 6, (Math.random() - 0.5) * 3), 24); SFX.rip?.(); } }
          blood(o.center, 30, V(side, 1.4, 0), 10, 1.6);
        }
        for (const p of this.props || []) if (p.prop === 'keg' && flat(p.pos, foot) < R) this.kegBlast(p);
        // 3. green fire licks the ground for a moment
        timed(null, 0.9, (ev) => {
          if (!LOOK25 && Math.random() < 0.7) { const fx = x + (Math.random() - 0.5) * R * 1.8, h = (1 - ev.t / 0.9) * (1 + Math.random() * 2); line(V(fx, 0.1, z + 0.4), V(fx + (Math.random() - 0.5) * 0.4, 0.1 + h, z + 0.4), Math.random() < 0.5 ? 0x9dffb0 : 0x4adf6a, 0.12, 0.18); }
        });
      }, 380);
    };
    const x0 = clamp(at.x, -ARENA, ARENA);
    strike(x0);
    if (tier >= 3) { setTimeout(() => strike(clamp(x0 - 4, -ARENA, ARENA)), 300); setTimeout(() => strike(clamp(x0 + 4, -ARENA, ARENA)), 600); }
    this.castFlourish(V(x0, 2, z));
    this.game.ui.tutorialDone('smite');
  }

  // where a cut drawn on the screen crosses a body, in units of its own height (0 the feet, 2.2 above the head; -1 a miss).
  // Judged as the player sees it, so a slash cuts whoever it is drawn over, near or far
  cutHeight(e, a, b) {
    const A = worldToScreen(a), B = worldToScreen(b), f = worldToScreen(e.pos), t = worldToScreen(V(e.pos.x, e.pos.y + 2.2 * e.scale, e.pos.z)), dx = B.x - A.x;
    if (Math.abs(dx) < Math.abs(B.y - A.y) * 0.05) return Math.abs(f.x - A.x) < 0.6 * e.scale * pxPerUnit(e.pos) ? 1.2 : -1;
    return (f.y - (A.y + (f.x - A.x) * (B.y - A.y) / dx)) / Math.max(1, f.y - t.y) * 2.2;
  }

  castSever(a, b, free = false) {
    if (!this.has('sever')) return;
    if (!free && !this.ready('sever')) return;
    if (!free) this.startCd('sever');
    const tier = this.spellTier('sever') || 1;
    // extend the line across the arena
    const dir = b.clone().sub(a).normalize();
    const A = a.clone().addScaledVector(dir, -30), B = a.clone().addScaledVector(dir, 30);
    if (LOOK25) split(a, b); else { line(A, B, 0xe8ffe8, 0.22, 0.4); line(A, B, 0x8e1b1b, 0.5, 0.6); }
    severFx(a.clone().addScaledVector(dir, -8), a.clone().addScaledVector(dir, 8)); this.squash((a.x + b.x) / 2, Math.abs(a.x - b.x) / 2 + 0.6);
    SFX.sever();
    addShake(0.35);
    this.castFlourish(a.clone().lerp(b, 0.5));
    const hits = [];
    for (const e of this.enemies) {
      if (e.grabbed && false) continue;
      if (e === this.host || e.champion || (e.dead && !e.corpse)) continue;
      const h = this.cutHeight(e, a, b);
      if (h < 0 || h > 2.2) continue;
      hits.push([e, h]);
    }
    for (const [e, h] of hits) this.severActor(e, h, dir);
    // chains
    for (const c of this.chains) {
      if (!c.alive) continue;
      const p1 = c.from.center, p2 = c.to.center;
      if (segIntersect(A, B, p1, p2)) { c.alive = false; floatText(p1.clone().lerp(p2, 0.5), 'CHAIN SEVERED', 'green big'); SFX.clink(); ring(p1.clone().lerp(p2, 0.5), 0x9dffb0, 3, 0.4, false); }
    }
    if (tier >= 2 && !free) setTimeout(() => { if (!this.result) this.castSever(a.clone().add(V(0, -0.5, 0)), b.clone().add(V(0, -0.5, 0)), true); }, 220);
    if (tier >= 3 && !free) { this.burnLines.push({ A, B, a: a.clone(), b: b.clone(), dir, t: 1.4, hit: new Set() }); if (LOOK25) burning(a, b, 1.4); }
    this.hitstop = 0.08;
    this.game.ui.tutorialDone('sever');
  }

  // Sever, slowly: drag back and forth across one body and saw through it.
  sawMove(sx, sy, now) {
    const P = this.pointer;
    if (!this.has('sever') || !this.ready('sever', true)) return;
    const e = (P.sawE && !P.sawE.dead && this.pickActor(sx, sy, (o) => o === P.sawE)) || this.pickActor(sx, sy, (o) => !o.dead && !o.grabbed && o.weight !== 'colossal');
    if (!e) return;
    if (P.sawE !== e) { P.sawE = e; P.sawLastX = sx; P.sawDir = 0; P.sawN = 0; P.sawRevY = sy; return; }
    const dx = sx - P.sawLastX, dir = Math.sign(dx);
    if (Math.abs(dx) < 14 || !dir) return;
    P.sawLastX = sx;
    if (dir === P.sawDir) return;
    const wide = LOOK25 && Math.abs(sx - dx - worldToScreen(e.center).x) > 46 * Math.max(1, e.scale); // turns well outside the body: a zigzag for Smite
    const first = P.sawDir === 0 || wide || Math.abs(sy - P.sawRevY) > 45; // circles and spirals are not sawing
    P.sawRevY = sy;
    P.sawDir = dir;
    if (first) return;
    // one stroke of the saw
    P.sawN++; P.sawed = true;
    screenToWorld(sx, sy, P.world, e.pos.z);
    const h = clamp((P.world.y - e.pos.y) / e.scale, 0.3, 2.0);
    const dmg = (7 + P.sawN * 3) * (e.weight === 'heavy' ? 0.8 : 1) * this.spellMul();
    const cut = V(dir, 0, 0);
    this.castFlourish(P.world.clone());
    if (e.hp - dmg <= 0 || P.sawN >= (e.weight === 'heavy' ? 7 : 4)) {
      e.hp = Math.min(e.hp, 1);
      this.severActor(e, h, cut);
      if (!e.dead) this.kill(e, 'sever', cut, 80);
      floatText(P.world.clone().add(V(0, 0.8, 0)), 'SAWN IN HALF', 'green big');
      SFX.sever(); addShake(0.4); this.hitstop = 0.08;
      this.startCd('sever');
      P.sawE = null;
      this.game.ui.tutorialDone('sever');
    } else {
      this.damage(e, dmg, { cause: 'sever', dir: cut, source: 'spell' });
      e.stun = Math.max(e.stun, 0.35); e.attackT = -1;
      blood(P.world.clone(), 10 + P.sawN * 3, V(-dir, 0.4, 0), 6, 0.8);
      line(P.world.clone().add(V(-0.5, 0, 0)), P.world.clone().add(V(0.5, 0, 0)), 0x8e1b1b, 0.18, 0.25);
      SFX.saw(); addShake(0.12);
    }
  }

  severActor(e, h, dir) {
    const b = e.body;
    const push = V(dir.y * 3, 6, 0);
    if (e.dead) { // corpses get cut too
      if (h < 1) { b.sever('legL', push); b.sever('legR', push); } else b.splitTorso(push);
      return;
    }
    if (e.weight === 'colossal') { this.damage(e, 110 * this.spellMul(), { cause: 'sever', dir: push, source: 'spell' }); return; }
    const heavy = e.weight === 'heavy';
    const lethal = !heavy || e.hp < 90 * this.spellMul();
    if (h < 0.95) { // legs
      b.sever('legL', push.clone().add(V(-2, 0, 0))); b.sever('legR', push.clone().add(V(2, 0, 0)));
      if (lethal) this.kill(e, 'sever', push, 80); else { this.damage(e, 70 * this.spellMul(), { cause: 'sever', dir: push, source: 'spell' }); e.down = 2; e.fall = 1; }
    } else if (h < 1.7) { // torso
      if (lethal) { b.splitTorso(push); this.kill(e, 'sever', push, 80); }
      else { b.sever(Math.random() < 0.5 ? 'armL' : 'armR', push); this.damage(e, 70 * this.spellMul(), { cause: 'sever', dir: push, source: 'spell' }); }
    } else { // head
      if (lethal) { b.sever('head', push.clone().multiplyScalar(1.4)); this.kill(e, 'sever', push, 80); }
      else this.damage(e, 70 * this.spellMul(), { cause: 'sever', dir: push, source: 'spell' });
    }
    blood(e.center, 40, dir, 10, 1.6);
  }

  updateBurnLines(dt) {
    for (let i = this.burnLines.length - 1; i >= 0; i--) {
      const l = this.burnLines[i];
      l.t -= dt;
      if (!LOOK25 && Math.random() < 0.6) line(l.A, l.B, 0x9dffb0, 0.08, 0.12);
      for (const e of this.enemies) {
        if (e.dead || e.grabbed || l.hit.has(e.id)) continue;
        const h = this.cutHeight(e, l.a, l.b);
        if (h > 0 && h < 2.2) { l.hit.add(e.id); this.severActor(e, h, l.dir); }
      }
      if (l.t <= 0) this.burnLines.splice(i, 1);
    }
  }

  // ---------- Boil ----------
  // one click for every BOIL.per health it has left, never fewer than min nor more than max. A full count always kills
  boilClicks(e) { return clamp(Math.ceil(e.hp / (BOIL.per * this.spellMul())), BOIL.min, BOIL.max); }
  // what the eye reads instead of a number: it reddens with every click, then smokes, then its skin bubbles, then it bursts.
  // Left alone it cools down again. e.heat 0..1 is what is drawn: on the body (uHeat, js/sculpt/look.js) and round it (boilFx)
  simmer(e, dt) {
    let want = 0; const from = e.boilFrom || 0;
    if (e.dead) e.cook = 0;
    else if (e.boil > 0) want = from + (1 - from) * clamp(1 - e.boil / 1.6, 0, 1);
    else if (e.cook > 0) { if (this.t - e.cookT > BOIL.gap) e.cook = Math.max(0, e.cook - dt * 0.9); want = e.cook; }
    let h = e.heat || 0; h += (want - h) * Math.min(1, dt * (want > h ? 12 : 3)); if (!want && h < 0.02) h = 0;
    e.heat = h; e.body.setHeat(h);
    if (e.dead) return;
    e.body.swell = h * h * 0.8;
    if (!e.cook && !(e.boil > 0) && h < 0.05) e.cookLit = 0; // cold again
    if (LOOK25) { if (h > 0.02 && (e.cookLit || e.boil > 0)) fireSkull(e); } else boilFx(e.center, h, dt, e.scale || 1);
    if (h > 0.15 && (e.simT = (e.simT || 0) - dt) <= 0) { e.simT = 0.34 - h * 0.2; at(e.pos.x); SFX.simmer(h); }
  }
  castBoil(e) {
    if (!this.has('boil') || !e || e.dead || e.boil > 0) return;
    if (!this.ready('boil')) return;
    this.startCd('boil');
    if (e.boss) { this.damage(e, 70 * this.spellMul(), { cause: 'boil', dir: V(0, 1, 0), source: 'spell' }); SFX.boil(); return; }
    e.boil = 1.6; e.boilCaught = false; e.boilFrom = e.cook = BOIL.clicked;
    this.castFlourish(e.center);
    SFX.boil();
    this.game.ui.tutorialDone('boil');
  }
  boilBurst(e) {
    const tier = this.spellTier('boil') || 1;
    e.body.swell = 0; e.cook = 0;
    // one that only caught it from a neighbour (Boil spreads) was not clicked: a heavy one is scalded, not burst
    if (e.boilCaught && e.weight === 'heavy' && e.hp > 90 * this.spellMul()) {
      e.boilCaught = false;
      this.damage(e, 90 * this.spellMul(), { cause: 'boil', dir: V(0, 1, 0), source: 'spell' });
      blood(e.center, 60, V(0, 1, 0), 10, 2);
      return;
    }
    const c = e.center;
    this.kill(e, 'boil', V(0, 1, 0), 99);
    boilBurstFx(c.clone().setZ(e.pos.z + 0.8));
    blood(c, 120, V(0, 1, 0), 13, 2.4);
    addShake(0.6);
    if (tier >= 2) {
      const near = this.enemies.filter(o => !o.dead && o !== e && !o.boss && o.boil <= 0 && o.center.distanceTo(c) < 4).slice(0, 2);
      for (const o of near) { o.boil = 1.6; o.boilCaught = true; o.boilFrom = 0; }
    }
    if (tier >= 3) for (const o of this.enemies) if (!o.dead && o !== e && o.center.distanceTo(c) < 3.5) this.damage(o, 45 * this.spellMul(), { cause: 'boil', dir: V(Math.sign(o.pos.x - c.x), 1, 0), source: 'spell' });
  }

  // ---------- Second Chance ----------
  // the blow that would have killed the body: once a fight the worm may bring it back. True when there is something to ask
  // (js/main.js stops the fight and asks once this frame is over). Never for the worm's own last drop
  chanceLeft(src) {
    const S = PASSIVES.secondChance, rank = Math.min(S.max, this.run.passives.secondChance || 0), cost = S.price[rank - 1];
    if (!rank || this.chanceUsed || this.host.dead || this.run.le <= cost) return false;
    this.asking = { src, cost };
    return true;
  }
  // the answer was yes: it is paid for, and a cocoon guards the body for a moment while it gets back on its feet
  secondChance(cost) {
    this.run.le -= cost;
    this.chanceUsed = true;
    this.cocoon = 3;
    this.host.hp = this.host.hpMax * PASSIVES.secondChance.health;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), new THREE.MeshBasicMaterial({ color: 0x6aff8a, transparent: true, opacity: 0.4, wireframe: true, blending: THREE.AdditiveBlending }));
    R.fx.add(m); this.cocoonMesh = m;
    floatText(this.host.center, `SECOND CHANCE  -${cost}`, 'green big');
    SFX.puppet();
  }
}
