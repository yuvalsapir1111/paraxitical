// PARAXITICAL — Battle, how a great one dies: it sinks to its knees, the Lord's worm stirs and glows in its belly, and it falls. The host
// climbs onto it, cuts the belly open and pulls the worm out; the Eye opens over them, and the Lord takes the worm up in a green beam.
// Only the great ones of a decree: their shades have no worm, and burst (Battle.bossDeath). Two clicks (or Space, Enter, Esc) skip to the victory.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin). The wound, the worm and the beam: harvestparts.js.
import * as THREE from 'three';
import { R, addShake, addImpact, addKick } from '../engine/render.js';
import { ambientFx, blood, bloodMist, bloodPool, bloodSpray, decal, dustFx, guts, organs, ring, sprite, stepDustFx } from '../engine/fx.js';
import { SFX, stopMusic, setMuffle } from '../engine/audio.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { kill } from '../engine/spellfx/kit.js';
import { skyEye } from '../tutorial/tear.js';
import { ARENA, LANE, V, clamp } from './parts.js';
import { Fall } from './fall.js';
import { Beam, Pulled, Wound, halo, lieOf } from './harvestparts.js';

const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, r1 = () => Math.random() * 2 - 1, GREEN = 0x3fe06c;
// seconds from the last blow. The giant: on its knees, the worm stirs in it, it topples, it lies. The host: runs, leaps, lands; the blade goes up, in, and
// has come all the way; down on a knee, a hand in the wound, two tugs, out with it, held up. The Lord: the Eye, the beam, it slips from the hand,
// it is swallowed, the Eye shuts, and the fight is won
const T = { knees: 0.85, creep: 1.0, topple: 1.6, slam: 2.25, run: 1.75, leap: 2.45, land: 2.95, raise: 3.05, stab: 3.5, torn: 4.05, kneel: 4.2, reach: 4.5, tug1: 4.8, tug2: 5.15, yank: 5.55, high: 5.9, eye: 6.05, beam: 6.8, slip: 7.5, gulp: 8.5, shut: 8.95, won: 9.3 };
const EYE = { y: 6.35, z: -2.6, w: 7.4, h: 4.0 };
const LONG = 2.6, FAT = 0.15, CUT = 1.55, GAPE = 0.24; // the worm; how long and how wide the wound
const BELLY = { choirColossus: 0.12 }; // how far up from the waist to the head (0.34 if not said): the Flesh Choir's belly is lower, under its faces

// how the giant holds itself (js/battle/motion.js says what each joint is)
const HIT = { hy: -0.06, hf: -0.1, hx: -0.1, tx: -0.5, ty: 0.3, nx: -0.5, lx: -1.0, lz: -0.8, el: -0.5, rx: -1.1, rz: 0.8, er: -0.5, fL: 0.2, fR: -0.25 };
const REEL = { hy: -0.14, hf: 0.06, hx: 0.1, tx: 0.3, ty: -0.2, nx: 0.35, lx: 0.1, lz: -0.3, el: -0.3, rx: -0.2, rz: 0.3, er: -0.4, fL: 0.26, fR: -0.2 };
const KNEES = { hy: -0.42, hx: 0.06, tx: 0.28, nx: 0.55, lx: 0.12, lz: -0.16, el: -0.25, rx: 0.1, rz: 0.16, er: -0.25, fL: -0.34, fR: -0.42 };
const CLUTCH = { ...KNEES, tx: -0.12, nx: -0.55, lx: -0.9, el: -1.5, lz: 0.25, rx: -0.8, er: -1.4, rz: -0.2 }; // it feels the thing move in it
// and the host
const FLY = { hy: -0.05, tx: 0.3, nx: -0.1, lx: -2.0, lz: -0.5, el: -0.5, rx: -2.5, er: -0.7, rz: 0.4, fL: 0.36, yL: 0.36, fR: -0.3, yR: 0.22 };
const LAND = { hy: -0.32, hx: 0.15, tx: 0.5, nx: -0.3, lx: -0.7, lz: -0.6, el: -0.6, rx: -1.0, er: -0.9, rz: 0.5, fL: 0.3, fR: -0.28 };
const RAISE = { hy: -0.04, hf: -0.08, hx: -0.08, tx: -0.3, ty: 0.25, nx: 0.35, lx: -1.15, el: -0.7, lz: -0.35, rx: -2.95, er: -0.35, rz: 0.12, wx: 0.1, fL: 0.32, fR: -0.28 };
const STAB = { hy: -0.33, hf: 0.14, hx: 0.25, tx: 0.72, nx: -0.45, lx: -1.0, el: -0.7, rx: -1.35, er: -0.08, rz: 0.05, wx: 1.0, fL: 0.36, fR: -0.3 };
const TORN = { hy: -0.3, hf: -0.12, hx: 0.12, tx: 0.42, ty: -0.45, nx: -0.2, ny: 0.3, lx: -0.4, el: -1.0, lz: -0.4, rx: 0.25, er: -0.9, rz: 0.3, wx: 0.7, fL: 0.36, fR: -0.3 };
const REACH = { hy: -0.42, hf: 0.1, hx: 0.3, tx: 0.86, ty: -0.35, nx: -0.55, ny: 0.15, lx: -1.2, el: -0.06, lz: 0.05, rx: 0.5, er: -1.0, rz: 0.45, wx: 0.4, fL: 0.36, fR: -0.42 };
const TUG = { ...REACH, hy: -0.36, hf: -0.04, hx: 0.14, tx: 0.55, nx: -0.25, el: -0.35 };
const HIGH = { hy: -0.03, hx: -0.04, tx: -0.14, ty: 0.1, nx: -0.3, lx: -2.05, el: -0.04, lz: -0.05, rx: 0.2, er: -0.3, rz: 0.35, wx: 0.2, fL: 0.3, fR: -0.3 };
const DRAWN = { ...HIGH, hy: 0, tx: -0.28, lx: -2.6, el: -0.02, nx: -0.6, rx: 0.45, rz: 0.6 }; // the beam all but lifts it off its feet
const LEFT = { ...HIGH, hy: -0.05, hf: -0.06, lx: -2.2, el: -0.5, nx: -0.75, tx: -0.2 }; // the hand is empty: it looks after it
const DONE = { hy: -0.05, tx: 0.06, nx: -0.05, ny: -0.3, lx: -0.1, lz: -0.2, el: -0.3, rx: -0.12, er: -0.35, rz: 0.22, wx: 0.3, fL: 0.24, fR: -0.24 };

