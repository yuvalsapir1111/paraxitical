// PARAXITICAL — UI, the powers that are always on (PASSIVES in js/game/data.js): the column beside the skill tree.
// Each has a sign, a name and one short line that says what the next purchase gives (or, once there is nothing left to buy, all it gives).
import { PASSIVES } from '../game/data.js';

// six drawn signs in the worm's green: a dark edge, lit from the upper left
const A = 'fill="url(#pgA)" stroke="#04170c" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const D = 'fill="none" stroke="#0c4a26" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const H = 'fill="none" stroke="#f0fff3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".9"';
const PAINT = '<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="pgA" cx=".32" cy=".22" r=".95"><stop offset="0" stop-color="#ecfff0"/><stop offset=".42" stop-color="#9dffb0"/><stop offset=".8" stop-color="#4be383"/><stop offset="1" stop-color="#1f9d52"/></radialGradient><linearGradient id="pgB" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f4fff6"/><stop offset="1" stop-color="#9fd9ae"/></linearGradient></defs></svg>';
const SIGN = {
  toughBody: `<path ${A} d="M32 58 C10 43 5 31 5 21 C5 11 12 6 19 6 C25 6 30 9 32 15 C34 9 39 6 45 6 C52 6 59 11 59 21 C59 31 54 43 32 58Z"/><path ${D} d="M39 20 L33 28 L40 34 L34 43"/><path ${D} stroke-width="2" d="M31.5 22 L39.5 26 M33 33.5 L41 29.5 M33 40.5 L41 38"/><path ${H} d="M12 22 C12 16 15 13 19 12.5"/>`,
  strongArms: `<path ${A} d="M13 13 C12 7 17 4 22 5 L31 7 C36 8 37 14 34 18 C32 20 29 20 27 20 C28 25 27 29 26 33 C31 25 43 22 51 29 C59 36 61 47 59 56 C46 62 25 62 12 55 C5 51 6 42 8 34 C10 26 12 20 13 13Z"/><path ${D} d="M19 12 H31 M19 17 H29"/><path ${D} d="M26 33 C24 37 22 39 18 41 M31 45 C38 50 48 48 52 40"/><path ${H} d="M36 31 C40 28.5 45 29 48 32 M13 36 C12.5 39 12 42 12.5 45"/>`,
  longLife: `<path fill="#0b2a17" stroke="#04170c" stroke-width="2.4" d="M15 10 C15 24 28 27 28 32 C28 37 15 40 15 54 H49 C49 40 36 37 36 32 C36 27 49 24 49 10Z"/><path fill="none" stroke="#8dffa8" stroke-opacity=".75" stroke-width="2" d="M17 11 C17 23 30 27 30 32 C30 37 17 41 17 53 M47 11 C47 23 34 27 34 32 C34 37 47 41 47 53"/><path fill="url(#pgA)" d="M20.5 19 H43.5 C41 25 34 27 32 31.5 C30 27 23 25 20.5 19Z M32 41 C40 43 44 48 44.5 53 H19.5 C20 48 24 43 32 41Z"/><path stroke="#b9ffc8" stroke-width="2" stroke-dasharray="2.5 2.5" d="M32 31 V42"/><path ${A} d="M10 4 H54 V12 H10Z M10 52 H54 V60 H10Z"/><path ${H} stroke-width="2.4" d="M14 7 H30 M14 55 H30"/>`,
  quickSpells: `<path ${A} d="M42 3 L19 35 H31 L23 61 L51 26 H37Z"/><path ${H} d="M38 11 L26.5 28"/><path fill="none" stroke="#8dffa8" stroke-width="3.6" stroke-linecap="round" d="M4 20 H18 M2 31 H12 M5 42 H18"/>`,
  secondChance: `<path fill="none" stroke="#04170c" stroke-width="12.5" stroke-linecap="round" stroke-linejoin="round" d="M23 36 L12 28 L11 14 M41 36 L52 28 L53 14"/><path fill="none" stroke="#7df59a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" d="M23 36 L12 28 L11 14 M41 36 L52 28 L53 14"/><path fill="none" stroke="#b6ffc6" stroke-width="2.6" stroke-linecap="round" d="M7 13 L5 6 M11 11 V3 M15 13 L17.5 6 M49 13 L46.5 6 M53 11 V3 M57 13 L59 6"/><path ${A} d="M20 32 C24 29 40 29 44 32 L42 52 H22Z"/><path ${D} stroke-width="2.2" d="M32 33 V50 M26 37 L32 39 L38 37 M26.5 43 L32 45 L37.5 43"/><path ${A} d="M32 6 C40 6 44 11 44 17 C44 21 42 23 41 25 L40 30 H24 L23 25 C22 23 20 21 20 17 C20 11 24 6 32 6Z"/><path fill="#04170c" d="M24.5 16.5 C24.5 13.5 30 13.5 30 17 C30 21 24.5 21 24.5 16.5Z M34 17 C34 13.5 39.5 13.5 39.5 16.5 C39.5 21 34 21 34 17Z M30.8 23.5 L32 20.8 L33.2 23.5Z"/><path stroke="#04170c" stroke-width="1.6" d="M28 26.5 V30 M32 26.5 V30 M36 26.5 V30"/><path fill="#1a4a2b" stroke="#04170c" stroke-width="2.4" stroke-linejoin="round" d="M2 60 C5 52 12 53 16 49 C21 53 26 47 32 51 C38 47 43 53 48 49 C52 53 59 52 62 60Z"/><path fill="none" stroke="#6fe08c" stroke-width="2" stroke-linecap="round" d="M7 56 C10 53.5 13 54.5 16 52 M36 53 C40 51.5 43 55 48 52"/>`,
  lastMeal: `<path fill="none" stroke="#04170c" stroke-width="10" stroke-linecap="round" d="M40 40 L52 52"/><path fill="url(#pgB)" stroke="#04170c" stroke-width="2.4" stroke-linejoin="round" d="M38 43 L43 38 L52 47 C55 44 61 46 61 51 C61 54 59 55 57 55.5 C57 58 55 61 51.5 61 C46 61 44 55 47 52Z"/><path ${A} d="M8 13 C15 3 32 3 41 13 C50 23 51 36 45 43 C38 50 24 49 14 40 C4 31 2 21 8 13Z"/><path fill="#d8ffe0" stroke="#0c4a26" stroke-width="2.2" d="M36 37 C40 32 45 33 46 37 C46.5 41 43 45 39 45 C35 45 33 41 36 37Z"/><path ${D} d="M22 34 C26 38 29 39 32 39 M33 15 C38 19 41 24 41.5 28"/><path ${H} d="M11 21 C12 15 17 11 23 10.5"/>`,
};
const sign = (id) => `<svg viewBox="0 0 64 64" aria-hidden="true">${SIGN[id]}</svg>`;
export const signBadge = (id) => `<i class="pas-sign">${PAINT}${sign(id)}</i>`;

