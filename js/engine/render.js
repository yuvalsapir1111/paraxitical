// PARAXITICAL — rendering core: cel shader, ink outlines, side camera, picking helpers.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOOK25 } from '../sculpt/flag.js';
import { GFX } from './gfx.js';

export const R = {
  renderer: null, scene: null, camera: null, clock: null,
  world: null,          // backdrop for the current scene
  actors: null,         // characters
  fx: null,             // effects, gibs
  shake: 0, camX: 0, camTargetX: 0, camZoom: 1, camY: 0, camLook: 4, punch: 0, punchTarget: 0,
  ramp: null, keyLight: null, hemi: null, rimColor: new THREE.Color(0x7fbf8a),
  spellLight: null, animated: [],
};

function makeRamp() {
  const data = new Uint8Array([40, 40, 40, 255, 118, 118, 118, 255, 210, 210, 210, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}

// Toon material with a cold rim light and a hit-flash uniform.
export function toon(color, opts = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: R.ramp });
  if (opts.map) m.map = opts.map;
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.emissiveIntensity ?? 1; }
  if (opts.transparent) { m.transparent = true; m.opacity = opts.opacity ?? 1; }
  if (opts.alphaTest) { m.alphaTest = opts.alphaTest; }
  if (opts.side) m.side = opts.side;
  m.userData.u = {
    uRim: { value: new THREE.Color(opts.rim ?? R.rimColor) },
    uRimStr: { value: opts.rimStr ?? 0.55 },
    uFlash: { value: 0 },
    uFlashColor: { value: new THREE.Color(0xffffff) },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimStr; uniform float uFlash; uniform vec3 uFlashColor;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        float rimF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        rimF = smoothstep(0.6, 0.76, rimF);
        gl_FragColor.rgb += uRim * rimF * uRimStr;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlashColor, uFlash);`);
  };
  m.customProgramCacheKey = () => 'hb-toon';
  return m;
}

// ---------- Ink outline (inverted hull with smoothed normals) ----------
const outlineGeoCache = new WeakMap();
const outlineMats = new Map();
export function getOutlineMat(thick = 0.03) {
  if (outlineMats.has(thick)) return outlineMats.get(thick);
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColor: { value: new THREE.Color(0x040605) }, uThick: { value: thick } }]),
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float uThick;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vec3 vn = normalize(normalMatrix * normal);
        mvPosition.xyz += vn * uThick * (0.6 + -mvPosition.z * 0.012);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <fog_fragment>
      }`,
    side: THREE.BackSide, fog: true,
  });
  mat.uniforms.uThick.value = thick; mat.userData.isInkOutline = true;
  outlineMats.set(thick, mat);
  return mat;
}
function smoothGeo(geo) {
  let g = outlineGeoCache.get(geo);
  if (g) return g;
  g = new THREE.BufferGeometry();
  g.setAttribute('position', geo.getAttribute('position').clone());
  if (geo.index) g.setIndex(geo.index.clone());
  g = mergeVertices(g, 1e-3);
  g.computeVertexNormals();
  outlineGeoCache.set(geo, g);
  return g;
}
export function inked(geo, mat, outline = true, thick = 0.03) {
  const mesh = new THREE.Mesh(geo, mat);
  if (outline) {
    const o = new THREE.Mesh(smoothGeo(geo), getOutlineMat(thick));
    o.userData.isOutline = true;
    o.raycast = () => {};
    mesh.add(o);
  }
  return mesh;
}

// ---------- Setup ----------
export function initRenderer(canvas) {
  R.ramp = makeRamp();
  // no antialiasing on the page's own buffer when the post-processing draws into it: only one flat rectangle ever lands
  // there, so it smoothed nothing and cost four times the memory
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !GFX.low && !LOOK25, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  R.renderer = renderer;
  // asking whether a shader compiled makes the browser stop and wait for it: only done where the game is being worked on
  renderer.debug.checkShaderErrors = /^(localhost|127\.|$)/.test(location.hostname);
  const scene = new THREE.Scene();
  R.scene = scene;
  scene.fog = new THREE.Fog(0x1b2420, 46, 130);
  scene.background = new THREE.Color(0x0b0f0e);
  const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.5, 500);
  camera.position.set(0, 7, 44);
  R.camera = camera;
  R.hemi = new THREE.HemisphereLight(0x9fb8aa, 0x1a1014, 1.3);
  scene.add(R.hemi);
  const key = new THREE.DirectionalLight(0xd9e6dc, 2.2);
  key.position.set(-14, 22, 18);
  scene.add(key);
  R.keyLight = key;
  if (LOOK25) { // the sculpted look: real shadows, a key light nearer the camera, bloom and a grade (js/sculpt/post.js)
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    key.position.set(-6, 22, 26); key.castShadow = !GFX.low;
    const sc = key.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 16; sc.bottom = -16; sc.near = 5; sc.far = 90;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
    // bloom and the grade cost a full-screen pass each: Low skips them (made on demand if the player turns High on)
    R.makeComposer = () => import('../sculpt/post.js').then(m => { R.composer = R.composer || m.makeComposer(renderer, scene, camera); resize(); });
    if (!GFX.low) R.makeComposer();
  }
  GFX.onChange(applyGfx);
  R.spellLight = new THREE.PointLight(0x7fbf8a, 0, 22, 1.4);
  R.spellLight.position.set(0, 4, 4);
  scene.add(R.spellLight);
  R.world = new THREE.Group(); scene.add(R.world);
  R.actors = new THREE.Group(); scene.add(R.actors);
  R.fx = new THREE.Group(); scene.add(R.fx);
  R.clock = new THREE.Clock();
  resize();
  window.addEventListener('resize', resize);
  return R;
}