export class BattleHarvest {
  // a whole sculpted host, and a sculpted great one of a decree
  canHarvest(e) { const h = this.host, b = h.body; return LOOK25 && !!this.mission.decree && !h.dead && !this.result && b.sculpted && !!b.knL && !b.rag && !!b.handL && b.attached.armL && !!e.body.knL && !!e.body.fused; }

  startHarvest(e) {
    const h = this.host, z = e.scale || 1;
    // whatever the worm holds, whatever still flies or burns: the fight is over
    this.releaseGrab(true); Object.assign(this.pointer, { down: false, mode: 'none', stroke: [], hist: [] });
    this.clearThralls();
    for (const c of this.chains) c.alive = false;
    for (const a of this.arrows) a.m.removeFromParent(); for (const v of this.vortexes) kill(v.g); for (const t of this.tethers) { t.rb.dispose(); t.core.dispose(); }
    this.arrows.length = this.vortexes.length = this.tethers.length = this.burnLines.length = this.spawnQueue.length = 0; this.hostCast = 0; this.slowmo = this.hitstop = 0;
    if (this.cocoonMesh) { this.cocoonMesh.removeFromParent(); this.cocoonMesh = null; } this.cocoon = 0;
    setMuffle(0); R.hurtTarget = 0; R.punchTarget = 0; h.pull = null; h.stun = 0; h.attackT = -1; h.target = null; this.lessonSlow = 0;
    // it falls backward, away from the host. Near the end of the field it reels a few steps inward first, and the host gives way
    const way = Math.sign(e.pos.x - h.pos.x) || -h.facing || 1, tall = 2.05 * z, over = clamp((e.pos.x + way * tall) * way - (ARENA - 0.5), 0, 5);
    const S = this.harvest = { e, way, z, t: 0, real: 0, last: 0, stop: 0, x0: e.pos.x, x1: e.pos.x - way * over, h0: h.pos.x, y0: e.pos.y, z0: e.body.zOff || 0, fall: null, tall, hops: [], worm: null, wound: null, beam: null, eye: null, drip: 0, suck: 0, thump: 0.2,
      cam: { x: R.camX, zoom: R.camZoom / (R.spreadNow || 1), lift: R.liftNow || 0 }, doom: [], glow: halo() };
    this.enemies.filter(o => o !== e && !o.dead && !(o.ally > 0)).forEach((o, i) => S.doom.push({ o, at: o.airborne || o.pos.y > 0.1 ? 0 : T.knees + 0.1 + (i % 6) * 0.13 })); // what served it falls with it
    e.look(-way, 0); e.airborne = e.grabbed = false; e.bossBusy = false; e.pinT = 0; e.stun = 0; e.fall = 0; e.spin = 0;
    R.spread = R.spreadNow = 1; R.spellLight.intensity = 0; R.spellLight.color.setHex(0x7fbf8a);
    // the last blow
    const c = e.center; stopMusic(); SFX.bossDeath(); SFX.crunch?.(1); addShake(1.1); addImpact(1); addKick(way * 0.3, 0.1); e.body.setFlash(1, 0xffffff);
    blood(c, 60, V(way * 0.6, 0.6, 0.2), 10, 1.8); bloodSpray(c, V(way, 0.4, 0), 1); bloodMist(c, 1.2); sprite('flash', c.clone().setZ(1), { size: 1.5 * z, life: 0.2, grow: 0.4, opacity: 0.5, fadeIn: 0.01 });
    this.game.ui.bossBar(null, null, 0); this.game.ui.bossStage(e.boss.id); // (black bars; its name does not come up)
  }

