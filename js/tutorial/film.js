// PARAXITICAL — the film before the opening, 65 seconds: the Lord's own voice tells who he is, that his children (worms of his soul)
// betrayed him, which three must die, and what their hearts are to him (Yuval's text and voice, December 27). It was filmed with the
// game's own models and sets (tools/film/sons). Its last picture is the Eye with a tear in it, and that Eye becomes the game's own: the storm round it
// draws in, the field of the tutorial comes out behind it, and the Eye shrinks into its place in the game's sky, weeping (December 28, Ofek; before, the
// film showed the fall itself over the hamlet, and its green flash cut to another place). The voice goes on over it; the tear with the worm in it is the
// game's (tear.js). The game builds the field behind the film, so nothing is waited for twice.
// No film (an old browser, no network): it is `lost`, and the Eye in the game's sky says the story in a few words (tear.js).
import { AUDIO, playMusic, stopMusic } from '../engine/audio.js';
import { LOOK25 } from '../sculpt/flag.js';

const SRC = 'assets/film/opening.mp4';
const PASS = 59.95, HOLD = 60.72, WEEPS = 61.15, LAST = 65.75; // seconds of the film: its Eye sets out for the game's sky; the last picture of that shot; the tear begins to grow (so that it lands where the film has the sound of it); the last word is over
const MOVE = 1.75, BLEND = 0.5;      // seconds: how long the Eye is on its way, and how long it takes to sink behind the trees of the game's field once it is there
const EYE = { x: 0.502, y: 0.489, w: 0.3146 }; // the Eye in that last picture: the line between its corners, and half its width, in parts of the picture
const PATIENCE = 8, WARM = 14;       // how long a picture that stands still is waited for; pictures the game draws behind it, so that its programs are ready
// what he says, written under the picture: from, until, the words, 1 = big (the times of the recorded voice: tools/film/sons/cues.json)
const SAID = [[1.2, 2.24, 'Worm...'], [2.26, 3.83, 'Little parasite...'], [3.85, 5.35, 'My son...'], [5.49, 8.45, 'You are the last of my loyal servants.'], [8.47, 10.4, 'My power is waning.'],
  [10.63, 12.23, 'Others like you,'], [12.25, 14.05, 'my sons and daughters,'], [14.16, 15.65, 'have betrayed me.'], [15.82, 17.41, 'They use my power,'], [17.43, 18.61, 'MY CREATION,', 1], [18.63, 20.05, 'AGAINST ME!', 1],
  [20.18, 23.4, 'The tethers of my soul still lie in them.'], [23.45, 25.36, 'I NEED them back.'], [25.6, 28.11, 'Or else I will fade to nothing.'], [28.13, 30.75, 'There are three who must die.'],
  [30.81, 32.42, 'The Mother of Hooks.', 1], [32.53, 34.3, 'The Flesh Colossus.', 1], [34.41, 35.8, 'The Bell Abbot.', 1], [35.96, 38.62, 'You are my secret weapon, son.'], [38.64, 43.35, 'The only one of my kin blessed with true, endless potential.'],
  [43.5, 45.3, 'Grow strong.', 1], [45.57, 48.95, 'And rip the beating hearts from their bodies.'], [49.1, 53.28, 'Rid the world of these filthy sacks of meat'], [53.3, 55.65, 'I once called my children.'],
  [55.83, 57.94, 'And I will make you the herald'], [57.96, 60.85, 'of the new world that is to come.'], [61.03, 63, 'Go, worm!', 1], [63.22, 65.64, 'And find your host.']];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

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
  // skipped or lost: it fades over the game's own field
  const melt = (dt) => {
    k += dt; const u = k / 0.45; el.style.backgroundColor = `rgba(0,0,0,${1 - ease(u * 1.4)})`; v.style.opacity = 1 - ease(u); if (u >= 1) F.end();
  };
  // its Eye becomes the Eye in the game's sky. The film's pictures are drawn on a canvas and cut out round the Eye, closer and closer: the storm draws in and
  // the field comes out. Then the canvas carries the Eye to its place in that sky, gives its picture to the game to hang there (behind the trees, tear.js)
  // and is gone. The film itself plays on unseen, for the voice and its last words
  let sheet = null, pen = null, still0 = null, drawn = false, given = false;
  const pass = (dt) => {
    if (!sheet) { sheet = document.createElement('canvas'); sheet.width = v.videoWidth || 1280; sheet.height = v.videoHeight || 720; still0 = sheet.cloneNode(); pen = sheet.getContext('2d'); el.prepend(sheet); }
    words(); k += dt; k = Math.max(k, v.currentTime - PASS); const t = k / MOVE, W = sheet.width, H = sheet.height, gone = clamp((k - MOVE * 0.88) / BLEND, 0, 1);
    if (v.currentTime >= LAST || v.ended || v.error || k > LAST - PASS + 4) return F.end();
    if (gone >= 1) { if (sheet.isConnected) { sheet.remove(); el.style.pointerEvents = 'none'; } return; }
    if (v.currentTime < HOLD) { still0.getContext('2d').drawImage(v, 0, 0, W, H); drawn = true; }
    if (!drawn) { k = MOVE + BLEND; el.style.backgroundColor = 'transparent'; v.style.visibility = 'hidden'; return; } // (a computer so slow that it missed the shot: the game's own Eye is there)
    // (first the cut closes until the picture's own edges are out of it, and only then the picture moves)
    const g = ease((t - 0.26) / 0.7), r = W * (t < 0.3 ? 1.02 - 0.57 * ease(t / 0.3) : 0.45 - 0.065 * ease((t - 0.3) / 0.55)), soft = pen.createRadialGradient(0, 0, r * 0.7, 0, 0, r);
    pen.globalCompositeOperation = 'copy'; pen.drawImage(still0, 0, 0);
    soft.addColorStop(0, '#000'); soft.addColorStop(1, 'transparent'); pen.globalCompositeOperation = 'destination-in'; pen.save(); pen.translate(EYE.x * W, EYE.y * H); pen.scale(1, 0.6); pen.fillStyle = soft; pen.fillRect(-2 * W, -3 * H, 4 * W, 6 * H); pen.restore();
    if (gone > 0 && !given) { given = true; F.hang(sheet, EYE); }
    // (the picture covers the window, like the film: where its Eye is in there, and where the game's is)
    const c = Math.max(innerWidth / W, innerHeight / H), x = innerWidth / 2 + (EYE.x - 0.5) * W * c, y = innerHeight / 2 + (EYE.y - 0.5) * H * c, to = F.eyeAt(), s = 1 + (to[2] / (EYE.w * W * c) - 1) * g;
    Object.assign(sheet.style, { left: `${(innerWidth - W * c) / 2}px`, top: `${(innerHeight - H * c) / 2}px`, width: `${W * c}px`, height: `${H * c}px`, transformOrigin: `${EYE.x * 100}% ${EYE.y * 100}%` }); sheet.style.transform = `translate(${(to[0] - x) * g}px, ${(to[1] - y) * g}px) scale(${s})`; sheet.style.opacity = 1 - ease(gone);
    v.style.visibility = 'hidden'; el.style.backgroundColor = 'transparent';
  };
  const F = app.film = {
    over: false, skipped: false, lost: false, met: false, el,
    eyeAt: null, // the middle of the Eye in the game's sky and half its width, in pixels; and hang(picture, where the Eye is in it): both set by tear.js
    weeps: () => v.currentTime - WEEPS, // seconds since the tear began to grow, by the film's own clock: the fall keeps time with the voice
    // every frame, before the game's own: true while there is no need to draw the game
    tick(dt) {
      if (F.over) { if (app.state !== 'crawl') F.end(); else if (F.met) (F.skipped || F.lost ? melt : pass)(dt); return false; } // (met: the field under it is ready, tear.js)
      const t = v.currentTime; still = t === last && !document.hidden ? still + dt : 0; last = t;
      if (v.error || still > PATIENCE) over(t > 1 ? 'skipped' : 'lost'); // (stuck in the middle: go on from the tear)
      else if (t >= PASS || v.ended) over();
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
