// PARAXITICAL — inline SVG art: spell glyphs, the Lord's eye, planets, poster vignettes.
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export const SPELL_ICON = {
  grasp: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M14 44c-3-6-6-12-6-18 0-2 2-3 3-1l4 7V9c0-2 3-2 3 0v13h1V5c0-2 3-2 3 0v17h1V7c0-2 3-2 3 0v15h1V11c0-2 3-2 3 0v19c2-3 4-6 6-7 2-1 3 1 2 2-3 5-6 10-8 15-1 2-2 4-3 4H14z"/><path d="M8 26l-3 2M40 20l3-2M22 3l1-2" stroke="currentColor" stroke-width="1.5"/></svg>`,
  throw: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M33 13l8-3-3 8c-1 6-6 11-12 11s-9-4-9-8c0-6 6-8 10-8h6z"/><path d="M4 42l16-14M6 34l12-10M12 44l12-12M3 28l10-7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  ground: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M24 4v14M18 12l6 7 6-7"/><path d="M4 30h40" /><path d="M24 30l-3 6 4 4-2 6M24 30l7 5 2 7M24 30l-9 3-5 6M24 30l10-1 6 4" stroke-width="2"/><path d="M14 26l-3-4M34 26l3-4M24 24v-2"/></svg>`,
  vortex: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M24 24c0-3 3-4 5-2 3 3 0 8-5 8-6 0-9-6-6-11 4-7 15-6 18 2 3 9-5 17-14 16C12 36 7 26 11 17"/></svg>`,
  rend: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M10 8l9 14-9 18 4 1 8-16 2 3 2-3 8 16 4-1-9-18 9-14-4-1-8 13-2-3-2 3-8-13z"/><circle cx="24" cy="30" r="2"/><path d="M22 36l-1 5M26 36l1 5M24 37v7" stroke="currentColor" stroke-width="1.5"/></svg>`,
  sever: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M4 42L44 6" stroke-width="3.2"/><path d="M10 40L42 12" stroke-width="1" opacity=".7"/><path d="M28 26l-3 3M32 22l-2 6M36 18l-3 7" stroke-width="2"/></svg>`,
  boil: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 6c5 8 11 14 11 22a11 11 0 01-22 0c0-8 6-14 11-22z"/><circle cx="11" cy="14" r="3"/><circle cx="38" cy="12" r="2.5"/><circle cx="40" cy="24" r="2"/><circle cx="8" cy="26" r="2"/></svg>`,
  // three heads coming up out of the ground
  puppet: `<svg viewBox="0 0 48 48" fill="currentColor"><circle cx="24" cy="11" r="5"/><path d="M15 36V26c0-6 4-9 9-9s9 3 9 9v10z"/><circle cx="9" cy="20" r="3.6"/><path d="M3 36v-5c0-4 2-6 6-6 2 0 3 .5 4 1.5V36z"/><circle cx="39" cy="20" r="3.6"/><path d="M45 36v-5c0-4-2-6-6-6-2 0-3 .5-4 1.5V36z"/><path d="M3 41h13M20 41h10M34 41h11M10 45h8M29 45h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  leech: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 4l-8 10h5v10h6V14h5z"/><path d="M24 26c4 6 8 9 8 13a8 8 0 01-16 0c0-4 4-7 8-13z"/></svg>`,
  smite: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M28 2L10 26h11l-5 20 22-28H26z"/></svg>`,
  blink: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7L24 33L39 7"/><path d="M12 38c3 5 21 5 24 0" stroke-width="2"/><circle cx="24" cy="21" r="2.6" fill="currentColor" stroke="none"/><path d="M5 30l3 2M43 30l-3 2" stroke-width="1.8"/></svg>`,
};

