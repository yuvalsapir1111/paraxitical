// PARAXITICAL — UI, picture lessons: the cards that teach a new gift, tutorial choices, "your turn", new-power popups.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { WORLDS } from '../game/data.js';
import { spellScene, lessonScene } from './spellscenes.js';
import { SPELL_ICON, eyeSVG, planetSVG, advisorFace } from './icons.js';
import { SFX } from '../engine/audio.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP, gestureSVG } from './common.js';

export class UILessons {
  // ---------- picture lessons ----------
  // The rules shown as small animated diagrams with a handful of words. Click to go on.
  teachCards(kinds, done) {
    const g = this.game, arrowR = '<div class="tc-arrow">➜</div>';
    const face = (k) => `<div class="tc-face" style="--k:${k}">${GLYPH.life(0.3 + k * 1.6)}</div>`;
    const C = {
      loop: ['HOW TO PLAY', `<div class="tc-row">${`<div class="tc-i">${planetSVG(WORLDS[0], 72)}<span>world</span></div>`}${arrowR}<div class="tc-i">${GLYPH.vigor}<span>body</span></div>${arrowR}<div class="tc-i">${GLYPH.might}<span>fight</span></div>${arrowR}<div class="tc-i fav">${GLYPH.favour}<span>win</span></div></div>`],
      essence: ['GREEN FIRE', `<div class="tc-row"><div class="tc-i ess">${GLYPH.essence}<span>buy</span></div><div class="tc-i ess">${GLYPH.essence}<span>spend</span></div><div class="tc-i bad">${GLYPH.essence}<b class="tc-zero">0</b><span>dead</span></div></div>`],
      goal: ['KILL 3 BOSSES', this.goalTrack()],
      wager: ['CONTRACTS', `<div class="tc-row"><div class="tc-i ess tc-bet">${GLYPH.stake}<span>bet</span></div>${arrowR}<div class="tc-i">${SPELL_ICON.hurl}<b>3×</b><span>do it</span></div>${arrowR}<div class="tc-i fav">${GLYPH.favour}<b>×2</b><span>paid</span></div></div><div class="tc-note">✕ = ${GLYPH.essence}✕</div>`],
      aging: ['BODIES GET OLD', `<div class="tc-row tc-age">${face(0)}${arrowR}${face(0.5)}${arrowR}${face(1)}${arrowR}<div class="tc-i bad">${GLYPH.skull}<span>dies</span></div></div><div class="tc-note">${GLYPH.hourglass} ${GLYPH.up}</div>`],
      advisors: ['THE DEAD KNOW', `<div class="tc-row"><div class="tc-adv">${advisorFace('mourner')}</div>${arrowR}<div class="tc-i">${GLYPH.life(1.6)}<b>†63</b><span>death</span></div><div class="tc-adv">${advisorFace('boneReader')}</div>${arrowR}<div class="tc-i">${GLYPH.vigor}<b>14</b><span>stats</span></div></div><div class="tc-note">${GLYPH.essence}</div>`],
      weaponsmith: ['WEAPONS', `<div class="tc-row"><div class="tc-i">${GLYPH.dmg}<b class="tc-up">${GLYPH.up}</b><span>hit</span></div><div class="tc-i">${GLYPH.vigor}<b class="tc-up">${GLYPH.up}</b><span>life</span></div></div><div class="tc-note">${GLYPH.skull} = ✕</div>`],
      ready: ['DANGER FOR YOU', `<div class="tc-row"><div class="tc-i"><span class="pready rd-safe">You'll manage</span><span>go</span></div><div class="tc-i"><span class="pready rd-fight">A real fight</span><span>careful</span></div><div class="tc-i bad"><span class="pready rd-deadly">Likely death</span><span>not yet</span></div></div><div class="tc-note">${GLYPH.vigor} + ⚔ + ${SPELL_ICON.grasp}</div>`],
      armourer: ['ARMOUR', `<div class="tc-row"><div class="tc-i">${GLYPH.shield}<b class="tc-up">${GLYPH.up}</b><span>guard</span></div><div class="tc-i">${GLYPH.vigor}<b class="tc-up">${GLYPH.up}</b><span>life</span></div></div><div class="tc-note">${GLYPH.skull} = ✕</div>`],
      apothecary: ['POTIONS', `<div class="tc-row"><div class="tc-i ess">${GLYPH.essence}<span>drink</span></div>${arrowR}<div class="tc-i">${GLYPH.might}<b class="tc-up">${GLYPH.up}</b><span>one fight</span></div></div>`],
      leave: ['LEAVE A BODY', `<div class="tc-row">${face(0.8)}${arrowR}<div class="tc-i ess">${GLYPH.essence}<b>+40%</b><span>back</span></div>${arrowR}<div class="tc-i">${GLYPH.vigor}<span>new</span></div></div>`],
      lies: ['HINTS LIE', `<div class="tc-row"><div class="tc-i bad">${GLYPH.lie}<span>lies</span></div><div class="tc-i">${advisorFace('boneReader')}<span>truth</span></div></div>`],
      boss: ['BOSS', `<div class="tc-row"><div class="tc-i bad">${GLYPH.boss}<span>boss</span></div><div class="tc-i fav">${GLYPH.favour}<b>+favour</b><span>goal</span></div></div>`],
    };
    // the first fight's three steps, one idea each: the body fights, you are the worm, copy the green shape
    const mouse = `<svg viewBox="0 0 90 70"><path d="M14 56 Q30 10 76 18" stroke="#9dffb0" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="120" stroke-dashoffset="120"><animate attributeName="stroke-dashoffset" values="120;0;0" keyTimes="0;0.7;1" dur="1.6s" repeatCount="indefinite"/></path><g><path d="M0 0 L0 15 L4 11 L7 18 L10 16.5 L7 10 L12 10 Z" fill="#fff" stroke="#111" stroke-width="1.2"/><animateMotion path="M14 56 Q30 10 76 18" dur="1.6s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.7;1" calcMode="linear"/></g></svg>`;
    C.howHost = ['1 · THE BODY FIGHTS BY ITSELF', `<div class="tc-row"><div class="tc-i">${GLYPH.vigor}<span>your body</span></div>${arrowR}<div class="tc-i">${GLYPH.might}<span>swings on its own</span></div>${arrowR}<div class="tc-i bad">${GLYPH.skull}<span>foes</span></div></div><div class="tc-say">You never click to attack. The body does that.</div>`];
    C.howWorm = ['2 · YOU ARE THE WORM INSIDE', `<div class="tc-row"><div class="tc-i ess">${mouse}<span>your mouse / finger</span></div>${arrowR}<div class="tc-i ess">${SPELL_ICON.grasp}<span>draws spells</span></div></div><div class="tc-say">Drawing shapes over foes is how you fight.</div>`];
    C.howCopy = ['3 · COPY THE GREEN SHAPE', `<div class="tc-row"><div class="tc-i">${spellScene('grasp')}</div><div class="tc-i ess tc-gest">${gestureSVG('grasp', true)}<span>do the same</span></div></div><div class="tc-say">A green hand shows each spell over a foe. Copy it with your mouse.</div>`];
    C.years = ['TIME IS THE PRICE', `<div class="tc-row"><div class="tc-i">${GLYPH.might}<span>a job</span></div>${arrowR}<div class="tc-i">${GLYPH.hourglass}<b>−3</b><span>years pass</span></div>${arrowR}<div class="tc-i">${GLYPH.vigor}<span>the body ages</span></div></div><div class="tc-row"><div class="tc-i">${GLYPH.hourglass}<b>0</b><span>years left</span></div>${arrowR}<div class="tc-i bad">${GLYPH.skull}<span>the Lord ends the run</span></div></div><div class="tc-say">Every job costs years: easy ones few, hard ones many. Kill the 3 great ones before the years run out.</div>`];
    // the abstract rules play as little scenes instead of icon rows
    C.tower = ['THE TOWER', ''];
    const SC = { tower: 'climb → cash out', essence: 'kill → fire → body', goal: 'win → boss → kill', aging: 'old → dead', wager: 'bet more, win more', advisors: 'ghosts see death' };
    for (const k in SC) if (C[k]) C[k][1] = `${lessonScene(k)}<div class="tc-cap">${SC[k]}</div>`;
    let i = 0;
    // a card is a name from C, or { t, body, stay } made by the caller (the town's station cards, js/ui/stations.js);
    // (stay is kept for the callers; since December 22 no card auto-advances)
    const show = () => {
      const k = kinds[i], own = k && typeof k === 'object';
      const [t, body] = own ? [k.t, k.body] : C[k] || ['', ''];
      this.over.innerHTML = `<div class="lord tcard-wrap ${own ? 'station-card' : ''}" data-act="tcNext"><div class="lord-eye small">${eyeSVG(1)}</div><div class="tcard"><div class="tc-t">${t}</div>${body}</div><div class="lord-hint">${TAP}</div></div>`;
      // no auto-advance any more: a card waits for the player's click (December 22: the old-age and Tower cards moved on
      // after 7 s, before Y. Meushar had read them). A click in the first moment is ignored: it was meant for what came before
      clearTimeout(this.autoT); shownAt = performance.now();
    };
    let shownAt = 0;
    this.act('tcNext', () => { if (performance.now() - shownAt < 350) return; clearTimeout(this.autoT); i++; if (i >= kinds.length) { this.over.innerHTML = ''; done && done(); } else show(); });
    SFX.lord();
    show();
  }

