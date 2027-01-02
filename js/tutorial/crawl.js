// PARAXITICAL — the worm outside a body: it crawls left and right along the line of the fight after the mouse, and a click on a body that lies there
// sends it in. It never goes in by itself: that step is the player's own (December 27, Ofek).
// Used twice in the opening (js/tutorial/opening.js): the very first thing a new player does (one body, no words), and
// when that body is dead (giant.js): three bodies with a tag over each. A click picks one, and the worm crawls in by itself.
// The scene runs on its own (App state 'crawl'), beside any battle: nothing fights while the worm is outside.
import * as THREE from 'three';
import { R, worldToScreen, screenToWorld, addShake } from '../engine/render.js';
import { ring, blood, possessFx, dustFx, timed } from '../engine/fx.js';
import { glow, shaft } from '../engine/textures.js';
import { SFX } from '../engine/audio.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { LANE } from '../battle/parts.js';
import { WormBody } from './wormbody.js';
import { GLYPH, STAT_WORD, mark } from '../ui/glyphs.js';
import { stageTag } from '../ui/stage.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GLOW = LOOK25 ? 0.4 : 1; // the glow round the worm and under a body: fainter in candlelight
const ease = (k) => k * k * (3 - 2 * k);

// ---------- the worm: it follows the path its head took. One living body (wormbody.js); in the classic look, a chain of glowing beads ----------
class FloorWorm {
  constructor(x, z, dir = 1, skin = null) {
    this.skin = skin; // which worm the player is (wormskins.js)
    this.n = 19; this.gap = 0.15; this.t = 0; this.eaten = 0;
    this.g = new THREE.Group(); R.fx.add(this.g);
    const geo = new THREE.SphereGeometry(1, 12, 10), head = new THREE.Color(0xe6ffe9), mid = new THREE.Color(0x7dff9a), tail = new THREE.Color(0x2f8f4e);
    this.segs = LOOK25 ? [] : Array.from({ length: this.n }, (_, i) => {
      const k = i / (this.n - 1), c = i === 0 ? head : mid.clone().lerp(tail, k);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c }));
      m.userData.r = i === 0 ? 0.23 : 0.205 * (1 - k * 0.62) * (i % 2 ? 1 : 0.9); // ringed, thinner to the tail
      this.g.add(m); return m;
    });
    if (!LOOK25) for (const s of [-1, 1]) { const e = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x0a140c })); e.scale.setScalar(0.2); e.position.set(0.72, 0.42, s * 0.42); this.segs[0].add(e); }
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x7dff9a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    this.halo.scale.set(2.6, 2.2, 1); this.g.add(this.halo);
    this.pos = V(x, 0.18, z); this.vel = V();
    this.path = Array.from({ length: 60 }, (_, i) => V(x - dir * i * 0.05, 0.18, z)); // it starts stretched out behind its head
    if (LOOK25) this.body = new WormBody(this);
  }
  // crawl toward a point on its line; `y`: how high what it crawls over stands
  crawl(to, dt, max = 5.2, y = 0) {
    this.vel.set((to.x - this.pos.x) * 4, 0, (to.z - this.pos.z) * 4);
    const s = this.vel.length(); if (s > max) this.vel.multiplyScalar(max / s);
    this.pos.addScaledVector(this.vel, dt); this.pos.y += (0.18 + y - this.pos.y) * Math.min(1, dt * 9);
    this.speed = Math.min(s, max);
    if (this.speed > 0.6 && (this.sqT = (this.sqT ?? 0.2) - dt * this.speed) <= 0) { this.sqT = 2.6 + Math.random(); SFX.squelch(0.25); }
    this.track();
  }
  track() { if (this.pos.distanceTo(this.path[0]) > 0.02) { this.path.unshift(this.pos.clone()); if (this.path.length > 400) this.path.pop(); } }
  // place every bead along the path; `eaten` is how much of the worm has already gone into the body
  layout(dt) {
    this.t += dt;
    if (this.body) { this.body.layout(dt); this.halo.visible = this.body.g.visible; this.halo.position.copy(this.body.line[0]); this.halo.material.opacity = (0.36 + Math.sin(this.t * 5) * 0.08) * GLOW * 0.4; return; }
    let j = 0, run = 0;
    for (let i = 0; i < this.n; i++) {
      const m = this.segs[i], want = i * this.gap - this.eaten;
      if (want < -0.001) { m.visible = false; continue; }
      while (j < this.path.length - 2 && run + this.path[j].distanceTo(this.path[j + 1]) < want) { run += this.path[j].distanceTo(this.path[j + 1]); j++; }
      const a = this.path[j], b = this.path[j + 1] || a, L = a.distanceTo(b) || 1, u = clamp((want - run) / L, 0, 1);
      m.visible = true; m.position.copy(a).lerp(b, u);
      const hump = Math.sin(this.t * 9 - i * 0.75), mv = clamp((this.speed || 0) / 3, 0.15, 1);
      m.position.y += Math.max(0, hump) * 0.13 * mv; m.position.z += Math.sin(this.t * 6 - i * 0.6) * 0.03;
      m.scale.setScalar(m.userData.r * (1 + hump * 0.12 * mv));
      if (i === 0) { const c = this.path[Math.min(6, this.path.length - 1)]; m.rotation.y = Math.atan2(-(a.z - c.z), a.x - c.x); }
    }
    this.halo.visible = this.segs[0].visible; this.halo.position.copy(this.segs[0].position); this.halo.material.opacity = (0.36 + Math.sin(this.t * 5) * 0.08) * GLOW;
  }
  get length() { return this.n * this.gap; }
  remove() { this.body?.remove(); this.g.parent?.remove(this.g); this.g.traverse(o => { o.material?.dispose?.(); }); }
}

