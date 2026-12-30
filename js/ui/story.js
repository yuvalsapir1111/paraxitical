// PARAXITICAL — UI, the story told in pictures: the fire of the dead that fills the purse, and the goal (KILL THE 3 TRAITORS): the three children of
// the Lord who betrayed him, and the worms of his soul in their chests, both of the opening (js/tutorial/opening.js); what gear is worth when its body dies, before the first shop. Then the Lord's
// own words, a few fights into the first run, and the three again every time one of them dies and its worm goes home.
// They go on from the opening film (js/tutorial/film.js) and look like it: the Eye, the green threads, the light in the chest that beats like a heart.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, BOSSES } from '../game/data.js';
import { eyeSVG } from './icons.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { bossPortrait, eyePicture, portrait, wormStrip } from './portraits.js';
import { lifeCandle } from './bodypage.js';
import { GLYPH } from './glyphs.js';
import { esc, gearPic, TAP } from './common.js';
import { MOUSE } from '../tutorial/coach.js';

// the Lord's Eye over a scene, with its faces: open, shut by pain, still sore from it, and wide open with rage
const lordsEye = () => {
  const face = (lid, pain, color) => { const u = eyePicture(lid, pain); return u ? `<img src="${u}" alt="">` : eyeSVG(lid, color); };
  return { open: face(1, 0), hurt: face(0.22, 1, '#c43a3a'), sore: face(0.7, 0.45, '#c46a4a'), rage: face(1, 1, '#e0602a') };
};

// The three traitors under the Eye: the film's last great picture in layers, so that it moves and fits a window of any shape (assets/story, taken by
// tools/film/js/film/traitors.js). of: how wide and how high each stands in a picture as high as the tallest; at: its chest, in percent of its own picture
const TRAITOR = { motherHooks: { w: 0.655, h: 0.887, /* (nearest to us: a ninth bigger) */ x: 49.6, y: 42.7 }, choirColossus: { w: 0.752, h: 0.981, x: 41.9, y: 44.3 }, bellAbbot: { w: 0.659, h: 0.973, x: 50.4, y: 50.4 } };
// The one whose worm is gone, in the body it had changed into: it hangs limp from the light in its chest, and when that is torn out it falls in a heap
// (20 pictures of a real fall in one, made by tools/film/dying.mjs and dying.py, which prints these numbers). w, h: its size, as above; x, y: its chest in the first picture; c: its middle
const FALL = {
  motherHooks: { w: 1.039, h: 0.866, x: 63.7, y: 29.0, c: 50.5 },
  choirColossus: { w: 1.257, h: 1.000, x: 35.4, y: 43.6, c: 44.9 },
  bellAbbot: { w: 1.054, h: 1.000, x: 37.0, y: 35.1, c: 48.9 },
};
const FALLS = 20, FALL_FPS = 15, dies = {}; // dies: the strips that have arrived
const SKY = ['calm', 'hurt', 'rage', 'storm'], pic = (n) => `assets/story/${n}.webp`;
let kept = null; // the pictures on their way, asked for a while before they are needed
export function preloadTraitors() {
  kept ||= [...SKY.map(n => 'eye-' + n), ...Object.keys(TRAITOR).flatMap(id => [id, id + '-soul'])].map(n => { const i = new Image(); i.src = pic(n); return i; });
  for (const id in FALL) if (!dies[id]) { const i = dies[id] = new Image(); i.src = pic(id + '-dies'); }
}

