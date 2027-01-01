// PARAXITICAL — the body you are in: it stands in the crypt (js/ui/crypt.js) beside what it does in a fight, in exact numbers, and beside its
// life: a candle as tall as the years it has left. The town waits outside, and is built again when the page closes.
// (The classic look has a drawn page: panelHost, js/ui/panels.js)
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { makeHostBody } from '../battle/actors.js';
import { partMesh } from '../sculpt/look.js';
import { lifeCandle } from '../sculpt/crypt.js';
import { GEAR, PARASITES, stageOf } from '../game/data.js';
import { stageGives } from './stage.js';
import { V, clamp, GOLD, BONE, sign, cut, fires, halo, darkAir, blot, stone, openRoom, wormPicture } from './crypt.js';

const BODY = -3.15, LIFE = 3.35, K = 1.72, DIM = '#c2b48f'; // where the body and its candle stand, and how large the body is
const TW = 4.7, TH = 4.5, TY = 2.42; // the sheet its numbers are written on
// letters pressed into the wax with a hot iron
function burnt(g, t, x, y, size, weight = 700) { g.font = `${weight} ${size}px Cinzel`; g.fillStyle = 'rgba(255,240,200,.5)'; g.fillText(t, x + size * 0.02, y + size * 0.035); g.fillStyle = '#2b150b'; g.fillText(t, x, y); }
// a thin gilded line with a small jewel in the middle of it
function rule(q, y) {
  const line = q.createLinearGradient(0.6, 0, TW - 0.6, 0); line.addColorStop(0, 'rgba(210,180,120,0)'); line.addColorStop(0.5, 'rgba(225,190,120,.75)'); line.addColorStop(1, 'rgba(210,180,120,0)'); q.fillStyle = line; q.fillRect(0.6, y, TW - 1.2, 0.014);
  for (const [dx, k] of [[0, 1], [-0.17, 0.5], [0.17, 0.5]]) { const x = TW / 2 + dx, u = 0.075 * k, c = y + 0.007; q.beginPath(); q.moveTo(x, c - u); q.lineTo(x + u, c); q.lineTo(x, c + u); q.lineTo(x - u, c); q.closePath(); q.fillStyle = k === 1 ? '#7d2218' : '#a07c42'; q.fill(); q.strokeStyle = '#160a05'; q.lineWidth = 0.012; q.stroke(); }
}