  updateHarvest(rawDt) {
    const S = this.harvest, e = S.e, h = this.host, real = Math.min(rawDt, 0.05); S.real += real; if (this.result) this.endT += rawDt;
    let dt = real * (S.real < 0.7 ? 0.4 : 1); if (S.stop > 0) { S.stop -= real; dt *= 0.12; } // the moment of the last blow is slow
    S.t += dt; this.t += dt; ambientFx(this.ambient, rawDt, R.camX || 0);
    const t = S.t;
    this.giantDies(S, e, t, dt);
    this.hostCuts(S, h, t, dt);
    const from = S.last; S.last = t; for (const n in T) if (from < T[n] && t >= T[n]) this.harvestMark(n, S);
    this.wormTaken(S, h, t, dt);
    // the others: they fall one after the other
    for (const d of S.doom) if (!d.o.dead && t >= d.at) this.kill(d.o, 'melee', V(Math.sign(d.o.pos.x - e.pos.x) || 1, 0.3, 0), 20);
    for (const o of this.enemies) { if (o === e) continue; if (o.dead) this.updateEnemy(o, dt); else { o.mode = 'idle'; o.attackT = -1; if (!(o.rise > 0)) o.pos.y = Math.max(0, o.pos.y - 8 * dt); } this.animateActor(o, dt); }
    for (const p of S.hops) { p.t = Math.min(1, p.t + dt / 0.5); p.p.pos.x = mix(p.a, p.b, p.t); p.p.pos.y = Math.sin(p.t * Math.PI) * 0.9; } // boulders and kegs jump out from under it
    this.propCueT = 4; this.updateCorpses(dt); this.updateProps(dt); if (this.quake) this.updateQuake(dt); this.updateChains(dt); this.updateRocks(dt); this.updateFlights(dt);
    if (S.real > S.asked + 3) this.game.ui.bossStageAsk(false);
    this.harvestCam(S, e, h, t, dt); this.game.ui.hud(this);
  }

  // ---------- the giant ----------
  giantDies(S, e, t, dt) {
    const pose = t < 0.3 ? HIT : t < T.knees - 0.22 ? REEL : t < T.creep + 0.1 ? KNEES : CLUTCH;
    e.pos.x = mix(S.x0, S.x1, ease((t - 0.1) / (T.knees - 0.1))); e.pos.y = S.y0 * (1 - ease(t / 0.3)); e.body.zOff = S.z0 * (1 - ease(t / 0.45)); e.body.wing = 'limp'; // (it may have been in the air, or behind the line)
    if (t >= T.topple && !S.fall) S.fall = new Fall(e, e.boss.id, S.way, T.slam - T.topple, 1 + Math.floor(Math.random() * 1e4), 10); // from here on it falls by its own weight
    e.body.animate(dt, { mode: 'act', pose, rate: t < 0.3 ? 16 : 11, facing: e.facing, hx: e.hx, hz: 0 });
    e.settle(dt); e.sync();
    // what is in it beats, and shines through the skin
    const T0 = e.body.torso, k = ease((t - T.creep) / 0.5) * (1 - ease((t - T.stab) / 0.2)), b = Math.exp(-((t * 1.9) % 1) * 5); S.glow.visible = k > 0.01;
    if (k > 0.01) { T0.updateWorldMatrix(true, false); const lying = clamp((t - T.topple) / (T.slam - T.topple), 0, 1); S.glow.position.copy(T0.localToWorld(V(0, 0.16, 0.2))); S.glow.position.y = Math.max(S.glow.position.y, S.belly ? S.belly.y : 0); S.glow.position.z += 0.4; S.glow.scale.set((1.5 + 0.7 * b) * S.z * mix(0.6, 0.75, lying), (1.2 + 0.5 * b) * S.z * 0.6, 1); S.glow.material.opacity = k * (0.2 + 0.4 * b) * (R.composer ? 1 : 1.5); }
    if ((S.thump -= dt) <= 0 && t > T.creep && t < T.stab) { S.thump = 0.53; SFX.heartbeat?.(0.8); }
    if (t < T.slam && Math.random() < dt * 26) blood(e.center.add(V(r1() * 0.5 * S.z, r1() * 0.4 * S.z, 0.4)), 1, V(0, -0.2, 0.2), 2, 0.5);
  }

