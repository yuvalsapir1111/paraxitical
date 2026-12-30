// Teaching gestures (docs/tutorial-plan.md, Part B).
// The rule: nothing here stops or slows a fight. Whoever wants to learn a gift slowly has its practice yard; whoever says "not now" is left alone
// (December 28, Ofek, after a tester: "in the middle of a fight it decided to do a tutorial").
//  - a gift never cast yet: its path is drawn in dotted gold on a foe for a few seconds, once ever.
//  - hint(): the same path with its words, for struggling players (two misses in a row, or 8 s of nothing).
//  - whoever knows the magic is left alone (December 30, Yuval): never the path of a gift that is known, none at all in a fight once three gifts
//    are known or a great one is dead, each gift's path at most HINTS times, and Settings has a switch. The practice yards always show theirs.
//  - near misses say what was wrong ("CLOSE THE LOOP"), a click on a foe says the body swings by itself.
//  - a small local log of how learning went, exported with Shift+L for playtests.
import { noted } from '../engine/stats.js';
import { SPELLS, SPELL_ORDER } from '../game/data.js';
import { worldToScreen } from '../engine/render.js';
import { V, flat } from '../battle/parts.js';

const GOLD = '#f0c860', GIFT_SECS = 4, HINTS = 3;
// path in a 90x70 box; anchor = the point that sits on the foe; words = what the prompt says
export const GESTURE = {
  grasp:  { d: 'M30 46 Q40 14 84 18', dur: 1.8, hold: true, anchor: [30, 46], words: 'HOLD · THROW', verb: 'hold' }, // (every worm can throw)
  ground: { d: 'M45 4 L45 62', dur: 1.0, anchor: [45, 33], words: 'SWIPE DOWN', verb: 'swipe down', arrow: 'down' },
  leech:  { d: 'M45 62 L45 6', dur: 1.0, anchor: [45, 33], words: 'SWIPE UP', verb: 'swipe up', arrow: 'up' },
  sever:  { d: 'M6 62 L84 8', dur: 0.9, anchor: [45, 35], words: 'SLASH THROUGH', verb: 'slash' },
  boil:   { d: 'M45 36 L45.1 36', dur: 1.5, taps: 5, anchor: [45, 36], words: 'CLICK FAST', verb: 'click fast' },
  rend:   { d: 'M45 36 L24 36 L66 36 L24 36 L66 36 L45 36', dur: 1.6, hold: true, anchor: [45, 36], words: 'HOLD · SHAKE', verb: 'shake' },
  vortex: { d: 'M67 35 A22 22 0 1 1 66.9 34.2', dur: 1.6, anchor: [45, 35], words: 'DRAW A CIRCLE', verb: 'circle' },
  smite:  { d: 'M14 12 L76 12 L14 58 L76 58', dur: 1.4, anchor: [45, 35], words: 'DRAW A Z', verb: 'zigzag' },
  puppet: { d: 'M45 35 m0 0 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0 a15 15 0 0 1 30 0', dur: 2.0, anchor: [45, 35], words: 'DRAW A SPIRAL', verb: 'spiral' },
  blink:  { d: 'M20 8 L45 60 L70 8', dur: 1.3, anchor: [45, 60], words: 'DRAW A V', verb: 'draw a V' }, // (its tip on the ground, where the body will land)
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
  return `<svg viewBox="0 0 90 70" width="${Math.round(90 * scale * 1.9)}" height="${Math.round(70 * scale * 1.9)}">${guide}${draw}${tip}${hold}${start}${id === 'grasp' ? thrown(G) : ''}${G.taps ? '' : pointer(G)}</svg>`;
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
function pathStart(d) { const m = d.match(/M\s*([\d.]+)\s+([\d.]+)/); return m ? [+m[1], +m[2]] : [45, 35]; }

// ---------- the playtest log ----------
const LOG_KEY = 'hostbound_log';
export function log(ev, data = {}) {
  noted(ev, data); // (the few the team counts: js/engine/stats.js)
  try {
    const a = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
    a.push({ t: Date.now(), ev, ...data });
    while (a.length > 3000) a.shift();
    localStorage.setItem(LOG_KEY, JSON.stringify(a));
  } catch (e) { /* storage full or blocked: the game goes on */ }
}

// which spells' gestures are taught in what order (simplest first)
export const TEACH_ORDER = ['grasp', 'ground', 'leech', 'boil', 'sever', 'rend', 'vortex', 'smite', 'blink', 'puppet'];

export class Teacher {
  constructor(app) { this.app = app; this.hintId = null; this.ghost = null; this.fails = 0; this.idleT = 0; this.giftT = 0; }
  get game() { return this.app.game; }
  get battle() { return this.app.battle; }
  stats(id) { const m = this.game.meta; m.gestures = m.gestures || {}; return m.gestures[id] = m.gestures[id] || { prompted: 0, unprompted: 0, fails: 0 }; }
  // a gesture counts as known after a few casts without help; older profiles count their old tips as one
  known(id) { const s = this.stats(id); return s.unprompted >= 5 || (s.unprompted + s.prompted === 0 && this.game.meta.tipCasts?.[id] >= 3); }
  // this player can do magic: three gifts known, or a great one killed
  skilled() { const g = this.game; return g.meta.wins > 0 || g.run?.stats?.bosses > 0 || TEACH_ORDER.filter(id => this.known(id)).length >= 3; }
  // may the path of this gift be shown in this fight?
  mayHint(id) { return !!this.app.training || !this.game.meta.noHints && !this.known(id) && !this.skilled() && !(this.stats(id).hints >= HINTS); }
  everCast(id) { const s = this.stats(id); return s.unprompted + s.prompted > 0 || !!this.game.meta.seenTips?.[id]; }

  // a new fight: forget per-fight state
  battleStart() { this.giftNow = false; this.giftT = 0; this.fails = 0; this.idleT = 0; this.clear(); this.lastCastT = 0; this.clickNoted = false; }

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
    if (id === 'blink') return foes.length ? this.openSpot(foes) : null;
    let pool = foes;
    if (['grasp', 'rend'].includes(id)) pool = foes.filter(e => e.grabbable() && e.light);
    if (id === 'ground') pool = foes.filter(e => e.weight === 'heavy').length ? foes.filter(e => e.weight === 'heavy') : foes;
    const far = (e) => flat(e.pos, h.pos) + (e.def?.flying ? 8 : 0); // one that hovers comes last: it hangs at the edge of the view, under the bars
    pool.sort((a, c) => far(a) - far(c));
    if (id === 'vortex' && pool.length) { // the middle of the nearest cluster
      const c = pool[0]; const group = pool.filter(e => flat(e.pos, c.pos) < 4);
      return group[Math.floor(group.length / 2)];
    }
    return pool[0] || null;
  }

  // for Blink: not a foe but a place to land, a few steps to the side of the body where fewer foes stand
  openSpot(foes) {
    const h = this.battle.host.pos, G = this.ghost?.target;
    const room = (x) => Math.abs(x) > 12.5 ? -1 : Math.min(...foes.map(e => Math.abs(e.pos.x - x)));
    const s = room(h.x + 5.5) >= room(h.x - 5.5) ? 1 : -1, x = G?.spot ? G.pos.x : h.x + s * 5.5;
    return { spot: true, pos: { x, y: 0, z: h.z }, center: V(x, 0.1, h.z) };
  }

  // only a gift this fight lets the worm use: owned, and allowed here (a practice yard turns the others off)
  usable(id) { const b = this.battle; return !!b && (this.game.run?.spells?.[id] || 0) > 0 && b.has(id); }
  // the path on a foe, without slowing anything
  hint(id, on = null) {
    if (this.hintId || this.app.giant || this.app.firstFight || !this.usable(id) || !this.mayHint(id)) return false; // (the opening has its own pictures: coach.js)
    const target = on || this.targetFor(id); if (!target) return false;
    this.hintId = id; this.show(id, target);
    if (!this.app.training) { const s = this.stats(id); s.hints = (s.hints || 0) + 1; this.game.saveMeta(); }
    if (!on) this.words(`<b>${GESTURE[id]?.words || ''}</b>`); // (on a foe of the caller's choice: the picture alone, no sign over the fight)
    log('hint', { id });
    return true;
  }

  // ---------- events from the battle ----------
  strokeStart() { this.giftT = 0; if (this.hintId) { this.clearGhost(); this.words(null); this.hintId = null; } }
  cast(id) {
    if (!SPELLS[id]) return;
    const s = this.stats(id), helped = !!this.ghost;
    if (helped) s.prompted++; else s.unprompted++;
    this.game.saveMeta();
    this.fails = 0; this.idleT = 0; this.lastCastT = this.battle?.t || 0;
    log('cast', { id, helped });
    if (this.hintId) { this.clear(); }
  }
  // a stroke that cast nothing
  fizzle(stroke, reason) {
    const b = this.battle; if (!b) return;
    if (this.app.firstFight) return; // nothing to draw in the opening: no words about a shape
    this.fails++;
    log('fizzle', { reason: reason || null });
    if (reason && stroke?.length) {
      const p = stroke[stroke.length - 1];
      const el = document.createElement('div'); el.className = 'near-miss'; el.textContent = reason;
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      document.body.appendChild(el); setTimeout(() => el.remove(), 1400);
    }
    // two misses in a row: show the shape they were most likely after
    if (this.fails >= 2) { const id = this.guess(reason); if (id) { this.fails = 0; this.hint(id); } }
  }
  // a foe was picked up and let go without a throw. tap: the button went down and up at once. After two of those the
  // picture shows the whole thing: hold, and throw
  noThrow(tap) {
    log('no_throw', { tap });
    if (tap && this.app.firstFight) return this.app.tapped();
    if (tap && !this.app.training && (this.taps = (this.taps || 0) + 1) >= 2 && !this.known('grasp')) { this.taps = 0; this.hint('grasp'); }
  }
  // the gift a struggling player most likely wants. Only gifts this fight allows: in a practice yard only that yard's
  // gift, so the Leech yard can never ask for HOLD (December 19 playtest: "it asks for a gesture whose spell I don't have")
  guess(reason) {
    const yard = this.app.training?.spell;
    const owned = (id) => this.usable(id) && this.battle?.canUse(id);
    if (yard && this.app.training.T?.steps) return null; // (it says the next step by itself: practice.js)
    if (yard && !this.app.training.T?.needs) return owned(yard) ? yard : null;
    const byReason = { 'HOLD IT FIRST': 'grasp', 'CLOSE THE LOOP': 'vortex', 'ONE MORE TURN': 'puppet', 'STRAIGHT DOWN': 'ground', 'STRAIGHT UP': 'leech', 'FASTER': null, 'LONGER': null };
    const want = byReason[reason];
    if (want && owned(want)) return want;
    return TEACH_ORDER.find(id => owned(id) && !this.known(id) && this.mayHint(id)) || null;
  }

  // ---------- every frame of a fight ----------
  update(dt) {
    const b = this.battle; if (!b || b.result) { if (this.ghost) this.clear(); return; }
    // keep the path on its foe (pick another if that one is gone)
    if (this.ghost) {
      let t = this.ghost.target;
      if (!t || !t.spot && (t.dead || t.grabbed || !b.enemies.includes(t))) { t = this.ghost.target = this.targetFor(this.ghost.id); }
      if (!t) this.ghost.el.style.opacity = 0;
      else {
        const G = GESTURE[this.ghost.id], el = this.ghost.el, w = el.offsetWidth || 171, h = el.offsetHeight || 133;
        const p = worldToScreen(t.center);
        el.style.opacity = 1;
        el.style.transform = `translate(${p.x - G.anchor[0] / 90 * w}px, ${p.y - G.anchor[1] / 70 * h}px)`;
      }
    }
    // the yards, the story and the first fight's early beats run their own teaching
    if (this.app.intro || this.app.giant || this.app.training || this.app.firstFight) return;
    // a gift owned but never cast: the first time a fitting foe is close, its path for a few seconds, once ever and one gift a fight
    if (this.giftT > 0 && (this.giftT -= dt) <= 0 && this.hintId) this.clear();
    if (!this.giftNow && !this.hintId && !this.app.heavyHelp && !this.game.meta.skipLessons) {
      const id = !this.skilled() && TEACH_ORDER.find(k => (this.game.run.spells[k] || 0) > 0 && !this.everCast(k) && !this.stats(k).shown && b.canUse(k));
      const t = id && this.targetFor(id);
      if (t && flat(t.pos, b.host.pos) < 9 && this.hint(id, t)) { this.giftNow = this.stats(id).shown = true; this.giftT = GIFT_SECS; this.game.saveMeta(); }
    }
    // struggling quietly: 5 seconds while the town still opens, 8 after with foes near and nothing cast → the path for a gesture not yet known
    const near = b.enemies.some(e => !e.dead && !(e.ally > 0) && flat(e.pos, b.host.pos) < 9);
    if (near && !b.grab && !this.app.training) this.idleT += dt; else this.idleT = 0;
    if (this.idleT > (this.game.run?.slow ? 5 : 8) && !this.hintId) { this.idleT = 0; const id = this.guess(null); if (id) this.hint(id); }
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
