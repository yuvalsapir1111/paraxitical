// PARAXITICAL — static batching (performance).
// An arena or the hamlet is several hundred small pieces that never move, each drawn on its own. Once a scene is built,
// mergeStatic() bakes every still, opaque piece into one mesh per look (material, outline thickness, shadow flags), so
// the whole set is a few dozen draws. Pieces that move or flicker are marked with live() by whoever animates them.
import * as THREE from 'three';

export const live = (o) => { o.userData.live = true; return o; };

const hex = (c) => (c ? c.getHexString() + ':' + c.r.toFixed(4) + c.g.toFixed(4) + c.b.toFixed(4) : '');
// two materials with the same key paint the same
function matKey(m) {
  if (m.userData.isInkOutline) return 'ink:' + m.uuid; // already shared per thickness
  if (!(m.isMeshToonMaterial || m.isMeshBasicMaterial) || m.transparent || m.alphaTest || !m.visible) return null;
  const u = m.userData.u;
  return [m.type, hex(m.color), m.map?.uuid, hex(m.emissive), m.emissiveIntensity, m.side, m.fog, m.toneMapped, m.vertexColors, m.polygonOffset,
    u ? hex(u.uRim.value) + u.uRimStr.value : ''].join('|');
}

const _n = new THREE.Matrix3();
function bake(list, z) { // list: meshes, nearest first; z: the front of the batch, which becomes its origin (draw order)
  let nv = 0, ni = 0;
  for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const uvs = list.every(o => o.geometry.attributes.uv);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), T = uvs ? new Float32Array(nv * 2) : null, I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni);
  let v = 0, k = 0;
  for (const o of list) {
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, e = o.matrixWorld.elements, q = _n.getNormalMatrix(o.matrixWorld).elements;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), w = p.getZ(i), a = (v + i) * 3;
      P[a] = e[0] * x + e[4] * y + e[8] * w + e[12]; P[a + 1] = e[1] * x + e[5] * y + e[9] * w + e[13]; P[a + 2] = e[2] * x + e[6] * y + e[10] * w + e[14] - z;
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
      const mx = q[0] * nx + q[3] * ny + q[6] * nz, my = q[1] * nx + q[4] * ny + q[7] * nz, mz = q[2] * nx + q[5] * ny + q[8] * nz, l = Math.hypot(mx, my, mz) || 1;
      N[a] = mx / l; N[a + 1] = my / l; N[a + 2] = mz / l;
    }
    if (T) T.set(g.attributes.uv.array, v * 2);
    if (g.index) { const J = g.index.array; for (let i = 0; i < J.length; i++) I[k++] = J[i] + v; } else for (let i = 0; i < p.count; i++) I[k++] = v + i;
    v += p.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (T) g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}

// Merge every still piece under `root` (which must sit at the origin). opts.split: a z; what lies wholly behind it goes
// into separate batches, returned in `behind`, so they can be skipped while something hides them.
export function mergeStatic(root, { split = -Infinity } = {}) {
  root.updateMatrixWorld(true);
  const groups = new Map(), still = [];
  const visit = (o) => {
    if (o.userData.live || !o.visible) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.renderOrder === 0 && !Array.isArray(o.material) && o.geometry.attributes.normal && o.matrixWorld.determinant() > 0) {
      const k = matKey(o.material);
      if (k) still.push([o, k]);
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
  const picked = new Set(still.map(s => s[0]));
  const loose = (o) => o.children.every(c => picked.has(c) && loose(c)); // nothing live hangs below it
  const box = new THREE.Box3();
  for (const [o, k] of still) {
    if (!loose(o)) { picked.delete(o); continue; }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    const back = box.max.z < split, key = k + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '') + (back ? 'b' : '') + (o.geometry.attributes.uv ? 'u' : '');
    let g = groups.get(key); if (!g) groups.set(key, g = { list: [], back, z: -Infinity });
    o.userData.front = box.max.z; g.z = Math.max(g.z, box.max.z); g.list.push(o);
  }
  const behind = [];
  let before = 0;
  for (const g of groups.values()) {
    before += g.list.length;
    if (g.list.length < 2) { if (g.back) behind.push(g.list[0]); continue; }
    g.list.sort((a, b) => b.userData.front - a.userData.front); // near to far, so hidden pixels are skipped early
    const m = new THREE.Mesh(bake(g.list, g.z), g.list[0].material);
    m.position.z = g.z; m.castShadow = g.list[0].castShadow; m.receiveShadow = g.list[0].receiveShadow;
    m.userData.batch = g.list.length; m.raycast = () => {};
    for (const o of g.list) o.removeFromParent();
    root.add(m); if (g.back) behind.push(m);
  }
  // groups left empty by the merge
  const sweep = (o) => { for (const c of [...o.children]) { sweep(c); if (c.type === 'Group' && !c.children.length && !c.userData.live) c.removeFromParent(); } };
  sweep(root);
  return { behind, before, after: groups.size };
}
// batches own their geometry: hand it back to the graphics card when the scene goes
export function dropBatches(root) { root.traverse(o => { if (o.userData.batch) o.geometry.dispose(); }); }