// where on its line the mouse points
const lineAt = (sx, sy, cx) => { const p = screenToWorld(sx, sy, V(), LANE); return V(clamp(p.x, cx - 9.5, cx + 9.5), 0, LANE); };
const chest = (a) => V(a.pos.x - (a.facing > 0 ? 1 : -1) * 1.15 * a.scale, 0.35, a.pos.z); // of a body lying on its back
const headOf = (a) => V(a.pos.x - (a.facing > 0 ? 1 : -1) * 1.8 * a.scale, 0.35, a.pos.z);

// o: { bodies: [{ a: Actor, data }], from: {x, z}, dir, cx: the middle of the view, pick: more than one lies there, each under its tag: a click on either chooses,
//      born: how the worm comes into the world, a scene before the crawl (tear.js), worm: one that is already out, shed: the dead body it came out of, zoom, onLeap(body), onEnter(body) }
export function startCrawl(app, o) {
  const C = app.crawl = { pick: false, zoom: BATTLE_ZOOM * 1.5, phase: 'free', t: 0, pt: 0, idle: 0, best: 1e9, dom: [], ...o };
  if (C.born) C.phase = 'born';
  C.worm = o.worm || new FloorWorm(o.from.x, o.from.z, o.dir ?? 1, app.game.run?.parasite);
  app.state = 'crawl'; app.mouse = app.mouse || { x: innerWidth * 0.3, y: innerHeight * 0.6 };
  document.body.classList.add('crawling'); document.body.classList.toggle('picking', C.pick); if (C.pick) C.bodies.forEach(b => tagFor(C, b));
  C.beacons = C.bodies.map(b => { // the body calls: a slow green pulse under it
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x6aff8a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.set(5.5, 2.6, 1); s.position.copy(chest(b.a)).setY(0.75); s.position.z -= 0.7; R.fx.add(s); return s;
  });
  return C;
}
// what a body is good at, over it: who it was, three marks from 1 to 10 with a bar each (its best one in gold), and the years it has left
const SHOWN = ['might', 'vigor', 'grace'];
function tagFor(C, b) {
  const s = b.data.stats, most = Math.max(...SHOWN.map(k => s[k] - (k === 'grace' ? 0 : 3))), left = b.data.lifespan - b.data.age, el = b.tag = document.createElement('button'); el.className = 'body-tag';
  el.innerHTML = `<b>${b.data.title}</b>${SHOWN.map(k => `<span class="${s[k] - (k === 'grace' ? 0 : 3) === most ? 'best' : ''}">${GLYPH[k]}<em>${STAT_WORD[k][0]}</em><i><u style="width:${mark(s[k]) * 10}%"></u></i><q>${mark(s[k])}</q></span>`).join('')}<div class="bt-stage">${stageTag(b.data.age)}</div><small>${GLYPH.hourglass}<q>${left}</q> years left</small>`;
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); choose(C, b); }); el.addEventListener('pointerenter', () => { C.over = b; }); el.addEventListener('pointerleave', () => { if (C.over === b) C.over = null; });
  document.body.appendChild(el); C.dom.push(el);
}
// Each tag over its body, and never one over another: in a narrow window they stand further apart than the bodies do, and each arrow still points at its own
function placeTags(C) {
  const L = C.bodies.filter(b => b.tag).map(b => ({ b, p: worldToScreen(chest(b.a).setY(1.25), { x: 0, y: 0 }) })).sort((p, q) => p.p.x - q.p.x); if (!L.length) return;
  if (C.tagFor !== innerWidth) { C.tagFor = innerWidth; C.tagW = L[0].b.tag.offsetWidth; }
  const step = C.tagW + 10, half = C.tagW / 2 + 10, X = L.map(o => o.p.x), m = X.length >> 1;
  for (let i = m + 1; i < X.length; i++) X[i] = Math.max(X[i], X[i - 1] + step);
  for (let i = m - 1; i >= 0; i--) X[i] = Math.min(X[i], X[i + 1] - step);
  const push = Math.max(0, half - X[0]) || Math.min(0, innerWidth - half - X.at(-1));
  L.forEach(({ b, p }, i) => { const x = X[i] + push, s = b.tag.style; s.left = x + 'px'; s.top = p.y + 'px'; s.setProperty('--at', clamp(p.x - x, 22 - C.tagW / 2, C.tagW / 2 - 22) + 'px'); });
}
// On each of them a mouse that clicks where it stands, with a ring that closes in and opens: all three alike and together, so no body is
// favoured and nothing looks like a drag (January 2, Omer and Ofek). They are there from the first moment until one is clicked
function placeTaps(C) {
  if (!C.pick || C.phase !== 'free') return;
  for (const b of C.bodies) {
    if (!b.tap) { b.tap = document.createElement('div'); b.tap.className = 'crawl-tap'; b.tap.innerHTML = `<i></i>${MOUSE}`; document.body.appendChild(b.tap); C.dom.push(b.tap); }
    const p = worldToScreen(chest(b.a), { x: 0, y: 0 }); b.tap.style.transform = `translate(${p.x}px, ${p.y}px)`;
  }
}
function choose(C, b) { if (C.phase !== 'free' || C.target) return; C.target = b; SFX.good?.(); ring(chest(b.a).setY(0.08), 0x9dffb0, 3.4, 0.6); document.body.classList.add('picked'); b.tag?.classList.add('mine'); }
export function newWorm(x, z, dir, skin) { return new FloorWorm(x, z, dir, skin); }

