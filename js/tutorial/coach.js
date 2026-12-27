// PARAXITICAL — the opening's pictures: a computer mouse that shows what the hand does, drawn right on the foe it is about,
// and the arrow that says YOU over the player's worm or body (docs/game-design.md, "The opening").
// One picture and at most one word at a time: HOLD (the button goes down and stays down), then THROW! (the way to a second
// foe, and where to let go), and DRAW! (a line down over a foe). Nobody has to read them.
import { worldToScreen } from '../engine/render.js';

const GOLD = '#f0c860', GREEN = '#9dffb0', BONE = '#f2ecd8';
export const MOUSE = `<rect x="-19" y="-29" width="38" height="58" rx="19" fill="#10160f" stroke="${BONE}" stroke-width="3.4"/>
  <path class="cm-l" d="M-1.6 -27 V-6 H-17 V-10 A17 17 0 0 1 -1.6 -27 Z" fill="${GREEN}"/><path d="M0 -29 V-5 M-19 -5 H19" stroke="${BONE}" stroke-width="2.6"/>`;
const HAND = `<path d="M-15 2 V-22 a4.6 4.6 0 0 1 9.2 0 V-6 a4.4 4.4 0 0 1 8.8 0 a4.4 4.4 0 0 1 8.6 1 a4.2 4.2 0 0 1 8.2 1.4 V8 c0 13 -6 20 -17 20 c-9 0 -13 -4 -17 -12 L-24 6 c-3 -6 4 -9 9 -4 Z" fill="${BONE}" stroke="#111" stroke-width="2.4" stroke-linejoin="round"/>`;
const MAN = `<path d="M0 -26 a8 8 0 1 1 0.1 0 M-10 -6 L10 -6 L8 16 L12 34 L4 34 L0 20 L-4 34 L-12 34 L-8 16 Z" fill="${GOLD}" stroke="#111" stroke-width="2"/>`;

