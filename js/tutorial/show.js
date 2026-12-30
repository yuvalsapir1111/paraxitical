// PARAXITICAL — the mage's power in the player's hand (December 28, Ofek): a taste of what the worm may become one day. Three of the highest
// gifts, one after the other. Each is made with the hand exactly as it will be made in the game later, and each one ends a whole crowd:
//   BOIL     CLICK FAST: with every click all of them redden and swell, and then they burst one after the other
//   VORTEX   DRAW A CIRCLE: the green whirl takes them off the ground and tears them up in the air
//   SEVER    SLASH: a line of light across the whole picture. Nobody moves for a moment, and then everybody falls apart
// A crowd gathers, a mouse is drawn on it that shows what the hand does, and the name of the power lands with the blow. Nothing of it is kept:
// these three wait in the Cathedral. Only the shape that was asked for counts (drawnRight in js/battle/strokes.js). Nobody can be stuck here: after two
// wrong tries the way is shown bigger and slower, and whoever does nothing, or has missed four times, watches the mage do it.
// It is one phase of the scene in giant.js, which calls drill() for every foe and show() once a frame.
import { FX, dustFx, line, magicFx, ring, severFx } from '../engine/fx.js';
import { R, addKick, addShake, screenToWorld, worldToScreen } from '../engine/render.js';
import { SFX } from '../engine/audio.js';
import { V, ARENA, LANE, clamp } from '../battle/parts.js';
import { drawnRight } from '../battle/strokes.js';
import { MOUSE } from './coach.js';

const ACTS = [
  { id: 'boil', name: 'BOIL', words: 'CLICK FAST!', crowd: 6, half: 1.9 },
  { id: 'vortex', name: 'VORTEX', words: 'DRAW A CIRCLE!', again: 'A FULL CIRCLE!', shape: 'circle', crowd: 8, half: 2.5 },
  { id: 'sever', name: 'SEVER', words: 'SLASH!', again: 'ONE STRAIGHT LINE!', shape: 'slash', crowd: 14 }, // (as wide as the picture)
];
const CLICKS = 6, WAIT = 7;    // clicks until they burst; seconds without a hand before the mage does it himself
const KINDS = ['soldier', 'soldier', 'fast', 'soldier', 'soldier', 'fast'];