export function endCrawl(app) {
  const C = app.crawl; if (!C) return;
  app.crawl = null; document.body.classList.remove('crawling', 'crawl-hot', 'picking', 'picked');
  C.worm.remove(); for (const s of C.beacons) s.parent?.remove(s);
  for (const el of C.dom) el.remove();
}

// the worm is at the body: beside the chest or the head, in front of it or behind it
function touches(a, p) { const c = chest(a); return (Math.abs(p.x - c.x) < 1.15 && Math.abs(p.z - c.z) < 1.7) || headOf(a).distanceTo(p) < 1.05; }

// a spot on the line, but no further than the near end of the body
function beside(a, from, to) { const E = [headOf(a).x, a.pos.x + (a.facing > 0 ? 0.9 : -0.9) * a.scale], l = Math.min(...E) - 0.75, r = Math.max(...E) + 0.75; return V(from.x < a.pos.x ? Math.min(to.x, l) : Math.max(to.x, r), 0, to.z); }

// a click: on a body the worm goes there by itself
export function crawlClick(app, sx, sy) {
  const C = app.crawl; if (C?.phase === 'born') C.hurry = C.t > 0.6;
  if (!C || C.phase !== 'free') return;
  const b = C.pick ? bodyUnder(C, sx, sy) : C.bodies[0]; if (b) choose(C, b); // (one body: any click means it. December 30, Meirav)
}
// on one line, the way to a body can lead over another one
const climb = (C, x) => Math.max(0, ...[...C.bodies, ...(C.shed && !C.worm.eaten ? [{ a: C.shed }] : [])].filter(b => !b.falling && b !== C.target).map(b => 0.55 * clamp(2.2 - Math.abs(x - b.a.pos.x + 0.9 * b.a.facing), 0, 1)));
export function crawlTo(app, i) { const C = app.crawl; if (C?.phase === 'free' && C.bodies[i]) choose(C, C.bodies[i]); }
function bodyUnder(C, sx, sy) { // (between more than one: the nearest, however far. It is lit before the click)
  let best = null, bd = 1e9; const s = { x: 0, y: 0 };
  for (const b of C.bodies) for (const p of [chest(b.a), b.a.pos]) { worldToScreen(p, s); const d = Math.hypot((sx - s.x) * 0.7, sy - s.y); if (d < bd) { bd = d; best = b; } } // (the chest and the feet)
  return C.pick || bd < Math.min(innerWidth, 1600) * 0.075 ? best : null;
}

