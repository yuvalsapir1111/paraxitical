// Teaching gestures (docs/tutorial-plan.md, Part B).
// The rule: a lesson never ends until the player has drawn the shape themselves and seen what it did.
//  - lesson(): the world slows, a dotted gold path is drawn ON a foe ("TRACE IT"), and nothing goes on until the
//    player's own stroke casts it; then once more with no path ("AGAIN"). Used for first casts, never overdone:
//    at most one slowed lesson per fight outside the first fight.
//  - hint(): the same path without slowing, for struggling players (two misses in a row, or 8 s of nothing).
//  - near misses say what was wrong ("CLOSE THE LOOP"), a click on a foe says the body swings by itself.
//  - a small local log of how learning went, exported with Shift+L for playtests.
import { SPELLS, SPELL_ORDER } from '../game/data.js';
import { worldToScreen } from '../engine/render.js';
import { floatText } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { flat } from '../battle/parts.js';

const GOLD = '#f0c860';
// path in a 90x70 box; anchor = the point that sits on the foe; words = what the prompt says
export const GESTURE = {
  grasp:  { d: 'M45 46 L45 46 L45 12', dur: 2.0, hold: true, anchor: [45, 46], words: 'HOLD · LIFT · LET GO', verb: 'hold' },
  hurl:   { d: 'M30 46 Q40 14 84 18', dur: 1.8, hold: true, anchor: [30, 46], words: 'GRAB · THROW', verb: 'flick' },
  ground: { d: 'M45 4 L45 62', dur: 1.0, anchor: [45, 33], words: 'SWIPE DOWN', verb: 'swipe down', arrow: 'down' },
  leech:  { d: 'M45 62 L45 6', dur: 1.0, anchor: [45, 33], words: 'SWIPE UP', verb: 'swipe up', arrow: 'up' },
  sever:  { d: 'M6 62 L84 8', dur: 0.9, anchor: [45, 35], words: 'SLASH THROUGH', verb: 'slash' },
  boil:   { d: 'M45 36 L45.1 36', dur: 1.5, taps: 5, anchor: [45, 36], words: 'CLICK 5 TIMES', verb: 'click ×5' },
  rend:   { d: 'M45 36 L24 36 L66 36 L24 36 L66 36 L45 36', dur: 1.6, hold: true, anchor: [45, 36], words: 'HOLD · SHAKE', verb: 'shake' },
  vortex: { d: 'M67 35 A22 22 0 1 1 66.9 34.2', dur: 1.6, anchor: [45, 35], words: 'DRAW A CIRCLE', verb: 'circle' },
  smite:  { d: 'M14 12 L76 12 L14 58 L76 58', dur: 1.4, anchor: [45, 35], words: 'DRAW A Z', verb: 'zigzag' },
  puppet: { d: 'M45 35 m0 0 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0 a15 15 0 0 1 30 0', dur: 2.0, anchor: [45, 35], words: 'DRAW A SPIRAL', verb: 'spiral' },
};