  // where everything will happen, once it lies: the belly, the place to stand on, the skin round them
  harvestPlace(S) { S.fall.rested(() => this.harvestSpot(S)); }
  harvestSpot(S) {
    const b = S.e.body, way = S.way; b.root.updateMatrixWorld(true); const lie = S.lie = lieOf(b);
    const c = b.torso.localToWorld(V().copy(b.head.position).multiplyScalar(BELLY[S.e.boss.id] ?? 0.34)), d = 0.22; let ridge = 0, z = c.z; // on the ridge of the belly, a little to our side of it, as far as it is still belly there
    for (let i = -4; i <= 4; i++) ridge = Math.max(ridge, lie(c.x, c.z + i * 0.08, 0.16, 0.6)); for (let i = -4; i <= 6; i++) { const q = c.z + i * 0.08; if (q <= c.z + 0.16 * S.z && lie(c.x, q, 0.16, 0.6) > ridge * 0.86) z = q; }
    const y = lie(c.x, z, 0.3, 0.6), slope = clamp((lie(c.x, z + d, 0.3) - lie(c.x, z - d, 0.3)) / (2 * d), -1.1, 0.1);
    S.along = b.head.getWorldPosition(V()).sub(b.hips.getWorldPosition(V())).setY(0).normalize(); if (S.along.x * way < 0.7) S.along.set(way, 0, 0); // the cut runs the way the body lies
    S.belly = V(c.x, y + 0.03, z); S.skin = V(0, 1, -slope).normalize(); if (S.skin.z < 0.42) S.skin.set(0, 0.9, 0.44).normalize(); // (turned a little to the camera, to be seen into)
    S.stand = { x: c.x - way * 0.92 }; const f = lie(S.stand.x + way * 0.3, LANE, 0.2, 0.6), r = lie(S.stand.x - way * 0.3, LANE, 0.2, 0.6), top = Math.max(f, r) - 0.05; S.stand.y = clamp(top - 0.02, 0, y + 0.42); /* (up to the knees in what she is dressed in, or it could not reach) */ S.floor = (x, z) => S.lie(x, z, 0.12);
  }

  // ---------- the host ----------
  hostCuts(S, h, t, dt) {
    const e = S.e, way = S.way, b = h.body, room = e.pos.x - way * (0.95 * S.z + 0.5); let pose = null, rate = 12, mode = 'idle';
    if (t < T.leap) { // it gives way to the giant, then runs up to it
      const x = h.pos.x; let to = x;
      if (t < T.run) { if ((x - room) * way > 0) to = x - way * Math.min(Math.abs(x - room), 5 * dt); }
      else { const jump = e.pos.x - way * 1.1, left = Math.max(0.05, T.leap - t); to = (jump - x) * way > 0 ? x + (jump - x) * Math.min(1, dt / left) : x; }
      if (Math.abs(to - x) > 1e-3) mode = 'walk'; h.pos.x = clamp(to, -ARENA + 0.3, ARENA - 0.3); h.pos.y = Math.max(0, h.pos.y - 9 * dt); h.fall = 0;
    } else {
      if (!S.lie) { this.harvestPlace(S); S.from = h.pos.clone(); }
      const k = clamp((t - T.leap) / (T.land - T.leap), 0, 1); h.pos.x = mix(S.from.x, S.stand.x, k); h.pos.y = mix(S.from.y, S.stand.y, k) + Math.sin(k * Math.PI) * 1.25 * (1 - k * 0.35);
      const tug = (a) => t >= a && t < a + 0.2;
      if (t < T.land) { pose = FLY; rate = 16; } else if (t < T.raise) { pose = LAND; rate = 26; } else if (t < T.stab - 0.1) { pose = RAISE; rate = 13; } else if (t < T.stab + 0.12) { pose = STAB; rate = 40; }
      else if (t < T.kneel) { pose = TORN; rate = 7; } else if (t < T.yank) { pose = tug(T.tug1) || tug(T.tug2) ? TUG : REACH; rate = pose === TUG ? 18 : 11; }
      else if (t < T.beam + 0.1) { pose = HIGH; rate = t < T.high ? 17 : 9; } else if (t < T.slip) { pose = DRAWN; rate = 8; } else if (t < T.shut + 0.1) { pose = LEFT; rate = 8; } else { pose = DONE; rate = 4; }
      if (pose === DRAWN) pose = { ...DRAWN, lz: DRAWN.lz + r1() * 0.05, rx: DRAWN.rx + r1() * 0.08, hy: 0.01 * r1() };
      if (pose === HIGH) pose = { ...HIGH, lx: HIGH.lx + Math.sin(t * 9) * 0.07, tz: Math.sin(t * 6.3) * 0.05, tx: HIGH.tx + Math.sin(t * 7.1) * 0.04 }; // it fights in the grip
    }
    h.look(way, 0); h.stun = 0; h.mode = mode; h.attackT = -1; h.speed = h.speed || 3;
    b.animate(dt, pose ? { mode: 'act', pose, rate, trail: t > T.stab - 0.1 && t < T.torn, facing: h.facing, hx: h.hx, hz: 0.12 } : { mode, t: 0, speed: 1.6, facing: h.facing, hx: h.hx, hz: 0 });
    h.settle(dt); h.sync();
  }