export function updateCrawl(app, dt) {
  const C = app.crawl; if (!C) return;
  C.t += dt; C.pt += dt;
  const W = C.worm, M = app.mouse, go = (p) => { C.phase = p; C.pt = 0; };
  for (const b of C.bodies) { // the bodies lie still (the chosen one is moved below)
    if (b !== C.into) { b.a.fall = 1; b.a.mode = 'down'; b.a.body.animate(dt, { mode: 'down', facing: b.a.facing, speed: 1, t: 0 }); b.a.sync(); }
  }
  C.old?.(dt);
  // camera: low and close over the floor, between the worm and what it wants
  const near = C.into || C.target || C.bodies.reduce((m, b) => !m || chest(b.a).distanceTo(W.pos) < chest(m.a).distanceTo(W.pos) ? b : m, null);
  if (C.phase === 'born') { if (C.born(dt, C)) { C.you = null; go('free'); } }
  else if (C.phase !== 'wake') {
    const k = Math.min(1, dt * 2.5);
    R.camTargetX = C.pick ? C.cx : clamp((W.pos.x + near.a.pos.x) / 2, C.cx - 3, C.cx + 3);
    R.camZoom += (C.zoom - R.camZoom) * k; R.camY += (-2.2 - R.camY) * k; R.camLook += (2.4 - R.camLook) * k;
    R.lift = C.lift ?? -0.9; R.spread = 1; R.camTargetZ = 0; // the puppet stage: the lens sinks toward the floor
  }
  const beat = (Math.sin(C.t * 3.4) + 1) / 2;
  C.beacons.forEach((s, i) => { const b = C.bodies[i], on = C.phase === 'free' && !b.falling; s.material.opacity += ((on ? (b === C.hot ? 0.8 : 0.2 + beat * 0.35) * GLOW : 0) - s.material.opacity) * Math.min(1, dt * 6); s.position.x = chest(b.a).x; });
  C.onFrame?.(dt, C);
  placeTags(C); placeTaps(C);

  if (C.phase === 'free') {
    const hot = C.target || C.over || bodyUnder(C, M.x, M.y);
    if (hot !== C.hot) { C.hot?.tag?.classList.remove('hot'); hot?.tag?.classList.add('hot'); C.hot = hot; document.body.classList.toggle('crawl-hot', !!hot); if (hot) SFX.hover?.(); }
    // it follows the mouse as far as the body and waits there for the click; between three it waits where it is
    const to = C.target ? chest(C.target.a) : C.pick ? W.pos : beside(near.a, W.pos, lineAt(M.x, M.y, C.cx));
    C.by = !C.pick && Math.abs(W.pos.x - beside(near.a, W.pos, near.a.pos).x) < 0.35;
    if (!C.locked) W.crawl(to, dt, C.target ? (C.pick ? 7 : 9) : 5.2, climb(C, W.pos.x));
    if (!C.pick && (C.callT = (C.callT ?? 0.8) - dt) <= 0) { C.callT = 1.85; ring(chest(near.a).setY(0.08), 0x7dff9a, 2.2, 0.9); SFX.heartbeat?.(0.55); }
    // close enough: it leaps
    const hit = C.locked ? null : C.target && touches(C.target.a, W.pos) ? C.target : null;
    if (hit) {
      C.into = hit; go('leap'); C.from = W.pos.clone(); C.hot = null;
      SFX.squelch(0.9); SFX.whisper?.(); C.ghost?.remove(); C.ghost = null;
      C.onLeap?.(hit);
    } else guide(C, W, near, dt);
  } else if (C.phase === 'leap') { // up in an arc and into the chest, bead after bead
    const a = C.into.a, k = Math.min(1, C.pt / 0.42), tgt = chest(a).add(V(0, 0.15, 0.25));
    if (k < 1) { W.pos.copy(C.from).lerp(tgt, k); W.pos.y += Math.sin(k * Math.PI) * 1.5; W.track(); }
    else {
      if (!C.bit) { C.bit = true; W.pos.copy(tgt); W.track(); SFX.chomp?.(); SFX.squelch(1); blood(tgt, 16, V(0, 1, 0), 4, 1); a.fall = 1; addShake(0.25); }
      W.eaten += dt * 5.5;
      a.body.animate(dt, { mode: 'flail', facing: a.facing, speed: 1.6, t: 0 }); a.fall = 1; a.sync(); a.body.root.position.y += Math.abs(Math.sin(C.t * 34)) * 0.07; // it jerks
      if (W.eaten > W.length) {
        go('wake');
        a.body.setEyes('green'); a.body.setFlash(1, 0x9dffb0); wormShown(a.body, true);
        const c = chest(a).setY(1); possessFx(c, LOOK25 ? 0.45 : 1); ring(c.clone().setY(0.1), 0x9dffb0, LOOK25 ? 3 : 5, 0.7); SFX.possess(); addShake(0.5);
        R.spellLight.position.copy(c).add(V(0, 1, 2)); R.spellLight.intensity = LOOK25 ? 30 : 60;
        C.zoom0 = R.camZoom; C.y0 = R.camY; C.l0 = R.camLook;
      }
    }
  } else if (C.phase === 'wake') { // the body gets up with green eyes, and the view opens to the whole field
    const a = C.into.a, k = Math.min(1, C.pt / 1.15);
    a.fall = 1 - ease(k); a.body.animate(dt, { mode: k < 0.75 ? 'stun' : 'idle', facing: a.facing, speed: 1, t: 0 }); a.sync();
    a.body.setFlash(Math.max(0, 0.7 - C.pt * 0.55), 0x9dffb0);
    R.spellLight.intensity = Math.max(0, (LOOK25 ? 30 : 60) * (1 - C.pt / 1.4));
    const z = ease(clamp((C.pt - 0.5) / 1.1, 0, 1)), Z = C.wide || BATTLE_ZOOM, wy = C.wide ? -1.8 : -0.5, wl = C.wide ? 3 : 4;
    R.camTargetX = clamp(a.pos.x * 0.6, -7, 7);
    R.camZoom = C.zoom0 + (Z - C.zoom0) * z; R.camY = C.y0 + (wy - C.y0) * z; R.camLook = C.l0 + (wl - C.l0) * z;
    R.lift = C.wide ? (C.lift ?? -0.9) : 0;
    if (k >= 1 && !C.up) { C.up = true; dustFx(a.pos, 5, 1.6); SFX.thud?.(); }
    if (C.pt > 1.7) { const f = C.onEnter, b = C.into; endCrawl(app); f?.(b); return; }
  }
  W.layout(dt);
}