// ---------- the crowd: everybody walks to a place of their own and waits there ----------
export function drill(S, b, e, dt) {
  e.attackT = -1; e.fall = Math.max(0, e.fall - dt * 4);
  if (e.cook > 0 || e.heat > 0) b.simmer(e, dt);
  if (S.show?.still) return; // (cut through, and it doesn't know it yet)
  const dx = (e.slot ?? e.pos.x) - e.pos.x, d = Math.abs(dx); e.pos.z += ((e.row || 0) - e.pos.z) * Math.min(1, dt * 4);
  if (d > 0.12) { e.look(Math.sign(dx), 0); e.pos.x += Math.sign(dx) * Math.min(d, 3.6 * dt); e.mode = 'walk'; e.speed = 3; } else { e.look(S.mage.pos.x - e.pos.x, 0); e.mode = e.cook > 0.35 ? 'flail' : 'idle'; }
}
function rise(b, x, i, G) {
  const f = b.spawnEnemy(b.foesFor(KINDS)[G.n++ % KINDS.length], 1); b.riseFrom(f); f.hp = f.hpMax = 60; f.pos.x = clamp(x, -ARENA + 0.8, ARENA - 0.8); f.rise = 1 + i * 0.05; f.act = G.i;
  return f;
}
// the crowd of this act: whoever still stands comes closer, and the giant calls up the rest out of the ground
function muster(S, b, G, L) {
  const A = ACTS[G.i], m = S.mage, e = S.boss, out = Math.sign(S.out - e.pos.x) || 1; let at;
  if (A.half) {
    G.x = (e.pos.x + S.out) / 2 + out * 0.4; at = Array.from({ length: A.crowd }, (_, i) => G.x + ((i + 0.5) / A.crowd * 2 - 1) * A.half);
  } else { // everywhere in the picture, but not on the mage or on the worm at his feet
    const a = screenToWorld(0, innerHeight * 0.6, V(), LANE).x, z = screenToWorld(innerWidth, innerHeight * 0.6, V(), LANE).x, half = clamp((z - a) / 2 - 1.1, 3, 8.5);
    G.x = (m.pos.x + b.host.pos.x) / 2; G.half = half; at = Array.from({ length: A.crowd }, (_, i) => G.x + ((i + 0.5) / A.crowd * 2 - 1) * half).filter(x => Math.abs(x - m.pos.x) > 1.2 && Math.abs(x - S.out) > 0.8);
  }
  G.half = A.half || G.half;
  const near = L.slice().sort((p, q) => Math.abs(p.pos.x - G.x) - Math.abs(q.pos.x - G.x)), mine = near.slice(0, at.length).sort((p, q) => p.pos.x - q.pos.x);
  // those there is no room for wait at the giant's feet, for the next one
  near.slice(at.length).forEach((o, i) => { o.act = null; o.slot = e.pos.x + out * (0.6 + i * 0.42); o.row = i % 2 ? -0.5 : 0.1; });
  const free = at.slice(); mine.forEach(o => { let k = 0; free.forEach((x, i) => { if (Math.abs(x - o.pos.x) < Math.abs(free[k] - o.pos.x)) k = i; }); o.slot = free.splice(k, 1)[0]; o.act = G.i; });
  if (free.length) { S.cast = 0.9; SFX.wave?.(); addShake(0.3); ring(V(e.pos.x, 0.1, 0), 0xb03018, 5, 0.6); free.forEach((x, i) => { rise(b, x, i, G).slot = x; }); }
  b.enemies.filter(o => !o.dead && o.act === G.i).sort((p, q) => p.slot - q.slot).forEach((o, i) => { o.row = [0.25, -0.45, 0][i % 3]; });
}

