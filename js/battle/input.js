// PARAXITICAL — Battle, mouse and keyboard in a fight: clicks, drags and drawn strokes turned into spells.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { nearMiss } from '../tutorial/teach.js';
import { screenToWorld, worldToScreen, pxPerUnit, addShake } from '../engine/render.js';
import { blood, floatText } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { V, LANE } from './parts.js';
import { LOOK25 } from '../sculpt/flag.js';
import { BOIL } from '../game/data.js';
import { classifyStroke, distSeg } from './strokes.js';

// when a press on a foe becomes a lift, in ms and px. A hand that rests on the foe (`rest`: it trembles no more than that) lifts it after `soon`; one that
// stirs may be starting to draw, or to click for Boil, and has until `wait` to move further than `still`. And a hand that ran a little further
// (`slid`) but then stopped on the same foe for `stop` was no drawing either (January 2, Yuval: a lift took half a second, or never came)
const LIFT = { soon: 115, rest: 5, wait: 160, still: 14, slid: 60, stop: 90 };

export class BattleInput {
  // ---------- input ----------
  pointerDown(sx, sy, button) {
    if (this.result) return void this.rushGather(); // (the souls of the dead, on their way to the hand)
    if (this.entrance) return this.skipEntrance();
    if (this.turning) return this.skipTurn();
    if (this.harvest) return this.skipHarvest();
    if (this.grab) return; // a second finger, or a release the window never saw: a new grip would leave the first foe hanging in the air for good
    const P = this.pointer;
    P.x = sx; P.y = sy;
    if (this.inputLock) return; // the first fight's opening beat: only watch
    this.game.ui.app?.teach?.strokeStart();
    P.down = true; P.x = sx; P.y = sy;
    screenToWorld(sx, sy, P.world);
    P.hist = [{ t: performance.now(), w: P.world.clone(), sx, sy }];
    P.stroke = [{ x: sx, y: sy, t: performance.now() }];
    if (this.bugs && P.world.y < 1) this.squash(P.world.x, 0.5); // the Colossus's vermin can be crushed by hand
    P.downT = performance.now();
    P.rev = []; P.lastDirX = 0; P.extremeX = sx; P.graspDenied = false; P.sawE = null; P.sawed = P.slidOff = false; P.fromE = P.restAt = null;
    // grab hold of your own vortex and stir it
    const vx = this.vortexes.find(v => { const c = worldToScreen(v.pos), u = pxPerUnit(v.pos); return Math.hypot(sx - c.x, (sy - c.y) * (LOOK25 ? 1.8 : 1)) < v.radius * 0.8 * u; });
    if (vx) { const c = worldToScreen(vx.pos); P.mode = 'stir'; P.stirV = vx; P.stirA = Math.atan2(c.y - sy, sx - c.x); P.stirAcc = 0; this.hostCast = 0.6; this.castAt = vx.pos.clone(); return; }
    const e = this.pickActor(sx, sy, (o) => !o.boss && !o.dead && !(o.ally > 100)); // (the dead on the floor cannot be lifted: they must not hide the living from the hand)
    // pumping a body that is already boiling makes it burst sooner
    if (e && !e.dead && e.boil > 0) {
      e.boil = Math.max(0.05, e.boil - 0.3);
      blood(e.center, 6, V(0, 1, 0), 4, 0.6);
      SFX.squelch(1.2);
      P.down = false; return;
    }
    // rapid clicks → Boil: as many as its health asks for (boilClicks), none more than BOIL.gap after the one before
    // (in the fight's own time: a slow machine that skips a beat doesn't lose the count)
    if (e && !e.dead) {
      const now = this.t, C = this.clicks;
      if (C.id !== e.id || now - C.t > BOIL.gap) C.n = 0;
      C.id = e.id; C.t = now; C.n++;
      if (this.has('boil') && !e.prop) {
        const left = this.boilClicks(e) - C.n;
        if (left <= 0) { C.n = 0; this.castBoil(e); P.down = false; return; }
        if (this.ready('boil', true) && C.n >= 2) { // the body itself shows how near it is: red, then smoking (simmer, js/battle/spells.js)
          e.cook = BOIL.clicked * C.n / (C.n + left); e.cookN = C.n + left; e.cookLit = C.n; e.cookT = now; SFX.squelch(0.4 + 0.6 * C.n / (C.n + left));
        }
      }
    }
    P.downOn = e && !e.dead && !e.prop ? e : null;
    if (e && e.grabbable() && this.has('grasp')) {
      // the same button lifts a foe, draws every other gift and clicks for Boil. Holding still on a foe means Grasp; a mouse that runs off at once is
      // drawing (December 30, Ofek: Grasp caught foes nobody meant to grab). With nothing to draw and nothing to click, the foe is lifted at once
      if ((this.draws() || this.has('boil') && !e.prop) && this.canLift()) { P.mode = 'press'; P.pressE = e; P.pressN = 0; } else this.liftNow(e);
    } else if (e && !e.grabbable() && this.has('grasp') && !e.dead) {
      P.heavyE = e; if (!this.has('boil') && !this.draws()) this.sayHeavy(); // (it may be the first click of many, or the start of a drawing: it is said once the button stays down, still)
      P.mode = 'stroke';
    } else P.mode = 'stroke';
  }

