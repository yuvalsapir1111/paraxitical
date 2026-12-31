// PARAXITICAL 2.5D — dress a game Body (js/battle/actors.js) in sculpted parts.
// The Body keeps its joints (hips, legL/legR, torso, head, armL/armR) and its animation, sever, explode and
// flash code; this hides the old block meshes and hangs a sculpted part on every joint instead.
// Sculpts face +x with +z toward the camera; the Body faces +z, so every part sits in a holder turned -90°
// about y, and joint positions map sculpt (x, y, z) -> body (-z, y, x). The sculpt's near side (+z) is the
// Body's left (armL, legL), its far side the right (armR, the weapon arm).
// The game's look since the 3D update; ?look=classic turns it off (js/sculpt/flag.js).
import * as THREE from 'three';
import { defOf, anatomy, sculptWeapon, stumpCap, addCap, capGeo, glowSprite, PROP_SCULPTS } from './models.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { partMesh, sculptMat, loadSurfaces } from './look.js';
import { FusedBody } from './fuse.js';
import { unpack } from './pack.js';
import { getBytes, gunzip } from '../engine/load.js';
import { GEAR_IDS, WEAPON_OF, SHIELD_OF, PAIR, sculptPiece } from './gear25.js';
import { Sculpt } from './sdf.js';
import { addShape } from './crypt.js';
import { stirSecond } from './second.js';
import './cast2.js'; // the rest of the cast
import './hosts.js'; // one host body per class (butcher, monk, witch...)

import { ENEMIES } from '../game/data.js';
import { LOOK25 } from './flag.js';
export { LOOK25, weaponGeo };

// game body kind -> sculpted cast member
export const KIND = { host: 'hostBase', bellAbbot: 'bellAbbot', motherHooks: 'motherHooks', choirColossus: 'choirColossus', rivalParasite: 'rivalParasite' };
// the host classes (js/sculpt/hosts.js): host_<archetype>. Their baked files are marked lazy in index.json and load
// after everything else, so the first screen is not slower; until one is in, the host wears the base body.
export const HOST_CLASSES = ['butcher', 'gravedigger', 'guard', 'hunter', 'monk', 'pilgrim', 'ringer', 'squire', 'widow', 'witch'];
for (const a of HOST_CLASSES) KIND['host_' + a] = 'host' + a[0].toUpperCase() + a.slice(1);
// the foes (tools/foes) come only as baked files: there is nothing to sculpt them from in the browser
const isFoe = (kind) => kind in ENEMIES;
// game weapon type -> sculpted weapon
const WEAPON = { sword: 'sword', axe: 'axe', maul: 'maul', flail: 'flail', spear: 'spear', staff: 'staff', longsword: 'longsword', censer: 'censer', bow: 'bow', hook: 'hook' };
// the player's shields on the arm: [size, how far off the arm, up, forward]
const SHIELD_FIT = { lid: [1.35, 0.03, 0.02, 0.02], shield: [1.3, 0.05, 0, 0.03], bellShield: [1.2, 0.0, 0.06, 0.02], mirror: [1.05, 0.05, 0.03, 0.02] };
export const WEAPON_KINDS = ['sword', 'longsword', 'axe', 'maul', 'flail', 'spear', 'staff', 'censer', 'shield', 'rustSword', 'cleaver', 'pike', 'bloodDrinker', 'bow', 'hook', 'lid', 'bellShield', 'spade', 'knife', 'clapper', 'mirror'];
// the game's bodies stand about 2.1 tall; the sculpts about 1.8
const FIT = 1.15;
const RES = 0.011; // mesh resolution (metres per cell); the head and weapons are finer

