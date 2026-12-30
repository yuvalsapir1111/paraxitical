// PARAXITICAL — Battle, what the bought gear does by itself: a shield stops whole blows or sends shots back, the Drowned Hook drags a foe in,
// a bell stuns, and a charm drinks from what the gifts kill.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R, addKick } from '../engine/render.js';
import { floatText, ring, metalSparkFx } from '../engine/fx.js';
import { BLOCK, DRAG, MIRROR } from '../game/data.js';
import { SFX } from '../engine/audio.js';
import * as THREE from 'three';
import { V, flat, Chain } from './parts.js';

const SHARD = new THREE.BoxGeometry(0.55, 0.07, 0.07), GLASS = new THREE.MeshBasicMaterial({ color: 0xbff5e0 }); // a shot on its way back

export class BattleShield {
  // A blow meets the shield: what is left of it (0: stopped). A Great One's blow is too heavy to stop, it is halved.
  // The shield is ready when a wave begins; one without `every` stays down until the next wave.
  shieldBlow(dmg, src) {
    const it = this.eff.shield, h = this.host;
    if (this.t < (this.blockAt || 0) || (it.stats.mirror && src)) return dmg; // (the mirror does nothing against a blow)
    this.blockAt = it.every ? this.t + it.every : Infinity;
    const way = src ? Math.sign(src.pos.x - h.pos.x) || h.facing : -(this.shotFrom || -h.facing);
    floatText(h.center.add(V(0, 0.8, 0)), it.stats.mirror ? 'SENT BACK' : 'BLOCKED', 'green'); SFX.clink();
    metalSparkFx(h.center.clone().add(V(way * 0.45, 0.15, 0.7)), V(-way, 0.2, 0), 1);
    h.body.recoil?.(-way, 0.3); addKick(-way * 0.08, 0);
    if (it.stats.mirror) this.sendBack(dmg, way);
    if (it.stats.toll) this.tollOut(BLOCK.tollR, BLOCK.tollStun);
    return src?.boss ? dmg * BLOCK.boss : 0;
  }
  // a bell is heard: whoever stands near is dazed
  tollOut(r, stun) {
    const h = this.host; SFX.bell(0.6); ring(V(h.pos.x, 0.1, h.pos.z), 0xc9a24a, 8, 0.6);
    for (const e of this.enemies) if (!e.dead && !e.boss && !(e.ally > 0) && !e.grabbed && flat(e.pos, h.pos) < r) { e.stun = Math.max(e.stun || 0, stun); e.attackT = -1; }
  }
  // the Drowned Mirror: the shot flies back at whoever shoots from that side, or else at the farthest foe there
  sendBack(dmg, way) {
    const h = this.host, from = h.center.add(V(way * 0.6, 0.2, 0.3)), far = this.enemies.filter(e => !e.dead && !(e.ally > 0) && !e.grabbed && !e.away && (e.pos.x - h.pos.x) * way > 0);
    const e = far.sort((a, b) => (b.def?.ranged ? 100 : 0) - (a.def?.ranged ? 100 : 0) + flat(b.pos, h.pos) - flat(a.pos, h.pos))[0]; if (!e) return;
    const d = e.center.sub(from), t = Math.max(0.12, Math.abs(d.x) / 26), m = new THREE.Mesh(SHARD, GLASS); m.position.copy(from); R.fx.add(m);
    this.arrows.push({ m, vel: d.divideScalar(t), g: 0, life: t + 0.4, stuck: false, team: 'host', dmg: dmg * MIRROR / 1.4 }); // (updateArrows makes it 1.4 times as hard)
  }
  // a foe died of a gift: the Jarred Leech feeds the body, the Cracked Bell wakes the worm sooner
  giftKill() {
    const h = this.host, eff = this.eff;
    if (eff.feed && !h.dead && h.hp < h.hpMax) { const n = Math.min(h.hpMax - h.hp, h.hpMax * eff.feed); h.hp += n; floatText(h.center.add(V(0, 1.1, 0)), '+' + Math.max(1, Math.round(n)), 'green'); }
    if (eff.haste) for (const k in this.cds) if (this.cds[k] > 0) this.cds[k] = Math.max(0, this.cds[k] - eff.haste);
  }

  // the hook flies out to the light foe that stands farthest away, most of all a Bowman, and brings it to the body's feet
  hookFarthest() {
    const h = this.host; let far = null, best = DRAG.from;
    for (const e of this.enemies) {
      if (e.dead || e.boss || !e.light || e.champion || e.ally > 0 || e.grabbed || e.airborne || e.drag || e.dummy || e.def?.flying || e.rise > 0 || e.entering > 0 || e.down > 0) continue;
      const d = flat(e.pos, h.pos); if (d > best && d < DRAG.to) { best = d; far = e; }
    }
    if (!far) return;
    if (far.act) this.endAct(far); // whatever it was about to do
    far.drag = { t: 1.5, rb: new Chain() }; far.attackT = -1; far.turn = false;
    this.hooked = (this.hooked || []).filter(e => e.drag); this.hooked.push(far);
    SFX.clink(); floatText(far.center.add(V(0, 0.8, 0)), 'HOOKED', 'green');
  }
  updateDrag(e, dt) {
    const h = this.host, D = e.drag, dx = h.pos.x - e.pos.x, d = Math.abs(dx);
    if ((D.t -= dt) <= 0 || h.dead || d < 1.5) {
      this.dropDrag(e); e.stun = Math.max(e.stun || 0, DRAG.stun);
      if (d < 2 && !h.dead) { SFX.hit(false, 1); this.damage(e, h.dmg, { cause: 'melee', dir: V(-Math.sign(dx), 0.3, 0), source: 'host' }); } // it is torn off the hook
      return;
    }
    e.pos.x += Math.sign(dx) * Math.min(d - 1.3, DRAG.speed * dt); e.look(dx, 0); e.mode = 'flail';
    const a = h.center.add(V(h.hx * 0.5, 0.2, 0.3)), b = e.center, pts = [];
    for (let i = 0; i < 14; i++) { const u = i / 13, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * 0.15; pts.push(p); }
    D.rb.set(pts);
  }
  dropDrag(e) { e.drag?.rb.dispose(); e.drag = null; }
  // a foe that was killed or grabbed on its way, and the end of the fight: the chain must not be left hanging
  tidyDrags(all) {
    if (this.hooked?.length) this.hooked = this.hooked.filter(e => { if (e.drag && (all || e.dead || e.grabbed || e.airborne || this.staged)) this.dropDrag(e); return e.drag; });
  }
}
