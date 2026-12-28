// The pictures of the three traitors for the game's own scene (js/ui/story.js threeScene): the film's last big shot (js/film/sons.js, 'three')
// taken apart into layers, so that the game can set them up for a window of any shape and make them move.
//   sky(mood, t)     the Eye and the storm round it, nothing in front       lit(i)  one of the three, as the lights of the shot see it, on nothing
//   glow(i)          the same one, lit only by the worm of the soul curled up in its chest (laid over it with `screen`)
import { setup, place, SHOTS, S, R, THREE, V, chestAt } from './sons.js';
const three = SHOTS.find(s => s.id === 'three'), HAL = (i, b) => { let f = 1, r = 0; i++; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
let pit, W, H;
export async function ready() { await setup(); pit = S.stages.pit; const c = R.renderer.domElement; W = c.width; H = c.height; place(three.a + 2.5); return [W, H]; }
const grab = (type = 'image/png', q) => R.renderer.domElement.toDataURL(type, q);
function draw(cam, N, set) { // the mean of N looks, each a part of a pixel aside
  const A = S.acc, P = cam.projectionMatrix.clone(); A.N = N; if (S.grade) { S.grade.uniforms.uImpact.value = S.grade.uniforms.uHurt.value = 0; S.grade.uniforms.uTime.value = 0; }
  A.at = (i, n) => { set?.(i, n); cam.projectionMatrix.copy(P); if (n > 1) { cam.projectionMatrix.elements[8] += (HAL(i, 2) - 0.5) * 2 / W; cam.projectionMatrix.elements[9] += (HAL(i, 3) - 0.5) * 2 / H; } cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
  R.composer.render(); cam.projectionMatrix.copy(P); cam.projectionMatrixInverse.copy(P).invert();
}
const only = (...keep) => { for (const o of pit.g.children) { o.userData.was ??= o.visible; o.visible = keep.includes(o); } };
export function sky({ pain = 0.85, open = 0.82, t = 0, look = [0, -0.5], pup = 0.03, up = 0.36, wide = 118, show = 0.9, bolt = 0 } = {}) {
  place(three.a + 2.5); only(pit.eye); const u = pit.eye.u, c = R.camera; u.uT.value = 30 + t; u.uP.value = pain; u.uO.value = open; u.uL.value.set(...look); u.uPup.value = pup; u.uShow.value = show; u.uSq.value = 0; u.uBolt.value = bolt; /* (no lightning in the game's tutorial: December 28, Ofek) */
  c.aspect = W / H; const d = 70, h = wide * H / W; pit.eye.position.set(0, 0, 0); c.position.set(0, (up - 0.5) * h, d); c.rotation.set(0, 0, 0); c.fov = 2 * Math.atan(h / 2 / d) * 180 / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  draw(c, 4); return grab();
}
const TALL = 7.6; // world units in the picture of one: the same for all three, so that they keep their sizes
function frame(b) { const c = R.camera; c.aspect = W / H; const d = 13, h = TALL; c.position.set(b.root.position.x, 1.1, d + b.root.position.z); c.rotation.set(0, 0, 0); c.fov = 2 * Math.atan(h / 2 / d) * 180 / Math.PI; c.updateProjectionMatrix(); const e = c.projectionMatrix.elements; e[9] = 2 * (h / 2 - 1.22) / h; /* (its feet at the lower edge, without looking up at it) */ c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true); return c; }
function alone(i, yaw = null) { place(three.a + 2.5); const b = pit.three[i]; b.root.position.z = 0; if (yaw != null) b.yaw.rotation.y = yaw; pit.three.forEach(o => { o.root.visible = o === b; }); only(b.root); b.root.visible = true; R.scene.updateMatrixWorld(true); return b; }
export function lit(i, o = {}) {
  const b = alone(i, o.yaw), k = R.keyLight, x = b.root.position.x; k.color.set(o.key || 0xffb48a); k.position.set(x - 5, 8, 12); k.target.position.set(x, 2.6, 0); k.intensity = o.k ?? 3.2; k.target.updateMatrixWorld(); R.hemi.color.set(0x9a7468); R.hemi.groundColor.set(0x3a2018); R.hemi.intensity = o.h ?? 1.25; R.moonLight.color.set(0xff5a2a); R.moonLight.position.set(x + 5, 9, -10); R.moonLight.intensity = o.m ?? 7;
  pit.back.visible = true; pit.back.position.set(x, 5, -5); pit.back.intensity = 60; pit.back.color.set(0xff3a18); R.scene.updateMatrixWorld(true);
  const c = frame(b); draw(c, 6); const pic = grab();
  // its outline: the same view once on black and once on white
  const gl = R.renderer, bg = R.scene.background, cut = []; const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = W; cv.height = H; const sum = new Float32Array(W * H); const P = c.projectionMatrix.clone(), M = 8, tm = gl.toneMapping; gl.toneMapping = THREE.NoToneMapping;
  for (let n = 0; n < M; n++) { const one = []; c.projectionMatrix.copy(P); c.projectionMatrix.elements[8] += (HAL(n, 2) - 0.5) * 2 / W; c.projectionMatrix.elements[9] += (HAL(n, 3) - 0.5) * 2 / H; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    for (const col of [0x000000, 0xffffff]) { R.scene.background = new THREE.Color(col); gl.setRenderTarget(null); gl.clear(); gl.render(R.scene, c); g.drawImage(gl.domElement, 0, 0); one.push(g.getImageData(0, 0, W, H).data); }
    for (let p = 0; p < W * H; p++) sum[p] += 1 - Math.max(0, one[1][p * 4 + 2] - one[0][p * 4 + 2]) / 255; }
  R.scene.background = bg; gl.toneMapping = tm; c.projectionMatrix.copy(P);
  return new Promise(ok => { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, W, H); for (let p = 0; p < W * H; p++) { const a = Math.max(0, Math.min(1, sum[p] / M)); D.data[p * 4 + 3] = a < 0.02 ? 0 : 255 * a; } g.putImageData(D, 0, 0); const at = chestAt(b), v = at.clone().project(c); ok({ url: cv.toDataURL('image/png'), chest: [(v.x + 1) * 50, (1 - v.y) * 50] }); }; im.src = pic; });
}
export function glow(i, o = {}) {
  const b = alone(i, o.yaw), at = chestAt(b), L = R.spellLight, w = pit.worm; for (const l of [R.keyLight, R.hemi, R.moonLight, R.fill, R.edge]) l.intensity = 0; pit.back.intensity = 0; pit.near.intensity = 0;
  L.color.set(0x5dff86); L.distance = 9; L.decay = 1.5; L.intensity = o.k ?? 9; L.position.copy(at).add(V(0, 0.05, o.f ?? 0.75)); 
  const c = frame(b); draw(c, 6); const v = at.clone().project(c); return { url: grab(), chest: [(v.x + 1) * 50, (1 - v.y) * 50] };
}
export { S, R, THREE };