// the shape to trace, in gold and dotted, so it is never mistaken for the player's own green trail
export function traceSVG(id, scale = 1) {
  const G = GESTURE[id]; if (!G) return '';
  const rep = 'repeatCount="indefinite"', len = 300;
  const [ax, ay] = G.anchor;
  const guide = G.taps ? '' : `<path d="${G.d}" stroke="${GOLD}" stroke-opacity=".35" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-dasharray="3 5"/>`;
  const draw = G.taps ? '' : `<path d="${G.d}" stroke="${GOLD}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" values="${len};0;0" keyTimes="0;0.7;1" dur="${G.dur}s" ${rep}/></path>`;
  const tip = G.arrow === 'down' ? `<path d="M38 54 L45 64 L52 54" stroke="${GOLD}" stroke-width="3" fill="none"/>` : G.arrow === 'up' ? `<path d="M38 14 L45 4 L52 14" stroke="${GOLD}" stroke-width="3" fill="none"/>` : '';
  const start = G.taps
    ? `<circle cx="${ax}" cy="${ay}" r="6" fill="none" stroke="${GOLD}" stroke-width="2.5"><animate attributeName="r" values="3;12;3" dur="${G.dur / G.taps}s" ${rep}/><animate attributeName="opacity" values="1;0;1" dur="${G.dur / G.taps}s" ${rep}/></circle>`
    : `<circle cx="${pathStart(G.d)[0]}" cy="${pathStart(G.d)[1]}" r="4" fill="${GOLD}"><animate attributeName="r" values="3;6;3" dur="0.8s" ${rep}/></circle>`;
  const hold = G.hold ? `<circle cx="${ax}" cy="${ay}" r="9" fill="none" stroke="${GOLD}" stroke-width="2" stroke-dasharray="57" stroke-dashoffset="57" transform="rotate(-90 ${ax} ${ay})"><animate attributeName="stroke-dashoffset" values="57;0;0;57" keyTimes="0;0.3;0.9;1" dur="${G.dur}s" ${rep}/></circle>` : '';
  return `<svg viewBox="0 0 90 70" width="${Math.round(90 * scale * 1.9)}" height="${Math.round(70 * scale * 1.9)}">${guide}${draw}${tip}${hold}${start}${id === 'hurl' ? thrown(G) : id === 'grasp' ? lifted(G) : ''}${G.taps ? '' : pointer(G)}</svg>`;
}
// a mouse pointer runs along the path, pressed while it draws: the hand's part, shown instead of explained
function pointer(G) {
  const rep = 'repeatCount="indefinite"', dur = `dur="${G.dur}s"`;
  return `<g><circle r="7" fill="none" stroke="#fff" stroke-width="1.6"><animate attributeName="r" values="11;6;6;12" keyTimes="0;0.12;0.7;0.85" ${dur} ${rep} calcMode="linear"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.12;0.7;0.85;1" ${dur} ${rep}/></circle>
    <path d="M0 0 L0 13 L3.4 9.6 L6 15.6 L8.7 14.4 L6.1 8.7 L10.4 8.7 Z" fill="#fff" stroke="#111" stroke-width="1.1"/>
    <animateMotion path="${G.d}" ${dur} ${rep} calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.12;0.7;1"/></g>`;
}
const FOE = 'M0 -11 a3.6 3.6 0 1 1 0.1 0 M-4 -2 L4 -2 L3 7 L5 15 L1.5 15 L0 9 L-1.5 15 L-5 15 L-3 7 Z'; // a little man, by his middle
// for the throw: a foe goes with the pointer, and flies on when it lets go
function thrown(G) {
  const rep = 'repeatCount="indefinite"', dur = `dur="${G.dur}s"`;
  return `<g opacity="0"><g><path d="${FOE}" fill="${GOLD}"/><animateTransform attributeName="transform" type="rotate" values="0;0;40;200" keyTimes="0;0.3;0.7;1" ${dur} ${rep}/></g>
    <animateMotion path="${G.d} L130 34" ${dur} ${rep} calcMode="linear" keyPoints="0;0;0.56;1" keyTimes="0;0.12;0.7;1"/><animate attributeName="opacity" values="0;0.85;0.85;0" keyTimes="0;0.15;0.8;1" ${dur} ${rep}/></g>`;
}
// for the bare grab: a foe goes up with the pointer, and drops when it lets go
function lifted(G) {
  const rep = 'repeatCount="indefinite"', dur = `dur="${G.dur}s"`;
  return `<g opacity="0"><g><path d="${FOE}" fill="${GOLD}"/><animateTransform attributeName="transform" type="rotate" values="0;0;14;90;90" keyTimes="0;0.12;0.7;0.84;1" ${dur} ${rep}/></g>
    <animateMotion path="M45 46 L45 12 L45 50" ${dur} ${rep} calcMode="linear" keyPoints="0;0;0.472;1;1" keyTimes="0;0.12;0.7;0.84;1"/><animate attributeName="opacity" values="0;0.85;0.85;0" keyTimes="0;0.15;0.9;1" ${dur} ${rep}/></g>`;
}
function pathStart(d) { const m = d.match(/M\s*([\d.]+)\s+([\d.]+)/); return m ? [+m[1], +m[2]] : [45, 35]; }

// ---------- the playtest log ----------
const LOG_KEY = 'hostbound_log';
export function log(ev, data = {}) {
  try {
    const a = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
    a.push({ t: Date.now(), ev, ...data });
    while (a.length > 3000) a.shift();
    localStorage.setItem(LOG_KEY, JSON.stringify(a));
  } catch (e) { /* storage full or blocked: the game goes on */ }
}
export function exportLog() { return localStorage.getItem(LOG_KEY) || '[]'; }

// which spells' gestures are taught in what order (simplest first)
export const TEACH_ORDER = ['grasp', 'hurl', 'ground', 'leech', 'boil', 'sever', 'rend', 'vortex', 'smite', 'puppet'];

