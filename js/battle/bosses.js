// PARAXITICAL — Battle, boss behaviour: their attacks and special abilities (the Rival's hurl, the Mother's brood, chains).
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import { R, addShake } from '../engine/render.js';
import { blood, ring, timed, floatText, bossAuraFx } from '../engine/fx.js';
import { TUNE, foeOf } from '../game/data.js';
import { SFX, turnMusic } from '../engine/audio.js';
import { V, flat, toward, Ribbon, Chain } from './parts.js';
import { SPEW, FEED } from './foes.js';
import { VERMIN } from './vermin.js';

export class BattleBosses {
  // ---------- Bosses ----------
  updateBoss(e, dt) {
    const B = e.boss;
    B.t += dt;
    if (B.vulnerable > 0) B.vulnerable -= dt;
    if (!B.phase2 && e.hp < e.hpMax * 0.5) { B.phase2 = true; this.bossPhase2(e); }
    if (B.second) { this.updateSecond(e, dt); return; } // its second body has attacks of its own (js/battle/phase2.js)
    // casting windup
    if (e.bossBusy) {
      B.castT -= dt;
      e.mode = 'cast';
      bossAuraFx(e.center.clone().setZ(e.pos.z + 0.5), (e.scale || 1) * 0.7, B.id === 'rivalParasite' ? 0x2a0808 : 0x14080e);
      if (B.id === 'rivalParasite') { R.spellLight.position.copy(e.center); R.spellLight.color.setHex(0xff4040); R.spellLight.intensity = 30; }
      if (B.castT <= 0) { e.bossBusy = false; R.spellLight.color.setHex(0x7fbf8a); this.bossAbility(e); }
      return;
    }
    if (B.spew > 0) { // vermin pour out of every mouth
      e.mode = 'act'; e.pose = SPEW; e.rate = 12; e.skipAI = true;
      if ((B.spewT -= dt) <= 0) { B.spewT = 0.09; B.spew--; this.spewBug(e); addShake(0.08); }
      return;
    }
    if (B.eatT > 0) { B.eatT -= dt; e.mode = 'act'; e.pose = FEED; e.rate = 10; e.skipAI = true; return; }
    B.abilityT -= dt;
    B.summonT -= dt;
    if (B.abilityT <= 0) {
      e.bossBusy = true;
      B.castT = { bellAbbot: 1.1, motherHooks: 0.7, choirColossus: 1.3, rivalParasite: 1.1 }[B.id];
      B.abilityT = { bellAbbot: 8, motherHooks: 6.5, choirColossus: 9, rivalParasite: 6 }[B.id] * (B.phase2 ? 0.75 : 1) / Math.sqrt(this.bossPow());
      if (B.id === 'bellAbbot') floatText(e.center.add(V(0, 3, 0)), 'THE BELL RISES', 'grey');
      if (B.id === 'rivalParasite') floatText(e.center.add(V(0, 2.5, 0)), this.has('ground') ? 'IT GATHERS POWER: GROUND IT' : 'IT GATHERS POWER', 'red');
      return;
    }
    if (B.summonT <= 0) {
      B.summonT = 12;
      for (let i = 0; i < (this.mission.escort || 2); i++) this.spawnEnemy(foeOf(B.id, ['soldier', 'soldier', 'fast', 'shooter'][(B.called = (B.called || 0) + 1) % 4]), Math.random() < 0.5 ? 1 : -1); // its own people
    }
    if (e.eating) { e.mode = 'cast'; return; } // one meal at a time: it used to start again every frame, sound and all
    // Colossus seeks corpses when hurt
    if (B.id === 'choirColossus' && !B.quiet && e.hp < e.hpMax * 0.92) { // (quiet: in the opening's ambush, a show)
      let best = null, bd = 9;
      for (const c of this.corpses) { if (!c.corpse || c.airborne || c.grabbed) continue; const d = flat(c.pos, e.pos); if (d < bd) { bd = d; best = c; } }
      if (best) {
        const to = toward(e.pos, best.pos); e.look(to.x, to.z);
        if (bd > 2.6) { e.go(to.x, to.z, e.speed * 1.3 * dt); e.mode = 'walk'; e.bossBusy = false; e.skipAI = true; return this.skip(e); }
        // feed
        e.eating = true;
        e.mode = 'cast';
        floatText(e.center.add(V(0, 3, 0)), 'IT FEEDS', 'red big');
        SFX.chomp();
        setTimeout(() => {
          e.eating = false;
          if (e.dead || !best.corpse) return;
          best.body.explode(V(-e.facing, 1, 0), 6); best.corpse = false; best.remove();
          const heal = 80 * TUNE.difficulty * (this.mission.bossK || 1);
          e.hp = Math.min(e.hpMax, e.hp + heal);
          floatText(e.center.add(V(0, 2, 0)), '+' + Math.round(heal), 'green');
          this.game.ui.bossBar(null, null, e.hp / e.hpMax);
        }, 1200);
        return;
      }
    }
  }
  skip() { return; }
  bossPow() { return Math.max(1, this.mission.bossDmg || 1); }

