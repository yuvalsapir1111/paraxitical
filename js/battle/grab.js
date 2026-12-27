// PARAXITICAL — Battle, grab, hurl, rend: holding bodies with the mind, flinging them, tearing limbs, dropped rocks.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import * as THREE from 'three';
import { R, worldToScreen, screenToWorld, pxPerUnit, addShake, toon, inked } from '../engine/render.js';
import { LOOK25 } from '../sculpt/flag.js';
import { propMesh } from '../sculpt/dress25.js';
import { blood, decal, ring, floatText, hitFx, dustFx, graspFx, graspStartFx, graspHoldFx, hurlReleaseFx, rendFx } from '../engine/fx.js';
import { TUNE } from '../game/data.js';
import { SFX } from '../engine/audio.js';
import { V, clamp, ARENA, flat, Ribbon } from './parts.js';

export class BattleGrab {
  // ---------- grab, hurl, rend ----------
  pickActor(sx, sy, pred) {
    let best = null, bd = 1e9;
    const out = { x: 0, y: 0 };
    for (const e of [...this.enemies, ...(this.props || [])]) {
      if (e.grabbed || (pred && !pred(e))) continue;
      // a prop is drawn a step toward the camera (zOff) and low to the ground: aim at where it is seen
      const at = e.prop ? V(e.pos.x, e.pos.y + 0.6 * e.scale, e.pos.z + (e.body.zOff || 0)) : e.dead ? V(e.pos.x, e.pos.y + 0.35, e.pos.z) : e.center;
      worldToScreen(at, out);
      const ppu = pxPerUnit(at), r = (e.prop ? 1.1 : e.dead ? 0.8 : 0.85 * e.scale) * ppu + 18;
      const dx = out.x - sx, dy = (out.y - sy) * (e.dead ? 1.6 : 0.75);
      const d = Math.hypot(dx, dy) * (e.prop ? 0.5 : 1); // a prop is drawn in front of the fighters: a click on it means it
      if (d < r && d < bd) { bd = d; best = e; }
    }
    return best;
  }

  // ---------- three gifts share one hold ----------
  // Grasp (slam, or only lift and let go), Hurl (throw) and Rend (tear) all begin by lifting a foe, and each has its own
  // recharge. The lift itself is Grasp's: while Grasp recharges nothing can be picked up, whatever else is ready (December 25,
  // Omer; it used to need any one of the three). Nothing is spent while the body is held: when the grip ends, only the
  // gifts that were really used in that hold (grab.did) start to recharge, and a Hurl throw also spends Grasp. One that is still recharging does nothing.
  canLift() { return this.ready('grasp', true); }
  liftDenied() { this.ready('grasp'); } // no lift now: show Grasp's clock
  // could the player use this gift right now? Hurl and Rend begin with a lift, so they need Grasp ready too
  canUse(id) { return this.ready(id, true) && (!['hurl', 'rend'].includes(id) || this.canLift()); }
  // the hold is over. `free`: a bare tap, which costs nothing
  endGrip(v = V(), free = false) {
    const g = this.grab;
    if (!g) return;
    for (const t of g.tendrils) t.dispose();
    this.grab = null;
    if (!g.did.size && !free) g.did.add('grasp');
    if (g.did.has('hurl')) g.did.add('grasp'); // a Hurl throw uses up the lift too (December 25, Omer): no second foe right after it
    for (const id of g.did) this.startCd(id);
    this.dropRocks(v);
  }