export class Teacher {
  constructor(app) { this.app = app; this.lessonNow = null; this.hintId = null; this.ghost = null; this.fails = 0; this.idleT = 0; this.lessonsThisFight = 0; }
  get game() { return this.app.game; }
  get battle() { return this.app.battle; }
  stats(id) { const m = this.game.meta; m.gestures = m.gestures || {}; return m.gestures[id] = m.gestures[id] || { prompted: 0, unprompted: 0, fails: 0 }; }
  // a gesture counts as known after a few casts without help; older profiles count their old tips as one
  known(id) { const s = this.stats(id); return s.unprompted >= 5 || (s.unprompted + s.prompted === 0 && this.game.meta.tipCasts?.[id] >= 3); }
  everCast(id) { const s = this.stats(id); return s.unprompted + s.prompted > 0 || !!this.game.meta.seenTips?.[id]; }

  // a new fight: forget per-fight state
  battleStart() { this.lessonsThisFight = 0; this.fails = 0; this.idleT = 0; this.lessonNow = null; this.clear(); this.lastCastT = 0; this.clickNoted = false; }

  // ---------- the ghost on a foe ----------
  show(id, target) {
    this.clearGhost();
    const el = document.createElement('div');
    el.className = 'trace-ghost'; el.innerHTML = traceSVG(id, Math.max(1, Math.min(innerWidth / 1100, 1.6)));
    document.body.appendChild(el);
    this.ghost = { el, id, target };
    document.getElementById('sp-' + id)?.classList.add('coach');
  }
  clearGhost() { this.ghost?.el.remove(); this.ghost = null; document.querySelectorAll('.spell.coach').forEach(e => e.classList.remove('coach')); }
  words(html) {
    const el = document.getElementById('hint'); if (!el) return;
    if (!html) { el.classList.remove('show'); return; }
    el.innerHTML = `<div class="ht trace-words">${html}</div>`; el.classList.add('show');
  }
  clear() { this.clearGhost(); this.words(null); this.hintId = null; if (this.battle) this.battle.lessonSlow = 0; }

  // the best foe to show a gesture on
  targetFor(id) {
    const b = this.battle; if (!b) return null;
    const h = b.host;
    const foes = b.enemies.filter(e => !e.dead && !(e.ally > 0) && !e.grabbed && !e.boss && !(e.entering > 0.3) && Math.abs(e.pos.x) < 15);
    let pool = foes;
    if (['grasp', 'hurl', 'rend'].includes(id)) pool = foes.filter(e => e.grabbable() && e.light);
    if (id === 'ground') pool = foes.filter(e => e.weight === 'heavy').length ? foes.filter(e => e.weight === 'heavy') : foes;
    if (id === 'puppet') pool = foes.filter(e => e.weight !== 'light').length ? foes.filter(e => e.weight !== 'light') : foes;
    pool.sort((a, c) => flat(a.pos, h.pos) - flat(c.pos, h.pos));
    if (id === 'vortex' && pool.length) { // the middle of the nearest cluster
      const c = pool[0]; const group = pool.filter(e => flat(e.pos, c.pos) < 4);
      return group[Math.floor(group.length / 2)];
    }
    return pool[0] || null;
  }

  // ---------- a lesson: slow, show, wait for the stroke; then once more without help ----------
  // only a gift this fight lets the worm use: owned, and allowed here (a practice yard turns the others off)
  usable(id) { const b = this.battle; return !!b && (this.game.run?.spells?.[id] || 0) > 0 && b.has(id); }
  lesson(id, opts = {}) {
    const b = this.battle; if (!b || this.lessonNow || !this.usable(id)) return false;
    const target = opts.target || this.targetFor(id); if (!target) return false;
    this.lessonNow = { id, phase: 'show', t: 0, stall: 0, again: opts.again !== false, slow: opts.slow ?? 0.18, onDone: opts.onDone, words: opts.words };
    this.lessonsThisFight++;
    b.lessonSlow = this.lessonNow.slow;
    this.show(id, target);
    this.words(`<b>${opts.words || GESTURE[id]?.words || 'TRACE IT'}</b>`); // one line only (December 20, Nitzan)
    SFX.lord?.();
    log('lesson_start', { id });
    return true;
  }
  endLesson(ok = true) {
    const L = this.lessonNow; if (!L) return;
    this.lessonNow = null; this.clear();
    log('lesson_end', { id: L.id, ok, secs: Math.round(L.t * 10) / 10 });
    L.onDone && L.onDone(ok);
  }
  // a struggling player: the path again, without slowing anything
  hint(id) {
    if (this.lessonNow || this.hintId || this.app.rescue || !this.usable(id)) return;
    const target = this.targetFor(id); if (!target) return;
    this.hintId = id; this.show(id, target);
    this.words(`<b>${GESTURE[id]?.words || ''}</b>`);
    log('hint', { id });
  }

