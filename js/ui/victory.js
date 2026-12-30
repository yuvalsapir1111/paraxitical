// PARAXITICAL — UI, the victory screen: the first of his heralds. The run is won: the player's own body, in what it wore at the end, stands before the
// whole Eye in its green light. Then one thing after the other: the traitors, struck out as their worms go home; the run in numbers that count up; the bodies
// that carried the worm there; what is won with it, and what is still to play. A click shows all of it at once.
// (A run that is lost ends on js/ui/results.js runEnd.)
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { DECREES, PARASITES, GEAR, RULES, BOSSES } from '../game/data.js';
import { R, setView, render } from '../engine/render.js';
import { SFX } from '../engine/audio.js';
import { SCENE } from '../world/scenes.js';
import { makeHostBody } from '../battle/actors.js';
import { hasWinFilm, startWinFilm } from './bossfilm.js';
import { GLYPH } from './glyphs.js';
import { eyeSVG, wormPic } from './icons.js';
import { esc } from './common.js';

// who stands there: taken from the run before it is put away
export const winner = (g) => (g.host ? { h: g.host, worn: { ...g.gearOf(g.host) }, world: g.world, worm: g.run.parasite } : null);
const SHOT = { pos: [0, 1.15, 8.6], look: [0, 2.5, -4] }, SIZE = 1.4;
// the body on the stage of the void (js/world/scenes.js buildVoid), black against the Eye until the light finds it
export function stageWinner(who) {
  setView('box', SHOT); const L = [R.hemi, R.keyLight, R.moonLight, R.spellLight], was = L.map(l => [l.color.getHex(), l.intensity, l.position.clone()]), ground = R.hemi.groundColor.getHex();
  const b = who && makeHostBody({ ...who.h, gear: { ...who.worn }, weapon: GEAR[who.worn.weapon]?.kind || who.h.weapon }, who.world, who.worm); let t = 0;
  if (b) { b.root.scale.setScalar(SIZE); b.root.position.set(0, 0, 0.6); R.actors.add(b.root); }
  const S = { beat: 0 };
  R.animated.push((_, dt) => {
    dt = Math.min(dt, 0.05); t += dt; S.beat = Math.max(0, S.beat - dt * 1.4); const k = Math.min(1, Math.max(0, (t - 0.7) / 1.6)), u = k * k * (3 - 2 * k);
    R.hemi.color.setHex(0x8fd8a4); R.hemi.groundColor.setHex(0x10261a); R.hemi.intensity = 0.2 + 0.7 * u;
    R.keyLight.color.setHex(0xd8f2cc); R.keyLight.intensity = 0.1 + 2.7 * u; // (from the upper left, in front)
    R.moonLight.color.setHex(0x6dff96); R.moonLight.position.set(3, 8, -12); R.moonLight.intensity = 5 + 5 * S.beat; // the Eye's own light, on its back
    R.spellLight.color.setHex(0x5dff8c); R.spellLight.position.set(0, 3.4, -4.5); R.spellLight.intensity = 14 + 60 * S.beat;
    if (b) { b.animate(dt, { mode: 'idle', facing: 1 }); if (b.yaw) b.yaw.rotation.y = -0.35; }
    if (SCENE.eye) { const s = 1.75 + 0.012 * Math.sin(t * 1.1) + 0.05 * S.beat; SCENE.eye.scale.setScalar(s); SCENE.eye.position.y = 4.3; if (t < 1.5) SCENE.eye.hold = { lid: 0.03 + 0.97 * Math.min(1, t / 1.2) }; else if (SCENE.eye.hold) SCENE.eye.hold = null; }
  });
  SCENE.leave = () => { b?.root.removeFromParent(); L.forEach((l, i) => { l.color.setHex(was[i][0]); l.intensity = was[i][1]; l.position.copy(was[i][2]); }); R.hemi.groundColor.setHex(ground); if (R.shot === SHOT) R.shot = null; };
  return S;
}

