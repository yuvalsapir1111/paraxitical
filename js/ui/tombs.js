// PARAXITICAL — the choice of a body: three of them laid out on stone tombs, with what each is good at cut into the stone (Power, Health,
// Attack Speed, and its years) and a button with its price under each. The worm on the floor crawls to the one that is pointed at. BUY:
// it leaps into the chest, and the body sits up with green eyes. (The classic look has cards instead: js/ui/chart.js)
import { R, addShake } from '../engine/render.js';
import { blood, possessFx, ring, dustFx } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { makeHostBody } from '../battle/actors.js';
import { WORLDS, stageOf } from '../game/data.js';
import { stageGives } from './stage.js';
import { mark } from './glyphs.js';
import { V, clamp, ease, ROWS, GOLD, BONE, sign, cut, fires, darkAir, blot, stone, openRoom, choose, Crawler } from './crypt.js';

const AT = [-3.0, 0, 3.0], TOP = 1.44; // where the tombs stand, and how high a body lies on them
// laid out like a knight on his tomb: legs straight, both hands on the weapon on the chest
const REST = { hy: 0, tx: 0.02, nx: 0.1, lx: 0.1, lz: 0.1, el: -1.75, rx: 0.12, rz: -0.12, er: -1.7, wx: 0.1, fL: 0.03, fR: -0.03 }, LAID = 0.95;
const SIT = { hy: 0, hx: 1.28, tx: 0.16, nx: -0.08, ny: -1.2, lx: -0.25, lz: -0.05, el: -0.35, rx: -0.2, rz: 0.1, er: -0.75, wx: 0.2, fL: 0.05, fR: -0.05 }; // it sits up, and turns its head to you
const between = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = (a[n] || 0) + ((b[n] || 0) - (a[n] || 0)) * k; return o; };

