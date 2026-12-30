// PARAXITICAL — photographs every piece the shops sell, from the very 3D model the body wears. A tool: the game loads the
// saved pictures (assets/ui/gear). Run it after a gear model changes: see index.html beside this file.
import * as THREE from 'three';
import { partMesh } from '../../js/sculpt/look.js';
import { weaponGeo, loadBaked, BAKED } from '../../js/sculpt/dress25.js';
import { WEAPON_OF, SHIELD_OF, PAIR } from '../../js/sculpt/gear25.js';
import { makeHostBody } from '../../js/battle/actors.js';
import { GEAR } from '../../js/game/data.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lathe = (p, n = 40) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), std = (color, roughness, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
let R = null;
const gl = (w, h) => { if (!R) { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.2; R.setClearColor(0, 0); R.setPixelRatio(1); } R.setSize(w, h, false); return R; };
const lit = (s, warm = 5, cool = 2.4) => { s.add(new THREE.HemisphereLight(0x8a94ac, 0x5a4028, 1.7)); const k = new THREE.DirectionalLight(0xffc488, warm); k.position.set(-3, 3, 4); s.add(k); const m = new THREE.DirectionalLight(0x8fb0e8, cool); m.position.set(4, 1.5, -2); s.add(m); return s; };
const still = (w, h, scene, cam) => { const c = document.createElement('canvas'), r = gl(w * 2, h * 2); c.width = w; c.height = h; r.render(scene, cam); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, w, h); return c; };
// cut the empty rim off, so a thing stands on its shelf and hangs from its hook without gaps
const trim = (c) => { const x = c.getContext('2d'), { width: w, height: h } = c, d = x.getImageData(0, 0, w, h).data; let l = w, r = 0, t = h, b = 0; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 12) { if (i < l) l = i; if (i > r) r = i; if (y < t) t = y; if (y > b) b = y; } const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1; o.getContext('2d').drawImage(c, -l, -t); return o; };
export const ready = async () => { await loadBaked(); await BAKED.promise; await BAKED.lazy; };

// a weapon, hanging point down
export function weapon(id) {
  const s = lit(new THREE.Scene(), 6, 3), m = partMesh(weaponGeo(WEAPON_OF[id])), g = new THREE.Group(), b = new THREE.Box3().setFromObject(m), c = b.getCenter(V()), z = b.getSize(V()); m.position.sub(c); g.add(m);
  if (PAIR[id]) { const two = new THREE.Group(), n = m.clone(); g.remove(m); for (const [q, s] of [[m, 1], [n, -1]]) { const h = new THREE.Group(); h.add(q); h.position.y = s * 0.05; h.rotation.set(s < 0 ? Math.PI : 0, 0, s * 0.09); two.add(h); } g.add(two); } // (a pair hangs crossed)
  const ax = z.x > z.y && z.x > z.z ? 'x' : z.z > z.y ? 'z' : 'y', L = Math.max(z.x, z.y, z.z); if (ax === 'x') g.rotation.z = Math.PI / 2; if (ax === 'z') g.rotation.x = Math.PI / 2;
  const o = new THREE.Group(); o.add(g); if (GEAR[id].kind === 'sword') g.rotation.z += Math.PI; o.rotation.y = 0.5; if (ax === 'z' ? z.x < z.y : z.x < z.z) o.rotation.y += Math.PI / 2; s.add(o);
  const H = L * 1.06, W = H * 0.42, cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.01, 50); cam.position.set(0, 0, 10); return still(252, 600, s, cam);
}

// a shield, its face to the room, turned a little so that its curve shows
export function shield(id) {
  const s = lit(new THREE.Scene(), 5.4, 3), m = partMesh(weaponGeo(SHIELD_OF[id])), g = new THREE.Group(), b = new THREE.Box3().setFromObject(m); m.position.sub(b.getCenter(V())); g.add(m); g.rotation.set(0.1, 0.42, 0); s.add(g); g.updateMatrixWorld(true);
  const z = new THREE.Box3().setFromObject(g).getSize(V()), w = 380, h = 440, H = Math.max(z.y, z.x * h / w) * 1.08, W = H * w / h, cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.01, 50); cam.position.set(0, 0, 10); return trim(still(w, h, s, cam));
}

