// PARAXITICAL — the guiding light: the mouse rests on a gift in the row at the bottom of a fight, and a small gold light above it
// draws the move that casts it, again and again (docs/game-design.md, "The guiding light"). For players who forgot.
// The fight goes on as it was. Nothing here takes the mouse: the row lets every press and stroke through (css/battle.css),
// so the light only looks at where the mouse is, and it is gone for as long as the button is down.
import { GESTURE, log } from './teach.js';

const GOLD = '#f0c860', PALE = '#ffe9a8', NS = 'http://www.w3.org/2000/svg';
const REST = 0.1;      // seconds on an icon before the light comes, so a mouse that only passes over the row lights nothing
const SIZE = 1.9;      // px for one unit of the moves' 90x70 box (at zoom 1)
const PRESS = 0.4;     // for the moves that hold a foe: the button goes down first
const STAY = 0.55, FADE = 0.3; // the finished shape stays a moment, then fades before the next round

export class MoveLight {
  constructor(app) { this.app = app; this.id = null; this.over = null; this.overT = 0; }

  // the gift whose icon the mouse is on
  under() {
    const { mouse: m, battle: b } = this.app;
    if (!m || m.y < innerHeight * 0.7 || this.app.state !== 'battle' || !b || b.result || b.entrance || b.turning || b.harvest || this.app.held || this.app.intro) return null;
    if (b.pointer.down || b.grab) return null; // drawing, throwing or holding
    const bar = document.querySelector('#hud:not(.staged):not(.gathering):not(.scene) .spellbar');
    if (!bar || getComputedStyle(bar).visibility === 'hidden') return null;
    for (const el of bar.children) {
      const r = el.firstChild.getBoundingClientRect(); // (the diamond, corner to corner; 0 wide while the icon is hidden)
      if (r.width && m.x >= r.left && m.x <= r.right && m.y >= r.top && m.y <= el.getBoundingClientRect().bottom) return el.id.slice(3);
    }
    return null;
  }

  update(dt) {
    const id = this.under();
    if (id !== this.over) { this.over = id; this.overT = 0; }
    this.overT += dt;
    if (this.id && this.id !== id) this.clear();
    if (id && !this.id && this.overT >= REST && GESTURE[id]) this.show(id);
    if (!this.id) return;
    if (!this.icon.isConnected) { this.icon = document.getElementById('sp-' + id); this.icon.classList.add('lit'); } // (the row was made again)
    this.t += dt; this.place(); this.draw();
  }

  show(id) {
    const G = GESTURE[id], el = this.el = document.createElement('div'); el.className = 'move-light';
    const line = (w, c, o, cls) => `<path class="${cls}" d="${G.d}" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}"/>`;
    el.innerHTML = `<svg viewBox="0 0 90 70">${G.taps ? '<circle class="ml-tap"/><circle class="ml-tap"/>' : `${line(1.6, GOLD, 0.55, 'ml-way')}<g class="ml-ink">${line(7, GOLD, 0.22, '')}${line(2.8, PALE, 0.95, '')}</g>`}
      ${G.hold ? '<circle class="ml-hold" r="9"/>' : ''}<g class="ml-head"><circle r="9" fill="${GOLD}" opacity="0.22"/><circle r="5.5" fill="${GOLD}" opacity="0.45"/><circle r="2.6" fill="#fff"/></g></svg><b>${G.words}</b>`;
    document.body.appendChild(el); document.body.classList.add('lighting');
    this.svg = el.firstChild; this.head = el.querySelector('.ml-head'); this.hold = el.querySelector('.ml-hold'); this.taps = [...el.querySelectorAll('.ml-tap')];
    this.ink = [...el.querySelectorAll('.ml-ink path')];
    this.path = document.createElementNS(NS, 'path'); this.path.setAttribute('d', G.d); this.len = this.path.getTotalLength();
    for (const p of this.ink) p.style.strokeDasharray = `0 ${this.len + 9}`;
    this.icon = document.getElementById('sp-' + id); this.icon.classList.add('lit');
    this.id = id; this.t = 0; log('move_light', { id });
  }

  clear() {
    this.el?.remove(); this.icon?.classList.remove('lit'); document.body.classList.remove('lighting');
    this.el = this.icon = this.id = null;
  }

  // right above its icon, never outside the screen
  place() {
    const r = this.icon.firstChild.getBoundingClientRect(), z = this.app.ui.zoom || 1, w = 90 * SIZE * z, k = `${r.left}|${r.top}|${z}`;
    if (k === this.at) { if (this.el.style.width) return; } this.at = k;
    this.el.style.width = w + 'px'; this.el.style.fontSize = 19 * z + 'px';
    this.el.style.left = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, r.left + r.width / 2)) + 'px';
    this.el.style.top = r.top - 8 * z + 'px';
  }

  draw() {
    const G = GESTURE[this.id], pre = G.hold ? PRESS : 0, round = pre + G.dur + STAY + FADE, t = this.t % round;
    const out = Math.min(1, (round - t) / FADE), put = (x, y, s) => this.head.setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
    this.svg.style.opacity = Math.min(1, this.t / 0.15);
    if (G.taps) { // a ring runs out of every click
      const beat = G.dur / G.taps, k = (this.t % beat) / beat; put(...G.anchor, k < 0.3 ? 0.75 : 1.1);
      this.taps.forEach((c, i) => { const u = (k + i) / 2; c.setAttribute('cx', G.anchor[0]); c.setAttribute('cy', G.anchor[1]); c.setAttribute('r', 5 + u * 20); c.setAttribute('opacity', 1 - u); });
      return;
    }
    const u = Math.max(0, Math.min(1, (t - pre) / G.dur)), at = this.path.getPointAtLength(this.len * u);
    for (const p of this.ink) { p.style.strokeDasharray = u > 0 ? `${this.len * u} ${this.len + 9}` : `0 ${this.len + 9}`; p.style.opacity = u > 0 ? out : 0; }
    this.head.style.opacity = out;
    const down = t < pre + G.dur; // the button: down until the move is done
    put(at.x, at.y, G.hold ? (down ? 0.85 : 1.25) : 1);
    if (this.hold) { // the ring closes while the button goes down, and stays with the foe that is held
      const press = Math.min(1, t / pre);
      this.hold.setAttribute('transform', `translate(${at.x} ${at.y}) rotate(-90) scale(${down ? 1 : 1 + (t - pre - G.dur) * 1.2})`);
      this.hold.style.strokeDasharray = `${56.6 * press} 60`; this.hold.style.opacity = down ? 1 : Math.max(0, 1 - (t - pre - G.dur) * 2.5);
    }
  }
}