export class Coach {
  constructor() { this.el = null; this.kind = null; this.t = 0; }
  // kind: 'hold' (on foe), 'throw' (from the held foe to `to`) or 'draw' (a line down over the foe)
  show(kind, foe, to = null) {
    if (this.kind !== kind) {
      this.clear(); this.kind = kind; this.t = 0;
      const el = this.el = document.createElement('div'); el.className = 'coach-pic k-' + kind;
      el.innerHTML = kind === 'hold'
        ? `<svg><g class="cp-at"><circle class="cp-ring" r="70"/><circle class="cp-fill" r="70" pathLength="100"/><g class="cp-mouse">${MOUSE}<g class="cp-hand" transform="translate(4 34)">${HAND}</g></g></g></svg><b>HOLD</b>`
        : kind === 'draw' ? `<svg><path class="cp-back"/><path class="cp-way"/><path class="cp-tip"/><path class="cp-line"/><g class="cp-mouse">${MOUSE}<g class="cp-hand" transform="translate(4 34)">${HAND}</g></g></svg><b>DRAW!</b>`
        : `<svg><path class="cp-back"/><path class="cp-way"/><g class="cp-goal"><circle r="58"/><circle r="30"/></g><g class="cp-man">${MAN}</g><g class="cp-mouse">${MOUSE}<g class="cp-hand" transform="translate(4 34)">${HAND}</g><path class="cp-pop" d="M-32 -34 L-42 -44 M0 -42 V-56 M32 -34 L42 -44" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/></g></svg><b>THROW!</b>`;
      document.body.appendChild(el);
    }
    this.foe = foe; this.to = to;
  }
  // the player clicked and let go at once: the picture shakes, and shows again how the button STAYS down
  again() { if (!this.el) return; this.t = 0; this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake'); }
  clear() { this.el?.remove(); this.el = null; this.kind = null; }
  update(dt) {
    const el = this.el; if (!el || !this.foe) return;
    this.t += dt;
    const q = (s) => el.querySelector(s), z = Math.max(0.8, Math.min(innerWidth / 1400, 1.6)), a = worldToScreen(this.foe.center), at = (n, x, y, k = 1, r = 0) => n.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${k * z})`);
    const word = q('b');
    if (this.kind === 'hold') { // press, and stay pressed: the ring fills while the button is down
      const T = 2.4, k = (this.t % T) / T, down = k > 0.18 && k < 0.92, press = down ? 0.9 : 1;
      at(q('.cp-at'), a.x, a.y);
      q('.cp-mouse').setAttribute('transform', `translate(112 ${down ? 6 : 0}) scale(${1.35 * press})`);
      q('.cp-hand').style.opacity = 1; el.classList.toggle('down', down);
      q('.cp-fill').style.strokeDashoffset = 100 - 100 * Math.max(0, Math.min(1, (k - 0.18) / 0.55));
      word.style.left = a.x + 30 * z + 'px'; word.style.top = a.y + 178 * z + 'px'; // (under the foe: the space above belongs to YOU)
      return;
    }
    if (this.kind === 'draw') { // the button goes down over the foe's head, and the hand pulls a line straight down through it
      const T = 1.9, k = (this.t % T) / T, u = Math.max(0, Math.min(1, (k - 0.2) / 0.4)), down = k > 0.12 && k < 0.7, top = a.y - 190 * z, end = a.y + 70 * z, y = top + (end - top) * u * u * (3 - 2 * u), d = `M${a.x} ${top} V${end}`;
      q('.cp-back').setAttribute('d', d); q('.cp-way').setAttribute('d', d); q('.cp-tip').setAttribute('d', `M${a.x - 26 * z} ${end - 22 * z} L${a.x} ${end + 6 * z} L${a.x + 26 * z} ${end - 22 * z}`);
      q('.cp-line').setAttribute('d', `M${a.x} ${top} V${Math.max(top + 0.1, y)}`); q('.cp-line').style.opacity = down ? 1 : 0;
      at(q('.cp-mouse'), a.x + 34 * z, y + 30 * z, down ? 1.1 : 1.2); el.classList.toggle('down', down);
      word.style.left = a.x + 'px'; word.style.top = a.y + 178 * z + 'px';
      return;
    }
    // throw: the mouse runs along the way with its button down, lets go, and the little man flies on into the other foe
    const b = this.to ? worldToScreen(this.to.center) : { x: a.x + 320, y: a.y }, mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 90 * z;
    const P = (u) => ({ x: (1 - u) ** 2 * a.x + 2 * u * (1 - u) * mx + u * u * b.x, y: (1 - u) ** 2 * a.y + 2 * u * (1 - u) * my + u * u * b.y });
    const d = `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`; q('.cp-back').setAttribute('d', d); q('.cp-way').setAttribute('d', d);
    const T = 1.5, k = (this.t % T) / T, hand = Math.min(0.5, k * 1.1), off = k > 0.46, man = off ? Math.min(1, 0.5 + (k - 0.46) * 1.5) : hand;
    const h = P(hand), m = P(man);
    at(q('.cp-mouse'), h.x + 34 * z, h.y + 30 * z, 1); at(q('.cp-man'), m.x, m.y, 0.9, off ? (k - 0.46) * 900 : 0); q('.cp-man').style.opacity = k > 0.85 ? 0 : 0.95;
    at(q('.cp-goal'), b.x, b.y); el.classList.toggle('down', !off); q('.cp-pop').style.opacity = off && k < 0.7 ? 1 : 0;
    word.style.left = mx + 'px'; word.style.top = Math.max(b.y, a.y) + 178 * z + 'px';
  }
}

// ---------- YOU ----------
// a green arrow with the word over the worm, then over the body it sits in: the player never has to look for themselves
export function youMark(app) {
  const r = app.game.run, b = app.battle, C = app.crawl, S = app.giant;
  let p = null, host = null;
  if (r?.tutorial && !app.held) {
    if (app.state === 'crawl' && C?.phase === 'born') p = C.you || null; // (over the tear it falls in, then over the worm that lies there)
    else if (app.state === 'crawl' && C && !C.old) p = C.phase === 'free' || C.phase === 'leap' && !C.into ? C.worm.pos.clone().setY(1.0) : null;
    else if (app.state === 'crawl' && C) p = C.phase === 'free' && !C.locked ? C.worm.pos.clone().setY(1.0) : null;
    else if (app.state === 'battle' && b && !b.result && !(b.host.fall > 0.3)) { host = b.host; p = host.pos.clone(); p.y += 2.75 * host.scale; }
    else if (S?.worm && S.worm.eaten < 1.5) p = S.worm.pos.clone().setY(1.0); // out of its broken body (giant.js)
  }
  litBody(app, host);
  let el = app.youEl;
  if (!p) { el?.remove(); app.youEl = null; return; }
  if (!el || !el.isConnected) { el = app.youEl = document.createElement('div'); el.className = 'you-mark'; el.innerHTML = '<b>YOU</b><i></i>'; document.body.appendChild(el); }
  const s = worldToScreen(p); el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
}
// the body the player sits in: a soft green edge all over it, no light around it (December 25, Omer), and a worm on its neck big enough to see
function litBody(app, host) {
  if (app.youLit && app.youLit !== host) glowOf(app.youLit, 0);
  app.youLit = host; if (!host) return;
  glowOf(host, 0.12 + Math.sin(performance.now() / 420) * 0.03);
  const B = host.body, tail = B.wormTail;
  if (!host.youWorm) { host.youWorm = true; if (tail && tail !== B.torso && tail !== B.head) tail.scale.multiplyScalar(1.7); }
}
export function glowOf(a, k) { for (const m of a.body.mats || []) { const u = m.userData.u; if (u?.uGlow) u.uGlow.value = k; } }
export const youGone = (app) => { app.youEl?.remove(); app.youEl = null; litBody(app, null); };
