// PARAXITICAL — the App, the practice yard: right after a gift is learned, cast it until it sticks (several gifts in one set, skip any time).
// These methods are part of the App class (js/main.js joins them in with mixin).
import { R, setView } from '../engine/render.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { buildArena } from '../world/scenes.js';
import { clearFX } from '../engine/fx.js';
import { Battle } from '../battle/combat.js';
import { PUPPET } from '../art/puppet.js';
import { SFX } from '../engine/audio.js';
import { SPELL_ORDER, TRAINING, trainName } from '../game/data.js';
import { SPELL_ICON } from '../ui/icons.js';

export class AppPractice {
  // ---------- the practice yard: right after a gift is learned, cast it until it sticks ----------
  // Safe: the host can't fall, no years pass, nothing is paid or lost. Foes are kept topped up, light and heavy,
  // so the player sees what the gift does to each. The first yard (Grasp) also teaches that gifts must recharge.
  // Several gifts to practise (December 18): one session runs their yards back to back, and Skip ends it at any time.
  startPractice(list, done) {
    list = [...new Set(list)].filter(s => TRAINING[s]);
    if (!list.length) return done && done();
    this.trainSet = { list, i: 0, done };
    this.startTraining(list[0], null);
  }
  startTraining(spell, done) {
    const g = this.game, T = TRAINING[spell];
    if (!T || !g.host || this.battle) return done && done();
    if (!LOOK25 && !PUPPET.ready) return this.whenArt(() => this.startTraining(spell, done));
    const offered = g.run.trainOffered = g.run.trainOffered || {}; offered[spell] = true; // "Later" is respected: no re-offer on the way back
    const mission = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1 });
    mission.waves = [[]]; mission.title = 'Practice';
    this.state = 'battle';
    this.teardownTown();
    this.ui.clear();
    clearFX(); buildArena(g.world);
    setView('box'); R.camZoom = BATTLE_ZOOM; R.camY = 0;
    const b = this.battle = new Battle(g, mission);
    b.stake = 0;
    b.nextWave = () => {}; // the yard never runs out
    // a yard, not a fight: the body stands still and never swings, the foes are still targets that never strike back
    b.hostPassive = true; b.host.pos.x = -6;
    b.hurtHost = () => {};
    const SLOTS = [-1.5, 1, 3.5, 6, 8.5];
    const spawn0 = b.spawnEnemy.bind(b);
    b.spawnEnemy = (...a) => {
      const e = spawn0(...a), taken = b.enemies.filter(o => o !== e && !o.dead).map(o => o.slot);
      e.slot = SLOTS.find(x => !taken.includes(x)) ?? 6;
      e.pos.x = e.slot; e.pos.z = 0; e.entering = 0; e.dummy = true; e.dmg = 0;
      e.hpMax *= 20; e.hp = e.hpMax;
      return e;
    };
    // only this gift (and what it is built on) works here
    const allow = new Set(T.needs || [spell, ...(spell === 'hurl' || spell === 'rend' ? ['grasp'] : [])]);
    const has0 = b.has.bind(b); b.has = (id) => allow.has(id) && has0(id);
    // the first recharge is met at full length (the cooldown lesson), then cut short, except Grasp's
    const cm = b.cdMul.bind(b); b.cdMul = (id) => cm(id) * (spell !== 'grasp' && this.training?.cdTaught ? 0.35 : 1);
    this.ui.battleHUD(b);
    document.body.classList.add('practice');
    for (const el of document.querySelectorAll('[id^="sp-"]')) if (!allow.has(el.id.slice(3))) el.classList.add('tr-off');
    document.getElementById('wpips')?.replaceChildren();
    this.setMusic('battle');
    this.training = { spell, T, n: 0, t: 0, quietT: 0, spawnT: 0, done, laterShown: true, wait: false, ended: false };
    this.ui.trainingBar(spell, 0, T.goal, true, this.setPos());
    this.ui.act('trainLater', () => this.endTraining(false));
    T.foes.forEach((type, i) => b.spawnQueue.push({ t: 0.2 + i * 0.15, type, side: 1 }));
    this.ui.waveText(this.trainSet?.list.length > 1 ? `PRACTICE ${this.trainSet.i + 1} / ${this.trainSet.list.length}` : 'PRACTICE');
    if (!g.run.tutorial) setTimeout(() => { if (this.training?.spell === spell) this.ui.lordSay(T.say); }, 1200);
  }
  updateTraining(dt) {
    const tr = this.training, b = this.battle; if (!tr || !b || tr.ended) return;
    tr.t += dt; tr.quietT += dt;
    for (const e of b.enemies) if (e.dummy && !e.dead) e.hp = e.hpMax; // targets don't wear down
    // keep the yard stocked: whoever is missing walks back in
    const alive = b.enemies.filter(e => !e.dead && !(e.ally > 0));
    if ((tr.spawnT -= dt) <= 0 && alive.length + b.spawnQueue.length < tr.T.foes.length) {
      tr.spawnT = 1.2;
      const need = tr.T.foes.slice();
      for (const e of alive) { const k = need.indexOf(e.kind); if (k >= 0) need.splice(k, 1); }
      for (const q of b.spawnQueue) { const k = need.indexOf(q.type); if (k >= 0) need.splice(k, 1); }
      if (need.length) b.spawnQueue.push({ t: 0.2, type: need[0], side: 1 });
    }
    // an advanced yard walks through its steps: ground a heavy, hold it, throw it at another heavy
    if (tr.T.needs) {
      const held = b.grab?.actors?.some(a => a.weight === 'heavy');
      const loose = alive.some(e => e.weight === 'heavy' && e.grabbable());
      const step = held ? 'throw' : loose ? 'grab' : 'ground';
      if (step !== tr.step || tr.quietT > 7) {
        tr.step = step; tr.quietT = 0;
        if (step === 'ground') this.ui.tutorialHint('ground');
        else if (step === 'grab') this.ui.hint('<b>HOLD</b> the fallen big one', 999, `<div class="hspell">${SPELL_ICON.grasp}</div>`);
        else this.ui.hint('<b>THROW</b> it at another big one', 999, `<div class="hspell">${SPELL_ICON.hurl}</div>`);
      }
      if (!tr.laterShown && tr.t > 25) { tr.laterShown = true; this.ui.trainingBar(tr.spell, tr.n, tr.T.goal, true, this.setPos()); }
      return;
    }
    // the gesture is shown again whenever the player has gone quiet for a few seconds
    const near = alive.some(e => Math.abs(e.pos.x - b.host.pos.x) < 12);
    if (near && !tr.wait && !this.ui.hintFor && tr.quietT > (tr.n ? 6 : 1.2) && b.ready(tr.spell, true)) { tr.quietT = 0; this.ui.tutorialHint(tr.spell); }
    // after a recharge lesson, say clearly when the gift is ready again
    if (tr.wait && b.ready(tr.spell, true)) { tr.wait = false; this.ui.waveText('NOW!'); this.ui.shine('#sp-' + tr.spell); }
    // the way out is offered, never led with
    if (!tr.laterShown && tr.t > 25) { tr.laterShown = true; this.ui.trainingBar(tr.spell, tr.n, tr.T.goal, true, this.setPos()); }
  }
  trainingCast(id) {
    const tr = this.training; if (!tr || tr.ended || id !== tr.spell) return;
    tr.n++; tr.quietT = 0;
    SFX.coin();
    this.ui.trainingBar(tr.spell, tr.n, tr.T.goal, true, this.setPos());
    if (tr.n >= tr.T.goal) {
      tr.ended = true;
      this.game.meta.trained = this.game.meta.trained || {};
      this.game.meta.trained[tr.spell] = true; this.game.saveMeta();
      this.ui.clearHint();
      this.ui.waveText('LEARNED');
      SFX.victory();
      setTimeout(() => this.endTraining(true), 2200);
    } else if (tr.n === 1 && !tr.cdTaught) {
      // the recharge lesson: ask for another cast at once, so the wait is met here and not in a real fight
      setTimeout(() => { if (this.training === tr && !tr.ended) this.ui.waveText('AGAIN!'); }, 700);
    }
  }
  trainingFizzle(id) {
    const tr = this.training; if (!tr || tr.ended || id !== tr.spell) return;
    tr.wait = true; tr.quietT = 0;
    this.ui.clearGhost();
    if (!tr.cdTaught) { tr.cdTaught = true; this.freezeT = 1.6; this.ui.cooldownLesson(id); } // the world stops, flashes red: ON COOLDOWN
  }
  endTraining(passed) {
    const tr = this.training, b = this.battle; if (!tr) return;
    this.training = null;
    document.body.classList.remove('practice');
    this.ui.trainingBarRemove();
    this.ui.clearHint();
    if (this.game.run?.tutorial && b) { this.trainSet = null; return this.bodyDies(); } // the opening goes on right here (opening.js)
    if (b) { b.dispose(); this.battle = null; }
    document.body.classList.remove('dying', 'victory');
    clearFX();
    const set = this.trainSet;
    if (!passed) { // Skip: the whole session ends here
      this.trainSet = null;
      const d = set ? set.done : tr.done; return d ? d() : this.town();
    }
    // a gift that completes a set opens its advanced yard straight away (Ground after Hurl: heavy into heavy)
    const adv = this.nextTraining(true);
    if (set) {
      if (adv && !set.list.includes(adv)) { this.game.run.trainOffered[adv] = true; set.list.push(adv); }
      if (++set.i < set.list.length) { const nx = set.list[set.i]; this.ui.toast(`Next: ${trainName(nx)}`, 1800); setTimeout(() => { if (this.trainSet === set) this.startTraining(nx, null); }, 500); return; }
      this.trainSet = null;
      return set.done ? set.done() : this.town();
    }
    if (adv) { this.game.run.trainOffered[adv] = true; const back = () => (tr.done ? tr.done() : this.town()); this.ui.askPractice(adv, () => this.startTraining(adv, tr.done), back, `A harder lesson: ${trainName(adv)}?`); return; }
    tr.done ? tr.done() : this.town();
  }
  setPos() { const t = this.trainSet; return t && t.list.length > 1 ? `${t.i + 1}/${t.list.length}` : ''; }
  // the Cathedral: gifts learned there are practised together once the player is done learning
  queuePractice(s) { (this.pendingPractice = this.pendingPractice || []).includes(s) || this.pendingPractice.push(s); }
  panelClosed() { this.askPending(); }
  askPending() {
    const list = (this.pendingPractice || []).filter(s => TRAINING[s]); this.pendingPractice = [];
    if (!list.length || this.training) return false;
    const r = this.game.run; r.trainOffered = r.trainOffered || {}; for (const s of list) r.trainOffered[s] = true;
    this.ui.askPractice(list, () => this.startPractice(list, () => this.town()), null);
    return true;
  }
  // the next yard this worm should see: an owned gift never practised, or an advanced yard whose gifts are all owned
  nextTraining(advancedOnly = false) {
    const g = this.game, r = g.run; if (!r) return null;
    const trained = g.meta.trained || {}, offered = r.trainOffered = r.trainOffered || {};
    const owned = (id) => (r.spells[id] || 0) > 0;
    const ids = [...(advancedOnly ? [] : SPELL_ORDER), ...Object.keys(TRAINING).filter(k => TRAINING[k].needs)];
    return ids.find(id => TRAINING[id] && !trained[id] && !offered[id] && (TRAINING[id].needs ? TRAINING[id].needs.every(q => owned(q) && trained[q]) : owned(id))) || null;
  }
  // a gift that was never practised gets its yard on the way into town (once per run; the Cathedral can repeat it)
  maybeTrain() {
    const g = this.game, r = g.run; if (!r || !g.host || this.training) return false;
    if (!r.missionsDone) return false; // nothing before the first fight: that fight teaches the first gift itself
    // a gift already cast a few times in real fights needs no yard (the Cathedral can still run one)
    const T = this.teach, used = (id) => T ? (T.stats(id).prompted + T.stats(id).unprompted) >= 3 : false;
    for (let s0 = this.nextTraining(); s0 && !TRAINING[s0].needs && used(s0); s0 = this.nextTraining()) r.trainOffered[s0] = true;
    // every gift waiting for its yard is offered in one go, practised one after another
    const list = [];
    for (let s = this.nextTraining(); s; s = this.nextTraining()) {
      if (!TRAINING[s].needs && used(s)) { r.trainOffered[s] = true; continue; }
      r.trainOffered[s] = true; list.push(s);
      if (TRAINING[s].needs) break; // an advanced yard comes last
    }
    if (!list.length) return false;
    g.saveRun();
    this.ui.askPractice(list, () => this.startPractice(list, () => this.town()), null);
    return true;
  }
}
