// PARAXITICAL, The Cursed Reliquary: the film sets (modelled and lit in Blender, tools/blender/sets.py and hamlet.py).
// A set is one mesh whose vertex colours already hold its light; the game adds what moves: shadows of the fighters, the
// light of a spell, flickering flames, a painted sky and drifting mist. A whole place is four draws.
// It is drawn after the fighters, near parts first, so the graphics card never paints what stands behind something.
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { U, SURFACE_GLSL } from '../sculpt/look.js';
import { unpack } from '../sculpt/pack.js';
import { getBytes, gunzip } from '../engine/load.js';
import { BAKED, loadLand } from '../sculpt/dress25.js';

import { WX, WX_GLSL, rain } from './weather.js';

const BASE = 'assets/models/', SETS = new Map();
const T = { value: 0 }, STR = { value: 1 };
export const LORD_LIGHT = { value: 0 }; // how strongly the Lord's Eye shines on the roofs of the town (js/world/hamlet25.js townEye)
// the colour of the fog behind the scenery, and how thick it is
const AIR = { oruth: [0x5c6f8a, 0.55], vhal: [0x5a625e, 0.6], celest: [0x4c3f48, 0.3], kharn: [0x8a5236, 0.5], ysmere: [0x546672, 0.55], gallow: [0x4c5e74, 0.55], sepulch: [0x3a302a, 0.25], void: [0x3c3640, 0.35], town: [0x56667a, 0.75],
  wreck: [0x4a6070, 0.6], hooks: [0x33505f, 0.5], cloister: [0x5e3430, 0.45], orchard: [0x7a4236, 0.55], maw: [0x45201d, 0.35], gate: [0x6a6c80, 0.45], belfry: [0x4e443f, 0.28] };

// download a set in the background; resolves to { set, glass, flames, sky }
export function loadSet(name) {
  if (!SETS.has(name)) SETS.set(name, (async () => {
    await BAKED.promise;
    const v = BAKED.v || {}, file = 'set_' + name + '.bin', sky = 'sky_' + name + '.webp';
    const [bin, img] = await Promise.all([
      getBytes(BASE + file + '?v=' + v[file]).then(gunzip).then(unpack),
      getBytes(BASE + sky + '?v=' + v[sky]).then(b => createImageBitmap(new Blob([b]), { imageOrientation: 'flipY' })),
      loadLand(name), // its rocks and kegs
    ]);
    const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.flipY = false; tex.needsUpdate = true;
    const S = { name, set: bin.parts.set, glass: bin.parts.glass, flames: bin.meta.flames || [], tex };
    S.done = true; SETS.set(name + ':now', S);
    return S;
  })().catch(e => { SETS.delete(name); throw e; }));
  return SETS.get(name);
}
export const setNow = (name) => SETS.get(name + ':now'); // the set if it is already here

