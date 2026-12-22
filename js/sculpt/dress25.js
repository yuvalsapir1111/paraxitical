// PARAXITICAL 2.5D — dress a game Body (js/battle/actors.js) in sculpted parts.
// The Body keeps its joints (hips, legL/legR, torso, head, armL/armR) and its animation, sever, explode and
// flash code; this hides the old block meshes and hangs a sculpted part on every joint instead.
// Sculpts face +x with +z toward the camera; the Body faces +z, so every part sits in a holder turned -90°
// about y, and joint positions map sculpt (x, y, z) -> body (-z, y, x). The sculpt's near side (+z) is the
// Body's left (armL, legL), its far side the right (armR, the weapon arm).
// The game's look since the 3D update; ?look=classic turns it off (js/sculpt/flag.js).
import * as THREE from 'three';
import { defOf, anatomy, sculptWeapon, stumpCap, glowSprite, PROP_SCULPTS } from './models.js';
import { partMesh, sculptMat } from './look.js';
import { unpack } from './pack.js';
import { GEAR_IDS, WEAPON_OF, sculptPiece } from './gear25.js';
import { Sculpt } from './sdf.js';
import './cast2.js'; // the rest of the cast
import './hosts.js'; // one host body per class (butcher, monk, witch...)

import { LOOK25 } from './flag.js';
export { LOOK25 };

// game body kind -> sculpted cast member
export const KIND = { host: 'hostBase', grunt: 'grunt', knight: 'knight', ghoul: 'ghoul', brute: 'brute', archer: 'archer', zealot: 'zealot',
  locust: 'locust', mantis: 'mantis', wasp: 'wasp', beetle: 'beetle', bellAbbot: 'bellAbbot', motherHooks: 'motherHooks', choirColossus: 'choirColossus', rivalParasite: 'rivalParasite' };
// the host classes (js/sculpt/hosts.js): host_<archetype>. Their baked files are marked lazy in index.json and load
// after everything else, so the first screen is not slower; until one is in, the host wears the base body.
export const HOST_CLASSES = ['butcher', 'gravedigger', 'guard', 'hunter', 'monk', 'pilgrim', 'ringer', 'squire', 'widow', 'witch'];
for (const a of HOST_CLASSES) KIND['host_' + a] = 'host' + a[0].toUpperCase() + a.slice(1);
// game weapon type -> sculpted weapon
const WEAPON = { sword: 'sword', axe: 'axe', maul: 'maul', flail: 'flail', spear: 'spear', staff: 'staff', longsword: 'longsword', censer: 'censer', bow: 'bow', hook: 'hook' };
export const WEAPON_KINDS = ['sword', 'longsword', 'axe', 'maul', 'flail', 'spear', 'staff', 'censer', 'shield', 'rustSword', 'cleaver', 'pike', 'bloodDrinker', 'bow', 'hook'];
// the game's bodies stand about 2.1 tall; the sculpts about 1.8
const FIT = 1.15;
const RES = 0.011; // mesh resolution (metres per cell); the head and weapons are finer

export const has25 = (kind) => LOOK25 && !!KIND[kind];

// ---- sculpting (slow: seconds per body). tools/art3d/bake.mjs runs these and writes assets/models/*.bin ----
export function sculptParts(kind) {
  const d = defOf(KIND[kind]);
  const sp = d.spec, S = anatomy(sp);
  d.dress?.(S, sp);
  const geo = {};
  for (const k of Object.keys(S)) geo[k] = S[k].mesh(k === 'head' ? Math.min(RES, 0.008) : RES);
  // parts sculpted on their own (wings): built from opts.parts, hung where opts.attach says
  const { parts, ...opts } = d.opts;
  for (const [k, fn] of Object.entries(parts || {})) { const P = new Sculpt(); fn(P, sp); geo[k] = P.mesh(0.008); }
  return { sp, geo, opts };
}
// every armour piece as shells over the base host: { 'hauberk/torso': geometry, ... }
export function sculptGear(ids = GEAR_IDS) {
  const d = defOf(KIND.host), sp = d.spec, S = anatomy(sp);
  d.dress?.(S, sp);
  const out = {};
  for (const id of ids) for (const [part, sc] of Object.entries(sculptPiece(id, S, sp))) out[id + '/' + part] = sc.mesh(part === 'head' ? 0.008 : RES);
  return out;
}
// arena props: a powder keg and four boulders
export const PROP_KINDS = ['keg', 'rock0', 'rock1', 'rock2', 'rock3'];
export function sculptProp(k) { return k === 'keg' ? PROP_SCULPTS.keg().mesh(0.011) : PROP_SCULPTS.rock(+k.slice(4) + 1, 0.6).mesh(0.032); }
export function propMesh(k) {
  if (!PCACHE.has(k)) PCACHE.set(k, sculptProp(k));
  return partMesh(PCACHE.get(k), { thick: k === 'keg' ? 0.012 : 0.018 });
}
export const sculptWeaponGeo = (kind) => sculptWeapon(kind).mesh(kind === 'spear' || kind === 'staff' ? 0.01 : 0.008);

