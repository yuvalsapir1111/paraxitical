// PARAXITICAL — the film before the opening, about 16 seconds: three great ones ring three bells, one after the other, and every toll
// burns the Lord's Eye, until it has had enough and its eye fills (December 27, Ofek). It was filmed with the game's own models and
// sets (tools/film). Its last picture then shrinks into the Eye that hangs in the game's own sky, and that Eye weeps the worm
// (tear.js): the tear is seen once. The game builds the field behind it, so nothing is waited for twice.
// No film (an old browser, no network): it is `lost`, and tear.js rings the bells itself, as it did before there was one.
import { AUDIO, SFX, playMusic, stopMusic } from '../engine/audio.js';
import { LOOK25 } from '../sculpt/flag.js';

const SRC = 'assets/film/three-tolls.mp4', W = 1920, H = 1080;
const SAY = [14.4, 15.8], END = 16.84;            // seconds: "I'VE HAD ENOUGH."; its last picture, that turns into the game's Eye
const IRIS = { x: 0.5, y: 0.505, r: 0.1105 };      // where its iris is at the end: the middle and the radius, in parts of the picture's width and height (r: of the width)
const MELT = 1.25, PATIENCE = 5, WARM = 14;       // the turning; how long a picture that stands still is waited for; pictures the game draws behind it, so that its programs are ready
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

let ready = null; // the film on its way, asked for while the title is up
export function preloadFilm() {
  if (ready || !LOOK25) return ready;
  const v = document.createElement('video'); if (!v.canPlayType?.('video/mp4; codecs="avc1.640029, mp4a.40.2"')) return null;
  v.preload = 'auto'; v.playsInline = true; v.disablePictureInPicture = true; v.src = SRC; v.load();
  return ready = v;
}

// app.film while it is on: { over, skipped, lost }. Null when there is none to show
export function startFilm(app) {
  const v = preloadFilm(); ready = null; if (!v) return null;
  const el = document.createElement('div'); el.className = 'film'; el.append(v);
  el.insertAdjacentHTML('beforeend', '<div class="tear-say">I\'VE HAD ENOUGH.</div><button class="film-skip">Skip ▸▸</button>');
  const say = el.querySelector('.tear-say'), skip = el.querySelector('.film-skip');
  let still = 0, last = -1, warm = 0, k = 0, spoke = false, bus = null;
  const away = () => { if (!F.over) document.hidden ? v.pause() : v.play().catch(() => {}); };
  const over = (how) => {
    if (F.over) return; F.over = true; if (how) F[how] = true;
    if (!F.lost && app.game.run) { app.game.run.film = true; app.game.saveRun(); } // (once in a run: a reload goes on from the tear)
    document.removeEventListener('visibilitychange', away); skip.remove(); say.classList.remove('in'); say.classList.add('out');
    if (how) { v.pause(); if (bus) bus.gain.setTargetAtTime(0, AUDIO.ctx.currentTime, 0.08); }
    if (app.audioOn) playMusic(app.music);
  };
  const F = app.film = {
    over: false, skipped: false, lost: false, el,
    // every frame, before the game's own: true while there is no need to draw the game
    tick(dt) {
      if (F.over) { if (app.state !== 'crawl') F.end(); return false; }
      const t = v.currentTime; still = t === last && !document.hidden ? still + dt : 0; last = t;
      if (v.error || still > PATIENCE) over(t > 1 ? 'skipped' : 'lost'); // (stuck in the middle: go on from there)
      else if (t >= END) over();
      if (t > 0.8) skip.classList.add('in');
      if (t >= SAY[0] && !spoke) { spoke = true; SFX.lord(); }
      say.classList.toggle('in', t >= SAY[0] && t < SAY[1]); say.classList.toggle('out', t >= SAY[1]);
      return !F.over && (app.state !== 'crawl' || ++warm > WARM);
    },
    // its last picture goes to where the game's Eye is: the middle of that iris and its radius, in pixels. Answers how much of the game's own Eye shows by then
    melt(dt, x, y, r) {
      if (!F.el) return 1;
      k = Math.min(1, k + dt / (F.skipped || F.lost ? 0.45 : MELT)); el.style.backgroundColor = `rgba(0,0,0,${1 - ease((k - 0.05) * 2.6)})`;
      if (F.skipped || F.lost) v.style.opacity = 1 - ease(k * 1.5);
      else {
        const s = Math.max(innerWidth / W, innerHeight / H), x0 = innerWidth / 2 + (IRIS.x - 0.5) * W * s, y0 = innerHeight / 2 + (IRIS.y - 0.5) * H * s, r0 = IRIS.r * W * s;
        const e = ease((k - 0.17) / 0.6), z = (r / r0) ** e, cx = x0 + (x - x0) * e, cy = y0 + (y - y0) * e, close = (from, to) => from * (to / from) ** ease(k * 3.2) * r0; // (the edge of the picture closes round the Eye before it moves, in radii of its iris)
        v.style.transform = `translate(${cx - x0 * z}px, ${cy - y0 * z}px) scale(${z})`;
        const m = `radial-gradient(ellipse ${close(10, 3.6)}px ${close(5.6, 1.95)}px at ${x0}px ${y0}px, #000 55%, transparent)`; v.style.webkitMaskImage = m; v.style.maskImage = m;
        v.style.opacity = 1 - ease((k - 0.62) / 0.38);
      }
      if (k >= 1) F.end();
      return F.skipped || F.lost ? 1 : ease((k - 0.55) / 0.3);
    },
    end() { over(); if (app.film === F) app.film = null; F.el?.remove(); F.el = null; v.pause(); v.removeAttribute('src'); v.load(); bus?.disconnect(); },
  };
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); app.wakeAudio(); }); // (a click on the film is not a click on the field behind it)
  skip.addEventListener('click', () => over('skipped'));
  document.body.append(el); document.addEventListener('visibilitychange', away);
  stopMusic();
  if (AUDIO.ctx) try { bus = AUDIO.ctx.createGain(); bus.gain.value = AUDIO.sfx; bus.connect(AUDIO.master); AUDIO.ctx.createMediaElementSource(v).connect(bus); } catch (e) { bus = null; } // through the game's own volume and mute
  v.play().catch(() => { if (!document.hidden) over('lost'); });
  return F;
}
