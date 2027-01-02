// PARAXITICAL — sound: the mix, the effects (synthesized, with recorded ones layered in) and which song plays where.
import { Song, preloadSong } from './music.js';
let ctx = null, master = null, sfxBus = null, musicBus = null, verb = null, noiseBuf = null, muffle = null;
export const AUDIO = { volume: 0.8, music: 0.55, sfx: 0.9, muted: false };
// the volumes are remembered on this computer
const KEEP = 'paraxitical.audio', DIALS = ['volume', 'music', 'sfx'];
try { const s = JSON.parse(localStorage.getItem(KEEP)) || {}; for (const k of DIALS) if (s[k] >= 0 && s[k] <= 1) AUDIO[k] = s[k]; } catch (e) { /* private mode, or nothing saved yet */ }
export function setVolume(k, v) {
  AUDIO[k] = v; setVolumes();
  try { localStorage.setItem(KEEP, JSON.stringify(Object.fromEntries(DIALS.map(d => [d, AUDIO[d]])))); } catch (e) { /* this session only */ }
}
// ?sfx=classic plays the old all-synthesized effects (for comparing); otherwise recorded CC0 sounds are layered in
export const SFX_CLASSIC = typeof location !== 'undefined' && new URLSearchParams(location.search).get('sfx') === 'classic';

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = AUDIO.volume; master.connect(ctx.destination);
  // the mix: buses -> muffle (a low-pass that closes when the body is near death) -> glue compressor -> limiter -> master
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.12;
  limiter.connect(master);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22;
  comp.connect(limiter);
  muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.Q.value = 0.5;
  muffle.connect(comp);
  sfxBus = ctx.createGain(); sfxBus.gain.value = AUDIO.sfx; sfxBus.connect(muffle);
  musicBus = ctx.createGain(); musicBus.gain.value = AUDIO.music; musicBus.connect(muffle);
  // reverb (generated impulse): a stone hall, darker in its tail
  verb = ctx.createConvolver();
  const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.9 - k * 0.75); d[i] = lp * Math.pow(1 - k, 2.6) * (i < 400 ? i / 400 : 1); }
  }
  verb.buffer = ir;
  const vg = ctx.createGain(); vg.gain.value = 0.35; verb.connect(vg); vg.connect(muffle);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  AUDIO.ctx = ctx; AUDIO.master = master; // for the level checks in tools
  if (!SFX_CLASSIC) loadBank();
}

// ---------- the sample bank: assets/sfx (CC0, see LICENSE.txt), name -> several takes ----------
const BANK = new Map(), LAST = {};
let bankPromise = null;
function loadBank(base = 'assets/sfx/') {
  if (bankPromise) return bankPromise;
  bankPromise = (async () => {
    try {
      const idx = await (await fetch(base + 'index.json')).json();
      // the fight's sounds first, the rest after; a few at a time so the first fight is not kept waiting
      const order = Object.keys(idx).sort((a, b) => (FIRST.includes(b) ? 1 : 0) - (FIRST.includes(a) ? 1 : 0));
      const jobs = []; for (const k of order) for (const f of idx[k]) jobs.push([k, f]);
      let next = 0;
      const worker = async () => {
        while (next < jobs.length) {
          const [k, f] = jobs[next++];
          try {
            const buf = await ctx.decodeAudioData(await (await fetch(base + f)).arrayBuffer());
            if (!BANK.has(k)) BANK.set(k, []);
            BANK.get(k).push(buf);
          } catch (e) { /* this take could not be decoded here: the synth stands in for it */ }
        }
      };
      await Promise.all([0, 1, 2, 3, 4, 5].map(worker));
    } catch (e) { console.warn('sfx: no sample bank, synth only', e); }
  })();
  return bankPromise;
}
const FIRST = ['punch', 'punchHeavy', 'swish', 'squish', 'splat', 'soft', 'softHeavy', 'plate', 'metal', 'step', 'click', 'tick'];

