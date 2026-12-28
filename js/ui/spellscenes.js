// PARAXITICAL — tiny looping scenes of each spell at work on foes, for the Cathedral (shown on hover / pick).
// Plain SVG + SMIL so they cost nothing to run. Ground is at y=100 in a 240x120 box; the host stands at the left.

const D = 3; // seconds per loop
const R = 'repeatCount="indefinite"';
const G = '#9dffb0', RED = '#d0202a', INK = '#7a5a46';

// a foe silhouette with its feet at (0,0)
const foeBody = (fill = INK) => `<circle cx="0" cy="-33" r="6.5" fill="${fill}"/><path d="M-9 -24 Q0 -29 9 -24 L8 -8 L6 0 H2 L0 -9 L-2 0 H-6 L-8 -8 Z" fill="${fill}"/>`;
const host = `<g transform="translate(28 100)"><circle cx="0" cy="-36" r="7" fill="#5a6a5a"/><path d="M-10 -27 Q0 -32 10 -27 L9 -8 L7 0 H2 L0 -9 L-2 0 H-7 L-9 -8 Z" fill="#5a6a5a"/><circle cx="2" cy="-37" r="1.8" fill="${G}"/><path d="M8 -24 L26 -34" stroke="#bbb" stroke-width="2.5"/></g>`;
const ground = `<rect x="0" y="100" width="240" height="20" fill="#1a1410"/><path d="M0 100 H240" stroke="#3a2e22" stroke-width="2"/>`;
// translate animation through key positions [t, x, y]
const move = (keys) => `<animateTransform attributeName="transform" type="translate" values="${keys.map(k => k[1] + ' ' + k[2]).join(';')}" keyTimes="${keys.map(k => k[0]).join(';')}" dur="${D}s" ${R}/>`;
const fade = (keys) => `<animate attributeName="opacity" values="${keys.map(k => k[1]).join(';')}" keyTimes="${keys.map(k => k[0]).join(';')}" dur="${D}s" ${R}/>`;
const spin = (keys, cx = 0, cy = -20) => `<animateTransform attributeName="transform" type="rotate" additive="sum" values="${keys.map(k => k[1] + ' ' + cx + ' ' + cy).join(';')}" keyTimes="${keys.map(k => k[0]).join(';')}" dur="${D}s" ${R}/>`;
const foe = (keys, inner = "", fill) => `<g>${foeBody(fill)}${move(keys)}${inner}</g>`; // move first: later animations add on top
const still = (x) => [[0, x, 100], [1, x, 100]];
const splat = (x, y, t) => `<g transform="translate(${x} ${y})">${[[-8, -6], [7, -9], [0, -12], [-4, 3], [9, 2]].map(([dx, dy]) => `<circle r="2.4" fill="${RED}" opacity="0"><animate attributeName="cx" values="0;0;${dx}" keyTimes="0;${t};1" dur="${D}s" ${R}/><animate attributeName="cy" values="0;0;${dy}" keyTimes="0;${t};1" dur="${D}s" ${R}/><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;${t};${Math.min(0.99, t + 0.05)};1" dur="${D}s" ${R}/></circle>`).join('')}</g>`;
const tendril = (x2, y2keys) => `<path stroke="${G}" stroke-width="2.5" fill="none" opacity=".9"><animate attributeName="d" values="${y2keys.map(([, x, y]) => `M36 66 Q${(36 + x) / 2} ${Math.min(66, y) - 18} ${x} ${y}`).join(';')}" keyTimes="${y2keys.map(k => k[0]).join(';')}" dur="${D}s" ${R}/>${fade(y2keys.map(k => [k[0], k[3] ?? 1]))}</path>`;

