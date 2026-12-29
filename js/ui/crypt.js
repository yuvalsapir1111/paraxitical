// PARAXITICAL — the crypt: one dark room under the church, where the worm chooses a body (tombs.js) and a world (gates.js), and where
// its own body is looked at (bodyroom.js). Here: the room itself, its light, the letters cut in its stones, and the worm on its floor.
// Everything is built when a page opens and thrown away when the scene changes (SCENE.leave, js/world/scenes.js).
import * as THREE from 'three';
import { R, setView } from '../engine/render.js';
import { GFX } from '../engine/gfx.js';
import { glow } from '../engine/textures.js';
import { partMesh, U } from '../sculpt/look.js';
import { shape, shapesReady } from '../sculpt/crypt.js';
import { BAKED } from '../sculpt/dress25.js';
import { flames, loadSet, setNow } from '../world/set25.js';
import { SCENE, buildCrypt } from '../world/scenes.js';
import { WormBody } from '../tutorial/wormbody.js';
import { STAT_KEYS } from '../game/data.js';
import { SFX } from '../engine/audio.js';
import { STAT_WORD } from './glyphs.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
export const GOLD = '#ffbe4a', BONE = '#d3c7ab';
export const ROWS = STAT_KEYS.map(k => [k, STAT_WORD[k][0]]);

