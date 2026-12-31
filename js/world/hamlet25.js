// PARAXITICAL, The Cursed Reliquary: the hamlet between fights. Its buildings are one Blender set (tools/blender/hamlet.py);
// this holds what the game needs on top: where each place is (to click), its hover glow, smoke, the well's green breath,
// the Lord's eye in the clouds, and the gold flash when there is experience to spend.
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { glow } from '../engine/textures.js';
import { claimGlows } from '../engine/swarm.js';
import { lordEyeMesh, LORD_LIGHT } from './set25.js';

// id: [x, z, [min, max] of the clickable box, where the label hangs]. The buildings stand on the same spots in hamlet.py
const PLACES = {
  tower: [-13.5, -19, [[-3, 7, -2], [3, 25, 2]], [0, 23, 2]],
  leave: [-15.2, 3.4, [[-2.2, 0, -1.6], [2.4, 4.4, 1.6]], [0, 3.8, 0.5]],
  missions: [-11.6, 1.6, [[-2.2, 0, -0.8], [2.2, 4.8, 0.8]], [0.5, 6.2, 0.5]],
  apothecary: [-6.6, -3.2, [[-3, 0, -2.4], [3.4, 9, 2.6]], [0, 9.6, 1]],
  worm: [0.5, -15, [[-7, 0, -6], [7, 22, 8]], [0, 15.5, 6]],
  weaponsmith: [5.6, -1.8, [[-3.2, 0, -2.4], [3.2, 9, 2.8]], [-0.9, 5.2, 2]],
  armourer: [11.2, -3.2, [[-3.2, 0, -2.4], [3.2, 7.4, 3]], [0.9, 8.2, 1.5]],
};
const spr = (o, add = true) => new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), transparent: true, depthWrite: false, fog: false, ...(add ? { blending: THREE.AdditiveBlending } : {}), ...o }));

