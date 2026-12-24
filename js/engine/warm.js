// PARAXITICAL — prepares the graphics card's programs ahead of time (performance).
// The browser builds a shader the first time something needs it, and builds it again for every different number of
// lamps in a scene. That froze the first walk into the hamlet and the first fight in some arenas for a third of a
// second or more. While the title is on screen, this asks for all of them, a few at a time; browsers build them on another thread.
import * as THREE from 'three';
import { R, toon, getOutlineMat } from './render.js';
import { GFX } from './gfx.js';
import { LOOK25 } from '../sculpt/flag.js';
import { depthMat } from '../sculpt/fuse.js';
import { sculptMat } from '../sculpt/look.js';
import { grunge } from './textures.js';

// the shaders of the scene that is up now, before its first frame is drawn (the loading screen keeps moving meanwhile)
export async function readyScene(ms = 5000) {
  if (!GFX.low && R.makeComposer) await R.makeComposer();
  const was = R.renderer.getRenderTarget();
  R.renderer.setRenderTarget(R.composer?.renderTarget1 ?? null);
  let p; try { p = R.renderer.compileAsync(R.scene, R.camera); } finally { R.renderer.setRenderTarget(was); }
  await Promise.race([p, new Promise(r => setTimeout(r, ms))]); // never holds the game up for longer than that
}

const KEEP = []; // a program lives as long as a material that uses it
const LIGHTS = [1]; // lamps: only the spell light, the sets carry their own light in their colours
let started = false;
export async function warmShaders() {
  if (started || !LOOK25) return;
  started = true;
  const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 500 }) : setTimeout(r, 60)));
  const map = grunge(), plane = new THREE.PlaneGeometry(1, 1), sculpt = new THREE.PlaneGeometry(1, 1);
  sculpt.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(16), 4, true));
  const lit = [toon(0xffffff), toon(0xffffff, { map }), toon(0xffffff, { map, side: THREE.DoubleSide }), toon(0xffffff, { transparent: true }),
    new THREE.MeshToonMaterial({ map, gradientMap: R.ramp, side: THREE.DoubleSide, alphaTest: 0.5 }),
    new THREE.MeshToonMaterial({ gradientMap: R.ramp, side: THREE.DoubleSide }), new THREE.MeshToonMaterial({ map, gradientMap: R.ramp }), new THREE.MeshToonMaterial()];
  const bodies = [sculptMat(), sculptMat({ bones: { value: [] } }), sculptMat({ emissive: 0xffffff })];
  const basic = (o) => new THREE.MeshBasicMaterial(o), T = { transparent: true, depthWrite: false };
  const flat = [basic({}), basic({ map }), basic({ map, fog: false }), basic({ map, ...T }), basic({ map, ...T, fog: false }), basic({ ...T }), basic({ ...T, fog: false }),
    basic({ ...T, side: THREE.DoubleSide }), basic({ ...T, fog: false, side: THREE.DoubleSide }), basic({ map, ...T, side: THREE.DoubleSide }), basic({ map, ...T, fog: false, side: THREE.DoubleSide })];
  // the shaders with no lamps in them are rebuilt per number of lamps all the same
  const drawn = [getOutlineMat(0.03), depthMat({ value: [] }), new THREE.PointsMaterial({ map, ...T }), new THREE.PointsMaterial({ ...T }), new THREE.SpriteMaterial({ map, ...T }), new THREE.SpriteMaterial({ map, ...T, fog: false }),
    ...[THREE.BackSide, THREE.DoubleSide].map(side => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side }))];
  R.world.traverse(o => { if (o.material?.isShaderMaterial && !o.material.userData.isInkOutline) drawn.push(o.material.clone()); }); // the sky
  KEEP.push(...lit, ...bodies, ...flat, ...drawn);
  const thing = (m) => (m.isPointsMaterial ? new THREE.Points(plane, m) : m.isSpriteMaterial ? new THREE.Sprite(m) : new THREE.Mesh(bodies.includes(m) ? sculpt : plane, m));
  const build = (root, scene) => {
    const was = R.renderer.getRenderTarget();
    R.renderer.setRenderTarget(R.composer?.renderTarget1 ?? null); // the picture they will be drawn into is part of a program
    try { return R.renderer.compileAsync(root, R.camera, scene); } finally { R.renderer.setRenderTarget(was); }
  };
  for (const n of LIGHTS) {
    const s = new THREE.Scene(); s.fog = R.scene.fog;
    s.add(new THREE.HemisphereLight());
    const key = new THREE.DirectionalLight(); key.castShadow = R.keyLight.castShadow; s.add(key); s.add(new THREE.DirectionalLight()); // candle and moon
    for (let i = 0; i < n; i++) s.add(new THREE.PointLight());
    const swarms = R.scene.children.filter(o => o.isSwarm).map(o => new THREE.Mesh(o.geometry, o.material));
    // one at a time, each finished before the next: a click never waits behind a queue of them
    for (const o of [...lit, ...bodies, ...drawn, ...flat].map(thing).concat(swarms, R.fx)) {
      await idle();
      while (['battle', 'crawl', 'aging'].includes(window.HB?.state)) await new Promise(r => setTimeout(r, 1000)); // never during a fight
      await build(o, s);
    }
  }
  warmShaders.done = true;
}