const SCENES = {
  grasp: () => `${foe([[0, 110, 100], [0.15, 110, 55], [0.3, 100, 50], [0.5, 192, 78], [0.6, 205, 100], [1, 205, 100]], spin([[0, 0], [0.3, -20], [0.5, 200], [0.6, 260], [1, 260]]))}
    ${foe([[0, 200, 100], [0.48, 200, 100], [0.6, 222, 100], [1, 222, 100]], spin([[0, 0], [0.48, 0], [0.6, 90], [1, 90]]))}
    ${splat(200, 78, 0.5)}
    ${tendril(110, [[0, 110, 70, 1], [0.15, 110, 25, 1], [0.3, 100, 20, 1], [0.31, 100, 20, 0], [1, 100, 20, 0]])}`,
  ground: () => `${foe([[0, 150, 100], [0.3, 150, 100], [0.4, 150, 100], [0.9, 150, 100], [1, 150, 100]], `<animateTransform attributeName="transform" type="scale" additive="sum" values="1 1;1 1;1.4 0.45;1.4 0.45;1 1" keyTimes="0;0.3;0.4;0.9;1" dur="${D}s" ${R}/>`)}
    <path d="M150 20 V60" stroke="${G}" stroke-width="4" stroke-linecap="round"><animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.25;0.4;1" dur="${D}s" ${R}/></path>
    <ellipse cx="150" cy="100" rx="4" ry="2" fill="none" stroke="${G}" stroke-width="2"><animate attributeName="rx" values="4;4;40;40" keyTimes="0;0.38;0.6;1" dur="${D}s" ${R}/><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.38;0.4;0.7" dur="${D}s" ${R}/></ellipse>
    ${[130, 145, 160, 172].map((x, i) => `<path d="M${x} 100 l4 -14 l4 14 z" fill="#ddd2b8" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.42;0.46;0.85;0.95" dur="${D}s" ${R}/></path>`).join('')}`,
  vortex: () => `<g transform="translate(160 72)"><g><circle r="30" fill="none" stroke="${G}" stroke-width="3" stroke-dasharray="20 10"/><circle r="18" fill="none" stroke="${G}" stroke-width="2" stroke-dasharray="12 8" opacity=".7"/><animateTransform attributeName="transform" type="rotate" values="0;-360" dur="1s" ${R}/></g></g>
    ${foe([[0, 110, 100], [0.6, 152, 80], [0.8, 160, 74], [1, 160, 74]], spin([[0, 0], [0.8, -540], [1, -540]]) + fade([[0, 1], [0.75, 1], [0.85, 0], [1, 0]]))}
    ${foe([[0, 215, 100], [0.6, 168, 80], [0.8, 160, 74], [1, 160, 74]], spin([[0, 0], [0.8, 540], [1, 540]]) + fade([[0, 1], [0.75, 1], [0.85, 0], [1, 0]]))}
    ${splat(160, 74, 0.82)}`,
  rend: () => `<g transform="translate(150 60)"><g>${foeBody()}<animateTransform attributeName="transform" type="translate" values="0 0;-6 0;6 0;-6 0;6 0;0 0;0 0" keyTimes="0;0.1;0.2;0.3;0.4;0.5;1" dur="${D}s" ${R}/>${fade([[0, 1], [0.5, 1], [0.51, 0], [1, 0]])}</g>
      <g opacity="0"><path d="M-9 -24 Q0 -29 1 -26 L1 -8 L-2 0 H-6 L-8 -8 Z" fill="${INK}"/><circle cx="0" cy="-33" r="6.5" fill="${INK}"/><animateTransform attributeName="transform" type="translate" values="0 0;0 0;-30 30" keyTimes="0;0.5;1" dur="${D}s" ${R}/>${fade([[0, 0], [0.5, 0], [0.51, 1], [1, 1]])}</g>
      <g opacity="0"><path d="M1 -26 Q9 -24 9 -24 L8 -8 L6 0 H2 L1 -9 Z" fill="${INK}"/><animateTransform attributeName="transform" type="translate" values="0 0;0 0;32 34" keyTimes="0;0.5;1" dur="${D}s" ${R}/>${fade([[0, 0], [0.5, 0], [0.51, 1], [1, 1]])}</g></g>
    ${splat(150, 42, 0.5)}<path d="M36 66 Q90 30 150 40" stroke="${G}" stroke-width="2.5" fill="none">${fade([[0, 1], [0.5, 1], [0.52, 0], [1, 0]])}</path>`,
  leech: () => `${[150, 190].map((x, i) => `${foe(still(x), `<animateTransform attributeName="transform" type="scale" additive="sum" values="1 1;1 1;0.8 0.75;0.8 0.75" keyTimes="0;0.2;0.7;1" dur="${D}s" ${R}/>`, '#3a2420')}
      <path d="M${x} 70 Q${(x + 30) / 2} ${40 - i * 10} 30 66" stroke="${RED}" stroke-width="3" fill="none" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" values="0;-24" dur="0.4s" ${R}/>${fade([[0, 0], [0.2, 0], [0.25, 1], [0.7, 1], [0.75, 0], [1, 0]])}</path>`).join('')}
    <text x="34" y="40" fill="${G}" font-size="16" font-family="serif" opacity="0">+♥<animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.5;0.6;0.9" dur="${D}s" ${R}/><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -12" keyTimes="0;0.5;0.9" dur="${D}s" ${R}/></text>`,
  sever: () => `${[120, 160, 200].map(x => `<g transform="translate(${x} 100)"><path d="M-8.5 -14 H8.5 L8 -8 L6 0 H2 L0 -9 L-2 0 H-6 L-8 -8 Z" fill="${INK}"/>
      <g><circle cx="0" cy="-33" r="6.5" fill="${INK}"/><path d="M-9 -24 Q0 -29 9 -24 L8.5 -14 H-8.5 Z" fill="${INK}"/><animateTransform attributeName="transform" type="translate" values="0 0;0 0;14 10" keyTimes="0;0.45;1" dur="${D}s" ${R}/><animateTransform attributeName="transform" type="rotate" additive="sum" values="0;0;60" keyTimes="0;0.45;1" dur="${D}s" ${R}/></g></g>${splat(x, 86, 0.45)}`).join('')}
    <path d="M60 86 H235" stroke="#e8ffe8" stroke-width="3"><animate attributeName="stroke-dasharray" values="0 200;0 200;180 0;180 0" keyTimes="0;0.3;0.42;1" dur="${D}s" ${R}/>${fade([[0, 0], [0.3, 1], [0.6, 1], [0.75, 0], [1, 0]])}</path>`,
  boil: () => `<g transform="translate(150 100)"><g>${foeBody('#a02a20')}<animateTransform attributeName="transform" type="scale" values="1;1.15;1.3;1.5;0.1" keyTimes="0;0.2;0.4;0.55;0.6" dur="${D}s" ${R}/>${fade([[0, 1], [0.58, 1], [0.6, 0], [1, 0]])}</g></g>
    ${[0.08, 0.18, 0.28, 0.38, 0.48].map(t => `<circle cx="150" cy="66" r="10" fill="none" stroke="${G}" stroke-width="2" opacity="0"><animate attributeName="r" values="4;4;16;16" keyTimes="0;${t};${t + 0.08};1" dur="${D}s" ${R}/><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;${t};${t + 0.02};${t + 0.08};1" dur="${D}s" ${R}/></circle>`).join('')}
    ${splat(150, 70, 0.6)}${splat(150, 82, 0.6)}${foe(still(205))}`,
  smite: () => `${[140, 175].map(x => foe([[0, x, 100], [0.4, x, 100], [0.5, x, 100], [1, x, 100]], spin([[0, 0], [0.42, 0], [0.55, 80], [1, 80]]))).join('')}
    <rect x="148" y="0" width="20" height="100" fill="${G}" opacity="0"><animate attributeName="opacity" values="0;0;0.9;0.4;0" keyTimes="0;0.35;0.4;0.5;0.7" dur="${D}s" ${R}/></rect>
    <rect x="155" y="0" width="6" height="100" fill="#e8ffe8" opacity="0"><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.35;0.4;0.55" dur="${D}s" ${R}/></rect>
    <ellipse cx="158" cy="100" rx="10" ry="4" fill="none" stroke="${G}" stroke-width="3" opacity="0"><animate attributeName="rx" values="10;10;50" keyTimes="0;0.4;0.7" dur="${D}s" ${R}/><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.4;0.42;0.75" dur="${D}s" ${R}/></ellipse>`,
  puppet: () => `<g>${foeBody()}<g opacity="0">${foeBody('#2f6a3a')}${fade([[0, 0], [0.25, 0], [0.32, 1], [1, 1]])}</g>${move([[0, 130, 100], [0.35, 130, 100], [0.6, 180, 100], [0.7, 184, 100], [1, 184, 100]])}</g>
    ${[-6, 0, 6].map(dx => `<path stroke="${G}" stroke-width="1.2" opacity="0"><animate attributeName="d" values="M${130 + dx} 0 V60;M${130 + dx} 0 V60;M${180 + dx} 0 V60;M${184 + dx} 0 V60" keyTimes="0;0.35;0.6;1" dur="${D}s" ${R}/>${fade([[0, 0], [0.15, 0], [0.25, 1], [1, 1]])}</path>`).join('')}
    ${foe([[0, 205, 100], [0.62, 205, 100], [0.75, 225, 100], [1, 225, 100]], spin([[0, 0], [0.62, 0], [0.75, 90], [1, 90]]))}${splat(200, 78, 0.65)}`,
  // the body goes to the tip of the V; the two foes beside it go on striking its shadow
  blink: () => `<path d="M186 34 L206 92 L226 34" stroke="${G}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="130" stroke-dashoffset="130"><animate attributeName="stroke-dashoffset" values="130;130;0;0" keyTimes="0;0.08;0.32;1" dur="${D}s" ${R}/>${fade([[0, 1], [0.36, 1], [0.44, 0], [1, 0]])}</path>
    <g transform="translate(92 100)">${foeBody('#5a6a5a')}${fade([[0, 1], [0.35, 1], [0.36, 0], [1, 0]])}</g>
    <g transform="translate(92 100)" opacity="0">${foeBody('#4adf7a')}${fade([[0, 0], [0.35, 0], [0.36, 0.75], [0.88, 0.75], [0.94, 0], [1, 0]])}</g>
    <g transform="translate(206 100)" opacity="0">${foeBody('#5a6a5a')}${fade([[0, 0], [0.35, 0], [0.36, 1], [1, 1]])}</g>
    <rect x="196" y="0" width="20" height="100" fill="${G}" opacity="0"><animate attributeName="opacity" values="0;0;0.7;0;0" keyTimes="0;0.35;0.38;0.55;1" dur="${D}s" ${R}/></rect>
    ${[[62, 6], [122, -6]].map(([x, d]) => foe([[0, x, 100], [0.45, x, 100], [0.5, x + d, 100], [0.56, x, 100], [0.66, x, 100], [0.71, x + d, 100], [0.77, x, 100], [1, x, 100]])).join('')}`,
};