// where the next sounds come from: set by the battle just before it plays a sound for something at world x
let PAN = 0, GAIN = 1, panReset = false;
export function sfxAt(x, camX = 0, half = 17) {
  if (x == null || !isFinite(x)) return;
  const d = (x - camX) / half;
  PAN = Math.max(-0.8, Math.min(0.8, d * 0.8));
  GAIN = Math.abs(d) > 1 ? Math.max(0.55, 1 - (Math.abs(d) - 1) * 0.6) : 1; // off screen: a little quieter
  if (!panReset) { panReset = true; queueMicrotask(() => { PAN = 0; GAIN = 1; panReset = false; }); }
}
// a voice's last stop: optional pan, then the effects bus (and some of it into the hall)
function route(g, o = {}) {
  let n = g;
  const pan = o.pan ?? PAN;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); n = p; }
  n.connect(o.bus === 'music' ? musicBus : sfxBus);
  if (o.verb) { if (o.verb === true) n.connect(verb); else { const s = ctx.createGain(); s.gain.value = o.verb; n.connect(s); s.connect(verb); } }
}
// play one take of a sampled sound. o: vol, rate, vary (random pitch spread), delay, lp/hp (filter Hz), verb, pan, offset
function play(name, o = {}) {
  if (!ctx || SFX_CLASSIC || (AUDIO.hush > 0 && !o.force)) return false;
  const list = BANK.get(name);
  if (!list || !list.length) return false;
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && i === LAST[name]) i = (i + 1) % list.length; // never the same take twice running
  LAST[name] = i;
  const t = now() + (o.delay || 0);
  const src = ctx.createBufferSource(); src.buffer = list[i];
  src.playbackRate.value = (o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * (o.vary ?? 0.07));
  const g = ctx.createGain(); g.gain.value = (o.vol ?? 1) * GAIN * (TRIM[name] ?? 1);
  let n = src;
  if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); n = f; }
  if (o.hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; n.connect(f); n = f; }
  n.connect(g); route(g, o);
  src.start(t, o.offset || 0);
  return true;
}
const ABBOT = { silence: 1.6, god: 1.6, laugh: 1 };
// per-group trims, set by ear against the classic mix (wet sounds came out far too loud next to the blows)
const TRIM = { gush: 0.6, gooey: 0.6, stab: 0.7, horn: 0.5, splat: 0.38, squish: 0.5, slime: 0.55, mud: 0.55, bubble: 0.4, unsheathe: 0.45, slice: 0.6, softHeavy: 0.65, coins: 0.6, cloth: 0.8, punch: 1.5, punchHeavy: 1.15, plate: 1.1 };
// too many of one sound at once is a wall of noise: at most `max` starts of `key` within `ms`
const GATE = {};
function gate(key, ms = 40, max = 1) {
  const t = performance.now(), L = (GATE[key] ||= []);
  while (L.length && t - L[0] > ms) L.shift();
  if (L.length >= max) return false;
  L.push(t); return true;
}
// big moments push the music down for a moment
export function duck(depth = 0.5, hold = 0.4, release = 1.2) {
  if (!ctx) return;
  const t = now(), gp = musicBus.gain, base = AUDIO.music;
  gp.cancelScheduledValues(t); gp.setValueAtTime(gp.value, t);
  gp.linearRampToValueAtTime(base * (1 - depth), t + 0.05);
  gp.setValueAtTime(base * (1 - depth), t + hold);
  gp.linearRampToValueAtTime(base, t + hold + release);
}
// 0 = clear, 1 = heavily muffled (the body is dying: the world goes dull and far away)
let muffleK = 0;
export function setMuffle(k) {
  if (AUDIO.hush > 0) k = 0;
  if (!ctx || Math.abs(k - muffleK) < 0.02) return;
  muffleK = k;
  muffle.frequency.setTargetAtTime(k <= 0 ? 20000 : 20000 * Math.pow(900 / 20000, k), now(), 0.15);
}
export function setVolumes() {
  if (!ctx) return;
  master.gain.value = AUDIO.muted ? 0 : AUDIO.volume;
  sfxBus.gain.value = AUDIO.sfx; musicBus.gain.cancelScheduledValues(now()); musicBus.gain.value = AUDIO.music;
}

const now = () => ctx.currentTime;
function env(g, t, a, peak, d, sustain = 0.0001) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t + a + d);
}
function noise(dur, filterType, freq, q, peak, opts = {}) {
  if (!ctx || (AUDIO.hush > 0 && !opts.force)) return; // the title's background fight makes no sound
  const t = now() + (opts.delay || 0);
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = opts.rate || 1;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.sweep, t + dur);
  const g = ctx.createGain(); env(g, t, opts.attack || 0.004, peak * GAIN, dur);
  src.connect(f); f.connect(g); route(g, opts);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.1);
}
function tone(freq, dur, type, peak, opts = {}) {
  if (!ctx || (AUDIO.hush > 0 && opts.bus !== 'music' && !opts.force)) return;
  const t = now() + (opts.delay || 0);
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
  const g = ctx.createGain(); env(g, t, opts.attack || 0.005, peak * (opts.bus === 'music' ? 1 : GAIN), dur);
  let node = o;
  if (opts.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; o.connect(f); node = f; }
  node.connect(g); route(g, opts);
  o.start(t); o.stop(t + dur + 0.1);
}
function bellTone(base, peak, dur, delay = 0) {
  // inharmonic partials for a cracked church bell
  const parts = [[1, 1], [2.0, 0.6], [2.4, 0.45], [3.0, 0.3], [4.2, 0.22], [5.4, 0.15]];
  for (const [m, a] of parts) tone(base * m * (1 + (Math.random() - 0.5) * 0.004), dur * (1.1 - m * 0.1), 'sine', peak * a, { verb: true, delay, attack: 0.003 });
}
const rnd = (a, b) => a + Math.random() * (b - a);

