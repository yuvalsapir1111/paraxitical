// PARAXITICAL — the App, the basics tutorial: three short scripted fights, back to back (December 19, Omer).
//   Lesson 1 · THE WORM   the body fights by itself, you are the worm, hold a foe, lift it and let go, the gift rests.
//   Lesson 2 · THROW      the Lord lends Hurl: flick a held foe into the others; big foes are too heavy to lift.
//   Lesson 3 · ON YOUR OWN  two small waves with no prompts, then a swarm no worm could beat, and the Lord's
//                         great caster comes down and saves the body (js/tutorial/rescue.js). Then the town.
// Each place in the town explains itself the first time it is opened (js/ui/stations.js), not here.
// These methods are part of the App class (js/main.js joins them in with mixin).
import { LOOK25 } from '../sculpt/flag.js';
import { log } from './teach.js';
import { rescueDue, startRescue } from './rescue.js';

export const LESSONS = 3;
// what each lesson fight sends once its script lets the waves go, and the card before it
const LESSON = {
  1: { waves: [['grunt', 'ghoul', 'grunt']], title: 'The Worm', card: 'THE WORM' },
  2: { waves: [['grunt', 'ghoul', 'knight', 'grunt', 'ghoul']], title: 'Throw', card: 'THROW THEM' },
  3: { waves: [['grunt', 'ghoul', 'grunt'], ['ghoul', 'zealot', 'grunt', 'ghoul']], title: 'On Your Own', card: 'ON YOUR OWN' },
};