  startGrab(e) {
    if (!this.has('grasp') || !this.canLift()) return false;
    const tier = this.spellTier('grasp') || 1;
    const actors = [e];
    if (tier >= 2) {
      const extra = tier >= 3 ? 5 : 2;
      const near = this.enemies.filter(o => o !== e && !o.grabbed && o.grabbable() && !o.boss && flat(o.pos, e.pos) < 3).slice(0, extra);
      actors.push(...near);
    }
    const offsets = actors.map(a => V(a.pos.x - e.pos.x, 0, a.pos.z - e.pos.z).multiplyScalar(0.6));
    for (const a of actors) { a.grabbed = true; a.weakToss = false; a.plainThrow = false; a.spent = false; a.slamArm = false; a.airborne = false; a.attackT = -1; a.down = 0; a.vel.set(0, 0, 0); a.fall = 0; }
    const tendrils = actors.map(() => [new Ribbon(22, 0.07), new Ribbon(22, 0.04), new Ribbon(22, 0.03)]).flat();
    this.grab = { actors, offsets, tendrils, t: 0, z: e.pos.z, did: new Set() };
    this.replane();
    this.spawnRocks(e.center);
    for (const a of actors) graspStartFx(a.center.clone().setZ(a.pos.z + 0.8), a.pos);
    SFX.grab();
    R.spellLight.intensity = 30;
    this.game.ui.tutorialDone('grasp');
    return true;
  }

  updateGrab(dt) {
    const g = this.grab;
    if (!g) return;
    g.t += dt;
    this.replane(); // the camera moves while a body is held
    const target = this.pointer.world.clone();
    target.y = Math.max(target.y, 0.6);
    for (let i = 0; i < g.actors.length; i++) {
      const a = g.actors[i];
      if (!a.grabbed) continue;
      const tp = target.clone().add(g.offsets[i]); tp.y -= 1.0 * a.scale;
      const k = a.weight === 'heavy' ? 7 : 12;
      a.vel.set((tp.x - a.pos.x) * k, (tp.y - a.pos.y) * k, LOOK25 ? 0 : (a.pos.z * 0.9 - a.pos.z) * k);
      a.pos.addScaledVector(a.vel, dt);
      a.pos.x = clamp(a.pos.x, -ARENA, ARENA);
      // lift them high enough and the next hit of the floor is a slam
      if (a.pos.y > 1.3) a.slamArm = true;
      if (a.pos.y <= 0.2 && a.slamArm && a.vel.y < -7) { a.slamArm = false; this.gripSlam(a, -a.vel.y); }
      a.pos.y = Math.max(0.2, a.pos.y);
      a.spin += (-a.vel.x * 0.02 - a.spin) * dt * 4;
      if (Math.random() < 0.08) blood(a.center, 1, V(0, -1, 0), 1, 0.3);
    }
    if (this.grab !== g) return; // a slam may have torn the last body free
    // a held stone or keg swept into a foe strikes it: it tears out of the grip and flies on along the same line, so
    // rocks can be slammed into foes without a perfect throw (December 22 playtest: throwing them level was too hard)
    for (const a of [...g.actors]) {
      if (!a.prop || !a.grabbed || a.gone) continue;
      const sp = Math.hypot(a.vel.x, a.vel.y);
      if (sp < 3) continue; // only a moving stone strikes; one held still against a foe just rests there
      const hit = this.enemies.find(o => !o.dead && !o.grabbed && !o.champion && !(o.ally > 0) && Math.abs(o.pos.z - a.pos.z) <= (LOOK25 ? 0.8 : 1.8) + o.scale
        && Math.hypot(o.pos.x - a.pos.x, (o.pos.y + o.scale) - (a.pos.y + a.scale)) < 0.75 * (a.scale + o.scale));
      if (hit) this.strikeFromGrip(a, hit);
      if (this.grab !== g) return;
    }
    // tendrils from the host's hand to each held body
    const hand = this.host.dead ? this.pointer.world.clone() : this.host.body.handPos ? this.host.body.handPos() : this.host.center;
    for (const a of g.actors) if (a.grabbed) { graspFx(a.center.clone().setZ(a.pos.z + 0.8), hand); graspHoldFx(a.center.clone().setZ(a.pos.z + 0.9)); }
    let ti = 0;
    for (const a of g.actors) {
      const end = a.center;
      for (let k = 0; k < 3; k++) {
        const rb = g.tendrils[ti++];
        if (!rb) continue;
        const pts = [];
        for (let i = 0; i < rb.n; i++) {
          const u = i / (rb.n - 1);
          const p = hand.clone().lerp(end, u);
          const amp = Math.sin(u * Math.PI) * (0.35 + k * 0.25);
          p.y += Math.sin(u * 9 + this.t * (6 + k * 3) + k * 2) * amp;
          p.x += Math.cos(u * 7 + this.t * (5 + k) + k) * amp * 0.4;
          if (!LOOK25) p.z = 1.0;
          pts.push(p);
        }
        // a few coils around the victim
        rb.set(pts, (u) => 0.4 + Math.sin(u * Math.PI) * 0.8);
        rb.mesh.material.opacity = 0.6 + Math.sin(this.t * 12 + k) * 0.25;
      }
    }
    R.spellLight.position.copy(g.actors[0].center).add(V(0, 0, 3));
    R.spellLight.intensity = Math.max(R.spellLight.intensity, 14 + Math.sin(this.t * 14) * 4);
    // rival steals your grip
    const boss = this.bossActor;
    if (boss && !boss.dead && boss.boss.id === 'rivalParasite') {
      boss.boss.stealT = (boss.boss.stealT ?? 4) - dt;
      if (boss.boss.stealT <= 0) {
        boss.boss.stealT = 4;
        if (Math.random() < 0.45) {
          const victim = g.actors[0];
          this.releaseGrab(true);
          floatText(boss.center.add(V(0, 2, 0)), 'IT TAKES YOUR GRIP', 'red big');
          this.rivalHurl(boss, victim);
        }
      }
    }
  }