  // ---------- events from the battle ----------
  strokeStart() { if (this.hintId) { this.clearGhost(); this.words(null); this.hintId = null; } }
  cast(id) {
    if (!SPELLS[id]) return;
    const s = this.stats(id), helped = !!this.ghost || !!this.lessonNow;
    if (helped) s.prompted++; else s.unprompted++;
    this.game.saveMeta();
    this.fails = 0; this.idleT = 0; this.lastCastT = this.battle?.t || 0;
    log('cast', { id, helped });
    if (this.hintId) { this.clear(); }
    const L = this.lessonNow;
    if (!L || (id !== L.id && !(L.id === 'grasp' && id === 'hurl'))) return;
    // "again" only for a gift that is ready again at once: a long recharge (Leech, Vortex...) would leave the player
    // stuck on AGAIN with nothing that works, while the gold path keeps asking (December 19 playtest, Amit)
    const cdLong = (SPELLS[id].cd || 0) > 4 && id !== 'grasp';
    if (L.phase === 'show' && L.again && !cdLong) {
      L.phase = 'again'; L.stall = 0; L.wait = 1.1; // let the first one play out before asking again
      this.clearGhost();
      this.battle.lessonSlow = 0;
      this.words(`<b class="good">YES — THAT WAS YOU</b>`);
      SFX.coin?.();
    } else this.endLesson(true);
  }
  // a stroke that cast nothing
  fizzle(stroke, reason) {
    const b = this.battle; if (!b) return;
    this.fails++;
    const s = this.lessonNow ? this.stats(this.lessonNow.id) : null; if (s) s.fails++;
    log('fizzle', { reason: reason || null, lesson: this.lessonNow?.id || null });
    if (reason && stroke?.length) {
      const p = stroke[stroke.length - 1];
      const el = document.createElement('div'); el.className = 'near-miss'; el.textContent = reason;
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      document.body.appendChild(el); setTimeout(() => el.remove(), 1400);
    }
    // two misses in a row: show the shape they were most likely after
    if (this.fails >= 2 && !this.lessonNow) { const id = this.guess(reason); if (id) { this.fails = 0; this.hint(id); } }
  }
  // a click on a foe that did nothing: the body attacks, the worm draws (once per profile)
  emptyClick(e) {
    const m = this.game.meta; log('empty_click');
    if (m.seenTips?.bodySwings || this.clickNoted || !this.usable('grasp')) return; // (before the worm's first gift there is nothing to draw)
    this.clickNoted = true; m.seenTips = m.seenTips || {}; m.seenTips.bodySwings = true; this.game.saveMeta();
    floatText(e.center.add({ x: 0, y: 1.8 * e.scale, z: 0 }), 'THE BODY ATTACKS · YOU DRAW', 'grey big');
  }
  // the gift a struggling player most likely wants. Only gifts this fight allows: in a practice yard only that yard's
  // gift, so the Leech yard can never ask for HOLD (December 19 playtest: "it asks for a gesture whose spell I don't have")
  guess(reason) {
    const yard = this.app.training?.spell;
    const owned = (id) => this.usable(id) && this.battle?.ready(id, true);
    if (yard && !this.app.training.T?.needs) return owned(yard) ? yard : null;
    const byReason = { 'CLOSE THE LOOP': 'vortex', 'ONE MORE TURN': 'puppet', 'STRAIGHT DOWN': 'ground', 'STRAIGHT UP': 'leech', 'FASTER': null, 'LONGER': null };
    const want = byReason[reason];
    if (want && owned(want)) return want;
    // (a worm that can throw is shown the throw, never the bare hold: it is the same stroke, finished)
    return TEACH_ORDER.find(id => owned(id) && !this.known(id) && !(id === 'grasp' && this.usable('hurl'))) || null;
  }