export class AppFirstFight {
  // ---------- starting a lesson ----------
  // n: 1 to 3. The card first ("TUTORIAL 2 / 3"), then the fight. Lesson 2 gives Hurl for good.
  startLesson(n) {
    const g = this.game, r = g.run, L = LESSON[n];
    if (!L || !r?.tutorial || !g.host) return this.town();
    const m = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1, small: true });
    Object.assign(m, { waves: L.waves.map(w => w.slice()), title: `Tutorial ${n} / ${LESSONS} · ${L.title}`, lesson: n, boss: null, elite: null, tomeChance: 0 });
    if (n >= 2) r.spells.hurl = Math.max(1, r.spells.hurl || 0);
    g.saveRun();
    this.ui.clear();
    const go = () => this.ui.lessonCard(n, LESSONS, L.card, '', () => (g.run?.tutorial ? this.embark(m, null) : this.town()));
    // the story in two lines, before the first fight only; a click skips it (December 20 playtest, Nitzan: too much text)
    if (n === 1) this.ui.storyIntro(go); else go();
  }

  // ---------- inside a lesson fight ----------
  // The script waits for the player at each beat. The host can't fall below 30% in any lesson.
  startFirstFight(n = 1) {
    const b = this.battle;
    const F = this.firstFight = { n, beat: '', t: 0, moved: 0, lastP: null, hostDmg: b.host.dmg };
    const next0 = b.nextWave.bind(b);
    b.nextWave = () => { if (F.beat === 'use') next0(); };
    const hurt = b.hurtHost.bind(b);
    b.hurtHost = (dmg, src) => hurt(Math.min(dmg, Math.max(0, b.host.hp - b.host.hpMax * 0.3)), src);
    if (n === 1) { b.inputLock = true; this.firstBeat('watch'); }
    else if (n === 2) this.firstBeat('throw');
    else this.firstBeat('use');
  }
  firstBeat(beat) {
    const F = this.firstFight, b = this.battle, T = this.teach; if (!F || !b) return;
    F.beat = beat; F.t = 0;
    log('first_fight', { lesson: F.n, beat });
    // one short line, in big letters: non-gamers don't read more than that (December 20 playtest, Nitzan)
    const say = (big) => T.words(`<b>${big}</b>`);
    const fade = (s) => setTimeout(() => { if (this.firstFight === F && F.beat === beat) T.words(null); }, s * 1000);
    // lesson 1
    if (beat === 'watch') {
      const e = b.spawnEnemy('grunt', 1); e.hp = e.hpMax = 14; F.watchFoe = e;
      say('YOUR BODY STRIKES BY ITSELF · WATCH');
    } else if (beat === 'steer') {
      b.inputLock = false; F.from = b.host.pos.clone(); F.walked = 0;
      say('W A S D · WALK YOUR BODY');
    } else if (beat === 'dodge') {
      F.dodge0 = b.dodges || 0;
      say('SPACE · DODGE');
    } else if (beat === 'move') {
      b.inputLock = false; F.moved = 0; F.lastP = null;
      say('MOVE THE MOUSE · YOU ARE THE WORM');
    } else if (beat === 'hold') {
      T.words(null);
      b.host.dmg = F.hostDmg * 0.04; // the body holds back: these two are for the worm
      for (const side of [1, 1]) b.spawnEnemy('grunt', side);
    } else if (beat === 'drop') {
      say('DRAG IT UP · LET GO');
    } else if (beat === 'rest') {
      say('WAIT FOR THE HAND TO FILL');
    // lesson 2
    } else if (beat === 'throw') {
      b.host.dmg = F.hostDmg * 0.04;
      for (const side of [1, 1]) b.spawnEnemy('grunt', side);
      say('NEW GIFT · HURL');
      fade(4);
    } else if (beat === 'crash') {
      F.hurl0 = T.stats('hurl').prompted + T.stats('hurl').unprompted;
      say('THROW ONE INTO ANOTHER');
    // every lesson ends with a wave to clear
    } else if (beat === 'use') {
      b.host.dmg = F.hostDmg;
      say(F.n === LESSONS ? 'ON YOUR OWN' : 'CLEAR THEM');
      fade(3);
      b.nextWave();
    }
  }
  updateFirstFight(dt) {
    const F = this.firstFight, b = this.battle, T = this.teach; if (!F || !b) return;
    if (b.result) { this.firstFight = null; b.inputLock = false; return; }
    F.t += dt;
    const foes = b.enemies.filter(e => !e.dead && !(e.ally > 0));
    // lesson 3: the last wave is nearly down, so the swarm comes, and then the saviour
    if (F.n === LESSONS && F.beat === 'use' && rescueDue(this)) { startRescue(this); return; }
    if (F.beat === 'use') return;
    // keep grabbable foes on the field while a lesson runs
    const free = foes.filter(e => e.grabbable() && !e.grabbed);
    const want = F.n === 2 ? 2 : (b.grab ? 1 : 2);
    if (['hold', 'drop', 'rest', 'throw', 'crash'].includes(F.beat) && free.length + b.spawnQueue.length < want) b.spawnQueue.push({ t: 0.3, type: 'grunt', side: 1 });
    if (F.beat === 'watch') { if (F.watchFoe.dead && (F.done = (F.done || 0) + dt) > 2.2 && F.t > 4) this.firstBeat(LOOK25 ? 'steer' : 'move'); return; }
    // the body's own steps: walk a little, dodge once; anyone who never touches the keys is not held up
    if (F.beat === 'steer') { F.walked += b.host.pos.distanceTo(F.from); F.from.copy(b.host.pos); if (F.walked > 3.5 || F.t > 14) this.firstBeat('dodge'); return; }
    if (F.beat === 'dodge') { if (((b.dodges || 0) > F.dodge0 && (F.done2 = (F.done2 || 0) + dt) > 0.7) || F.t > 12) this.firstBeat('move'); return; }
    if (F.beat === 'move') {
      const P = b.pointer, p = { x: P.x, y: P.y };
      if (F.lastP) F.moved += Math.hypot(p.x - F.lastP.x, p.y - F.lastP.y);
      F.lastP = p;
      if (F.moved > 380 && F.t > 3.5) this.firstBeat('hold');
      return;
    }
    if (F.beat === 'hold') {
      if (!T.lessonNow && !b.grab && foes.some(e => e.grabbable() && Math.abs(e.pos.x - b.host.pos.x) < 8))
        T.lesson('grasp', { words: 'CLICK AND HOLD ON IT', again: false, onDone: () => this.firstBeat('drop') });
      if (b.grab && !T.lessonNow) this.firstBeat('drop');
      return;
    }
    if (F.beat === 'drop') { if (!b.grab) this.firstBeat('rest'); return; }
    if (F.beat === 'rest') {
      if (b.ready('grasp', true) && !F.nowSaid && F.t > 2.5) { F.nowSaid = true; T.words('<b>NOW DO IT AGAIN</b>'); }
      if (b.grab && F.nowSaid) { T.words(null); this.firstBeat('use'); }
      return;
    }
    if (F.beat === 'throw') {
      // the slowed trace lesson on the first foe that comes close; the first throw moves on
      if (!T.lessonNow && !F.taught && F.t > 1.5 && b.ready('grasp', true) && foes.some(e => e.grabbable() && Math.abs(e.pos.x - b.host.pos.x) < 9))
        F.taught = T.lesson('hurl', { words: 'GRAB · FLICK · LET GO', again: false, onDone: (ok) => { if (ok) this.firstBeat('crash'); else F.taught = false; } });
      return;
    }
    if (F.beat === 'crash') {
      const thrown = T.stats('hurl').prompted + T.stats('hurl').unprompted - F.hurl0;
      if (thrown >= 2 || F.t > 22) this.firstBeat('use');
      else if (F.t > 5 && !T.hintId && !b.grab && b.ready('grasp', true) && !F.hinted) { F.hinted = true; T.hint('hurl'); }
    }
  }
  // Grasp and Hurl were taught in the fights: no practice yard for them on the way into town
  markBasicsTrained() {
    const g = this.game, m = g.meta, r = g.run;
    m.trained = m.trained || {}; m.trained.grasp = true; if (r?.spells?.hurl) m.trained.hurl = true;
    if (r) { r.trainOffered = r.trainOffered || {}; r.trainOffered.grasp = r.trainOffered.hurl = true; }
    g.saveMeta();
  }
  // the badge's Skip in the middle of a lesson: the fight counts as won and the run goes to town
  skipLesson() {
    const b = this.battle; if (!this.firstFight || !b) return false;
    this.firstFight = null; this.teach.clear(); b.inputLock = false;
    b.result = b.result || { win: true };
    this.finishBattle(true);
    return true;
  }
}
