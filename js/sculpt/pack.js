// PARAXITICAL 2.5D — a compact file format for baked sculpt meshes (written by tools/art3d/bake.mjs, read by dress25.js).
// One .bin per model, gzipped: [uint32 header length][header JSON][pad to 4][data]. Each part's vertices are 16 bytes
// (position as int16 within the part's box, normal int8, pattern id, colour RGB uint8), coded with its triangles by
// meshoptimizer (with a lighter triangle list for the outline and shadow, tools/art3d/low.mjs): about a third of the size of the plain numbers, nothing lost, and unpacked in a millisecond or two.
import * as THREE from 'three';
import { MeshoptDecoder } from '../lib/meshopt_decoder.js';

const pad4 = (n) => (n + 3) & ~3;
const STRIDE = 16; // x y z (int16), 0, nx ny nz (int8), pattern, r g b, 0

// quantise a BufferGeometry's floats: { n, min, span, verts, index }
export function quantise(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, A = g.attributes.aPat.array;
  const n = P.length / 3, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < min[k]) min[k] = v; if (v > max[k]) max[k] = v; }
  const span = max.map((m, k) => Math.max(1e-6, m - min[k]));
  const verts = new Uint8Array(n * STRIDE), S = new Int16Array(verts.buffer), B = new Int8Array(verts.buffer);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      S[i * 8 + k] = Math.round(((P[i * 3 + k] - min[k]) / span[k]) * 65535 - 32768);
      B[i * 16 + 8 + k] = Math.round(Math.max(-1, Math.min(1, N[i * 3 + k])) * 127);
      verts[i * 16 + 12 + k] = Math.round(Math.max(0, Math.min(1, C[i * 3 + k])) * 255);
    }
    verts[i * 16 + 11] = A[i];
  }
  return { n, min, span, verts, index: Uint32Array.from(g.index.array) };
}

// parts: { name: quantise(geometry) (.low: the lighter triangle list, if it has one) }, meta: any JSON, E: MeshoptEncoder (tools only, the game never packs) -> ArrayBuffer
export function pack(parts, meta, E) {
  const head = { v: 2, meta, parts: {} }, chunks = []; let off = 0;
  const push = (arr) => { const o = off; chunks.push(arr); off += arr.byteLength; return [o, arr.byteLength]; };
  for (const [name, q] of Object.entries(parts)) {
    const index = q.index.slice(), [remap, n] = E.reorderMesh(index, true, true); // the order the graphics card (and the coder) likes
    if (q.front) { // a film set is only ever seen from the front: its near parts are drawn first, so what they hide costs nothing
      const T = 96, runs = []; const zAt = (i) => q.zOf[i], old = new Uint32Array(n); remap.forEach((j, i) => { if (j !== 0xffffffff) old[j] = i; });
      for (let s = 0; s < index.length; s += T) { const t = index.slice(s, s + T); let z = 0; for (const j of t) z += zAt(old[j]); runs.push([z / t.length, t]); }
      runs.sort((a, b) => b[0] - a[0]); let o = 0; for (const [, t] of runs) { index.set(t, o); o += t.length; }
    }
    const verts = new Uint8Array(n * STRIDE);
    for (let i = 0; i < q.n; i++) if (remap[i] !== 0xffffffff) verts.set(q.verts.subarray(i * STRIDE, (i + 1) * STRIDE), remap[i] * STRIDE);
    const low = q.low?.map(i => remap[i]); // the same vertices, fewer triangles, put in a good drawing order too
    if (low) { const [to, m] = E.reorderMesh(low, true, true), back = new Uint32Array(m); to.forEach((j, i) => { if (j !== 0xffffffff) back[j] = i; }); for (let i = 0; i < low.length; i++) low[i] = back[low[i]]; }
    head.parts[name] = { n, ni: index.length, min: q.min, span: q.span,
      vb: push(E.encodeVertexBufferLevel(verts, n, STRIDE, 2, 1)), ib: push(E.encodeIndexBuffer(new Uint8Array(index.buffer), index.length, 4)),
      ...(low ? { nl: low.length, lb: push(E.encodeIndexBuffer(new Uint8Array(low.buffer), low.length, 4)) } : {}) };
  }
  const hj = new TextEncoder().encode(JSON.stringify(head)), start = pad4(4 + hj.byteLength);
  const out = new Uint8Array(start + off);
  new DataView(out.buffer).setUint32(0, hj.byteLength, true);
  out.set(hj, 4);
  let o = start;
  for (const c of chunks) { out.set(c, o); o += c.byteLength; }
  return out.buffer;
}

// ArrayBuffer -> { meta, parts: { name: BufferGeometry } }
export async function unpack(buf) {
  await MeshoptDecoder.ready;
  const len = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  const base = pad4(4 + len), parts = {}, src = ([o, l]) => new Uint8Array(buf, base + o, l);
  for (const [name, h] of Object.entries(head.parts)) {
    const n = h.n, V = new Uint8Array(n * STRIDE), S = new Int16Array(V.buffer), B = new Int8Array(V.buffer);
    MeshoptDecoder.decodeVertexBuffer(V, n, STRIDE, src(h.vb));
    const wide = n >= 65536, index = wide ? new Uint32Array(h.ni) : new Uint16Array(h.ni);
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer), h.ni, wide ? 4 : 2, src(h.ib));
    // positions become floats; normals, colours and patterns stay bytes, which the graphics card reads as they are
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), pat = new Uint8Array(n);
    const [mx, my, mz] = h.min, kx = h.span[0] / 65535, ky = h.span[1] / 65535, kz = h.span[2] / 65535;
    for (let i = 0, a = 0, b = 0, s = 0, w = 0; i < n; i++, a += 3, b += 4, s += 8, w += 16) {
      pos[a] = mx + (S[s] + 32768) * kx; pos[a + 1] = my + (S[s + 1] + 32768) * ky; pos[a + 2] = mz + (S[s + 2] + 32768) * kz;
      nor[b] = B[w + 8]; nor[b + 1] = B[w + 9]; nor[b + 2] = B[w + 10]; pat[i] = V[w + 11];
      col[b] = V[w + 12]; col[b + 1] = V[w + 13]; col[b + 2] = V[w + 14]; col[b + 3] = 255;
    }
    let low = null;
    if (h.nl) { low = wide ? new Uint32Array(h.nl) : new Uint16Array(h.nl); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(low.buffer), h.nl, wide ? 4 : 2, src(h.lb)); }
    const g = new THREE.BufferGeometry();
    g.userData.low = low;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
    g.setAttribute('aPat', new THREE.BufferAttribute(pat, 1));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere();
    parts[name] = g;
  }
  return { meta: head.meta, parts };
}