  // the press was cut off (pointercancel, the window lost focus): whatever is held is let go, a half-drawn stroke is forgotten
  pointerLost() {
    const P = this.pointer; if (!P.down && !this.grab) return;
    if (P.mode === 'stroke' && P.stroke) this.game.ui.trailEnd(P.stroke);
    P.down = P.sawed = P.graspDenied = false; P.pressE = P.stirV = null;
    if (this.grab) this.releaseGrab(true);
    P.mode = 'none';
  }

  // has this fight a gift that is drawn with the button down?
  draws() { return ['ground', 'leech', 'sever', 'vortex', 'smite', 'puppet', 'blink'].some(id => this.has(id)); }
  liftNow(e) {
    const P = this.pointer;
    P.mode = !e.dead && !e.grabbed && e.grabbable() && this.startGrab(e) ? 'grab' : 'stroke';
    P.graspDenied = P.mode === 'stroke'; P.pressE = null;
  }
  // each frame: a press that has become a hold (at least two frames of it: on a slow machine one long frame is no hold)
  updatePress() {
    const P = this.pointer;
    if (P.heavyE && P.down && performance.now() - P.downT > 160) this.sayHeavy();
    if (!P.down) return; const now = performance.now(), s = P.stroke?.[0], far = s ? Math.hypot(P.x - s.x, P.y - s.y) : 0;
    if (P.mode === 'press' && ++P.pressN > 2 && now - P.downT > (far <= LIFT.rest && !(this.clicks.n > 1 && this.has('boil')) ? LIFT.soon : LIFT.wait)) this.liftNow(P.pressE);
    else if (P.mode === 'stroke' && P.fromE) { // it slid off its first place: has it stopped, still on the foe?
      if (!P.restAt || Math.hypot(P.x - P.restAt.x, P.y - P.restAt.y) > 3) P.restAt = { x: P.x, y: P.y, t: now };
      if (P.sawed || P.stroke.some(q => Math.hypot(q.x - s.x, q.y - s.y) > LIFT.slid)) P.slidOff = true;
      else if (!P.slidOff && now - P.restAt.t > LIFT.stop && this.canLift() && !P.fromE.dead) { const e = P.fromE; this.game.ui.trailEnd(P.stroke); P.fromE = null; this.liftNow(e); }
    }
  }
  sayHeavy() {
    const P = this.pointer, e = P.heavyE; P.heavyE = null;
    floatText(e.center.add(V(0, this.heavyWatch && e.weight === 'heavy' && !this.game.meta.seenTips?.liftedHeavy ? 0.2 : 1.5, 0)), e.weight === 'colossal' ? 'TOO VAST' : this.has('ground') ? 'TOO HEAVY: GROUND IT' : 'TOO HEAVY', 'grey');
  }