export const has25 = (kind) => LOOK25 && (!!KIND[kind] || CACHE.has(kind));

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
// arena props: a powder keg and a few boulders, made of what each land is made of (tools/blender/landprops.py). Every
// land's are one file that comes down with its arena (js/world/set25.js); the plain ones in props.bin are the fallback
const LAND_OF = { wreck: 'sea', hooks: 'sea', vhal: 'sea', ysmere: 'sea', cloister: 'flesh', orchard: 'flesh', maw: 'flesh', sepulch: 'flesh', gate: 'church', belfry: 'church', oruth: 'church', celest: 'church', kharn: 'wild', gallow: 'wild', void: 'wild' };
// and they stand in that place's light: how much of each colour the air there leaves
const LAND_AIR = { wreck: [0.62, 0.7, 0.76], hooks: [0.62, 0.66, 0.7], vhal: [0.66, 0.72, 0.68], ysmere: [0.62, 0.7, 0.76], cloister: [0.78, 0.62, 0.55], orchard: [0.86, 0.62, 0.52], maw: [0.82, 0.6, 0.53], sepulch: [0.78, 0.66, 0.56], gate: [0.84, 0.8, 0.74], belfry: [0.8, 0.72, 0.6], oruth: [0.7, 0.74, 0.8], celest: [0.76, 0.68, 0.62], kharn: [0.98, 0.62, 0.42], gallow: [0.62, 0.7, 0.62], void: [0.75, 0.72, 0.7] };
const LANDS = new Map(); let land = null, air = null;
export const setLand = (place) => { land = LAND_OF[place]; if (land) (air ||= sculptMat()).color.setRGB(...LAND_AIR[place]); };
export function loadLand(place) {
  const l = LAND_OF[place], file = `props_${l}.bin`; if (!l) return;
  if (!LANDS.has(l)) LANDS.set(l, getBytes('assets/models/' + file + '?v=' + BAKED.v?.[file]).then(gunzip).then(unpack).then(({ parts }) => { for (const [k, g] of Object.entries(parts)) PCACHE.set(l + ':' + k, g); }).catch((e) => { LANDS.delete(l); console.warn('props did not load', l, e); }));
  return LANDS.get(l);
}
export const PROP_KINDS = ['keg', 'rock0', 'rock1', 'rock2', 'rock3'];
export function sculptProp(k) { return k === 'keg' ? PROP_SCULPTS.keg().mesh(0.011) : PROP_SCULPTS.rock(+k.slice(4) + 1, 0.6).mesh(0.032); }
export const rockKinds = () => PCACHE.has(land + ':rock0') && !PCACHE.has(land + ':rock3') ? 3 : 4;
export function propMesh(k) {
  const own = PCACHE.get(land + ':' + k); if (own) return partMesh(own, { mat: air });
  if (!PCACHE.has(k)) PCACHE.set(k, sculptProp(k));
  return partMesh(PCACHE.get(k), { thick: k === 'keg' ? 0.012 : 0.018 });
}
const LIKE = { spade: 'spear', knife: 'sword', clapper: 'maul', mirror: 'shield' }; // (made in Blender only: without the baked file, the nearest old one)
export const sculptWeaponGeo = (kind) => sculptWeapon(LIKE[kind] || kind).mesh(kind === 'spear' || kind === 'staff' ? 0.01 : 0.008);

// ---- baked models: loaded once in the background when the 2.5D look is on; sculpting live is the fallback ----
const CACHE = new Map(), WCACHE = new Map(), GCACHE = new Map(), PCACHE = new Map();
const FILES = new Map(), JOBS = new Map(); // kind -> its entry in index.json, and its download once somebody has asked for it
// first: a late model that is wanted before the others. want(kinds): resolves when all of these are in (or could not be had)
export const BAKED = { ready: !LOOK25, promise: null, first: null, has: (kind) => CACHE.has(kind),
  hasAll: (kinds) => !LOOK25 || kinds.every(k => CACHE.has(k) || JOBS.get(k)?.failed),
  want: (kinds) => LOOK25 ? BAKED.promise.then(() => Promise.all(kinds.map(k => FILES.has(k) && BAKED.load(k)))) : Promise.resolve(),
  load: (kind) => { if (!JOBS.has(kind)) { const j = BAKED.one(FILES.get(kind)).catch((e) => { j.failed = true; console.warn('2.5D: could not load', kind, e); }); JOBS.set(kind, j); } return JOBS.get(kind); } };