const FIRE = '<span class="flame"></span>', b = (t, c = '') => `<em class="${c}">${t}</em>`, pc = (x) => Math.round(x * 100) + '%';
const was = (t, on) => on ? `<s>${t}</s>` : ''; // the number it replaces
// n: how many times it was bought, k: how much of it the line speaks of (one purchase, or all of them), e: one purchase
const SAYS = {
  toughBody: (g, n, k, e) => { const h = g.host && g.hostEffective().hpMax; return `${b('+' + (h ? Math.round(h / (1 + e * n) * e * k) : pc(e * k)))} health`; },
  strongArms: (g, n, k, e) => `${b('+' + pc(e * k))} damage`,
  longLife: (g, n, k, e) => `You live ${b('+' + e * k)} years longer`,
  quickSpells: (g, n, k, e) => `${b('−' + pc(e * k))} waiting for spells`,
  secondChance: (g, n) => { const { price, max } = PASSIVES.secondChance, i = Math.min(n, max - 1); return `You die? Back at <em class="tx">half health</em>.<br>Once a fight, ${was('−' + price[n - 1], n && n < max)}${b('−' + price[i], 'bad')}${FIRE}`; },
  lastMeal: (g, n, k, e) => { const m = Math.min(n + 1, PASSIVES.lastMeal.max); return `When you die: ${was('+' + e * n, n && n < m)}${b('+' + e * m)}${FIRE}`; },
};
export function powerRows(g) {
  return PAINT + Object.keys(PASSIVES).map(id => {
    const p = PASSIVES[id], n = g.passive(id), cost = g.passiveCost(id), can = cost != null && g.run.xp >= cost;
    return `<div class="pas-row ${can ? 'can' : ''} ${n ? 'own' : ''}" data-pas="${id}" ${id === 'lastMeal' ? 'title="Never more than the body cost"' : ''}><div class="pas-sign">${sign(id)}</div>
      <div><b class="pas-n">${p.name}</b><div class="pas-d">${SAYS[id](g, n, cost == null ? n : 1, p.each)}</div></div>
      <div class="pas-buy"><span class="rank">${Array.from({ length: p.max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>
        ${cost == null ? '<span class="pas-max">Max</span>' : `<button data-act="pas" data-arg="${id}" ${can ? '' : 'disabled'}>${cost} XP</button>`}</div></div>`;
  }).join('');
}
// when a body has died and Last Meal fed on it: what the worm got out of it (the results, and the end of a tower climb)
export const mealLine = (n) => n > 0 ? `<div class="meal-line">${signBadge('lastMeal')}${PASSIVES.lastMeal.name}<b>+${n}</b>${FIRE}</div>` : '';
