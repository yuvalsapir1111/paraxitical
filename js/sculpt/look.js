// PARAXITICAL, The Cursed Reliquary: how the Blender models are lit and painted.
// Vertex colours carry the paint (with the soft contact shadows Blender baked in), and a pattern number per vertex
// picks a close-up surface (rings of mail, wool, cracked skin, rust...) from one texture array. One warm candle key
// light, a cold rim from the fog behind, and nothing green unless it is magic.
import * as THREE from 'three';
import { BONES_GLSL } from './fuse.js';
import { getBytes } from '../engine/load.js';

// per surface, in the order of PAT in tools/blender/kit.py:
// none mail quilt wood metal skin cloth stone leather hair chitin bone fur wet gold
const SCALE = [3, 5, 3.6, 2.6, 3, 4.5, 3.6, 0.9, 4.5, 6, 3.4, 4, 5, 5, 3.4]; // tiles per metre
const ROUGH = [0.55, 0.4, 0.92, 0.78, 0.4, 0.56, 0.95, 0.88, 0.6, 0.62, 0.34, 0.52, 0.86, 0.2, 0.34];
const METAL = [0, 0.7, 0, 0, 0.72, 0, 0, 0, 0, 0, 0.18, 0, 0, 0, 0.8];
const BUMP = [0.3, 1, 0.7, 0.8, 0.8, 0.55, 0.8, 0.9, 0.7, 0.8, 0.7, 0.6, 0.8, 0.6, 0.6];
const glf = (a) => `float[15](${a.map(v => v.toFixed(3)).join(',')})`;

// the close-up surfaces: a flat grey stand-in until the file is in
const LAYERS = 15, SIZE = 256;
function surfaces() {
  const t = new THREE.DataArrayTexture(new Uint8Array(LAYERS * 4).fill(128), 1, 1, LAYERS);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  return t;
}
export const U = {
  uSurf: { value: surfaces() },
  uCandleV: { value: new THREE.Vector3(-0.4, 0.6, 0.7) }, uMoonV: { value: new THREE.Vector3(0.4, 0.5, -0.75) }, // in the camera's space
  uWarm: { value: new THREE.Color(1.0, 0.62, 0.33) }, uCold: { value: new THREE.Color(0.3, 0.42, 0.62) },
  uRimStr: { value: 0.6 },
  uNow: { value: 0 }, // seconds, for whatever moves on a body by itself (boiling skin)
};
export async function loadSurfaces(url) {
  const bmp = await createImageBitmap(new Blob([await getBytes(url)]));
  const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE * LAYERS;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0); bmp.close?.();
  const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, SIZE, SIZE * LAYERS).data.buffer), SIZE, SIZE, LAYERS);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  U.uSurf.value.dispose(); U.uSurf.value = t;
}
// where the candle and the moon stand, seen from the camera (each frame, js/engine/render.js)
const CANDLE = new THREE.Vector3(-0.5, 0.75, 0.62).normalize(), MOON = new THREE.Vector3(0.45, 0.5, -0.8).normalize();
export function aimLook(camera) {
  U.uNow.value = performance.now() / 1000 % 3600;
  U.uCandleV.value.copy(CANDLE).transformDirection(camera.matrixWorldInverse);
  U.uMoonV.value.copy(MOON).transformDirection(camera.matrixWorldInverse);
}

// A colour that can never spoil the picture. Bloom smears one invalid pixel over the whole screen as black, and Windows
// drivers drop isnan() as an 'optimisation', so this looks at the number's bits instead.
export const SAFE_GLSL = `
vec3 safeCol(vec3 c){ return mix(clamp(c, 0.0, 60.0), vec3(0.02), equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }`;
export const SURFACE_GLSL = SAFE_GLSL + `
precision highp sampler2DArray;
uniform sampler2DArray uSurf; uniform vec3 uCandleV; uniform vec3 uMoonV; uniform vec3 uWarm; uniform vec3 uCold; uniform float uRimStr;
const float S_SCALE[15] = ${glf(SCALE)}; const float S_ROUGH[15] = ${glf(ROUGH)}; const float S_METAL[15] = ${glf(METAL)}; const float S_BUMP[15] = ${glf(BUMP)};
// the surface at a point, seen along the axis it faces most (two axes blended): slope in xyz, paint in w
vec4 surface(vec3 p, vec3 n, int k){
  vec3 q = p * S_SCALE[k], w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z + 1e-5; float L = float(k); vec4 r = vec4(0.0);
  if (w.x > 0.12) { vec3 t = texture(uSurf, vec3(q.zy, L)).xyz; r += w.x * vec4(0.0, t.y - 0.5, t.x - 0.5, t.z); }
  if (w.y > 0.12) { vec3 t = texture(uSurf, vec3(q.xz, L)).xyz; r += w.y * vec4(t.x - 0.5, 0.0, t.y - 0.5, t.z); }
  if (w.z > 0.12) { vec3 t = texture(uSurf, vec3(q.xy, L)).xyz; r += w.z * vec4(t.x - 0.5, t.y - 0.5, 0.0, t.z); }
  return r / (step(0.12, w.x) * w.x + step(0.12, w.y) * w.y + step(0.12, w.z) * w.z);
}`;