export class UIBodyRoom {
  openBody() {
    const line = document.getElementById('toast'); if (line) line.style.opacity = 0; // a line still up would lie over the page
    this.app.crypt({ bodies: [this.game.host], worm: this.game.run.parasite }, () => this.bodyRoom());
  }
  bodyRoom() {
    const G = this.game, h = G.host, worm = G.run.parasite, eff = G.hostEffective(), worn = G.gearOf(h), armour = Math.round((1 - eff.dmgTaken) * 100), kind = worm !== 'vermis' && PARASITES[worm]?.name; // the first worm is not named: it is all a new player knows
    this.panel(''); const shut = this.actions.closeOver; this.over.innerHTML = '';
    this.act('closeOver', () => { this.app.townView(); this.veil(); shut(); });
    this.veil();
    const S = openRoom('page', { pos: [0, 2.6, 12.4], look: [0, 2.28, 0], light: [0.95, 1.2, 0.5], candles: false }, this, this.over), g = S.g; // (its life is the only flame in the room)
    document.body.classList.add('in-crypt'); S.off.push(() => document.body.classList.remove('in-crypt')); // (the town's signs wait: css/crypt.css)
    S.el.innerHTML = '<button class="btn cr-x" data-act="closeOver" aria-label="Close">✕</button>';
    g.add(darkAir(-1.6, 0.9), blot(BODY, 0.012, 0.2, 3.6, 2.2, 0.85), blot(LIFE, 0.012, 0.3, 3.2, 2.6, 0.75));

    // what it does in a fight, each with its thing beside it
    const rows = [[Math.round(eff.dmg), 'Power', 'damage a hit', 'power'], [Math.round(eff.hpMax), 'Health', '', 'health'], [eff.atkSpeed.toFixed(2), 'Attack Speed', 'hits a second', 'speed']]; if (armour > 0) rows.push([armour + '%', 'Armour', 'damage blocked', 'armour']);
    const stage = stageOf(h.age), sy = kind ? 1.22 : 0.74, top = kind ? 1.6 : 1.14, H = rows.length > 3 ? 0.7 : 0.9, rowY = (i) => top + H * (i + 0.5), small = rows.length > 3 ? 0.8 : 1;
    const text = sign(TW, TH, (q, W) => {
      cut(q, h.name, W / 2, 0.34, Math.min(0.3, 5.4 / h.name.length));
      if (kind) { // which worm is in it, and its picture
        const a = 'Parasite Type: ', z = 0.175, P = 0.72; q.font = `700 ${z}px Cinzel`; const wa = q.measureText(a).width, wb = q.measureText(kind).width, x = W / 2 - (wa + wb + P + 0.06) / 2, pic = wormPicture(worm);
        q.textAlign = 'left'; cut(q, a, x, 0.82, z, DIM); cut(q, kind, x + wa, 0.82, z, '#93e6a0'); q.textAlign = 'center';
        if (pic) { q.shadowColor = '#000'; q.shadowBlur = 16; q.drawImage(pic, x + wa + wb + 0.06, 0.8 - P / 2, P, P); q.shadowBlur = 0; }
      }
      { // the stage of its life, and what it does to the numbers under it
        const a = stage.name, b = `  ${stageGives(stage)} power and health`, z = 0.2, y = 0.155; q.font = `700 ${z}px Cinzel`; const wa = q.measureText(a).width; q.font = `600 ${y}px Cinzel`; const x = (W - wa - q.measureText(b).width) / 2;
        q.textAlign = 'left'; cut(q, a, x, sy, z, stage.color); cut(q, b, x + wa, sy + 0.015, y, DIM, 600); q.textAlign = 'center';
      }
      rule(q, top - 0.1);
      rows.forEach(([v, word, unit], i) => { const y = rowY(i); q.textAlign = 'right'; cut(q, v, 1.95, y, 0.6, GOLD); q.textAlign = 'left'; cut(q, word, 2.86, y - (unit ? 0.13 : 0), 0.235); if (unit) cut(q, unit, 2.86, y + 0.17, 0.165, DIM, 600); q.textAlign = 'center'; });
    }, 340);
    text.renderOrder = 20; text.position.set(0, TY, 0.6); g.add(text);
    rows.forEach(([, , , id], i) => { const speed = id === 'speed', m = stone(id, 0.05, TY + TH / 2 - rowY(i) + (speed ? -0.02 : 0.02), 0.5); m.scale.setScalar((speed ? 0.82 : 0.76) * small); m.rotation.set(0.12, speed ? 0 : -0.3, 0); g.add(m); });
    const shade = blot(0.2, 1.75, -0.3, 8.4, 7.4, 0.95); shade.rotation.x = Math.PI / 2; shade.renderOrder = 5; // darkness behind the words
    const skull = stone('skull', LIFE - 1.3, 0.2, 1.35); skull.scale.setScalar(0.8); skull.rotation.set(-0.12, -0.5, 0.1); g.add(shade, skull, blot(LIFE - 1.3, 0.014, 1.35, 0.8, 0.6, 0.8));

    const b = S.body(makeHostBody({ ...h, gear: { ...worn }, weapon: GEAR[worn.weapon]?.kind || h.weapon }, G.world, worm), BODY, 0.02, 0.2, K);
    // a long weapon is held lower, its butt on the stone, so that it is seen whole
    const w = b.weapon, base = w?.position.clone(), a0 = V(), a1 = V(), low = (b.weapon25 || GEAR[worn.weapon]?.kind) === 'spear' ? 0.6 * K : 0;
    const lower = () => { if (!low || !w) return; w.position.copy(base); b.root.updateWorldMatrix(true, true); w.parent.worldToLocal(a0.set(0, 0, 0)); w.parent.worldToLocal(a1.set(0, -low, 0)); w.position.add(a1.sub(a0)); };

    // its life: the candle, its age written round the wax and its last year on the stone under it
    const tall = 1.12 + 0.043 * clamp(h.lifespan - h.age, 0, 60), y0 = 0.62, wax = lifeCandle(tall), candle = partMesh(wax); candle.position.set(LIFE, y0, 0); g.add(stone('plinth', LIFE), candle); S.off.push(() => wax.dispose());
    const age = sign(1.0, 1.0, (q, W) => { burnt(q, 'Age', W / 2, 0.17, 0.235, 800); burnt(q, h.age, W / 2, 0.6, h.age > 99 ? 0.42 : 0.58); }), R0 = 0.535, arc = 1.0 / R0;
    age.geometry.dispose(); age.geometry = new THREE.CylinderGeometry(R0, R0, 1, 24, 1, true, -arc / 2, arc); age.position.set(LIFE, y0 + tall - 0.74, 0); age.rotation.y = -Math.atan2(LIFE, 12.4); // (it faces you, not straight ahead)
    const dies = sign(1.72, 0.36, (q, W, hh) => cut(q, `Dies at ${h.lifespan}`, W / 2, hh / 2, 0.215)); dies.position.set(LIFE, 0.375, 0.7);
    const fy = y0 + tall + 0.12, ha = halo(LIFE, fy + 0.12, -0.3, 4.6), warm = R.spellLight, was = [warm.color.getHex(), warm.distance]; g.add(age, dies, fires([[LIFE + 0.01, fy, 0.05, 1.75]]), ha);
    warm.color.setHex(0xffa450); warm.distance = 9; warm.position.set(LIFE, fy + 0.3, 0.9); S.off.push(() => { warm.color.setHex(was[0]); warm.distance = was[1]; });
    S.lamp([BODY + 1.6, 5.6, 6.4], [BODY, 1.6, 0], 0.4).intensity = 50; S.lamp([LIFE - 1.6, 4.6, 6.4], [LIFE, 1.6, 0], 0.3).intensity = 26; S.lamp([-1.8, 5.2, 6], [0, 1.75, 0.5], 0.36).intensity = 46;
    S.tick = (dt) => { b.animate(dt, { mode: 'idle', facing: 1 }); b.yaw.rotation.y = 0.5; lower(); const f = Math.sin(S.t * 9) * 0.5 + Math.sin(S.t * 23) * 0.3; ha.material.opacity = 0.28 + 0.03 * f; warm.intensity = 9 + 0.9 * f; };
  }
}