export function eyeSVG(open = 1, color = '#7fbf8a') {
  const h = 18 * open;
  return `<svg viewBox="0 0 120 60">
    <defs><radialGradient id="ir" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#e8ffe8"/><stop offset=".35" stop-color="${color}"/><stop offset="1" stop-color="#1a3a22"/></radialGradient></defs>
    <g stroke="${color}" stroke-width="1.5" fill="none" opacity=".8">
      ${Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; const r1 = 26, r2 = i % 2 ? 30 : 34; return `<line x1="${60 + Math.cos(a) * r1 * 1.7}" y1="${30 + Math.sin(a) * r1 * 0.95}" x2="${60 + Math.cos(a) * r2 * 1.7}" y2="${30 + Math.sin(a) * r2 * 0.95}"/>`; }).join('')}
    </g>
    <path d="M14 30 Q60 ${30 - h * 1.9} 106 30 Q60 ${30 + h * 1.9} 14 30Z" fill="#0b120e" stroke="${color}" stroke-width="2.5"/>
    <ellipse cx="60" cy="30" rx="${14 * open + 0.1}" ry="${14 * open + 0.1}" fill="url(#ir)" clip-path="inset(0)"/>
    <ellipse cx="60" cy="30" rx="3" ry="${11 * open + 0.1}" fill="#020403"/>
  </svg>`;
}

export function planetSVG(world, size = 190) {
  const p = world.palette;
  const id = 'pl' + world.id;
  const stone = hex(p.stone), accent = hex(p.accent), sky = hex(p.skyBot), ground = hex(p.ground);
  let sil = '';
  const style = world.style;
  let x = 30;
  let seed = world.id.length * 13;
  const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  while (x < 170) {
    const w = 6 + r() * 10, h = 20 + r() * 45;
    if (style === 'marsh' || style === 'woods') sil += `<path d="M${x} 150 L${x + 2} ${150 - h} L${x - 6} ${150 - h * 0.7} M${x + 2} ${150 - h * 0.8} L${x + 10} ${150 - h}" stroke="#050706" stroke-width="3" fill="none"/>`;
    else if (style === 'steppe') sil += `<ellipse cx="${x}" cy="150" rx="${w * 2}" ry="${h * 0.3}" fill="#050706"/>`;
    else sil += `<rect x="${x}" y="${150 - h}" width="${w}" height="${h}" fill="#050706"/><path d="M${x - 1} ${150 - h} L${x + w / 2} ${150 - h - w * 1.6} L${x + w + 1} ${150 - h}Z" fill="#050706"/>`;
    x += w + 3 + r() * 6;
  }
  return `<svg viewBox="0 0 200 200">
    <defs>
      <radialGradient id="${id}g" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="${accent}" stop-opacity=".9"/><stop offset=".35" stop-color="${stone}"/><stop offset=".8" stop-color="${ground}"/><stop offset="1" stop-color="#050706"/></radialGradient>
      <filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3" seed="${world.id.length}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/></filter>
      <clipPath id="${id}c"><circle cx="100" cy="100" r="96"/></clipPath>
    </defs>
    <circle cx="100" cy="100" r="96" fill="url(#${id}g)"/>
    <g clip-path="url(#${id}c)">
      <rect width="200" height="200" filter="url(#${id}n)"/>
      <path d="M0 120 Q60 100 120 118 T200 110" stroke="${sky}" stroke-width="10" fill="none" opacity=".5"/>
      <path d="M0 70 Q70 60 130 76 T200 64" stroke="${accent}" stroke-width="3" fill="none" opacity=".25"/>
      <g transform="translate(0,4)">${sil}</g>
      <rect y="150" width="200" height="60" fill="#050706"/>
    </g>
    <circle cx="100" cy="100" r="96" fill="none" stroke="${accent}" stroke-opacity=".35" stroke-width="2"/>
  </svg>`;
}