  // ---------- the wound, the worm, the beam ----------
  wormTaken(S, h, t, dt) {
    const W = S.wound, B = S.belly; if (!W) return;
    // the blade is drawn through the belly toward the host
    W.cut = ease((t - T.stab) / (T.torn - T.stab)); const tug = Math.max(0, 1 - Math.abs(t - T.tug1 - 0.1) / 0.14, 1 - Math.abs(t - T.tug2 - 0.1) / 0.14), wide = 0.45 * ease((t - T.stab) / 0.6) + 0.35 * ease((t - T.reach + 0.1) / 0.25) + 0.25 * tug + 0.35 * Math.exp(-Math.max(0, t - T.yank) * 5) * (t > T.yank ? 1 : 0);
    if (t < T.high + 0.4) { W.open = wide; W.shape(); }
    W.light((0.65 + 0.35 * Math.sin(t * 13)) * (1 - 0.85 * ease((t - T.yank) / 0.8)));
    if (t < T.torn) { const at = W.g.localToWorld(V(CUT / 2 - CUT * W.cut, 0.05, 0)); if ((S.drip -= dt) <= 0) { S.drip = 0.03; blood(at, 5, V(-S.way * 0.4, 1, 0.35), 5.5, 0.8); if (Math.random() < 0.4) sprite('glow', at, { size: 0.8, color: GREEN, life: 0.3, grow: 0.5, opacity: 0.5 }); } }
    const L = R.spellLight, lit = Math.max(0.2 + 0.8 * ease((t - T.reach) / 0.4), 0) * (1 - ease((t - T.yank - 0.2) / 0.5)); // green on whoever leans over it
    if (t < T.beam) { L.position.copy(B).add(V(0, 0.9, 0.9)); L.intensity = 3.4 * lit * ease((t - T.stab) / 0.3); }
    // the hand, and what is in it
    if (t < T.reach + 0.12) return;
    h.body.root.updateMatrixWorld(true); const hand = S.hand = h.body.handL.localToWorld(V(0, -0.05, 0.02)), P = S.worm;
    if (P) {
      const far = hand.distanceTo(B), seg = P.seg; P.out = t < T.yank ? clamp(far * 0.92 + 0.12 + seg * 2, 0.1, 1.05) : Math.max(P.out, mix(1.0, LONG, ease((t - T.yank) / 0.36)));
      P.side = t < T.yank ? 0 : t < T.beam + 0.1 ? S.way * 0.45 : 0; P.rage = t < T.yank ? 0.45 : t < T.high + 0.1 ? 0.7 : 1 + 0.5 * ease((t - T.beam) / 0.3); P.held = t < T.slip; P.up = t < T.beam + 0.12 ? 0 : t < T.slip ? 5 * ease((t - T.beam - 0.12) / 0.3) : 1.7 + 6.2 * Math.pow(t - T.slip, 1.5); P.way = S.eye ? { a: S.foot, b: S.pupil } : null;
      P.step(dt, hand, B, S.floor);
      if (t < T.high + 0.8 && (S.drip -= dt) <= 0) { S.drip = 0.06; blood(P.p[4 + Math.floor(Math.random() * 10)], 1, V(r1() * 0.4, -0.3, 0.2), 1.2, 0.3); } // it is wet
      if (t > T.slip) { // the higher, the smaller: it goes into the Eye
        const mid = P.p[8], k = clamp((mid.y - S.foot.y) / (S.pupil.y - S.foot.y), 0, 1); P.thin(clamp(1.3 - k * 0.75, 0.5, 1.12) * (1 - ease((t - T.gulp + 0.12) / 0.14)));
        for (const p of P.p) if (p.y > S.pupil.y) { p.lerp(S.pupil, 0.6); } if (t > T.gulp + 0.05) { P.remove(); S.worm = null; }
      }
    }
    // the Lord: the Eye opens over them, and what it wants comes up
    if (S.eye) {
      const H = S.eye.hold, sip = t > T.gulp ? Math.exp(-((t - T.gulp - 0.09) ** 2) / 0.004) : 0, want = t < T.shut ? ease((t - T.eye) / 0.5) * (1 - 0.75 * sip) : 0.02 + 0.98 * (1 - ease((t - T.shut) / 0.35)); H.lid = Math.max(0.02, want); if (t > T.shut + 0.6 && !S.gone) { S.gone = true; S.eye.leave(); }
      const on = ease((t - T.beam) / 0.1) * (1 - ease((t - T.gulp - 0.05) / 0.35)), swell = 1 + 0.35 * Math.exp(-Math.max(0, t - T.beam) * 7) + 0.12 * Math.sin(t * 23) * on, thin = 1 - 0.8 * ease((t - T.gulp) / 0.35);
      S.beam.set(dt, S.pupil, S.foot, on, ease((t - T.beam) / 0.13), 0.98 * swell * thin);
      if (on > 0.02) {
        L.position.set(S.foot.x, S.foot.y + 2.7, 1.5); L.intensity = 17 * on * swell;
        for (S.suck -= dt; S.suck <= 0; S.suck += R.composer ? 0.018 : 0.04) { // sparks, dust and blood are drawn up with it
          const a = Math.random() * 6.28, r = 0.25 + Math.random() * 0.6, y = S.foot.y + Math.random() ** 1.6 * 3, k = Math.random(), v = 5 + Math.random() * 6, p = V(S.foot.x + Math.cos(a) * r, y, S.foot.z + Math.sin(a) * r * 0.6), up = V(-Math.cos(a) * r * 0.9, v, -v * 0.3);
          if (k < 0.62) sprite('glow', p, { w: 0.1, h: 0.42, color: k < 0.3 ? 0xc8ffd4 : GREEN, life: 0.45, grow: -0.3, vel: up, opacity: 0.8, fadeIn: 0.05 }); else if (k < 0.85) sprite('splat', p, { size: 0.09 + Math.random() * 0.1, color: 0x5c0807, add: false, life: 0.5, grow: -0.3, vel: up, opacity: 0.9, fadeIn: 0.02 }); else sprite('puff', p, { size: 0.7, color: 0x1f5a34, add: false, life: 0.6, grow: 0.4, vel: up.multiplyScalar(0.5), opacity: 0.22 });
        }
      } else if (t > T.gulp) L.intensity = Math.max(0, L.intensity - dt * 60);
    }
  }

