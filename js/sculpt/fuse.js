// PARAXITICAL — one mesh per body (performance).
// A sculpted body is a dozen or more rigid parts hung on joints. Drawn one by one they cost a draw for the paint, one
// for the ink outline and one for the shadow each: some 35 per fighter, several hundred in a busy fight. Here the parts
// are merged into one geometry whose vertices remember their joint, and the vertex shader places each part with its
// joint's matrix, so a whole fighter is three draws. The paint, the pattern and the outline are the same to the pixel.
// Cutting a limb off (release) collapses that limb's joints here and hands the piece its own small fused mesh.
import * as THREE from 'three';
import { sculptMat, INK } from './look.js';

export const MAX_BONES = 24;

// placed by joint: three vec4 rows per bone, written each frame by updateMatrixWorld
export const BONES_GLSL = `
attribute vec4 aFx; // surface pattern, bone, outline thickness in 1/2000
uniform vec4 uB[${MAX_BONES * 3}];
vec3 boneP(vec3 p){ int b = int(aFx.y + 0.5) * 3; vec4 q = vec4(p, 1.0); return vec3(dot(uB[b], q), dot(uB[b+1], q), dot(uB[b+2], q)); }
vec3 boneN(vec3 n){ int b = int(aFx.y + 0.5) * 3; vec3 r0 = uB[b].xyz, r1 = uB[b+1].xyz, r2 = uB[b+2].xyz;
  return normalize(vec3(dot(cross(r1, r2), n), dot(cross(r2, r0), n), dot(cross(r0, r1), n)) + vec3(1e-20)); }
`;

export function depthMat(uB) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uB = uB;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + BONES_GLSL)
      .replace('#include <begin_vertex>', 'vec3 transformed = boneP(position);');
  };
  m.customProgramCacheKey = () => 'hb25-fused-depth';
  return m;
}
const INK_VS = `#include <fog_pars_vertex>
${BONES_GLSL}
void main(){ vec4 mvPosition = viewMatrix * vec4(boneP(position), 1.0); vec3 n = normalize(mat3(viewMatrix) * boneN(normal));
  mvPosition.xyz += n * (aFx.z * 0.0005) * (1.0 + -mvPosition.z*0.035); gl_Position = projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const INK_FS = `#include <fog_pars_fragment>