// baked light x close-up surface x the fighters' shadows, plus the glow of whatever is being cast
function setMat(air) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  const u = { uAir: { value: new THREE.Color(air[0]) }, uAirK: { value: air[1] }, uTown: { value: air === AIR.town ? 1 : 0 }, uLord: LORD_LIGHT };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, u, WX);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPat; varying float vPat; varying vec3 vObj; varying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat = aPat; vObj = position; vObjN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vPat; varying vec3 vObj; varying vec3 vObjN; uniform vec3 uAir; uniform float uAirK; uniform float uTown; uniform float uLord;\n${WX_GLSL}\n${SURFACE_GLSL}`)
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace(/#include <lights_fragment_(begin|maps|end)>/g, '') // the light is in the paint already
      .replace('#include <opaque_fragment>', `
  // 64-127: grass with 0..1 water on it, 128-255: stone with water (tools/blender/sets.py wetter), so puddles have a smooth edge
  int k = vPat > 127.5 ? 7 : vPat > 63.5 ? 12 : vPat > 14.5 ? 7 : int(vPat + 0.5); float wet = vPat > 127.5 ? (vPat - 128.0) / 127.0 : vPat > 63.5 ? (vPat - 64.0) / 63.0 : 0.0;
  if (wet > 0.0) { wet = smoothstep(0.42, 0.62, wet + 0.05 * sin(vObj.x * 3.1 + sin(vObj.z * 2.3) * 1.7)); if (wet > 0.5) k = 13; } else wet = 1.0;
  vec3 n0 = normalize(vObjN); float near = uTown > 0.5 ? smoothstep(-46.0, -30.0, vObj.z) : smoothstep(-13.5, -9.0, vObj.z); vec4 s = vec4(0.0, 0.0, 0.0, 0.5); if (near > 0.0) s = mix(s, surface(vObj * 0.62, n0, k), near); // no fine grain in the far fog
  vec3 bake = pow(max(vColor.rgb, 0.0), vec3(2.2)) * 2.0; // (smooth edges can push a dark corner's colour just below zero, and a power of that is no number)
  vec3 n = normalize(n0 - s.xyz * S_BUMP[k] * 1.5);
  float relief = 1.0 + (dot(n, normalize(vec3(-0.5, 0.75, 0.6))) - dot(n0, normalize(vec3(-0.5, 0.75, 0.6)))) * 1.5;
  vec3 c = bake * clamp(relief, 0.3, 1.9) * pow(max(s.w * 2.0, 0.0), 1.35);
  float sm = vObj.z < (uTown > 0.5 ? -20.0 : -9.0) ? 1.0 : getShadowMask(); c *= mix(vec3(0.36, 0.42, 0.52), vec3(1.0), sm);
  vec3 nV = normalize(vViewPosition), nW = normalize((viewMatrix * vec4(n, 0.0)).xyz);
  if (k == 13 || k == 14 || k == 4) { // water, gilding, iron: they catch the candles and the moon
    vec3 r = reflect(-nV, nW); float a = pow(max(dot(r, uCandleV) * 0.5 + 0.5, 0.0), k == 13 ? 22.0 : 9.0), b = pow(max(dot(r, uMoonV) * 0.5 + 0.5, 0.0), k == 13 ? 9.0 : 8.0);
    c += (uWarm * a * 0.7 + uCold * b * (k == 13 ? 0.42 * (0.35 + 0.65 * pow(max(1.0 - abs(nV.y), 0.0), 3.0)) : 0.25)) * (k == 13 ? vec3(0.8) : bake * 2.0 + 0.05) * mix(0.5, 1.0, sm) * (k == 13 ? wet * wet : 1.0);
  }
  c *= uTint; // the weather (js/world/weather.js)
  if (uWet.x > 0.0 && n0.y > 0.55 && near > 0.0) { // rain: the floor is dark and shines, and drops ring in it
    float pool = smoothstep(0.4, 0.64, wn(vObj.xz * 0.5) + 0.16 * sin(vObj.x * 2.3 + sin(vObj.z * 1.9) * 1.6)), up = smoothstep(0.55, 0.9, n0.y) * near * uWet.x; vec3 nf = normalize(mix(nW, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), pool * 0.85)), rf = reflect(-nV, nf);
    float a = pow(max(dot(rf, uCandleV) * 0.5 + 0.5, 0.0), 14.0), b = pow(max(dot(rf, uMoonV) * 0.5 + 0.5, 0.0), 7.0), ring = uWet.y > 0.0 ? drops(vObj.xz * 2.1) * 1.5 : 0.0;
    c = mix(c, c * 0.6 + (uWarm * a * 0.2 + uCold * b * 0.13) * (0.35 + 0.65 * pool) * mix(0.55, 1.0, sm) + uCold * ring * 0.11 * (0.4 + 0.6 * pool), up); }
  if (uLord > 0.0) { float up = clamp(0.45 + 0.55 * dot(n, vec3(0.0, 0.93, -0.36)), 0.0, 1.0); c += (bake * vec3(0.5, 2.3, 0.8) + vec3(0.002, 0.014, 0.005)) * up * up * uLord; } // the Eye stands behind the town, high up: roofs and edges catch it
  #if NUM_POINT_LIGHTS > 0
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) { vec3 L = pointLights[i].position + vViewPosition; float d = length(L); c += pointLights[i].color * (0.10 + bake * 0.35) * max(dot(nW, L / d) * 0.6 + 0.4, 0.0) / (1.0 + d * d); }
  #endif
  float far = uTown > 0.5 ? smoothstep(-6.0, -34.0, vObj.z) : smoothstep(-5.0 + uFog.y, -13.5 + uFog.y * 0.6, vObj.z);
  float low = uTown > 0.5 ? 1.0 : 1.35 - 0.6 * smoothstep(0.0, 3.0, vObj.y);
  c = mix(c, mix(uAir, uWxAir.rgb, uWxAir.a) * (0.32 + 0.1 * low), clamp(far * (uAirK + uFog.x) * low, 0.0, 0.85 + 0.12 * uFog.x));
  outgoingLight = safeCol(c);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'reliquary-set';
  return m;
}

