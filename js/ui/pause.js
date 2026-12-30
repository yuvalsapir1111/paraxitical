// PARAXITICAL — the corner button beside "full screen" (December 30, Ofek): in town it goes to the main menu, in a fight it stops the fight.
// The stopped fight's page: the music's volume, go on, or give the fight up. Everything stands still behind it (App.frame in js/main.js).
import { SFX } from '../engine/audio.js';
import { GLYPH } from './glyphs.js';

const HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 12 L12 4 L21 12 M6 10 V20 H18 V10 M10.5 20 V14.5 H13.5 V20"/></svg>';
const BARS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4 H10 V20 H6 Z M14 4 H18 V20 H14 Z"/></svg>';
const NOTE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 4 L20 2 V16.5 A3.4 3 0 1 1 17.8 13.7 V7 L11.2 8.2 V18.8 A3.4 3 0 1 1 9 16 Z"/></svg>';

export class UIPause {
  // called every frame. what: 'home', 'pause' or null; the page is touched only when it changes
  cornerButton(what) {
    if (this.cornerNow === what) return;
    this.cornerNow = what;
    let b = document.getElementById('menu-btn');
    if (!b) {
      b = document.createElement('button'); b.id = 'menu-btn'; b.type = 'button'; document.body.appendChild(b);
      b.addEventListener('pointerdown', (e) => e.stopPropagation()); // never a grab or a stroke in a fight
      b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); SFX.click?.(); if (this.cornerNow === 'home') this.app.toMenu(); else if (this.cornerNow === 'pause') this.app.pause(); });
    }
    b.hidden = !what; if (!what) return;
    const name = what === 'home' ? 'Main Menu' : 'Pause';
    b.innerHTML = what === 'home' ? HOME : BARS; b.title = name; b.setAttribute('aria-label', name);
  }

  // canGiveUp: not in the tutorial nor in a practice yard, where nothing can be lost. cost: what giving up takes, in a few words
  pausePage({ canGiveUp, cost, stake }, resume, giveUp) {
    const el = document.createElement('div'); el.className = 'tut-skip-ask pause-page iron-set'; el.id = 'pause-page';
    const first = () => { el.innerHTML = `<div class="tsa frame"><div class="tsa-t">Paused</div>
      <label class="pp-music" title="Music volume"><i>${NOTE}</i>${this.dial('p-mus', 'music')}</label>
      <button class="btn green big" data-k="go">▶ Resume</button>${canGiveUp ? '<button class="btn red" data-k="ask">Forfeit</button>' : ''}</div>`; this.bindDials(el); };
    const sure = () => { el.innerHTML = `<div class="tsa frame"><div class="tsa-t">Forfeit?</div>
      <div class="pp-cost"><i>${GLYPH.skull}</i>${cost}</div>${stake ? `<div class="pp-cost"><span class="flame"></span>−${stake}</div>` : ''}
      <button class="btn green big" data-k="back">Keep fighting</button><button class="btn red" data-k="yes">Forfeit</button></div>`; };
    first();
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      const k = e.target.closest('button')?.dataset.k; if (!k) return; SFX.click?.();
      if (k === 'ask') sure(); else if (k === 'go' || k === 'back') resume(); else if (k === 'yes') giveUp();
    });
    document.body.appendChild(el);
  }
  pausePageOff() { document.getElementById('pause-page')?.remove(); }
}
