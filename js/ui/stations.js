// PARAXITICAL — UI, the town's places: which of them the player has never opened. Those glow NEW until the first visit.
// There used to be a card on every door that said what the place is for (December 19). Now only the Black
// Well has one, a little scene without text: a first run's town opens one place at a time instead (Game.openNext).
// Shown once per profile (meta.seenTips.station_<id>). The opening's own places count as seen (js/tutorial/opening.js).
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { GLYPH } from './glyphs.js';
import { lessonScene } from './spellscenes.js';

// the places that glow until they are opened, in the order a new player usually meets them
export const STATIONS = ['missions', 'worm', 'armourer', 'weaponsmith', 'apothecary', 'host', 'ledger', 'leave', 'achievements'];

export class UIStations {
  stationSeen(id) { return !STATIONS.includes(id) || !!this.game.meta.seenTips?.['station_' + id]; }
  // open a place for the first time. Returns true when its scene took over (it opens the place after).
  stationIntro(id, open) {
    if (this.stationSeen(id)) return false;
    const g = this.game, seen = g.meta.seenTips = g.meta.seenTips || {};
    seen['station_' + id] = true; g.saveMeta();
    if (id !== 'leave') return false;
    this.wellScene(open);
    return true;
  }
  // the Black Well: out of an old body, through the well, into a new one; and what comes back
  wellScene(done) {
    this.teachCards([{ t: 'LEAVE BEFORE IT DIES', body: `${lessonScene('well')}<div class="tc-row well-row"><div class="tc-i ess">${GLYPH.essence}<b>+40%</b></div></div>` }], done);
  }
}
