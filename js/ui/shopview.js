// PARAXITICAL — the market counter: the actual in-game host body, alive and moving, wearing what is picked.
// Built with the same makeHostBody the battle uses, so it shows painted frames when the art exists
// (docs/host-art-spec.md) and the cut-out puppet with drawn-on gear (js/art/gearlook.js) until then.
import * as THREE from 'three';
import { GFX } from '../engine/gfx.js';
import { makeHostBody } from '../battle/actors.js';
import { GEAR } from '../game/data.js';

const W = GFX.low ? 300 : 400, H = W * 1.4;
let V = null; // { renderer, scene, cam, canvas }
let cur = null; // { key, body, el, t, swing }
let raf = 0;   // one animation loop at a time

function setup() {
  if (V) return V;
  const canvas = document.createElement('canvas');
  canvas.className = 'mk-host';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !GFX.low, alpha: true });
  renderer.setPixelRatio(GFX.low ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.debug.checkShaderErrors = false; // (it makes the browser wait: js/engine/render.js)
  renderer.setClearColor(0x000000, 0); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x7f95ba, 0x57432f, 2.1));
  const key = new THREE.DirectionalLight(0xffc68c, 4); key.position.set(-2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x86a8e0, 2.6); rim.position.set(3, 2, -2); scene.add(rim);
  // a worn patch of ground to stand on
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }));
  ground.rotation.x = -Math.PI / 2; ground.scale.set(1, 0.35, 1); ground.position.y = 0.01; scene.add(ground);
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 60);
  V = { renderer, scene, cam, canvas };
  return V;
}

function dropBody() {
  if (!cur?.body) return;
  V.scene.remove(cur.body.root);
  // the first body keeps its materials: their programs live only as long as they do, and building those again at every
  // click on a piece of armour stopped the shop for half a second
  if (V.kept) (cur.body.mats || []).forEach(m => m.dispose?.()); else V.kept = cur.body.mats;
  cur.body = null;
}

// mount the live host into `el`, wearing `wear` (slot → gear id). Rebuilds only when the outfit changes.
export function showHost(el, host, world, parasite, wear, opts = {}) {
  if (!el) return;
  setup();
  const wide = opts.wide || 1; // (the body's own page steps back a little: a maul held high fits too)
  const key = JSON.stringify(wear) + host.name + host.look + (parasite || '') + wide;
  if (!cur || cur.key !== key) {
    const prevKey = cur?.key;
    dropBody();
    const weaponId = wear.weapon, kind = GEAR[weaponId]?.kind || host.weapon;
    // a stand-in of the host with the picked outfit; the real host is untouched
    const dummy = { ...host, gear: { ...wear }, weapon: kind };
    const body = makeHostBody(dummy, world, parasite);
    const r = host.age / host.lifespan; // old bodies pale, as in the portrait
    if (r > 0.6 && body.skin?.color) body.skin.color.lerp(new THREE.Color(0xd8d4cc), r - 0.6);
    V.scene.add(body.root);
    const s = body.scale || 1;
    // painted frames stand taller and carry their weapon high: frame them a little wider than the puppet
    const far = body.frames ? 8.6 : 6.7, mid = body.frames ? 1.25 : 0.98;
    const aside = (wide - 1) * s;
    V.cam.position.set(0.15 + aside, (mid + 0.07) * s, far * s * wide);
    V.cam.lookAt(aside, mid * s, 0);
    // a fresh weapon gets a swing to show it off; armour gets a proud pause
    const changed = prevKey && opts.slot;
    cur = { key, body, el, t: 0, swing: changed && opts.slot === 'weapon' ? 0 : -1, last: performance.now() };
  }
  cur.el = el;
  el.prepend(V.canvas);
  if (raf || V.wait) return;
  V.wait = V.renderer.compileAsync(V.scene, V.cam).catch(() => {}).then(() => { V.wait = null; if (!raf && cur) loop(); }); // (the first time: the shop opens at once and the body steps in when it is ready)
}

function loop() {
  raf = requestAnimationFrame(() => {
    raf = 0;
    if (!cur?.body || !V.canvas.isConnected) { dropBody(); cur = null; return; } // the panel closed
    const now = performance.now(), dt = Math.min(0.05, (now - cur.last) / 1000); cur.last = now;
    cur.t += dt;
    let st = { mode: 'idle', facing: 1, speed: 0.5 };
    if (cur.swing >= 0) {
      cur.swing += dt * 1.6;
      if (cur.swing < 1) st = { mode: 'attack', t: cur.swing, facing: 1 };
      else cur.swing = -1;
    } else if (cur.t % 9 > 7.6) st = { mode: 'attack', t: ((cur.t % 9) - 7.6) / 1.4, facing: 1 }; // now and then, a practice swing
    cur.body.animate(dt, st);
    V.renderer.render(V.scene, V.cam);
    loop();
  });
}