// ---- baked models: loaded once in the background when the 2.5D look is on; sculpting live is the fallback ----
const CACHE = new Map(), WCACHE = new Map(), GCACHE = new Map(), PCACHE = new Map();
export const BAKED = { ready: !LOOK25, promise: null };
export function loadBaked(base = 'assets/models/') {
  if (BAKED.promise) return BAKED.promise;
  BAKED.promise = (async () => {
    try {
      const idx = await (await fetch(base + 'index.json', { cache: 'no-cache' })).json();
      const one = async ({ file, kind, weapons }) => {
        const res = await fetch(base + file + '?v=' + idx.v[file]); // gzip inside, unzipped here (servers may not)
        const { meta, parts } = unpack(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
        if (weapons) for (const [k, g] of Object.entries(parts)) WCACHE.set(k, g);
        else if (kind === 'gear') for (const [k, g] of Object.entries(parts)) GCACHE.set(k, g);
        else if (kind === 'props') for (const [k, g] of Object.entries(parts)) PCACHE.set(k, g);
        else CACHE.set(kind, { sp: meta.sp, opts: meta.opts, geo: parts });
      };
      await Promise.all(idx.models.filter(m => !m.lazy).map(one));
      // the class bodies: one at a time in the background
      BAKED.lazy = (async () => { for (const m of idx.models.filter(m => m.lazy)) { try { await one(m); } catch (e) { console.warn('2.5D: could not load', m.file, e); } } })();
    } catch (e) { console.warn('2.5D: no baked models, sculpting live', e); }
    BAKED.ready = true;
  })();
  return BAKED.promise;
}
if (LOOK25) loadBaked();

// the body kind for a host: its class's own body once that is loaded, else the base host
export function hostKind(host) {
  const k = 'host_' + host?.archetype;
  return has25(k) && CACHE.has(k) ? k : 'host';
}
function partsFor(kind) {
  if (!CACHE.has(kind)) CACHE.set(kind, sculptParts(kind));
  return CACHE.get(kind);
}
function gearGeo(id) { // the parts of one armour piece: { part: geometry }
  if (![...GCACHE.keys()].some(k => k.startsWith(id + '/'))) for (const [k, g] of Object.entries(sculptGear([id]))) GCACHE.set(k, g);
  const out = {};
  for (const [k, g] of GCACHE) if (k.startsWith(id + '/')) out[k.slice(id.length + 1)] = g;
  return out;
}
function weaponGeo(kind) {
  if (!WCACHE.has(kind)) WCACHE.set(kind, sculptWeaponGeo(kind));
  return WCACHE.get(kind);
}

const B = (x, y, z) => new THREE.Vector3(-z, y, x); // sculpt -> body coordinates
// another skin tone: every skin-patterned vertex (aPat 5) is shifted by the ratio of the two colours
const RESKIN = new Map();
function reskin(geo, from, to) {
  const key = from + ':' + to;
  if (RESKIN.has(key)) return RESKIN.get(key);
  const a = new THREE.Color(from), b = new THREE.Color(to), k = [b.r / a.r, b.g / a.g, b.b / a.b], out = {};
  for (const [name, g] of Object.entries(geo)) {
    const pat = g.attributes.aPat.array;
    if (!pat.some(p => p === 5)) { out[name] = g; continue; }
    const h = g.clone(), col = h.attributes.color.array.slice();
    for (let i = 0; i < pat.length; i++) if (pat[i] === 5) for (let c = 0; c < 3; c++) col[i * 3 + c] = Math.min(1, col[i * 3 + c] * k[c]);
    h.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out[name] = h;
  }
  RESKIN.set(key, out);
  return out;
}
function holder(parent, geo, mat, thick = 0.011) {
  const h = new THREE.Group(); h.rotation.y = -Math.PI / 2; parent.add(h);
  const m = partMesh(geo, { thick, mat }); h.add(m);
  return h;
}

// Dress `body` as `kind`. Returns false when there is no sculpt for it (the caller falls back to the puppet).
// opts: weapon (game weapon type), shield, boss; for the host also gear (host.gear: slot -> GEAR id), skin (hex), bulk
export function dress25(body, kind, { weapon, shield, boss, gear, skin, bulk } = {}) {
  if (!has25(kind)) return false;
  const { sp, opts } = partsFor(kind);
  let geo = partsFor(kind).geo;
  if (skin != null && skin !== sp.skin) geo = reskin(geo, sp.skin, skin);
  const mat = sculptMat(); body.mats.push(mat); // one material per body: hit flashes stay on this body
  // hide the old build; parasites and boss props added later are left to the caller
  const keep = new Set(); body.wormTail?.traverse(o => keep.add(o));
  for (const m of body._baseMeshes || []) if (!keep.has(m)) m.visible = false;
  if (body.cape) body.cape.visible = false;
  if (body.tabard) body.tabard.visible = false;
  body.dressed = true; body.sculpted = true; body.sp25 = sp;

  // a fit group between the scaled container and the hips: the game rescales `inner` freely (elites, bosses)
  const fit = new THREE.Group(); fit.scale.setScalar(FIT * (boss ? 1.05 : (sp.scale ?? 1)));
  body.inner.remove(body.hips); fit.add(body.hips); body.inner.add(fit); body.fit = fit;

  // joints moved to the sculpt's proportions
  body.hips.position.set(0, sp.hipY, 0);
  holder(body.hips, geo.pelvis, mat);
  body.torso.position.copy(B(0, 0.06, 0));
  holder(body.torso, geo.torso, mat);
  body.head.position.copy(B(0.03, 0.55, 0));
  holder(body.head, geo.head, mat, 0.009);
  // arms: shoulder group = the Body's arm, an elbow group under it carries the forearm and the hand
  const arm = (g, side, ua, fa) => {
    g.position.copy(B(-0.01, 0.4, side * sp.sw));
    holder(g, geo[ua], mat);
    const el = new THREE.Group(); el.position.copy(B(0, -sp.ua, 0)); el.rotation.x = -0.35; g.add(el);
    holder(el, geo[fa], mat);
    const hand = new THREE.Group(); hand.position.copy(B(0.012, -sp.fa - 0.055 * sp.hand, 0)); el.add(hand);
    return [el, hand];
  };
  [body.elL, body.handL] = arm(body.armL, 1, 'uaN', 'faN');
  [body.elR, body.handR] = arm(body.armR, -1, 'uaF', 'faF');
  const leg = (g, side, th, sh) => {
    g.position.copy(B(0, -0.03, side * sp.hw));
    holder(g, geo[th], mat);
    const kn = new THREE.Group(); kn.position.copy(B(0, -sp.th, 0)); kn.rotation.x = 0.08; g.add(kn);
    holder(kn, geo[sh], mat);
    return kn;
  };
  body.knL = leg(body.legL, 1, 'thN', 'shN');
  body.knR = leg(body.legR, -1, 'thF', 'shF');
  // a parasite built for the old, bigger head: shrink it onto the sculpted one
  if (body.wormTail && body.wormTail.parent === body.head) { body.wormTail.scale.setScalar(0.6); body.wormTail.position.y -= 0.065; }
  // the joint each part hangs from, so armour pieces can follow the same parts
  const J = body.j25 = { pelvis: body.hips, torso: body.torso, head: body.head, uaN: body.armL, faN: body.elL, uaF: body.armR, faF: body.elR, thN: body.legL, shN: body.knL, thF: body.legR, shF: body.knR };
  // the host's bought armour: a shell per covered part, on the same joint (cut off with it)
  for (const slot of ['chest', 'legs', 'feet', 'shoulders', 'head']) {
    const id = gear?.[slot];
    if (!id) continue;
    for (const [part, g] of Object.entries(gearGeo(id))) if (J[part]) holder(J[part], g, mat, part === 'head' ? 0.009 : 0.011);
  }
  if (bulk) { const w = Math.pow(bulk, 0.8); fit.scale.x *= w; fit.scale.z *= w; } // a mightier body is broader, not taller

  // eyes: a glow, or a pale eyeball with an iris (hidden for closed helms)
  const old = body.eyes || [];
  body.eyes = [0.042, -0.042].map((z, i) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 12, 10), sp.eyeGlow ? (old[i]?.material || new THREE.MeshBasicMaterial({ color: sp.eyes })) : new THREE.MeshToonMaterial({ color: 0xcfc6ac }));
    if (sp.eyeGlow) e.material = new THREE.MeshBasicMaterial({ color: sp.eyes, fog: true });
    e.position.copy(B(0.106, 0.124, z)); body.head.add(e);
    if (sp.eyeGlow) e.add(glowSprite(sp.eyes, 0.09));
    if (sp.eyes === 0x000000) e.visible = false;
    return e;
  });
  body.eyeGlow25 = !!sp.eyeGlow;

  // weapon in the right hand, a shield on the left forearm
  const wk = WEAPON_OF[gear?.weapon] ?? WEAPON[weapon] ?? opts.weapon;
  if (wk === 'bow') { // a bow in the left hand
    const w = new THREE.Group(); body.handL.add(w);
    holder(w, weaponGeo('bow'), mat, 0.008);
    body.bow = w; body.weapon25 = wk;
  } else if (wk && wk !== 'none') {
    const w = new THREE.Group(); body.handR.add(w);
    w.rotation.x = -0.35; // tip a little up from the forearm line
    holder(w, weaponGeo(wk), mat, 0.008);
    body.weapon = w; body.weapon25 = wk;
  }
  // parts that move on their own (wings), on a pivot at their root
  const pivots = {};
  for (const [k, [joint, at]] of Object.entries(opts.attach || {})) {
    if (!geo[k] || !J[joint]) continue;
    if (k === 'hat' && gear?.head) continue; // a bought helmet replaces the class's hat or hood
    const p = new THREE.Group(); p.position.copy(B(...at)); J[joint].add(p);
    holder(p, geo[k], mat, 0.006); pivots[k] = p;
  }
  if (opts.wings) flapWings(body, [pivots.wingN, pivots.wingF].filter(Boolean), opts.wings);
  // candle flames and other lights on the torso
  for (const [x, y, z] of opts.flames || []) {
    for (const [c, s] of [[0xffc070, 0.09], [0xff7a30, 0.16]]) { const g = glowSprite(c, s); g.position.copy(B(x, y, z)); body.torso.add(g); }
  }
  if (shield ?? opts.offhand === 'shield') {
    const s = new THREE.Group(); body.elL.add(s);
    const h = holder(s, weaponGeo('shield'), mat, 0.009);
    h.children[0].position.set(0.03, -sp.fa * 0.55, 0.085);
    body.shield = s;
  }
  body.dims = { ...body.dims, legLen: sp.hipY * FIT, torsoH: 0.55 };
  return true;
}