uniform vec3 uC; void main(){ gl_FragColor = vec4(uC,1.0);
#include <fog_fragment>
}`;
export function inkMat(uB) {
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.fog); u.uC = { value: INK }; u.uB = uB;
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: INK_VS, fragmentShader: INK_FS, side: THREE.BackSide, shadowSide: THREE.BackSide, fog: true });
}

// ---- merged geometry, shared by every body built from the same parts ----
const CACHE = new Map(), CACHE_MAX = 60;
// bytes 0..1 or -1..1 kept as they are when the part is already packed that way (pack.js), else converted
function bytes(at, n, signed) {
  const src = at.array, k = at.itemSize, raw = !(src instanceof Float32Array), s = signed ? 127 : 255;
  const out = signed ? new Int8Array(n * 4) : new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) out[i * 4 + c] = raw ? src[i * k + c] : Math.round(Math.max(signed ? -1 : 0, Math.min(1, src[i * k + c])) * s);
    if (!signed) out[i * 4 + 3] = 255;
  }
  return out;
}
// parts: [{ id, geo, bone, thick }]
function mergeParts(key, parts) {
  const hit = CACHE.get(key);
  if (hit) { CACHE.delete(key); CACHE.set(key, hit); return hit; }
  let nv = 0, ni = 0;
  for (const p of parts) { nv += p.geo.attributes.position.count; ni += p.geo.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), col = new Uint8Array(nv * 4), fx = new Uint8Array(nv * 4);
  const idx = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), radius = new Float32Array(MAX_BONES);
  let v = 0, o = 0;
  for (const p of parts) {
    const a = p.geo.attributes, n = a.position.count, P = a.position.array, I = p.geo.index.array, pat = a.aPat.array, th = Math.round(p.thick * 2000);
    pos.set(P, v * 3); nor.set(bytes(a.normal, n, true), v * 4); col.set(bytes(a.color, n, false), v * 4);
    let r = radius[p.bone] ** 2;
    for (let i = 0; i < n; i++) {
      const w = (v + i) * 4; fx[w] = pat[i]; fx[w + 1] = p.bone; fx[w + 2] = th;
      const d = P[i * 3] ** 2 + P[i * 3 + 1] ** 2 + P[i * 3 + 2] ** 2; if (d > r) r = d;
    }
    radius[p.bone] = Math.sqrt(r);
    for (let i = 0; i < I.length; i++) idx[o + i] = I[i] + v;
    v += n; o += I.length;
  }
  // the outline and the shadow share the vertices but use the lighter triangle lists baked with the models (tools/art3d/low.mjs)
  let nl = 0; for (const p of parts) nl += (p.geo.userData.low || p.geo.index.array).length;
  const low = new idx.constructor(nl);
  v = o = 0;
  for (const p of parts) { const I = p.geo.userData.low || p.geo.index.array; for (let i = 0; i < I.length; i++) low[o + i] = I[i] + v; v += p.geo.attributes.position.count; o += I.length; }
  const g = new THREE.BufferGeometry(), lo = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  for (const k in g.attributes) if (k !== 'color') lo.setAttribute(k, g.attributes[k]);
  lo.setIndex(new THREE.BufferAttribute(low, 1)); lo.boundingSphere = new THREE.Sphere();
  g.userData.low = lo;
  g.userData.radius = radius;
  g.boundingSphere = new THREE.Sphere(); // the live one is on the mesh
  CACHE.set(key, g);
  if (CACHE.size > CACHE_MAX) { const [k, old] = CACHE.entries().next().value; CACHE.delete(k); old.dispose(); old.userData.low.dispose(); } // a body still using it uploads it again
  return g;
}

export class FusedBody extends THREE.Mesh {
  // parts: [{ id, geo, joint, thick, off }]; key names this exact set; u: the body's flash uniforms, shared with its pieces
  constructor(key, parts, u) {
    const joints = [], bones = [];
    for (const p of parts) { // one bone per joint (and per offset: the shield sits a little off its joint)
      let b = bones.findIndex(q => q.joint === p.joint && q.off === p.off);
      if (b < 0) { b = bones.length; bones.push({ joint: p.joint, off: p.off, cut: false }); joints.push(p.joint); }
      p.bone = b;
    }
    const uB = { value: new Float32Array(MAX_BONES * 12) };
    const mat = sculptMat({ bones: uB, u });
    super(mergeParts(key, parts), mat);
    this.fusedKey = key; this.parts = parts; this.bones = bones; this.uB = uB; this.u = u;
    this.isFused = true;
    this.receiveShadow = true;
    this.boundingSphere = new THREE.Sphere();
    this.matrixAutoUpdate = false; this.raycast = () => {};
    const o = this.ink = new THREE.Mesh(this.geometry.userData.low, inkMat(uB)); // the outline also casts the body's shadow
    o.castShadow = true; o.customDepthMaterial = depthMat(uB);
    o.boundingSphere = this.boundingSphere; o.matrixAutoUpdate = false; o.updateWorldMatrix = () => {}; o.raycast = () => {};
    this.add(o);
  }

  updateWorldMatrix() {} // it lives in world space whatever it hangs from (Object3D.attach would move it a second time)
  // Runs after the joints it follows: it is always added last to the body (or to the cut-off piece).
  updateMatrixWorld() {
    const d = this.uB.value, B = this.bones, R = this.geometry.userData.radius;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0, o = 0; i < B.length; i++, o += 12) {
      const b = B[i];
      if (b.cut) continue; // left at zero: the part collapses to nothing
      const e = b.joint.matrixWorld.elements;
      // joint matrix x a quarter turn about y (the sculpts face +x, the bodies +z)
      d[o] = e[8]; d[o + 1] = e[4]; d[o + 2] = -e[0]; d[o + 3] = e[12];
      d[o + 4] = e[9]; d[o + 5] = e[5]; d[o + 6] = -e[1]; d[o + 7] = e[13];
      d[o + 8] = e[10]; d[o + 9] = e[6]; d[o + 10] = -e[2]; d[o + 11] = e[14];
      const f = b.off;
      if (f) for (let r = o; r < o + 12; r += 4) d[r + 3] += d[r] * f.x + d[r + 1] * f.y + d[r + 2] * f.z;
      const s = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
      const r = R[i] * s + 0.06, x = d[o + 3], y = d[o + 7], z = d[o + 11];
      if (x - r < x0) x0 = x - r; if (y - r < y0) y0 = y - r; if (z - r < z0) z0 = z - r;
      if (x + r > x1) x1 = x + r; if (y + r > y1) y1 = y + r; if (z + r > z1) z1 = z + r;
    }
    const S = this.boundingSphere;
    if (x1 < x0) { S.radius = -1; return; } // everything was cut off
    S.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    S.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
  }

  // `piece` (an Object3D below which some of the joints hang) is about to leave the body: its parts go with it,
  // as a fused mesh of their own. Returns that mesh, or null when none of the parts here belong to it.
  release(piece) {
    const under = (j) => { for (; j; j = j.parent) if (j === piece) return true; return false; };
    const gone = this.parts.filter(p => !this.bones[p.bone].cut && under(p.joint));
    if (!gone.length) return null;
    for (const p of gone) { const b = p.bone; this.bones[b].cut = true; this.uB.value.fill(0, b * 12, b * 12 + 12); }
    if (this.bones.every(b => b.cut)) this.removeFromParent();
    const f = new FusedBody(this.fusedKey + '|' + gone.map(p => p.id).join(','), gone.map(p => ({ ...p })), this.u);
    f.ink.castShadow = this.ink.castShadow;
    piece.add(f);
    return f;
  }
}
