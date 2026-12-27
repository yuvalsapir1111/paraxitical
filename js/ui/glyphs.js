// PARAXITICAL — picture-words: small inked icons that say a thing instead of a sentence.
// A stat is an icon with arrows under it: green arrows up is good, red arrows down is bad.

const S = (body, vb = '0 0 32 32') => `<svg viewBox="${vb}" class="gl" aria-hidden="true">${body}</svg>`;
const ink = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';

export const GLYPH = {
  // body
  might: S(`<path ${ink} d="M7 25 L21 11 M18 8 L24 14 M22 6 L26 10 M5 27 L9 23 M10 20 L12 22"/><path fill="currentColor" d="M21 11 L27 5 L27 9 L23 13 Z"/>`),
  vigor: S(`<path fill="currentColor" d="M16 27 C5 19 3 13 6 9 C9 5 14 6 16 10 C18 6 23 5 26 9 C29 13 27 19 16 27 Z"/>`),
  wits: S(`<path ${ink} d="M3 16 C8 8 24 8 29 16 C24 24 8 24 3 16 Z"/><circle cx="16" cy="16" r="4" fill="currentColor"/>`),
  grace: S(`<path ${ink} d="M6 26 C10 16 16 9 27 5 C25 15 18 22 6 26 Z M6 26 L15 17 M12 21 L17 21 M16 16 L21 15"/>`),
  will: S(`<rect ${ink} x="4" y="12" width="11" height="8" rx="4"/><rect ${ink} x="17" y="12" width="11" height="8" rx="4"/><path ${ink} d="M12 16 H20"/>`),
  // time
  life: (len = 1) => { const b = 17 + len * 13; return S(`<circle cx="16" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 9 Q16 2 23 9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="13" cy="11" r="1.3" fill="currentColor"/><circle cx="19" cy="11" r="1.3" fill="currentColor"/><path fill="currentColor" opacity=".85" d="M9.5 14 Q16 19 22.5 14 L22 ${b - 4} Q19 ${b - 2} 18 ${b} L16 ${b - 3} L14 ${b} Q13 ${b - 2} 10 ${b - 4} Z"/><path d="M13.5 15.5 Q16 14.5 18.5 15.5" stroke="currentColor" stroke-width="1.6" fill="none"/>`, '0 0 32 40'); },
  tower: S(`<path ${ink} d="M10 29 V12 L8 12 V6 H11 V8 H14 V6 H18 V8 H21 V6 H24 V12 H22 V29 Z"/><path ${ink} d="M14 29 V23 Q16 20 18 23 V29"/><path ${ink} d="M15 14 H17 V17 H15 Z"/>`),
  relic: S(`<path ${ink} d="M16 4 L24 13 L16 28 L8 13 Z"/><path ${ink} d="M8 13 H24 M12 13 L16 4 L20 13 L16 28"/>`),
  up: S(`<path ${ink} d="M16 27 V6 M8 14 L16 6 L24 14"/>`),
  hourglass: S(`<path ${ink} d="M9 4 H23 M9 28 H23 M10 4 C10 12 22 12 22 16 C22 20 10 20 10 28 M22 4 C22 12 10 12 10 16 C10 20 22 20 22 28"/><path fill="currentColor" d="M12 26 L20 26 L16 21 Z"/>`),
  skull: S(`<path fill="currentColor" d="M16 4 C9 4 5 9 5 15 C5 19 7 21 9 22 L9 26 L23 26 L23 22 C25 21 27 19 27 15 C27 9 23 4 16 4 Z"/><circle cx="11.5" cy="15" r="3.4" fill="#d8ccb0"/><circle cx="20.5" cy="15" r="3.4" fill="#d8ccb0"/><path d="M16 18 L14 22 H18 Z" fill="#d8ccb0"/><path d="M13 26 V23 M16 26 V23 M19 26 V23" stroke="#d8ccb0" stroke-width="1.5"/>`),
  essence: S(`<path fill="currentColor" d="M16 3 C20 10 26 13 24 21 C23 26 19 29 16 29 C11 29 7 26 7 20 C7 15 11 12 13 7 C14 11 16 12 17 14 C17 10 16 7 16 3 Z"/>`),
  xp: S(`<path ${ink} d="M6 24 C6 14 22 22 22 12 C22 6 14 6 14 11 C14 14 18 14 18 11"/><circle cx="6" cy="24" r="2" fill="currentColor"/>`),
  favour: S(`<path ${ink} d="M3 16 C8 8 24 8 29 16 C24 24 8 24 3 16 Z"/><path fill="currentColor" d="M16 10 L18 16 L16 22 L14 16 Z"/>`),
  stake: S(`<ellipse cx="16" cy="22" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="16" cy="17" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="16" cy="12" rx="10" ry="4" fill="currentColor"/>`),
  heartUp: S(`<path fill="currentColor" d="M14 27 C4 20 2 14 5 10 C8 6 12 7 14 11 C16 7 20 6 23 10"/>`),
  dmg: S(`<path fill="currentColor" d="M16 3 L19 12 L28 12 L21 18 L24 28 L16 22 L8 28 L11 18 L4 12 L13 12 Z"/>`),
  speed: S(`<path ${ink} d="M4 10 H18 M2 16 H22 M6 22 H18 M20 8 L28 16 L20 24"/>`),
  armour: S(`<path fill="currentColor" d="M16 3 L27 7 C27 18 23 25 16 29 C9 25 5 18 5 7 Z"/>`),
  lie: S(`<path ${ink} d="M3 16 C8 8 24 8 29 16 C24 24 8 24 3 16 Z M5 27 L27 5"/>`),
  lock: S(`<rect x="7" y="14" width="18" height="13" rx="2" fill="currentColor"/><path ${ink} d="M11 14 V10 C11 4 21 4 21 10 V14"/>`),
  boss: S(`<path fill="currentColor" d="M4 24 L6 9 L11 15 L16 6 L21 15 L26 9 L28 24 Z"/><rect x="4" y="25" width="24" height="3" fill="currentColor"/>`),
  // host classes
  rage: S(`<path fill="currentColor" d="M16 3 C19 9 26 11 25 20 C24 26 20 29 16 29 C11 29 7 26 7 20 C7 16 10 13 11 9 C13 12 14 14 16 15 C17 11 15 7 16 3 Z"/><path d="M11 20 L14 21 M21 20 L18 21" stroke="#1a120c" stroke-width="2"/>`),
  coin: S(`<path fill="currentColor" d="M11 6 L21 6 L19 10 C25 13 27 18 26 22 C25 27 20 29 16 29 C12 29 7 27 6 22 C5 18 7 13 13 10 Z"/><path d="M16 14 V25 M13 17 C13 15 19 15 19 17 C19 19 13 19 13 22 C13 24 19 24 19 22" stroke="#1a120c" stroke-width="1.6" fill="none"/>`),
  dodge: S(`<path ${ink} d="M4 24 C10 24 12 8 20 8 M14 26 C20 26 22 14 28 12"/><circle cx="24" cy="6" r="3" fill="currentColor"/>`),
  shield: S(`<path fill="currentColor" d="M16 3 L27 7 C27 18 23 25 16 29 C9 25 5 18 5 7 Z"/><path d="M16 8 V24 M10 13 H22" stroke="#1a120c" stroke-width="2"/>`),
  faith: S(`<circle cx="16" cy="16" r="6" fill="currentColor"/><path ${ink} d="M16 3 V7 M16 25 V29 M3 16 H7 M25 16 H29 M7 7 L10 10 M22 22 L25 25 M25 7 L22 10 M10 22 L7 25"/>`),
  // one of the Lord's worms, curled up: what each of his three traitor children carries in the chest
  soul: S(`<path d="M20.4 17.6 C19.4 14.2 14.4 14.6 13.4 18.2" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M13.1 18.6 C12.6 24.4 20.4 27.4 24.8 22.4 C30.4 15.4 25.4 5.6 15.4 6.4" fill="none" stroke="currentColor" stroke-width="5.8" stroke-dasharray="3.6 0.8"/><circle cx="12.6" cy="7.2" r="4.1" fill="currentColor"/><circle cx="11.3" cy="6.9" r="1.4" fill="#0c0f0d"/><path d="M9.8 4.2 L6 1.8 M8.8 8.8 L4.6 9.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`),
  bell: S(`<path fill="currentColor" d="M16 4 C10 4 8 9 8 15 L8 20 L5 24 L27 24 L24 20 L24 15 C24 9 22 4 16 4 Z"/><circle cx="16" cy="27" r="2.5" fill="currentColor"/>`),
  focus: S(`<circle cx="16" cy="16" r="11" ${ink}/><circle cx="16" cy="16" r="6" ${ink}/><circle cx="16" cy="16" r="2" fill="currentColor"/>`),
  mercy: S(`<path ${ink} d="M6 26 L22 10 M18 6 L26 14"/><path fill="currentColor" d="M22 10 C26 4 30 4 29 3 C30 8 28 12 24 12 Z"/>`),
  glory: S(`<path ${ink} d="M8 29 V4"/><path fill="currentColor" d="M9 5 L26 5 L22 10 L26 15 L9 15 Z"/>`),
  hex: S(`<path ${ink} d="M16 3 L28 25 L4 25 Z M16 29 L4 7 L28 7 Z"/>`),
};