  // Slamming a held body into the floor, again and again.
  gripSlam(a, speed) {
    if (!this.ready('grasp')) return; // still recharging: the body only touches the floor
    this.grab.did.add('grasp');
    if (a.prop === 'keg') { this.kegBlast(a); return; }
    const g = this.grab;
    const k = clamp(speed / 30, 0.4, 1.6);
    const tierHurl = this.spellTier('hurl') || 1;
    const n = (g.slams = (g.slams || 0) + 1);
    const dmg = (10 + 18 * k) * (1 + Math.min(4, n - 1) * 0.12) * (tierHurl >= 2 ? 1.3 : 1) * this.spellMul();
    const at = V(a.pos.x, 0.1, a.pos.z);
    const dir = V((Math.random() - 0.5) * 0.6, 1, 0);
    if (a.dead) {
      // corpses come apart under the abuse
      const l = a.body.nextLimb();
      if (l) a.body.sever(l, V((Math.random() - 0.5) * 8, 7, 1), 16);
      else { a.body.explode(V(0, 1, 0), 8); a.corpse = false; this.dropFromGrip(a); }
      SFX.splatter(0.8);
    } else {
      this.damage(a, dmg, { cause: 'impact', dir, source: 'spell' });
      if (!a.dead && k > 0.9 && Math.random() < 0.35 * TUNE.gore) { const l = a.body.nextLimb(); if (l && l !== 'head') a.body.sever(l, V((Math.random() - 0.5) * 9, 6, 1), 14); }
      if (a.dead) floatText(a.center.add(V(0, 1.2, 0)), n > 2 ? `PULPED ×${n}` : 'SLAMMED', 'green big');
    }
    // what's under them gets crushed too
    for (const o of this.enemies) if (o !== a && !o.dead && !o.grabbed && !o.boss && flat(o.pos, a.pos) < 1.5) {
      this.damage(o, dmg * 0.5, { cause: 'impact', dir: V(Math.sign(o.pos.x - a.pos.x), 0.6, 0), source: 'spell' });
      if (!o.dead && o.light) { o.down = 0.8; o.fall = 1; o.attackT = -1; }
    }
    blood(at.clone().add(V(0, 0.3, 0)), 26 + 14 * k, V(0, 1, 0), 6 + 4 * k, 1.5);
    decal(a.pos.x, a.pos.z, 0.8 + 0.5 * k);
    ring(at, 0x9dffb0, 1.6 + k * 1.4, 0.3);
    hitFx(at.clone().add(V(0, 0.4, 0.6)), V(1, 0, 0), 3 + (k > 0.5 ? 1 : 0), false); dustFx(at, 5 + Math.round(3 * k), 1.6 + k);
    addShake(0.25 + 0.3 * k);
    this.hitstop = Math.max(this.hitstop || 0, 0.04 + 0.03 * k);
    SFX.slam(); SFX.crunch(0.6 + 0.4 * k);
    a.vel.y = 4; a.pos.y = 0.35; // a little bounce
    this.game.ui.tutorialDone('slam');
  }