// a shop built up twice stands taller, and its name makes room: [to the side, up]
const TALLER = { armourer: [0, 2.6], weaponsmith: [-1.5, 0] };
export const raiseLabel = (places, levels) => { for (const [id, [dx, dy]] of Object.entries(TALLER)) if (places?.[id]) places[id].label = levels?.[id] > 1 ? [PLACES[id][3][0] + dx, PLACES[id][3][1] + dy, PLACES[id][3][2]] : PLACES[id][3]; };
// The Lord gets stronger with every great one that dies (December 31, Yuval): at first his Eye is half shut and dim, then open, and after the second it
// is wide open and larger, and its green light lies on the clouds and the roofs. sky: the colour the painted sky is seen through (0x9a9a9a: as painted)
const POWER = [{ open: 0.4, show: 0.72, pow: 0, size: 0.92, halo: 0, sky: [0.604, 0.604, 0.604], lit: 0 }, { open: 1, show: 1, pow: 0.15, size: 1, halo: 0.06, sky: [0.575, 0.635, 0.58], lit: 0.16 }, { open: 1.22, show: 1, pow: 1, size: 1.3, halo: 0.21, sky: [0.5, 0.72, 0.53], lit: 0.7 }];
// dead: how many great ones are. from: how many were when the player last looked up; then the Eye shuts for a moment and opens to its new size as
// soon as `seen()` says that the player is looking, and `opens()` is called
export function townEye(eye, dead, from = dead, seen = () => true, opens = null) {
  const cap = (n) => POWER[Math.max(0, Math.min(POWER.length - 1, n))], A = cap(from), B = cap(dead), mix = (a, b, k) => a + (b - a) * k, sky = new THREE.Color();
  const halo = spr({ color: 0x3dff70, opacity: 0 }); halo.position.set(eye.position.x, eye.position.y - 1, eye.position.z + 4); halo.renderOrder = -1; R.world.add(halo);
  const own = eye.own = { open: 1, show: 1, pow: 0 }; let t = from === dead ? 9 : -0.7;
  const set = (k, lid) => {
    own.open = mix(A.open, B.open, k) * lid; own.show = mix(A.show, B.show, k); own.pow = mix(A.pow, B.pow, k); eye.scale.setScalar(mix(A.size, B.size, k)); LORD_LIGHT.value = mix(A.lit, B.lit, k);
    const h = mix(A.halo, B.halo, k); halo.visible = h > 0.01; halo.material.opacity = h; halo.scale.set(80 * eye.scale.x, 48 * eye.scale.x, 1); // (in front of the painted sky, which curves toward the camera at both ends and would cut it)
    sky.setRGB(...A.sky.map((a, i) => mix(a, B.sky[i], k)), THREE.SRGBColorSpace);
  };
  set(t > 2 ? 1 : 0, 1);
  R.animated.push((_, dt) => {
    if (t < 2) { if (t > -0.7 || seen()) { const was = t; t += Math.min(dt, 0.05); if (was < 0 && t >= 0) opens?.(); } // (once it has begun it goes on)
      const q = Math.max(0, t - 0.28) / 1.7, k = t < 0.28 ? 0 : 1 - Math.pow(1 - Math.min(1, q), 3); set(k, t < 0 ? 1 : t < 0.28 ? 1 - 0.95 * t / 0.28 : 0.05 + 0.95 * Math.min(1, k * 1.15) + 0.1 * Math.sin(Math.PI * Math.min(1, q))); }
    const s = R.world.children.find(o => o.name === 'sky'); if (s) s.material.color.copy(sky); // (the painting may still be on its way)
  });
}
export function hamletPlaces() {
  const W = R.world, places = {};
  for (const [id, [x, z, hit, label]] of Object.entries(PLACES)) { const g = new THREE.Group(); g.position.set(x, 0, z); W.add(g); places[id] = { g, hit, label, on: 0 }; }
  // the Lord looks down through the clouds over the cathedral
  const eye = lordEyeMesh(26, 14, 0); eye.position.set(1, 29, -48); eye.name = 'lord'; W.add(eye);
  // chimney smoke, and the well breathing
  const puffs = (g, x, y, z, color, n, rise, size, add) => {
    const s = Array.from({ length: n }, () => { const p = spr({ color, opacity: 0 }, add); g.add(p); return p; });
    R.animated.push((t) => s.forEach((p, i) => { const k = (t * 0.12 * (add ? 1.8 : 1) + i / n) % 1; p.position.set(x + Math.sin(k * 5 + i) * 0.5 + (add ? 0 : k * 2.5), y + k * rise, z); const q = size * (0.5 + k * 1.4); p.scale.set(q, q * 1.2, 1); p.material.opacity = (add ? 0.4 : 0.22) * Math.sin(k * Math.PI); }));
  };
  puffs(places.weaponsmith.g, -0.2, 9, -1.2, 0x6a6a70, 7, 9, 2.6, false); puffs(places.apothecary.g, -1.7, 10.4, -0.8, 0x6a6a70, 6, 8, 2.2, false);
  puffs(places.leave.g, 0, 1.2, 0.2, 0x5fff7a, 7, 3, 1.5, true);
  // hover: candlelight gathers behind the place
  for (const P of Object.values(places)) {
    const [mn, mx] = P.hit; P.glow = spr({ color: 0xffb765, opacity: 0 });
    P.glow.position.set((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2] - 0.5); P.glow.scale.set((mx[0] - mn[0]) * 1.8, (mx[1] - mn[1]) * 1.4, 1); P.g.add(P.glow);
  }
  R.animated.push((t, dt) => { for (const P of Object.values(places)) { P.on += ((P.hot ? 1 : 0) - P.on) * Math.min(1, dt * 8); P.glow.material.opacity = P.on * 0.45; } });
  // XP to spend: gold light bursts behind the Cathedral and out of its rose window. One flash every 1.5 s, quick up and
  // slow down, well under the three a second that can harm a photosensitive player
  const C = places.worm, gold = (y, z, w, h) => { const s = spr({ color: 0xffd27a, opacity: 0 }); s.position.set(0, y, z); s.scale.set(w, h, 1); C.g.add(s); return s; };
  const back = gold(12, -6.5, 34, 38), rose = gold(9.4, 7.4, 19, 19); let c = 0;
  R.animated.push((t, dt) => {
    if (!C.flash && !c) return;
    c += dt / 1.5; if (c >= 1) c = C.flash ? c % 1 : 0; // the last flash fades out instead of being cut
    const k = c < 0.12 ? c / 0.12 : Math.pow(1 - (c - 0.12) / 0.88, 2);
    back.material.opacity = c ? k : 0; rose.material.opacity = c ? k : 0;
  });
  claimGlows(W);
  return places;
}
