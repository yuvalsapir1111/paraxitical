// PARAXITICAL — UI, the town's places explain themselves: the first time each one is opened, a card or two say what it
// is for, then the place opens (December 19, Omer). Pictures and single words since December 23: nobody read the lines.
// Shown once per profile (meta.seenTips.station_<id>). Until then the place glows. The places the opening itself leads
// through count as seen (js/tutorial/opening.js).
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { SKILL_TREE } from '../game/data.js';
import { SPELL_ICON } from './icons.js';
import { GLYPH } from './glyphs.js';

// the places that have an intro, in the order a new player usually meets them
export const STATIONS = ['missions', 'worm', 'armourer', 'weaponsmith', 'apothecary', 'host', 'ledger', 'leave'];

export class UIStations {
  stationSeen(id) { return !STATIONS.includes(id) || !!this.game.meta.seenTips?.['station_' + id]; }
  // the cards for one place; strings are the picture cards in teachCards (js/ui/lessons.js)
  stationCards(id) {
    const g = this.game, r = g.run, A = '<div class="tc-arrow">➜</div>';
    const row = (...items) => `<div class="tc-row">${items.join(A)}</div>`;
    const i = (icon, label, cls = '', b = '') => `<div class="tc-i ${cls}">${icon}${b ? `<b>${b}</b>` : ''}<span>${label}</span></div>`;
    const dies = `<div class="tc-note">${GLYPH.skull} the body dies, its gear dies with it</div>`;
    const card = (t, body) => ({ t, body, stay: true });
    const cheapest = Object.keys(SKILL_TREE).filter(k => !(r.spells[k] > 0)).sort((a, b) => SKILL_TREE[a].cost - SKILL_TREE[b].cost)[0];
    switch (id) {
      case 'missions': return ['years'];
      case 'worm': return [card('THE CATHEDRAL', row(i(GLYPH.might, 'fight'), i('<span class="tc-xp">XP</span>', 'earn', 'ess'), i(SPELL_ICON[cheapest] || SPELL_ICON.ground, 'learn', 'ess')))];
      case 'armourer': return [card('THE ARMOURER', row(i(GLYPH.essence, 'pay', 'ess'), i(GLYPH.shield, 'guard', '', GLYPH.up), i(GLYPH.vigor, 'health', '', GLYPH.up)) + dies)];
      case 'weaponsmith': return [card('THE WEAPONSMITH', row(i(GLYPH.essence, 'pay', 'ess'), i(GLYPH.dmg, 'hits harder', '', GLYPH.up)) + dies)];
      case 'apothecary': return [card('THE APOTHECARY', row(i(GLYPH.essence, 'pay', 'ess'), i(GLYPH.might, 'one fight only', '', GLYPH.up)))];
      case 'host': return ['aging'];
      case 'ledger': return ['goal'];
      case 'leave': return ['leave'];
    }
    return [];
  }
  // open a place: its intro first if it was never seen. Returns true when the intro took over (it opens the place after).
  stationIntro(id, open) {
    if (this.stationSeen(id)) return false;
    const g = this.game, seen = g.meta.seenTips = g.meta.seenTips || {};
    seen['station_' + id] = true; g.saveMeta();
    const cards = this.stationCards(id);
    if (!cards.length) return false;
    this.teachCards(cards, open);
    return true;
  }
}
