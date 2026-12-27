// PARAXITICAL — inline SVG art: spell glyphs, the Lord's eye, planets, poster vignettes, advisor faces.
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export const SPELL_ICON = {
  grasp: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M14 44c-3-6-6-12-6-18 0-2 2-3 3-1l4 7V9c0-2 3-2 3 0v13h1V5c0-2 3-2 3 0v17h1V7c0-2 3-2 3 0v15h1V11c0-2 3-2 3 0v19c2-3 4-6 6-7 2-1 3 1 2 2-3 5-6 10-8 15-1 2-2 4-3 4H14z"/><path d="M8 26l-3 2M40 20l3-2M22 3l1-2" stroke="currentColor" stroke-width="1.5"/></svg>`,
  throw: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M33 13l8-3-3 8c-1 6-6 11-12 11s-9-4-9-8c0-6 6-8 10-8h6z"/><path d="M4 42l16-14M6 34l12-10M12 44l12-12M3 28l10-7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  ground: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M24 4v14M18 12l6 7 6-7"/><path d="M4 30h40" /><path d="M24 30l-3 6 4 4-2 6M24 30l7 5 2 7M24 30l-9 3-5 6M24 30l10-1 6 4" stroke-width="2"/><path d="M14 26l-3-4M34 26l3-4M24 24v-2"/></svg>`,
  vortex: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M24 24c0-3 3-4 5-2 3 3 0 8-5 8-6 0-9-6-6-11 4-7 15-6 18 2 3 9-5 17-14 16C12 36 7 26 11 17"/></svg>`,
  rend: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M10 8l9 14-9 18 4 1 8-16 2 3 2-3 8 16 4-1-9-18 9-14-4-1-8 13-2-3-2 3-8-13z"/><circle cx="24" cy="30" r="2"/><path d="M22 36l-1 5M26 36l1 5M24 37v7" stroke="currentColor" stroke-width="1.5"/></svg>`,
  sever: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M4 42L44 6" stroke-width="3.2"/><path d="M10 40L42 12" stroke-width="1" opacity=".7"/><path d="M28 26l-3 3M32 22l-2 6M36 18l-3 7" stroke-width="2"/></svg>`,
  boil: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 6c5 8 11 14 11 22a11 11 0 01-22 0c0-8 6-14 11-22z"/><circle cx="11" cy="14" r="3"/><circle cx="38" cy="12" r="2.5"/><circle cx="40" cy="24" r="2"/><circle cx="8" cy="26" r="2"/></svg>`,
  puppet: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 4h32M14 4v12M24 4v8M34 4v12"/><circle cx="24" cy="17" r="4" fill="currentColor"/><path d="M24 21v12M24 33l-5 10M24 33l5 10M14 16l10 9 10-9"/></svg>`,
  leech: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 4l-8 10h5v10h6V14h5z"/><path d="M24 26c4 6 8 9 8 13a8 8 0 01-16 0c0-4 4-7 8-13z"/></svg>`,
  smite: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M28 2L10 26h11l-5 20 22-28H26z"/></svg>`,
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

export function posterPic(type, boss) {
  const ink = '#1b1712';
  if (boss) return `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><rect width="200" height="100" fill="#6a6252"/><circle cx="100" cy="40" r="26" fill="#3a2a22" opacity=".7"/><path d="M60 100 L80 40 L100 20 L120 40 L140 100Z" fill="${ink}"/><circle cx="92" cy="44" r="3" fill="#c33"/><circle cx="108" cy="44" r="3" fill="#c33"/><path d="M40 100 L50 70 L60 100M150 100 L160 66 L170 100" fill="${ink}"/></svg>`;
  const S = {
    purge: `<path d="M20 100 L20 60 L35 45 L50 60 L50 100Z M60 100 V50 H90 V100Z M70 50 L75 30 L80 50" fill="${ink}"/><path d="M110 100 Q120 60 135 70 Q140 40 155 60 Q165 50 170 100Z" fill="#7a2a1a" opacity=".8"/><path d="M120 100 Q128 72 138 80 Q145 60 152 76 Q160 70 162 100Z" fill="#c8602a" opacity=".8"/>`,
    horde: Array.from({ length: 12 }, (_, i) => `<path d="M${10 + i * 16} 100 L${14 + i * 16} ${70 - (i % 3) * 6} L${18 + i * 16} 100Z" fill="${ink}"/><circle cx="${14 + i * 16}" cy="${66 - (i % 3) * 6}" r="4" fill="${ink}"/>`).join(''),
    hunt: `<path d="M0 100 L0 60 Q20 50 30 62 L36 40 L44 64 Q60 48 70 100Z" fill="${ink}"/><path d="M110 100 L120 50 Q140 30 160 46 L176 40 L170 58 Q178 80 170 100Z" fill="${ink}"/><circle cx="160" cy="50" r="2.5" fill="#c33"/>`,
    siege: `<path d="M30 100 V40 L40 40 V34 H50 V40 H60 V34 H70 V40 H80 V34 H90 V40 H100 V100Z" fill="${ink}"/><rect x="58" y="70" width="14" height="30" fill="#6a6252"/><path d="M120 100 L150 30 L180 100" stroke="${ink}" stroke-width="3" fill="none"/><path d="M110 60 L190 60" stroke="${ink}" stroke-width="2"/>`,
    ritual: `<ellipse cx="100" cy="88" rx="60" ry="10" fill="none" stroke="#7a1a1a" stroke-width="3"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${40 + i * 20} 92 L${44 + i * 20} 62 L${48 + i * 20} 92Z" fill="${ink}"/><circle cx="${44 + i * 20}" cy="58" r="4" fill="${ink}"/>`).join('')}<path d="M100 10 L106 40 L94 40Z" fill="${ink}"/>`,
  };
  return `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="ps" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a927e"/><stop offset="1" stop-color="#5a5446"/></linearGradient></defs><rect width="200" height="100" fill="url(#ps)"/>${S[type] || S.purge}</svg>`;
}