// The picture of a job, an ink drawing on the paper of its land: one drawing for each kind of job (MISSION_TYPES), and one for the shade of a great
// one. A single dark shape each, so that they are told apart at a glance, and red only for the thing that matters.
// It is 100 x 100 and shown in a circle on the map (its lowest part lies under the ribbon), and in a wide frame on the job's page
export function posterPic(type, { paper, edge, ink }) {
  const red = '#a3201a', hot = '#e08a3a', id = 'pp' + ink.slice(1);
  const head = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 34 Q-16 0 0 -13 Q16 0 14 34 Z" fill="${ink}" stroke="${paper}" stroke-width="1.6"/><path d="M0 -4 C7 -4 8 3 6 8 L3.5 10 V14 H-3.5 V10 L-6 8 C-8 3 -7 -4 0 -4 Z" fill="${paper}"/><circle cx="-2.8" cy="4" r="1.9" fill="${ink}"/><circle cx="2.8" cy="4" r="1.9" fill="${ink}"/></g>`;
  const mirror = (s) => s + `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
  const S = {
    // a house on fire
    purge: () => `<path d="M20 56 Q8 38 22 22 Q23 32 31 34 Q28 16 44 4 Q43 18 52 23 Q55 12 65 8 Q63 20 71 27 Q78 24 79 15 Q93 36 80 56 Z" fill="${red}"/><path d="M34 40 Q34 28 45 20 Q46 30 54 32 Q58 26 63 24 Q63 34 68 42 Z" fill="${hot}"/>
      <path d="M25 88 V55 L17 58 L50 31 L83 58 L75 55 V88 Z" fill="${ink}"/><path d="M43 88 V68 Q50 58 57 68 V88 Z M31 60 h8 v9 h-8 Z M61 60 h8 v9 h-8 Z" fill="${hot}"/>`,
    // a crowd, and what it carries
    horde: () => `<path d="M22 50 V12 M15 12 V20 Q22 27 29 20 V12 M78 50 V16 M50 34 V10" fill="none" stroke="${ink}" stroke-width="3.2"/><path d="M78 20 Q70 12 78 2 Q86 12 78 20 Z M50 13 Q43 6 50 -3 Q57 6 50 13 Z" fill="${red}"/>
      ${[[20, 38], [40, 34], [60, 34], [80, 38]].map(([x, y]) => head(x, y, 0.8)).join('')}${[[10, 58], [31, 55], [69, 55], [90, 58]].map(([x, y]) => head(x, y, 1)).join('')}${head(50, 62, 1.25)}`,
    // one great beast
    hunt: () => mirror(`<path d="M42 30 Q22 34 10 8 Q4 40 34 46 Z" fill="${ink}"/><path d="M50 26 Q36 26 31 38 L19 42 L30 48 L24 56 L33 58 L30 67 L39 68 Q41 80 50 84 Z" fill="${ink}" stroke="${ink}"/><path d="M34 44 L47 53 Q38 56 34 44 Z" fill="${red}"/><path d="M39 67 L42 78 L45 68 Z M46 69 L48 76 L50 69 Z" fill="${paper}"/><path d="M46 62 l3 1.5" stroke="${paper}" stroke-width="2"/>`),
    // a shut gate between two towers
    siege: () => `<path d="M34 88 V46 H39 V52 H45 V46 H55 V52 H61 V46 H66 V88 Z" fill="${ink}"/>${mirror(`<path d="M12 88 V40 H8 V24 H15 V30 H20 V24 H27 V30 H32 V24 H39 V40 H35 V88 Z" fill="${ink}"/><path d="M21 48 h5 v12 h-5 Z" fill="${paper}"/>`)}
      <path d="M39 88 V70 Q50 55 61 70 V88 Z" fill="${paper}"/><path d="M44.5 88 V65 M50 88 V62 M55.5 88 V65 M39 72 H61 M39 80 H61" stroke="${ink}" stroke-width="2.4"/><path d="M23.5 24 V4 L42 10 L23.5 16" fill="${red}" stroke="${ink}" stroke-width="2.4"/>`,
    // a priest before a red moon, between his candles
    ritual: () => `<circle cx="50" cy="33" r="27" fill="${red}"/>${mirror(`<path d="M50 20 Q40 24 41 38 L27 18 L20 21 L36 52 L29 88 H50 Z" fill="${ink}"/><path d="M12 88 V62 H21 V88 Z" fill="${ink}"/><path d="M16.5 60 Q10 52 16.5 42 Q23 52 16.5 60 Z" fill="${red}"/>`)}<path d="M50 25 Q44 29 45 37 L50 41 L55 37 Q56 29 50 25 Z" fill="${paper}" opacity=".28"/>`,
    // a crowned stranger
    shade: () => `<g transform="translate(9 13) scale(.82)"><path d="M50 24 Q27 28 27 58 L15 90 H85 L73 58 Q73 28 50 24 Z" fill="${ink}"/><path d="M31 30 L25 6 L39 18 L50 2 L61 18 L75 6 L69 30 Q50 22 31 30 Z" fill="${ink}" stroke="${paper}" stroke-width="1.6"/><path d="M36 46 L47 52 Q39 57 36 46 Z M64 46 L53 52 Q61 57 64 46 Z" fill="${red}"/><path d="M36 46 L47 52 M64 46 L53 52" stroke="${hot}" stroke-width="1.6"/></g>`,
  };
  return `<svg viewBox="0 0 100 100" style="background:radial-gradient(circle, ${paper} 35%, ${edge})"><filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter><g filter="url(#${id})" stroke-linecap="round" stroke-linejoin="round">${(S[type] || S.purge)()}</g></svg>`;
}

export function vinesSVG() {
  const vine = (d, w = 3) => `<path d="${d}" stroke="#2f5a34" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#7fbf8a" stroke-width="${w * 0.3}" fill="none" opacity=".5"/>`;
  const pod = (x, y, r) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#22402a" stroke="#7fbf8a" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${r * 0.4}" fill="#9dffb0" opacity=".7"/></g>`;
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="none">
    <defs><filter id="vg"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g filter="url(#vg)" opacity=".85">
      ${vine('M0 120 Q60 140 80 60 Q100 0 180 20 Q240 40 260 0', 4)}
      ${vine('M0 300 Q40 260 30 200 Q20 140 70 120', 3)}
      ${vine('M1600 120 Q1540 140 1520 60 Q1500 0 1420 20 Q1360 40 1340 0', 4)}
      ${vine('M1600 320 Q1560 260 1570 200 Q1580 140 1530 120', 3)}
      ${vine('M0 820 Q80 780 120 840 Q160 900 260 870 Q360 840 420 900', 4)}
      ${vine('M1600 820 Q1520 780 1480 840 Q1440 900 1340 870 Q1240 840 1180 900', 4)}
      ${vine('M640 900 Q700 860 760 880 Q800 890 800 860 Q800 890 840 880 Q900 860 960 900', 3)}
      ${pod(70, 860, 16)}${pod(1530, 860, 16)}${pod(40, 210, 10)}${pod(1560, 210, 10)}${pod(200, 22, 8)}${pod(1400, 22, 8)}
    </g>
    <g transform="translate(800 870)"><ellipse rx="34" ry="16" fill="#0b120e" stroke="#7fbf8a" stroke-width="2"/><ellipse rx="8" ry="8" fill="#9dffb0"/><ellipse rx="2" ry="7" fill="#020403"/></g>
  </svg>`;
}

export function spiresSVG(color = '#0a0e0c') {
  let s = '', x = 0, seed = 7;
  const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  while (x < 300) {
    const w = 8 + r() * 18, h = 30 + r() * 90;
    s += `<rect x="${x}" y="${200 - h}" width="${w}" height="${h}" fill="${color}"/><path d="M${x - 1} ${200 - h} L${x + w / 2} ${200 - h - w * 2} L${x + w + 1} ${200 - h}Z" fill="${color}"/>`;
    if (r() < 0.4) s += `<rect x="${x + w / 2 - 1.5}" y="${200 - h + 10}" width="3" height="6" fill="#9dffb0" opacity=".6"/>`;
    x += w + r() * 10;
  }
  return `<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMax slice">${s}</svg>`;
}

// a parasite's picture (taken from the same design as its crawling body, js/tutorial/wormskins.js)
export const wormPic = (id) => `<img class="worm-pic" src="assets/ui/worms/${id}.webp" alt="">`;