export function spellScene(id, more = '') {
  const s = SCENES[id];
  if (!s) return '';
  return `<svg class="sscene" viewBox="0 0 240 120" aria-hidden="true"><rect width="240" height="120" fill="#1c221e"/>${ground}${id === 'blink' ? '' : host}${s()}${more}</svg>`;
}

// The gift in the real game, filmed (tools/clips/capture.js), going round and round. rollClip starts it once it is on the page;
// where it can't be shown (not found, or the browser won't play by itself) the drawn scene takes its place.
export const spellClip = (id) => `<video class="sscene" data-clip="${id}" width="640" height="320" autoplay loop muted playsinline aria-hidden="true"><source src="assets/clips/${id}.webm" type="video/webm"><source src="assets/clips/${id}.mp4" type="video/mp4"></video>`;
export function rollClip(box, old = null) {
  let v = box?.querySelector('video'); if (!v) return;
  if (old && old.dataset.clip === v.dataset.clip) { v.replaceWith(old); v = old; } // the same gift, drawn again: its film goes on
  const draw = () => { if (v.isConnected) v.outerHTML = spellScene(v.dataset.clip); };
  v.muted = true; v.lastElementChild.onerror = draw;
  v.play()?.catch((e) => { if (e.name === 'NotAllowedError') draw(); });
}

