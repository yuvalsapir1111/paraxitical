// PARAXITICAL — the look of Sever: the picture itself is cut along the line, like a pane of glass. The halves slide and crack in the grade pass
// (uCut, js/sculpt/post.js); Low graphics has no such pass: there the cracks are drawn along a wider seam.
import { R } from '../render.js';
import { V, clamp, upGeo, stream, mesh, live, play, glass, setU } from './kit.js';

const nearer = (p, dz) => { const c = R.camera.position; return p.clone().addScaledVector(c.clone().sub(p), dz / Math.max(1, c.z - p.z)); };
const SPLIT = `float y = (q.y - 0.5) * 2.0, d = abs(y), n = fb(vec3(q.x * 14.0, y * 3.0, t * 2.0)), on = smoothstep(uK, uK - 0.06, q.x) * smoothstep(0.0, 0.05, q.x) * smoothstep(1.0, 0.95, q.x); a = on * (smoothstep(0.03, 0.0, d) + pow(max(0.0, 1.0 - d), 5.0) * (0.12 + 0.4 * n)); hot = on * smoothstep(0.05, 0.0, d) * 1.6;`;
// straight cracks beside the line, as in the grade pass
const CRACKS = `float y = (q.y - 0.5) * 3.4, s = q.x * 14.0, up = step(0.0, y), on = smoothstep(uK, uK - 0.06, q.x) * smoothstep(0.0, 0.08, q.x) * smoothstep(1.0, 0.92, q.x), d1 = 9.0, d2 = 9.0; vec2 g = vec2(s * 1.5 + y * mix(-1.0, 1.5, up), y * 0.8 + up * 40.0), ig = floor(g);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 cell = ig + vec2(float(i), float(j)), o = cell + vec2(hh(vec3(cell, 1.3)), hh(vec3(cell, 7.7))) - g; float dd = dot(o, o); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
  a = smoothstep(0.045, 0.0, sqrt(d2) - sqrt(d1)) * smoothstep(1.6, 0.1, abs(y)) * on * 0.8; hot = a * 0.5;`;
let last = 0; // two cuts one after the other: only the newer one moves the picture
export function split(a, b) {
  const mine = ++last;
  const near = nearer(a, .7), far = nearer(b, .7), d = far.clone().sub(near), L = d.length(), dir = d.clone().normalize(), f = dir.x < 0 ? -1 : 1, seam = mesh(upGeo, stream(SPLIT), 7), len = L + 9, A0 = V(), B0 = V(), T0 = .09, dur = .85, U = R.composer?.grade?.uniforms;
  seam.position.copy(near).lerp(far, .5); seam.rotation.z = Math.atan2(d.y * f, d.x * f) + (f < 0 ? Math.PI : 0); seam.scale.set(len, U ? .95 : 1.7, 1);
  const e = play(seam, dur, (k, t) => { const u = clamp(t / T0), hold = t < .26 ? 1 : (1 - clamp((t - .26) / .34)) ** 2; setU(seam, { uK: u * 1.08, uT: t, uA: (1 - clamp((t - .1) / (dur - .1))) ** 1.6 });
    if (U && mine === last) { A0.copy(near).project(R.camera); B0.copy(far).project(R.camera); U.uCut.value.set(A0.x * .5 + .5, A0.y * .5 + .5, B0.x * .5 + .5, B0.y * .5 + .5); U.uCutK.value = t >= dur - .03 ? 0 : clamp(t / .05) * hold; U.uCutL.value = u; U.uAsp.value = R.camera.aspect; } });
  const off = e.off; e.off = () => { off(); if (U) U.uCutK.value = 0; }; // (the fight is cleared away in the middle of it: the picture is whole again)
  if (!U) { const pane = mesh(upGeo, stream(CRACKS), 7); pane.position.copy(seam.position); pane.rotation.z = seam.rotation.z; pane.scale.set(len, 3.4, 1); play(pane, .6, (k, t) => setU(pane, { uK: clamp(t / T0) * 1.08, uA: (1 - k) ** 1.4 })); }
  for (let i = 0; i < 6; i++) { const p = near.clone().lerp(far, (i + .5) / 6); live(null, (dt, t) => { if (t < T0 * (i + .5) / 6) return; glass(p, 7, 4.2, .26, 1.4, .75); return false; }); }
}
// the third level: the cut hangs in the air and goes on cutting for a moment
export function burning(a, b, secs) {
  const at = nearer(a, .5), d = nearer(b, .5).sub(at), m = mesh(upGeo, stream(SPLIT), 6), len = 60; m.position.copy(at).addScaledVector(d, .5); m.rotation.z = Math.atan2(d.y, d.x); m.scale.set(len, .5, 1); setU(m, { uK: 1.1 });
  live(m, (dt, t) => { setU(m, { uT: t * 2, uA: clamp(t / .1) * clamp((secs - t) / .35) * (.55 + .2 * Math.sin(t * 31)) }); return t < secs; });
}

export const parts = { geos: [], mats: (low) => [stream(SPLIT), ...(low ? [stream(CRACKS)] : [])] };
