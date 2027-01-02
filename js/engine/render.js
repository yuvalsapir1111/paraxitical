// PARAXITICAL — rendering core: cel shader, ink outlines, the cameras, picking helpers.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOOK25 } from '../sculpt/flag.js';
import { GFX } from './gfx.js';
import { aimLook } from '../sculpt/look.js';

export const R = {
  renderer: null, scene: null, camera: null, clock: null,
  world: null,          // backdrop for the current scene
  actors: null,         // characters
  fx: null,             // effects, gibs
  shake: 0, camX: 0, camTargetX: 0, camZoom: 1, camY: 0, camLook: 4, punch: 0, punchTarget: 0,
  ramp: null, keyLight: null, hemi: null, rimColor: new THREE.Color(0x7fbf8a),
  spellLight: null, animated: [],
  // how the scene is filmed: 'box' looks down into the relic box where the fights are, 'stage' is the hamlet's level view;
  // shot { pos, look } overrides both (a close-up)
  view: 'stage', shot: null, camZ: 0, camTargetZ: 0, spread: 1,
};
// the fight camera: a long lens a little above the front of the box, like a miniature being filmed (24 degrees until December 25: too much from above)
export const BOX = { pitch: 13 * Math.PI / 180, dist: 17, fov: 27, lookY: 1.75, lookZ: -0.5 };