export function advisorFace(id) {
  const F = {
    boneReader: `<rect width="96" height="110" fill="#1a1c1a"/><path d="M8 110 Q10 40 48 30 Q86 40 88 110Z" fill="#2c2a26"/><ellipse cx="48" cy="62" rx="20" ry="25" fill="#a8988a"/><path d="M28 50 Q48 20 68 50 L70 40 Q48 8 26 40Z" fill="#2c2a26"/><path d="M38 60 l6 2M52 62 l6 -2" stroke="#1a1010" stroke-width="2.5"/><path d="M42 76 Q48 79 54 76" stroke="#4a2a2a" stroke-width="2" fill="none"/><path d="M36 84 Q48 92 60 84" stroke="#6a5a4a" fill="none"/><circle cx="20" cy="96" r="5" fill="#d8ccb0"/><rect x="60" y="90" width="20" height="4" fill="#d8ccb0" transform="rotate(-20 70 92)"/>`,
    chronicler: `<rect width="96" height="110" fill="#1a1c1a"/><path d="M8 110 Q12 54 48 46 Q84 54 88 110Z" fill="#3a3028"/><ellipse cx="48" cy="56" rx="18" ry="22" fill="#b8a48e"/><path d="M30 60 Q48 104 66 60 Q66 90 48 98 Q30 90 30 60Z" fill="#d8d4cc"/><path d="M36 50 l8 1M52 51 l8 -1" stroke="#2a1a10" stroke-width="2.5"/><path d="M30 40 Q48 24 66 40" stroke="#d8d4cc" stroke-width="6" fill="none"/>`,
    mourner: `<rect width="96" height="110" fill="#1a1c1a"/><path d="M6 110 Q8 30 48 16 Q88 30 90 110Z" fill="#141414"/><ellipse cx="48" cy="60" rx="17" ry="22" fill="#9a9a94"/><path d="M30 56 Q48 30 66 56 L66 40 Q48 18 30 40Z" fill="#141414"/><path d="M38 60 Q42 58 46 61M50 61 Q54 58 58 60" stroke="#202020" stroke-width="2" fill="none"/><path d="M42 64 L41 74M54 64 L55 72" stroke="#5a8a6a" stroke-width="1.2"/><path d="M42 78 Q48 75 54 78" stroke="#3a2020" stroke-width="2" fill="none"/>`,
    augur: `<rect width="96" height="110" fill="#1a1c1a"/><path d="M8 110 Q12 50 48 42 Q84 50 88 110Z" fill="#3a2028"/><ellipse cx="48" cy="58" rx="19" ry="23" fill="#a89080"/><circle cx="48" cy="36" r="20" fill="none" stroke="#b89a52" stroke-width="2"/><path d="M36 56 l8 0M52 56 l8 0" stroke="#e8e0cc" stroke-width="3"/><circle cx="40" cy="56" r="1.5" fill="#7fbf8a"/><circle cx="56" cy="56" r="1.5" fill="#7fbf8a"/><path d="M42 74 L54 74" stroke="#3a2020" stroke-width="2"/><path d="M30 44 L48 30 L66 44" fill="#3a2028"/>`,
  };
  return `<svg viewBox="0 0 96 110">${F[id] || F.mourner}</svg>`;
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

export function parasiteSVG(id) {
  const g = '#9ed99a', d = '#2f5a34';
  const body = `<path d="M60 76 Q58 40 80 30 Q102 40 100 76Z" fill="#2c2f2d" stroke="#555" /><circle cx="80" cy="22" r="13" fill="#3a3d3a" stroke="#555"/>`;
  const P = {
    vermis: `${body}<path d="M92 20 Q110 10 118 22 Q126 34 140 26" stroke="${g}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="76" cy="21" r="2" fill="#9dffb0"/><circle cx="84" cy="21" r="2" fill="#9dffb0"/>`,
    heartwyrm: `${body}<circle cx="80" cy="48" r="9" fill="${g}"/><path d="M80 48 L66 38M80 48 L94 38M80 48 L70 62M80 48 L92 62" stroke="${g}" stroke-width="2.5"/>`,
    graftedHand: `${body}<path d="M60 50 L44 66" stroke="#2c2f2d" stroke-width="8"/><path d="M44 66 L30 76M44 66 L34 80M44 66 L40 82" stroke="${g}" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="66" r="6" fill="${g}"/>`,
    crown: `<path d="M60 76 Q58 40 80 30 Q102 40 100 76Z" fill="#2c2f2d" stroke="#555"/><circle cx="80" cy="22" r="11" fill="${g}"/>${[0, 1, 2, 3, 4, 5, 6].map(i => { const a = -Math.PI + (i / 6) * Math.PI; return `<path d="M80 22 L${80 + Math.cos(a) * 22} ${22 + Math.sin(a) * 18}" stroke="${g}" stroke-width="3" stroke-linecap="round"/>`; }).join('')}`,
    spineLeech: `${body}${[0, 1, 2, 3, 4].map(i => `<path d="M100 ${38 + i * 8} L110 ${34 + i * 8}" stroke="${g}" stroke-width="4" stroke-linecap="round"/>`).join('')}`,
    gutMother: `${body}<ellipse cx="80" cy="60" rx="15" ry="12" fill="${g}" opacity=".9"/><circle cx="76" cy="58" r="2" fill="${d}"/><circle cx="85" cy="62" r="2" fill="${d}"/>`,
    eyeSwarm: `${body}${[[74, 18], [86, 18], [80, 26], [70, 26], [90, 26], [80, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#9dffb0"/><circle cx="${x}" cy="${y}" r="1.2" fill="#020403"/>`).join('')}`,
  };
  return `<svg viewBox="0 0 160 84">${P[id] || P.vermis}</svg>`;
}
