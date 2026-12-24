// PARAXITICAL 3D — the sculpted look is the game's look (docs/25d-remake-plan.md); ?look=classic brings back the
// old block-and-paint bodies, the painted town and the flat renderer.
export const LOOK25 = !(typeof location !== 'undefined' && /[?&]look=classic\b/.test(location.search));
// the fight camera's zoom (its angle and lens are BOX in js/engine/render.js)
export const BATTLE_ZOOM = LOOK25 ? 0.76 : 1.12;
