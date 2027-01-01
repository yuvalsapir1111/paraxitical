// PARAXITICAL — the three stages of a body's life, drawn (January 1, Ofek): Prime from 20, Elder from 40, Withered from 60 (STAGES in
// js/game/data.js). A small plate with a candle that burns lower in each of them, wherever a body is shown. Styles: css/shared.css (.lstage)
import { STAGES, stageOf } from '../game/data.js';

const TOP = { prime: 9, elder: 16, withered: 23 }; // where the wax ends
const candle = (id) => { const y = TOP[id], k = id === 'withered' ? 0.7 : 1; return `<svg viewBox="0 0 20 32" aria-hidden="true"><path d="M5 ${y + 1} Q10 ${y - 1.5} 15 ${y + 1} V29 H5 Z" fill="currentColor"/><path d="M2 29 H18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path transform="translate(10 ${y - 1}) scale(${k})" d="M0 0 C-4 -1 -3.4 -5 0 -9 C3.4 -5 4 -1 0 0 Z" fill="#ffc45a"/></svg>`; };
// +10%, −5%: what the stage does to Power and Health
export const stageGives = (s) => { const p = Math.round((s.mul - 1) * 100); return (p > 0 ? '+' : '−') + Math.abs(p) + '%'; };
export function stageTag(age, cls = '') {
  const s = stageOf(age);
  return `<span class="lstage s-${s.id} ${cls}" data-tip="${s.name}, ages ${s.ages}: ${stageGives(s)} Power and Health">${candle(s.id)}<b>${s.name}</b></span>`;
}
// a line of life with its stages in their colours, as a background
export const stageStrip = (span) => {
  const at = (v) => Math.min(100, v / span * 100).toFixed(1) + '%', [a, b] = [at(STAGES[1].from), at(STAGES[2].from)];
  return `linear-gradient(90deg, #6f8a3c 0 calc(${a} - 2px), #120c08 0 ${a}, #b8772e 0 calc(${b} - 2px), #120c08 0 ${b}, #8e2a24 0)`;
};
// the road of a whole life, for the lesson: three plates on it, at 20, 40 and 60, and a skull at its end
export const stageRoad = () => `<div class="st-road">${STAGES.map(s => `<div class="st-stop s-${s.id}"><u>${s.from}</u>${stageTag(s.from)}<em>${stageGives(s)}</em></div>`).join('<i class="st-way"><i></i></i>')}</div>`;