// ---------- the picture of what the hand does, drawn on the crowd itself ----------
function picture(S, G, dt) {
  const A = ACTS[G.i];
  if (!G.pic) {
    const el = G.pic = document.createElement('div'); el.className = 'coach-pic mage-do k-' + A.id;
    el.innerHTML = `<svg><path class="cp-back"/><path class="cp-way"/><g class="cp-mouse"><circle class="md-tap" r="46"/>${MOUSE}</g></svg><b>${A.words}</b>`;
    document.body.appendChild(el); S.dom.push(el); G.picT = 0;
  }
  G.picT += dt; const easy = G.tries > 1; // (two wrong tries: bigger and slower)
  if (G.no > 0 && (G.no -= dt) <= 0) { G.pic.querySelector('b').textContent = A.again; G.pic.w2 = null; G.pic.classList.remove('no'); }
  const el = G.pic, q = (s) => el.querySelector(s), z = clamp(innerWidth / 1400, 0.62, 1.5), a = worldToScreen(V(G.x, 1.1, LANE)), side = worldToScreen(V(G.x + G.half + 0.5, 1.1, LANE)), foot = worldToScreen(V(G.x, 0, LANE)).y;
  const rx = Math.abs(side.x - a.x) * (easy && A.shape === 'circle' ? 1.2 : 1), word = q('b'), w = (el.w2 ??= word.offsetWidth / 2) + 10;
  let p, down = true, low = foot, top = null;
  if (A.id === 'boil') { // a mouse that clicks and clicks, over their heads
    const k = G.picT * 5 % 1; down = k < 0.5; p = { x: a.x, y: worldToScreen(V(G.x, 2.9, LANE)).y - 26 * z }; q('.md-tap').setAttribute('r', 30 + k * 34); q('.md-tap').style.opacity = 1 - k;
  } else { // the way it goes, and the mouse that runs along it with its button down
    const T = (A.shape === 'circle' ? 1.9 : 1.5) * (easy ? 1.6 : 1), k = clamp((G.picT % T) / T / 0.78, 0, 1), ry = clamp(rx * 0.5, 50 * z, innerHeight * 0.26), at = A.shape === 'circle'
      ? (u) => ({ x: a.x + Math.sin(u * Math.PI * 2) * rx, y: a.y - Math.cos(u * Math.PI * 2) * ry })
      : (u) => ({ x: a.x + (u * 2 - 1) * Math.min(rx, innerWidth * 0.4), y: a.y + (0.5 - u) * 70 * z });
    const d = 'M' + Array.from({ length: 41 }, (_, i) => { const o = at(i / 40); return `${o.x.toFixed(1)} ${o.y.toFixed(1)}`; }).join('L'); q('.cp-back').setAttribute('d', d); q('.cp-way').setAttribute('d', d);
    low = Math.max(foot, a.y + (A.shape === 'circle' ? ry : 35 * z) + 34 * z); // (the words stay clear of the way and of the mouse on it)
    if (low + 96 * z > innerHeight - 14) top = a.y - (A.shape === 'circle' ? ry : 35 * z) - 22 * z; // (a low window: over it instead)
    p = at(k); down = G.picT % T < T * 0.8; p = { x: p.x + 16 * z, y: p.y + 24 * z };
  }
  q('.cp-mouse').setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(A.id === 'boil' ? 1.25 : 1) * z * (down ? 0.94 : 1)})`); el.classList.toggle('down', down);
  word.style.left = clamp(a.x, w, innerWidth - w) + 'px'; word.style.top = (top ?? Math.min(low + 96 * z, innerHeight - 14)) + 'px';
}
function noPicture(G) { const el = G.pic; if (!el) return; G.pic = null; el.classList.add('gone'); setTimeout(() => el.remove(), 250); }

// ---------- the hand ----------
function listen(S, app) {
  const G = S.show, ours = (e) => S.phase === 'purge' && !app.held && !e.target.closest?.('button, .btn, [data-act], #dev');
  const at = (e) => ({ x: e.clientX, y: e.clientY, t: performance.now() }), long = (P) => Math.max(...P.map(q => Math.hypot(q.x - P[0].x, q.y - P[0].y)));
  const again = () => { G.picT = 0; const el = G.pic; if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } }; // (not that: the picture shakes and shows it from the start)
  const H = {
    pointerdown(e) { if (!ours(e)) return; G.pts = [at(e)]; app.ui.trail(G.pts); if (G.step === 'ask' && ACTS[G.i].id === 'boil') { G.idle = 0; click(S, app.battle, G.pts[0]); } },
    pointermove(e) { if (!G.pts) return; G.pts.push(at(e)); if (G.pts.length > 400) G.pts.splice(1, 1); if (long(G.pts) > 34 && G.tries < 4) G.idle = 0; },
    pointerup(e) {
      if (!G.pts) return; const pts = G.pts; pts.push(at(e)); G.pts = null; app.ui.trailEnd(pts);
      const A = ACTS[G.i]; if (G.step !== 'ask' || !A.shape) return;
      if (long(pts) < 34) return again(); // (a click is no try, and it doesn't put off the mage: whoever only clicks isn't stuck either)
      if (drawnRight(pts, A.shape)) return blow(S, app, app.battle, pts);
      G.tries++; app.ui.trailFizzle(); SFX.fizzle(); again();
      if (G.pic) { G.no = 1.1; G.pic.querySelector('b').textContent = 'NOT YET'; G.pic.w2 = null; G.pic.classList.add('no'); G.pic.classList.toggle('easy', G.tries > 1); }
    },
    pointercancel() { if (G.pts) app.ui.trailEnd(G.pts); G.pts = null; },
  };
  for (const k in H) addEventListener(k, H[k]);
  document.body.classList.add('mage-storm'); // (no numbers over the storm)
  S.dom.push({ remove() { for (const k in H) removeEventListener(k, H[k]); app.ui.trail(null); document.body.classList.remove('mage-storm'); } });
}
const crowd = (b, G) => b.enemies.filter(o => !o.dead && o.act === G.i);
// one click of the first power: the whole crowd grows redder. After the last one there is no way back
function click(S, b, p) {
  const G = S.show, at = p ? screenToWorld(p.x, p.y, V(), LANE) : V(G.x + (Math.random() - 0.5) * 2, 1.2, LANE); G.clicks++; S.castT = 0.4;
  ring(at, 0xff6a3a, 1.6, 0.25, false); SFX.squelch(0.5 + G.clicks * 0.1); addShake(0.05 + G.clicks * 0.03);
  for (const o of crowd(b, G)) { o.cook = Math.min(1, G.clicks / CLICKS); o.cookT = b.t + 1.2; }
  if (G.clicks >= CLICKS) { G.from = at.x; blow(S, S.app, b, null); }
}

// ---------- the three blows ----------
function blow(S, app, b, pts) {
  const G = S.show, A = ACTS[G.i], m = S.mage; if (G.step === 'blow') return;
  G.step = 'blow'; G.t = 0; G.next = 0; noPicture(G); S.ask.classList.add('out'); S.castT = 0.9; m.look(G.x - m.pos.x, 0);
  magicFx(m.center.clone().add(V(m.facing * 0.5, 0.8, 0.6)), 0x9dffb0, 1.4); app.ui.bigWord(A.name);
  if (A.id !== 'boil') for (const o of b.enemies) if (!o.dead && o !== m && o !== S.boss) o.act = G.i; // (nobody who stands near gets away)
  if (A.id === 'vortex') { b.castVortex(V(G.x, 2.3, LANE)); const v = G.whirl = b.vortexes.at(-1); if (v) { v.dur = 3.1; v.pos.y = 2.5; v.halo.material.opacity = 0.2; }
    crowd(b, G).forEach((o, i, L) => { o.whirlT = b.t + 0.3; o.whirlA = i / L.length * Math.PI * 2; o.whirlR = 1.6 + i % 3 * 0.9; }); } // (high enough to lift them, clear enough to see them in it, and they go all round it, not in one heap)
  if (A.id === 'sever') { // the line lies as the hand drew it, only flatter: nobody stands over it or under it
    const p = pts?.[0], q = pts?.at(-1), way = p && q && q.x < p.x ? -1 : 1, tilt = p ? clamp(-(q.y - p.y) / (Math.abs(q.x - p.x) || 1), -0.12, 0.12) : 0.08;
    const dir = V(way, tilt, 0).normalize(), c = V(G.x, 1.25, LANE), from = c.clone().addScaledVector(dir, -30), to = c.clone().addScaledVector(dir, 30);
    G.dir = dir; G.still = true; G.from = way > 0 ? -1e9 : 1e9;
    line(from, to, 0xffffff, 0.34, 0.7); line(from, to, 0x9dffb0, 0.9, 0.55); severFx(c.clone().addScaledVector(dir, -8), c.clone().addScaledVector(dir, 8));
    SFX.sever(); addKick(way * 0.35, 0.05); R.spellLight.position.set(G.x, 2, 3); R.spellLight.intensity = 90;
  }
}
// returns true when the crowd is dead
function strike(S, b, G, dt) {
  const A = ACTS[G.i], L = crowd(b, G); G.next -= dt;
  if (A.id === 'boil') { // from the one that was clicked outwards
    for (const o of L) { o.cook = 1; o.cookT = b.t + 1; }
    if (G.next <= 0 && L.length) { G.next = 0.13; const o = L.sort((p, q) => Math.abs(p.pos.x - G.from) - Math.abs(q.pos.x - G.from))[0]; b.boilBurst(o); SFX.boil?.(); }
    return !L.length;
  }
  if (A.id === 'vortex') { // up, round and round, and then there is less and less of them
    if (G.t > 1 && G.next <= 0 && L.length) { G.next = Math.min(0.16, Math.max(0, 2.7 - G.t) / L.length); const o = L[Math.floor(Math.random() * L.length)]; b.kill(o, 'vortex', V(Math.random() - 0.5, 1, 0), 99); addShake(0.25); }
    return !L.length && !b.vortexes.includes(G.whirl);
  }
  if (G.t < 0.5) return false; // the line is there, and nobody has moved
  if (G.still) { G.still = false; addShake(1); SFX.slam?.(1.2); SFX.splatter?.(1); }
  if (G.next <= 0 && L.length) { // it runs through them the way the hand went
    G.next = 0.02; L.sort((p, q) => Math.abs(p.pos.x - G.from) - Math.abs(q.pos.x - G.from)).slice(0, 2).forEach((o, i) => b.severActor(o, i + L.length & 3 ? 1.25 : 1.95, G.dir));
  }
  return !L.length;
}

// one frame of it. Returns true when all three are done and the field is quiet
export function show(S, app, b, dt) {
  const m = S.mage, e = S.boss, L = b.enemies.filter(o => !o.dead && o !== e && o !== m);
  if (!S.show) { S.show = { i: -1, n: 0, t: 0, step: 'rest', wait: 0.35 }; S.app = app; S.castT = 0; listen(S, app); }
  const G = S.show; G.t += dt; S.castT -= dt; S.cast = (S.cast || 0) - dt;
  m.mode = S.castT > 0 ? 'cast' : 'idle'; b.hitstop = Math.min(b.hitstop || 0, 0.03); // (so many blows must not freeze into one long stop)
  if (!S.flee) { e.mode = G.i < 0 ? 'stun' : S.cast > 0 ? 'cast' : 'idle'; e.facing = Math.sign(m.pos.x - e.pos.x) || 1; }
  clearDead(b);
  if (G.step === 'rest') { // a breath, and the next crowd
    if (G.t < G.wait) return false;
    if (G.i === ACTS.length - 1) return true;
    G.i++; Object.assign(G, { step: 'come', t: 0, clicks: 0, tries: 0, no: 0, idle: 0, pts: G.pts || null });
    if (G.i === ACTS.length - 1) { S.flee = true; S.stepT = 0; SFX.bossRoar(); e.body.setFlash(0.7, 0x9dffb0); } // it sends all it has, and runs
    muster(S, b, G, L);
  } else if (G.step === 'come') {
    const C = crowd(b, G), there = C.filter(o => !(o.rise > 0) && !o.airborne && !(o.down > 0) && !(o.getup > 0) && Math.abs(o.slot - o.pos.x) < 0.5).length;
    if (G.t > 0.7 && there >= C.length * 0.85 || G.t > 4) { G.step = 'ask'; G.t = 0; }
  } else if (G.step === 'ask') {
    picture(S, G, dt); G.idle += dt;
    if (G.idle > WAIT) { if (ACTS[G.i].id === 'boil') { if ((G.auto = (G.auto || 0) - dt) <= 0) { G.auto = 0.16; click(S, b, null); } } else blow(S, app, b, null); }
  } else if (G.step === 'blow' && strike(S, b, G, dt)) { G.step = 'rest'; G.t = 0; G.wait = G.i === ACTS.length - 1 ? 1.5 : 0.7; }
  return false;
}
// so many die here in so few seconds that what is left of the first ones goes at once: the pieces that still fly are the show
function clearDead(b) {
  while (b.corpses.length > 9) { const c = b.corpses.shift(); c.remove(); c.corpse = false; }
  for (const e of b.enemies) if (e.dead && !e.corpse && !e.gone && (e.goneT = (e.goneT || 0) + 1) > 20) { e.gone = true; e.remove(); e.removeT = 99; }
  while (FX.gibs.length > 90) { const g = FX.gibs.shift(); g.obj.parent?.remove(g.obj); }
}
