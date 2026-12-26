// PARAXITICAL — small helpers every UI file shares: $ and esc, key letters, the town's default layout and signs,
// the Tower drawing, gesture diagrams.


export const $ = (s, el = document) => el.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// the game's logo, small, for a corner of the screen (the big one, assets/ui/logo.webp, is on the title and while loading)
export const BRAND = '<img class="brand-img" src="assets/ui/logo-small.webp" alt="PARAXITICAL">';
// "tap to go on", drawn rather than written: a hand pressing, with a ring
export const TAP = `<svg class="tap" viewBox="0 0 60 60" aria-hidden="true"><circle cx="24" cy="16" r="8" fill="none" stroke="#9dffb0" stroke-width="3"><animate attributeName="r" values="4;14;4" dur="1.1s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0;1" dur="1.1s" repeatCount="indefinite"/></circle><g><path d="M20 16 V40 L15 35 Q11 32 9 36 L20 52 H42 L46 34 Q46 29 41 29 H38 V27 Q38 23 34 23 H32 V22 Q32 18 28 18 H27 V16 Q27 12 23.5 12 Q20 12 20 16 Z" fill="#e8e2cc" stroke="#111" stroke-width="2" stroke-linejoin="round"/><animateTransform attributeName="transform" type="translate" values="0 0;0 4;0 0" dur="1.1s" repeatCount="indefinite"/></g></svg>`;
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
// a number that runs from one value to another
export function countTo(el, from, to, ms = 500) { const t0 = performance.now(), go = () => { const k = Math.min(1, (performance.now() - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) el.countRaf = requestAnimationFrame(go); }; cancelAnimationFrame(el.countRaf); go(); }
// the picture of a piece of gear: a photograph of the very model the body wears (tools/menu-art makes them)
export const gearPic = (id) => `<img class="gear-pic" src="assets/ui/gear/${id}.webp" alt="" draggable="false">`;
// fetched once, when the browser has nothing better to do, so that no shop opens with empty hooks
let fetched = false;
export function fetchPics(ids) { if (fetched) return; fetched = true; (window.requestIdleCallback || setTimeout)(() => { for (const f of [...ids.map(id => 'gear/' + id), 'tex/wood', 'tex/beam', 'tex/vellum', 'tex/hide', 'tex/stone']) new Image().src = `assets/ui/${f}.webp`; }); }


// The Tower on the town painting: a dark spire in the mist behind the smithy. Lit windows when open, chains when shut.
// the built-in layout for assets/bg/hamlet.png; the same numbers live in assets/town/hamlet-layout.json
export const DEFAULT_TOWN = {
  image: 'assets/bg/hamlet.png', width: 1672, height: 941,
  spots: {
    leave: { rect: [0, 55, 14, 25], label: [7, 54] }, missions: { rect: [13.5, 41, 16.5, 34], label: [21.5, 40] },
    worm: { rect: [31, 12, 19, 50], label: [40, 24] }, weaponsmith: { rect: [49, 38, 13.5, 35], label: [55.5, 37] },
    armourer: { rect: [62.5, 38, 10.5, 35], label: [67.5, 47] }, advisors: { rect: [73, 42, 11, 33], label: [78.5, 41] },
    ledger: { rect: [84.5, 2, 15.5, 46], label: [91.5, 22] }, apothecary: { rect: [84.5, 48, 15.5, 27], label: [92, 52] },
  },
  tower: { rect: [17.5, 7, 11, 30], label: [23, 2.5], drawn: true },
  signs: { weaponsmith: [54.5, 46], armourer: [70.5, 52], apothecary: [96, 60] },
};
// hanging shop signs, for a painting that doesn't show which seller is which
export const SHOP_SIGN = {
  weaponsmith: '<path d="M14 40 L40 14 M40 40 L14 14" stroke="#d6d4cc" stroke-width="4" stroke-linecap="round"/><path d="M12 36 L18 42 M36 42 L42 36" stroke="#b89a52" stroke-width="4" stroke-linecap="round"/>',
  armourer: '<path d="M15 34 C15 18 39 18 39 34 L39 42 L15 42 Z" fill="#a9a59a" stroke="#2a1a14" stroke-width="2"/><rect x="15" y="29" width="24" height="4" fill="#2a1a14"/><rect x="25.5" y="29" width="3" height="13" fill="#b89a52"/>',
  apothecary: '<path d="M22 12 H32 V22 L40 38 C42 43 38 45 34 45 H20 C16 45 12 43 14 38 L22 22 Z" fill="#2c5a3a" stroke="#2a1a14" stroke-width="2"/><path d="M16 36 H38 L40 40 C41 43 38 44 34 44 H20 C16 44 13 43 14 40 Z" fill="#7dff8f" opacity="0.8"/><rect x="21" y="9" width="12" height="4" fill="#6b4a2a"/>',
};
// open the game with ?townspots to see every clickable place outlined, and the pointer's position in % (for lining up a new painting)
export const SPOTS_DEBUG = typeof location !== 'undefined' && /[?&]townspots/.test(location.search);

export function towerArt(open) {
  const win = (x, y) => `<rect x="${x}" y="${y}" width="6" height="11" rx="3" fill="${open ? '#ff5a2a' : '#1a1414'}" ${open ? 'filter="url(#twGlow)"' : ''}/>`;
  const rows = [52, 82, 112, 142, 172, 202, 232];
  return `<svg viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="twFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="twMask"><rect width="100" height="300" fill="url(#twFade)"/></mask>
      <filter id="twGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g mask="url(#twMask)">
      <path d="M50 0 L64 34 H36 Z" fill="#2a262a" stroke="#0c0a0c" stroke-width="2"/>
      <path d="M30 34 H70 V42 H66 V38 H60 V42 H54 V38 H46 V42 H40 V38 H34 V42 H30 Z" fill="#3a3438" stroke="#0c0a0c" stroke-width="1.5"/>
      <path d="M32 42 H68 L74 300 H26 Z" fill="#3a3438" stroke="#0c0a0c" stroke-width="2"/>
      <path d="M40 60 H46 M56 90 H62 M38 120 H44 M58 150 H64 M42 180 H48 M54 210 H60 M40 250 H46" stroke="#252024" stroke-width="2"/>
      ${rows.map((y, i) => win(i % 2 ? 54 : 40, y)).join('')}
      <path d="M62 60 L72 64 L70 100 L64 96 Z" fill="#8e1b1b" stroke="#0c0a0c" stroke-width="1"/>
      ${open ? '' : `<path d="M24 90 L76 150 M76 90 L24 150 M24 170 L76 230 M76 170 L24 230" stroke="#6a6a6a" stroke-width="4" stroke-dasharray="6 3"/>`}
    </g></svg>`;
}
// little animated gesture diagrams for the tutorial hints
// little animated gesture diagrams: the trail draws itself and, in demo mode, a cursor performs it over the enemy
export function gestureSVG(kind, demo = false) {
  const g = '#9dffb0';
  const G = {
    grasp: { d: 'M45 38 L45 10 L45 56', dur: 2.2, hold: true },
    hurl: { d: 'M22 48 Q40 10 82 20', dur: 1.4, hold: true },
    ground: { d: 'M45 4 L45 58', dur: 1.0 },
    vortex: { d: 'M67 35 A22 22 0 1 1 66.9 34.2', dur: 1.6 },
    rend: { d: 'M45 36 L26 36 L64 36 L26 36 L64 36 L45 36', dur: 1.6, hold: true },
    sever: { d: 'M8 60 L82 10', dur: 0.9 },
    leech: { d: 'M45 62 L45 6', dur: 1.0 },
    smite: { d: 'M18 12 L72 12 L18 58 L72 58', dur: 1.4 },
    boil: { d: 'M45 36 L45.1 36', dur: 1.5, taps: 5 },
    puppet: { d: 'M45 35 m0 0 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0 a15 15 0 0 1 30 0', dur: 2.0 },
  }[kind];
  if (!G) return '<svg viewBox="0 0 90 70"></svg>';
  const len = 260, rep = 'repeatCount="indefinite"';
  const trail = G.taps ? '' : `<path d="${G.d}" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" values="${len};0;0" keyTimes="0;0.75;1" dur="${G.dur}s" ${rep}/></path>`;
  const tail = kind === 'leech' ? `<path d="M38 16 L45 6 L52 16" stroke="${g}" stroke-width="3" fill="none"/>` : kind === 'ground' ? `<path d="M38 50 L45 60 L52 50" stroke="${g}" stroke-width="3" fill="none"/>` : kind === 'hurl' ? `<path d="M74 14 L84 20 L74 27" stroke="${g}" stroke-width="3" fill="none"/>` : '';
  if (!demo) return `<svg viewBox="0 0 90 70">${trail}${tail}</svg>`;
  // the cursor: a white arrow; a green ring under it means the button is held down
  const ring = G.taps
    ? `<circle r="7" fill="none" stroke="${g}" stroke-width="2.5"><animate attributeName="r" values="3;10;3" dur="${G.dur / G.taps}s" ${rep}/><animate attributeName="opacity" values="1;0;1" dur="${G.dur / G.taps}s" ${rep}/></circle>`
    : G.hold ? `<circle r="6" fill="${g}" opacity=".45"><animate attributeName="r" values="4;8;4" dur="0.6s" ${rep}/></circle>` : `<circle r="4" fill="${g}" opacity=".6"/>`;
  const cursor = `<g>${ring}<path d="M0 0 L0 15 L4 11 L7 18 L10 16.5 L7 10 L12 10 Z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>
    <animateMotion path="${G.d}" dur="${G.dur}s" ${rep} keyPoints="0;1;1" keyTimes="0;0.75;1" calcMode="linear"/></g>`;
  return `<svg viewBox="0 0 90 70">${trail}${tail}${cursor}</svg>`;
}