  // let a held stone go into a foe at the speed it was swept, at least fast enough to count as a hurled one
  strikeFromGrip(a, o) {
    const g = this.grab;
    // it flies off like a throw, so it is Hurl's; a worm without Hurl ready strikes with what it holds, and that is Grasp's
    const gift = this.has('hurl') && this.ready('hurl', true) ? 'hurl' : this.ready('grasp', true) ? 'grasp' : null;
    if (!gift) return;
    g.did.add(gift);
    const v = V(a.vel.x, a.vel.y, (o.pos.z - a.pos.z) * 6);
    if (Math.abs(v.x) < 2) v.x = (Math.sign(o.pos.x - a.pos.x) || 1) * 2;
    const len = v.length(), want = clamp(len * 1.15, 14, 40);
    v.multiplyScalar(want / Math.max(0.001, len));
    const i = g.actors.indexOf(a);
    if (i >= 0) { g.actors.splice(i, 1); g.offsets.splice(i, 1); }
    a.grabbed = false;
    a.pos.x -= Math.sign(v.x) * 0.25; // a step back, so the flight's own crash test meets the foe next frame
    this.launch(a, v);
    a.thrownT = this.t; a.weakToss = false; a.plainThrow = gift === 'grasp'; a.spent = false; a.heavyScored = false;
    hurlReleaseFx(a.center.clone().setZ(a.pos.z + 0.9), v);
    SFX.hurl();
    if (!g.actors.length) { this.endGrip(v); this.pointer.mode = 'none'; }
  }

  dropFromGrip(a) {
    const g = this.grab;
    if (!g) return;
    const i = g.actors.indexOf(a);
    if (i >= 0) { g.actors.splice(i, 1); g.offsets.splice(i, 1); }
    a.grabbed = false;
    if (a.pos.y > 0.05 && !a.gone) { a.airborne = true; a.vel.set(0, 0, 0); } // let go mid-air: it falls, never hangs there
    if (!g.actors.length) { this.endGrip(); this.pointer.mode = 'none'; }
  }

  releaseGrab(drop = false) {
    const g = this.grab;
    if (!g) return;
    const v = drop ? V(0, 0, 0) : this.pointerVelocity();
    // every worm can throw (December 25): with Grasp alone, about two thirds as hard; Hurl is the strong throw, on its own clock.
    // While Hurl recharges a throw is Grasp's, and carries none of Hurl's upgrades (plainThrow, read by hurlTier in combat.js).
    // With neither ready the worm can only let go: the body tumbles out with a weak toss that knocks no one down.
    // easyThrow (the opening): a small flick counts too, it finds a foe from further off its line, and it always lands hard
    const easy = this.easyThrow, flick = v.length() > (easy ? 2.5 : 6), hard = !drop && this.has('hurl') && this.ready('hurl', true);
    const plain = !drop && !hard && this.ready('grasp', true), weak = !drop && !hard && !plain;
    if (weak) { v.multiplyScalar(0.25); if (flick) this.ready(this.has('hurl') ? 'hurl' : 'grasp'); } // (and its clock says why)
    else if (plain && flick && !easy) v.multiplyScalar(0.65);
    const speed = v.length(), thrown = flick && !drop && !weak, least = easy ? 18 : hard ? 14 : 10;
    if (thrown) { g.did.add(hard ? 'hurl' : 'grasp'); this.throwN = (this.throwN || 0) + 1; }
    const maxS = 48;
    if (speed > maxS) v.multiplyScalar(maxS / speed);
    if (thrown && speed < least) v.setLength(least);
    if (LOOK25 && thrown) this.aimThrow(g.actors[0], v, least);
    for (const a of g.actors) {
      if (!a.grabbed) continue;
      a.grabbed = false; a.doomed = thrown && easy;
      this.launch(a, v.clone().add(V((Math.random() - 0.5) * 2, 0, 0)));
      if (!weak && !drop) hurlReleaseFx(a.center.clone().setZ(a.pos.z + 0.9), v);
      a.thrownT = this.t; a.weakToss = weak; a.plainThrow = !hard; a.heavyScored = false;
    }
    const tap = !(drop || thrown || g.t > 0.22 || speed > 8);
    this.endGrip(v, tap);
    if (thrown) { SFX.hurl(); if (hard) this.game.ui.tutorialDone('hurl'); }
    else if (!drop) this.game.ui.app?.teach?.noThrow(tap);
  }

