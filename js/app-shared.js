// PARAXITICAL — constants and helpers the App's files share (js/main.js and its parts in js/tutorial).
import { WORLDS } from './game/data.js';
// the 3D hamlet's camera: the whole square in view, the eye in the sky over the cathedral
export const TOWN_ZOOM = 0.7, TOWN_CAMY = 5.5, TOWN_LOOK = 6.6;
export const MENU_PALETTE = WORLDS[0].palette;
export function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
