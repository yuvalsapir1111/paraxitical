// PARAXITICAL — the Tower's film, eighteen seconds: a climb, shown (December 30, Omer: "more showing than text", for somebody who has never played a game).
// The Tower stands cut open. A floor won fills the green jar, a second fills it more; then the choice, and both ends of it: he leaves and has it all, or he climbs, dies and it breaks.
// It plays the first time the Tower's door is opened (UI.panelTower), and again for whoever asks there. Filmed with the game's own models (tools/film/js/film/tower.js).
// Above the picture stands the prize in the game's own numbers: what the first two floors pay. No film (an old browser, no network): the page tells the same by itself.
import { filmVideo, runFilm } from './bossfilm.js';
import { GLYPH } from './glyphs.js';

// from, until (seconds), the words, 1 = big, or big in a colour
const SAID = [[0.4, 2.2, 'The Tower', 1], [2.4, 4.95, 'Win a floor. Win a prize.', 1], [5.1, 8.5, 'Go higher. Win more.', 1], [8.65, 11.15, 'Now you choose', 1], [11.3, 13.75, 'Leave: you keep it all', 'good'], [13.9, 16.1, 'Climb: win more...', 1], [16.3, 18.3, '...or die and lose it all', 'bad']];
const FIRST = 4.15, SECOND = 7.95, WAYS = [9.3, 10.15, 11.2], KEPT = 12.5, AGAIN = 13.83, GONE = 16.7; // when the jar fills, the two ways light up (and go), it is his, he is back inside, and it breaks
let ready = null, lost = false;
export function preloadTowerFilm(app) { if (!ready && !lost && !app.game.meta.seenTips?.towerFilm) ready = filmVideo('tower'); }
export function startTowerFilm(app, then = null) {
  if (app.film || lost) return null; const v = ready || filmVideo('tower'); ready = null; if (!v) return null;
  const g = app.game, one = g.towerPrize(1).le, two = one + g.towerPrize(2).le; let had = -1, state = '';
  const each = (t, el) => {
    const m = el.querySelector('.tf-prize'), n = t < FIRST ? 0 : t < SECOND ? one : t < GONE ? two : 0, s = t >= GONE ? 'gone' : t >= KEPT && t < AGAIN ? 'kept' : '';
    if (n !== had) { m.querySelector('b').textContent = n; m.classList.remove('up'); if (n > had && had >= 0) { void m.offsetWidth; m.classList.add('up'); } had = n; }
    if (s !== state) { m.classList.remove('gone', 'kept'); if (s) m.classList.add(s); state = s; }
    el.querySelector('.tf-leave').classList.toggle('in', t >= WAYS[0] && t < WAYS[2]); el.querySelector('.tf-climb').classList.toggle('in', t >= WAYS[1] && t < WAYS[2]);
  };
  const F = runFilm(app, v, { said: SAID, each, then: (played) => { if (!played) lost = true; F?.el.querySelectorAll('.tf-prize, .tf-way').forEach(e => e.remove()); then?.(played); } });
  F.el.classList.add('tower-film');
  F.el.insertAdjacentHTML('beforeend', `<div class="tf-prize"><small>Prize</small><i>${GLYPH.essence}</i><b>0</b><em>✓</em></div><div class="tf-way tf-climb">Climb?</div><div class="tf-way tf-leave">Leave?</div>`);
  return F;
}