  // the pointer moves on an upright pane that stands where the held body is
  replane() { if (this.grab) screenToWorld(this.pointer.x, this.pointer.y, this.pointer.world, this.grab.z); }
  // a throw goes where it looks like it goes: the foe nearest the line drawn on the screen is hit, near or far.
  // With nobody on that line, a flick up goes up, and comes down on the line of the fight
  aimThrow(a, v, least = 14) {
    const s0 = worldToScreen(a.center), s1 = worldToScreen(a.center.add(v.clone().multiplyScalar(0.1))), dx = s1.x - s0.x, dy = s1.y - s0.y, l = Math.hypot(dx, dy) || 1;
    let best = null, bs = 1e9; const s = { x: 0, y: 0 };
    const up = v.y > Math.abs(v.x) * 1.2, cone = this.easyThrow ? 1.2 : up ? 0.22 : 0.6; // a flick straight up means the air, unless a foe is right on its line
    for (const o of this.enemies) {
      if (o.dead || o.grabbed || o.ally > 0 || o === a) continue;
      worldToScreen(o.center, s); const ex = s.x - s0.x, ey = s.y - s0.y, d = Math.hypot(ex, ey), off = Math.acos(clamp((ex * dx + ey * dy) / (d * l || 1), -1, 1));
      if (off < cone && d * (0.4 + off) < bs) { bs = d * (0.4 + off); best = o; }
    }
    if (!best) {
      // up: high, but not out of sight
      if (v.y > Math.abs(v.x) * 0.5) { v.y = Math.min(clamp(v.y * 0.6, 12, 17), Math.sqrt(52 * Math.max(1.6, 6.6 - a.pos.y))); v.x = clamp(v.x, -16, 16); }
      return;
    }
    const c = best.center, from = a.center, D = c.distanceTo(from), t = clamp(D / Math.max(v.length(), least), 0.1, 0.8);
    v.set((c.x - from.x) / t, (c.y - from.y) / t + 13 * t, 0);
  }

  // How fast the pointer was flicked, in metres a second: the quickest tenth of a second in the last quarter, so a hand that
  // slows before it lets go, or a cursor stopped by the edge of the screen, still throws. Both ends are read on the pane
  // the body hangs in now, with the camera as it stands now: the pane slides and the camera drifts while a body is held.
  pointerVelocity() {
    const h = this.pointer.hist, n = h.length;
    if (n < 2) return V();
    const now = performance.now(), z = this.grab?.z ?? 0, A = V(), B = V(), best = V(); let top = -1;
    const spot = (q, out) => (q.sx == null ? out.copy(q.w) : screenToWorld(q.sx, q.sy, out, z));
    for (let e = n - 1, tried = 0; e > 0 && (!tried || now - h[e].t < 160); e--, tried++) {
      let i = e - 1; while (i > 0 && h[e].t - h[i - 1].t < 90) i--;
      const dt = Math.max(0.03, (h[e].t - h[i].t) / 1000);
      spot(h[i], A); spot(h[e], B); B.sub(A).divideScalar(dt); B.z = 0;
      if (now - h[e].t > 260) B.multiplyScalar(0); // held still: let go, not thrown
      if (B.length() > top) { top = B.length(); best.copy(B); }
    }
    return best.multiplyScalar(0.9);
  }