// ---------- the rules as little scenes (picture lessons) ----------
const L = 4; // seconds per lesson loop
const GL_HOUR = '<path d="M-7 -12 H7 M-7 4 H7 M-6 -12 C-6 -5 6 -5 6 -4 C6 -3 -6 -3 -6 4 M6 -12 C6 -5 -6 -5 -6 -4" stroke="#d9bd72" stroke-width="2" fill="none"/>';
const lr = `dur="${L}s" ${R}`;
const lfade = (keys) => `<animate attributeName="opacity" values="${keys.map(k => k[1]).join(';')}" keyTimes="${keys.map(k => k[0]).join(';')}" ${lr}/>`;
const lmove = (keys) => `<animateTransform attributeName="transform" type="translate" values="${keys.map(k => k[1] + ' ' + k[2]).join(';')}" keyTimes="${keys.map(k => k[0]).join(';')}" ${lr}/>`;
const flame = (fill = G) => `<path d="M0 0 C-7 -3 -7 -12 0 -20 C7 -12 7 -3 0 0 Z" fill="${fill}"/><path d="M0 -2 C-3 -4 -3 -8 0 -12 C3 -8 3 -4 0 -2 Z" fill="#e8ffe8"/>`;
const bossHead = (x, fill = '#8a2a20') => `<g transform="translate(${x} 58)"><circle r="16" fill="${fill}"/><path d="M-16 -6 L-22 -22 L-8 -14 M16 -6 L22 -22 L8 -14" stroke="${fill}" stroke-width="4"/><circle cx="-6" cy="-2" r="3" fill="${G}"/><circle cx="6" cy="-2" r="3" fill="${G}"/><path d="M-7 8 H7" stroke="#200" stroke-width="2"/></g>`;
const face = (beard) => `<circle cx="0" cy="-30" r="13" fill="#c9a98a"/><circle cx="-4" cy="-32" r="1.6" fill="#222"/><circle cx="4" cy="-32" r="1.6" fill="#222"/>${beard}`;
// a number that changes over the loop: one text per value, each shown only in its slice of time
const num = (x, y, vals, fill = G, size = 18) => vals.length === 1 ? `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-family="serif" text-anchor="middle">${vals[0][1]}</text>`
  : vals.slice(0, -1).map((v, i) => { const a = v[0], b = vals[i + 1][0], last = i === vals.length - 2; const ks = [0, a, b, 1].map(n => Math.min(1, Math.max(0, n))); const on = last ? [0, 1, 1, 1] : [0, 1, 0, 0];
    return `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-family="serif" text-anchor="middle" opacity="${a === 0 ? 1 : 0}">${v[1]}<animate attributeName="opacity" values="${(a === 0 ? [1, 1, on[2], on[3]] : on).join(';')}" keyTimes="${ks.join(';')}" calcMode="discrete" ${lr}/></text>`; }).join('');

