// PARAXITICAL — the weather over an arena (December 31, Yuval): the same place under thick fog, rain or a red dusk. It is only a look and changes
// nothing in the fight. Which weathers a place knows is in js/game/data.js (SKIES); a job gets its own when the map is made (Game.skyFor).
// Everything is done with numbers that the sets' own programs read (WX), so a weather builds no new program and costs next to nothing; only
// the rain is one thing more to draw. Whatever is staged next begins with a clear sky again (js/world/scenes.js stage).
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { GFX } from '../engine/gfx.js';
import { rainSound } from '../engine/audio.js';
import { U } from '../sculpt/look.js';

const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) }), T = { value: 0 };
// uTint: the light on the set. uWxAir: the colour of the fog and how far it takes the place of the set's own. uFog: more fog, how much nearer it begins,
// and how much thicker the mist on the floor is. uWet: how wet the floor is, and whether drops ring in it. uSkyC: a colour that the painted sky takes on. uSkyF: a haze before it
export const WX = { uTint: { value: new THREE.Color(1, 1, 1) }, uWxAir: v4(), uFog: { value: new THREE.Vector3(0, 0, 1) }, uWet: { value: new THREE.Vector2() }, uWxT: T, uSkyC: v4(), uSkyF: v4() };
const LOOKS = {
  clear: { tint: [1, 1, 1], air: [0, 0, 0, 0], fog: [0, 0, 1], wet: [0, 0], sky: [0, 0, 0, 0], haze: [0, 0, 0, 0] },
  fog: { tint: [0.92, 0.95, 0.98], air: [0.36, 0.41, 0.44, 0.55], fog: [0.42, 3.6, 1.9], wet: [0, 0], sky: [0.9, 1, 1.05, 0.5], haze: [0.075, 0.088, 0.098, 0.72] },
  rain: { tint: [0.74, 0.84, 0.98], air: [0.2, 0.28, 0.36, 0.5], fog: [0.14, 1.2, 1.2], wet: [1, 1], sky: [0.5, 0.6, 0.74, 0.7], haze: [0.03, 0.04, 0.052, 0.4] },
  dusk: { tint: [1.28, 0.74, 0.6], air: [0.62, 0.17, 0.09, 0.8], fog: [0.04, 0.4, 1], wet: [0, 0], sky: [3.3, 0.86, 0.46, 0.92], haze: [0, 0, 0, 0] },
};
// the fighters stand in the same light: the colour of the edge round them, of the moon behind and of the air. Never its strength, so they are as easy to see
const EDGE = { clear: [[0.3, 0.42, 0.62], 0x86a8e0, 0x7f95ba], dusk: [[0.68, 0.3, 0.2], 0xf08a62, 0xa88c8c] };
let RAIN = null, now = 'clear';

// inside: an arena under a roof
export function setWeather(kind = 'clear', inside = false) {
  const L = LOOKS[kind] || LOOKS.clear, E = EDGE[kind] || EDGE.clear; now = LOOKS[kind] ? kind : 'clear';
  WX.uTint.value.setRGB(...L.tint); WX.uWxAir.value.fromArray(L.air); WX.uFog.value.fromArray(L.fog); WX.uWet.value.set(L.wet[0], GFX.low ? 0 : L.wet[1]); WX.uSkyC.value.fromArray(L.sky); WX.uSkyF.value.fromArray(L.haze);
  if (inside && now === 'fog') { WX.uWxAir.value.w = 0.6; WX.uFog.value.set(0.3, 4, 2.3); } // (a hall is not deep: its fog has to begin nearer)
  U.uCold.value.setRGB(...E[0]); R.moonLight?.color.setHex(E[1]); R.hemi?.color.setHex(E[2]);
  rainSound(now === 'rain'); if (now === 'clear') return;
  if (now === 'rain') { RAIN ||= rain(); RAIN.geometry.instanceCount = GFX.low ? 170 : 520; R.world.add(RAIN); }
  R.animated.push((t) => { T.value = t % 1000; });
}
export const weatherNow = () => now;

// the rain in one draw: thin streaks that fall in the card itself, always round the camera. Most of it falls behind the fighters, and what falls before them is faint
export function rain(n = 520) {
  const g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) at[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: T }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aAt; varying float vA; uniform float uT;
      void main(){ float z = mix(-11.0, 2.2, aAt.z), fall = fract(aAt.y - uT * (1.15 + 0.5 * aAt.w)), w = 34.0, len = 0.5 + 0.35 * aAt.w;
        vec3 p = vec3(cameraPosition.x + (fract(aAt.x - cameraPosition.x / w) - 0.5) * w, fall * 11.0 - 0.3, z);
        p.x += (p.y + position.y * len) * 0.11 + position.x * (0.009 + 0.007 * aAt.w); p.y += position.y * len;
        vA = position.y * (z > 0.0 ? 0.16 : mix(0.28, 0.42, smoothstep(-11.0, -2.0, z))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(0.62, 0.72, 0.84, vA); }' }));
  m.frustumCulled = false; m.renderOrder = 4; m.name = 'rain'; return m;
}

// read by the sets' own program (js/world/set25.js)
export const WX_GLSL = `uniform vec3 uTint; uniform vec4 uWxAir; uniform vec3 uFog; uniform vec2 uWet; uniform float uWxT;
float wh(vec2 p){ p = fract(p * vec2(0.3183, 0.3678) + 0.1); p += dot(p, p + 19.19); return fract(p.x * p.y * 97.3); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
// drops that ring in the wet floor: one in each field, each in its own time
float drops(vec2 p){ vec2 i = floor(p), f = fract(p) - 0.5; float h = wh(i), t = fract(uWxT * (1.1 + h) + h * 9.0), d = length(f - (vec2(h, fract(h * 57.0)) - 0.5) * 0.5); return smoothstep(0.045, 0.0, abs(d - t * 0.24)) * (1.0 - t) * (1.0 - t); }`;