export function loadBaked(base = 'assets/models/') {
  if (BAKED.promise) return BAKED.promise;
  BAKED.promise = (async () => {
    try {
      const idx = JSON.parse(new TextDecoder().decode(await getBytes(base + 'index.json', { cache: 'no-cache' })));
      BAKED.v = idx.v;
      const one = BAKED.one = async ({ file, kind, weapons }) => {
        const { meta, parts } = await unpack(await gunzip(await getBytes(base + file + '?v=' + idx.v[file])));
        if (weapons) for (const [k, g] of Object.entries(parts)) WCACHE.set(k, g);
        else if (kind === 'gear') for (const [k, g] of Object.entries(parts)) GCACHE.set(k, g);
        else if (kind === 'props') for (const [k, g] of Object.entries(parts)) k.startsWith('cap:') ? addCap(k.slice(4), g) : PCACHE.set(k, g);
        else if (kind === 'crypt') for (const [k, g] of Object.entries(parts)) addShape(k, g);
        else CACHE.set(kind, { sp: meta.sp, opts: meta.opts, geo: parts });
      };
      await Promise.all([loadSurfaces(base + 'surfaces.webp?v=' + idx.v['surfaces.webp']), ...idx.models.filter(m => !m.lazy).map(one)]);
      // the crypt and the class bodies, then the bosses, three at a time in the background, and behind them every land's foes.
      // Whoever needs some of them now asks for them (BAKED.want: App.embark, the title's fight)
      for (const m of idx.models) if (m.lazy) FILES.set(m.kind, m);
      const rank = (k) => k === 'crypt' ? 3 : k.startsWith('host_') ? 2 : isFoe(k) ? 0 : 1, all = [...FILES.keys()].sort((a, b) => rank(b) - rank(a));
      const fetchAll = async (Q) => { const worker = async () => { for (let k; (k = Q.splice(Math.max(0, Q.indexOf(BAKED.first)), 1)[0]);) await BAKED.load(k); }; await Promise.all([worker(), worker(), worker()]); };
      BAKED.lazy = fetchAll(all.filter(k => !isFoe(k))).then(() => { BAKED.lazyReady = true; });
      BAKED.lazy.then(() => fetchAll(all.filter(isFoe)));
    } catch (e) { console.warn('2.5D: no baked models, sculpting live', e); }
    BAKED.ready = true;
  })();
  return BAKED.promise;
}
if (LOOK25 && typeof document !== 'undefined') loadBaked(); // not in the bake tool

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
  const a = new THREE.Color(from), b = new THREE.Color(to), k = [b.r / a.r, b.g / a.g, b.b / a.b].map(v => Math.pow(v, 1 / 2.2)), out = {}; // the paint is stored as seen, not as light
  for (const [name, g] of Object.entries(geo)) {
    const pat = g.attributes.aPat.array;
    if (!pat.some(p => p === 5)) { out[name] = g; continue; }
    const at = g.attributes.color, w = at.itemSize, col = at.array.slice(), top = at.normalized ? 255 : 1; // baked parts hold bytes
    for (let i = 0; i < pat.length; i++) if (pat[i] === 5) for (let c = 0; c < 3; c++) col[i * w + c] = Math.min(top, col[i * w + c] * k[c] + (top > 1 ? 0.5 : 0));
    const h = new THREE.BufferGeometry(); // the other attributes are shared, not copied
    for (const n of ['position', 'normal', 'aPat']) h.setAttribute(n, g.attributes[n]);
    h.userData.low = g.userData.low; h.setIndex(g.index); h.setAttribute('color', new THREE.BufferAttribute(col, w, at.normalized));
    out[name] = h;
  }
  RESKIN.set(key, out);
  return out;
}
let EYES = null; const EYE_MATS = new Map();
function eyePair() {
  if (!EYES) EYES = mergeGeometries([0.042, -0.042].map(z => { const p = B(0.106, 0.124, z); return new THREE.SphereGeometry(0.0155, 12, 10).translate(p.x, p.y, p.z); }));
  return EYES;
}
function eyeMat(glows, color) {
  const k = glows ? color : color === 'dead' ? color : 'pale';
  if (!EYE_MATS.has(k)) EYE_MATS.set(k, k === 'dead' ? new THREE.MeshStandardMaterial({ color: 0x2e2a24, roughness: 0.35 }) : glows ? new THREE.MeshBasicMaterial({ color, fog: true }) : new THREE.MeshStandardMaterial({ color: 0xb8ab90, roughness: 0.25 }));
  return EYE_MATS.get(k);
}