  rendTear(e) {
    if (e?.prop) return;
    if (!this.has('rend') || !e || e.dead) return;
    const g = this.grab;
    if (!this.ready('rend') || g.t < (g.tearT || 0)) return;
    g.did.add('rend'); g.tearT = g.t + 0.35; // the beat between two tears of one hold
    const tier = this.spellTier('rend') || 1;
    const b = e.body;
    const dir = V((Math.random() - 0.5) * 2, 1, 0);
    if (tier >= 3 || (!b.nextLimb() || ['legL', 'legR', 'armL', 'armR'].filter(n => b.attached[n]).length === 0)) {
      this.stats.rends++; this.run.stats.rends++; this.earned();
      this.damage(e, 9999, { cause: 'rend', dir, source: 'spell' });
      this.kill(e, 'rend', dir, 99);
    } else {
      const limb = ['armL', 'armR', 'legL', 'legR'].find(n => b.attached[n]);
      b.sever(limb, V((Math.random() - 0.5) * 12, 8, 2), 18);
      // each tear takes a big bite: a light body comes apart in two or three shakes
      const bite = Math.max(18, e.hpMax * 0.45) * this.spellMul();
      this.stats.rends++; this.run.stats.rends++; this.earned();
      floatText(e.center.add(V(0, 1.2, 0)), 'REND', 'green');
      if (e.hp - bite <= 0) { this.damage(e, 9999, { cause: 'rend', dir, source: 'spell' }); if (!e.dead) this.kill(e, 'rend', dir, 99); }
      else this.damage(e, bite, { cause: 'rend', dir, source: 'spell' });
    }
    SFX.rip();
    addShake(0.3);
    this.hitstop = 0.05;
    rendFx(e.center.clone().setZ(e.pos.z + 0.9));
    blood(e.center, 30, dir, 9, 1.4);
    if (tier >= 2) for (const o of this.enemies) if (o !== e && !o.dead && !o.grabbed && o.center.distanceTo(e.center) < 2.5) this.damage(o, 15 * this.spellMul(), { cause: 'rend', dir: V(Math.sign(o.pos.x - e.pos.x), 0.5, 0), source: 'spell' });
    this.game.ui.tutorialDone('rend');
  }

  // floating rubble around a held body (from the reference look)
  spawnRocks(c) {
    const geo = new THREE.DodecahedronGeometry(0.18, 0);
    const mat = toon(0x4a504c, { rimStr: 0.9 });
    for (let i = 0; i < 7; i++) {
      let m;
      if (LOOK25) { m = new THREE.Group(); const r = propMesh('rock' + (i % 4)); r.scale.setScalar(0.32); r.position.y = -0.12; m.add(r); }
      else m = inked(geo, mat, true, 0.02);
      m.scale.setScalar(0.6 + Math.random() * 1.2);
      m.position.copy(c).add(V((Math.random() - 0.5) * 2, -1 + Math.random(), (Math.random() - 0.5) * 1.5));
      R.fx.add(m);
      this.rocks.push({ m, a: Math.random() * 6, r: 0.9 + Math.random() * 1.2, h: (Math.random() - 0.5) * 2, vel: null });
    }
  }
  dropRocks(v) {
    for (const r of this.rocks) if (!r.vel) r.vel = v.clone().multiplyScalar(0.3).add(V((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 2));
  }
  updateRocks(dt) {
    const c = this.grab ? this.grab.actors[0].center : null;
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const r = this.rocks[i];
      if (!r.vel && c) {
        r.a += dt * 1.6;
        const tgt = V(c.x + Math.cos(r.a) * r.r, c.y + r.h + Math.sin(r.a * 2) * 0.2, c.z + Math.sin(r.a) * r.r * 0.6);
        r.m.position.lerp(tgt, Math.min(1, dt * 4));
        r.m.rotation.x += dt * 2; r.m.rotation.y += dt * 1.5;
      } else {
        if (!r.vel) r.vel = V(0, 0, 0);
        r.vel.y -= 20 * dt;
        r.m.position.addScaledVector(r.vel, dt);
        if (r.m.position.y < 0.1) { r.m.position.y = 0.1; r.vel.multiplyScalar(0.3); r.vel.y = Math.abs(r.vel.y); r.rest = (r.rest || 0) + dt; }
        if ((r.rest || 0) > 0.6) { r.m.parent?.remove(r.m); this.rocks.splice(i, 1); }
      }
    }
  }
}