const LESSONS = {
  // floors light up one by one, the pot of fire grows, each floor costs a year; then: cash out (✓) or die (fire gone)
  tower: () => `<g transform="translate(20 6)"><path d="M10 108 V16 L22 2 L34 16 V108 Z" fill="#3a3438" stroke="#0c0a0c" stroke-width="2"/>
      ${[0, 1, 2, 3, 4].map(i => `<rect x="19" y="${92 - i * 18}" width="6" height="10" rx="3" fill="#1a1414"><animate attributeName="fill" values="#1a1414;#1a1414;#ff5a2a;#ff5a2a" keyTimes="0;${0.05 + i * 0.1};${0.08 + i * 0.1};1" calcMode="discrete" ${lr}/></rect>`).join('')}
      <g>${'<path d="M22 -2 l-4 6 h8 z" fill="#9dffb0"/>'}${lmove([[0, 0, 96], [0.5, 0, 6], [1, 0, 6]])}</g></g>
    <g transform="translate(84 70)">${flame()}</g>${num(104, 66, [[0, '0'], [0.1, '30'], [0.2, '70'], [0.3, '120'], [0.4, '180'], [0.5, '250'], [1, '250']], G, 16)}
    <g transform="translate(70 100)">${GL_HOUR}</g>${num(96, 112, [[0, '+0'], [0.1, '+1'], [0.2, '+2'], [0.3, '+3'], [0.4, '+4'], [0.5, '+5'], [1, '+5']], '#d9bd72', 14)}
    <g opacity="0">${lfade([[0, 0], [0.55, 0], [0.6, 1], [1, 1]])}
      <rect x="138" y="14" width="94" height="44" rx="4" fill="#16301e" stroke="${G}"/><g transform="translate(160 48)">${flame()}</g><path d="M176 36 H196 M190 30 L196 36 L190 42" stroke="${G}" stroke-width="3" fill="none"/><text x="214" y="44" fill="${G}" font-size="22" text-anchor="middle">✓</text>
      <rect x="138" y="64" width="94" height="44" rx="4" fill="#301616" stroke="#e06a5a"/><text x="160" y="94" fill="#e06a5a" font-size="22" text-anchor="middle">☠</text><path d="M176 86 H196 M190 80 L196 86 L190 92" stroke="#e06a5a" stroke-width="3" fill="none"/><g transform="translate(214 98)" opacity=".35">${flame('#e06a5a')}</g><path d="M204 76 L224 98 M224 76 L204 98" stroke="#e06a5a" stroke-width="3"/>
    </g>`,
  // kill a foe, its green fire flies to your pile; the pile buys a new body
  essence: () => `${host}
    <g>${foeBody()}${lmove([[0, 120, 100], [1, 120, 100]])}<animateTransform attributeName="transform" type="rotate" additive="sum" values="0 0 -20;0 0 -20;85 0 -20;85 0 -20" keyTimes="0;0.15;0.25;1" ${lr}/></g>
    <g opacity="0">${flame()}${lmove([[0, 120, 86], [0.25, 120, 86], [0.5, 200, 30], [1, 200, 30]])}${lfade([[0, 0], [0.25, 0], [0.3, 1], [0.5, 1], [0.55, 0], [1, 0]])}</g>
    <g transform="translate(200 44)">${flame()}</g>${num(222, 40, [[0, '10'], [0.5, '20'], [1, '20']])}
    <g opacity="0"><rect x="150" y="62" width="44" height="34" rx="3" fill="#3a2e22" stroke="${G}"/><circle cx="172" cy="76" r="7" fill="#c9a98a"/><path d="M164 92 Q172 84 180 92" fill="#c9a98a"/>${lfade([[0, 0], [0.62, 0], [0.7, 1], [1, 1]])}</g>
    <g opacity="0">${flame()}${lmove([[0, 200, 40], [0.6, 200, 40], [0.75, 172, 80], [1, 172, 80]])}${lfade([[0, 0], [0.6, 0], [0.62, 1], [0.75, 1], [0.8, 0], [1, 0]])}</g>`,
  // win fights: the purple bar fills, a boss comes, it gets crossed out — three times
  goal: () => `<rect x="20" y="96" width="200" height="10" rx="2" fill="#1a1020" stroke="#6a4a8a"/>
    <rect x="21" y="97" width="0" height="8" fill="#a07ad0"><animate attributeName="width" values="0;198;0;198;0;198;198" keyTimes="0;0.2;0.33;0.53;0.66;0.86;1" ${lr}/></rect>
    ${[60, 120, 180].map((x, i) => { const t0 = 0.2 + i * 0.33; return `<g opacity="0">${bossHead(x)}${lfade([[0, 0], [t0, 0], [t0 + 0.04, 1], [1, 1]])}</g>
      <path d="M${x - 18} 40 L${x + 18} 76 M${x + 18} 40 L${x - 18} 76" stroke="${RED}" stroke-width="6" stroke-linecap="round" opacity="0">${lfade([[0, 0], [t0 + 0.1, 0], [t0 + 0.13, 1], [1, 1]])}</path>`; }).join('')}`,
  // a young face, the beard grows, then a grave
  aging: () => `<g transform="translate(70 100)">${face("")}<path d="M-14 0 L-10 -16 H10 L14 0 Z" fill="#6a5a4a"/><g transform="translate(0 -22)"><path d="M-11 0 Q0 4 11 0 L8 10 Q0 16 -8 10 Z" fill="#eee"><animateTransform attributeName="transform" type="scale" values="1 0.15;1 0.15;1 1;1 2;1 2" keyTimes="0;0.1;0.35;0.6;1" ${lr}/></path></g>${lfade([[0, 1], [0.7, 1], [0.75, 0], [1, 0]])}</g>
    ${num(70, 30, [[0, '20'], [0.25, '40'], [0.5, '60'], [0.75, '70'], [1, '70']], '#d9bd72')}
    <g opacity="0" transform="translate(160 100)"><path d="M-16 0 V-30 Q-16 -44 0 -44 Q16 -44 16 -30 V0 Z" fill="#5a5a5a"/><path d="M0 -38 V-14 M-8 -30 H8" stroke="#2a2a2a" stroke-width="3"/>${lfade([[0, 0], [0.75, 0], [0.8, 1], [1, 1]])}</g>
    <path d="M100 60 H130 M124 54 L130 60 L124 66" stroke="#d9bd72" stroke-width="3" fill="none" opacity="0">${lfade([[0, 0], [0.7, 0], [0.75, 1], [1, 1]])}</path>`,
  // the worm slips out of an old body, into the well, and up into a young one; the old one drops, some fire comes back
  well: () => { const man = (fill) => `<circle cx="0" cy="-44" r="9" fill="${fill}"/><path d="M-12 -32 Q0 -39 12 -32 L11 -11 L8 0 H3 L0 -12 L-3 0 H-8 L-11 -11 Z" fill="${fill}"/>`;
    return `<g transform="translate(120 100)"><ellipse cx="0" cy="-20" rx="25" ry="7" fill="#0c1a10"/><ellipse cx="0" cy="-20" rx="19" ry="5" fill="${G}"><animate attributeName="opacity" values=".35;.8;.35" dur="1.3s" ${R}/></ellipse><path d="M-25 -20 A25 7 0 0 0 25 -20 V-2 A25 7 0 0 1 -25 -2 Z" fill="#4a4640" stroke="#15120f"/><path d="M-24 -9 Q0 -2 24 -9 M-10 -14 V-6 M9 -14 V-6 M0 -6 V4 M-18 -9 V1 M18 -9 V1" stroke="#262320" fill="none"/></g>
    <g transform="translate(64 100)"><g>${man('#8a8478')}<path d="M-6 -41 Q0 -37 6 -41 L4 -27 Q0 -22 -4 -27 Z" fill="#e8e4da"/><circle cx="4" cy="-46" r="1.8" fill="${G}">${lfade([[0, 1], [0.2, 1], [0.22, 0], [1, 0]])}</circle><animateTransform attributeName="transform" type="rotate" values="0;0;-86;-86" keyTimes="0;0.24;0.36;1" ${lr}/></g>
      <g opacity="0" transform="translate(0 -52)"><text fill="#e06a5a" font-size="22" text-anchor="middle">☠</text>${lfade([[0, 0], [0.38, 0], [0.42, 1], [1, 1]])}</g></g>
    <g transform="translate(196 100)">${man('#5a6a5a')}<circle cx="-4" cy="-46" r="2.2" fill="${G}" opacity="0">${lfade([[0, 0], [0.8, 0], [0.82, 1], [1, 1]])}</circle><circle cx="0" cy="-24" r="8" fill="none" stroke="${G}" stroke-width="2.5" opacity="0"><animate attributeName="r" values="8;8;44;44" keyTimes="0;0.8;0.95;1" ${lr}/>${lfade([[0, 0], [0.79, 0], [0.8, 1], [0.95, 0], [1, 0]])}</circle></g>
    <path d="M69 52 Q94 10 120 76" fill="none" stroke="${G}" stroke-width="6" stroke-linecap="round" stroke-dasharray="24 200"><animate attributeName="stroke-dashoffset" values="26;26;-110;-110" keyTimes="0;0.2;0.45;1" ${lr}/>${lfade([[0, 0], [0.2, 0], [0.21, 1], [0.43, 1], [0.45, 0], [1, 0]])}</path>
    <path d="M120 76 Q152 8 190 54" fill="none" stroke="${G}" stroke-width="6" stroke-linecap="round" stroke-dasharray="24 200"><animate attributeName="stroke-dashoffset" values="26;26;-110;-110" keyTimes="0;0.55;0.8;1" ${lr}/>${lfade([[0, 0], [0.55, 0], [0.56, 1], [0.78, 1], [0.8, 0], [1, 0]])}</path>
    <g opacity="0">${flame()}${lmove([[0, 120, 78], [0.45, 120, 78], [0.7, 120, 32], [1, 120, 32]])}${lfade([[0, 0], [0.45, 0], [0.5, 1], [1, 1]])}</g>`; },
  // put fire on the table: more foes come, but the purple prize grows
  wager: () => `<rect x="40" y="88" width="70" height="10" fill="#4a3424"/>
    ${[0, 1, 2].map(i => `<g opacity="0" transform="translate(${60 + i * 14} 88)">${flame()}${lfade([[0, 0], [0.1 + i * 0.12, 0], [0.14 + i * 0.12, 1], [1, 1]])}</g>`).join('')}
    ${[0, 1, 2, 3].map(i => `<g opacity="${i ? 0 : 1}" transform="translate(${150 + i * 20} 100)">${foeBody()}${i ? lfade([[0, 0], [0.18 + i * 0.12, 0], [0.22 + i * 0.12, 1], [1, 1]]) : ''}</g>`).join('')}
    <g transform="translate(200 30)"><ellipse rx="16" ry="9" fill="none" stroke="#a07ad0" stroke-width="3"/><circle r="4" fill="#a07ad0"/></g>${num(200, 58, [[0, '×1'], [0.3, '×1.5'], [0.55, '×2.5'], [0.8, '×5'], [1, '×5']], '#c9a3ff', 16)}`,
  // a ghost points at a body and shows when it dies
  advisors: () => `<g transform="translate(150 100)">${foeBody('#5a6a5a')}</g>
    <g opacity=".85"><path d="M60 90 Q50 60 60 36 Q72 20 84 36 Q94 60 84 90 L78 82 L72 90 L66 82 Z" fill="#c8d8d0"/><circle cx="66" cy="44" r="3" fill="#111"/><circle cx="78" cy="44" r="3" fill="#111"/>${lmove([[0, 0, 0], [0.5, 0, -6], [1, 0, 0]])}</g>
    <path d="M92 52 L128 64" stroke="#c8d8d0" stroke-width="3" stroke-dasharray="4 4" opacity="0">${lfade([[0, 0], [0.2, 0], [0.25, 1], [1, 1]])}</path>
    <g opacity="0">${num(150, 46, [[0, '† 63']], '#e06a5a', 22)}${lfade([[0, 0], [0.35, 0], [0.42, 1], [1, 1]])}</g>`,
};

export function lessonScene(kind) {
  const s = LESSONS[kind];
  return s ? `<svg class="lscene" viewBox="0 0 240 120" aria-hidden="true"><rect width="240" height="120" fill="#1c221e"/>${kind === 'goal' || kind === 'wager' || kind === 'advisors' || kind === 'tower' ? '' : ground}${s()}</svg>` : '';
}