function makeRamp() {
  const data = new Uint8Array([40, 40, 40, 255, 118, 118, 118, 255, 210, 210, 210, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}

// Toon material with a cold rim light and a hit-flash uniform.
export function toon(color, opts = {}) {
  const m = LOOK25 ? new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.62 }) : new THREE.MeshToonMaterial({ color, gradientMap: R.ramp });
  if (opts.map) m.map = opts.map;
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.emissiveIntensity ?? 1; }
  if (opts.transparent) { m.transparent = true; m.opacity = opts.opacity ?? 1; }
  if (opts.alphaTest) { m.alphaTest = opts.alphaTest; }
  if (opts.side) m.side = opts.side;
  m.userData.u = {
    uRim: { value: LOOK25 ? new THREE.Color(0x4a6088) : new THREE.Color(opts.rim ?? R.rimColor) }, // the reliquary: the fog's cold edge, never a drawn one
    uRimStr: { value: LOOK25 ? 0.25 : opts.rimStr ?? 0.55 },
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
  if (outline && !LOOK25) {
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
  // asking whether a shader compiled makes the browser stop and wait for it (seconds, on a laptop): only with ?shaders in
  // the address, for whoever is changing one
  renderer.debug.checkShaderErrors = /[?&]shaders\b/.test(location.search);
  const scene = new THREE.Scene();
  R.scene = scene;
  scene.fog = new THREE.Fog(0x1b2420, 46, 130);
  scene.background = new THREE.Color(0x0b0f0e);
  const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.5, 500);
  camera.position.set(0, 7, 44);
  R.camera = camera;
  // the three lights of the relic box: a warm candle in front (the only one that casts shadows), the cold fog all round,
  // and a cold moon behind that draws an edge round everybody
  R.hemi = new THREE.HemisphereLight(0x7f95ba, 0x57432f, 2.1);
  scene.add(R.hemi);
  const key = new THREE.DirectionalLight(0xffc68c, 4.2);
  scene.add(key); scene.add(key.target);
  R.keyLight = key;
  R.moonLight = new THREE.DirectionalLight(0x86a8e0, 2.4); R.moonLight.position.set(7, 9, -12);
  scene.add(R.moonLight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; // Low graphics; High is graded in js/sculpt/post.js
  if (LOOK25) { // the sculpted look: real shadows, bloom and a grade (js/sculpt/post.js)
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    key.castShadow = !GFX.low;
    const sc = key.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 9; sc.bottom = -9; sc.near = 4; sc.far = 50;
    shadowSize(); key.shadow.radius = 3; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
    // bloom and the grade cost a full-screen pass each: Low skips them (made on demand if the player turns High on)
    R.makeComposer = () => R.noFilm ? Promise.resolve() : import('../sculpt/post.js').then(m => { R.composer ||= m.makeComposer(renderer, scene, camera); resize(); });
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

// High keeps the screen's own sharpness, but never more than ~2.3 million pixels (a full HD screen; the film look is soft anyway; the classic look 4.2) (a 4K screen at 2x was 33 million
// pixels through bloom and the grade), and Auto trims it further (GFX.res) before giving up and dropping to Low
const pixelRatio = () => {
  if (GFX.low) return Math.min(window.devicePixelRatio || 1, 1) * 0.8;
  const px = window.innerWidth * window.innerHeight, cap = Math.sqrt((LOOK25 ? 2.3e6 : 4.2e6) / Math.max(1, px));
  const r = Math.max(0.6, Math.min(window.devicePixelRatio || 1, 2, cap) * (GFX.pref === 'auto' ? GFX.res : 1));
  return GFX.mid ? Math.max(0.5, Math.min(r, cap * 0.72) * 0.85) : r;
};
GFX.onRes = () => { if (R.renderer) resize(); };
// switch quality without a reload: resolution, shadows and post-processing (antialiasing changes on the next load)
const shadowSize = () => { // Medium: a quarter of the shadow's pixels
  const s = R.keyLight.shadow, w = GFX.mid ? 1024 : 2048; if (s.mapSize.x === w) return;
  s.mapSize.set(w, w / 2); s.map?.dispose(); s.map = null;
};
function applyGfx(low) {
  if (R.keyLight && LOOK25) shadowSize();
  R.renderer.setPixelRatio(pixelRatio());
  if (R.keyLight) R.keyLight.castShadow = LOOK25 && !low;
  if (low) R.composer = null; else if (R.makeComposer) R.makeComposer();
  resize();
}

export function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  if (Math.abs(R.renderer.getPixelRatio() - pixelRatio()) > 0.01) R.renderer.setPixelRatio(pixelRatio());
  R.renderer.setSize(w, h, false);
  if (R.composer) { R.composer._pixelRatio = R.renderer.getPixelRatio(); R.composer.setSize(w, h); }
  R.camera.aspect = w / h;
  lens();
}
// A window of a browser is wider for its height than the full screen (about 2.04 to 1, and 1.78): the fight used to lose an eighth of its
// width in full screen, and foes at the edge with it. Up to WIDE a fight shows the same width in any window, so bodies keep their size in
// pixels and full screen adds sky and floor. A composed close-up (R.shot) keeps its own frame.
const WIDE = 2.04, SHOT_WIDE = 1.6;
function lens() {
  const w = window.innerWidth, h = window.innerHeight;
  R.lensShot = !!R.shot;
  if (R.view === 'box' || R.shot) { // narrow windows get a wider lens, so the fight still fits
    const half = Math.tan(BOX.fov * Math.PI / 360) * Math.min(1.9, Math.max(1, (R.shot ? SHOT_WIDE : WIDE) / R.camera.aspect));
    R.camera.fov = Math.atan(half) * 360 / Math.PI;
  } else {
    const targetWidth = 38, dist = 44;
    const vFov = 2 * Math.atan((targetWidth / R.camera.aspect) / 2 / dist) * 180 / Math.PI;
    R.camera.fov = Math.max(22, Math.min(w < h ? 80 : 46, vFov)); // tall screens widen the view so the whole hamlet stays in frame
  }
  R.camera.updateProjectionMatrix();
}

// choose how the next scene is filmed; shot: { pos: [x,y,z], look: [x,y,z] } for a close-up
export function setView(view, shot = null) {
  R.view = view; R.shot = shot; R.camX = R.camTargetX = R.camZ = R.camTargetZ = R.lift = 0; R.spread = 1;
  eye.left = 5; eye.next = performance.now() + 700; eye.dark = 0;
  resize();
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
  const jx = sx + kick.x, jy = sy + kick.y;
  if (!!R.shot !== R.lensShot) lens(); // (a cut in the middle of a fight, and back)
  if (R.shot) {
    const { pos, look } = R.shot, k = 1 - R.punch * 0.5;
    R.camera.position.set(look[0] + (pos[0] - look[0]) * k + jx * 0.2, look[1] + (pos[1] - look[1]) * k + jy * 0.2, look[2] + (pos[2] - look[2]) * k);
    R.camera.lookAt(look[0], look[1], look[2]);
  } else if (R.view === 'box') {
    R.camZ += (R.camTargetZ - R.camZ) * Math.min(1, dt * 2.2);
    R.spreadNow = (R.spreadNow ?? 1) + (R.spread - (R.spreadNow ?? 1)) * Math.min(1, dt * 1.4);
    const lift = R.liftNow = (R.liftNow || 0) + ((R.lift || 0) - (R.liftNow || 0)) * Math.min(1, dt * 1.4); // looks up at a giant
    const d = BOX.dist * R.spreadNow / (R.camZoom * (1 + R.punch)), fz = BOX.lookZ + R.camZ * 0.35;
    R.camera.position.set(R.camX + jx * 0.7, BOX.lookY + lift + Math.sin(BOX.pitch) * d + jy * 0.7, fz + Math.cos(BOX.pitch) * d);
    R.camera.lookAt(R.camX + jx * 0.35, BOX.lookY + lift + jy * 0.35, fz);
  } else {
    const z = 44 / (R.camZoom * (1 + R.punch));
    R.camera.position.set(R.camX + jx, 6.5 + R.camY + jy, z);
    R.camera.lookAt(R.camX + sx * 0.5 + kick.x * 0.6, R.camLook + R.camY * 0.6 + kick.y * 0.6, 0);
  }
  // the candle goes where the view goes, a whole shadow pixel at a time, so shadows never crawl
  const lx = Math.round(R.camX * 30) / 30;
  R.keyLight.target.position.set(lx, 0, 0); R.keyLight.position.set(lx - 8, 17, 12);
  R.camera.rotation.z += wob(shT * 0.7, 7.7) * amp * 0.02;
}
export function addShake(v) { R.shake = Math.min(1.6, R.shake + v * (R.shakeMul ?? 1)); }

const _ray = new THREE.Raycaster();
const _plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _v2 = new THREE.Vector2();
const aimRay = (sx, sy) => { _v2.set((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1); _ray.setFromCamera(_v2, R.camera); return _ray.ray; };
// where the pointer is, on an upright pane standing at depth z
export function screenToWorld(sx, sy, out = new THREE.Vector3(), z = 0) {
  _plane.constant = -z;
  aimRay(sx, sy).intersectPlane(_plane, out);
  return out;
}
// where the pointer touches the floor (kept on the field when it points at the sky)
export function screenToGround(sx, sy, out = new THREE.Vector3(), back = -5) {
  const r = aimRay(sx, sy);
  if (!r.intersectPlane(_floor, out) || out.z < back) { screenToWorld(sx, sy, out, back); out.y = 0; }
  return out;
}
const _p = new THREE.Vector3();
export function worldToScreen(v, out = { x: 0, y: 0 }) {
  _p.copy(v).project(R.camera);
  out.x = (_p.x + 1) / 2 * window.innerWidth;
  out.y = (1 - _p.y) / 2 * window.innerHeight;
  return out;
}
// screen pixels per metre at a point of the scene (or where the camera looks)
export function pxPerUnit(at) {
  const d = at ? _p.copy(at).applyMatrix4(R.camera.matrixWorldInverse).z * -1 : R.view === 'box' ? BOX.dist / R.camZoom : R.camera.position.z;
  return window.innerHeight / (2 * Math.tan(R.camera.fov * Math.PI / 360) * Math.max(1, d));
}

export function tick(t, dt) {
  for (const a of R.animated) a(t, dt);
}
let lastRender = 0;
// A black picture must never reach a player: a few times after each change of scene the finished frame is looked at (32 x 18
// pixels), and if it is black twice running the film effects are switched off and the scene is drawn plainly.
// The graphics card shrinks the frame and hands the copy over when it is done with it: reading it at once made the whole
// game wait for the card, a visible hitch five times over at the start of every fight.
const eye = { left: 0, next: 0, dark: 0, fb: null, buf: null, sync: null, px: new Uint8Array(32 * 18 * 4) };
function askFrame(gl) {
  if (!eye.fb) {
    const rb = gl.createRenderbuffer(); eye.fb = gl.createFramebuffer(); eye.buf = gl.createBuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 32, 18); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, eye.fb); gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, eye.buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, eye.px.length, gl.STREAM_READ);
  }
  const c = gl.canvas;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, eye.fb);
  gl.blitFramebuffer(0, 0, c.width, c.height, 0, 0, 32, 18, gl.COLOR_BUFFER_BIT, gl.LINEAR);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, eye.fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, eye.buf);
  gl.readPixels(0, 0, 32, 18, gl.RGBA, gl.UNSIGNED_BYTE, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); // as the last pass left it: the screen
  eye.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
}
function watchBlack(t) {
  const gl = R.renderer.getContext();
  if (!eye.sync) {
    if (eye.left <= 0 || t < eye.next) return;
    eye.left--; eye.next = t + 900; askFrame(gl); return;
  }
  if (gl.getSyncParameter(eye.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return; // not yet: ask again next frame
  gl.deleteSync(eye.sync); eye.sync = null;
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, eye.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, eye.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  eye.dark = eye.px.some((v, i) => i % 4 < 3 && v > 9) ? 0 : eye.dark + 1;
  if (eye.dark < 2) return;
  console.warn('the film effects drew a black picture on this graphics card: they are off now');
  R.composer.dispose?.(); R.composer = null; R.noFilm = true; resize();
}
// a big blow: the colours split and the frame flares (the grade pass in js/sculpt/post.js; High graphics only)
export function addImpact(v) { R.impact = Math.min(1, (R.impact || 0) + v * (R.shakeMul ?? 1)); }
export function render() {
  const t = performance.now(), dt = Math.min(0.1, (t - lastRender) / 1000); lastRender = t;
  R.impact = Math.max(0, (R.impact || 0) - dt * 4.5);
  R.hurtLook = (R.hurtLook || 0) + ((R.hurtTarget || 0) - (R.hurtLook || 0)) * Math.min(1, dt * 3);
  R.beforeRender?.();
  const sm = R.renderer.shadowMap; sm.autoUpdate = !GFX.mid; if (GFX.mid && (R.odd = !R.odd)) sm.needsUpdate = true; // Medium: the shadows move every second frame
  R.camera.updateMatrixWorld(); aimLook(R.camera);
  if (R.composer) {
    const u = R.composer.grade.uniforms;
    u.uTime.value = t * 0.001 % 10;
    if (u.uImpact) { u.uImpact.value = R.impact; u.uHurt.value = R.hurtLook; }
    R.composer.render();
    if (LOOK25) watchBlack(t);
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