const flash0 = () => ({ uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(0xffffff) }, uGlow: { value: 0 }, uGlowColor: { value: new THREE.Color(0x7dff8a) }, uAge: { value: 0 }, uHeat: { value: 0 }, uGore: { value: 0 } });
// One material for every modelled part.
// opts.bones: the joint matrices of a fused body (js/sculpt/fuse.js), whose vertices are placed by their joint;
// opts.u: flash, glow and age uniforms to share with another material
export function sculptMat(opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.emissiveIntensity ?? 1; }
  m.userData.u = Object.assign(flash0(), opts.u);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, m.userData.u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
${opts.bones ? BONES_GLSL : 'attribute float aPat;'}
varying float vPat; varying vec3 vObj; varying vec3 vObjN; varying mat3 vPart;
uniform float uHeat; uniform float uNow; varying float vBlis; uniform float uGore; varying float vGore;
// Boil: blisters that swell on the body and burst, each in its own time (0..1)
float blister(vec3 p, float size){
  vec3 q = p * size, c = floor(q); float h = fract(sin(dot(c, vec3(12.99, 78.23, 37.72))) * 43758.55), g = fract(h * 91.7);
  float t = fract(uNow * (0.9 + g * 0.9) + h * 7.0), up = smoothstep(0.0, 0.75, t) * (1.0 - smoothstep(0.86, 0.95, t));
  return smoothstep(0.52, 0.12, length(q - c - 0.5 - 0.18 * (vec3(h, g, fract(g * 57.3)) - 0.5))) * up * step(0.25, g);
}`)
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = pow(vColor.rgb, vec3(2.2));') // stored as seen on screen
      .replace('#include <beginnormal_vertex>', opts.bones ? 'vec3 objectNormal = boneN(normal);' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vObj = position; vObjN = normal;
${opts.bones ? 'transformed = boneP(position); vPat = aFx.x; vGore = uGore * aFx.w / 255.0; vPart = mat3(viewMatrix) * mat3(boneN(vec3(1,0,0)), boneN(vec3(0,1,0)), boneN(vec3(0,0,1)));' : 'vPat = aPat; vGore = uGore; vPart = mat3(normalize(normalMatrix * vec3(1,0,0)), normalize(normalMatrix * vec3(0,1,0)), normalize(normalMatrix * vec3(0,0,1)));'}`);
    // (after the place of the vertex is known: it is pushed out along its own normal)
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `vBlis = 0.0;
if (uHeat > 0.01) { vBlis = max(blister(position, 7.0), 0.75 * blister(position + 3.7, 12.0)); transformed += objectNormal * vBlis * 0.085 * smoothstep(0.35, 0.95, uHeat); }
#include <project_vertex>`);
    if (opts.bones) sh.uniforms.uB = opts.bones;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uFlash; uniform vec3 uFlashColor; uniform float uGlow; uniform vec3 uGlowColor; uniform float uAge; uniform float uHeat; uniform float uNow; varying float vBlis; varying float vGore;