// ---------- what has to be there before the door opens ----------
const PICS = new Map(); // the view through each gate: photographs of the worlds, taken in the game (assets/ui/worlds)
const picture = (id) => {
  if (PICS.has(id)) return; PICS.set(id, null);
  new THREE.TextureLoader().load(`assets/ui/worlds/${id}.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; PICS.set(id, t); }, undefined, () => PICS.set(id, dark()));
};
const dark = () => { const t = new THREE.DataTexture(new Uint8Array([14, 12, 12, 255]), 1, 1); t.needsUpdate = true; return t; }; // (one that would not download)
export const view = (id) => PICS.get(id);
const WORMS = new Map(), worm = (id) => { if (WORMS.has(id)) return; WORMS.set(id, null); const im = new Image(); im.onload = () => WORMS.set(id, im); im.onerror = () => WORMS.set(id, false); im.src = `assets/ui/worms/${id}.webp`; };
export const wormPicture = (id) => WORMS.get(id);
// bodies: whose own models are needed; worlds, worm: whose pictures are
const LETTERS = '700 40px Cinzel'; // the fonts are drawn on canvases here, and a canvas does not wait for them
export const cryptHere = ({ bodies = [], worlds = [], worm: w }) => BAKED.ready && document.fonts.check(LETTERS) && !!setNow('sepulch') && (BAKED.lazyReady || shapesReady() && bodies.every(h => BAKED.has('host_' + h.archetype))) && worlds.every(id => PICS.get(id)) && (!w || wormPicture(w) != null);
export function cryptComes(need, longest = 15000) {
  loadSet('sepulch').catch(() => {}); document.fonts.load(LETTERS).catch(() => {}); need.worlds?.forEach(picture); if (need.worm) worm(need.worm);
  const t0 = performance.now(), late = need.bodies?.find(h => !BAKED.has('host_' + h.archetype)); if (late) BAKED.first = 'host_' + late.archetype;
  return new Promise((done) => { const look = () => (cryptHere(need) || performance.now() - t0 > longest ? done() : setTimeout(look, 60)); look(); }); // (on a very slow line it opens without what is missing)
}

// ---------- writing on things ----------
// a flat sheet that draw(g, w, h) writes on, in metres
export function sign(w, h, draw, px = 420) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(px, px); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = own(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })), 6); m.userData.sheet = t; return m;
}
// letters cut into stone and rubbed with old gilding: a dark cut above, light caught on the lower edge
export function cut(g, s, x, y, size, col = BONE, weight = 700) {
  g.font = `${weight} ${size}px Cinzel`;
  g.fillStyle = 'rgba(0,0,0,.9)'; g.fillText(s, x, y - size * 0.045); g.fillText(s, x - size * 0.03, y - size * 0.02);
  g.fillStyle = 'rgba(255,230,180,.22)'; g.fillText(s, x, y + size * 0.04);
  g.fillStyle = col; g.fillText(s, x, y);
}
const own = (m, order) => { m.userData.own = true; m.renderOrder = order; return m; }; // made for this visit: thrown away with it

// ---------- light and dark ----------
export function fires(list) { // candle flames, all in one draw; each: [x, y, z, size]. lit(i, k): how high the i-th burns
  const m = own(flames(list), 7), s = m.geometry.attributes.aS;
  m.lit = (i, k) => { s.setX(i, list[i][3] * k); s.needsUpdate = true; };
  return m;
}
let soft = null;
function softGlow() {
  if (soft) return soft;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 12; i++) q.addColorStop(i / 12, `rgba(255,255,255,${(Math.pow(1 - i / 12, 3)).toFixed(4)})`);
  g.fillStyle = q; g.fillRect(0, 0, 256, 256); return (soft = new THREE.CanvasTexture(c));
}
export const halo = (x, y, z, size, color = 0xff9a48) => { const s = own(new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlow(), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), 4); s.position.set(x, y, z); s.scale.set(size, size, 1); return s; };
// a sheet of dark air in front of the scenery: the place is felt, and the bodies are what is seen
export const darkAir = (z, k) => { const m = own(new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshBasicMaterial({ color: 0x060505, transparent: true, opacity: k, depthWrite: false, fog: false })), 2.5); m.position.set(0, 5, z); return m; };
// a soft shadow on the floor
export const blot = (x, y, z, w, d, k = 0.6) => { const m = own(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow(), color: 0x000000, transparent: true, opacity: k, depthWrite: false, fog: false })), 2); m.position.set(x, y, z); return m; };
export const cryptSamples = () => [sign(0.1, 0.1, () => {}), darkAir(0, 0), blot(0, 0, 0, 1, 1), halo(0, 0, 0, 1)]; // (js/engine/warm.js builds their programs ahead of time)
export const stone = (name, x = 0, y = 0, z = 0) => { const m = partMesh(shape(name)); m.position.set(x, y, z); return m; };

// ---------- the room ----------
// pos, look: where it is seen from; light: how bright its sky, candle and moon are; candles: whether the room's own burn
export function openRoom(cls, { pos, look, light, candles = true }, ui, into = ui.root) {
  buildCrypt();
  while (R.actors.children.length) R.actors.remove(R.actors.children[0]);
  const g = new THREE.Group(), lights = [R.hemi, R.keyLight, R.moonLight], was = { rim: U.uRimStr.value, cold: U.uCold.value.clone(), k: lights.map(l => l.intensity) }; R.world.add(g);
  U.uRimStr.value = 0.3; U.uCold.value.set(0.16, 0.17, 0.2); lights.forEach((l, i) => { l.intensity = light[i]; }); // (hardly any blue here: a calm place, with one warm light)
  R.spellLight.intensity = 0;
  // a window narrower than the room is wide: it is seen from further back
  const S = { g, t: 0, tick: null, off: [], bodies: [], el: null };
  S.frame = () => { const k = Math.max(1, 0.84 / R.camera.aspect); setView('box', S.shot = { pos: pos.map((v, i) => look[i] + (v - look[i]) * k), look: [...look] }); };
  S.frame();
  // the floor ends in the dark: a tall, narrow window would see the edge of the stage
  const edge = sign(60, 9, (q, w, h) => { const d = q.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(5,4,4,0)'); d.addColorStop(0.16, 'rgba(5,4,4,1)'); q.fillStyle = d; q.fillRect(0, 0, w, h); }, 8);
  edge.material.depthTest = false; edge.position.set(0, -3.95, 4.7); edge.renderOrder = 30; g.add(edge);
  // always three lamps, lit or not: another number of lights would be another set of graphics programs to wait for
  const dim = GFX.low ? 1.6 : 1; // (Low graphics have no film grade to lift the dark)
  const lamps = [0, 1, 2].map(() => { const l = new THREE.SpotLight(new THREE.Color(0xffb36a).multiplyScalar(dim), 0, 16, 0.42, 0.75, 1.1); g.add(l, l.target); return l; }); let used = 0;
  S.lamp = (from, to, angle = 0.42, reach = 16) => { const l = lamps[used++]; l.position.set(...from); l.target.position.set(...to); l.angle = angle; l.distance = reach; return l; };
  S.body = (b, x, y, z, k = 1) => { b.root.position.set(x, y, z); b.root.scale.setScalar(k); R.actors.add(b.root); S.bodies.push(b); return b; };
  const el = S.el = document.createElement('div'); el.className = 'crypt pass ' + cls; into.appendChild(el);
  const size = () => { if (!S.act) S.frame(); }; addEventListener('resize', size);
  R.animated.push((t, dt) => {
    dt = Math.min(dt, 0.05); S.t += dt;
    if (!candles) setNow('sepulch')?.flameMesh?.removeFromParent();
    S.tick?.(dt);
  });
  SCENE.leave = () => {
    removeEventListener('resize', size); S.off.forEach(f => f()); el.remove(); S.gone = true;
    for (const b of S.bodies) b.root.removeFromParent();
    g.traverse(o => { if (o.userData.own) { if (!o.isSprite) o.geometry.dispose(); o.userData.sheet?.dispose(); o.material.dispose(); } });
    U.uRimStr.value = was.rim; U.uCold.value.copy(was.cold); lights.forEach((l, i) => { l.intensity = was.k[i]; }); R.spellLight.intensity = 0; if (R.shot === S.shot) R.shot = null;
  };
  return S;
}
// one of three things in a row is the one that is pointed at: at = where each stands. Its button is under it
export function choose(S, ui, at, foot, sel) {
  const p = V(), k = at.map((_, i) => +(i === sel)), sx = (x) => (p.set(x, 0.6, 0.5).project(R.camera).x + 1) / 2;
  const btns = [...S.el.querySelectorAll('.cr-buy')], on = () => btns.forEach((q, i) => q.classList.toggle('on', i === C.sel));
  const C = { sel, k, pick(i, quiet) { if (S.act || i < 0 || i === C.sel) return; C.sel = i; on(); if (!quiet) SFX.clink?.(); } };
  const move = (e) => {
    if (ui.panelOpen || S.act) return;
    const q = e.target.closest?.('button'); if (q) return void (q.classList.contains('cr-buy') && C.pick(btns.indexOf(q)));
    let best = -1, d = 0.17; at.forEach((x, i) => { const w = Math.abs(sx(x) - e.clientX / innerWidth); if (w < d) { d = w; best = i; } }); C.pick(best);
  };
  for (const n of ['pointermove', 'pointerdown']) { addEventListener(n, move); S.off.push(() => removeEventListener(n, move)); }
  C.tick = (dt) => {
    at.forEach((x, i) => {
      k[i] += ((i === C.sel ? 1 : S.act ? -0.2 : 0) - k[i]) * Math.min(1, dt * 5);
      btns[i].style.left = sx(x) * 100 + '%'; p.set(x, 0, foot).project(R.camera); btns[i].style.top = Math.min(90, (1 - p.y) * 50) + '%';
    });
  };
  on(); return C;
}

// ---------- the worm: you ----------
// it lies on the floor before what is chosen, and crawls along when another is pointed at
export class Crawler {
  constructor(S, x, parasite) {
    this.g = new THREE.Group(); S.g.add(this.g);
    Object.assign(this, { length: 1.7, eaten: 0, t: 0, speed: 0, skin: parasite, fat: 0.13, z: 1.55, path: Array.from({ length: 120 }, (_, i) => V(x + 0.9 - i * 0.05, 0.15, 1.55 + Math.sin(i * 0.12) * 0.12)) });
    this.head = this.path[0].clone(); this.body = new WormBody(this); this.body.slime.visible = false; S.off.push(() => this.body.remove());
  }
  track() { if (this.head.distanceTo(this.path[0]) > 0.025) { this.path.unshift(this.head.clone()); if (this.path.length > 400) this.path.pop(); } }
  to(x, dt) {
    const d = x + 0.9 * (x >= this.head.x - 0.92 ? 1 : -1) - this.head.x, v = clamp(d * 4, -4.6, 4.6); this.t += dt;
    this.speed = Math.abs(v) < 0.1 ? 0 : Math.abs(v); this.head.x += v * dt; this.head.z = this.z + Math.sin(this.head.x * 1.7) * 0.13;
    this.track(); this.body.layout(dt);
  }
}
