// PARAXITICAL — the body's own page, drawn: a candle clock for its life and a glass of blood for every stat.
// js/ui/panels.js (panelHost) hangs them on the armourer's wall, styles in css/town.css (.bodyroom).
import { STAT_WORD } from './glyphs.js';

// The candle burns down as the body ages: whole at birth, gone at the age it dies. A scratch in the wax for every ten years
export function lifeCandle(age, span, tip) {
  const left = Math.max(0, 1 - age / span), foot = 640, full = 500, h = Math.max(22, full * left), top = foot - h;
  const drip = (x, w, len) => { const l = Math.min(len, h - 14); return l < 26 ? '' : `<path d="M${x - 7} ${top + 3} Q${x} ${top + 8} ${x} ${top + 24} V${top + l} a${w / 2} ${w / 2 + 2} 0 0 0 ${w} 0 V${top + 24} Q${x + w} ${top + 8} ${x + w + 7} ${top + 3} Z" fill="url(#lcDrip)"/>`; };
  let years = '';
  for (let y = Math.ceil((age + 2) / 10) * 10; y < span; y += 10) { const at = foot - full * (1 - y / span); if (at < foot - 12) years += `<path d="M58 ${at} q27 7 54 0" stroke="#7a5a34" stroke-width="2.5" fill="none" opacity="0.6"/>`; }
  const spill = 34 + 34 * (1 - left), f = 0.75 + 0.4 * left; // what has melted lies in the dish; an old flame is a small one
  return `<div class="lc ${left < 0.2 ? 'late' : ''}" data-tip="${tip}"><i class="lc-glow" style="top:${top - 30}px"></i>
    <svg viewBox="0 0 170 700" aria-hidden="true"><defs>
      <linearGradient id="lcWax" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#5f4426"/><stop offset="0.22" stop-color="#c7a468"/><stop offset="0.45" stop-color="#f0dcae"/><stop offset="0.72" stop-color="#b08a52"/><stop offset="1" stop-color="#3f2a16"/></linearGradient>
      <linearGradient id="lcHot" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffc873" stop-opacity="0.95"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></linearGradient>
      <linearGradient id="lcDrip" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#c39d60"/><stop offset="0.4" stop-color="#f8e4b6"/><stop offset="1" stop-color="#a07a44"/></linearGradient>
      <radialGradient id="lcFire" cx="0.5" cy="0.74" r="0.7"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.35" stop-color="#ffdf82"/><stop offset="0.7" stop-color="#ff9430"/><stop offset="1" stop-color="#d9480f" stop-opacity="0.75"/></radialGradient>
      <linearGradient id="lcIron" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7d7467"/><stop offset="0.3" stop-color="#3a3530"/><stop offset="1" stop-color="#14110f"/></linearGradient></defs>
      <path d="M6 636 H164 Q158 668 120 672 H50 Q12 668 6 636 Z" fill="url(#lcIron)"/><ellipse cx="85" cy="637" rx="79" ry="13" fill="#241f1b" stroke="#8a7f6e" stroke-width="2"/>
      <ellipse cx="85" cy="637" rx="${spill}" ry="${spill * 0.15}" fill="#caa76c"/><ellipse cx="80" cy="635" rx="${spill * 0.7}" ry="${spill * 0.08}" fill="#efd9a8"/>
      <path d="M50 ${foot} V${top + 6} Q58 ${top - 7} 70 ${top + 1} Q86 ${top + 10} 100 ${top} Q113 ${top - 8} 120 ${top + 7} V${foot} Q85 ${foot + 13} 50 ${foot} Z" fill="url(#lcWax)"/>
      <rect x="50" y="${top + 4}" width="70" height="${Math.min(150, h - 6)}" fill="url(#lcHot)"/>${years}
      ${drip(48, 12, 104)}${drip(68, 9, 46)}${drip(90, 11, 74)}${drip(109, 13, 150)}
      <path d="M85 ${top + 5} q-3 -10 1 -19" stroke="#1c120a" stroke-width="4" fill="none"/>
      <g transform="translate(85 ${top - 10}) scale(${f.toFixed(2)})"><path class="lc-fire" d="M0 4 C-19 0 -20 -24 -7 -42 C-3 -50 -1 -58 1 -68 C6 -50 20 -38 18 -17 C17 -4 9 4 0 4 Z" fill="url(#lcFire)"/></g>
    </svg><b class="lc-age" style="top:${top - 10 - 70 * f - 46}px">${age}</b><b class="lc-end">†${span}</b></div>`;
}

// One stat: a flask as full as the stat is high, the number on the glass. Blood, but for the will: that is the body's own
export function statFlask(k, v) {
  const [word, what] = STAT_WORD[k], y = 192 - Math.min(1, v / 20) * 122, own = k === 'will';
  const glass = 'M37 28 V60 C14 72 8 96 8 128 V166 C8 186 20 196 36 196 H64 C80 196 92 186 92 166 V128 C92 96 86 72 63 60 V28 Z';
  return `<div class="fk" data-tip="${what}"><svg viewBox="0 0 100 204" aria-hidden="true"><defs><clipPath id="fk-${k}"><path d="${glass}"/></clipPath>
      <linearGradient id="fkb-${k}" x1="0" x2="1" y1="0" y2="0">${(own ? ['#1d1430', '#5b4590', '#2a1d46'] : ['#2c0405', '#a3161a', '#470709']).map((c, i) => `<stop offset="${[0, 0.4, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
    <path d="${glass}" fill="rgba(190,205,190,0.10)"/><g clip-path="url(#fk-${k})"><rect class="fk-in" x="0" y="${y}" width="100" height="200" fill="url(#fkb-${k})"/><ellipse class="fk-in" cx="50" cy="${y}" rx="46" ry="6" fill="${own ? '#8d74c9' : '#d8393a'}"/></g>
    <path d="${glass}" fill="none" stroke="#c9d2c0" stroke-opacity="0.6" stroke-width="3"/><path d="M19 108 C18 132 18 150 21 170" stroke="#fff" stroke-opacity="0.5" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M45 34 V56" stroke="#fff" stroke-opacity="0.4" stroke-width="4" stroke-linecap="round"/>
    <path d="M35 6 H65 L62 32 H38 Z" fill="#7a5532"/><path d="M35 6 H65 L64 14 H36 Z" fill="#a67c4c"/><rect x="33" y="26" width="34" height="7" rx="3" fill="#cfd6c4" fill-opacity="0.55"/></svg><b>${v}</b><span>${word}</span></div>`;
}