varying float vPat; varying vec3 vObj; varying vec3 vObjN; varying mat3 vPart;
${SURFACE_GLSL}
int kPat; vec4 sSurf; float sWet;
// the blood of the fight (uGore): splashes that grow and run together
float gH(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(gH(i), gH(i + e.yxx), f.x), mix(gH(i + e.xyx), gH(i + e.yyx), f.x), f.y), mix(mix(gH(i + e.xxy), gH(i + e.yxy), f.x), mix(gH(i + e.xyy), gH(i + e.yyy), f.x), f.y), f.z); }
float splash(vec3 p, float g){ float n = 0.62 * gN(p * vec3(9.0, 6.0, 9.0)) + 0.38 * gN(p * vec3(27.0, 15.0, 27.0) + 5.0); return smoothstep(0.0, 0.1, n - 0.77 + g * 0.6); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  kPat = clamp(int(vPat + 0.5), 0, 14); sSurf = surface(vObj, normalize(vObjN), kPat);
  diffuseColor.rgb *= pow(max(sSurf.w * 2.0, 0.0), 1.5);
  { float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); // the years: hair goes grey, skin pale and blotched
    if (kPat == 9) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.41, 0.39) * (0.35 + 1.2 * sSurf.w), uAge * 0.9);
    else if (kPat == 5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * vec3(1.12, 1.04, 0.94), uAge * 0.55) * (1.0 - uAge * 0.5 * smoothstep(0.53, 0.42, sSurf.w));
    if (kPat == 5 && uAge > 0.02) { // and old wounds
      vec3 q = vObj * vec3(38.0, 31.0, 34.0); float sc = smoothstep(0.985, 1.0, sin(q.x + q.y * 0.7 + sin(q.z) * 1.4)) * smoothstep(0.55, 0.8, sin(q.x * 0.31 + 2.0) * sin(q.y * 0.27) * 0.5 + 0.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.09, 0.07), sc * uAge * 0.8); } }
  sWet = vGore > 0.01 ? splash(vObj, vGore) * (0.6 + 0.4 * vGore) : 0.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.095, 0.005, 0.005) * (0.55 + 0.9 * sSurf.w), sWet * 0.92);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(S_ROUGH[kPat] + (0.5 - sSurf.w) * 0.5, 0.12, 1.0); roughnessFactor = mix(roughnessFactor, 0.3, sWet * 0.8);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = S_METAL[kPat] * smoothstep(0.2, 0.5, sSurf.w) * (1.0 - 0.85 * sWet);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal - vPart * sSurf.xyz * (S_BUMP[kPat] * 1.5));')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { // what polished things mirror, without a mirror: candlelight on one side, fog on the other
    vec3 nV = normalize(vViewPosition), rV = reflect(-nV, normal);
    float a = dot(rV, uCandleV) * 0.5 + 0.5, b = dot(rV, uMoonV) * 0.5 + 0.5, sharp = mix(14.0, 2.5, roughnessFactor);
    vec3 env = uWarm * pow(max(a, 0.0), sharp) * 1.3 + uCold * pow(max(b, 0.0), sharp) * 0.9 + vec3(0.02, 0.022, 0.028);
    float f = pow(1.0 - clamp(dot(normal, nV), 0.0, 1.0), 4.0);
    reflectedLight.indirectSpecular += env * (material.specularColor + (1.0 - material.specularColor) * f * 0.35 * (1.0 - roughnessFactor)) * (1.15 - roughnessFactor);
    if (kPat == 5 || kPat == 13) reflectedLight.indirectDiffuse += material.diffuseColor * vec3(0.5, 0.12, 0.05) * pow(clamp(dot(normal, uCandleV) * 0.5 + 0.5, 0.0, 1.0), 2.0) * 0.35; // light soaking through skin
  }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
{
  vec3 v = normalize(vViewPosition); float nv = 1.0 - clamp(abs(dot(normal, v)), 0.0, 1.0);
  gl_FragColor.rgb += uCold * (0.25 + diffuseColor.rgb) * pow(nv, 3.0) * smoothstep(-0.35, 0.7, dot(normal, uMoonV)) * uRimStr; // the fog's cold edge, so every fighter stands out
  gl_FragColor.rgb += uGlowColor * uGlow * (0.12 + pow(nv, 2.0) * 1.8);
  if (uHeat > 0.01) { // Boil: the whole body reddens, then glows from inside, and its blisters are the hottest
    float l = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)), s = 0.5 + 0.5 * sin(vObj.x * 23.0 + uNow * 5.0 + 2.0 * sin(vObj.y * 17.0 - uNow * 4.0)), b = vBlis * smoothstep(0.3, 0.8, uHeat);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(l * 1.45 + 0.03, l * 0.13, l * 0.09), min(1.0, uHeat * 1.6) * 0.94);
    gl_FragColor.rgb += uHeat * uHeat * (vec3(0.2, 0.004, 0.001) * (0.3 + 0.7 * s) + vec3(0.75, 0.05, 0.01) * pow(nv, 2.5)) + b * b * vec3(0.85, 0.2, 0.05);
  }
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlashColor * 0.42, uFlash * 0.62);
  gl_FragColor.rgb = safeCol(gl_FragColor.rgb); // a sliver with no normal gives an invalid colour
}`);
  };
  m.customProgramCacheKey = () => 'reliquary' + (opts.emissive ? 'e' : '') + (opts.bones ? 'f' : '');
  return m;
}

const SHARED = { mat: null };
export function partMesh(geo, { mat } = {}) {
  const m = new THREE.Mesh(geo, mat || (SHARED.mat ||= sculptMat()));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
