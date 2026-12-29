// HOSTBOUND 2.5D — bake the sculpted models into assets/models/*.bin, so the game never sculpts at load time.
// Run from this folder:  npm install   (once)   then   npm run bake   [kinds...]
// It runs the same sculpt code the game uses (js/sculpt) in Node and writes one packed file per body, one for
// all the weapons (each gzip-compressed), and index.json with a fingerprint per file (the game fetches file?v=fingerprint).
import { register } from 'node:module';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
// the game imports 'three' through the page's import map: point Node at this folder's copy instead
const threeURL = pathToFileURL(path.join(here, 'node_modules/three/build/three.module.js')).href;
const addonsURL = pathToFileURL(path.join(here, 'node_modules/three/examples/jsm/')).href;
register('data:text/javascript,' + encodeURIComponent(`
  export async function resolve(spec, ctx, next) {
    if (spec === 'three') return { url: ${JSON.stringify(threeURL)}, shortCircuit: true };
    if (spec.startsWith('three/addons/')) return { url: ${JSON.stringify(addonsURL)} + spec.slice(13), shortCircuit: true };
    return next(spec, ctx);
  }`));

const { KIND, WEAPON_KINDS, PROP_KINDS, sculptParts, sculptWeaponGeo, sculptGear, sculptProp, sculptCaps } = await import(pathToFileURL(path.join(root, 'js/sculpt/dress25.js')).href);
const { CRYPT } = await import(pathToFileURL(path.join(root, 'js/sculpt/crypt.js')).href);
const { pack: packWith, quantise } = await import(pathToFileURL(path.join(root, 'js/sculpt/pack.js')).href);

const THREE = await import(threeURL);
const { MeshoptSimplifier: MS } = await import('meshoptimizer');
await MS.ready;
const { MeshoptEncoder } = await import('meshoptimizer');
await MeshoptEncoder.ready;
const { lowIndex } = await import('./low.mjs');
const pack = (geo, meta = {}, low = true) => packWith(Object.fromEntries(Object.entries(geo).map(([k, g]) => {
  const q = quantise(g);
  if (low) q.low = lowIndex(MS, g.attributes.position.array, g.attributes.normal.array, q.index);
  return [k, q];
})), meta, MeshoptEncoder);
// Simplify a sculpted part with meshoptimizer: flat stretches lose most vertices, colour and pattern edges stay.
// err is relative to the part's size; ratio is the most triangles to keep.
function simplify(g, ratio = 0.3, err = 0.0035) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, A = g.attributes.aPat.array;
  const n = P.length / 3, attr = new Float32Array(n * 7);
  for (let i = 0; i < n; i++) { attr.set([C[i * 3], C[i * 3 + 1], C[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], A[i]], i * 7); }
  const idx = new Uint32Array(g.index.array);
  const target = Math.floor(idx.length * ratio / 3) * 3;
  const [out] = MS.simplifyWithAttributes(idx, P, 3, attr, 7, [1.5, 1.5, 1.5, 0.4, 0.4, 0.4, 2], null, target, err, ['LockBorder']);
  const [remap, m] = MS.compactMesh(out);
  const take = (src, k) => { const d = new Float32Array(m * k); for (let i = 0; i < n; i++) { const j = remap[i]; if (j !== 0xffffffff) for (let c = 0; c < k; c++) d[j * k + c] = src[i * k + c]; } return d; };
  const h = new THREE.BufferGeometry();
  h.setAttribute('position', new THREE.BufferAttribute(take(P, 3), 3));
  h.setAttribute('normal', new THREE.BufferAttribute(take(N, 3), 3));
  h.setAttribute('color', new THREE.BufferAttribute(take(C, 3), 3));
  h.setAttribute('aPat', new THREE.BufferAttribute(take(A, 1), 1));
  h.setIndex(new THREE.BufferAttribute(out, 1));
  return h;
}
const RATIO = Number(process.env.RATIO || 0.3), ERR = Number(process.env.ERR || 0.0035);
const slim = (geo) => { for (const k of Object.keys(geo)) geo[k] = simplify(geo[k], RATIO, ERR); return geo; };

const out = path.join(root, 'assets/models');
mkdirSync(out, { recursive: true });
const idxPath = path.join(out, 'index.json');
const idx = existsSync(idxPath) ? JSON.parse(readFileSync(idxPath, 'utf8')) : { models: [], v: {} };
const want = process.argv.slice(2);
const fp = (buf) => createHash('sha1').update(Buffer.from(buf)).digest('hex').slice(0, 10);
const save = (file, buf, entry) => {
  const z = gzipSync(Buffer.from(buf), { level: 9 }); // the game unzips with DecompressionStream
  writeFileSync(path.join(out, file), z);
  idx.v[file] = fp(z);
  idx.models = idx.models.filter(m => m.file !== file).concat([entry]);
  console.log(`${file}: ${(z.byteLength / 1024).toFixed(0)} KB (${(buf.byteLength / 1024).toFixed(0)} KB unzipped)`);
};

const BOSS_KINDS = ['bellAbbot', 'motherHooks', 'choirColossus', 'rivalParasite'];
const late = (k) => k.startsWith('host_') || BOSS_KINDS.includes(k);
for (const kind of Object.keys(KIND)) {
  if (want.length && !want.includes(kind)) continue;
  const t = Date.now();
  const { sp, geo, opts } = sculptParts(kind);
  const v0 = Object.values(geo).reduce((n, g) => n + g.attributes.position.count, 0);
  slim(geo);
  const verts = `${v0} -> ` + Object.values(geo).reduce((n, g) => n + g.attributes.position.count, 0);
  save(`${kind}.bin`, pack(geo, { sp, opts }), { file: `${kind}.bin`, kind, ...(late(kind) ? { lazy: true } : {}) }); // class bodies, then bosses, load after the rest
  console.log(`  ${kind}: ${verts} vertices, ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
if (!want.length || want.includes('gear')) {
  const t = Date.now();
  const geo = slim(sculptGear());
  save('gear.bin', pack(geo), { file: 'gear.bin', kind: 'gear' });
  console.log(`  gear: ${Object.keys(geo).length} parts, ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
if (!want.length || want.includes('weapons')) {
  const geo = {};
  for (const k of WEAPON_KINDS) geo[k] = sculptWeaponGeo(k);
  slim(geo);
  save('weapons.bin', pack(geo), { file: 'weapons.bin', weapons: true });
}
if (!want.length || want.includes('props')) {
  const geo = {};
  for (const k of PROP_KINDS) geo[k] = sculptProp(k);
  Object.assign(geo, sculptCaps()); // and the stumps left by cut limbs
  slim(geo);
  save('props.bin', pack(geo, {}, false), { file: 'props.bin', kind: 'props' });
}
if (!want.length || want.includes('crypt')) { // where the worm chooses a body or a world, and the body's page
  const geo = {};
  for (const k of Object.keys(CRYPT)) geo[k] = CRYPT[k]();
  const v0 = Object.values(geo).reduce((n, g) => n + g.attributes.position.count, 0); slim(geo);
  save('crypt.bin', pack(geo, {}, false), { file: 'crypt.bin', kind: 'crypt', lazy: true });
  console.log(`  crypt: ${v0} -> ${Object.values(geo).reduce((n, g) => n + g.attributes.position.count, 0)} vertices`);
}
idx.models.sort((a, b) => a.file.localeCompare(b.file));
writeFileSync(idxPath, JSON.stringify(idx, null, 1));