  bossAbility(e) {
    const B = e.boss, h = this.host, pow = this.bossPow(); // the later great ones of a Decree hit harder with their abilities too
    if (B.id === 'bellAbbot') {
      SFX.bell(1);
      ring(e.center, 0xc9a24a, 16, 1.0, false);
      ring(V(e.pos.x, 0.1, e.pos.z), 0xc9a24a, 14, 0.9);
      addShake(0.8);
      if (!h.dead && flat(h.pos, e.pos) < 13) { h.stun = 1.3; this.hurtHost(8 * pow, e); floatText(h.center.add(V(0, 1, 0)), 'STUNNED', 'grey'); }
      if (this.grab) { this.releaseGrab(true); floatText(e.center.add(V(0, 3, 0)), 'YOUR GRIP BREAKS', 'red'); }
      for (const v of this.vortexes) v.t = Math.max(v.t, v.dur - 0.3);
    } else if (B.id === 'motherHooks') {
      this.throwHook(e);
    } else if (B.id === 'choirColossus' && !B.quiet && (B.sung = (B.sung || 0) + 1) % 3 !== 0) { // two times of three he spits out his vermin (js/battle/vermin.js), the third he sings
      B.spew = VERMIN.spew + (B.phase2 ? VERMIN.more : 0); B.spewT = 0; SFX.boil(); SFX.squelch(1.2);
      floatText(e.center.add(V(0, 3, 0)), B.sung > 2 ? 'VERMIN' : 'KILL THE VERMIN BEFORE IT EATS THEM', 'red big');
    } else if (B.id === 'choirColossus') {
      SFX.hymn();
      ring(e.center, 0xd89a9a, 18, 1.2, false);
      addShake(0.6);
      if (!h.dead && flat(h.pos, e.pos) < 10) this.hurtHost(14 * pow, e);
    } else if (B.id === 'rivalParasite') {
      // hurl a minion or corpse at the host
      let victim = null, bd = 1e9;
      for (const o of this.enemies) { if (o === e || o.boss || o.grabbed || (o.dead && !o.corpse) || o.ally > 0) continue; const d = flat(o.pos, e.pos); if (d < bd) { bd = d; victim = o; } }
      if (victim) this.rivalHurl(e, victim);
      else this.spawnEnemy(foeOf(B.id, 'soldier'), 1);
    }
  }

  // the Mother's hook: it pulls the host in
  throwHook(e, k = 1) {
    const h = this.host;
    const from = e.center.add(V(e.hx * 0.8, 0.8, e.hz * 0.8));
    const rb = new Chain();
    let t = 0;
    timed(null, 0.9, (ev, dt) => {
      t += dt;
      const end = t < 0.35 ? from.clone().lerp(h.center, t / 0.35) : h.center;
      const pts = []; for (let i = 0; i < 16; i++) { const p = from.clone().lerp(end, i / 15); const u = i / 15, s = Math.sin(u * Math.PI); p.y += t < 0.35 ? s * (0.35 + 0.3 * Math.sin(u * 9 - t * 40)) : s * -0.12 * Math.min(1, (t - 0.35) * 6); pts.push(p); } // it whips through the air, and pulls tight when it bites
      rb.set(pts);
      if (ev.t >= 0.88) rb.dispose();
    });
    setTimeout(() => {
      if (h.dead || this.result || this.turning || this.harvest) return;
      if (this.cocoon > 0) return;
      const to = toward(e.pos, h.pos); h.pull = { x: e.pos.x + to.x * 2.4, z: e.pos.z + to.z * 2.4, t: 0.5 };
      this.hurtHost(12 * this.bossPow() * k, e);
      blood(h.center, 20, V(Math.sign(e.pos.x - h.pos.x), 0.5, 0), 6, 1);
      SFX.clink();
    }, 330);
  }

