// PARAXITICAL 2.5D — a compact file format for baked sculpt meshes (written by tools/art3d/bake.mjs, read by dress25.js).
// One .bin per model: [uint32 header length][header JSON][pad to 4][data]. Each part stores positions as int16
// within its box, normals as int8, colours as uint8 RGB, the pattern id as uint8 and a uint16/uint32 index.
import * as THREE from 'three';

const pad4 = (n) => (n + 3) & ~3;

// parts: { name: BufferGeometry }, meta: any JSON -> ArrayBuffer
export function pack(parts, meta = {}) {
  const head = { meta, parts: {} };
  const chunks = []; let off = 0;
  const push = (arr) => { const o = off; chunks.push(arr); off += pad4(arr.byteLength); return o; };
  for (const [name, g] of Object.entries(parts)) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, A = g.attributes.aPat.array, I = g.index.array;
    const n = P.length / 3, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < min[k]) min[k] = v; if (v > max[k]) max[k] = v; }
    const span = max.map((m, k) => Math.max(1e-6, m - min[k]));
    const qp = new Int16Array(n * 3), qn = new Int8Array(n * 3), qc = new Uint8Array(n * 3), qa = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) {
        qp[i * 3 + k] = Math.round(((P[i * 3 + k] - min[k]) / span[k]) * 65535 - 32768);
        qn[i * 3 + k] = Math.round(Math.max(-1, Math.min(1, N[i * 3 + k])) * 127);
        qc[i * 3 + k] = Math.round(Math.max(0, Math.min(1, C[i * 3 + k])) * 255);
      }
      qa[i] = A[i];
    }
    const qi = n < 65536 ? Uint16Array.from(I) : Uint32Array.from(I);
    head.parts[name] = { n, ni: I.length, min, span, wide: n >= 65536,
      p: push(qp), nr: push(qn), c: push(qc), a: push(qa), i: push(qi) };
  }
  const hj = new TextEncoder().encode(JSON.stringify(head));
  const start = pad4(4 + hj.byteLength);
  const out = new Uint8Array(start + off);
  new DataView(out.buffer).setUint32(0, hj.byteLength, true);
  out.set(hj, 4);
  let o = start;
  for (const c of chunks) { out.set(new Uint8Array(c.buffer, c.byteOffset, c.byteLength), o); o += pad4(c.byteLength); }
  return out.buffer;
}

// ArrayBuffer -> { meta, parts: { name: BufferGeometry } }
export function unpack(buf) {
  const len = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  const base = pad4(4 + len), parts = {};
  for (const [name, h] of Object.entries(head.parts)) {
    const n = h.n;
    const qp = new Int16Array(buf, base + h.p, n * 3), qn = new Int8Array(buf, base + h.nr, n * 3);
    const qc = new Uint8Array(buf, base + h.c, n * 3), qa = new Uint8Array(buf, base + h.a, n);
    // positions become floats; normals, colours and patterns stay bytes, which the graphics card reads as they are
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4);
    const [mx, my, mz] = h.min, kx = h.span[0] / 65535, ky = h.span[1] / 65535, kz = h.span[2] / 65535;
    for (let i = 0, a = 0, b = 0; i < n; i++, a += 3, b += 4) {
      pos[a] = mx + (qp[a] + 32768) * kx; pos[a + 1] = my + (qp[a + 1] + 32768) * ky; pos[a + 2] = mz + (qp[a + 2] + 32768) * kz;
      nor[b] = qn[a]; nor[b + 1] = qn[a + 1]; nor[b + 2] = qn[a + 2];
      col[b] = qc[a]; col[b + 1] = qc[a + 1]; col[b + 2] = qc[a + 2]; col[b + 3] = 255;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
    g.setAttribute('aPat', new THREE.BufferAttribute(new Uint8Array(qa), 1));
    g.setIndex(new THREE.BufferAttribute(h.wide ? new Uint32Array(buf.slice(base + h.i, base + h.i + h.ni * 4)) : new Uint16Array(buf, base + h.i, h.ni), 1));
    g.computeBoundingSphere();
    parts[name] = g;
  }
  return { meta: head.meta, parts };
}