  pointerMove(sx, sy) {
    const P = this.pointer;
    P.x = sx; P.y = sy;
    screenToWorld(sx, sy, P.world, this.grab?.z ?? 0);
    const now = performance.now();
    P.hist.push({ t: now, w: P.world.clone(), sx, sy });
    while (P.hist.length > 20 && now - P.hist[0].t > 300) P.hist.shift(); // (a fast mouse reports a thousand times a second)
    if (!P.down) return;
    if (P.heavyE && Math.hypot(sx - P.stroke[0].x, sy - P.stroke[0].y) > LIFT.still) P.heavyE = null;
    if (P.mode === 'press') {
      if (Math.hypot(sx - P.stroke[0].x, sy - P.stroke[0].y) <= LIFT.still) P.stroke.push({ x: sx, y: sy, t: now });
      else if (this.draws()) { P.mode = 'stroke'; P.fromE = P.pressE; P.pressE = null; } // (whatever was drawn so far belongs to the shape)
      else this.liftNow(P.pressE);
    }
    if (P.mode === 'stroke') {
      P.stroke.push({ x: sx, y: sy, t: now });
      this.game.ui.trail(P.stroke);
      this.sawMove(sx, sy, now);
    } else if (P.mode === 'stir') {
      const v = P.stirV;
      if (!this.vortexes.includes(v)) { P.mode = 'none'; return; }
      const c = worldToScreen(v.pos), a = Math.atan2(c.y - sy, sx - c.x);
      let dA = a - P.stirA; P.stirA = a;
      if (dA > Math.PI) dA -= Math.PI * 2; else if (dA < -Math.PI) dA += Math.PI * 2;
      const ad = Math.abs(dA);
      if (ad > 0.01) v.spinDir = Math.sign(dA);
      v.stir = Math.min(2.5, v.stir + ad * 0.3);
      v.dur = Math.min(v.baseDur + 4, v.dur + ad * 0.15);
      P.stirAcc += ad;
      if (P.stirAcc > Math.PI * 2) { P.stirAcc = 0; addShake(0.2); SFX.hurl(); blood(v.pos, 20, null, 10, 1.4); }
      this.castAt = v.pos.clone(); this.hostCast = 0.4;
    } else if (P.mode === 'grab' && this.grab) {
      // shake detection for Rend
      const dx = sx - P.extremeX;
      const dir = Math.sign(dx);
      if (Math.abs(dx) > 28 && dir !== 0) {
        if (P.lastDirX !== 0 && dir !== P.lastDirX) { P.rev.push(now); }
        P.lastDirX = dir; P.extremeX = sx;
      } else if (dir === P.lastDirX && Math.abs(sx - P.extremeX) > 0) P.extremeX = dir > 0 ? Math.max(P.extremeX, sx) : Math.min(P.extremeX, sx);
      P.rev = P.rev.filter(t => now - t < 750);
      if (P.rev.length >= 2 && this.has("rend")) {
        P.rev = [];
        const victim = this.grab.actors.find(a => !a.dead) || this.grab.actors[0];
        this.rendTear(victim);
        if (victim.dead && !victim.corpse) {
          // the body is gone: drop the grip on it
          this.grab.actors = this.grab.actors.filter(a => a !== victim);
          victim.grabbed = false;
          if (!this.grab.actors.length) { this.endGrip(); P.mode = 'none'; }
        }
      }
    }
  }