export class UIStory {
  // ---------- the three traitors ----------
  // The Eye fills the storm, and in front of it stand the three who carry his soul: a light that beats deep in each chest, where the worm is. No threads to
  // the Eye and no lightning (December 28, Ofek: they looked cheap). Both scenes of them are made of this. words: under their feet, where nothing crosses them
  threeScene(cls, words, done) {
    this.stopStory();
    const steps = this.game.decree.steps, el = document.createElement('div'); el.className = 'goal-scene ' + cls; el.dataset.eye = 'calm'; preloadTraitors();
    const figure = (id) => {
      const T = TRAITOR[id]; if (T) return `<div class="gs-fig" style="--w:${T.w};--h:${T.h}"><img src="${pic(id)}" alt=""><img class="gs-lit" src="${pic(id + '-soul')}" alt=""><i class="gs-soul" style="left:${T.x}%;top:${T.y}%"></i></div>`;
      const src = bossPortrait(id, this.game.world) || (ART.has('boss_' + id) ? ART.get('boss_' + id) : ''); // (the Rival, of the other Decrees)
      return `<div class="gs-fig" style="--w:0.7;--h:0.88">${src ? `<img src="${src}" alt="">` : GLYPH.boss}<i class="gs-soul" style="left:50%;top:42%"></i></div>`;
    };
    el.innerHTML = `<div class="gs-sky">${SKY.map(n => `<img class="${n}" src="${pic('eye-' + n)}" alt="">`).join('')}<i class="gs-eye"></i></div><div class="gs-flash"></div><div class="gs-ground"></div>
      <div class="gs-row">${steps.map(s => `<div class="gs-boss">${figure(s.boss)}<b>${esc(BOSSES[s.boss]?.name || s.name)}</b></div>`).join('')}</div><div class="gs-mist"></div>
      <div class="gs-t">${words}</div><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, eye = el.querySelector('.gs-eye'), boss = [...el.querySelectorAll('.gs-boss')], line = el.querySelector('.gs-t');
    const at = (t, f) => S.timers.push(setTimeout(f, t * 1000)), again = (x, c) => { x.classList.remove(c); void x.offsetWidth; x.classList.add(c); };
    const mid = (x) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const way = (b) => { const [x0, y0] = mid(eye), [x, y] = mid(b.querySelector('.gs-soul')); return `path('M${x0} ${y0} Q${x0 + (x - x0) * 0.75} ${y0 + (y - y0) * 0.25} ${x} ${y}')`; }; // from the Eye to a chest, wherever the window puts them
    const look = (face, c) => { el.dataset.eye = face; el.classList.remove('fed'); if (c) again(el, c); }; // calm: green; hurt: squeezed shut; rage: wide open in a red storm
    let left = false; const leave = () => { if (left) return; left = true; this.stopTimers(S); el.classList.add('out'); setTimeout(() => this.stopStory(S), 420); done && done(); };
    const wait = (sec) => { const born = performance.now(); el.addEventListener('click', () => { if (performance.now() - born > sec * 1000) leave(); }); };
    return { el, boss, line, at, again, look, way, leave, wait };
  }
  // One of them is dead: its worm tears itself out of the chest and flies home into the Eye
  soulHome(fell, done) {
    const steps = this.game.decree.steps, n = steps.length - fell - 1, { el, boss, line, at, again, look, way, leave, wait } = this.threeScene('short', '', done);
    el.classList.add('say'); look('rage');
    // the fallen lie as they fell, in their last bodies (no strip: the old picture, gone dark)
    const limp = (b, id, n) => {
      const F = FALL[id], i = dies[id]; if (!F || !i?.naturalWidth) return null; const f = b.querySelector('.gs-fig'), d = document.createElement('i'), soul = f.querySelector('.gs-soul'); d.className = 'gs-dies';
      d.style.cssText = `--w:${F.w};--h:${F.h};--c:${F.c};background-image:url(${pic(id + '-dies')})`; f.classList.add('limp'); f.append(d); d.append(soul); soul.style.left = F.x + '%'; soul.style.top = F.y + '%';
      const see = (n) => { d.style.backgroundPosition = `${(n % 5) * 25}% ${Math.floor(n / 5) * 100 / 3}%`; }; see(n); return see;
    };
    let see = null; boss.forEach((b, i) => { b.classList.add('in', i < fell ? 'dead' : 'named'); if (i >= fell) b.classList.add('tied'); if (i <= fell) { const f = limp(b, steps[i].boss, i < fell ? FALLS - 1 : 0); if (i === fell) see = f; } });
    at(0.5, () => { boss[fell].classList.add('torn'); SFX.heartbeat(1.2); });
    at(1.1, () => {
      const b = boss[fell], strip = wormStrip(), fly = document.createElement('i'); b.classList.remove('tied', 'torn'); b.classList.add('dead');
      SFX.rip(); SFX.splatter(0.9); again(el, 'jolt'); fly.className = 'gs-fly'; if (strip) fly.style.backgroundImage = `url(${strip})`; else fly.innerHTML = GLYPH.soul; el.append(fly); fly.style.offsetPath = way(b);
      fly.animate([['100%', 1, 1, 0], ['88%', 1, 1.25, 0.25], ['6%', 1, 0.5, 0.94], ['0%', 0, 0.3, 1]].map(([offsetDistance, opacity, k, offset]) => ({ offsetDistance, opacity, transform: `scale(${k})`, offset })), { duration: 1300, easing: 'cubic-bezier(0.5, 0, 0.7, 1)', fill: 'both' });
    });
    if (see) { for (let i = 1; i < FALLS; i++) at(1.1 + i / FALL_FPS, () => see(i)); at(1.78, () => { SFX.fall(1.5); SFX.thud(1.2); again(el, 'jolt'); }); }
    at(1.9, () => SFX.whisper?.());
    at(2.4, () => { look('calm', 'fed'); SFX.possess(); });
    at(2.8, () => { SFX.lord(); line.innerHTML = n > 1 ? `${['', 'ONE', 'TWO', 'THREE', 'FOUR'][n] || n} MORE.` : n === 1 ? 'ONE MORE.' : 'I AM WHOLE AGAIN.'; again(line, 'in'); });
    at(n ? 5.4 : 6.2, leave); wait(0.5);
  }
  // Three fights into the first run the Lord speaks again: why there is a clock. Who the three are is told by the film and by KILL THE 3 TRAITORS.
  // o.fell: which of the three has just died; then their scene plays instead
  soulScene(o, done) {
    if (o.fell != null) return this.soulHome(o.fell, done);
    this.stopStory();
    const g = this.game, el = document.createElement('div'), E = lordsEye(); el.className = 'soul-scene';
    el.innerHTML = `<div class="ob-eye">${E.sore}</div><div class="ob-line"></div><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, line = el.querySelector('.ob-line'), at = (t, f) => S.timers.push(setTimeout(f, t * 1000));
    const say = (t) => { line.innerHTML = t; line.classList.remove('in'); void line.offsetWidth; line.classList.add('in'); };
    let left = false; const leave = () => { if (left) return; left = true; el.classList.add('out'); this.stopTimers(S); setTimeout(() => this.stopStory(S), 420); done && done(); };
    at(0.4, () => { SFX.lord(); say('I AM FADING, MY SON.'); });
    at(3, () => { SFX.lord(); el.querySelector('.ob-eye').innerHTML = E.open; say(`<span class="ob-years">${GLYPH.hourglass}<b>${RULES.runYears - Math.floor(g.run.year)}</b></span> YEARS TO KILL ALL ${g.decree.steps.length}.`); });
    at(5, () => this.askTap(el));
    const born = performance.now(); el.addEventListener('click', () => { if (performance.now() - born > 500) leave(); });
  }
  // a scene that explains something never closes by itself: once it has said everything, the hand asks for a click
  // (December 28; the cards of js/ui/lessons.js have waited since December 22)
  askTap(el) { el.classList.add('told-all'); }
  stopTimers(S) { S?.timers.forEach(clearTimeout); }
  stopStory(S = this._story) { if (!S) return; this.stopTimers(S); S.el.remove(); if (this._story === S) this._story = null; }