// every flame of a place in one draw: a flickering tongue in a soft halo, always facing the camera
const flameMat = () => new THREE.ShaderMaterial({
  uniforms: { uT: T, uK: STR }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 aAt; attribute vec2 aS; varying vec2 vP; varying float vF; uniform float uT;
    void main(){ vP = position.xy; float t = uT * (6.0 + aS.y * 3.0) + aS.y * 40.0; vF = 0.86 + 0.09 * sin(t) + 0.05 * sin(t * 2.7 + 1.0);
      vec4 p = modelViewMatrix * vec4(aAt, 1.0); p.xy += position.xy * vec2(0.62, 0.62) * aS.x; p.x += (position.y > 0.0 ? 1.0 : 0.0) * sin(t * 0.6) * 0.03 * aS.x; p.z += 0.12; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `varying vec2 vP; varying float vF; uniform float uK;
    void main(){ vec2 q = vP * vec2(1.0, 0.8); float r = length(q); float halo = pow(max(1.0 - r, 0.0), 2.6) * 0.34;
      float y = (vP.y + 0.16) / 0.52; float w = 0.085 * sqrt(max(y, 0.0)) * (1.0 - y * y * 0.96) * 2.0; float tongue = (1.0 - smoothstep(w * 0.35, w + 1e-4, abs(vP.x))) * step(0.0, y) * step(y, 1.0);
      vec3 c = vec3(1.0, 0.42, 0.12) * halo * vF + mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.82, 0.5), smoothstep(0.75, 0.1, y)) * tongue * 2.4 * vF;
      gl_FragColor = vec4(c * uK, 1.0); }`,
});
export function flames(list) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => [f[0], f[1], f[2]])), 3));
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((f, i) => [f[3], (i * 0.618) % 1])), 2));
  g.instanceCount = list.length; const m = new THREE.Mesh(g, flameMat()); m.frustumCulled = false; m.renderOrder = 3; return m;
}
// low mist creeping over the floor, one sheet with moving noise
function mist(air, town) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(town ? 90 : 44, town ? 46 : 20).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uT: T, uC: { value: new THREE.Color(air[0]) }, uK: { value: air[1] }, uWxAir: WX.uWxAir, uFog: WX.uFog }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; varying vec2 vUv; uniform float uT; uniform vec3 uC; uniform float uK; uniform vec4 uWxAir; uniform vec3 uFog;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vW.xz * 0.24; float a = n(p + vec2(uT * 0.06, 0.0)) * 0.6 + n(p * 2.3 - vec2(uT * 0.1, uT * 0.03)) * 0.4;
        vec2 e = smoothstep(vec2(0.0), vec2(0.12, 0.3), vUv) * smoothstep(vec2(0.0), vec2(0.12, 0.3), 1.0 - vUv);
        gl_FragColor = vec4(mix(uC, uWxAir.rgb, uWxAir.a) * 0.6, min(0.75, smoothstep(0.42 / uFog.z, 0.85, a) * 0.5 * uK * uFog.z) * e.x * e.y); }` }));
  m.position.set(0, town ? 0.7 : 0.45, town ? -8 : -5.5); m.renderOrder = 2; return m;
}

// one of each thing a set is made of, to build their programs ahead of time (js/engine/warm.js)
export const setSamples = (geo, map) => [new THREE.Mesh(geo, setMat(AIR.void)), new THREE.Mesh(geo, glassMat()), flames([[0, 0, 0, 1]]), mist(AIR.void), skyWall(map), rain(1)];

// what the sellers have built (tools/blender/hamlet.py GROWN): one file with a part for each step, in the town's own light.
// `levels` is { seller: steps built }. A step that is new (`fresh`) rises out of the ground as soon as `seen()` says the player is looking
let GROWN = null; const STEP = new Map();
const loadGrown = () => GROWN ||= (async () => { await BAKED.promise; const f = 'set_townup.bin'; return unpack(await gunzip(await getBytes(BASE + f + '?v=' + BAKED.v?.[f]))); })().catch(e => { GROWN = null; console.warn('what the sellers built did not load', e); });
export async function placeGrown(levels, still, fresh = null, seen = () => true) {
  if (!Object.values(levels || {}).some(n => n > 0)) return;
  const F = await loadGrown(); if (!F || !still()) return;
  for (const [who, n] of Object.entries(levels)) for (let i = 1; i <= n; i++) {
    const k = who + i; if (fresh && k !== fresh || !F.parts[k]) continue;
    if (!STEP.has(k)) { const g = new THREE.Group(); g.add(Object.assign(new THREE.Mesh(F.parts[k], setMat(AIR.town)), { receiveShadow: true, renderOrder: 1 })); if (F.parts[k + ':glass']) g.add(new THREE.Mesh(F.parts[k + ':glass'], glassMat())); if (F.meta.flames[k]?.length) g.add(flames(F.meta.flames[k])); STEP.set(k, g); }
    const g = STEP.get(k); g.scale.y = 1; g.visible = true; R.world.add(g); if (!fresh) continue;
    let t = 0; g.scale.y = 0.001; g.visible = false;
    R.animated.push((_, dt) => { if (t >= 1 || !seen()) return; g.visible = true; t = Math.min(1, t + dt / 1.1); const e = 1 - t; g.scale.y = Math.max(0.001, 1 - e * e * Math.cos(t * 9)); });
  }
}
// put a loaded set into the world
export function placeSet(S) {
  const air = AIR[S.name] || AIR.void, town = S.name === 'town', W = R.world;
  S.mesh ||= Object.assign(new THREE.Mesh(S.set, setMat(air)), { receiveShadow: true, name: 'set', renderOrder: 1 }); W.add(S.mesh);
  if (S.glass) W.add(S.glassMesh ||= new THREE.Mesh(S.glass, glassMat()));
  if (S.flames.length) W.add(S.flameMesh ||= flames(S.flames));
  S.skyMesh ||= skyWall(S.tex, town); W.add(S.skyMesh); W.add(S.mistMesh ||= mist(air, town));
  if (!town) LORD_LIGHT.value = 0;
  R.animated.push((t) => { T.value = t % 1000; });
}
function skyWall(tex, town) { // a painted cloth, curved toward the camera at both ends
  const w = town ? 150 : 46, h = town ? 56 : 10.2, g = new THREE.PlaneGeometry(w, h, 24, town ? 1 : 2), p = g.attributes.position, lit = new Float32Array(p.count * 3).fill(1);
  if (!town) for (let i = 0; i < 25; i++) { p.setY(i, h / 2 + 5); g.attributes.uv.setY(i, 0.78); p.setY(25 + i, h / 2); g.attributes.uv.setY(25 + i, 1); lit.fill(0.06, i * 3, i * 3 + 3); } // (over the field its top goes on, mirrored and into the dark: a tall window sees above it)
  g.setAttribute('color', new THREE.BufferAttribute(lit, 3));
  for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) / (w / 2)) ** 2 * (town ? 18 : 3));
  const mat = new THREE.MeshBasicMaterial({ map: tex, fog: false, vertexColors: true, color: town ? 0x9a9a9a : 0x8c8c8c });
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uSkyC: WX.uSkyC, uSkyF: WX.uSkyF }); // the weather colours the painting and hangs a haze before it
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uSkyC; uniform vec4 uSkyF;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * uSkyC.rgb, uSkyC.a); diffuseColor.rgb = mix(diffuseColor.rgb, uSkyF.rgb * vColor.rgb, uSkyF.a);'); };
  mat.customProgramCacheKey = () => 'reliquary-sky';
  const m = new THREE.Mesh(g, mat); m.position.set(0, town ? 13 : 3.05, town ? -52 : -14.6); m.name = 'sky'; return m;
}
function glassMat() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = pow(vColor.rgb, vec3(2.2)) * 2.6;'); };
  return m;
}

const eyeMat = (u) => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT; uniform vec2 uLook; uniform float uLid; uniform float uGlass; uniform float uPain; uniform float uShow; uniform float uPow;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p){ return n(p) * 0.5 + n(p * 2.1 + 3.0) * 0.3 + n(p * 4.3 + 7.0) * 0.2; }
      void main(){
        vec2 p = (vUv - 0.5) * vec2(2.0, 1.25), q = p;
        vec2 cell = floor(vec2(vUv.x * 9.0, vUv.y * 7.0 + (mod(floor(vUv.x * 9.0), 2.0)) * 0.5)); vec2 cf = fract(vec2(vUv.x * 9.0, vUv.y * 7.0 + (mod(floor(vUv.x * 9.0), 2.0)) * 0.5));
        q += (vec2(h(cell), h(cell + 9.0)) - 0.5) * 0.035 * uGlass; // every pane bends it a little
        float top = 0.40 * (1.0 - pow(abs(q.x) / 0.92, 2.0)) * uLid, bot = -0.31 * (1.0 - pow(abs(q.x) / 0.92, 1.7)) * (0.55 + 0.45 * uLid);
        float in_ = smoothstep(0.0, 0.035, top - q.y) * smoothstep(0.0, 0.035, q.y - bot);
        vec2 c = q - uLook * vec2(0.22, 0.07); float r = length(c), a = atan(c.y, c.x);
        vec3 white = mix(vec3(0.42, 0.40, 0.27), vec3(0.16, 0.10, 0.07), smoothstep(0.25, 0.95, length(q))) * (0.8 + 0.4 * fb(q * 5.0));
        float vein = smoothstep(0.05, 0.0, abs(fb(vec2(a * 3.0, r * 3.0)) - 0.5)) * smoothstep(0.3, 0.7, r); white = mix(white, vec3(0.30, 0.04, 0.03), vein * 0.6);
        float fib = n(vec2(a * 26.0, r * 7.0)) * 0.6 + n(vec2(a * 60.0, r * 3.0)) * 0.4;
        vec3 iris = mix(vec3(0.75, 1.5, 0.45), vec3(0.03, 0.30, 0.09), smoothstep(0.05, 0.29, r)) * (0.45 + 0.95 * fib);
        vec3 col = mix(iris, white, smoothstep(0.285, 0.30, r)); col *= 1.0 - 0.75 * smoothstep(0.235, 0.295, r) * step(r, 0.30);
        float pup = 0.05 + 0.012 * sin(uT * 0.7), slit = sqrt(max(0.0, 1.0 - pow(abs(c.y) / 0.25, 1.7))); col *= smoothstep(pup - 0.004, pup + 0.018, abs(c.x) + (1.0 - slit) * pup + max(0.0, abs(c.y) - 0.25)); // the slit of the opening film
        col += vec3(0.9, 0.95, 0.8) * smoothstep(0.045, 0.0, length(c - vec2(-0.09, 0.10))) * 1.2; // wet
        col *= 0.45 + 0.55 * smoothstep(0.0, 0.18, top - q.y); // the shadow of the lid
        float smoke = fb(p * 2.4 + vec2(uT * 0.05, -uT * 0.09)), smoke2 = fb(p * 4.0 - vec2(uT * 0.07, uT * 0.12));
        vec3 lid = vec3(0.10, 0.075, 0.06) * (0.6 + 0.8 * fb(q * vec2(4.0, 14.0)));
        col = mix(lid, col * 1.35, in_);
        col = mix(col, vec3(0.10, 0.17, 0.12) * (0.6 + smoke2), smoothstep(0.42, 0.85, smoke) * 0.62);
        col += vec3(0.10, 0.34, 0.12) * exp(-r * 3.2) * (0.5 + smoke) * uLid;
        col = col * (1.0 + 0.5 * uPow * in_) + vec3(0.05, 0.26, 0.08) * exp(-r * 1.9) * uPow;
        col = mix(col, vec3(1.25, 0.26, 0.15) * dot(col, vec3(0.4, 0.5, 0.3)) + vec3(0.12, 0.0, 0.0) * exp(-r * 2.0), uPain);
        float lead = max(smoothstep(0.95, 0.99, max(abs(cf.x * 2.0 - 1.0), 0.0)), smoothstep(0.94, 0.985, abs(cf.y * 2.0 - 1.0))) * uGlass; col = mix(col * mix(vec3(1.0), 0.75 + 0.5 * vec3(h(cell), h(cell + 3.0), h(cell + 5.0)), 0.35 * uGlass), vec3(0.012), lead * 0.9);
        float rim = length(p * vec2(1.0, 1.6)), e = smoothstep(1.0, 0.72, length(p * vec2(1.02, 1.62) + (smoke - 0.5) * 0.3 * (1.0 - uGlass)));
        col *= 1.0 - 0.7 * smoothstep(0.5, 0.95, rim) * uGlass;
        col = mix(col, vec3(0.13, 0.11, 0.09) * (0.7 + 0.6 * fb(p * 9.0)), smoothstep(0.925, 0.935, rim) * uGlass); // an oval window in an iron frame
        gl_FragColor = vec4(pow(max(col, 0.0), vec3(2.2)) * 1.1, uGlass > 0.5 ? smoothstep(1.0, 0.99, rim) : e * 0.95 * uShow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
export const eyeSample = () => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), eyeMat({ uT: T, uLook: { value: new THREE.Vector2() }, uLid: { value: 1 }, uGlass: { value: 1 }, uPain: { value: 0 }, uShow: { value: 1 }, uPow: { value: 0 } }));
// The Lord: one huge living eye behind smoke and leaded glass. It follows `look` (-1..1) and blinks when it likes.
// In a scene of the story `hold` = { lid, pain } says how far it is open and how much it hurts.
export const LORD_EYE = { look: new THREE.Vector2(), open: 1 };
export function lordEyeMesh(w, h, glass = 1) {
  const u = { uT: T, uLook: { value: new THREE.Vector2() }, uLid: { value: 1 }, uGlass: { value: glass }, uPain: { value: 0 }, uShow: { value: 1 }, uPow: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), eyeMat(u));
  let wait = 4, lid = 1; const look = u.uLook.value, drift = new THREE.Vector2(); let dT = 0;
  const tick = (t, dt) => {
    if ((dT -= dt) < 0) { dT = 1.2 + Math.random() * 3; drift.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.6); }
    look.x += (Math.max(-1, Math.min(1, LORD_EYE.look.x + drift.x)) - look.x) * Math.min(1, dt * 5); look.y += (Math.max(-1, Math.min(1, LORD_EYE.look.y + drift.y)) - look.y) * Math.min(1, dt * 5);
    if ((wait -= dt) < 0) { lid = Math.abs(1 - (-wait / 0.16)); if (wait < -0.32) { wait = 3 + Math.random() * 7; lid = 1; } }
    if (m.own) { u.uShow.value = m.own.show; u.uPow.value = m.own.pow; } // how strong the Lord is by now: own { open, show, pow }
    u.uLid.value = Math.max(0.02, m.hold ? m.hold.lid : lid * (m.own?.open ?? 1)); u.uPain.value = m.hold?.pain || 0;
    if (m.hold) { u.uShow.value = Math.min(1, Math.max(0, (m.hold.lid - 0.03) / 0.2)) * (m.hold.show ?? 1); m.visible = u.uShow.value > 0; } // (its lower lid never rises: a held eye that shuts melts into the smoke)
  };
  R.animated.push(tick); m.tick = tick; m.leave = () => { m.removeFromParent(); m.material.dispose(); m.geometry.dispose(); const i = R.animated.indexOf(tick); if (i >= 0) R.animated.splice(i, 1); };
  return m;
}