  pointerUp(sx, sy) {
    const P = this.pointer;
    P.heavyE = null;
    if (!P.down) return;
    P.down = false;
    if (P.mode === 'press') { P.mode = 'none'; P.pressE = null; if (!this.has('boil')) this.game.ui.app?.teach?.noThrow(true); return; } // only a click
    if (P.mode === 'grab') { this.releaseGrab(false); P.mode = 'none'; return; }
    if (P.mode === 'stir') { P.mode = 'none'; P.stirV = null; return; }
    if (P.sawed) { P.sawed = false; this.game.ui.trailEnd(P.stroke); P.mode = 'none'; return; }
    const stroke = P.stroke;
    this.game.ui.trailEnd(stroke);
    P.mode = 'none';
    const T = this.game.ui.app?.teach;
    if (stroke.length < 4 && Math.hypot(sx - stroke[0].x, sy - stroke[0].y) < 45) { // (a very fast flick has few points but goes far)
      if (P.graspDenied) this.liftDenied();
      P.graspDenied = false; return;
    }
    P.graspDenied = false;
    const ui = this.game.ui, castBefore = ui.castN || 0, fizzBefore = this._fizzleT || 0;
    this.castStroke(stroke);
    // dragging that does nothing must look like it did nothing (a cooldown already says how long is left), and say why when it can
    if ((ui.castN || 0) === castBefore && (this._fizzleT || 0) === fizzBefore) {
      ui.trailFizzle();
      const why = nearMiss(stroke, Object.keys(this.run.spells).filter(k => this.run.spells[k] > 0 && this.has(k))); // only gifts allowed here
      T?.fizzle(stroke, P.fromE && (!why || why === 'FASTER' || why === 'LONGER') ? 'HOLD IT FIRST' : why); // (dragged off a foe too soon, and no shape: most likely a throw that never was a grip)
    }
  }
  castStroke(stroke) {
    const g = classifyStroke(stroke, (t) => this.gestureCastable(t), (t) => this.gestureReady(t));
    if (!g) return;
    const REACH = 200; // px: a swipe that touches nobody still finds the nearest foe this close to it
    if (g.type === 'swipeDown') {
      const ts = this.enemiesAlong(stroke, 70, REACH);
      if (ts.length) this.castGround(ts);
    } else if (g.type === 'slash') {
      this.castSever(...this.aimCut(stroke, g, REACH));
    } else if (g.type === 'swipeUp') {
      if (this.has('leech')) this.castLeech(this.enemiesAlong(stroke, 70, REACH).filter(e => !e.dead));
      else this.castSever(...this.aimCut(stroke, g, REACH));
    } else if (g.type === 'zigzag') {
      this.castSmite(this.aimSpot(this.spotAt(g.cx, g.cy), 2.4));
    } else if (g.type === 'circle') {
      this.castVortex(this.aimSpot(this.spotAt(g.cx, g.cy), 3));
    } else if (g.type === 'spiral') {
      this.castPuppet(); // (wherever it is drawn: it needs no foe)
    } else if (g.type === 'vee') {
      this.castBlink(this.spotAt(g.cx, g.cy)); // (exactly where the tip is: no aim help)
    }
  }

  // which drawn shapes would do something with the gifts this fight allows
  gestureCastable(t) {
    if (t === 'circle') return this.has('vortex');
    if (t === 'spiral') return this.has('puppet');
    if (t === 'zigzag') return this.has('smite');
    if (t === 'vee') return this.has('blink');
    if (t === 'swipeDown') return this.has('ground');
    if (t === 'swipeUp') return this.has('leech') || this.has('sever');
    if (t === 'slash') return this.has('sever');
    return false;
  }
  gestureReady(t) {
    const id = { circle: 'vortex', spiral: 'puppet', zigzag: 'smite', vee: 'blink', swipeDown: 'ground', slash: 'sever', swipeUp: this.has('leech') ? 'leech' : 'sever' }[t];
    if (id === 'ground' && this.enemies.some(e => e.pinT > 0 && !e.dead)) return true; // stomping a pinned foe is free
    return this.ready(id, true);
  }
  // aim help: a shape drawn over empty ground slides to the nearest foe, if one is close enough to have been meant
  // the place on the line of the fight a shape was drawn over
  spotAt(sx, sy) { return screenToWorld(sx, sy, V(), LANE); }
  aimSpot(w, r) {
    const foes = this.enemies.filter(e => !e.dead && !e.prop && !(e.ally > 0)); let best = null, bd = 6.5;
    for (const e of foes) { const d = Math.abs(e.pos.x - w.x); if (d <= r) return w; if (d < bd) { bd = d; best = e; } }
    if (best) w.x = best.pos.x;
    return w;
  }
  // a slash that would pass over or under everybody is lifted or lowered, at the same slant, onto the nearest foe
  aimCut(stroke, g, reach) {
    const foes = this.enemies.filter(e => !e.dead && !e.prop && !(e.ally > 0)), e = this.enemiesAlong(stroke, 70, reach).find(o => foes.includes(o)), z = e?.pos.z ?? 0;
    const a = screenToWorld(g.a.x, g.a.y, V(), z), b = screenToWorld(g.b.x, g.b.y, V(), z), dx = b.x - a.x, dy = b.y - a.y; // the cut hangs where its nearest foe stands
    if (Math.abs(dx) < 0.05 || !e) return [a, b];
    const at = (o) => a.y + (o.pos.x - a.x) * dy / dx, lo = Math.min(g.a.x, g.b.x) - 60, hi = Math.max(g.a.x, g.b.x) + 60;
    if (foes.some(o => { const h = this.cutHeight(o, a, b), x = worldToScreen(o.pos).x; return h >= 0 && h <= 2.2 && x > lo && x < hi; })) return [a, b];
    const lift = e.pos.y + 1.2 * e.scale - at(e); a.y += lift; b.y += lift;
    return [a, b];
  }

