// PARAXITICAL — the choice of a world: three stone gates in the crypt (js/ui/crypt.js). Through each one its own place is seen, and on the
// stone under it how old its bodies get and what they are better or worse at than others. (The classic look has cards: js/ui/chart.js)
import * as THREE from 'three';
import { WORLDS } from '../game/data.js';
import { ARCH } from '../sculpt/crypt.js';
import { ROWS, GOLD, BONE, view, sign, cut, fires, darkAir, blot, stone, openRoom, choose, Crawler } from './crypt.js';

const AT = [-3.0, 0, 3.0];
// the picture that fills a gate's opening
function pane(map) {
  const w = ARCH.half + 0.05, r = w * ARCH.bend, top = ARCH.spring + Math.sqrt(r ** 2 - (r - w) ** 2), pts = [];
  for (let i = 0; i <= 24; i++) { const y = i / 24 * top; pts.push([Math.max(0, y < ARCH.spring ? w : Math.sqrt(Math.max(0, r ** 2 - (y - ARCH.spring) ** 2)) - (r - w)), y]); }
  const s = new THREE.Shape(); s.moveTo(-w, 0); for (const [x, y] of pts) s.lineTo(x, y); for (const [x, y] of [...pts].reverse()) s.lineTo(-x, y);
  const g = new THREE.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (top * 0.86) + 0.5, p.getY(i) / top);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, fog: false })); m.userData.own = true; return m;
}
// more than others, or less, cut into the stone like the letters
function arrow(g, x, y, r, up) {
  const d = up ? 1 : -1; g.beginPath(); g.moveTo(x, y - r * d); g.lineTo(x + r * 0.95, y + r * 0.72 * d); g.lineTo(x - r * 0.95, y + r * 0.72 * d); g.closePath();
  g.save(); g.translate(-0.008, -0.012); g.fillStyle = 'rgba(0,0,0,.9)'; g.fill(); g.restore(); g.fillStyle = up ? GOLD : '#b4604a'; g.fill();
}

export class UIGates {
  openGates(offers) {
    const S = openRoom('gates', { pos: [0, 3.9, 12.7], look: [0, 1.5, 0], light: [1.0, 1.25, 0.4] }, this), g = S.g, F = [], signs = [], panes = [];
    S.el.innerHTML = `<div class="topbar"><span></span><div>${this.plaques()}</div></div><button class="btn cr-side" data-act="worm">Worm</button><button class="btn cr-side r" data-act="ledger">Goal</button>
      ${offers.map((o, i) => `<button class="btn green cr-buy" data-act="world" data-arg="${i}">Go<span class="flame"></span><b>~${o.cost}</b></button>`).join('')}`;
    this.act('world', (i) => this.app.chooseWorld(+i)); this.act('ledger', () => this.panelLedger()); this.act('worm', () => this.panelWorm());
    g.add(darkAir(-2.2, 0.8));
    const lamps = offers.map((o, i) => {
      const x = AT[i], w = WORLDS.find(q => q.id === o.id), p = pane(view(o.id)); p.position.set(x, 1.22, -0.1); panes.push(p);
      g.add(stone('tomb', x), stone('gate', x, 1.22), p, blot(x, 0.012, 0.35, 4.4, 2.6, 0.75));
      for (const [cx, s] of [[-1.24, 1], [-1.06, 0.7], [1.2, 0.85]]) { const c = stone('stub', x + cx, 1.23, 0.5); c.scale.y = s; g.add(c); F.push([x + cx, 1.23 + 0.2 * s, 0.5, 0.42]); }
      const name = sign(2.3, 0.3, (q, W, H) => cut(q, w.name, W / 2, H / 2, 0.215)), life = sign(2.5, 0.17, (q, W, H) => cut(q, `Bodies die at ${w.life[0]}–${w.life[1]}`, W / 2, H / 2, 0.135));
      const like = sign(2.5, 0.8, (q, W) => ROWS.forEach(([key, word], c) => {
        const X = W / 2 + [-0.86, -0.17, 0.68][c], v = w.like[key] || 0;
        if (v) arrow(q, X, 0.33, 0.17, v > 0); else { q.fillStyle = 'rgba(211,199,171,.45)'; q.fillRect(X - 0.12, 0.315, 0.24, 0.035); }
        cut(q, word, X, 0.685, 0.122, v > 0 ? GOLD : BONE);
      }));
      name.position.set(x, 1.43, 0.24); life.position.set(x, 1.15, 0.72); like.position.set(x, 0.65, 0.5); g.add(name, life, like); signs.push([name, life, like]);
      return S.lamp([x - 0.5, 6, 4.4], [x, 1.5, 0], 0.46);
    });
    const fl = fires(F); g.add(fl);
    const C = choose(S, this, AT, 1.8, 1), worm = new Crawler(S, AT[C.sel], this.game.run.parasite);
    S.tick = (dt) => {
      C.tick(dt); worm.to(AT[C.sel], dt);
      C.k.forEach((k, i) => { lamps[i].intensity = 12 + 40 * k; panes[i].material.color.setScalar(0.42 + 0.75 * k); signs[i].forEach(s => s.material.color.setScalar(0.55 + 0.45 * k)); for (let j = 0; j < 3; j++) fl.lit(i * 3 + j, 0.02 + k); });
    };
  }
}