// a piece of armour: the shells of a body that wears nothing else, in the pose of an empty suit
const SHOW = { head: [0.5, 0.06, 1.25], shoulders: [0.42, 0.18, 1.1], chest: [0.42, 0.05, 1.08], legs: [0.5, 0.04, 1.1], feet: [0.75, 0.32, 1.16], charm: [0.35, 0.05, 1.06] }; // turned, seen from above, room round it
export function armour(id) {
  const it = GEAR[id], host = { archetype: 'none', weapon: 'sword', age: 25, lifespan: 60, stats: { might: 10, vigor: 10 }, traits: [], upgrades: {}, name: 'x', look: 1, gear: { [it.slot]: id }, bulk: 1 };
  const b = makeHostBody(host, { palette: {} }, null), s = lit(new THREE.Scene(), 5.4, 3), g = new THREE.Group(), turn = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
  b.root.rotation.set(0, 0, 0); b.yaw?.rotation.set(0, 0, 0); for (const k of ['torso', 'head', 'armL', 'armR', 'elL', 'elR', 'legL', 'legR', 'knL', 'knR', 'hips']) b[k]?.rotation.set(0, 0, 0);
  b.armL.rotation.z = 0.3; b.armR.rotation.z = -0.3; b.elL.rotation.x = b.elR.rotation.x = -0.12; b.legL.rotation.z = 0.05; b.legR.rotation.z = -0.05;
  b.root.updateMatrixWorld(true);
  for (const p of b.fused[0].parts) if (p.id.startsWith(id + '/')) { const m = partMesh(p.geo); m.matrixAutoUpdate = false; m.matrix.copy(p.joint.matrixWorld).multiply(turn); g.add(m); }
  const [ry, rx, room] = SHOW[it.slot], o = new THREE.Group(), q = new THREE.Group(); q.add(g); q.rotation.y = -ry; o.add(q); o.rotation.x = rx; s.add(o); o.updateMatrixWorld(true);
  const box = new THREE.Box3(), v = V(); // (its true outline as the camera sees it, not the box of its boxes)
  g.traverse(m => { const P = m.geometry?.attributes.position; if (P) for (let i = 0; i < P.count; i += 3) box.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)); });
  const c = box.getCenter(V()), z = box.getSize(V()), w = 380, h = 440, H = Math.max(z.y, z.x * h / w) * room, W = H * w / h, cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.01, 60); cam.position.set(c.x, c.y, 20); return trim(still(w, h, s, cam));
}

// a bottle: blown glass, what is in it, and wax over the cork
const BOTTLE = { blackDraught: [[0, 0], [0.34, 0], [0.4, 0.05], [0.4, 0.6], [0.32, 0.76], [0.13, 0.86], [0.12, 1.12], [0.17, 1.15], [0.17, 1.21]], ironTincture: [[0, 0], [0.42, 0], [0.45, 0.04], [0.3, 0.55], [0.14, 0.8], [0.12, 1.16], [0.17, 1.19], [0.17, 1.24]], bloodCup: [[0, 0], [0.2, 0], [0.4, 0.14], [0.47, 0.36], [0.38, 0.62], [0.14, 0.78], [0.12, 1.02], [0.17, 1.05], [0.17, 1.11]], leechTonic: [[0, 0], [0.26, 0], [0.29, 0.04], [0.29, 0.88], [0.24, 0.98], [0.13, 1.04], [0.12, 1.26], [0.17, 1.29], [0.17, 1.35]] };
const LIQ = { blackDraught: 0x141018, ironTincture: 0x5a646e, bloodCup: 0x5e0708, leechTonic: 0x3d6a2a, wormwood: 0x3f7a2c, quicksilver: 0xb4bcc4 };
BOTTLE.wormwood = BOTTLE.leechTonic; BOTTLE.quicksilver = [[0, 0], [0.3, 0], [0.36, 0.05], [0.24, 0.3], [0.36, 0.58], [0.24, 0.8], [0.12, 0.9], [0.12, 1.14], [0.17, 1.17], [0.17, 1.23]];
export function bottle(id) {
  const s = lit(new THREE.Scene(), 3.2, 3), P = BOTTLE[id] || BOTTLE.bloodCup, col = LIQ[id] ?? new THREE.Color(GEAR[id].look.c), g = new THREE.Group(), top = P[P.length - 1][1], body = P.filter(p => p[1] < top - 0.36);
  g.add(new THREE.Mesh(lathe([...body.map(([x, y]) => [Math.max(0, x - 0.035), y * 0.94 + 0.03]), [0, body[body.length - 1][1] * 0.94 + 0.03]]), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, emissive: col, emissiveIntensity: 0.1 })));
  g.add(new THREE.Mesh(lathe(P), new THREE.MeshPhysicalMaterial({ color: 0xbfd0c0, transparent: true, opacity: 0.26, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, depthWrite: false })));
  const wax = new THREE.Mesh(lathe([[0, 0.17], [0.13, 0.17], [0.165, 0.13], [0.185, 0.02], [0.16, -0.1], [0.14, -0.13], [0.12, -0.1]]), new THREE.MeshPhysicalMaterial({ color: 0x4a100e, roughness: 0.55, clearcoat: 0.35 })); wax.position.y = top; g.add(wax);
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.1 + i * 0.05, 4, 10), wax.material), a = -0.5 + i * 0.75; d.position.set(Math.sin(a) * 0.145, top - 0.14 - i * 0.02, Math.cos(a) * 0.145); g.add(d); }
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 8, 30), std(0x8a7048, 1)); cord.rotation.x = Math.PI / 2; cord.position.y = top - 0.24; g.add(cord);
  for (const [px, k] of [[-0.2, 1], [0.24, 0.35]]) { const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.018 * (1 + k), 0.3 * k + 0.05, 4, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, opacity: 0.26 * k + 0.08 })); h.position.set(px * 0.95, 0.38, 0.37); h.rotation.z = px * 0.4; g.add(h); }
  g.position.y = -0.78; s.add(g); const cam = new THREE.PerspectiveCamera(20, 0.72, 0.1, 30); cam.position.set(0, 0.35, 5.2); cam.lookAt(0, -0.02, 0); return trim(still(302, 420, s, cam));
}
export const picture = (id) => GEAR[id].slot === 'weapon' ? weapon(id) : GEAR[id].slot === 'shield' ? shield(id) : GEAR[id].slot === 'potion' ? bottle(id) : armour(id);
export const IDS = Object.keys(GEAR);
