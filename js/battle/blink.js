// PARAXITICAL — Battle, Blink: the body stands somewhere else at once, and its shadow stays behind for a moment.
// The foes nearer to the shadow than to the body go for the shadow; the others see the body, wherever it landed. A Great One is not fooled.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import * as THREE from 'three';
import { R, addShake } from '../engine/render.js';
import { blinkFx, blinkTickFx, blinkHitFx, blinkBurstFx, blinkFadeFx } from '../engine/fx.js';
import { BLINK } from '../game/data.js';
import { SFX, sfxAt } from '../engine/audio.js';
import { BONES_GLSL } from '../sculpt/fuse.js';
import { V, clamp, ARENA, LANE, flat } from './parts.js';
import { dropStreak } from './motion.js';

export class BattleBlink {
  // `at`: the tip of the V, on the line of the fight
  castBlink(at) {
    const h = this.host;
    if (!this.has('blink') || h.dead || this.result || !this.ready('blink')) return;
    this.startCd('blink');
    const from = h.pos.clone(), tier = this.spellTier('blink') || 1;
    this.endDecoy();
    this.decoy = { pos: from, t: 0, dur: BLINK.secs[tier - 1], tier, hit: 0, skins: shadowOf(h.body), get center() { return V(from.x, from.y + 1.05, from.z); } };
    // the body: whatever it was doing, and whatever dragged it, is left behind
    h.pos.x = this.blinkSpot(at.x); h.pos.y = 0;
    h.attackT = -1; h.hitDone = false; h.target = h.aim = h.chase = h.pull = null; h.slide = h.slideV = 0;
    if (h.body.motion) h.body.motion.x = null; // (it didn't run there: no lean, and no streak of its blade across the field)
    dropStreak(h.body);
    h.look(from.x - h.pos.x, 0); h.sync();
    this.castFlourish(h.center);
    blinkFx(from, h.pos);
    sfxAt(h.pos.x, R.camX || 0); SFX.blink();
    addShake(0.15);
    this.game.ui.tutorialDone('blink');
  }
  // inside the field, and never so near that the shadow would stand in the body
  blinkSpot(x) {
    const h = this.host.pos, end = ARENA - 0.6; x = clamp(x, -end, end);
    if (Math.abs(x - h.x) >= BLINK.least) return x;
    const s = Math.sign(x - h.x) || this.host.facing || 1, to = h.x + s * BLINK.least;
    return Math.abs(to) <= end ? to : h.x - s * BLINK.least;
  }

  // whom this foe goes for: asked every frame, so a body that comes back is noticed again
  fooled(e) {
    const D = this.decoy;
    return !!D && !e.boss && !e.dead && !(e.ally > 0) && flat(e.pos, D.pos) < flat(e.pos, this.host.pos);
  }
  // a foe's blow goes through the shadow: it only stirs
  hitDecoy(e) {
    const D = this.decoy; if (!D) return;
    D.hit = 1; blinkHitFx(D.center.setZ(D.pos.z + 0.4), Math.sign(D.pos.x - e.pos.x) || 1); SFX.swing?.(1.3);
  }
  updateDecoy(dt) {
    const D = this.decoy; if (!D) return;
    D.t += dt; D.hit = Math.max(0, D.hit - dt * 5);
    if (this.host.dead) return this.endDecoy();
    if (D.t >= D.dur) return this.endDecoy(true);
    const a = Math.min(1, D.t / 0.12) * Math.min(1, (D.dur - D.t) / 0.25), swell = D.tier >= 3 ? clamp(1 - (D.dur - D.t) / 0.45, 0, 1) : 0; // (one that will burst grows hot first)
    for (const m of D.skins) { const u = m.material.uniforms; u.uA.value = swell ? 1 : a; u.uT.value = D.t; u.uHit.value = Math.max(D.hit * 0.5, swell); }
    blinkTickFx(D.pos, !D.skins.length);
  }
  endDecoy(done = false) {
    const D = this.decoy; if (!D) return; this.decoy = null;
    for (const m of D.skins) { m.removeFromParent(); m.material.dispose(); }
    if (!done) return;
    if (D.tier < 3) return blinkFadeFx(D.pos);
    // the third level: the shadow bursts
    this.squash(D.pos.x, BLINK.reach); blinkBurstFx(D.pos, BLINK.reach); sfxAt(D.pos.x, R.camX || 0); SFX.blinkBurst(); addShake(0.3);
    for (const e of [...this.enemies]) {
      if (e.dead || e.grabbed || e.ally > 0 || e.pos.y > 3 || flat(e.pos, D.pos) > BLINK.reach * (e.boss ? 1.4 : 1)) continue;
      this.damage(e, BLINK.burst * this.spellMul(), { cause: 'blink', dir: V((Math.sign(e.pos.x - D.pos.x) || 1) * 0.6, 0.6, 0), source: 'spell' });
    }
  }
}

// ---------- the shadow ----------
// the body's own mesh (js/sculpt/fuse.js) with its joints as they stood at that moment, drawn as green light
function shadowMat(bones) {
  return new THREE.ShaderMaterial({
    transparent: true, vertexColors: true, uniforms: { uB: { value: bones }, uA: { value: 0 }, uT: { value: 0 }, uHit: { value: 0 } },
    vertexShader: BONES_GLSL + `
      varying vec3 vN, vV; varying float vL, vY;
      void main() { vec3 p = boneP(position); vec4 mv = viewMatrix * vec4(p, 1.0); vN = mat3(viewMatrix) * boneN(normal); vV = -mv.xyz; vL = dot(color.rgb, vec3(0.3, 0.59, 0.11)); vY = p.y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `
      uniform float uA, uT, uHit; varying vec3 vN, vV; varying float vL, vY;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0), wave = 0.86 + 0.14 * sin(vY * 24.0 - uT * 11.0);
        vec3 c = (vec3(0.02, 0.13, 0.055) + vec3(0.10, 0.62, 0.26) * vL + vec3(0.22, 0.85, 0.42) * rim) * wave + vec3(0.55, 1.0, 0.68) * uHit * (0.35 + rim);
        gl_FragColor = vec4(c, uA * (0.72 + 0.28 * rim) * smoothstep(-0.1, 0.55, vY));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
function shadowOf(body) {
  return (body.fused || []).filter(f => f.parent).map(f => {
    const m = new THREE.Mesh(f.geometry, shadowMat(new Float32Array(f.uB.value)));
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 3; m.raycast = () => {};
    R.fx.add(m); return m;
  });
}
export const shadowSample = (geo) => new THREE.Mesh(geo, shadowMat(new Float32Array(288))); // (js/engine/warm.js builds its program ahead of time)
