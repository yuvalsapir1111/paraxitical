// PARAXITICAL, The Cursed Reliquary: packs what Blender made (tools/blender/build.py, OUT/raw) into assets/models/*.bin.
//   cd tools/art3d && npm install      (once, for three and meshoptimizer)
//   node tools/blender/pack.mjs [OUT/raw] [names...]
// Thins each part with meshoptimizer (the full sculpt's normals stay on the vertices that are kept) and writes the game's format (js/sculpt/pack.js).
import { register } from 'node:module';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), nm = path.join(root, 'tools/art3d/node_modules');
const url = (p) => pathToFileURL(p).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(url(path.join(nm, 'three/build/three.module.js')))}, shortCircuit: true } : n(s, c); }`));
const { pack, quantise } = await import(url(path.join(root, 'js/sculpt/pack.js')));
const { MeshoptSimplifier: MS, MeshoptEncoder: ME } = await import(url(path.join(nm, 'meshoptimizer/index.js')));
const { lowIndex } = await import(url(path.join(root, 'tools/art3d/low.mjs')));
await MS.ready; await ME.ready;
const [raw = '/tmp/w/art/raw', ...want] = process.argv.slice(2);
const BUDGET = { body: +(process.env.BODY || 15000), boss: +(process.env.BOSS || 30000), gear: 1500, weapons: 1300, props: 1500, set: 60000 }; // vertices: a whole body, a whole set, or one piece
const out = process.env.OUT || path.join(root, 'assets/models'), idxPath = path.join(out, 'index.json'), idx = JSON.parse(readFileSync(idxPath, 'utf8'));
const BOSS = ['bellAbbot', 'motherHooks', 'choirColossus', 'rivalParasite', 'bellAbbot2', 'motherHooks2', 'choirColossus2']; // (2: what they turn into, tools/bosses/second.py)
for (const f of readdirSync(raw).filter(f => f.endsWith('.json'))) {
  const name = f.slice(0, -5); if (want.length && !want.includes(name)) continue;
  const head = JSON.parse(readFileSync(path.join(raw, f))), b = readFileSync(path.join(raw, name + '.bin')), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const isLand = name.startsWith('props_'), each = isLand ? 2300 : BUDGET[name], total = Object.values(head.parts).reduce((s, p) => s + p.n, 0), parts = {}; let kept = 0;
  for (const [k, p] of Object.entries(head.parts)) {
    let o = p.o; const take = (n, T) => { const a = new T(buf, o, n); o += n * 4; return a; };
    const P = take(p.n * 3, Float32Array), N = take(p.n * 3, Float32Array), C = take(p.n * 3, Float32Array), A = take(p.n, Float32Array), I = take(p.t * 3, Uint32Array);
    const attr = new Float32Array(p.n * 7); for (let i = 0; i < p.n; i++) attr.set([C[i * 3], C[i * 3 + 1], C[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], A[i] > 63 ? (A[i] > 127 ? A[i] - 128 : (A[i] - 64) * 2) / 60 : A[i] / 3], i * 7);
    const isSet = name.startsWith('set_'), room = name === 'set_townup' ? 18000 : BUDGET.set, face = k === 'head' ? (BOSS.includes(name) ? 1.5 : 1.7) : (head.meta.opts?.lit || {})[k] ? 0.5 : 1, goal = each ? each * (k.startsWith('cap:') ? 0.25 : 1) : p.n / total * (isSet ? room : BOSS.includes(name) ? BUDGET.boss : BUDGET.body) * face;
    const [ix] = MS.simplifyWithAttributes(I, P, 3, attr, 7, [0.8, 0.8, 0.8, 0.35, 0.35, 0.35, 1], null, Math.min(I.length, Math.floor(goal * 2) * 3), isSet ? 0.0012 : 0.02, isSet ? [] : ['Prune']);
    const [re, m] = MS.compactMesh(ix), pull = (s, w) => { const d = new Float32Array(m * w); for (let i = 0; i < p.n; i++) if (re[i] !== 0xffffffff) for (let c = 0; c < w; c++) d[re[i] * w + c] = s[i * w + c]; return { array: d }; };
    const g = { attributes: { position: pull(P, 3), normal: pull(N, 3), color: pull(C, 3), aPat: pull(A, 1) }, index: { array: ix } };
    parts[k] = quantise(g); if (isSet) { parts[k].front = true; const P3 = g.attributes.position.array; parts[k].zOf = Float32Array.from({ length: P3.length / 3 }, (_, i) => P3[i * 3 + 2]); }
    if (name !== 'props' && !isLand && !isSet) parts[k].low = lowIndex(MS, g.attributes.position.array, g.attributes.normal.array, parts[k].index, 0.005);
    kept += m;
  }
  const z = gzipSync(Buffer.from(pack(parts, head.meta, ME)), { level: 9 }), file = name + '.bin'; writeFileSync(path.join(out, file), z);
  idx.v[file] = createHash('sha1').update(z).digest('hex').slice(0, 10);
  if (name.startsWith('set_') || isLand) { console.log(`${file}: ${total} -> ${kept} vertices, ${(z.length / 1024).toFixed(0)} KB`); continue; } // fetched when its place is built (js/world/set25.js)
  const lazy = /^(host|sea|flesh|church|film)_/.test(name) || BOSS.includes(name);
  idx.models = idx.models.filter(m => m.file !== file).concat([name === 'weapons' ? { file, weapons: true } : { file, kind: name, ...(lazy ? { lazy } : {}) }]);
  console.log(`${file}: ${total} -> ${kept} vertices, ${(z.length / 1024).toFixed(0)} KB`);
}
for (const f of readdirSync(out).filter(f => f.endsWith('.webp'))) idx.v[f] = createHash('sha1').update(readFileSync(path.join(out, f))).digest('hex').slice(0, 10);
idx.models = idx.models.filter(m => !/^(set|props)_/.test(m.file));
idx.models.sort((a, b) => a.file.localeCompare(b.file)); writeFileSync(idxPath, JSON.stringify(idx, null, 1));