  // what happens as the clock passes each mark
  harvestMark(n, S) {
    const e = S.e, h = this.host, z = S.z, way = S.way, B = S.belly;
    if (n === 'knees') { SFX.slam?.(); SFX.thud?.(); addShake(0.55); ring(V(e.pos.x, 0.06, 0.2), 0x4a3f30, 2.2 * z, 0.45); dustFx(V(e.pos.x, 0, 0.5), 4, 1.3); for (let i = 0; i < 3; i++) stepDustFx(V(e.pos.x + r1() * z * 0.5, 0, 0.3), z); }
    else if (n === 'creep') { SFX.squelch?.(1); SFX.whisper?.(); }
    else if (n === 'topple') { SFX.voice?.('giant', 1.1); }
    else if (n === 'slam') {
      const x = e.pos.x + way * S.tall * 0.5; SFX.slam?.(); SFX.thud?.(); SFX.crunch?.(1); addShake(1.3); addKick(0, -0.45); addImpact(0.6); S.stop = 0.07; e.body.setEyes?.(null);
      for (let i = 0; i < 4; i++) { const p = V(e.pos.x + way * S.tall * (0.1 + i * 0.28), 0, 0.5); dustFx(p, 3, 1.5); } ring(V(x, 0.06, 0.2), 0x5a4c38, 6, 0.5); blood(V(x, 0.9, 0.5), 30, V(0, 1, 0.3), 7, 1.6); setTimeout(() => { if (this.harvest === S) bloodPool(x, 0.5, 1.4 + z * 0.9); }, 250);
      const lo = Math.min(e.pos.x, e.pos.x + way * S.tall) - 0.4, hi = Math.max(e.pos.x, e.pos.x + way * S.tall) + 0.4; let a = 0, b = 0;
      for (const p of this.props) if (!p.gone && !p.dead && !p.airborne && p.pos.x > lo && p.pos.x < hi) { const left = p.pos.x < (lo + hi) / 2; S.hops.push({ p, t: 0, a: p.pos.x, b: left ? lo - 0.5 - 0.9 * a++ : hi + 0.5 + 0.9 * b++ }); }
    }
    else if (n === 'leap') { SFX.swing?.(0.8); dustFx(h.pos, 3, 0.9); }
    else if (n === 'land') { SFX.thud?.(); SFX.squelch?.(0.6); addShake(0.22); blood(V(h.pos.x, S.stand.y + 0.05, 0.2), 8, V(0, 1, 0.2), 3, 0.7); }
    else if (n === 'raise') SFX.swing?.(0.7);
    else if (n === 'stab') {
      S.fall?.jolt(1);
      SFX.hit?.(1); SFX.sever?.(); SFX.splatter?.(1); addShake(0.6); addImpact(0.5); S.stop = 0.08; S.wound = new Wound(CUT, GAPE); S.wound.place(B, S.along, S.skin, S.lie); S.drip = 0;
      const p = B.clone().add(V(way * CUT * 0.45, 0.05, 0.05)); blood(p, 34, V(way * 0.3, 1, 0.2), 8, 1.1); bloodMist(p, 0.8); bloodSpray(p, V(-way * 0.4, 1, 0), 0.8);
    }
    else if (n === 'torn') { SFX.rip?.(); SFX.splatter?.(1); addShake(0.3); guts(B.clone(), V(-way * 0.2, 0.7, 0.7), 4.5); blood(B.clone(), 26, V(0, 1, 0.3), 6, 1.4); decal(B.x, 1.3, 1.2); }
    else if (n === 'reach') { SFX.squelch?.(1); SFX.gulp?.(); blood(B.clone(), 14, V(-way * 0.3, 1, 0.3), 3.6, 0.9); S.worm = null; }
    else if (n === 'tug1' || n === 'tug2') {
      S.fall?.jolt(0.5);
      SFX.squelch?.(1.1); SFX.crunch?.(0.5); addShake(0.16); blood(B.clone(), 10, V(0, 1, 0.3), 4, 0.8);
      if (!S.worm) { h.body.root.updateMatrixWorld(true); S.worm = new Pulled(B, LONG, FAT, e.boss.id === 'rivalParasite'); S.worm.p[0].y += 0.2; }
    }
    else if (n === 'yank') {
      S.fall?.jolt(1.15);
      SFX.rip?.(); SFX.splatter?.(1); SFX.chomp?.(); addShake(0.75); addImpact(0.5); S.stop = 0.06;
      blood(B.clone(), 60, V(-way * 0.15, 1, 0.2), 9, 1.3); bloodMist(B.clone().add(V(0, 0.3, 0)), 1); guts(B.clone(), V(0, 1, 0.4), 6); organs(B.clone(), 3, V(0, 1, 0.3), 7);
    }
    else if (n === 'eye') {
      const x = S.hand ? S.hand.x : S.stand.x; SFX.lord?.(); S.eye = skyEye(x, true); S.eye.position.set(x, EYE.y, EYE.z); S.eye.scale.set(EYE.w / S.eye.geometry.parameters.width, EYE.h / S.eye.geometry.parameters.height, 1); S.beam = new Beam();
      S.pupil = S.eye.position.clone().add(V(0, 0.15, 0.05)); S.foot = V(x, S.stand.y - 0.15, 0);
    }
    else if (n === 'beam') { SFX.possess?.(); SFX.vortex?.(T.gulp - T.beam + 0.3); addShake(0.6); addImpact(0.35); const f = S.foot.clone(); sprite('ringT', f.clone().setZ(1).setY(f.y + 0.2), { w: 2.0, h: 0.6, color: 0x3fe06c, life: 0.4, grow: 1.6, opacity: 0.5, fadeIn: 0.01 }); sprite('glow', f.clone().setZ(1), { size: 3.4, color: 0x5cff84, life: 0.35, grow: 0.5, opacity: 0.6, fadeIn: 0.01 }); dustFx(f, 4, 1.2, 0x2f4a36); }
    else if (n === 'slip') { SFX.squelch?.(1); SFX.whisper?.(); SFX.hurl?.(); addShake(0.35);  if (S.hand) sprite('burst', S.hand.clone().setZ(0.6), { size: 1.5, color: 0x9dffb0, life: 0.25, grow: 0.8, opacity: 0.8, fadeIn: 0.01 }); }
    else if (n === 'gulp') { SFX.gulp?.(); SFX.lord?.(); addShake(0.7); const p = S.pupil.clone().setZ(S.pupil.z + 0.3); sprite('glow', p, { size: 3.8, color: 0x5cff84, life: 0.45, grow: 0.5, opacity: 0.65, fadeIn: 0.01 }); sprite('burst', p, { size: 3, color: 0xc8ffd4, life: 0.3, grow: 0.9, opacity: 0.6, fadeIn: 0.01 }); for (let i = 0; i < 2; i++) sprite('ringT', p, { size: 1.2, color: GREEN, life: 0.5 + i * 0.2, grow: 2.2 + i, opacity: 0.4, fadeIn: 0.01 }); }
    else if (n === 'shut') { this.game.ui.bossStageEnd(); this.game.ui.banner('DEVOURED'); }
    else if (n === 'won') { h.pull = null; this.win(); this.slowmo = 0; R.punchTarget = 0; }
  }