// the worm that already sits in a finished body (its tail shows at the neck) stays hidden until this one has crawled in
export function wormShown(body, on) { if (body.wormTail && body.wormTail !== body.torso && body.wormTail !== body.head) body.wormTail.visible = on; for (const o of body.wormParts || []) o.visible = on; }

const MOUSE = '<svg viewBox="-2 -2 18 24"><path d="M0 0 L0 15 L4 11 L7 18 L10 16.5 L7 10 L12 10 Z"/></svg>';
// one body, no words: if the worm gets no nearer for a while, or waits beside the body, a ghost of a mouse pointer runs from it to the body and clicks
function guide(C, W, near, dt) {
  if (C.pick) return; // (three bodies have a mouse each: placeTaps)
  const d = chest(near.a).distanceTo(W.pos);
  if (d < C.best - 0.6) { C.best = d; C.idle = 0; } else C.idle += dt;
  if (C.idle < (C.ghosted ? 3.4 : C.by ? 0.7 : 1.8) || C.target || C.locked) return;
  C.idle = 0; C.ghosted = true;
  const a = worldToScreen(W.pos.clone()), b = worldToScreen(chest(near.a)), el = document.createElement('div');
  el.className = 'crawl-ghost'; el.innerHTML = `${MOUSE}<i></i>`;
  document.body.appendChild(el); C.dom.push(el); C.ghost?.remove(); C.ghost = el;
  const at = (p) => `translate(${p.x}px, ${p.y}px)`;
  el.animate([{ transform: at(a), opacity: 0 }, { transform: at(a), opacity: 1, offset: 0.15 }, { transform: at(b), opacity: 1, offset: 0.75 }, { transform: at(b), opacity: 0 }], { duration: 1700, iterations: 2, easing: 'ease-in-out' }).onfinish = () => el.remove();
}

// green light from the sky: a soft shaft on the reliquary's stage, a plain tube in the classic look
export function beamMesh(r) {
  return new THREE.Mesh(LOOK25 ? new THREE.PlaneGeometry(r * 3.4, 40) : new THREE.CylinderGeometry(r, r, 40, 24, 1, true),
    new THREE.MeshBasicMaterial({ map: LOOK25 ? shaft() : null, color: 0x7dff9a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: LOOK25 }));
}
// a light from the sky that marks where a body falls
export function skyBeam(x, z, dur = 0.9) {
  const m = beamMesh(0.7);
  m.position.set(x, 20, z);
  timed(m, dur, (e) => { const w = Math.sin(Math.min(1, e.t / e.dur) * Math.PI); m.scale.set(0.3 + w, 1, 0.3 + w); m.material.opacity = 0.4 * w; });
}