// Dress `body` as `kind`. Returns false when there is no sculpt for it (the caller falls back to the puppet).
// opts: weapon (game weapon type), shield, boss; for the host also gear (host.gear: slot -> GEAR id), skin (hex), bulk
// one sculpt of a baked body by its name: what is no part of the body itself (B.opts['loose'], tools/bosses/second.py)
export const bakedPart = (kind, name) => partsFor(kind).geo[name];
export function dress25(body, kind, { weapon, shield, boss, gear, skin, bulk } = {}) {
  if (!has25(kind)) return false;
  const { sp, opts } = partsFor(kind);
  let geo = partsFor(kind).geo;
  if (skin != null && skin !== sp.skin) geo = reskin(geo, sp.skin, skin);
  // Parts are noted here and drawn as one mesh at the end (js/sculpt/fuse.js). `id` names the part's geometry.
  const parts = [], tint = skin != null && skin !== sp.skin ? ':' + skin : '';
  const holder = (joint, g, id, thick = 0.011, off = null) => { if (g) parts.push({ joint, geo: g, id, thick, off }); };
  // drop the old build (it used to stay on, hidden, and cost its upkeep every frame); a parasite's own pieces stay
  // (_baseMeshes was listed before the parasite grew, so it holds none of it. Some parasites name the whole torso or head
  // as their tail: the old blocks in there used to be kept and showed through the sculpt.)
  for (const m of body._baseMeshes || []) m.removeFromParent();
  body._baseMeshes = []; body.cape = body.tabard = null;
  body.dressed = true; body.sculpted = true; body.sp25 = sp;

  // a fit group between the scaled container and the hips: the game rescales `inner` freely (elites, bosses)
  const fit = new THREE.Group(); fit.scale.setScalar(FIT * (boss ? 1.05 : (sp.scale ?? 1)));
  body.inner.remove(body.hips); fit.add(body.hips); body.inner.add(fit); body.fit = fit;

  // joints moved to the sculpt's proportions
  body.hips.position.set(0, sp.hipY, 0);
  holder(body.hips, geo.pelvis, 'pelvis');
  body.torso.position.copy(B(0, 0.06, 0));
  holder(body.torso, geo.torso, 'torso');
  body.head.position.copy(B(0.03, 0.55, 0));
  body.head.scale.setScalar(sp.head ?? 1); // puppets have big heads
  holder(body.head, geo.head, 'head', 0.009);
  // arms: shoulder group = the Body's arm, an elbow group under it carries the forearm and the hand
  const arm = (g, side, ua, fa) => {
    g.position.copy(B(-0.01, 0.4, side * sp.sw));
    holder(g, geo[ua], ua);
    const el = new THREE.Group(); el.position.copy(B(0, -sp.ua, 0)); el.rotation.x = -0.35; g.add(el);
    holder(el, geo[fa], fa);
    const hand = new THREE.Group(); hand.position.copy(B(0.012, -sp.fa - 0.055 * sp.hand, 0)); el.add(hand);
    return [el, hand];
  };
  [body.elL, body.handL] = arm(body.armL, 1, 'uaN', 'faN');
  [body.elR, body.handR] = arm(body.armR, -1, 'uaF', 'faF');
  const leg = (g, side, th, sh) => {
    g.position.copy(B(0, -0.03, side * sp.hw));
    holder(g, geo[th], th);
    const kn = new THREE.Group(); kn.position.copy(B(0, -sp.th, 0)); kn.rotation.x = 0.08; g.add(kn);
    holder(kn, geo[sh], sh);
    return kn;
  };
  body.knL = leg(body.legL, 1, 'thN', 'shN');
  body.knR = leg(body.legR, -1, 'thF', 'shF');
  // a parasite built for the old, bigger head: shrink it onto the sculpted one
  // these two show only as green eyes (below): the first worm's tail of five beads out of the ear looked like a row of eyes, and the
  // swarm's eyes, placed for the old bigger head, hung in the air (December 27)
  if (body.parasiteKind === 'vermis') body.wormTail?.removeFromParent();
  for (const o of body.parasiteKind === 'eyeSwarm' ? body.wormParts : []) o.removeFromParent();
  if (['vermis', 'eyeSwarm'].includes(body.parasiteKind)) { body.wormTail = null; body.wormParts = null; }
  if (body.wormTail && body.wormTail.parent === body.head) { body.wormTail.scale.setScalar(0.6); body.wormTail.position.y -= 0.065; }
  if (body.parasiteKind === 'graftedHand' && body.wormTail) { body.handL.add(body.wormTail); body.wormTail.position.set(0, -0.05, 0); body.wormTail.scale.setScalar(0.5); } // (it hung where the old, longer arm ended: in the air beside the leg)
  // the joint each part hangs from, so armour pieces can follow the same parts
  const J = body.j25 = { pelvis: body.hips, torso: body.torso, head: body.head, uaN: body.armL, faN: body.elL, uaF: body.armR, faF: body.elR, thN: body.legL, shN: body.knL, thF: body.legR, shF: body.knR };
  // the host's bought armour: a shell per covered part, on the same joint (cut off with it)
  for (const slot of ['chest', 'legs', 'feet', 'shoulders', 'head', 'charm']) {
    const id = gear?.[slot];
    if (!id) continue;
    for (const [part, g] of Object.entries(gearGeo(id))) if (J[part]) holder(J[part], g, id + '/' + part, part === 'head' ? 0.009 : 0.011);
  }
  if (bulk) { const w = Math.pow(bulk, 0.8); fit.scale.x *= w; fit.scale.z *= w; } // a mightier body is broader, not taller

  // eyes: a glow, or a pale eyeball with an iris (hidden for closed helms)
  // both in one mesh, with materials shared by every body (they are only ever swapped, never changed)
  const e = new THREE.Mesh(eyePair(), eyeMat(sp.eyeGlow, sp.eyes));
  body.head.add(e); body.eyes = [e]; e.userData.own = e.material;
  if (body.parasiteKind) { // the player's body: its eyes are green while the worm is in it (Body.setEyes)
    e.userData.green = [0.042, -0.042].map(z => { const s = glowSprite(0x1fc850, 0.045); s.position.copy(B(0.11, 0.124, z)); e.add(s); return s; }); e.userData.lit = eyeMat(true, 0x2be35c); e.userData.dead = eyeMat(false, 'dead'); body.setEyes('green');
  }
  if (sp.eyeGlow) for (const z of [0.042, -0.042]) { const s = glowSprite(sp.eyes, 0.045); s.position.copy(B(0.106, 0.124, z)); e.add(s); }
  if (sp.eyes === 0x000000) e.visible = false;
  body.eyeGlow25 = !!sp.eyeGlow;

  // weapon in the right hand, a shield on the left forearm
  const wk = WEAPON_OF[gear?.weapon] ?? WEAPON[weapon] ?? opts.weapon;
  if (wk === 'bow') { // a bow in the left hand
    const w = new THREE.Group(); body.handL.add(w);
    holder(w, weaponGeo('bow'), 'w:bow', 0.008);
    body.bow = w; body.weapon25 = wk;
  } else if (wk && wk !== 'none') {
    const w = new THREE.Group(); body.handR.add(w);
    w.rotation.x = -0.35; // tip a little up from the forearm line
    holder(w, weaponGeo(wk), 'w:' + wk, 0.008);
    body.weapon = w; body.weapon25 = wk;
    if (PAIR[gear?.weapon] && !gear.shield) { const o = new THREE.Group(); body.handL.add(o); o.rotation.x = -0.35; holder(o, weaponGeo(PAIR[gear.weapon]), 'w2:' + wk, 0.008); }
  }
  // parts that move on their own (wings), on a pivot at their root
  const pivots = {};
  for (const [k, [joint, at]] of Object.entries(opts.attach || {})) {
    const on = J[joint] || pivots[joint]; if (!geo[k] || !on) continue; // a wing's tip hangs on the wing
    if (k === 'hat' && gear?.head) continue; // a bought helmet replaces the class's hat or hood
    const p = new THREE.Group(); p.position.copy(B(...at)); on.add(p);
    holder(p, geo[k], k, 0.006); pivots[k] = p;
  }
  if (['demon', 'larva', 'tide'].includes(opts.wings)) stirSecond(body, pivots, opts.wings); // a great one that has changed
  else if (opts.wings === 'soar') soar(body, pivots, opts.beat);
  else if (opts.wings) flapWings(body, [pivots.wingN, pivots.wingF].filter(Boolean), opts.wings);
  // the great ones (tools/bosses): a staff tilted in the hand, parts that are light and not surface, soft glows on any joint, parts that live
  for (const [k, z] of Object.entries(opts.tilt || {})) if (pivots[k]) pivots[k].rotation.x = -z;
  if (pivots.worm && body.wormTail) { body.wormTail.removeFromParent(); body.wormTail = null; } // the Rival's worm is sculpted now: no string of beads
  const lights = [];
  for (const [k, [joint, at, gain]] of Object.entries(opts.lit || {})) {
    const on = J[joint] || pivots[joint]; if (!geo[k] || !on) continue;
    const m = new THREE.Mesh(geo[k], litMat(gain)); m.rotation.y = -Math.PI / 2; m.position.copy(B(...at)); on.add(m); lights.push(m);
  }
  for (const [joint, x, y, z, c, s] of opts.glow || []) { const g = glowSprite(c, s); g.position.copy(B(x, y, z)); g.material.opacity = 0.55; (J[joint] || pivots[joint])?.add(g); lights.push(g); }
  if (boss) body.dim = (k) => dimLights(lights, k); // (when it dies: js/battle/fall.js)
  if (boss) stirParts(body, pivots, BOW[kind]);
  body.pivots = pivots; // (the film moves them by hand: tools/film)
  // candle flames and other lights on the torso
  for (const [x, y, z] of opts.flames || []) {
    for (const [c, s] of [[0xffc070, 0.09], [0xff7a30, 0.16]]) { const g = glowSprite(c, s); g.position.copy(B(x, y, z)); body.torso.add(g); }
  }
  const sk = SHIELD_OF[gear?.shield] || ((shield ?? opts.offhand === 'shield') && 'shield');
  if (sk) {
    const s = new THREE.Group(); body.elL.add(s);
    const on = new THREE.Vector3(0.03, -sp.fa * 0.55, 0.085), mine = !!gear?.shield;
    if (mine) { // the player's stands upright on the bent arm, not along it: outside the arm, whatever sleeve or plate that arm wears
      const [size, out, up, fwd] = SHIELD_FIT[sk]; let side = 0; // (body -x = sculpt z = its left, the side we see)
      for (const p of parts) if (p.joint === body.elL) { p.geo.computeBoundingBox(); side = Math.max(side, p.geo.boundingBox.max.z); }
      s.rotation.x = 1; s.scale.setScalar(size * (0.75 + 0.25 * (opts.bulk || 1)));
      s.position.set(-side - out, -sp.fa * 0.6, 0).add(new THREE.Vector3(0, up, fwd).applyEuler(s.rotation));
    }
    holder(s, weaponGeo(sk), 'w:' + sk, 0.009, mine ? undefined : on);
    body.shield = s;
  }
  body.dims = { ...body.dims, legLen: sp.hipY * FIT, torsoH: 0.55 };
  // the blood of a fight lies thickest on what strikes, then on the chest, least on the head (Battle.bloody)
  const RED = new Map([[body.handR, 1], [body.elR, 0.95], [body.elL, 0.9], [body.armR, 0.78], [body.armL, 0.72], [body.torso, 0.6], [body.hips, 0.48], [body.head, 0.26]]);
  for (const p of parts) p.gore = p.id.startsWith('w:') ? 1 : RED.get(p.joint) ?? 0.4;
  // one mesh for the lot, added last so its joints are placed before it; its flash is this body's own
  const f = new FusedBody(kind + tint + '|' + parts.map(p => p.id).join(','), parts, body.u25 = flashUniforms());
  body.root.add(f); body.mats.push(f.material); body.fused = [f];
  return true;
}

