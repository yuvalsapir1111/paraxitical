// PARAXITICAL — the film of each great one, some twenty seconds: the Lord tells, in Yuval's words and voice (December 29), who this child of his
// was, how it became what it is, and that it now sends its people after you. The picture shows just that, and everybody of its land is in it.
// Filmed with the game's own models and sets (tools/film/falls). It plays when its land opens on the map: the next time the map is opened, once in a profile
// (UI.panelMissions): the Mother's on the first map, the Colossus' after she has fallen, the Abbot's after him. The great one's own job on the board
// shows it again to whoever asks (js/ui/panels.js). A click on Skip, or Esc, ends it.
// No film (an old browser, no network, the old look): the map simply opens.
// And the last film, when the third of them is dead (startWinFilm, words approved December 30): the Lord is whole again. It takes the place of the third
// worm's way home (js/ui/story.js soulHome), and the victory screen (js/ui/victory.js), which can show it again, comes out of its last dark.
import { AUDIO, playMusic, stopMusic } from '../engine/audio.js';
import { LOOK25 } from '../sculpt/flag.js';

const PATIENCE = 6, WARM = 14, MELT = 0.6; // seconds a picture that stands still is waited for; pictures the game draws behind it, so that its programs are ready; seconds it takes to clear
// what he says, written under the picture: from, until, the words, 1 = big (the times of the recorded voice, 0.6 s into the film)
const FILMS = {
  motherHooks: { src: 'mother', of: 'her', said: [[0.6, 2.4, 'The Mother of Hooks.', 1], [2.8, 4.45, 'My first daughter.'], [4.75, 8.78, 'Strung up and thrown into the ocean by raving madmen.'], [9.08, 10.98, 'Her power was corrupted,'],
    [11.05, 13.2, 'and she came out changed,'], [13.3, 16.75, 'drunk with influence over the creatures of the sea.'], [17, 21.15, 'Now she sends all that has drowned after you.']] },
  choirColossus: { src: 'colossus', of: 'his', said: [[0.6, 2.95, 'The Flesh Colossus.', 1], [3.38, 5.9, 'The frailest of my sons.'], [6.28, 8.55, 'He took the body of a monk.'], [8.85, 12.3, 'But religion is the most corrupting of powers.'],
    [12.6, 14.55, 'In his hunger for faith,'], [14.63, 17.4, 'he swallowed his entire monastery.'], [17.74, 19.72, 'Now he spits them out'], [19.8, 21.9, 'and sends them after you.']] },
  bellAbbot: { src: 'abbot', of: 'his', said: [[0.6, 2.7, 'My favourite child...'], [2.98, 4.45, 'He used to be.'], [4.9, 7.7, 'The Bell Abbot, he calls himself.', 1], [8.08, 10.2, 'He took the body of the Pope.'], [10.46, 11.75, 'But the influence,'],
    [11.8, 13.65, 'he wanted for himself.'], [13.95, 17.7, 'The filthy maggot named himself a new god.'], [18.08, 21, 'Now he sends his knights after you.']] },
  // (no voice is recorded for it yet, so these times are the pictures' own: tools/film/js/film/win.js)
  win: { src: 'win', soon: true, said: [[0.9, 1.9, 'Worm...'], [2.3, 3.3, 'My son.'], [3.7, 4.9, 'It is done.'], [5.6, 7.8, 'The Mother of Hooks is silent.'], [8.5, 10.4, 'The Flesh Colossus is meat.'], [11, 13.9, 'And the bell of the Abbot will never ring again.'],
    [14.5, 15.5, 'Three hearts.'], [15.8, 17.5, 'Three tethers of my soul.'], [18.1, 20.6, 'I feel them... coming home.'], [21.05, 23.6, 'I AM WHOLE AGAIN!', 1], [24.8, 27, 'All their lives they prayed to the sky.'], [27.6, 29.9, 'They never asked what was looking back.'],
    [30.3, 31.9, 'Now it opens.'], [32.6, 33.8, 'Let them kneel.'], [34.1, 35.4, 'Let them scream.'], [35.7, 37.5, 'Let them be hosts.'], [38.1, 40.4, 'You were the last of my servants.'], [40.95, 43.3, 'Rise as the first of my heralds.'], [44.1, 46.4, 'And show them their god.']] },
};
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

