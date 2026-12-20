// PARAXITICAL — UI, the town's places explain themselves: the first time each one is opened, a card or two say what it
// is for, then the place opens (December 19, Omer: the station tutorials are split from the basic tutorial fights).
// Shown once per profile (meta.seenTips.station_<id>); a new tutorial run shows them again. Until then the place glows.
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
    const say = (...lines) => lines.map(l => `<div class="tc-say">${l}</div>`).join('');
    const card = (t, body) => ({ t, body, stay: true });
    const cheapest = Object.keys(SKILL_TREE).filter(k => !(r.spells[k] > 0)).sort((a, b) => SKILL_TREE[a].cost - SKILL_TREE[b].cost)[0];
    switch (id) {
      case 'missions': return [card('THE MISSION BOARD', row(i(GLYPH.might, 'pick a job'), i(GLYPH.hourglass, 'years pass'), i(GLYPH.essence, 'get paid', 'ess'))
        + say('Pick one job and fight. <b>Easy</b> jobs cost few years and pay little; <b>hard</b> ones pay more and cost more years.', 'Each poster says how dangerous it is <b>for this body</b>.')), 'years'];
      case 'worm': return [card('THE CATHEDRAL', row(i(GLYPH.might, 'win fights'), i(`<span class="tc-xp">XP</span>`, 'you earn XP', 'ess'), i(SPELL_ICON[cheapest] || SPELL_ICON.ground, 'learn a gift', 'ess'))
        + say('Every fight gives the worm <b>XP</b>. Spend it here to learn <b>new gifts</b> (spells).', 'Each gift needs the one above it. Your XP is the big number at the top.'))];
      case 'armourer': return [card('THE ARMOURER', row(i(GLYPH.essence, 'pay essence', 'ess'), i(GLYPH.shield, 'more guard'), i(GLYPH.vigor, 'more health'))
        + say('Armour for <b>this body</b>: it takes less damage and lives longer in a fight.', 'Gear dies with the body. A new body starts bare.'))];
      case 'weaponsmith': return [card('THE WEAPONSMITH', row(i(GLYPH.essence, 'pay essence', 'ess'), i(GLYPH.dmg, 'hits harder'))
        + say('A better weapon makes <b>this body</b> hit harder. It fights on its own, so this is its strength, not yours.', 'Gear dies with the body.'))];
      case 'apothecary': return [card('THE APOTHECARY', row(i(GLYPH.essence, 'pay essence', 'ess'), i(GLYPH.might, 'one fight', '', GLYPH.up))
        + say('A potion helps for <b>the next fight only</b>. One at a time.'))];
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