export const SFX = {
  ui() { noise(0.05, 'bandpass', 2400, 3, 0.15); tone(420, 0.08, 'triangle', 0.08); },
  hover() { tone(880, 0.04, 'sine', 0.03); },
  coin() { tone(1200, 0.12, 'triangle', 0.1); tone(1800, 0.18, 'sine', 0.06, { delay: 0.05 }); },
  deny() { tone(140, 0.2, 'sawtooth', 0.1, { lp: 600 }); },
  swing() { noise(0.16, 'bandpass', 1400, 1.2, 0.18, { sweep: 500, attack: 0.02 }); },
  hit(armored) {
    noise(0.12, 'lowpass', 1200, 1, 0.5);
    tone(rnd(70, 95), 0.14, 'sine', 0.5, { slide: 40 });
    if (armored) { tone(rnd(1400, 2200), 0.25, 'square', 0.05, { lp: 4000 }); tone(rnd(2600, 3400), 0.3, 'sine', 0.06); }
  },
  splatter(k = 1) {
    noise(0.35 * k + 0.1, 'lowpass', 900, 2, 0.45 * k + 0.15, { rate: 0.6 });
    noise(0.2, 'bandpass', 380, 4, 0.3 * k, { delay: 0.04 });
    for (let i = 0; i < 3; i++) noise(0.08, 'bandpass', rnd(500, 1400), 6, 0.12 * k, { delay: 0.05 + i * rnd(0.04, 0.09) });
  },
  crunch(k = 1) {
    noise(0.18, 'highpass', 900, 1, 0.4 * k);
    tone(rnd(55, 75), 0.22, 'sine', 0.6 * k, { slide: 30 });
    for (let i = 0; i < 4; i++) noise(0.03, 'bandpass', rnd(1500, 3000), 5, 0.2 * k, { delay: i * 0.025 });
  },
  thud(k = 1) { tone(rnd(48, 62), 0.3, 'sine', 0.7 * k, { slide: 28 }); noise(0.2, 'lowpass', 400, 1, 0.4 * k); },
  grab() { tone(110, 0.6, 'sawtooth', 0.12, { lp: 500, slide: 220 }); noise(0.5, 'bandpass', 700, 8, 0.12, { sweep: 1600, attack: 0.08 }); tone(55, 0.5, 'sine', 0.25); },
  hurl() { noise(0.35, 'bandpass', 600, 2, 0.35, { sweep: 2600, attack: 0.01 }); tone(90, 0.3, 'sawtooth', 0.12, { lp: 700, slide: 300 }); },
  rip() {
    noise(0.28, 'bandpass', 900, 3, 0.45, { sweep: 300 });
    noise(0.18, 'lowpass', 600, 1, 0.3, { delay: 0.12, rate: 0.5 });
    tone(rnd(80, 110), 0.2, 'sawtooth', 0.1, { lp: 400, slide: 50 });
  },
  slam() { tone(38, 0.6, 'sine', 0.9, { slide: 22 }); noise(0.5, 'lowpass', 500, 1, 0.6); noise(0.25, 'highpass', 2000, 1, 0.15, { delay: 0.04 }); },
  vortex(dur) {
    if (!ctx) return;
    const t = now();
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 6; f.frequency.value = 300;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 7; const lg = ctx.createGain(); lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.3); g.gain.setValueAtTime(0.5, t + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); route(g, { verb: true });
    src.start(t); src.stop(t + dur + 0.1); lfo.start(t); lfo.stop(t + dur + 0.1);
    tone(45, dur, 'sawtooth', 0.15, { lp: 200 });
  },
  sever() { noise(0.25, 'highpass', 3000, 1, 0.35, { sweep: 9000 }); tone(2400, 0.35, 'sine', 0.08, { slide: 600, verb: true }); noise(0.3, 'lowpass', 700, 1, 0.3, { delay: 0.05 }); },
  // Leech: the body swallows a whole foe's blood
  gulp() { this.squelch(1.2); for (let i = 0; i < 2; i++) tone(rnd(150, 175), 0.13, 'sine', 0.42, { slide: 62, delay: 0.05 + i * 0.12 }); tone(52, 0.5, 'sine', 0.3, { delay: 0.1, attack: 0.08 }); },
  squelch(k = 1) { noise(0.09, 'bandpass', rnd(250, 500), 6, 0.28 * k); tone(rnd(70, 110), 0.14, 'sine', 0.3 * k, { slide: 40 }); },
  saw() { noise(0.09, 'bandpass', rnd(1800, 2600), 3, 0.2, { sweep: 900 }); noise(0.07, 'lowpass', 600, 1, 0.18, { delay: 0.03 }); },
  simmer(h) { noise(0.08, 'bandpass', rnd(200, 500) + h * 300, 9, 0.1 + 0.1 * h); if (h > 0.3) noise(0.3, 'highpass', 3500, 1, 0.05 * h); },
  boil() { for (let i = 0; i < 10; i++) noise(0.06, 'bandpass', rnd(200, 600), 10, 0.15, { delay: i * rnd(0.06, 0.15) }); },
  puppet() { tone(220, 0.8, 'sine', 0.1, { verb: true }); tone(330, 0.8, 'sine', 0.08, { verb: true, delay: 0.1 }); tone(277, 0.9, 'sine', 0.06, { verb: true, delay: 0.2 }); },
  blink() { noise(0.28, 'bandpass', 500, 3, 0.3, { sweep: 3200, attack: 0.02 }); tone(180, 0.3, 'sine', 0.16, { slide: 720, verb: true }); tone(90, 0.45, 'sine', 0.3, { slide: 45, delay: 0.09 }); },
  blinkBurst() { tone(60, 0.5, 'sine', 0.6, { slide: 30 }); noise(0.35, 'bandpass', 900, 2, 0.4, { sweep: 250 }); tone(440, 0.4, 'sine', 0.08, { slide: 160, verb: true }); },
  fizzle() { noise(0.15, 'bandpass', 3000, 4, 0.1, { sweep: 600 }); },
  bell(k = 1) { bellTone(rnd(95, 110), 0.4 * k, 4.5); tone(48, 1.2, 'sine', 0.3 * k); },
  clink() { tone(rnd(2200, 3200), 0.18, 'square', 0.05, { lp: 5000 }); tone(rnd(1600, 2000), 0.3, 'sine', 0.06); },
  heartbeat(k = 1) { tone(52, 0.18, 'sine', 0.45 * k, { slide: 38 }); tone(48, 0.2, 'sine', 0.35 * k, { slide: 34, delay: 0.17 }); },
  // gamble: reel ticks, the house paying out, the house taking it all
  tick(k = 1) { tone(rnd(1400, 1700), 0.035, 'square', 0.035 * k, { lp: 3800 }); noise(0.025, 'highpass', 4500, 1, 0.06 * k); },
  thunk() { tone(70, 0.35, 'sine', 0.5, { slide: 40 }); noise(0.12, 'lowpass', 900, 1, 0.35); tone(1900, 0.25, 'triangle', 0.05, { delay: 0.02 }); },
  jackpot(k = 1) {
    const root = [196, 220, 261.6][Math.min(2, Math.max(0, Math.round(k) - 1))] || 196;
    bellTone(root, 0.24, 4); bellTone(root * 1.26, 0.18, 4, 0.09); bellTone(root * 1.5, 0.18, 4, 0.18); bellTone(root * 2, 0.2, 5, 0.27);
    tone(root / 2, 2.4, 'sawtooth', 0.1, { lp: 600, attack: 0.05, verb: true });
    for (let i = 0; i < 6 + k * 4; i++) tone(rnd(1800, 3400), 0.14, 'triangle', 0.045, { delay: 0.32 + i * 0.05 });
  },
  pour(k = 1) { for (let i = 0; i < 3; i++) tone(rnd(2000, 3400), 0.12, i % 2 ? 'sine' : 'triangle', 0.05 * k, { delay: i * rnd(0.02, 0.05) }); },
  houseWins() { tone(196, 1.6, 'sawtooth', 0.12, { lp: 700, slide: 92 }); tone(147, 1.8, 'sawtooth', 0.1, { lp: 500, slide: 70, delay: 0.15 }); bellTone(73, 0.3, 5, 0.25); noise(0.8, 'lowpass', 500, 1, 0.25, { delay: 0.1 }); },
  hymn() { for (const f of [146.8, 174.6, 220, 293.7]) tone(f, 2.2, 'sawtooth', 0.06, { lp: 900, verb: true, attack: 0.4 }); },
  chomp() { for (let i = 0; i < 4; i++) { noise(0.12, 'lowpass', 500, 2, 0.4, { delay: i * 0.28, rate: 0.5 }); tone(60, 0.12, 'sine', 0.4, { delay: i * 0.28 }); } },
  bow() { noise(0.12, 'bandpass', 900, 4, 0.15, { sweep: 300 }); tone(180, 0.1, 'triangle', 0.08); },
  bossRoar() { tone(55, 2.2, 'sawtooth', 0.35, { lp: 400, slide: 38, attack: 0.2 }); tone(82, 2, 'sawtooth', 0.2, { lp: 300, slide: 60, attack: 0.3 }); noise(2, 'lowpass', 300, 1, 0.3, { attack: 0.4 }); bellTone(73, 0.25, 6, 0.3); },
  bossDeath() { for (let i = 0; i < 4; i++) { this.splatter(1); } tone(40, 3, 'sawtooth', 0.4, { lp: 300, slide: 20 }); bellTone(65, 0.5, 7, 0.2); },
  hostDeath() { tone(110, 2.5, 'sine', 0.3, { slide: 40, verb: true }); noise(1.2, 'lowpass', 400, 1, 0.3); },
  victory() { bellTone(130.8, 0.3, 5); bellTone(196, 0.2, 5, 0.4); tone(65.4, 3, 'sawtooth', 0.12, { lp: 400, attack: 0.5, verb: true }); },
  possess() {
    noise(1.4, 'bandpass', 400, 6, 0.4, { sweep: 2400, attack: 0.3, verb: true });
    for (let i = 0; i < 6; i++) noise(0.1, 'lowpass', 500, 3, 0.3, { delay: 0.6 + i * 0.12, rate: 0.6 });
    tone(55, 2.2, 'sawtooth', 0.2, { lp: 300, verb: true, attack: 0.6 });
  },
  whisper() {
    for (let i = 0; i < 3; i++) noise(rnd(0.6, 1.2), 'bandpass', rnd(1800, 3200), 8, 0.08, { delay: i * 0.2, attack: 0.2, verb: true });
  },
  lord() {
    tone(41, 1.8, 'sawtooth', 0.25, { lp: 220, attack: 0.15, verb: true });
    tone(61.7, 1.6, 'sawtooth', 0.15, { lp: 260, attack: 0.2, verb: true });
    noise(1.5, 'bandpass', 300, 3, 0.2, { attack: 0.2, verb: true });
  },
  tithe() { bellTone(523, 0.12, 2.5); tone(1046, 0.6, 'sine', 0.05, { delay: 0.1, verb: true }); },
  // the arena shakes, and stones come down (js/battle/quake.js)
  quake() { noise(2.1, 'lowpass', 150, 1, 0.9, { attack: 0.35 }); noise(1.6, 'bandpass', 420, 1, 0.16, { attack: 0.5 }); tone(33, 2.1, 'sine', 0.6, { slide: 25, attack: 0.3 }); for (let i = 0; i < 9; i++) noise(0.05, 'bandpass', rnd(900, 2600), 5, 0.12, { delay: 0.3 + i * rnd(0.09, 0.17) }); },
  // The end of a won fight: the hand calls the souls of the dead (dur: until the last is in), each leaves its body with a breath, each that goes in
  // is a note, higher than the last (k: 0 the first .. 1 the last), and then the hand closes (js/battle/gather.js)
  soulsCall(dur = 4) {
    noise(dur, 'bandpass', 240, 3, 0.16, { sweep: 1500, attack: dur * 0.75, verb: true }); tone(65.4, dur, 'sawtooth', 0.09, { lp: 260, slide: 98, attack: dur * 0.6, verb: true });
    for (const [f, d] of [[261.6, 0.5], [311.1, 0.9], [392, 1.3]]) tone(f, dur - d, 'sine', 0.022, { attack: (dur - d) * 0.6, delay: d, verb: true });
  },
  soulRise(i = 0) { noise(0.9, 'bandpass', 700 + (i % 5) * 160, 7, 0.09, { sweep: 1900, attack: 0.35, verb: true }); tone([523, 622, 466][i % 3], 0.8, 'sine', 0.018, { slide: [622, 784, 523][i % 3], attack: 0.3, verb: true }); },
  soulIn(k = 0, last = false) {
    const S = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24], f = 261.63 * 2 ** (S[Math.round(k * (S.length - 1))] / 12);
    tone(f, 0.55, 'sine', 0.15, { verb: true }); tone(f * 2, 0.35, 'triangle', 0.05, { verb: true, delay: 0.012 }); tone(f * 3.01, 0.22, 'sine', 0.025);
    noise(0.13, 'bandpass', 900 + k * 1800, 3, 0.16, { sweep: 380 }); tone(90 + k * 45, 0.11, 'sine', 0.24, { slide: 55 }); if (last) tone(f * 1.5, 0.7, 'sine', 0.07, { verb: true, delay: 0.03 });
  },
  soulsShut() {
    tone(49, 0.8, 'sine', 0.6, { slide: 28 }); noise(0.3, 'lowpass', 520, 1, 0.4); noise(0.9, 'highpass', 3200, 1, 0.05, { sweep: 7000, verb: true });
    for (const [f, a, d] of [[261.6, 0.16, 0], [392, 0.13, 0.02], [523.3, 0.13, 0.05], [784, 0.08, 0.09], [1046.5, 0.06, 0.13]]) bellTone(f, a, 2.6, d);
  },
  torment() { for (let i = 0; i < 6; i++) tone(rnd(80, 300), 3, 'sawtooth', 0.08, { lp: 800, slide: rnd(40, 80), delay: i * 0.3, verb: true }); noise(4, 'bandpass', 900, 2, 0.2, { attack: 1, verb: true }); },
};
// ---------- recorded layers (December 22 polish): each sound plays its sampled takes over a little of the old synth,
// and falls back to the synth alone until the bank has loaded (or with ?sfx=classic) ----------
const C = {};
for (const k of Object.keys(SFX)) C[k] = SFX[k]; // the classic synth versions
const has = (n) => !SFX_CLASSIC && BANK.has(n);
const NEW = {
  ui() { if (!play('click', { vol: 0.55, vary: 0.04 })) C.ui(); },
  click() { if (!play('click', { vol: 0.5 })) C.ui(); },
  hover() { if (!gate('hover', 70)) return; if (!play('tick', { vol: 0.28, vary: 0.1 })) C.hover(); },
  open() { play('book', { vol: 0.35 }) || C.ui(); },
  coin() { if (!gate('coin', 60, 2)) return; if (play('coins', { vol: 0.55, offset: 0 })) tone(1800, 0.18, 'sine', 0.03, { delay: 0.04 }); else C.coin(); },
  deny() { if (!gate('deny', 120)) return; if (play('error', { vol: 0.5 })) tone(140, 0.2, 'sawtooth', 0.05, { lp: 600 }); else C.deny(); },
  ready() { if (!gate('ready', 150)) return; play('confirm', { vol: 0.22, rate: 1.15 }) || tone(1320, 0.25, 'sine', 0.04, { verb: true }); },
  // the host's swing: heavier weapons whoosh lower and slower (k: 0.7 light .. 1.4 heavy)
  swing(k = 1) {
    if (!gate('swing', 50, 2)) return;
    if (play('swish', { vol: 0.42, rate: 1.25 - k * 0.3, vary: 0.08 })) { play('swing', { vol: 0.18, rate: 1.1 - k * 0.2 }); play('cloth', { vol: 0.12 }); }
    else C.swing();
  },
  // a blow lands on flesh (armored: on steel). k scales the weight
  hit(armored, k = 1) {
    if (!gate('hit', 35, 3)) return;
    if (!has('punch')) return C.hit(armored);
    play(k > 1.25 ? 'punchHeavy' : 'punch', { vol: 0.78 * Math.min(1.3, k), rate: 1.05 - (k - 1) * 0.2 });
    play('squish', { vol: 0.28 * k, delay: 0.008, rate: 1.1 });
    if (Math.random() < 0.5) play('meat', { vol: 0.35 * k, delay: 0.004 });
    if (k > 1.15) play('bone', { vol: 0.4 * (k - 0.9), delay: 0.012, rate: 1.1 }); // a crit cracks bone
    tone(rnd(70, 95), 0.12, 'sine', 0.32 * k, { slide: 40 });
    if (armored) { play('plate', { vol: 0.6, vary: 0.1 }); play('clash', { vol: 0.3, delay: 0.004, rate: 1.1 }); }
  },
  // the host is struck: heavier, closer, a wet edge
  hurt(k = 1) {
    if (!gate('hurt', 60, 2)) return;
    if (!has('punchHeavy')) return C.hit(false);
    play('punchHeavy', { vol: 0.9 * Math.min(1.4, 0.7 + k), rate: 0.92 });
    play('squish', { vol: 0.35 * k, delay: 0.01 });
    tone(62, 0.18, 'sine', 0.45 * Math.min(1, 0.5 + k), { slide: 34 });
  },
  splatter(k = 1) {
    if (!gate('splatter', 45, 3)) return;
    if (!has('splat')) return C.splatter(k);
    play('splat', { vol: 0.55 + 0.35 * k, rate: 1.05 - k * 0.15 });
    if (k > 0.6) play(Math.random() < 0.5 ? 'gush' : 'gooey', { vol: 0.5 * k, delay: 0.02 });
    play(Math.random() < 0.5 ? 'squish' : 'slime', { vol: 0.35 * k, delay: 0.03 + Math.random() * 0.04 });
    if (k > 0.6) play('mud', { vol: 0.35 * k, delay: 0.09 + Math.random() * 0.06, rate: 0.9 });
    noise(0.25 * k + 0.08, 'lowpass', 700, 1, 0.22 * k + 0.08, { rate: 0.6 });
  },
  crunch(k = 1) {
    if (!gate('crunch', 45, 2)) return;
    if (!has('rock')) return C.crunch(k);
    play('chop', { vol: 0.5 * k, rate: 0.8 + Math.random() * 0.3 });
    play('bone', { vol: 0.6 * k, delay: 0.006 });
    play('rock', { vol: 0.35 * k, rate: 1.4, delay: 0.01 });
    tone(rnd(55, 75), 0.22, 'sine', 0.4 * k, { slide: 30 });
    for (let i = 0; i < 3; i++) noise(0.03, 'bandpass', rnd(1500, 3000), 5, 0.12 * k, { delay: i * 0.025 });
  },
  thud(k = 1) {
    if (!gate('thud', 40, 3)) return;
    if (!play('softHeavy', { vol: 0.8 * Math.min(1.3, k), rate: 0.95 - Math.min(0.3, (k - 1) * 0.3) })) return C.thud(k);
    tone(rnd(48, 62), 0.3, 'sine', 0.45 * k, { slide: 28 });
  },
  // a body falls and lies still (armored bodies clatter)
  fall(k = 1, armored = false) {
    if (!gate('fall', 70, 2)) return;
    if (!play('bodyfall', { vol: 0.6 * k, rate: 0.95 })) play('soft', { vol: 0.5 * k, rate: 0.85 });
    play('cloth', { vol: 0.25 * k, delay: 0.05 });
    if (armored) play('chain', { vol: 0.35 * k, delay: 0.03 });
  },
  step(heavy = 0, stone = false) {
    if (!gate('step', 60, 2)) return;
    play(stone ? 'stepStone' : 'step', { vol: 0.32 + heavy * 0.25, rate: 1 - heavy * 0.25, vary: 0.1 });
    if (heavy > 0.5) { play('softHeavy', { vol: 0.25 * heavy, rate: 0.55 }); tone(45, 0.25, 'sine', 0.25 * heavy, { slide: 30 }); }
  },
  slam() {
    if (!gate('slam', 60, 2)) return;
    if (!has('softHeavy')) return C.slam();
    play('softHeavy', { vol: 1, rate: 0.7 }); play('punchHeavy', { vol: 0.7, rate: 0.7, delay: 0.005 }); play('woodHeavy', { vol: 0.25, rate: 0.6, delay: 0.01 });
    tone(38, 0.6, 'sine', 0.7, { slide: 22 }); noise(0.4, 'lowpass', 400, 1, 0.35);
    duck(0.35, 0.15, 0.6);
  },
  grab() { if (has('cloth')) { play('cloth', { vol: 0.45, rate: 0.8 }); play('slime', { vol: 0.25, rate: 0.7, delay: 0.05 }); C.grab(); } else C.grab(); },
  hurl() { if (!gate('hurl', 80)) return; if (play('swish', { vol: 0.7, rate: 0.62 })) { play('swing', { vol: 0.35, rate: 0.75, delay: 0.03 }); tone(90, 0.3, 'sawtooth', 0.07, { lp: 700, slide: 300 }); } else C.hurl(); },
  rip() {
    if (!gate('rip', 60, 2)) return;
    if (!has('slice')) return C.rip();
    play('squish', { vol: 0.65, rate: 0.8 }); play('slice', { vol: 0.45, rate: 0.8, delay: 0.02 }); play('cloth', { vol: 0.35, rate: 0.7, delay: 0.04 });
    play('bone', { vol: 0.55, rate: 0.85, delay: 0.05 }); play('gush', { vol: 0.5, delay: 0.08 });
    noise(0.18, 'lowpass', 600, 1, 0.18, { delay: 0.1, rate: 0.5 });
  },
  sever() {
    if (!gate('sever', 80)) return;
    if (!has('unsheathe')) return C.sever();
    play('unsheathe', { vol: 0.75, rate: 1.15 }); play('slice', { vol: 0.55, delay: 0.04 }); play('stab', { vol: 0.5, delay: 0.05 }); play('gush', { vol: 0.45, delay: 0.1 });
    tone(2400, 0.35, 'sine', 0.05, { slide: 600, verb: true });
  },
  squelch(k = 1) { if (!gate('squelch', 40, 3)) return; if (!play('squish', { vol: 0.55 * k, rate: 1.1 - k * 0.15 })) return C.squelch(k); if (Math.random() < 0.5) play('slime', { vol: 0.2 * k, delay: 0.02 }); },
  saw() { if (!gate('saw', 50, 2)) return; if (play('slice', { vol: 0.35, rate: 1.4 })) play('squish', { vol: 0.25, delay: 0.03, rate: 1.3 }); else C.saw(); },
  // a body on its way to boiling: bubbles quicker and higher with the heat, and a hiss once it smokes
  simmer(h) { if (!gate('simmer', 70, 3)) return; if (!play('bubble', { vol: 0.12 + 0.3 * h, rate: 0.7 + h * 0.8 })) return C.simmer(h); if (h > 0.3) noise(0.35, 'highpass', 3500, 1, 0.05 * h, { sweep: 6500 }); },
  boil() { if (!has('bubble')) return C.boil(); for (let i = 0; i < 4; i++) play('bubble', { vol: 0.4, delay: i * rnd(0.08, 0.2), rate: 0.7 + Math.random() * 0.5 }); play('slime', { vol: 0.3, delay: 0.3 }); },
  clink() { if (!gate('clink', 50, 2)) return; if (play('clash', { vol: 0.5, rate: 1.05 })) play('metal', { vol: 0.3, rate: 1.1, delay: 0.005 }); else C.clink(); },
  bell(k = 1) { if (play('bell', { vol: 0.7 * k, rate: 0.5, vary: 0.03, verb: 0.6 })) tone(48, 1.2, 'sine', 0.25 * k); else C.bell(k); },
  bow() { if (!gate('bow', 60, 2)) return; if (play('swing', { vol: 0.25, rate: 1.7 })) tone(180, 0.1, 'triangle', 0.06); else C.bow(); },
  arrowHit(flesh = true) { if (!gate('arrowHit', 50, 2)) return; play(flesh ? 'squish' : 'wood', { vol: 0.5, rate: 1.3 }) && play('wood', { vol: 0.25, rate: 1.6 }); },
  // a foe's cry. kind: ogre (men), giant (the biggest), beast, shade (thin and hollow), bite
  voice(kind, k = 1) {
    if (!kind || !gate('voice', 260) || !has(kind)) return;
    play(kind, { vol: 0.42 * k, vary: 0.12, rate: kind === 'giant' ? 0.85 : 1, verb: 0.25 });
  },
  // a foe who has lost his nerve (js/battle/coward.js): its own cry, small and high
  whimper(kind) { if (!kind || !gate('whimper', 300) || !has(kind)) return; play(kind, { vol: 0.24, vary: 0.15, rate: 1.6, verb: 0.2 }); },
  smite() {
    if (!has('metalHeavy')) return C.thud(1.4);
    // the crack, the thunder roll under it, steel ringing in the hall
    noise(0.12, 'highpass', 2500, 0.7, 0.7);
    noise(0.05, 'bandpass', 5000, 1, 0.4, { delay: 0.02 });
    play('metalHeavy', { vol: 0.4, rate: 0.55, verb: 0.8 });
    play('softHeavy', { vol: 0.9, rate: 0.55, delay: 0.02 });
    tone(42, 1.4, 'sine', 0.55, { slide: 26, delay: 0.03 });
    if (!play('thunder', { vol: 0.9, rate: 1.05, vary: 0.04, verb: 0.3 })) noise(1.6, 'lowpass', 260, 1, 0.45, { attack: 0.06, delay: 0.05, verb: true });
    duck(0.55, 0.3, 1.4);
  },
  keg() {
    play('woodHeavy', { vol: 0.9, rate: 0.7 }); play('rock', { vol: 0.5, rate: 0.6, delay: 0.01 }); play('punchHeavy', { vol: 0.8, rate: 0.5 });
    if (!play('boom', { vol: 0.9, vary: 0.05, verb: 0.3 })) noise(1.1, 'lowpass', 500, 0.8, 0.8, { attack: 0.005, sweep: 120 });
    noise(0.25, 'highpass', 1500, 1, 0.35);
    tone(34, 1.2, 'sine', 0.8, { slide: 20 });
    duck(0.6, 0.3, 1.5);
  },
  wave() { // a horn from the dark: the next wave comes
    if (play('horn', { vol: 0.55, rate: 0.92, vary: 0.04, verb: 0.6 })) return;
    for (const [f, d] of [[73.4, 0], [110, 0.02]]) tone(f, 1.6, 'sawtooth', 0.09, { lp: 520, attack: 0.25, delay: d, verb: true, slide: f * 0.97 });
    noise(1.2, 'bandpass', 300, 3, 0.05, { attack: 0.3, verb: true });
  },
  possess() { if (has('slime')) { for (let i = 0; i < 5; i++) play(i % 2 ? 'squish' : 'slime', { vol: 0.35, delay: 0.55 + i * 0.13, rate: 0.7 + i * 0.08 }); } C.possess(); },
  chomp() { if (!has('bite')) return C.chomp(); for (let i = 0; i < 4; i++) { play('bite', { vol: 0.6, delay: i * 0.28, rate: 0.6 }); play('squish', { vol: 0.5, delay: i * 0.28 + 0.03, rate: 0.8 }); tone(60, 0.12, 'sine', 0.3, { delay: i * 0.28 }); } },
  hostDeath() { play('punchHeavy', { vol: 1, rate: 0.75 }); play('splat', { vol: 0.8, delay: 0.05 }); C.hostDeath(); duck(0.7, 1, 2); },
  bossRoar() { play('braam', { vol: 0.8, verb: 0.5 }); play('giant', { vol: 0.9, rate: 0.62, verb: 0.7, delay: 0.15 }); C.bossRoar(); duck(0.6, 1.4, 1.5); },
  bossDeath() { play('giant', { vol: 0.8, rate: 0.5, verb: 0.8 }); C.bossDeath(); duck(0.6, 1.5, 2); },
  pour(k = 1) { if (!gate('pour', 50, 2)) return; if (!play('coins', { vol: 0.25 * k, rate: 1.2, offset: 0.05 })) C.pour(k); },
  tick(k = 1) { if (!play('tick', { vol: 0.35 * k, vary: 0.05 })) C.tick(k); },
  thunk() { if (play('woodHeavy', { vol: 0.6, rate: 0.8 })) tone(70, 0.35, 'sine', 0.35, { slide: 40 }); else C.thunk(); },
  jackpot(k = 1, coins = true) { if (coins) { play('coins', { vol: 0.6 }); play('coins', { vol: 0.5, delay: 0.25, rate: 1.1 }); } C.jackpot(k); }, // (coins: false where essence flies, not metal)
  vortex(dur) { C.vortex(dur); play('swish', { vol: 0.6, rate: 0.45 }); },
  puppet() { C.puppet(); play('slime', { vol: 0.3, rate: 0.6, delay: 0.05 }); },
  victory() { C.victory(); duck(0.6, 1.5, 2); },
  // the Bell Abbot speaks into the silence of his song: 'silence', 'god', then 'laugh' (assets/sfx/abbot_*.ogg)
  abbot(line) { play('abbot_' + line, { vol: ABBOT[line], vary: 0, pan: 0 }); if (line === 'silence') duck(0.7, 4, 0.35); },
  // the mage of the opening says his own words, low and cold (assets/sfx/mage_*.ogg, words and times in js/tutorial/giant.js)
  mage(line) { if (play('mage_' + line, { vol: 1.4, vary: 0, pan: 0 })) duck(0.6, line === 'strong' || line === 'go' ? 3.6 : 1.8, 0.8); },
  quake() { for (let i = 0; i < 4; i++) play('rock', { vol: 0.28 + i * 0.08, rate: 0.5 + Math.random() * 0.25, delay: i * 0.3 }); C.quake(); duck(0.25, 1.2, 0.8); },
  soulsCall(dur) { duck(0.45, dur || 4, 1.2); C.soulsCall(dur); },
  soulsShut() { play('softHeavy', { vol: 0.7, rate: 0.8 }); C.soulsShut(); },
  // that was right: the same little sound every time
  good() { play('bell', { vol: 0.5, rate: 1.5, vary: 0 }); play('coins', { vol: 0.4, delay: 0.05, vary: 0 }); },
};
if (!SFX_CLASSIC) Object.assign(SFX, NEW);
else for (const k of Object.keys(NEW)) if (!SFX[k]) SFX[k] = () => {};
// the title screen's background fight is silent: while it runs (AUDIO.hush > 0) every effect is skipped
for (const k of Object.keys(SFX)) { const f = SFX[k]; if (typeof f === 'function') SFX[k] = function (...a) { if (AUDIO.hush > 0) return; return f.apply(this, a); }; }

