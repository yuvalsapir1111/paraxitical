// PARAXITICAL — one draw for many small things (performance): the glows (eyes, candles, lanterns, windows) and the
// blob shadows under the fighters. Each stays an ordinary THREE.Sprite or disc in the scene, moved, scaled, tinted,
// faded or hidden by its owner as before; it only stops drawing itself. While the scene places its objects each frame,
// every claimed one reports in, and one instanced mesh per texture draws them all.
import * as THREE from 'three';
import { R } from './render.js';

const FOG_V = '\n#include <fog_pars_vertex>', FOG_F = '\n#include <fog_pars_fragment>';
const GLOW_VS = `attribute vec4 iPos; attribute vec4 iCol; attribute float iSizeY; varying vec2 vUv; varying vec4 vCol; ${FOG_V}
void main() {
  vUv = uv; vCol = iCol;
  vec4 mvPosition = viewMatrix * vec4(iPos.xyz, 1.0);
  mvPosition.xy += position.xy * vec2(iPos.w, iSizeY);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const GLOW_FS = `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol; ${FOG_F}
void main() {
  gl_FragColor = texture2D(map, vUv) * vCol;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
const DISC_VS = `attribute vec4 iPos; attribute float iOp; varying float vOp; ${FOG_V}
void main() {
  vOp = iOp;
  vec4 mvPosition = viewMatrix * vec4(iPos.x + position.x * iPos.w, iPos.y, iPos.z - position.y * iPos.w, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const DISC_FS = `varying float vOp; ${FOG_F}
void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, vOp);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const swarms = new Map();
class Swarm extends THREE.Mesh {
  constructor(base, mat, attrs) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    super(g, mat);
    this.isSwarm = true; this.attrs = attrs; this.cap = 0; this.list = []; this.turn = 1;
    this.frustumCulled = false; this.matrixAutoUpdate = false; this.raycast = () => {};
    this.grow(64);
  }
  grow(cap) {
    for (const [n, k] of this.attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * k), k); a.setUsage(THREE.DynamicDrawUsage); this.geometry.setAttribute(n, a); this[n] = a; }
    if (this.cap) this.geometry.dispose(); // the old, smaller buffers
    this.cap = cap;
  }
  // last in the scene: everything claimed has been placed and has reported in
  updateMatrixWorld() {
    const L = this.list, n = L.length;
    if (n > this.cap) this.grow(Math.ceil(n / 64) * 64 + 64);
    let k = 0;
    for (let i = 0; i < n; i++) if (shown(L[i])) this.write(L[i], k++);
    L.length = 0; this.turn++;
    this.visible = k > 0; this.geometry.instanceCount = k;
    if (k) for (const [name, w] of this.attrs) { const a = this[name]; a.clearUpdateRanges(); a.addUpdateRange(0, k * w); a.needsUpdate = true; }
  }
}
const shown = (o) => { if (o.material.opacity <= 0) return false; for (; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; };

class Glows extends Swarm {
  constructor(m) {
    super(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: m.map } },
      vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: m.fog }), [['iPos', 4], ['iCol', 4], ['iSizeY', 1]]);
  }
  write(o, k) {
    const e = o.matrixWorld.elements, p = this.iPos.array, c = this.iCol.array, m = o.material, i = k * 4;
    p[i] = e[12]; p[i + 1] = e[13]; p[i + 2] = e[14]; p[i + 3] = Math.hypot(e[0], e[1], e[2]);
    this.iSizeY.array[k] = Math.hypot(e[4], e[5], e[6]);
    c[i] = m.color.r; c[i + 1] = m.color.g; c[i + 2] = m.color.b; c[i + 3] = m.opacity;
  }
}
class Discs extends Swarm {
  constructor() {
    super(new THREE.CircleGeometry(1, 16), new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      vertexShader: DISC_VS, fragmentShader: DISC_FS, transparent: true, depthWrite: false, fog: true }), [['iPos', 4], ['iOp', 1]]);
  }
  write(o, k) {
    const e = o.matrixWorld.elements, p = this.iPos.array, i = k * 4;
    p[i] = e[12]; p[i + 1] = e[13]; p[i + 2] = e[14]; p[i + 3] = Math.hypot(e[0], e[1], e[2]) * o.userData.radius;
    this.iOp.array[k] = o.material.opacity;
  }
}
function swarmFor(key, make) {
  let s = swarms.get(key);
  if (!s) swarms.set(key, s = make());
  if (s.parent !== R.scene) R.scene.add(s); // after the world, the actors and the effects
  return s;
}
function claim(o, s) {
  if (o.userData.swarm) return;
  o.userData.swarm = s;
  o.layers.disableAll(); // no camera draws it on its own any more
  o.updateMatrixWorld = function (force) { Object.getPrototypeOf(o).updateMatrixWorld.call(this, force); const s = this.userData.swarm; if (this.userData.told !== s.turn) { this.userData.told = s.turn; s.list.push(this); } }; // once a frame, however often it is placed
}
// additive, depth-tested glows in the main scene (not in a portrait's or the shop's own little scene)
export function claimGlows(root) {
  root.traverse(o => {
    const m = o.material;
    if (!o.isSprite || o.userData.swarm || o.renderOrder !== 0 || !m.map || m.blending !== THREE.AdditiveBlending || m.depthWrite || !m.depthTest || m.rotation) return;
    claim(o, swarmFor('glow' + m.map.uuid + m.fog, () => new Glows(m)));
  });
}
export function claimDisc(o, radius) { o.userData.radius = radius; claim(o, swarmFor('disc', () => new Discs())); }
// one of each, to build their programs ahead of time (js/engine/warm.js)
export const swarmSamples = () => [new Glows({ map: null, fog: false }), new Discs()];
