// PARAXITICAL — graphics quality. 'auto' starts on High unless the machine looks weak, and drops to Low
// by itself if a fight runs slowly; 'high' and 'low' are fixed. Saved in localStorage, read before the renderer starts.
const KEY = 'paraxitical.gfx';
const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };

function weakMachine() {
  const cores = navigator.hardwareConcurrency || 8, mem = navigator.deviceMemory || 8;
  if (cores <= 2 || mem <= 2) return true;
  try { // software rendering (no graphics card driver) is always slow
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|software|microsoft basic/i.test(name)) return true;
  } catch (e) { /* no answer: assume a normal machine */ }
  return false;
}

export const GFX = {
  pref: ['auto', 'high', 'low'].includes(read()) ? read() : 'auto',
  low: false,
  listeners: [],
  // particle budget: Low keeps under half the sprites, blood drops and gibs
  get fxMul() { return this.low ? 0.4 : 1; },
  set(pref) {
    this.pref = pref;
    try { localStorage.setItem(KEY, pref); } catch (e) { /* private mode: this session only */ }
    this.apply(pref === 'low' || (pref === 'auto' && this.autoLow));
  },
  apply(low) {
    if (low === this.low) return;
    this.low = low;
    document.body?.classList.toggle('gfx-low', low);
    for (const f of this.listeners) f(low);
  },
  onChange(f) { this.listeners.push(f); },
  autoLow: false,
  // Auto: watch the frame rate in fights and drop to Low after ~6 s below 30 fps
  // (December 22 polish: first it renders fewer pixels, in steps, and only then gives up shadows, bloom and the grade)
  // The goal is 60 fps: anything under 52 already trims the picture; the effects go only below 30
  slowT: 0, softT: 0, res: 1, onRes: null, beforeLow: null,
  watch(dt, inFight) {
    if (this.pref !== 'auto' || this.low || !inFight || dt <= 0 || dt > 0.5) return false;
    this.softT = dt > 1 / 52 ? this.softT + dt : Math.max(0, this.softT - dt * 0.5);
    this.slowT = dt > 1 / 30 ? this.slowT + dt : Math.max(0, this.slowT - dt * 0.5);
    if (this.softT >= 2 && this.res > 0.6) { this.res = Math.max(0.6, this.res - 0.13); this.softT = this.slowT = 0; this.onRes?.(); return false; }
    if (this.slowT < 6) return false;
    this.autoLow = true; this.slowT = -1e9; // once
    (this.beforeLow?.() || Promise.resolve()).catch(console.warn).then(() => { if (this.pref === 'auto') this.apply(true); }); // its programs first (warm.js), so the switch is not a freeze
    return true;
  },
};
GFX.autoLow = GFX.pref === 'auto' && weakMachine();
GFX.low = GFX.pref === 'low' || GFX.autoLow;
if (GFX.low) document.addEventListener('DOMContentLoaded', () => document.body.classList.add('gfx-low'));
if (GFX.low && document.body) document.body.classList.add('gfx-low');
