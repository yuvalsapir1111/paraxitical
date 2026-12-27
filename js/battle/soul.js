// PARAXITICAL — the piece of the Lord's soul that each of his three traitor children carries: a worm, curled up and glowing on the chest, as the
// opening film shows it (tools/film/sons). It is seen only while its bearer walks in: at the roar it digs itself into the body (dig), and nothing
// of it shows for the whole fight. When the real one dies the host cuts it out and the Lord takes it (js/battle/harvest.js; in the classic look it
// tears itself out and flies up); js/ui/story.js shows it come home. Only those three have it, and not their shades.
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { blood, ring, sprite, timed } from '../engine/fx.js';
import { glow } from '../engine/textures.js';
import { SFX } from '../engine/audio.js';
import { WormBody } from '../tutorial/wormbody.js';
import { LOOK25 } from '../sculpt/flag.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), GREEN = 0x3fe06c;
// the middle of the chest: how far up from the waist to the head; how far out of it the worm lies, and how big it is, in the body's own units
const CHEST = { motherHooks: { y: 0.52, f: 0.3, s: 0.27 }, choirColossus: { y: 0.45, f: 0.46, s: 0.33 }, bellAbbot: { y: 0.42, f: 0.42, s: 0.28 } };
const _c = V(), _d = V(), _w = V(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), AHEAD = V(0, 0, 1);
export const chestOf = (id, body) => { const C = CHEST[id]; return V().copy(body.head.position).multiplyScalar(C?.y ?? 0.5).setZ(C?.f ?? 0.3); }; // (in the torso's own space)
export const beat = (t) => { const k = (t * 1.15) % 1; return Math.exp(-k * 9) + 0.7 * Math.exp(-Math.max(0, k - 0.24) * 11) * (k > 0.24 ? 1 : 0); }; // lub-dub

// the worm, curled up on the floor (seen from above it is a ring with a head)
export function curledWorm() {
  const path = []; let a = Math.PI / 2; for (let i = 0; i < 60; i++) { const r = 0.62 - 0.42 * i / 59; path.push(V(Math.cos(a) * r, 0.18, Math.sin(a) * r)); a += 0.05 / r; }
  const w = { g: new THREE.Group(), length: 2.8, eaten: 0, t: 0, speed: 0, path }, B = new WormBody(w); B.slime.removeFromParent(); B.layout(0); // (it leaves no trail)
  return { w, B, g: w.g };
}

class Soul {
  constructor(e) {
    const C = this.at = CHEST[e.boss.id], g = this.g = new THREE.Group(); this.e = e; this.t = Math.random(); this.in = 0; this.wait = -1; // (in: how far it has dug into the body, 0..1; wait: seconds until it starts, -1 = not told to)
    if (LOOK25) { this.c = curledWorm(); this.c.g.rotation.x = Math.PI / 2; this.c.g.traverse(o => { o.castShadow = false; }); g.add(this.c.g); }
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: GREEN, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.halo.position.z = 0.1; g.add(this.halo);
    e.body.torso.add(g); this.tick(0);
  }
  // into the body, after a moment, or at once
  dig(now = false) { if (now) { this.in = 1; this.g.visible = false; } else if (this.wait < 0) this.wait = 0.3; }
  digs(dt) {
    if (this.wait > 0) { if ((this.wait -= dt) > 0) return; this.wait = 0; SFX.squelch?.(1); }
    const a = this.in; this.in = Math.min(1, a + dt / 0.75); const p = this.g.getWorldPosition(V());
    if (Math.random() < dt * 40) blood(p, 2, V(this.e.facing * 0.5, 0.5, 0.6), 2.6, 0.6);
    if (this.in >= 1) { SFX.gulp?.(); blood(p, 12, V(this.e.facing * 0.6, 0.6, 0.6), 4, 0.8); sprite('glow', p.setZ(p.z + 0.4), { size: 2.4, color: GREEN, life: 0.5, grow: -0.4, opacity: 0.7, fadeIn: 0.02 }); this.g.visible = false; }
  }
  tick(dt) {
    if (this.e && this.wait >= 0 && this.in < 1) this.digs(dt);
    if (this.in >= 1) return; // out of sight
    this.t += dt; const k = beat(this.t), g = this.g, T = this.e?.body.torso, C = this.at;
    if (T) { // on the side of the chest that the player sees, whichever way its bearer turns
      T.updateWorldMatrix(true, false); _d.set(this.e.facing * 0.55, 0.12, 0.83).normalize(); T.localToWorld(_c.copy(this.e.body.head.position).multiplyScalar(C.y)).addScaledVector(_d, C.f * (1 - this.in * this.in * 0.9) * T.getWorldScale(_w).x);
      g.position.copy(T.worldToLocal(_c)); g.quaternion.copy(T.getWorldQuaternion(_p).invert()).multiply(_q.setFromUnitVectors(AHEAD, _d)); g.scale.setScalar(C.s * (1 + 0.1 * k) * (1 - this.in * this.in * 0.6));
    }
    this.halo.scale.setScalar(2.7 + 0.5 * k); this.halo.material.opacity = (0.16 + 0.24 * k) * (R.composer ? 1 : 1.9);
    if (this.c) { this.c.w.t = this.t; this.c.B.ph = this.t * 2.4; this.c.B.layout(0); this.c.g.rotation.z = Math.sin(this.t * 0.6) * 0.4; }
  }
  // torn out of the chest: it hangs over the body for a moment, and then it is gone, up to the Lord
  free() {
    const g = this.g; this.in = 0; g.visible = true; this.tick(0); const at = g.getWorldPosition(V()), s = g.getWorldScale(V()).x; this.e = null; g.removeFromParent(); g.rotation.set(0, 0, 0); g.position.copy(at);
    this.halo.material.depthTest = false; let puff = 0;
    ring(at, GREEN, 7, 0.7, false); SFX.squelch?.(1); SFX.whisper?.();
    timed(g, 2.6, ({ obj: o, t }, dt) => {
      const up = Math.max(0, t - 1); this.t += dt; o.position.set(at.x + Math.sin(t * 5) * 0.12, at.y + 1.1 * (1 - Math.exp(-t * 3)) + 9 * up * up, at.z + 1.2);
      this.tick(0); o.scale.setScalar(s * (1.5 - 0.35 * Math.min(1, up)));
      if (up > 0 && (puff -= dt) <= 0) { puff = 0.03; sprite('glow', o.position, { size: 1.4, color: GREEN, life: 0.5, grow: -0.5, opacity: 0.5, fadeIn: 0.01 }); }
      if (t >= 2.6) this.drop();
    });
  }
  drop() { this.e = null; this.g.removeFromParent(); this.halo.material.dispose(); this.c?.B.remove(); }
}
// e: one of the three, just made (Battle.spawnBoss)
export function giveSoul(e) { if (CHEST[e.boss?.id] && e.body.torso) e.soul = new Soul(e); }