// Wings that lie folded down the back ('fold': a twitch while walking) or beat without rest ('fly').
// A wing runs back from its root; turning its pivot about the body's x axis swings it up or down.
function flapWings(body, wings, how) {
  const base = how === 'fly' ? [0.35, 0.75] : [-1.15, -0.95];
  wings.forEach((g, i) => { g.rotation.x = base[i]; });
  const an = body.animate.bind(body);
  body.animate = (dt, st) => {
    an(dt, st);
    body._wt = (body._wt || Math.random() * 9) + dt;
    const live = st.mode !== 'dead' && st.mode !== 'down';
    wings.forEach((g, i) => {
      if (!g.parent) return;
      g.rotation.x = base[i] + (how === 'fly' && live ? Math.sin(body._wt * 46 + i * 1.7) * 0.5 : st.mode === 'walk' && live ? Math.sin(body._wt * 30 + i) * 0.1 : 0);
    });
  };
}

// A meat-and-bone cap for a cut: on the body (facing the lost part) or on the part (facing the body).
export function stump25(body, name, onPart) {
  const sp = body.sp25;
  const r = name.startsWith('arm') ? sp.arm[0] : name.startsWith('leg') ? sp.leg[0] : name === 'head' ? sp.neck * 1.3 : sp.belly[0];
  const cap = stumpCap(r * 1.1);
  const up = name === 'head' || name === 'torso'; // these parts leave upward
  cap.rotation.x = (up ? onPart : !onPart) ? Math.PI : 0;
  return cap;
}