  // ---------- the camera: each part of it is one picture ----------
  harvestCam(S, e, h, t, dt) {
    const c = S.cam, x0 = e.pos.x, mid = x0 + S.way * S.tall * 0.45, B = S.belly, Z = BATTLE_ZOOM; let to;
    if (t < T.topple) to = [x0 - S.way * 0.5, Z / clamp(S.z * 0.56, 0.95, 1.4), clamp(S.z - 1.2, 0, 1.3), 3.2]; // all of it
    else if (t < T.leap || !B) to = [mid - S.way * 0.5, Z * 1.02, 0.25, 3.4];
    else if (t < T.kneel) to = [B.x - S.way * 0.45, Z * 1.42, B.y + 0.95 - 1.75, 4];
    else if (t < T.yank - 0.08) to = [B.x - S.way * 0.3, Z * 2.1, B.y + 0.6 - 1.75, 3.6];
    else if (t < T.eye + 0.12) to = [B.x - S.way * 0.45, Z * 1.4, B.y + 1.3 - 1.75, 7];
    else if (t < T.shut + 0.2) to = [B.x - S.way * 0.5, Z * 0.86, 2.3, 3.6]; // the Eye above, the two of them below
    else to = [B.x - S.way * 0.5, Z * 1.5, S.stand.y + 0.9 - 1.75, 2];
    const k = 1 - Math.exp(-dt * to[3]); c.x += (clamp(to[0], -12.5, 12.5) - c.x) * k; c.zoom += (to[1] - c.zoom) * k; c.lift += (to[2] - c.lift) * k;
    R.camX = R.camTargetX = c.x; R.camTargetZ = LANE; R.camZoom = c.zoom; R.spread = R.spreadNow = 1; R.lift = R.liftNow = c.lift;
  }

