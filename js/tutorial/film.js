// PARAXITICAL — the film before the opening, 65 seconds: the Lord's own voice tells who he is, that his children (worms of his soul)
// betrayed him, which three must die, and what their hearts are to him (Yuval's text and voice, December 27). It was filmed with the
// game's own models and sets (tools/film/sons). It ends on the worm falling out of the Eye as a tear: in the green flash where it lands
// the game takes over, and the same worm lies on the game's own field (tear.js). The game builds the field behind it, so nothing is
// waited for twice.
// No film (an old browser, no network): it is `lost`, and the Eye in the game's sky says the story in a few words (tear.js).
import { AUDIO, playMusic, stopMusic } from '../engine/audio.js';
import { LOOK25 } from '../sculpt/flag.js';

const SRC = 'assets/film/opening.mp4';
const END = 64.85, MELT = 0.6, TAIL = 1.4; // seconds: the flash, where the tear lands; how long the picture fades over the field; how long the last words go on
const PATIENCE = 8, WARM = 14;       // how long a picture that stands still is waited for; pictures the game draws behind it, so that its programs are ready
// what he says, written under the picture: from, until, the words, 1 = big (the times of the recorded voice: tools/film/sons/cues.json)
const SAID = [[1.2, 2.24, 'Worm...'], [2.26, 3.83, 'Little parasite...'], [3.85, 5.35, 'My son...'], [5.49, 8.45, 'You are the last of my loyal servants.'], [8.47, 10.4, 'My power is waning.'],
  [10.63, 12.23, 'Others like you,'], [12.25, 14.05, 'my sons and daughters,'], [14.16, 15.65, 'have betrayed me.'], [15.82, 17.41, 'They use my power,'], [17.43, 18.61, 'MY CREATION,', 1], [18.63, 20.05, 'AGAINST ME!', 1],
  [20.18, 23.4, 'The tethers of my soul still lie in them.'], [23.45, 25.36, 'I NEED them back.'], [25.6, 28.11, 'Or else I will fade to nothing.'], [28.13, 30.75, 'There are three who must die.'],
  [30.81, 32.42, 'The Mother of Hooks.', 1], [32.53, 34.3, 'The Flesh Colossus.', 1], [34.41, 35.8, 'The Bell Abbot.', 1], [35.96, 38.62, 'You are my secret weapon, son.'], [38.64, 43.35, 'The only one of my kin blessed with true, endless potential.'],
  [43.5, 45.3, 'Grow strong.', 1], [45.57, 48.95, 'And rip the beating hearts from their bodies.'], [49.1, 53.28, 'Rid the world of these filthy sacks of meat'], [53.3, 55.65, 'I once called my children.'],
  [55.83, 57.94, 'And I will make you the herald'], [57.96, 60.85, 'of the new world that is to come.'], [61.03, 63, 'Go, worm!', 1], [63.22, 65.64, 'And find your host.']];
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

let ready = null; // the film on its way, asked for while the title is up
export function preloadFilm() {
  if (ready || !LOOK25) return ready;
  const v = document.createElement('video'); if (!v.canPlayType?.('video/mp4; codecs="avc1.64001f, mp4a.40.2"')) return null;
  v.preload = 'auto'; v.playsInline = true; v.disablePictureInPicture = true; v.src = SRC; v.load();
  return ready = v;
}

// app.film while it is on: { over, skipped, lost, met }. Null when there is none to show
export function startFilm(app) {
  const v = preloadFilm(); ready = null; if (!v) return null;
  const el = document.createElement('div'); el.className = 'film'; el.append(v);
  el.insertAdjacentHTML('beforeend', '<div class="film-say"></div><button class="film-skip">Skip ▸▸</button>');
  const say = el.querySelector('.film-say'), skip = el.querySelector('.film-skip');
  let still = 0, last = -1, warm = 0, k = 0, line = null, bus = null;
  const away = () => { if (F.el && !F.skipped && !F.lost) document.hidden ? v.pause() : v.play().catch(() => {}); };
  const words = () => { const t = v.currentTime, s = SAID.find(([a, z]) => t >= a && t < z) || null; if (s === line) return; line = s; say.textContent = s ? s[2] : ''; say.className = 'film-say' + (s ? ' in' : '') + (s?.[3] ? ' big' : ''); };
  const over = (how) => {
    if (F.over) return; F.over = true; if (how) F[how] = true;
    if (!F.lost && app.game.run) { app.game.run.film = true; app.game.saveRun(); } // (once in a run: a reload goes on from the tear)
    skip.remove();
    if (how) { v.pause(); say.remove(); if (bus) bus.gain.setTargetAtTime(0, AUDIO.ctx.currentTime, 0.08); }
  };
  // it fades over the game's own field; after its real end the voice and its last words go on for a moment. By itself: the scene under it
  // may be over before it is
  const melt = (dt) => {
    k += dt; const cut = F.skipped || F.lost, u = k / (cut ? 0.45 : MELT); if (!cut) words();
    el.style.backgroundColor = `rgba(0,0,0,${1 - ease(u * 1.4)})`; v.style.opacity = 1 - ease(u); if (u >= 1) el.style.pointerEvents = 'none';
    if (k >= (cut ? 0.45 : TAIL)) F.end();
  };
  const F = app.film = {
    over: false, skipped: false, lost: false, met: false, el,
    // every frame, before the game's own: true while there is no need to draw the game
    tick(dt) {
      if (F.over) { if (app.state !== 'crawl') F.end(); else if (F.met) melt(dt); return false; } // (met: the field under it is ready, tear.js)
      const t = v.currentTime; still = t === last && !document.hidden ? still + dt : 0; last = t;
      if (v.error || still > PATIENCE) over(t > 1 ? 'skipped' : 'lost'); // (stuck in the middle: go on from the tear)
      else if (t >= END || v.ended) over();
      if (t > 0.8) skip.classList.add('in');
      words();
      return !F.over && (app.state !== 'crawl' || ++warm > WARM);
    },
    end() { over(); if (!F.el) return; if (app.film === F) app.film = null; document.removeEventListener('visibilitychange', away); F.el.remove(); F.el = null; v.pause(); v.removeAttribute('src'); v.load(); bus?.disconnect(); if (app.audioOn) playMusic(app.music); },
  };
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); app.wakeAudio(); }); // (a click on the film is not a click on the field behind it)
  skip.addEventListener('click', () => over('skipped'));
  document.body.append(el); document.addEventListener('visibilitychange', away);
  stopMusic();
  if (AUDIO.ctx) try { bus = AUDIO.ctx.createGain(); bus.gain.value = AUDIO.sfx; bus.connect(AUDIO.master); AUDIO.ctx.createMediaElementSource(v).connect(bus); } catch (e) { bus = null; } // through the game's own volume and mute
  v.play().catch(() => { if (!document.hidden) over('lost'); });
  return F;
}
