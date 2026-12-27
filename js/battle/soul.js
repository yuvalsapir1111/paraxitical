// PARAXITICAL — the piece of the Lord's soul that each of his three traitor children carries: a worm, deep in the chest. Only the opening film
// shows it there (tools/film/sons). In the game nothing of it is seen on them, from the moment they walk in until they are dead: then the host
// cuts it out and the Lord takes it (js/battle/harvest.js). Where that scene cannot play (the classic look) it tears itself out and flies up:
// tearOut. js/ui/story.js shows it come home. Only those three have it, and not their shades.
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { ring, sprite, timed } from '../engine/fx.js';
import { glow } from '../engine/textures.js';
import { SFX } from '../engine/audio.js';
import { WormBody } from '../tutorial/wormbody.js';
import { LOOK25 } from '../sculpt/flag.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), GREEN = 0x3fe06c;
// the middle of the chest: how far up from the waist to the head; how far out of it the skin is, and how big the worm is, in the body's own units
const CHEST = { motherHooks: { y: 0.52, f: 0.3, s: 0.27 }, choirColossus: { y: 0.45, f: 0.46, s: 0.33 }, bellAbbot: { y: 0.42, f: 0.42, s: 0.28 } };
export const chestOf = (id, body) => { const C = CHEST[id]; return V().copy(body.head.position).multiplyScalar(C?.y ?? 0.5).setZ(C?.f ?? 0.3); }; // (in the torso's own space)

// the worm, curled up on the floor (seen from above it is a ring with a head)
function curledWorm() {
  const path = []; let a = Math.PI / 2; for (let i = 0; i < 60; i++) { const r = 0.62 - 0.42 * i / 59; path.push(V(Math.cos(a) * r, 0.18, Math.sin(a) * r)); a += 0.05 / r; }
  const w = { g: new THREE.Group(), length: 2.8, eaten: 0, t: 0, speed: 0, path }, B = new WormBody(w); B.slime.removeFromParent(); B.layout(0); // (it leaves no trail)
  return { w, B, g: w.g };
}

// e: one of the three, dead. The worm comes out of its chest, hangs over the body for a moment, and then it is gone, up to the Lord
export function tearOut(e) {
  const C = CHEST[e.boss?.id], T = e.body.torso; if (!C || !T) return;
  T.updateWorldMatrix(true, false); const at = T.localToWorld(chestOf(e.boss.id, e.body)), s = C.s * T.getWorldScale(V()).x, g = new THREE.Group(), c = LOOK25 ? curledWorm() : null;
  if (c) { c.g.rotation.x = Math.PI / 2; c.g.traverse(o => { o.castShadow = false; }); g.add(c.g); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: GREEN, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, opacity: R.composer ? 0.35 : 0.6 })); halo.scale.setScalar(3); halo.position.z = 0.1; g.add(halo);
  g.position.copy(at); g.scale.setScalar(s); ring(at, GREEN, 7, 0.7, false); SFX.squelch?.(1); SFX.whisper?.(); let puff = 0;
  timed(g, 2.6, ({ obj: o, t }, dt) => {
    const up = Math.max(0, t - 1); o.position.set(at.x + Math.sin(t * 5) * 0.12, at.y + 1.1 * (1 - Math.exp(-t * 3)) + 9 * up * up, at.z + 1.2); o.scale.setScalar(s * (1.5 - 0.35 * Math.min(1, up)));
    if (c) { c.w.t = t; c.B.ph = t * 2.4; c.B.layout(0); c.g.rotation.z = Math.sin(t * 0.6) * 0.4; }
    if (up > 0 && (puff -= dt) <= 0) { puff = 0.03; sprite('glow', o.position, { size: 1.4, color: GREEN, life: 0.5, grow: -0.5, opacity: 0.5, fadeIn: 0.01 }); }
    if (t >= 2.6) { g.removeFromParent(); halo.material.dispose(); c?.B.remove(); }
  });
}