// how a raw stat (3..20) reads as arrows: -2..+2
export function level(v) { return v <= 6 ? -2 : v <= 9 ? -1 : v <= 12 ? 0 : v <= 15 ? 1 : 2; }

// arrows under an icon. good=true means up is good (green). For Will, up is bad.
export function arrows(lv, { good = true, guess = false } = {}) {
  if (lv === 0) return `<span class="arw flat ${guess ? 'guess' : ''}"><i></i></span>`;
  const up = lv > 0, pos = up === good;
  const n = Math.abs(lv);
  const ch = `<svg viewBox="0 0 12 8"><path d="${up ? 'M1 7 L6 1 L11 7' : 'M1 1 L6 7 L11 1'}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `<span class="arw ${pos ? 'good' : 'bad'} ${guess ? 'guess' : ''}">${ch.repeat(n)}</span>`;
}

// one word under each stat picture, and a short line on hover
export const STAT_WORD = {
  might: ['Power', 'Hits harder'], vigor: ['Health', 'Can take more hits'], wits: ['Luck', 'More big hits'],
  grace: ['Speed', 'Swings and moves faster'], will: ['Will', 'High will fights the worm: costs more to ride'],
  life: ['Lifespan', 'How long this body lives'],
};
// one picture-tile: icon, arrows, a word below, a short tip on hover
export function tile(icon, lv, { good = true, guess = false, num = '', tip = '', cls = '', key = '' } = {}) {
  const w = STAT_WORD[key];
  const hover = w ? `${w[1]}${tip ? ' · ' + tip : ''}` : tip;
  return `<div class="gtile ${cls} ${guess ? 'unknown' : ''}" data-tip="${hover}"><div class="gi">${icon}${guess ? '<b class="gq">?</b>' : ''}</div>${lv == null ? '' : arrows(lv, { good, guess })}${num !== '' ? `<div class="gn">${num}</div>` : ''}${w ? `<div class="gw">${w[0]}</div>` : ''}</div>`;
}

// beard length from a lifespan: short beards die young
export function lifeLevel(age) { return age < 52 ? -2 : age < 62 ? -1 : age < 72 ? 0 : age < 84 ? 1 : 2; }
export function beard(age) { return GLYPH.life(Math.max(0.2, (lifeLevel(age) + 2) / 2)); }

// what a world whisper means, as a picture
export const ATTR_GLYPH = {
  strong: ['might', 1], weak: ['might', -1], clever: ['wits', 1], dull: ['wits', -1],
  swift: ['grace', 1], slow: ['grace', -1], hardy: ['vigor', 1], frail: ['vigor', -1],
  devout: ['will', 1], hollow: ['will', -1], longlived: ['life', 1], shortlived: ['life', -1],
};
export function whisperTile(attr, text) {
  const [k, lv] = ATTR_GLYPH[attr] || ['wits', 0];
  const icon = k === 'life' ? GLYPH.life(lv > 0 ? 1.6 : 0.3) : GLYPH[k];
  return tile(icon, lv * 2, { good: k !== 'will', tip: text, cls: 'k-' + k, key: k });
}