// ---------- the rain over an arena (js/world/weather.js): one quiet loop far under the music, fetched when it rains for the first time ----------
const RAIN = { vol: 0.085, wet: false, buf: null, src: null, gain: null };
export function rainSound(on) {
  RAIN.wet = on; if (!ctx || SFX_CLASSIC) return;
  if (!on) { if (RAIN.src) { RAIN.gain.gain.cancelScheduledValues(now()); RAIN.gain.gain.setTargetAtTime(0, now(), 0.25); RAIN.src.stop(now() + 1.5); RAIN.src = null; } return; }
  if (RAIN.src) return;
  RAIN.buf ||= fetch('assets/sfx/rain.ogg').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).catch(() => (RAIN.buf = null)); // (it rains without a sound, and the next rain asks again)
  RAIN.buf.then(buf => {
    if (!buf || !RAIN.wet || RAIN.src) return;
    const src = RAIN.src = ctx.createBufferSource(), g = RAIN.gain = ctx.createGain(); src.buffer = buf; src.loop = true;
    g.gain.value = 0; g.gain.setTargetAtTime(RAIN.vol, now(), 1); src.connect(g); g.connect(sfxBus); src.start(0, Math.random() * buf.duration);
  });
}

// ---------- Music: which song belongs where (they are played by music.js) ----------
// vol: how loud against the effects. The Rival has no song of its own yet, so it takes the fight's, from its loudest part.
const MUSIC = {
  menu: { song: 'menu', vol: 1.25, fade: 1.2, resume: true },
  town: { song: 'town', vol: 0.8, fade: 1.5, resume: true },
  battle: { song: 'battle', vol: 0.62, fade: 0.05, cues: true },
  torment: { song: 'menu', vol: 0.75, fade: 3, lp: 420 }, // the run is lost: the menu's song from under the ground
  win: { song: 'menu', vol: 1.35, fade: 2.5 }, // the run is won: the menu's song from its first note, in full
  motherHooks: { song: 'mother', vol: 1.1 }, choirColossus: { song: 'colossus', vol: 1.1 }, bellAbbot: { song: 'abbot', vol: 1.1 }, // (+3 dB on December 30)
  rivalParasite: { song: 'battle', vol: 1.1, cue: 3 },
};
const music = { mode: null, song: null, left: {}, fights: 0, rise: 1 };
// A fight's song builds up with its waves: k 0 (the first wave: softer and less bright) to 1 (the last: the whole song, as loud as it ever is).
// Not the low-pass of a body near death (setMuffle): that one has to keep its meaning. A great one's own song plays in full from the start
const RISE = { soft: 0.78, dark: -9, from: 1800, time: 0.7 }; // the first wave's loudness, how many dB its highs are down above `from` Hz, how slowly it opens
const riseTo = (p, v) => p.setTargetAtTime(v, ctx.currentTime, RISE.time);
export function riseMusic(k) {
  music.rise = Math.max(0, Math.min(1, k));
  if (music.up && music.mode === 'battle') { riseTo(music.up.g.gain, RISE.soft + (1 - RISE.soft) * music.rise); riseTo(music.up.f.gain, RISE.dark * (1 - music.rise)); }
}
export function playMusic(mode) {
  if (!ctx) return; if (music.mode === mode) return void music.gain.gain.setTargetAtTime(music.vol, ctx.currentTime, 0.02); // (it plays already: back to its full strength, if it was held low)
  stopMusic();
  music.from = music.last; music.last = mode;
  const M = MUSIC[mode] || MUSIC.battle;
  music.mode = mode;
  const g = ctx.createGain(); g.gain.value = M.vol; g.connect(musicBus); music.gain = g; music.vol = M.vol;
  let to = g;
  if (M.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = M.lp; f.connect(g); to = f; }
  music.up = null;
  if (mode === 'battle') {
    const f = ctx.createBiquadFilter(), up = ctx.createGain(); f.type = 'highshelf'; f.frequency.value = RISE.from; f.gain.value = RISE.dark * (1 - music.rise); up.gain.value = RISE.soft + (1 - RISE.soft) * music.rise;
    f.connect(up); up.connect(g); to = f; music.up = { f, g: up };
  }
  // menu and town go on from where they were left, but a new life in town starts its song from the top; each fight starts
  // from another part of its song
  if (mode === 'town' && music.from === 'menu') music.left.town = null;
  music.song = new Song(ctx, to, M.song, { at: M.resume ? music.left[mode] : null, cue: M.cue ?? (M.cues ? music.fights++ : null), fade: M.fade ?? 0.05 });
}
export function stopMusic() {
  if (!music.song) return;
  music.left[music.mode] = music.song.where();
  music.song.stop();
  music.song = null; music.mode = null;
}
// a great one is half dead: its song breaks off and comes back heavier. False when what plays has no such place.
export function turnMusic(boss) { return !!music.song && music.mode === boss && music.song.turn(); }
// its great one walks in: the song that has played since the first wave is held low, until playMusic lets it go. False when another song plays
export function lowMusic(boss) { if (!music.song || music.mode !== boss) return false; music.gain.gain.setTargetAtTime(music.vol * 0.22, ctx.currentTime, 0.35); return true; }
// have a great one's song on its way before its fight
export function preloadMusic(mode) { if (MUSIC[mode]) preloadSong(MUSIC[mode].song); }
