// PARAXITICAL — portraits of hosts, rendered from their actual 3D cel-shaded bodies (or painted art if present).
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { makeHostBody } from '../battle/actors.js';
import { ART } from '../art/art.js';

const cache = new Map();
let scene = null, cam = null, rt = null, canvas = null;
const W = 320, H = 400;

function setup() {
  if (scene) return;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x7f95ba, 0x57432f, 1.7));
  const key = new THREE.DirectionalLight(0xffc68c, 3.4); key.position.set(-2, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x86a8e0, 2.6); rim.position.set(3, 2, -2); scene.add(rim);
  cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 50);
  rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
}

// host: candidate or possessed host; full: show more of the body
export function portrait(host, world, parasite = null, full = false) {
  const artKey = 'portrait_' + host.archetype;
  if (ART.has(artKey)) return ART.get(artKey);
  const key = host.name + host.look + (parasite || '') + (full ? 'f' : '') + Math.floor(host.age / 10);
  if (cache.has(key)) return cache.get(key);
  setup();
  const body = makeHostBody(host, world, parasite);
  body.yaw.rotation.y = -0.4;
  body.animate(0.016, { mode: 'idle', facing: 1 });
  body.yaw.rotation.y = -0.45;
  // age: older hosts stoop and pale
  const r = host.age / host.lifespan;
  if (r > 0.6) { body.torso.rotation.x = 0.25 * (r - 0.6) / 0.4 + (body.o.hunch ? 0.45 : 0); body.skin.color.lerp(new THREE.Color(0xd8d4cc), (r - 0.6)); }
  scene.add(body.root);
  const s = body.scale;
  if (full) { cam.position.set(0.35, 1.3 * s, 6.4); cam.lookAt(0, 1.08 * s, 0); }
  else { cam.position.set(0.25, 1.75 * s, 3.5); cam.lookAt(0, 1.55 * s, 0); }
  const prevTarget = R.renderer.getRenderTarget();
  const prevClear = R.renderer.getClearAlpha();
  R.renderer.setRenderTarget(rt);
  R.renderer.setClearColor(0x000000, 0);
  R.renderer.clear();
  R.renderer.render(scene, cam);
  const px = new Uint8Array(W * H * 4);
  R.renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
  R.renderer.setRenderTarget(prevTarget);
  R.renderer.setClearColor(0x000000, prevClear);
  scene.remove(body.root);
  const g = canvas.getContext('2d');
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const src = (H - 1 - y) * W * 4, dst = y * W * 4;
    for (let i = 0; i < W * 4; i++) img.data[dst + i] = px[src + i];
  }
  g.clearRect(0, 0, W, H);
  g.putImageData(img, 0, 0);
  const url = canvas.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