  // the story is over: a full-screen beat so no one mistakes the opening for their own fight
  // asked at the start of every run: the tutorial plays unless the player skips it
  tutorialChoice(done) {
    this.clear();
    SFX.lord();
    this.over.innerHTML = `<div class="lord tut-choice"><div class="yt-k">A new run</div><div class="yt-t">PARAXITICAL</div>
      <div class="yt-s">Three short fights teach the basics, inside your real run.</div>
      <div class="tc-btns"><button class="btn big green" data-act="tutPlay">▶ Play with tutorial</button><button class="btn" data-act="tutSkip">Play without tutorial</button></div></div>`;
    this.act('tutPlay', () => { this.over.innerHTML = ''; done(true); });
    this.act('tutSkip', () => { this.over.innerHTML = ''; done(false); });
  }
  // before each tutorial fight: which one, and what it is about (js/tutorial/firstfight.js). Click or wait.
  lessonCard(n, of, title, line, done) {
    SFX.lord();
    const pips = Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    this.over.innerHTML = `<div class="lord your-turn lesson-card" data-act="lcNext"><div class="yt-k">Tutorial ${n} / ${of}</div><div class="lc-pips">${pips}</div><div class="yt-t">${esc(title)}</div>${line ? `<div class="yt-s">${esc(line)}</div>` : ''}<div class="lord-hint">${TAP}</div></div>`;
    let gone = false;
    const go = () => { if (gone) return; gone = true; clearTimeout(this.autoT); this.over.innerHTML = ''; done && done(); };
    clearTimeout(this.autoT); this.autoT = setTimeout(go, 3200);
    this.act('lcNext', go);
  }
  // the story before the first tutorial fight: two lines, a click skips it (December 20 playtest, Nitzan)
  storyIntro(done) {
    SFX.lord();
    this.over.innerHTML = `<div class="lord your-turn story-intro" data-act="siNext"><div class="lord-eye small">${eyeSVG(1)}</div><div class="si-l">You are a worm that rides bodies for the Lord.</div><div class="si-l">Kill his 3 enemies, or your green fire goes out.</div><div class="lord-hint">click to skip</div></div>`;
    let gone = false;
    const go = () => { if (gone) return; gone = true; clearTimeout(this.autoT); this.over.innerHTML = ''; done && done(); };
    clearTimeout(this.autoT); this.autoT = setTimeout(go, 6000);
    this.act('siNext', go);
  }
  yourTurn(done) {
    SFX.lord();
    this.over.innerHTML = `<div class="lord your-turn" data-act="ytNext"><div class="yt-k">That was a story</div><div class="yt-t">NOW IT'S YOUR TURN</div><div class="yt-s">You start as a small worm in a weak body. Grow into that.</div><div class="lord-hint">${TAP}</div></div>`;
    clearTimeout(this.autoT); this.autoT = setTimeout(() => this.actions.ytNext?.(), 6000);
    this.act('ytNext', () => { clearTimeout(this.autoT); if (!this.over.querySelector('.your-turn')) return; this.over.innerHTML = ''; done && done(); });
  }
  // a big "you got something new" card: what it is and what it does for you, in a line or two
  powerPopup(o, done) {
    SFX.lord(); SFX.jackpot?.(1);
    const list = Array.isArray(o) ? o : [o];
    let i = 0;
    const show = () => {
      const p = list[i];
      this.over.innerHTML = `<div class="lord power-pop" data-act="ppNext"><div class="pp-k">${esc(p.kicker || 'NEW POWER UNLOCKED')}</div>
        <div class="pp-ic">${p.icon || ''}</div><div class="pp-t">${esc(p.title)}</div>
        ${(p.lines || []).map(l => `<div class="pp-l">${l}</div>`).join('')}<div class="lord-hint">${TAP}</div></div>`;
    };
    this.act('ppNext', () => { i++; if (i >= list.length) { this.over.innerHTML = ''; done && done(); } else show(); });
    show();
  }
}
