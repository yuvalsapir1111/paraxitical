// A scripted hand: grabs, flings, slams, draws Ground and Vortex on the real enemies, through real mouse events.
module.exports = function makeBot(renderPath, opts = {}) {
  let act = null, wait = 20, n = 0;
  const kinds = opts.kinds || ['hurl', 'hurl', 'slam', 'ground', 'vortex'];
  return async function each(page, i) {
    const info = await page.evaluate(async ([rp, keep]) => {
      const R = await import(rp); const b = window.HB && HB.battle; if (!b || !b.host) return null;
      if (keep) { b.host.hp = b.host.hpMax; }
      const sc = (v) => { const o = { x: 0, y: 0 }; R.worldToScreen(v, o); return o; };
      const foes = b.enemies.filter(e => !e.dead && !e.grabbed && !e.airborne && !(e.ally > 0) && !e.prop && !(e.entering > 0) && Math.abs(e.pos.x) < 14)
        .map(e => { const c = sc(e.center || e.pos); return { x: c.x, y: c.y, heavy: e.weight === 'heavy', grab: e.grabbable ? e.grabbable() : true, d: Math.abs(e.pos.x - b.host.pos.x) }; })
        .sort((a, c) => a.d - c.d);
      const h = sc(b.host.pos);
      if (foes.length < 2 && b.spawnQueue && !b.spawnQueue.length && keep) { for (let k = 0; k < 3; k++) b.spawnQueue.push({ t: 0.3 + k * 0.6, type: b.foesFor(['soldier', 'fast', 'soldier'])[k % 3], side: k % 2 ? 1 : -1 }); }
      return { foes, hx: h.x, grab: !!b.grab };
    }, [renderPath, opts.keepAlive !== false]);
    if (!info) return;
    const m = page.mouse;
    if (!act) {
      if (--wait > 0) return;
      const light = info.foes.filter(f => f.grab && !f.heavy), heavy = info.foes.filter(f => f.heavy);
      let k = kinds[n++ % kinds.length];
      if ((k === 'hurl' || k === 'slam') && !light.length) k = heavy.length ? 'ground' : null;
      if (k === 'ground' && !heavy.length) k = light.length ? 'hurl' : null;
      if (k === 'vortex' && info.foes.length < 2) k = light.length ? 'hurl' : null;
      if (!k) { wait = 6; return; }
      const t = k === 'ground' ? heavy[0] : k === 'vortex' ? info.foes[0] : light[0];
      act = { k, t, f: 0, dir: Math.sign(t.x - info.hx) || 1 };
    }
    const a = act, t = a.t; a.f++;
    const done = async () => { act = null; wait = 28 + Math.floor(Math.random() * 25); };
    if (a.k === 'hurl' || a.k === 'slam') {
      if (a.f === 1) { await m.move(t.x, t.y); await m.down(); return; }
      if (a.f <= 12) { await m.move(t.x - a.dir * 3 * a.f, t.y - 14 * a.f); return; }
      if (a.k === 'hurl') { if (a.f <= 17) { await m.move(t.x + a.dir * 90 * (a.f - 12), t.y - 168 + 8 * (a.f - 12)); return; } }
      else { if (a.f <= 16) { await m.move(t.x - a.dir * 36, t.y - 168 + 60 * (a.f - 12)); return; } }
      await m.up(); return done();
    }
    if (a.k === 'ground') {
      if (a.f === 1) { await m.move(t.x, t.y - 170); await m.down(); return; }
      if (a.f <= 6) { await m.move(t.x, t.y - 170 + 50 * (a.f - 1)); return; }
      await m.up(); return done();
    }
    if (a.k === 'vortex') {
      const r = 85, cy = t.y - 40, N = 18;
      const P = (j) => { const ang = -Math.PI / 2 + j / (N - 2) * Math.PI * 2; return [t.x + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.8]; };
      if (a.f === 1) { await m.move(...P(0)); await m.down(); return; }
      if (a.f < N) { await m.move(...P(a.f)); return; }
      await m.up(); return done();
    }
  };
};