const flashUniforms = () => ({ uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(0xffffff) }, uGlow: { value: 0 }, uGlowColor: { value: new THREE.Color(0x7dff8a) }, uAge: { value: 0 }, uHeat: { value: 0 }, uGore: { value: 0 } });
// a part of the body (with everything below it) is about to be cut off: it takes its share of the sculpt along
export function release25(body, piece) {
  for (const f of [...body.fused || []]) { const g = f.release(piece); if (g) body.fused.push(g); }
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

// great wings spread to the sides (and a jellyfish's bell). beat: [how fast, how far, held how high, the tip's lag: how far, how high]
function soar(body, { wingN, wingF, tipN, tipF, bell }, [w, amp, rest, tipAmp = 0, tipRest = 0]) {
  const an = body.animate.bind(body); let up = rest, tip = tipRest;
  body.animate = (dt, st) => {
    an(dt, st);
    body._wt = (body._wt ?? Math.random() * 9) + dt;
    const a = body._wt * w, live = st.mode !== 'dead' && st.mode !== 'down', k = 1 - Math.exp(-dt * (live ? 30 : 5));
    up += ((live ? rest + amp * (Math.sin(a) + 0.22 * Math.sin(a * 2)) : -0.75) - up) * k; tip += ((live ? tipRest + tipAmp * Math.sin(a - 1.15) : -0.5) - tip) * k;
    if (wingN) wingN.rotation.z = -up; if (wingF) wingF.rotation.z = up; if (tipN) tipN.rotation.z = -tip; if (tipF) tipF.rotation.z = tip;
    if (bell) { const q = live ? Math.sin(a) : -0.6; bell.scale.set(1 + 0.07 * q, 1 - 0.08 * q, 1 + 0.07 * q); }
  };
}

// flames and glowing eyes sculpted into a great one: drawn as light, in their own colours
const LIT = new Map();
export function litMat(gain = 1) { if (!LIT.has(gain)) { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.color.setScalar(gain); LIT.set(gain, m); } return LIT.get(gain); }
// what shines in a great one goes out: k 1 as it was, 0 dark. The light itself is shared, so whoever dies takes a copy of it first
function dimLights(L, k) {
  for (const m of L) { const u = m.userData; if (!u.own) { u.own = m.material = m.material.clone(); u.was = m.isSprite ? u.own.opacity : u.own.color.clone(); } if (m.isSprite) { u.own.opacity = u.was * k; m.visible = k > 0.01; } else u.own.color.copy(u.was).multiplyScalar(0.04 + 0.96 * k); }
}
// what moves by itself on a great one: the four hooked arms and the crown of hooks of the Mother, the organ on the Colossus's back, the
// Rival's worm. Slowly while it stands; drawn back and thrown forward with a blow (it lands at 0.55, js/battle/motion.js); up while it casts.
// x, y: how far each part goes with the blow. Only looks: nothing here hits anybody
const STIR = { xaN: [0.55, 0.75, 0.10], xaF: [0.55, -0.75, 0.10], xbN: [0.6, 0.9, 0.09], xbF: [0.6, -0.9, 0.09], halo: [0.1, 0, 0.03], organ: [0.08, 0, 0.012], worm: [0.5, 0, 0.12] };
const BOW = { bellAbbot: 0.3, choirColossus: 0.34 }; // these two carry too much on their backs to bend further: the cape and the pipes would stand on end
function stirParts(body, pivots, bow = 0) {
  const L = Object.entries(STIR).filter(([k]) => pivots[k]).map(([k, s], i) => ({ g: pivots[k], s, p: i * 1.9, own: pivots[k].rotation.clone() }));
  if (!L.length && !bow) return;
  const an = body.animate.bind(body); let t = Math.random() * 9, hit = 0;
  body.animate = (dt, st) => {
    an(dt, st); if (st.mode === 'dead' || st.mode === 'down') return;
    if (bow && body.torso.rotation.x > bow) body.torso.rotation.x = bow + (body.torso.rotation.x - bow) * 0.25;
    t += dt;
    const a = st.mode === 'attack' ? st.t || 0 : -1, to = a >= 0 ? (a < 0.46 ? -0.8 * Math.min(1, a / 0.36) : a < 0.75 ? 1 : 0.3) : st.mode === 'cast' ? -1.1 : 0;
    hit += (to - hit) * Math.min(1, dt * (to > 0.5 ? 26 : 7));
    for (const { g, s, p, own } of L) if (g.parent) g.rotation.set(own.x + s[0] * hit + Math.sin(t * 1.1 + p) * s[2], own.y + s[1] * hit + Math.sin(t * 0.8 + p * 1.7) * s[2], own.z + Math.sin(t * 0.9 + p * 0.6) * s[2] * 0.6);
  };
}

const capRadius = (sp, name) => 1.1 * (name.startsWith('arm') ? sp.arm[0] : name.startsWith('leg') ? sp.leg[0] : name === 'head' ? sp.neck * 1.3 : sp.belly[0]);
// every cap any body can need: { 'cap:0.055': geometry }
export function sculptCaps() {
  const out = {};
  for (const id of Object.values(KIND)) { const sp = defOf(id).spec; for (const n of ['arm', 'leg', 'head', 'torso']) { const r = capRadius(sp, n); out['cap:' + r.toFixed(3)] = capGeo(r, true); } }
  return out;
}
// A meat-and-bone cap for a cut: on the body (facing the lost part) or on the part (facing the body).
export function stump25(body, name, onPart) {
  const sp = body.sp25;
  const cap = stumpCap(capRadius(sp, name));
  const up = name === 'head' || name === 'torso'; // these parts leave upward
  cap.rotation.x = (up ? onPart : !onPart) ? Math.PI : 0;
  return cap;
}
