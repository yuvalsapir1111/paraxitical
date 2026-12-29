// PARAXITICAL — how fast the game runs. F2 shows a small meter; adding ?bench (or #bench) to the address, or Settings, Speed test, plays a fight in every
// arena by itself (the title's silent fight, js/battle/menufight.js) and ends with a table to read or screenshot.
// Nothing leaves the computer: the numbers are only shown.
import { R, setView } from '../engine/render.js';
import { GFX } from '../engine/gfx.js';
import { WORLDS, ZONES } from '../game/data.js';
import { SCENE } from '../world/scenes.js';
import { setNow } from '../world/set25.js';

const ARENAS = [...new Set([...WORLDS.map(w => w.id), ...Object.values(ZONES).flatMap(z => [...z.places, z.lair])])];
const WARM = 3, MEASURE = 7; // seconds: let shaders and shadows settle, then count
export const wantsBench = /[?&]bench\b/.test(location.search) || location.hash === '#bench';

// frame times in seconds → what a player feels: the average, and the slowest hundredth
export function sum(list) {
  if (!list.length) return { fps: 0, low: 0 };
  const s = list.slice().sort((a, b) => b - a), n = Math.max(1, Math.round(s.length / 100));
  const avg = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  return { fps: 1 / avg(list), low: 1 / avg(s.slice(0, n)) };
}
function card() {
  const gl = R.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}
const size = () => { const c = R.renderer.domElement; return `${c.width} × ${c.height}`; };

export class Speed {
  constructor(app) {
    this.app = app; this.on = false; this.last = []; this.work = 0; this.t = 0;
    window.addEventListener('keydown', (e) => { if (e.key === 'F2') { e.preventDefault(); this.toggle(); } });
  }
  toggle(on = !this.on) {
    this.on = on;
    if (!on) { this.el?.remove(); this.el = null; R.renderer.info.autoReset = true; return; }
    this.el = document.createElement('div'); this.el.className = 'speed'; document.body.appendChild(this.el);
    R.renderer.info.autoReset = false; // count every pass of a frame, not only the last
  }
  // raw: seconds since the last frame; work: milliseconds the game itself took
  frame(raw, work) {
    if (this.bench) this.stepBench(raw, work);
    if (!this.on) return;
    const I = R.renderer.info.render; this.calls = I.calls; this.tris = I.triangles; R.renderer.info.reset();
    if (raw > 0 && raw < 1) { this.last.push(raw); if (this.last.length > 240) this.last.shift(); }
    this.work += (work - this.work) * 0.08;
    if ((this.t -= raw) > 0) return;
    this.t = 0.4; const s = sum(this.last);
    this.el.textContent = `${Math.round(s.fps)} FPS   slowest 1%: ${Math.round(s.low)}\nthinking ${this.work.toFixed(1)} ms   ${this.calls} draws   ${Math.round(this.tris / 1000)}k triangles\n${size()}   ${GFX.low ? 'Low' : 'High'}`;
  }

  // ---------- the test ----------
  start() {
    if (this.bench && !this.bench.done) return;
    document.querySelector('.bench')?.remove(); this.toggle(true);
    document.body.classList.add('benching');
    this.bench = { i: -1, t: 0, rows: [], frames: [], work: [] };
    this.app.menuFight?.start(); this.nextWorld();
  }
  nextWorld() {
    const B = this.bench; B.i++; B.t = 0; B.frames = []; B.work = [];
    if (B.i >= ARENAS.length) return this.finish();
    const F = this.app.menuFight; F.worldI = B.i; F.build(ARENAS[B.i]);
  }
  stepBench(raw, work) {
    const B = this.bench;
    if (B.done || !setNow(SCENE.set)) return; // the next set is still on its way
    if (document.hidden) return;
    B.t += raw;
    if (B.t < WARM) return;
    B.frames.push(raw); B.work.push(work);
    if (B.t < WARM + MEASURE) return;
    const s = sum(B.frames);
    B.rows.push({ world: ARENAS[B.i], fps: s.fps, low: s.low, work: B.work.reduce((a, b) => a + b, 0) / B.work.length, draws: this.calls, tris: this.tris, size: size(), gfx: GFX.low ? 'Low' : GFX.mid ? 'Medium' : R.noFilm ? 'High, no film' : 'High' });
    this.nextWorld();
  }
  finish() {
    const B = this.bench; B.done = true;
    const worst = Math.min(...B.rows.map(r => r.fps)), ok = worst >= 58;
    const d = document.createElement('div'); d.className = 'bench';
    d.innerHTML = `<h2>${ok ? 'Smooth: 60 frames a second' : `Slowest arena: ${Math.round(worst)} frames a second`}</h2>
      <table><tr><th>Arena</th><th>FPS</th><th>Slowest 1%</th><th>Game logic</th><th>Draws</th><th>Picture</th><th>Graphics</th></tr>
      ${B.rows.map(r => `<tr><td>${r.world}</td><td>${Math.round(r.fps)}</td><td>${Math.round(r.low)}</td><td>${r.work.toFixed(1)} ms</td><td>${r.draws}</td><td>${r.size}</td><td>${r.gfx}</td></tr>`).join('')}</table>
      <p></p><p>A screenshot of this table is all that is needed. <button class="btn" type="button">Back to the game</button></p>`;
    d.querySelector('p').textContent = card();
    d.querySelector('button').onclick = () => { d.remove(); this.toggle(false); document.body.classList.remove('benching'); this.app.title(); };
    document.body.appendChild(d); window.HB_BENCH = B.rows;
    this.app.menuFight.stop(); setView('box');
  }
}