export class UIVictory {
  victory(summary, again) {
    this.clear();
    const { run, decrees, unlocks } = summary, D = DECREES.find(d => d.id === run.decreeId) || DECREES[0], bodies = summary.bodies || [], s = run.stats, bells = D.id === 'bells', last = bodies[bodies.length - 1];
    const oldest = bodies.reduce((a, b) => Math.max(a, b.age || 0), 0);
    const sums = [[Math.min(RULES.runYears, Math.floor(run.year)), 'years'], [s.kills, 'slain'], [bodies.length, bodies.length === 1 ? 'body worn' : 'bodies worn'], [s.topCombo, 'kills in a row'], [s.topKills, 'slain in one fight'], [bodies.length > 1 ? oldest : 0, 'years, the oldest body']].filter(([n], i) => n > 1 || i < 2);
    const prize = (id) => `<div class="vc-prize"><i>${wormPic(id)}</i><div><small>A new worm</small><b>${esc(PARASITES[id].name)}</b><span>${esc(PARASITES[id].did)}</span></div></div>`;
    this.act('again', () => { this.stopVictory(); again(); });
    this.act('watchWin', () => { this.showAll(); startWinFilm(this.app); });
    this.bindPicture(summary);
    this.root.innerHTML = `<div class="victory">
      <div class="vc-top">${SCENE.eye ? '' : `<div class="lord-eye">${eyeSVG(1, '#7fbf8a')}</div>`}<h1>${bells ? 'THE LORD IS WHOLE' : 'THE LORD IS PLEASED'}</h1><p>${D.won}</p></div>
      <div class="vc-l">
        <div class="vc-foes">${D.steps.map((x, i) => `<div class="vc-foe"><i>${bells ? GLYPH.soul : GLYPH.boss}</i><b>${esc(BOSSES[x.boss]?.name || x.name)}</b><small>${s.fell?.[i] ? `year ${s.fell[i]}` : ''}</small></div>`).join('')}</div>
        ${this.galleryHTML(bodies, 'small')}
      </div>
      <div class="vc-r">
        <div class="vc-sums">${sums.map(([n, word]) => `<div class="vc-sum"><b data-n="${n}">0</b><span>${word}</span></div>`).join('')}</div>
        <div class="vc-gifts">${unlocks.length ? `<div class="lp-h">Yours from now on</div>${unlocks.map(prize).join('')}` : ''}${this.leftToPlay(run, decrees)}</div>
      </div>
      <div class="vc-foot">${last ? `<div class="vc-name"><b>${esc(last.name)}</b><span>${bells ? 'the first of his heralds' : 'who stood at the end'}</span></div>` : ''}
        <div class="rbtns"><button class="btn big green" data-act="again">Return to the dark</button>${bells && hasWinFilm() ? '<button class="btn" data-act="watchWin">▸ Watch again</button>' : ''}${bodies.length ? this.pictureButtons() : ''}</div></div>
    </div>`;
    const el = this.root.firstElementChild, stage = summary.stage, V = this._vic = { el, timers: [], raf: 0 }, at = (t, f) => V.timers.push(setTimeout(() => el.isConnected && f(), t * 1000));
    const foes = [...el.querySelectorAll('.vc-foe')], nums = [...el.querySelectorAll('.vc-sum')], cards = [...el.querySelectorAll('.gbody')], gifts = [...el.querySelectorAll('.vc-prize, .lp-c')];
    const count = (x, sec) => { const b = x.firstElementChild, n = +b.dataset.n, t0 = performance.now(); x.classList.add('in'); const step = () => { const k = Math.min(1, (performance.now() - t0) / 1000 / sec); b.textContent = V.done ? n : Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && !V.done && el.isConnected) requestAnimationFrame(step); else b.textContent = n; }; step(); };
    const show = (q) => el.querySelectorAll(q).forEach(x => x.classList.add('in'));
    let t = 0.9; at(t, () => { el.classList.add('named'); SFX.lord(); }); t += 1.5;
    foes.forEach((f, i) => { at(t + i * 0.75, () => { f.classList.add('in'); SFX.thunk(); }); at(t + i * 0.75 + 0.35, () => { f.classList.add('gone'); SFX.rip(); if (stage) stage.beat = 1; }); }); t += foes.length * 0.75 + 0.3;
    nums.forEach((x, i) => at(t + i * 0.28, () => { count(x, 0.7); SFX.tick(); })); t += nums.length * 0.28 + 0.3;
    at(t - 0.2, () => show('.gal-h')); const gap = Math.min(0.3, 2.4 / Math.max(1, cards.length)); cards.forEach((c, i) => at(t + i * gap, () => { c.classList.add('in'); SFX.thunk(); })); t += cards.length * gap + 0.3;
    at(t - 0.2, () => show('.lp-h')); gifts.forEach((c, i) => at(t + i * 0.22, () => { c.classList.add('in'); if (c.matches('.vc-prize')) { SFX.possess(); if (stage) stage.beat = 0.6; } else SFX.tick(); }));
    el.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) this.showAll(); });
  }
  // everything at once
  showAll() {
    const V = this._vic; if (!V || V.done) return; V.done = true; V.timers.forEach(clearTimeout); V.el.classList.add('named');
    for (const x of V.el.querySelectorAll('.vc-foe, .vc-sum, .gbody, .vc-prize, .lp-c, .gal-h, .lp-h')) x.classList.add('in', ...(x.matches('.vc-foe') ? ['gone'] : []));
    for (const b of V.el.querySelectorAll('.vc-sum b')) b.textContent = b.dataset.n;
  }
  stopVictory() { this._vic?.timers.forEach(clearTimeout); this._vic = null; }
}
// the stage as it is now, for the picture to share
export function stagePicture() {
  if (!SCENE.eye) return null; render(); const c = document.createElement('canvas'), s = R.renderer.domElement; c.width = 1200; c.height = 630; const k = Math.max(1200 / s.width, 630 / s.height), w = 1200 / k, h = 630 / k;
  c.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, 1200, 630); return c;
}