const ready = {}; // the films on their way, by great one
// only the great one himself has one, not the shades of him that hard jobs and the tower send
export const hasFilm = (m) => LOOK25 && !!m?.decree && !!FILMS[m.boss];
function load(id) {
  if (ready[id]) return ready[id];
  const v = document.createElement('video'); if (!v.canPlayType?.('video/mp4; codecs="avc1.64001f, mp4a.40.2"')) return null;
  v.preload = 'auto'; v.playsInline = true; v.disablePictureInPicture = true; v.src = `assets/film/${FILMS[id].src}.mp4`; v.load();
  return ready[id] = v;
}
const lost = new Set(); // the films that would not play: not tried again until the page is loaded again
const due = (app, m) => hasFilm(m) && !lost.has(m.boss) && !app.game.meta.falls?.includes(m.boss);
// the film of the land the road now goes through
export const landFilm = (g) => { const S = g.decree.steps; return { decree: true, boss: S[Math.min(g.run.decreeStep, S.length - 1)].boss }; };
export function preloadBossFilm(app, m) { if (due(app, m)) load(m.boss); }
export const filmName = (m) => `Watch ${FILMS[m.boss].of} story`;

// once: not if it has been seen. then: when it is over, before it clears
export function startBossFilm(app, m, { once = false, then = null } = {}) {
  if (!hasFilm(m) || (once && !due(app, m))) return null;
  return show(app, m.boss, (seen) => { if (seen && due(app, m)) { (app.game.meta.falls ||= []).push(m.boss); app.game.saveMeta(); } then?.(); });
}
// the end of the road of the three traitors. then(seen): seen = false when it would not play
export const hasWinFilm = () => LOOK25 && !FILMS.win.soon && !lost.has('win'); // (soon: it is still being made)
export function preloadWinFilm() { if (hasWinFilm()) load('win'); }
export const startWinFilm = (app, then) => (hasWinFilm() ? show(app, 'win', then) : null);

// app.film while it is on (js/main.js asks it every frame, before the game)
function show(app, id, then) {
  if (app.film) return null; const v = load(id); if (!v) return null; delete ready[id];
  const said = FILMS[id].said, el = document.createElement('div'); el.className = 'film'; el.append(v);
  el.insertAdjacentHTML('beforeend', '<div class="film-say"></div><button class="film-skip">Skip ▸▸</button>');
  const say = el.querySelector('.film-say'), skip = el.querySelector('.film-skip'); let still = 0, last = -1, warm = 0, k = 0, line = null, bus = null;
  const away = () => { if (!F.over) document.hidden ? v.pause() : v.play().catch(() => {}); };
  const words = (t) => { const s = said.find(([a, z]) => t >= a && t < z) || null; if (s === line) return; line = s; say.textContent = s ? s[2] : ''; say.className = 'film-say' + (s ? ' in' : '') + (s?.[3] ? ' big' : ''); };
  const over = () => {
    if (F.over) return; F.over = true; el.style.pointerEvents = 'none'; skip.remove(); say.remove(); window.removeEventListener('keydown', keys, true); document.removeEventListener('visibilitychange', away);
    if (bus) bus.gain.setTargetAtTime(0, AUDIO.ctx.currentTime, 0.12); if (app.audioOn) playMusic(app.music);
    const seen = v.currentTime > 0.5; if (!seen) lost.add(id); then?.(seen);
  };
  // (no key reaches what is behind it, and the Enter that opened the map, still held, does not skip it)
  const keys = (e) => { e.stopImmediatePropagation(); if (!e.repeat && ['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); if (v.currentTime > 0.8 || v.error) over(); } };
  const F = app.film = {
    over: false, el,
    tick(dt) { // true while there is no need to draw the game
      if (F.over) { k += dt; const u = k / MELT; v.style.opacity = 1 - ease(u * 1.5); el.style.backgroundColor = `rgba(0,0,0,${1 - ease(u)})`; if (u >= 1) F.end(); return false; }
      const t = v.currentTime; still = t === last && !document.hidden ? still + dt : 0; last = t; if (v.error || v.ended || still > PATIENCE) { over(); return false; }
      if (t > 0.8) skip.classList.add('in'); words(t); return ++warm > WARM;
    },
    end() { over(); if (app.film === F) app.film = null; el.remove(); v.pause(); v.removeAttribute('src'); v.load(); bus?.disconnect(); },
  };
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); app.wakeAudio(); }); // (a click on the film is not a click on what is behind it)
  skip.addEventListener('click', over); window.addEventListener('keydown', keys, true); document.addEventListener('visibilitychange', away); document.body.append(el); stopMusic();
  if (AUDIO.ctx) try { bus = AUDIO.ctx.createGain(); bus.gain.value = AUDIO.sfx; bus.connect(AUDIO.master); AUDIO.ctx.createMediaElementSource(v).connect(bus); } catch (e) { bus = null; } // through the game's own volume and mute
  v.play().catch(() => { if (!document.hidden) over(); });
  return F;
}