export class UITombs {
  // first: a player's first run. No way back to the worlds (this one was picked for them), and one line says what is going on
  openTombs(cands, first = false) {
    const g = this.game, app = this.app, le = () => g.run.le;
    const S = openRoom('tombs', { pos: [0, 4.0, 11.3], look: [0, 0.9, 0], light: [1.0, 1.3, 0.55] }, this);
    const had = g.run.stats?.hosts?.at(-1), dead = first && had && had.cause !== 'left';
    S.el.innerHTML = `<div class="topbar"><span></span><div class="cr-purse"></div></div>${first ? `<div class="cr-say">${dead ? 'Your body is dead. You are the worm, and you live on.<br>' : ''}You can change bodies only here</div>` : '<button class="btn cr-back" data-act="backChart" aria-label="Back to the worlds">←</button>'}
      ${cands.map((_, i) => `<button class="btn cr-buy" data-act="buy" data-arg="${i}"></button>`).join('')}`;
    const btns = [...S.el.querySelectorAll('.cr-buy')];
    // too dear: a grey button and a red price. When not one of the three can be paid for, a body worth at most twice the purse takes all there is
    const price = this.priceTombs = () => {
      S.el.querySelector('.cr-purse').innerHTML = this.plaques();
      btns.forEach((q, i) => { const h = cands[i], last = g.lastChance(h, cands), can = last || h.cost <= le(); q.classList.toggle('green', can); q.classList.toggle('poor', !can); q.innerHTML = `${last ? 'Give all' : 'Buy'}<span class="flame"></span><b>${last ? Math.round(le()) : h.cost}</b>`; });
    };
    price();
    this.act('buy', (i) => app.possess(cands[+i]));
    this.act('backChart', () => app.backToChart());

    const best = (key) => Math.max(...cands.map(h => mark(h.stats[key]))), F = [], signs = [], bodies = [];
    S.g.add(darkAir(-2.2, 0.74));
    const lamps = cands.map((h, i) => {
      const x = AT[i]; S.g.add(stone('tomb', x), blot(x, 0.012, 0.35, 4.4, 2.6, 0.75));
      const b = S.body(makeHostBody({ ...h, gear: h.gear || {} }, WORLDS.find(w => w.id === h.worldId), null), x + 1.2, TOP, 0.06, 1.2); bodies.push(b);
      b.root.rotation.z = Math.PI / 2; for (const e of b.eyes) e.visible = false; for (let n = 0; n < 40; n++) b.animate(0.05, { mode: 'act', facing: 1, rate: 30, pose: REST }); b.yaw.rotation.y = LAID;
      for (const [cx, cz, s] of [[-1.2, 0.5, 1], [-1.02, 0.56, 0.72], [1.24, 0.52, 0.85]]) { const c = stone('stub', x + cx, 1.23, cz); c.scale.y = s; S.g.add(c); F.push([x + cx, 1.23 + 0.2 * s, cz, 0.42]); }
      const p = sign(2.5, 0.8, (c, w) => ROWS.forEach(([key, word], n) => { const v = mark(h.stats[key]), top = v === best(key), X = w / 2 + [-0.86, -0.17, 0.68][n]; cut(c, v, X, 0.31, top ? 0.52 : 0.44, top ? GOLD : BONE); cut(c, word, X, 0.685, 0.122, top ? GOLD : BONE); }));
      const y = sign(2.5, 0.17, (c, w, hh) => { // the stage of its life in its own colour, its age, and the age it dies at
        const s = stageOf(h.age), word = `${s.name} ${stageGives(s)}`, rest = `  ·  Age ${h.age}  ·  Dies at ${h.lifespan}`, z = 0.126; c.font = `700 ${z}px Cinzel`; const a = c.measureText(word).width, b = c.measureText(rest).width, x = (w - a - b) / 2;
        c.textAlign = 'left'; cut(c, word, x, hh / 2, z, s.color); cut(c, rest, x + a, hh / 2, z); c.textAlign = 'center'; });
      p.position.set(x, 0.65, 0.5); y.position.set(x, 1.15, 0.72); S.g.add(p, y); signs.push([p, y]);
      return S.lamp([x - 0.6, 5.6, 3.4], [x, 0.9, 0], 0.42, 14);
    });
    const fl = fires(F); S.g.add(fl);
    const can = (h) => h.cost <= le() || g.lastChance(h, cands), C = choose(S, this, AT, 2.45, Math.max(0, can(cands[1]) ? 1 : cands.findIndex(can)));
    const worm = new Crawler(S, AT[C.sel], g.run.parasite); let flare = 1;
    S.tick = (dt) => {
      C.tick(dt);
      C.k.forEach((k, i) => {
        const mine = S.act && i === C.sel, c = Math.max(0.2, 0.5 + 0.5 * k) * (mine ? 0.7 : 1); lamps[i].intensity = Math.max(3, 14 + 38 * k);
        for (let j = 0; j < 3; j++) fl.lit(i * 3 + j, Math.max(0, 0.02 + k) * (mine ? flare : 1)); signs[i].forEach(s => s.material.color.setScalar(c));
      });
      if (S.act) S.act(dt); else worm.to(AT[C.sel], dt);
    };
    this.vesselKeys = (k) => { if (S.act || this.panelOpen) return; if (k === 'enter') this.actions.buy(C.sel); if (k === 'arrowleft') C.pick((C.sel + 2) % 3); if (k === 'arrowright') C.pick((C.sel + 1) % 3); if (!first && (k === 'q' || k === 'escape')) this.actions.backChart(); };

    // it is paid for (App.possess): the worm gathers itself, leaps off the floor into the chest, and is gone inside. The body jerks, sits
    // up on its tomb, and looks at you with green eyes. About four seconds
    this.leap = (h, done) => {
      const i = cands.indexOf(h), b = bodies[i], x = AT[i], chest = V(x - 0.34, 1.78, 0.34), cam = R.shot, from0 = { pos: [...cam.pos], look: [...cam.look] }, near = { pos: [x * 0.86, 3.0, 8.0], look: [x, 1.55, 0] }, face = { pos: [x * 0.95, 2.85, 5.7], look: [x - 0.35, 2.15, 0] };
      const head = worm.head; let phase = 'come', pt = 0, all = 0, from = null, home = null, woke = false, dark = false, gone = false; const go = (p) => { phase = p; pt = 0; };
      const lay = (dt, pose, yaw = LAID, rate = 26) => { b.animate(dt, { mode: 'act', facing: 1, rate, pose }); b.yaw.rotation.y = yaw; };
      const film = (to, q, a) => { for (const n of ['pos', 'look']) to[n].forEach((v, j) => { const s = a ? a[n][j] : cam[n][j]; cam[n][j] = s + (v - s) * q; }); };
      C.pick(i, true); price(); S.el.classList.add('gone');
      S.act = (dt) => {
        pt += dt; all += dt; worm.t += dt;
        film(near, ease(clamp(all / 1.5, 0, 1)), from0); if (phase === 'wake') film(face, ease(clamp(pt / 1.3, 0, 1)));
        if (phase === 'come') { // to the side of its tomb, fast
          const d = x + 0.75 - head.x; worm.speed = Math.min(7, Math.abs(d) * 9); head.x += Math.sign(d) * Math.min(Math.abs(d), worm.speed * dt); worm.track();
          if (Math.abs(d) < 0.06 || pt > 0.9) { home = head.clone(); SFX.squelch?.(0.5); go('gather'); }
        } else if (phase === 'gather') { // it pulls itself together, like a spring
          const k = ease(clamp(pt / 0.34, 0, 1)); head.set(home.x - 0.42 * k, home.y - 0.03 * k, home.z + 0.1 * k); worm.speed = 3 + 3 * k;
          if (pt > 0.36) { from = head.clone(); SFX.squelch?.(0.9); SFX.whisper?.(); dustFx(from.clone().setY(0), 3, 0.7); go('leap'); }
        } else if (phase === 'leap') {
          const k = Math.min(1, pt / 0.4), q = k * (0.55 + 0.45 * k); head.copy(from).lerp(chest, q); head.y += Math.sin(q * Math.PI) * 1.35; worm.speed = 0; worm.track();
          if (k >= 1) { SFX.chomp?.(); SFX.squelch?.(1); blood(chest, 18, V(0.2, 1, 0.3), 4, 1); addShake(0.32); b.setFlash?.(0.5, 0xffd9b0); go('in'); }
        } else if (phase === 'in') { // it goes in, and the body jerks with every ring of it
          worm.eaten += dt * 3.6; const j = Math.sin(pt * 41), q = Math.sin(pt * 29 + 1); b.root.position.y = TOP + Math.abs(j) * 0.06;
          lay(dt, { ...REST, hx: 0.12 + 0.12 * j, tx: -0.15 + 0.12 * q, nx: -0.35 + 0.2 * j, lx: -0.5 + 0.5 * q, el: -0.9 + 0.5 * j, rx: -0.2 + 0.25 * j, er: -1.3 + 0.3 * q, fL: 0.05 + 0.12 * j, fR: -0.05 - 0.12 * q }, LAID, 40);
          if (Math.random() < dt * 14) blood(chest, 3, V(0, 1, 0.4), 2.6, 0.7); if (worm.eaten > worm.length) go('still');
        } else if (phase === 'still') { b.root.position.y = TOP; lay(dt, REST, LAID, 12); flare = 0.25; if (pt > 0.3) go('wake'); // one breath of nothing: the candles sink
        } else {
          if (!woke) { woke = true; for (const e of b.eyes) e.visible = true; b.setEyes('green'); R.spellLight.color.setHex(0x7fbf8a); possessFx(chest.clone().setZ(0.6), 0.26); ring(V(x, 1.26, 0.2), 0x9dffb0, 1.5, 0.6); SFX.possess?.(); addShake(0.4); }
          const k = ease(clamp((pt - 0.12) / 0.75, 0, 1)); flare = 1 + 0.7 * Math.max(0, 1 - pt); lay(dt, between(REST, SIT, k), LAID + (1.32 - LAID) * k, 22); b.setFlash?.(Math.max(0, 0.75 - pt * 0.7), 0x9dffb0);
          R.spellLight.position.set(x, 2.8, 2); R.spellLight.intensity = Math.max(0, 26 * (1 - pt / 1.5));
          if (pt > 1.45 && !dark) { dark = true; S.el.classList.add('dark'); } if (pt > 1.95 && !gone) { gone = true; done(); return; }
        }
        worm.body.layout(dt);
      };
    };
  }
}
