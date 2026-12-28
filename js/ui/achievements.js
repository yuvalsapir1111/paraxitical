// PARAXITICAL — UI, the Achievements page: six tasks, each wakes another worm to play the next game as.
// Nothing in the game speaks of it before the first traitor is dead (Game.achOpen): a short visit should not meet it at all.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { PARASITES, PARASITE_ORDER } from '../game/data.js';
import { wormPic } from './icons.js';
import { esc } from './common.js';

const num = (t) => esc(t).replace(/(\d+%?)/g, '<b>$1</b>');

export class UIAchievements {
  panelAchievements() {
    const g = this.game, m = g.meta, now = g.achStats();
    const card = (id) => {
      const P = PARASITES[id], own = m.parasites.includes(id), n = own ? P.of : Math.min(P.of, Math.floor(P.count(now)));
      return `<div class="ach-c ${own ? 'own' : ''}"><div class="ach-w">${wormPic(id)}</div><div class="ach-i"><div class="ach-n">${esc(P.name)}</div>
        <div class="ach-k"><i>Task</i><div class="ach-t"><span>${num(P.task)}</span><b class="q">${own ? '✓ Yours' : `${n} / ${P.of}`}</b></div></div><u><i style="width:${n / P.of * 100}%"></i></u>
        <div class="ach-k"><i>Power</i><div><div class="ach-g">${num(P.good)}</div>${P.bad ? `<div class="ach-b">${num(P.bad)}</div>` : ''}</div></div></div></div>`;
    };
    this.panel(`<h2>Achievements</h2><div class="ach-top"><span><span class="n">1</span>Do a task, <b>get a new parasite</b></span><i>➜</i><span><span class="n">2</span>Finish the game, win or lose</span><i>➜</i><span><span class="n">3</span><b>Play again as it</b></span></div>
      <div class="ach-all">${PARASITE_ORDER.filter(id => PARASITES[id].task).map(card).join('')}</div><div class="ach-foot">Each game counts from zero.</div>`);
    this.over.querySelector('.panel').classList.add('ach');
  }
}
