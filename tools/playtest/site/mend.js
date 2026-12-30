// A film that broke off (the player closed the tab) ends in the middle of a picture, and no film recorded in pieces knows its own length.
// Chrome and Edge play it anyway; stricter players call it damaged. So before it is shown it is put in order, here in the browser:
// the torn end is cut off, and the length and a list of places to jump to are written at its head. Nothing changes in the store.
const ID = { segment: 0x18538067, info: 0x1549a966, cluster: 0x1f43b675, time: 0xe7, block: 0xa3, duration: 0x4489 };
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const bytes = (v, n) => { const o = new Uint8Array(n); for (let i = n - 1; i >= 0; i--) { o[i] = v % 256; v = Math.floor(v / 256); } return o; };
const idOf = (v) => bytes(v, v > 0xffffff ? 4 : v > 0xffff ? 3 : v > 0xff ? 2 : 1);
const size8 = (n) => { const o = bytes(n, 8); o[0] = 1; return o; }; // always eight bytes, so the places can be counted before they are written
const put = (id, body) => join(idOf(id), size8(body.length), body);

// one element of the file: what it is, where its inside begins and ends (null = it does not fit in what is left)
function element(d, p) {
  const num = (at, keep) => { let n = 1, m = 128; const b = d[at]; if (!b) return null; while (!(b & m)) { n++; m >>= 1; } if (at + n > d.length) return null; let v = keep ? b : b & (m - 1), all = (b & (m - 1)) === m - 1; for (let i = 1; i < n; i++) { v = v * 256 + d[at + i]; all &&= d[at + i] === 255; } return { n, v, all }; };
  const id = num(p, true), size = id && num(p + id.n, false); if (!size) return null;
  const from = p + id.n + size.n; return { id: id.v, from, to: size.all ? null : from + size.v };
}

export function mend(d) {
  const parts = []; let p = 0, info = null, seg = -1, first = -1, c = null, last = 0;
  while (p < d.length) {
    const e = element(d, p); if (!e) break;
    if (e.id === ID.segment) { seg = p; p = e.from; continue; }
    if (e.id === ID.cluster) { if (first < 0) first = p; c = { from: e.from, to: e.from, at: 0, key: null }; parts.push(c); p = e.from; continue; }
    if (e.to === null || e.to > d.length) break; // torn here
    if (e.id === ID.info) info = { p, ...e };
    if (c && e.id === ID.time) c.at = d.subarray(e.from, e.to).reduce((v, b) => v * 256 + b, 0);
    if (c && e.id === ID.block) { const t = d[e.from + 1] << 8 | d[e.from + 2]; last = Math.max(last, c.at + (t > 32767 ? t - 65536 : t)); c.key ??= !!(d[e.from + 3] & 128); }
    p = e.to; if (c) c.to = p;
  }
  const clusters = parts.filter(q => q.key !== null); if (seg < 0 || !info || !clusters.length) return null; // not a film we know
  const length = new Uint8Array(8); new DataView(length.buffer).setFloat64(0, last + 50);
  const kept = []; for (let q = info.from; q < info.to;) { const e = element(d, q); if (!e) break; if (e.id !== ID.duration) kept.push(d.subarray(q, e.to)); q = e.to; }
  const head = join(put(ID.info, join(...kept, put(ID.duration, length))), d.subarray(info.to, first)); // (the tracks follow the info)
  const jumps = clusters.filter(q => q.key), cues = (at) => put(0x1c53bb6b, join(...jumps.map(q => put(0xbb, join(put(0xb3, bytes(q.at, 4)), put(0xb7, join(put(0xf7, bytes(1, 1)), put(0xf1, bytes(at.get(q) || 0, 5)))))))));
  const at = new Map(); let where = head.length + cues(at).length;
  for (const q of clusters) { at.set(q, where); where += 12 + q.to - q.from; }
  const out = [d.subarray(0, seg), idOf(ID.segment), size8(where), head, cues(at)];
  for (const q of clusters) out.push(idOf(ID.cluster), size8(q.to - q.from), d.subarray(q.from, q.to));
  return new Blob(out, { type: 'video/webm' });
}