  // straight to the victory: the giant lies cut open, the worm is gone
  skipHarvest() {
    const S = this.harvest; if (!S || this.result || S.real < 0.5) return;
    // the player is still in the middle of a fight, clicking: the first click only asks (once the giant is down), a second one skips
    if (S.asked === undefined || S.real > S.asked + 3) { if (S.t > T.topple) { S.asked = S.real; this.game.ui.bossStageAsk(true); } return; }
    if (S.real < S.asked + 0.3) return;
    const e = S.e, h = this.host; for (const d of S.doom) if (!d.o.dead) this.kill(d.o, 'melee', V(1, 0.3, 0), 20);
    S.worm?.remove(); S.worm = null; S.beam?.remove(); S.beam = null; if (S.eye && !S.gone) S.eye.leave(); S.eye = null; S.gone = true; S.stop = 0; R.spellLight.intensity = 0;
    e.pos.x = S.x1; e.pos.y = 0; e.body.zOff = 0; e.slide = e.slideV = 0; if (!S.fall) { e.sync(); S.fall = new Fall(e, e.boss.id, S.way, T.slam - T.topple, 1, 10); } S.fall.end(); e.body.animate(0, { mode: 'dead' }); e.sync();
    if (S.last < T.slam) this.harvestMark('slam', S); if (!S.lie) { this.harvestPlace(S); S.from = h.pos.clone(); }
    if (!S.wound) { S.wound = new Wound(CUT, GAPE); S.wound.place(S.belly, S.along, S.skin, S.lie); } Object.assign(S.wound, { cut: 1, open: 0.7 }); S.wound.shape(); S.wound.light(0.1);
    Object.assign(S.cam, { x: clamp(S.belly.x - S.way * 0.5, -12.5, 12.5), zoom: BATTLE_ZOOM * 1.35, lift: S.stand.y + 0.9 - 1.75 }); S.t = S.last = T.shut - 0.001;
  }
  endHarvest() { // (dispose: the battle is taken off the stage)
    const S = this.harvest; if (!S) return; this.harvest = null; S.worm?.remove(); S.beam?.remove(); S.wound?.remove(); if (S.eye && !S.gone) S.eye.leave(); S.glow.removeFromParent(); S.glow.material.dispose();
    R.spread = 1; R.lift = 0; R.camZoom = BATTLE_ZOOM; R.spellLight.intensity = 0;
  }
}