// High keeps the screen's own sharpness, but never more than ~4.2 million pixels (a 4K screen at 2x was 33 million
// pixels through bloom and the grade), and Auto trims it further (GFX.res) before giving up and dropping to Low
const pixelRatio = () => {
  if (GFX.low) return Math.min(window.devicePixelRatio || 1, 1) * 0.8;
  const px = window.innerWidth * window.innerHeight, cap = Math.sqrt(4.2e6 / Math.max(1, px));
  return Math.max(0.6, Math.min(window.devicePixelRatio || 1, 2, cap) * (GFX.res || 1));
};
GFX.onRes = () => { if (R.renderer) { R.renderer.setPixelRatio(pixelRatio()); resize(); } };
// switch quality without a reload: resolution, shadows and post-processing (antialiasing changes on the next load)
function applyGfx(low) {
  R.renderer.setPixelRatio(pixelRatio());
  if (R.keyLight) R.keyLight.castShadow = LOOK25 && !low;
  if (low) R.composer = null; else if (R.makeComposer) R.makeComposer();
  resize();
}

export function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  if (Math.abs(R.renderer.getPixelRatio() - pixelRatio()) > 0.01) R.renderer.setPixelRatio(pixelRatio());
  R.renderer.setSize(w, h, false);
  R.composer?.setSize(w, h);
  R.camera.aspect = w / h;
  const targetWidth = 38, dist = 44;
  const vFov = 2 * Math.atan((targetWidth / R.camera.aspect) / 2 / dist) * 180 / Math.PI;
  R.camera.fov = Math.max(22, Math.min(w < h ? 80 : 46, vFov)); // tall screens widen the view so the whole arena stays in frame
  R.camera.updateProjectionMatrix();
}

// camera shake (December 22 polish): smooth layered noise instead of a fresh random jolt each frame, so it reads as a
// blow and not as jitter; big shakes also roll the view a touch. A kick is a short sprung shove in one direction
// (a blow lands to the right: the view jolts right and settles back)
let shT = 0;
const wob = (t, a) => Math.sin(t + a) * 0.5 + Math.sin(t * 2.31 + a * 1.7) * 0.3 + Math.sin(t * 4.73 + a * 2.3) * 0.2;
const kick = { x: 0, y: 0, vx: 0, vy: 0 };
export function addKick(dx, dy = 0) {
  const m = R.shakeMul ?? 1;
  kick.vx += dx * 9 * m; kick.vy += dy * 9 * m;
}
export function updateCamera(dt) {
  R.camX += (R.camTargetX - R.camX) * Math.min(1, dt * 2.2);
  const s = R.shake;
  R.shake = Math.max(0, R.shake - dt * (2.4 + s * 0.8));
  shT += Math.min(dt, 0.05) * 26;
  const amp = s * (0.45 + 0.55 * Math.min(1, s)); // small shakes stay small; big ones grow faster
  const sx = wob(shT, 0) * amp * 0.85, sy = wob(shT, 3.1) * amp * 0.85;
  // the kick: a stiff, well-damped spring back to rest
  const kd = Math.min(dt, 1 / 30);
  kick.vx += (-kick.x * 320 - kick.vx * 24) * kd; kick.vy += (-kick.y * 320 - kick.vy * 24) * kd;
  kick.x += kick.vx * kd; kick.y += kick.vy * kd;
  R.punch += (R.punchTarget - R.punch) * Math.min(1, dt * 2.5);
  const z = 44 / (R.camZoom * (1 + R.punch));
  R.camera.position.set(R.camX + sx + kick.x, 6.5 + R.camY + sy + kick.y, z);
  R.camera.lookAt(R.camX + sx * 0.5 + kick.x * 0.6, R.camLook + R.camY * 0.6 + kick.y * 0.6, 0);
  R.camera.rotation.z += wob(shT * 0.7, 7.7) * amp * 0.02;
}
export function addShake(v) { R.shake = Math.min(1.6, R.shake + v * (R.shakeMul ?? 1)); }

const _ray = new THREE.Raycaster();
const _plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _v2 = new THREE.Vector2();
export function screenToWorld(sx, sy, out = new THREE.Vector3()) {
  _v2.set((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
  _ray.setFromCamera(_v2, R.camera);
  _ray.ray.intersectPlane(_plane, out);
  return out;
}
const _p = new THREE.Vector3();
export function worldToScreen(v, out = { x: 0, y: 0 }) {
  _p.copy(v).project(R.camera);
  out.x = (_p.x + 1) / 2 * window.innerWidth;
  out.y = (1 - _p.y) / 2 * window.innerHeight;
  return out;
}
export function pxPerUnit() {
  const h = 2 * Math.tan(R.camera.fov * Math.PI / 360) * R.camera.position.z;
  return window.innerHeight / h;
}

export function tick(t, dt) {
  for (const a of R.animated) a(t, dt);
}
let lastRender = 0;
// a big blow: the colours split and the frame flares (the grade pass in js/sculpt/post.js; High graphics only)
export function addImpact(v) { R.impact = Math.min(1, (R.impact || 0) + v * (R.shakeMul ?? 1)); }
export function render() {
  const t = performance.now(), dt = Math.min(0.1, (t - lastRender) / 1000); lastRender = t;
  R.impact = Math.max(0, (R.impact || 0) - dt * 4.5);
  R.hurtLook = (R.hurtLook || 0) + ((R.hurtTarget || 0) - (R.hurtLook || 0)) * Math.min(1, dt * 3);
  R.beforeRender?.();
  if (R.composer) {
    const u = R.composer.grade.uniforms;
    u.uTime.value = t * 0.001 % 10;
    if (u.uImpact) { u.uImpact.value = R.impact; u.uHurt.value = R.hurtLook; }
    R.composer.render();
  }
  else R.renderer.render(R.scene, R.camera);
}

export function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