  // the goal, small enough to be always on screen: one worm of the Lord's soul for each great one, struck out once it is dead
  goalPips() {
    const g = this.game, r = g.run, ic = r.decreeId === 'bells' ? GLYPH.soul : GLYPH.boss;
    return `<span class="goal-pips ${r.decreeId === 'bells' ? 'soul' : ''}">${g.decree.steps.map((s, i) => `<i class="${i < r.decreeStep ? 'dead' : i === r.decreeStep ? 'next' : ''}" title="${esc(s.name)}">${ic}</i>`).join('')}</span>`;
  }

  // ---------- the opening's pay: green fire out of the dead, into the purse ----------
  // spots: where they lie on the screen; the purse counts up from one number to the other as the fire arrives
  fireToPurse(spots, from, to, done) {
    this.stopStory();
    const el = document.createElement('div'); el.className = 'fire-pay'; el.innerHTML = `<div class="fp-purse plaque"><span class="flame"></span><b>${Math.round(from)}</b></div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, num = el.querySelector('b'), purse = el.firstChild, N = 18, r = purse.getBoundingClientRect(), goal = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    let left = false; const leave = () => { if (left) return; left = true; this.stopTimers(S); num.textContent = Math.round(to); el.classList.add('out'); setTimeout(() => this.stopStory(S), 350); done && done(); };
    for (let i = 0; i < N; i++) {
      const p = spots[i % spots.length], f = document.createElement('i'), t = 0.15 + i * 0.07; f.className = 'flame'; el.appendChild(f);
      const x = p.x + (Math.random() - 0.5) * 50, y = p.y + (Math.random() - 0.5) * 30, mx = (x + goal.x) / 2 + (Math.random() - 0.5) * 260, my = Math.min(y, innerHeight * 0.55) - Math.random() * 90;
      f.animate([{ transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 0 }, { transform: `translate(${x}px, ${y - 26}px) scale(3.4)`, opacity: 1, offset: 0.25 }, { transform: `translate(${mx}px, ${my}px) scale(2.8)`, opacity: 1, offset: 0.65 }, { transform: `translate(${goal.x}px, ${goal.y}px) scale(1.6)`, opacity: 0.9 }], { duration: 900, delay: t * 1000, easing: 'ease-in', fill: 'both' });
      S.timers.push(setTimeout(() => { num.textContent = Math.round(from + (to - from) * (i + 1) / N); purse.classList.remove('hit'); void purse.offsetWidth; purse.classList.add('hit'); SFX.tick(); if (i === N - 1) { SFX.jackpot(1); purse.classList.add('full'); } }, (t + 0.9) * 1000));
    }
    S.timers.push(setTimeout(leave, 3300));
  }

  // ---------- the goal, in one picture ----------
  // and why: the Eye hangs over them, green and calm. One after the other the three rise out of the mist, black against it; then the light finds who each one is,
  // the piece of his soul begins to beat in its chest, and the pain of it squeezes the Eye shut, until the whole sky is red with rage.
  // Then KILL THE 3 TRAITORS, and the first of them stands out: the giant that broke the player's first body (December 28, Ofek: like the film, not black boxes)
  goalScene(done) {
    const n = this.game.decree.steps.length, { el, boss, at, again, look, leave, wait } = this.threeScene('', `KILL THE ${n} TRAITORS<small>RIP MY SOUL OUT OF THEIR HEARTS</small>`, done);
    boss.forEach((b, i) => {
      b.classList.add('dark'); const t = 0.7 + i * 1.3;
      at(t, () => { b.classList.add('in'); SFX.thud?.(1); });
      at(t + 0.45, () => { b.classList.remove('dark'); b.classList.add('tied', 'named'); SFX.heartbeat(1.3); SFX.slam?.(0.7); again(el, 'jolt'); look('hurt'); });
      at(t + 1.0, () => look('rage'));
    });
    const say = 0.7 + n * 1.3 + 0.35; at(say, () => { again(el, 'jolt'); el.classList.add('say'); boss[0].classList.add('met'); SFX.slam?.(1); SFX.lord(); });
    for (let i = 0; i < 3; i++) at(say + 1 + i * 0.87, () => SFX.heartbeat(0.8));
    at(say + 2.6, () => this.askTap(el)); wait(1.2);
  }
  // ---------- a body is a candle ----------
  // once, after the first job: the body has grown older, its candle burns down to the end, and the worm crawls on into the next one
  bodyTale(done) {
    this.stopStory();
    const g = this.game, h = g.host, span = h.lifespan, from = Math.max(0, h.age - 2), pic = (x) => portrait(x, g.world, null, true);
    const old = { ...h, name: h.name + ' old', age: span - 1 }, next = { ...h, name: 'the next one', archetype: h.archetype === 'butcher' ? 'guard' : 'butcher', look: 2, weapon: 'cleaver', gear: {}, age: 20 };
    const el = document.createElement('div'); el.className = 'tale';
    el.innerHTML = `<div class="tl-body one"><img class="young" src="${pic(h)}" alt=""><img class="aged" src="${pic(old)}" alt=""><div class="tl-candle"></div></div><div class="tl-body two"><img src="${pic(next)}" alt=""><div class="tl-candle"></div></div>
      <i class="tl-worm" style="background-image:url(${wormStrip(this.game.run?.parasite)})"></i><div class="tl-line"></div><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el); el.style.setProperty('--k', innerHeight * 0.6 / 740);
    const S = this._story = { el, timers: [] }, at = (t, f) => S.timers.push(setTimeout(f, t * 1000)), q = (s) => el.querySelector(s), one = q('.one'), two = q('.two'), line = q('.tl-line'), wax = one.querySelector('.tl-candle');
    const say = (t) => { line.textContent = t; line.classList.remove('in'); void line.offsetWidth; line.classList.add('in'); };
    let left = false; const leave = () => { if (left) return; left = true; this.stopTimers(S); el.classList.add('out'); setTimeout(() => this.stopStory(S), 420); done && done(); };
    let shown = -1; const show = (v) => { v = Math.round(v); if (v !== shown) { shown = v; wax.innerHTML = lifeCandle(v, span, ''); one.style.setProperty('--old', Math.max(0, (v / span - 0.45) / 0.55)); } };
    const burn = (a, b, sec, then) => { const t0 = performance.now(), f = () => { if (left || !el.isConnected) return; const k = Math.min(1, (performance.now() - t0) / 1000 / sec); show(a + (b - a) * k); if (k < 1) requestAnimationFrame(f); else then?.(); }; f(); };
    show(from); two.querySelector('.tl-candle').innerHTML = lifeCandle(20, span, '');
    at(0.5, () => { say('EVERY FIGHT, YOUR BODY GROWS OLD.'); burn(from, h.age, 0.7); SFX.tick(); });
    at(2.4, () => burn(h.age, span, 1.8, () => { one.classList.add('dead'); SFX.hostDeath?.(); }));
    at(4.8, () => { say('YOU TAKE A NEW ONE.'); el.classList.add('crawl'); SFX.squelch?.(0.8); }); at(5.6, () => SFX.squelch?.(0.6));
    at(6.7, () => { two.classList.add('mine'); SFX.possess(); }); at(7.6, () => this.askTap(el));
    const born = performance.now(); el.addEventListener('click', () => { if (performance.now() - born > 1000) leave(); });
  }
  // ---------- gear dies with its body ----------
  // once, at the door of the first shop (js/ui/town.js openTab), told like the candle above: the whole purse goes into a maul, a plate and a helmet, the
  // candle burns out, and all of it turns to ash with the body. The worm crawls on into a bare one, with nothing left to buy it anything (December 28, Ofek)
  gearTale(done) {
    this.stopStory();
    const g = this.game, h = g.host, span = h.lifespan, GOODS = [['weapon', 'maul'], ['chest', 'templarPlate'], ['head', 'greatHelm']], N = GOODS.length, full = Math.max(150, Math.round(g.run.le));
    const wear = (n) => portrait({ ...h, name: `${h.name} in ${n}`, gear: Object.fromEntries(GOODS.slice(0, n)) }, g.world, null, true), bare = { ...h, name: 'the next bare one', archetype: h.archetype === 'butcher' ? 'guard' : 'butcher', look: 2, weapon: 'cleaver', gear: {}, age: 20 };
    const slots = `<div class="gt-slots">${GOODS.map(([, id]) => `<i>${gearPic(id)}</i>`).join('')}</div>`, el = document.createElement('div'); el.className = 'tale goods';
    el.innerHTML = `<div class="tl-body one"><div class="gt-wear"><img class="on" src="${wear(0)}" alt="">${'<img alt="">'.repeat(N)}</div><div class="tl-candle"></div>${slots}</div>
      <div class="tl-body two"><img alt=""><div class="tl-candle"></div>${slots}</div><i class="tl-worm"></i>
      <div class="gt-purse plaque"><span class="flame"></span><b>${full}</b></div><div class="tl-line"></div><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el); el.style.setProperty('--k', Math.min(innerHeight * 0.6 / 740, innerWidth * 0.08 / 170));
    const S = this._story = { el, timers: [] }, at = (t, f) => S.timers.push(setTimeout(f, t * 1000)), q = (x) => el.querySelector(x), one = q('.one'), two = q('.two'), line = q('.tl-line'), purse = q('.gt-purse'), num = purse.querySelector('b'), wax = q('.one .tl-candle'), looks = [...el.querySelectorAll('.gt-wear img')], shelf = [...one.querySelectorAll('.gt-slots i')];
    const again = (x, c) => { x.classList.remove(c); void x.offsetWidth; x.classList.add(c); }, say = (t) => { line.textContent = t; again(line, 'in'); }, mid = (x) => { const b = x.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    let left = false; const leave = () => { if (left) return; left = true; this.stopTimers(S); el.classList.add('out'); setTimeout(() => this.stopStory(S), 420); done && done(); };
    const run = (sec, f, then) => { const t0 = performance.now(), F = () => { if (left || !el.isConnected) return; const k = Math.min(1, (performance.now() - t0) / 1000 / sec); f(k); if (k < 1) requestAnimationFrame(F); else then?.(); }; F(); };
    let shown = -1; const burn = (v) => { v = Math.round(v); if (v !== shown) { shown = v; wax.innerHTML = lifeCandle(v, span, ''); } };
    burn(h.age); two.querySelector('.tl-candle').innerHTML = lifeCandle(20, span, '');
    // (the other pictures are taken one at a time while the first is looked at: all at once the door would stick for most of a second)
    [...GOODS.map((_, i) => () => { looks[i + 1].src = wear(i + 1); }), () => { two.querySelector('img').src = portrait(bare, g.world, null, true); }, () => { q('.tl-worm').style.backgroundImage = `url(${wormStrip(g.run?.parasite)})`; }].forEach((f, i) => at(0.12 + i * 0.13, f));
    // the fire of the purse becomes gear, piece by piece
    shelf.forEach((slot, i) => {
      at(1.1 + i * 0.75, () => {
        const f = document.createElement('i'), [x0, y0] = mid(purse.firstChild), [x, y] = mid(slot); f.className = 'flame gt-fly'; el.append(f); SFX.pour?.(0.5);
        f.animate([{ transform: `translate(${x0}px, ${y0}px) scale(3)` }, { transform: `translate(${(x0 + x) / 2 + 40}px, ${Math.min(y0, y) - 30}px) scale(3.4)`, offset: 0.4 }, { transform: `translate(${x}px, ${y}px) scale(2)` }], { duration: 420, easing: 'ease-in', fill: 'both' }).onfinish = () => f.remove();
        run(0.4, (k) => { num.textContent = Math.round(full * (1 - (i + k) / N)); });
      });
      at(1.52 + i * 0.75, () => { slot.classList.add('has'); looks.forEach((m, n) => m.classList.toggle('on', n === i + 1)); SFX.clink?.(); SFX.thunk?.(); again(one, 'new'); if (i === N - 1) purse.classList.add('empty'); });
    });
    at(3.8, () => { say('YOUR GEAR DIES WITH YOUR BODY.'); run(1.5, (k) => burn(h.age + (span - h.age) * k), () => {
      one.classList.add('dead', 'ash'); SFX.hostDeath?.(); // the body, and all that hung on it
      for (const x of [one.querySelector('.gt-wear'), ...shelf]) for (let n = x === one.firstChild ? 34 : 9; n--;) { const p = document.createElement('i'); p.className = 'gt-ash'; p.style.cssText = `left:${10 + Math.random() * 80}%;top:${15 + Math.random() * 80}%;--x:${(Math.random() * 9 - 2).toFixed(1)}vh;--y:${(-6 - Math.random() * 16).toFixed(1)}vh;animation-delay:${(Math.random() * 1.1).toFixed(2)}s`; x.append(p); }
    }); });
    at(7.2, () => { el.classList.add('crawl'); SFX.squelch?.(0.8); }); at(8, () => SFX.squelch?.(0.6));
    at(9.1, () => { two.classList.add('mine'); SFX.possess(); }); at(9.6, () => { say("DON'T SPEND IT ALL."); again(purse, 'no'); SFX.deny(); });
    at(10.4, () => this.askTap(el));
    const born = performance.now(); el.addEventListener('click', () => { if (performance.now() - born > 1000) leave(); });
  }
  // one big word in the middle of the fight, gone in a moment
  bigWord(t, cls = '', small = '') { const el = document.createElement('div'); el.className = 'big-word ' + cls; el.textContent = t; if (small) el.appendChild(document.createElement('small')).textContent = small; document.body.appendChild(el); setTimeout(() => el.remove(), cls.includes('long') ? 4700 : cls ? 3300 : 1500); }

  // a movement key was pressed: a picture of the mouse, and that it is all there is
  mouseOnly(small) {
    document.querySelector('.mouse-only')?.remove();
    const el = document.createElement('div'); el.className = 'mouse-only';
    el.innerHTML = `<svg viewBox="-24 -34 48 68">${MOUSE}</svg><div><b>PLAY WITH THE MOUSE</b><small>${small}</small></div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 3200);
  }

  // a weight, for a foe the worm can't lift; the arrow says how to change that, once the worm knows
  weightSVG() { return `<svg viewBox="0 0 60 78"><circle cx="30" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="5"/><path d="M14 22 H46 L56 54 H4 Z" fill="currentColor"/><path class="hm-x" d="M20 31 L40 46 M40 31 L20 46" stroke="#1a0c08" stroke-width="5" stroke-linecap="round"/><path class="hm-down" d="M30 58 V72 M22 65 L30 74 L38 65" fill="none" stroke="#f0c860" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }

  // ---------- the opening is over: every place in town lights up ----------
  townOpen() {
    const H = this.root.querySelector('.hamlet'); if (!H) return;
    H.classList.add('all-open'); SFX.lord(); SFX.jackpot(1);
    const el = document.createElement('div'); el.className = 'town-open'; el.textContent = 'THE TOWN IS YOURS';
    document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
  }
}