  rivalHurl(boss, victim) {
    const h = this.host;
    const to = toward(victim.pos, h.pos);
    this.launch(victim, V(to.x * 24, 7 + to.d * 0.2, to.z * 24));
    victim.hostile = true;
    const rb = new Ribbon(18, 0.06, 0xff4040, true);
    timed(null, 0.5, (ev) => {
      const pts = []; for (let i = 0; i < 18; i++) { const p = boss.center.lerp(victim.center, i / 17); p.y += Math.sin(i / 17 * Math.PI + ev.t * 20) * 0.4; pts.push(p); }
      rb.set(pts);
      if (ev.t >= 0.48) rb.dispose();
    });
    // damage the host if the body passes near it
    const check = () => {
      if (this.result || !victim.airborne) return;
      if (!h.dead && flat(victim.pos, h.pos) < 1.1 && victim.pos.y < 2.5) {
        this.hurtHost(18 * this.bossPow(), boss);
        this.damage(victim, 40, { cause: 'crash', dir: V(Math.sign(victim.vel.x), 0.5, 0) });
        victim.vel.x *= -0.3;
        return;
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
    SFX.hurl();
  }

  bossPhase2(e) {
    const id = e.boss.id;
    turnMusic(id); // its song breaks off, and slams back in heavier
    if (id === 'bellAbbot') this.abbotSpeaks(e);
    else { this.game.ui.lordSay('displeased'); floatText(e.center.add(V(0, 3, 0)), 'ENRAGED', 'red big'); }
    e.speed *= 1.25;
    if (id === 'motherHooks') this.motherBrood(e);
    if (id === 'bellAbbot') for (let i = 0; i < 4; i++) this.spawnEnemy(foeOf(id, i < 2 ? 'soldier' : 'fast'), i % 2 ? 1 : -1);
    if (id === 'choirColossus') for (let i = 0; i < 3; i++) this.spawnEnemy(foeOf(id, i ? 'soldier' : 'fast', i), 1);
  }

  // his song falls silent for four and a half seconds: he speaks into it, and laughs over the slam that ends it.
  // Real time, like the song: a slowed fight does not pull the two apart. Dead men say no more.
  abbotSpeaks(e) {
    for (const [at, line, text] of [[0.1, 'silence', 'SILENCE!'], [2.1, 'god', 'I AM YOUR GOD NOW'], [4.5, 'bell'], [5.2, 'laugh']]) setTimeout(() => {
      if (e.dead || this.game.ui.app?.battle !== this) return;
      if (line === 'bell') { SFX.bell(1.4); addShake(1); return; } // the song's slam swells up slowly: his bell gives it the blow
      SFX.abbot(line);
      if (text) this.turning ? this.game.ui.bossStageSay(text) : floatText(e.center.add(V(0, 3, 0)), text, 'red big');
    }, at * 1000);
  }

  motherBrood(boss) {
    for (let i = 0; i < 3; i++) {
      const m = this.spawnEnemy(foeOf('motherHooks', 'soldier', i), i === 1 ? -1 : 1);
      m.pos.x = boss.pos.x + (i - 1) * 3; m.entering = 0;
      const rb = new Chain();
      this.chains.push({ from: boss, to: m, rb, alive: true });
    }
    floatText(boss.center.add(V(0, 3, 0)), 'CHAINED TO HER BROOD', 'grey big');
  }

  updateChains(dt) {
    this.tidyDrags();
    for (let i = this.chains.length - 1; i >= 0; i--) {
      const c = this.chains[i];
      if (c.to.dead && c.alive) { c.alive = false; floatText(c.to.center, 'CHAIN BREAKS', 'green'); }
      if (!c.alive) { c.rb.dispose(); this.chains.splice(i, 1); continue; }
      const a = c.from.center, b = c.to.center;
      const pts = [];
      for (let k = 0; k < 14; k++) { const u = k / 13; const p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * 0.8; pts.push(p); }
      c.rb.set(pts);
    }
  }
}