  // the foes a stroke touches, nearest first; with `reach`, a stroke that touches nobody takes the nearest living one
  enemiesAlong(stroke, px, reach = 0) {
    const out = []; let near = null, nd = reach;
    const sc = { x: 0, y: 0 };
    for (const e of this.enemies) {
      if ((e.dead && !e.corpse) || e.grabbed) continue;
      worldToScreen(e.center, sc);
      let best = 1e9;
      for (let i = 1; i < stroke.length; i++) best = Math.min(best, distSeg(sc, stroke[i - 1], stroke[i]));
      if (best < px * Math.max(1, e.scale * 0.8)) out.push([best, e]);
      else if (best < nd && !e.dead && !e.prop && !(e.ally > 0)) { nd = best; near = e; }
    }
    if (!out.length && near) return [near];
    out.sort((a, b) => a[0] - b[0]);
    return out.map(o => o[1]);
  }

  key(k, down) {
    if (this.result) return void (down && [' ', 'enter', 'escape'].includes(k) && this.rushGather());
    if (this.entrance || this.turning || this.harvest) { if (down && [' ', 'enter', 'escape'].includes(k)) this.entrance ? this.skipEntrance() : this.turning ? this.skipTurn() : this.skipHarvest(); return; }
    const P = this.pointer;
    const hover = () => this.pickActor(P.x, P.y, (o) => !o.boss) ;
    if (!down) {
      if (k === 'q' && this.grab && P.keyGrab) { P.keyGrab = false; this.releaseGrab(false); }
      return;
    }
    if (!this.game.devAllSpells) return; // the game is played with the mouse alone; key casting is a dev shortcut only
    if (k === 'q') { const e = hover(); if (e && e.grabbable() && !this.grab) { this.startGrab(e); P.keyGrab = true; } }
    else if (k === 'w') { // throw the held body at the nearest foe
      if (this.grab) {
        const a = this.grab.actors[0];
        const foe = this.enemies.filter(o => !o.dead && !o.grabbed && o !== a).sort((x, y) => Math.abs(x.pos.x - a.pos.x) - Math.abs(y.pos.x - a.pos.x))[0];
        const dir = foe ? Math.sign(foe.pos.x - a.pos.x) : 1;
        P.hist = [{ t: performance.now() - 50, w: a.center }, { t: performance.now(), w: a.center.add(V(dir * 2.2, 0.3, 0)) }];
        P.keyGrab = false;
        this.releaseGrab(false);
      }
    }
    else if (k === 'e') { const e = this.pickActor(P.x, P.y); if (e) this.castGround([e]); }
    else if (k === 'r') this.castVortex(this.spotAt(P.x, P.y));
    else if (k === 'a') { if (this.grab) this.rendTear(this.grab.actors[0]); }
    else if (k === 's') this.castSever(P.world.clone().add(V(-1, 0, 0)), P.world.clone().add(V(1, 0, 0)));
    else if (k === 'd') { const e = hover(); if (e) this.castBoil(e); }
    else if (k === 'f') this.castPuppet();
    else if (k === 'g') this.castLeech(this.enemies.filter(e => !e.dead));
    else if (k === 'h') this.castSmite(this.spotAt(P.x, P.y));
  }

  // a kill that the wager contract asked for: count it and say so over the body
}