  // ---------- every frame of a fight ----------
  update(dt) {
    const b = this.battle; if (!b || b.result) { if (this.ghost || this.lessonNow) { this.lessonNow = null; this.clear(); } return; }
    // keep the path on its foe (pick another if that one is gone)
    if (this.ghost) {
      let t = this.ghost.target;
      if (!t || t.dead || t.grabbed || !b.enemies.includes(t)) { t = this.ghost.target = this.targetFor(this.ghost.id); }
      if (!t) this.ghost.el.style.opacity = 0;
      else {
        const G = GESTURE[this.ghost.id], el = this.ghost.el, w = el.offsetWidth || 171, h = el.offsetHeight || 133;
        const p = worldToScreen(t.center);
        el.style.opacity = 1;
        el.style.transform = `translate(${p.x - G.anchor[0] / 90 * w}px, ${p.y - G.anchor[1] / 70 * h}px)`;
      }
    }
    const L = this.lessonNow;
    if (L) {
      L.t += dt;
      if (L.phase === 'again') {
        if (L.wait > 0) { L.wait -= dt; if (L.wait <= 0) { this.battle.lessonSlow = Math.max(0.5, L.slow); this.words(`<b>AGAIN</b>`); } }
        else if ((L.stall += dt) > 4 && !this.ghost) this.show(L.id, this.targetFor(L.id)); // stuck: the path comes back
      }
      // a lesson can't hang forever: if no foe fits for a long while, let it go
      if (!this.targetFor(L.id) && !this.ghost?.target) { L.lost = (L.lost || 0) + dt; if (L.lost > 6) this.endLesson(false); }
      return;
    }
    // the yards, the story and the first fight's early beats run their own teaching
    if (this.app.intro || this.app.rescue || this.app.training || (this.app.firstFight && this.app.firstFight.beat !== 'use')) return;
    // a gift owned but never cast: the first time a fitting foe is close, one slowed lesson (at most one per fight)
    if (this.lessonsThisFight === 0 && !this.app.firstFight && !this.game.meta.skipLessons) {
      const r = this.game.run;
      const id = TEACH_ORDER.find(k => (r.spells[k] || 0) > 0 && !this.everCast(k) && b.ready(k, true));
      const t = id && this.targetFor(id);
      if (t && flat(t.pos, b.host.pos) < 9) { this.lesson(id, { words: `${SPELLS[id].name.toUpperCase()} · ${GESTURE[id].words}` }); return; }
    }
    // struggling quietly: 5 seconds (8 after the tutorial) with foes near and nothing cast → the path for a gesture not yet known
    const near = b.enemies.some(e => !e.dead && !(e.ally > 0) && flat(e.pos, b.host.pos) < 9);
    if (near && !b.grab && !this.app.training) this.idleT += dt; else this.idleT = 0;
    if (this.idleT > (this.game.run?.tutorial ? 5 : 8) && !this.hintId) { this.idleT = 0; const id = this.guess(null); if (id) this.hint(id); }
  }
}

// What was wrong with a stroke that cast nothing, in two words (null when it looks like nothing in particular).
export function nearMiss(pts, owned) {
  if (!pts || pts.length < 5) return null;
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const a = pts[0], b = pts[pts.length - 1], chord = Math.hypot(b.x - a.x, b.y - a.y), dur = b.t - a.t, straight = chord / (len || 1);
  let turn = 0;
  for (let i = 2; i < pts.length; i++) {
    const a1 = Math.atan2(pts[i - 1].y - pts[i - 2].y, pts[i - 1].x - pts[i - 2].x), a2 = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
    let d = a2 - a1; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; turn += d;
  }
  const absTurn = Math.abs(turn) * 180 / Math.PI;
  const has = (id) => owned.includes(id);
  if (absTurn > 420 && absTurn < 560 && has('puppet')) return 'ONE MORE TURN';
  if (absTurn >= 200 && absTurn < 560 && has('vortex')) return 'CLOSE THE LOOP';
  if (straight > 0.75 && chord > 60) {
    const dy = b.y - a.y, dx = b.x - a.x;
    if (dur >= 520) return 'FASTER';
    if (dy > 0 && Math.abs(dy) > Math.abs(dx) && has('ground')) return 'STRAIGHT DOWN';
    if (dy < 0 && Math.abs(dy) > Math.abs(dx) && has('leech')) return 'STRAIGHT UP';
  }
  if (straight > 0.75 && chord <= 80 && chord > 30) return 'LONGER';
  return null;
}
export { SPELL_ORDER };
