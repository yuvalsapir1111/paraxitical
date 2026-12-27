// PARAXITICAL — portraits of hosts, photographed from their actual 3D bodies: a tintype by candlelight.
// The painted portraits stand in until the sculpted body has arrived (and are the classic look's own).
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { makeHostBody, makeBossBody } from '../battle/actors.js';
import { chestOf, curledWorm } from '../battle/soul.js';
import { ART } from '../art/art.js';
import { LOOK25 } from '../sculpt/flag.js';
import { BAKED } from '../sculpt/dress25.js';
import { WormBody } from '../tutorial/wormbody.js';
import { lordEyeMesh } from '../world/set25.js';

const cache = new Map();
let scene = null, cam = null, rt = null, canvas = null;
const W = LOOK25 ? 480 : 320, H = LOOK25 ? 600 : 400;

function setup() {
  if (scene) return;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x7f95ba, 0x57432f, 1.7));
  const key = new THREE.DirectionalLight(0xffc68c, 3.4); key.position.set(-2, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x86a8e0, 2.6); rim.position.set(3, 2, -2); scene.add(rim);
  cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 50);
  rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
}

// where the portraits are taken, to build their programs ahead of time (js/engine/warm.js)
export function portraitRoom() { setup(); return { scene, target: rt }; }

const half = THREE.DataUtils.fromHalfFloat;
// light → what the film shows (the same curve as js/sculpt/post.js)
const CURVE = new Map();
function film(h) {
  let v = CURVE.get(h);
  if (v === undefined) { const x = Math.max(0, half(h)) * 1.34, f = Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)); v = 255 * (f < 0.0031308 ? f * 12.92 : 1.055 * f ** (1 / 2.4) - 0.055); CURVE.set(h, v); }
  return v;
}

