// PARAXITICAL — the look of Ground: a church bell falls on the foe's head, rings once and is gone; the rings of the blow run over the floor.
// It never closes round the foe, so it fits a Brute as well as a Ghoul.
import * as THREE from 'three';
import { sprite, dustFx } from '../fx.js';
import { V, clamp, TAU, out3, lazy, G, G2, TX, lit, upGeo, floorMark, stream, ghost, mesh, live, play, glass, merge, setU, stripOf } from './kit.js';

const bellGeo = lazy(() => { const P = [[.0, 2.62], [.3, 2.6], [.5, 2.5], [.6, 2.34], [.64, 2.1], [.67, 1.8], [.72, 1.4], [.79, 1.0], [.9, .62], [1.04, .34], [1.17, .16], [1.24, .05], [1.22, 0], [1.13, .02]].map(([x, y]) => new THREE.Vector2(x, y));
  const band = (r, y, t = .035) => new THREE.TorusGeometry(r, t, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0), loop = (a) => new THREE.TorusGeometry(.2, .055, 6, 18).rotateY(a).translate(0, 2.78, 0);
  return merge([new THREE.LatheGeometry(P, 44), band(.655, 2.0), band(.68, 1.88, .022), band(.9, .64), band(.95, .54, .022), band(1.2, .1, .05), loop(0), loop(Math.PI / 2)]); });
const beltGeo = lazy(() => new THREE.CylinderGeometry(.74, .87, .52, 44, 1, true).translate(0, 1.06, 0));
const TAIL = `float x = abs(q.x - 0.5) * 2.0; a = smoothstep(1.0, 0.0, x) * q.y * 0.6; a *= smoothstep(0.0, 0.2, q.y); a *= 1.0 - q.y * 0.4; hot = smoothstep(0.5, 0.0, x) * 0.4;`;
export function bellDrop(e, n = 0) {
  const S = e.scale || 1, sc = (.56 + Math.min(4, n) * .035) * Math.max(1, S), g = new THREE.Group(), tip = new THREE.Group(), side = n % 2 ? 1 : -1, FALL = .1, GO = .16, DUR = .62;
  const body = mesh(bellGeo(), ghost('bell', 2.1, { clear: .82 }), 7), in_ = mesh(bellGeo(), ghost('bell', 2.1, { clear: .6, side: THREE.BackSide }), 6), belt = mesh(beltGeo(), lit(stripOf(), G2, 1.4), 8), tail = mesh(upGeo, stream(TAIL), 5);
  tip.add(in_, body, belt); g.add(tip, tail); g.scale.setScalar(sc); let hit = -1, y1 = 0, motes = 0; const at = V(); let lies = false;
  // the top of the head as it is now: standing, bent or lying on the floor
  const top = () => { const b = e.body, h = b.head; if (h && b.attached?.head !== false && !e.dead) { h.getWorldPosition(at); at.y += .3 * S; } else at.set(e.pos.x, e.center.y + .15, e.pos.z); const d = at.x - e.pos.x; lies = Math.abs(d) > .8; if (lies) at.x = e.pos.x + clamp(d / 2, -.95, .95); return at; }; // thrown flat: over the middle of the body
  live(g, (dt, t) => {
    if (hit < 0) { const p = top(), u = clamp(t / FALL); y1 = p.y - .16 * sc; g.position.set(p.x, y1 + 6 * (1 - u * u), p.z + .12); tip.rotation.z = side * .12 * (1 - u); tail.scale.set(1.5, 4.5, 1); tail.position.y = 4.4; setU(tail, { uA: u });
      if (u >= 1) { hit = t; const x = p.x, z = p.z, foot = lies ? V(x, 0, e.pos.z) : e.pos; for (let i = 0; i < 2; i++) { const c = floorMark(TX.ring(), foot, 1, i ? G : 0xffe2a0, 1.8 - i * .4), w = i * .09, d = .62; play(c, d + w, (q, s) => { const u = clamp((s - w) / d); c.visible = s >= w; c.scale.setScalar((1.6 + (4.6 + n * .5 - i) * out3(u)) * Math.max(1, S * .9)); c.rotation.y = u * .5 * (i ? -1 : 1); c.material.opacity = (1 - u) ** 1.2; }); } // the rings of the blow run over the floor, from his feet
        const c = floorMark(TX.crack(), foot, (3 + n * .3) * S, G, 1.5); c.rotation.y = Math.random() * 6; play(c, .8, (q) => { c.material.opacity = (1 - q) ** 1.6; }); dustFx(foot, 6, 1.7, 0x5c5648); sprite('flareStar', V(x, y1 + .1, z + .7), { size: 2.6, color: 0xfff0c8, life: .18, grow: .4, fadeIn: .01 }); }
      return; }
    const w = t - hit, k = clamp((w - GO) / (DUR - GO)), sq = Math.exp(-w * 11) * Math.cos(w * 46); tail.visible = false; tip.scale.set(1 + sq * .2, 1 - sq * .3, 1 + sq * .2); tip.rotation.z = Math.sin(w * 26) * .13 * Math.exp(-w * 4) + side * k * .16; g.position.y = y1 + k * .35;
    for (const m of [body, in_]) setU(m, { uD: k * 1.05, uT: t, uHot: Math.max(0, 1 - w * 4) * .8 }); belt.material.opacity = (1 - k) ** 2; belt.rotation.y = t * 2;
    // it comes apart into sparks of bronze and green that drift up
    while (motes < 34 * clamp(w / .5)) { motes++; const a = Math.random() * TAU, h = Math.random() * 2.4, r = (1.2 - h * .3) * sc; sprite('glow', V(g.position.x + Math.cos(a) * r, g.position.y + h * sc, g.position.z + .3), { size: .1 + Math.random() * .13, color: motes % 3 ? G : 0xffc45a, life: .5 + Math.random() * .5, grow: -.5, vel: V(Math.cos(a) * 1.4, 1 + Math.random() * 1.8, 0), drag: 1.5, fadeIn: .02 }); }
    if (!g.broke && w > GO) { g.broke = 1; glass(V(g.position.x, g.position.y + 1.1 * sc, g.position.z + .3), 16, 3.4, .22, 1.6, .7, [0xffc45a, 0xd9a03c, 0x9dffb0, 0x2fae5c]); }
    return k < 1;
  });
}

export const parts = { geos: [bellGeo, beltGeo], mats: () => [stream(TAIL), ghost('bell', 1, { side: THREE.BackSide })] };