// host: candidate or possessed host; full: show more of the body, or 'face': only the head (the fight's small diamond)
export function portrait(host, world, parasite = null, full = false) {
  const artKey = 'portrait_' + host.archetype;
  const painted = ART.has(artKey) && ART.get(artKey);
  if (painted && !LOOK25) return painted;
  const key = host.name + host.look + (parasite || '') + (full || '') + Math.floor(host.age / 10);
  if (cache.has(key)) return cache.get(key);
  setup();
  const body = makeHostBody(host, world, parasite);
  if (painted && !body.sculpted) return painted;
  body.yaw.rotation.y = -0.4;
  body.animate(0.016, { mode: 'idle', facing: 1 });
  body.yaw.rotation.y = -0.45;
  // age: older hosts stoop and pale
  const r = host.age / host.lifespan;
  if (r > 0.6) { body.torso.rotation.x = 0.25 * (r - 0.6) / 0.4 + (body.o.hunch ? 0.45 : 0); body.skin.color.lerp(new THREE.Color(0xd8d4cc), (r - 0.6)); }
  scene.add(body.root);
  const s = body.scale;
  if (full === 'face') { body.root.updateMatrixWorld(true); const h = body.head.getWorldPosition(new THREE.Vector3()), y = h.y + 0.1 * s; cam.position.set(h.x + 0.1, y + 0.02, h.z + (LOOK25 ? 1.45 : 2.6)); cam.lookAt(h.x, y, h.z); }
  else if (full) { cam.position.set(0.35, 1.3 * s, 6.4); cam.lookAt(0, 1.08 * s, 0); }
  else { cam.position.set(0.25, 1.75 * s, LOOK25 ? 2.35 : 3.5); cam.lookAt(LOOK25 ? 0.03 : 0, (LOOK25 ? 1.6 : 1.55) * s, 0); }
  const url = shoot(body);
  cache.set(key, url);
  return url;
}
// how much room a body really takes as it stands. The parts of a sculpted one are placed by the graphics card (js/sculpt/fuse.js): three.js
// itself only knows them all in one heap, and a crown of hooks or a row of organ pipes would be cut off
function extents(body) {
  const f = body.fused?.[0], box = new THREE.Box3(), v = new THREE.Vector3(); if (!f) return box.setFromObject(body.root);
  const P = f.geometry.attributes.position, F = f.geometry.attributes.aFx, d = f.uB.value;
  for (let i = 0; i < P.count; i += 3) {
    const o = F.getY(i) * 12, x = P.getX(i), y = P.getY(i), z = P.getZ(i), at = (r) => d[o + r] * x + d[o + r + 1] * y + d[o + r + 2] * z + d[o + r + 3];
    box.expandByPoint(v.set(at(0), at(4), at(8)));
  }
  return box;
}
// a great one from head to foot, on nothing: the same body that walks in the fights. '' while its model is still on its way
export function bossPortrait(id, world) {
  if (LOOK25 && !BAKED.lazyReady && BAKED.lazy) return '';
  const key = 'boss_' + id; if (cache.has(key)) return cache.get(key);
  setup();
  const body = makeBossBody(id, world);
  body.animate(0.016, { mode: 'idle', facing: 1 });
  body.yaw.rotation.y = -0.45;
  scene.add(body.root); body.root.updateMatrixWorld(true);
  const box = extents(body), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const d = Math.max(s.y, s.x * H / W) * 0.52 / Math.tan(cam.fov * Math.PI / 360) + s.z / 2;
  c.y = box.min.y + d * Math.tan(cam.fov * Math.PI / 360) * 0.94; // (its feet near the lower edge, however wide it is: they all stand on one line)
  cam.position.set(c.x, c.y, c.z + d); cam.lookAt(c); cam.updateMatrixWorld();
  const at = body.torso.localToWorld(chestOf(id, body)).project(cam); CHESTS.set(id, { x: (at.x + 1) * 50, y: (1 - at.y) * 50 });
  const url = shoot(body);
  cache.set(key, url);
  return url;
}
// where the middle of its chest is in that picture, in percent of the picture's width and height (null: no picture yet)
const CHESTS = new Map();
export const chestIn = (id) => CHESTS.get(id) || null;
// the worm that each of the Lord's traitor children carries there (js/battle/soul.js), curled up, on nothing
export function soulPicture() {
  if (!LOOK25) return '';
  if (cache.has('soul')) return cache.get('soul');
  setup();
  const { g, B } = curledWorm(), h = W, cut = document.createElement('canvas'); cut.width = cut.height = 256; g.rotation.x = Math.PI / 2; g.position.y = 0.02;
  cam.position.set(0, 0, 0.92 / Math.tan(cam.fov * Math.PI / 360) / cam.aspect); cam.lookAt(0, 0, 0); scene.add(g); shoot({ root: g }, false); B.remove();
  cut.getContext('2d').drawImage(canvas, 0, (H - h) / 2, W, h, 0, 0, 256, 256);
  const url = cut.toDataURL('image/png'); cache.set('soul', url); return url;
}
// the crawling worm of the opening, from the side: one whole wave of its crawl, n pictures beside each other (a strip to step through)
export function wormStrip(n = 8) {
  if (!LOOK25) return '';
  if (cache.has('worm')) return cache.get('worm');
  setup();
  const w = { g: new THREE.Group(), length: 2.8, eaten: 0, t: 0.4, speed: 3, path: Array.from({ length: 60 }, (_, i) => new THREE.Vector3(1.4 - i * 0.05, 0.18, 0)) }, B = new WormBody(w);
  B.slime.removeFromParent(); // (it leaves no trail in a picture)
  const h = 210, sheet = document.createElement('canvas'), g = sheet.getContext('2d'); sheet.width = W * n; sheet.height = h;
  cam.position.set(0, 0.8, 9.2); cam.lookAt(0.05, 0.42, 0);
  for (let i = 0; i < n; i++) { B.layout(Math.PI * 2 / n / 10.2); w.gone = 0; scene.add(w.g); shoot({ root: w.g }, false); g.drawImage(canvas, 0, (H - h) / 2, W, h, W * i, 0, W, h); }
  B.remove();
  const url = sheet.toDataURL('image/png'); cache.set('worm', url); return url;
}
// the Lord's own Eye, the same one that opens in the sky: how far it is open, and how much it hurts (0..1)
export function eyePicture(lid = 1, pain = 0) {
  if (!LOOK25) return '';
  const key = `eye:${lid}:${pain}`; if (cache.has(key)) return cache.get(key);
  setup();
  const e = lordEyeMesh(4, 2.17, 0), h = 262, cut = document.createElement('canvas'); e.hold = { lid, pain }; e.tick(0, 0); cut.width = W; cut.height = h;
  cam.position.set(0, 0, 4 / (2 * Math.tan(cam.fov / 360 * Math.PI) * cam.aspect)); cam.lookAt(0, 0, 0); scene.add(e); shoot({ root: e }, false); e.leave();
  cut.getContext('2d').drawImage(canvas, 0, (H - h) / 2, W, h, 0, 0, W, h);
  const url = cut.toDataURL('image/png'); cache.set(key, url); return url;
}
function shoot(body, url = true) {
  const prevTarget = R.renderer.getRenderTarget();
  const prevClear = R.renderer.getClearAlpha();
  R.renderer.setRenderTarget(rt);
  R.renderer.setClearColor(0x000000, 0);
  R.renderer.clear();
  R.renderer.render(scene, cam);
  const px = new Uint16Array(W * H * 4);
  R.renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
  R.renderer.setRenderTarget(prevTarget);
  R.renderer.setClearColor(0x000000, prevClear);
  scene.remove(body.root);
  const g = canvas.getContext('2d');
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const src = (H - 1 - y) * W * 4, dst = y * W * 4;
    for (let i = 0; i < W * 4; i += 4) {
      const r = film(px[src + i]), g2 = film(px[src + i + 1]), b = film(px[src + i + 2]), l = r * 0.3 + g2 * 0.59 + b * 0.11;
      img.data[dst + i] = (l + (r - l) * 0.85) * 1.03; img.data[dst + i + 1] = l + (g2 - l) * 0.85; img.data[dst + i + 2] = (l + (b - l) * 0.85) * 0.94;
      img.data[dst + i + 3] = Math.min(1, half(px[src + i + 3])) * 255;
    }
  }
  g.clearRect(0, 0, W, H);
  g.putImageData(img, 0, 0);
  return url ? canvas.toDataURL('image/png') : '';
}
