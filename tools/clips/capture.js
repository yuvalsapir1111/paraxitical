// Films the gifts for the Cathedral's little window (assets/clips/*.webm, *.mp4): each gift is cast in the real game by a drawn
// stroke, one frame at a time on a clock of its own, so a slow machine films as smoothly as a fast one.
// Needs Playwright and ffmpeg, and the game served locally.   node tools/clips/capture.js <out dir> <gift> [url]
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [out, gift, url = 'http://localhost:8765/'] = process.argv.slice(2), FPS = 24, W = 960, H = 480;
// zoom, lift: a camera further back, for a gift with something high above the foes. foes: [what it is for (role in js/game/data.js), metres from the host, health]. hand: what the mouse does, t in seconds, places in pixels from a foe (or the middle of them all)
const line = (a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
const along = (...p) => p.slice(1).flatMap((q, i) => line(p[i], q, 6));
const ring = (r, turns, grow = 0, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + i / n * turns * Math.PI * 2, k = grow ? 12 + (r - 12) * i / n : r; return [Math.cos(a) * k, Math.sin(a) * k * 0.85]; });
const CLIPS = {
  grasp: { secs: 2.7, foes: [['soldier', 3, 60], ['fast', 6, 30], ['soldier', 7.2, 30]], on: 0, hand: [{ t: 0.55, dur: 0.5, pts: line([0, 0], [-30, -105]), hold: true }, { t: 1.2, dur: 0.16, pts: line([-30, -105], [330, -70]), end: true }] },
  // (smashed down, a Templar can be lifted: that is what the gift is for)
  ground: { secs: 4, foes: [['tough', 3.4, 90], ['soldier', 6.4, 30], ['soldier', 7.5, 30]], on: 0, hand: [{ t: 0.5, dur: 0.18, pts: line([0, -170], [0, 80]), end: true }, { t: 1.5, dur: 0.5, pts: line([0, 0], [-25, -100]), hold: true }, { t: 2.15, dur: 0.16, pts: line([-25, -100], [330, -60]), end: true }] },
  rend: { secs: 3.4, foes: [['soldier', 3.8, 40]], on: 0, hand: [{ t: 0.5, dur: 0.4, pts: line([0, 0], [0, -80]), hold: true }, { t: 1, dur: 1.1, pts: along([0, -80], ...Array.from({ length: 11 }, (_, i) => [i % 2 ? 90 : -90, -80]), [0, -80]), end: true }] },
  vortex: { zoom: 1.45, secs: 4.6, foes: [['soldier', 3, 60], ['fast', 4.2, 60], ['soldier', 5.4, 60], ['soldier', 6.6, 60]], hand: [{ t: 0.5, dur: 0.5, pts: ring(135, 1.06).map(([x, y]) => [x, y - 50]), end: true }] },
  leech: { zoom: 1.55, lift: 0.25, secs: 4.6, still: true, foes: [['soldier', 3, 9], ['fast', 4.4, 8], ['soldier', 5.8, 10]], hand: [{ t: 0.5, dur: 0.18, pts: line([-70, 130], [-62, -160]), end: true }] },
  sever: { secs: 2.6, foes: [['soldier', 3.4, 40], ['soldier', 4.8, 40], ['soldier', 6.2, 40]], hand: [{ t: 0.6, dur: 0.2, pts: line([-285, 20], [270, -40]), end: true }] },
  smite: { zoom: 1.05, lift: 0.5, secs: 3, foes: [['soldier', 3.2, 40], ['fast', 4.6, 60], ['soldier', 6, 60]], hand: [{ t: 0.5, dur: 0.5, pts: along([-95, -190], [95, -180], [-95, 20], [95, 30]), end: true }] },
  boil: { zoom: 1.55, lift: 0.25, secs: 4.6, foes: [['soldier', 3.8, 60]], on: 0, hand: [0.5, 0.75, 1, 1.25].map(t => ({ t, dur: 0.05, pts: [[0, 0], [0, 0]], end: true })) },
  puppet: { secs: 5, foes: [['soldier', 4.6, 34], ['fast', 5.8, 26], ['soldier', 7, 26]], free: true, hand: [{ t: 0.5, dur: 0.8, pts: ring(120, 2.6, 1, 60).reverse().map(([x, y]) => [x * 0.8 - 385, y * 0.8 - 45]), end: true }] },
  // (host: where the body stands. The foes round it stay with its shadow)
  blink: { secs: 3.7, host: 1.9, foes: [['soldier', 0.7, 80], ['fast', 3, 80], ['soldier', 3.7, 80]], on: 0, free: true, hand: [{ t: 0.5, dur: 0.5, pts: along([565, -130], [620, 85], [675, -130]), end: true }] },
};
(async () => {
  const C = CLIPS[gift], tmp = path.join(out, 'frames_' + gift); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  const { browser, page, errs } = process.env.OPEN ? await require(process.env.OPEN).open(url, { w: W, h: H }) : await (async () => {
    const browser = await require('playwright').chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H } }), errs = [];
    page.on('pageerror', e => errs.push(String(e))); await page.goto(url); await page.waitForFunction(() => window.HB && HB.state === 'title'); return { browser, page, errs }; })();
  await page.evaluate(([seed, world, gift, place]) => {
    let s = seed; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // the same place and body every time
    const g = HB.game; HB.menuFight?.stop(); g.newRun('vermis', 'bells', false); g.meta.skipLessons = true; g.meta.tipCasts = {}; for (const k of ['cooldown', 'liftedHeavy']) g.meta.seenTips[k] = true;
    HB.chart(); HB.chooseWorld(world); const c = HB.cands[0]; c.cost = 0; g.possess(c, HB.cands);
    c.gear = Object.assign(g.gearOf(), { weapon: 'pike', chest: 'templarPlate', shoulders: 'spikedPauldrons', legs: 'chausses', feet: 'sabatons' }); g.host.gear = c.gear;
    g.run.throwLv = 2; g.run.spells = { grasp: 1, [gift]: 1 }; // (alone, so that no other gift answers the stroke)
    const m = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1, place }); m.waves = [[]]; HB.embark(m, null);
  }, [+(process.env.SEED || 7), +(process.env.WORLD || 1), gift, process.env.PLACE || 'gate']);
  await page.waitForFunction(() => HB.state === 'battle' && HB.battle, null, { timeout: 60000 }); await page.evaluate(() => { HB.battle.nextWave = () => {}; }); await page.waitForTimeout(4000); // (with nobody to fight, the fight would be won before the filming starts)
  const info = await page.evaluate(async ({ C, FPS, zoom, shift, lift }) => {
    const { worldToScreen, R } = await import(document.querySelector('link[href*="engine/render.js"]').href);
    const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { display: none !important; }'; document.head.append(st);
    const f = HB.frame.bind(HB); HB.frame = () => {}; let now = performance.now(); performance.now = () => now;
    const B = HB.battle, cast = window.CAST = []; B.nextWave = () => {}; B.hurtHost = () => {}; B.hostPassive = true; B.spawnQueue.length = 0;
    for (const k of ['castLeech', 'castPuppet', 'castSever', 'castVortex', 'castGround', 'castSmite', 'castBlink']) { const c = B[k].bind(B); B[k] = (...a) => { const n = cast.length; c(...a); if (cast.length === n) cast.push(k + ' did nothing'); }; }
    const td = B.game.ui.tutorialDone.bind(B.game.ui); B.game.ui.tutorialDone = (id) => { cast.push(id); td(id); };
    for (const x of B.enemies) x.remove(); B.enemies.length = 0; for (const p of B.props || []) p.remove?.(); if (B.props) B.props.length = 0;
    B.host.pos.x = C.host || 0;
    const who = B.foesFor(C.foes.map(f => f[0])), E = C.foes.map(([, dx, hp], i) => { const e = B.spawnEnemy(who[i], 1); e.entering = e.rise = 0; e.pos.set(dx, 0, 0); e.hp = e.hpMax = hp; if (!C.free) e.speed = 0; e.attackCd = 99; return e; });
    // the camera stands still, close to the fighters
    for (const [k, v] of Object.entries({ camZoom: zoom, camX: shift, liftNow: lift, spreadNow: 1 })) Object.defineProperty(R, k, { get: () => v, set() {} });
    const run = (dt) => { if (!C.free || !cast.length) for (const e of E) e.attackCd = 99;
      f(dt); if (C.still || !cast.length && !B.grab) E.forEach((e, k) => { if (!e.dead && !e.airborne && !e.grabbed) { e.pos.x = C.foes[k][1]; e.pos.z = 0; } }); };
    for (let i = 0; i < 45; i++) { now += 33; run(0.033); }
    const o = { x: 0, y: 0 }, P = E.map(e => { worldToScreen(e.center, o); return [o.x, o.y]; }), mid = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), at = C.on != null ? P[C.on] : mid;
    worldToScreen(B.host.center, o); let t = 0, down = false, px = at[0] - 120, py = at[1] + 60; B.pointerMove(px, py);
    window.shoot = () => { const SUB = 8, dt = 1 / FPS;
      for (let k = 0; k < SUB; k++) { t += dt / SUB; now += 1000 * dt / SUB;
        const h = C.hand.find(h => t >= h.t && !h.done), next = h || C.hand.find(h => !h.done);
        if (h) {
          if (!down) { const p = h.pts[0]; B.pointerMove(at[0] + p[0], at[1] + p[1]); B.pointerDown(at[0] + p[0], at[1] + p[1], 0); down = true; }
          const u = Math.min(1, (t - h.t) / h.dur) * (h.pts.length - 1), i = Math.floor(u), p = h.pts[i], q = h.pts[Math.min(i + 1, h.pts.length - 1)];
          px = at[0] + p[0] + (q[0] - p[0]) * (u - i); py = at[1] + p[1] + (q[1] - p[1]) * (u - i); B.pointerMove(px, py);
          if (t >= h.t + h.dur) { h.done = true; if (h.end) { B.pointerUp(px, py); down = false; } }
        } else if (next && !down) { const p = next.pts[0], k2 = Math.min(1, 0.02 + (dt / SUB) / Math.max(0.01, next.t - t)); px += (at[0] + p[0] - px) * k2; py += (at[1] + p[1] - py) * k2; B.pointerMove(px, py); }
        else if (down) B.pointerMove(px, py);
      }
      if (C.free && cast.length) for (const e of E) if (e.ally > 0 || cast.includes('blink')) e.attackCd = Math.min(e.attackCd, 0.4);
      run(dt); };
    return { host: [o.x | 0, o.y | 0], foes: P.map(p => p.map(Math.round)), arena: B.mission.title };
  }, { C, FPS, zoom: +(process.env.ZOOM || C.zoom || 1.8), shift: +(process.env.SHIFT || 3.6), lift: +(process.env.LIFT || C.lift || 0.1) });
  const n = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null, N = n ? Math.max(...n) + 1 : Math.round(C.secs * FPS);
  for (let i = 0; i < N; i++) { await page.evaluate(() => shoot()); if (!n || n.includes(i)) await page.screenshot({ path: `${tmp}/${String(i).padStart(3, '0')}.png` }); }
  console.log(gift, JSON.stringify(info), 'cast', JSON.stringify(await page.evaluate(() => CAST)), 'errors', JSON.stringify(errs.filter(e => !/ERR_FAILED|404/.test(e)).slice(0, 3)));
  await browser.close();
  if (n) return;
  const vf = `scale=640:320:flags=lanczos,fade=t=in:d=0.25,fade=t=out:st=${(N / FPS - 0.3).toFixed(2)}:d=0.3,format=yuv420p`, src = ['-y', '-loglevel', 'error', '-framerate', FPS, '-i', `${tmp}/%03d.png`, '-vf', vf, '-an'];
  execFileSync('ffmpeg', [...src, '-c:v', 'libvpx-vp9', '-crf', '38', '-b:v', '0', '-row-mt', '1', '-cpu-used', '2', `${out}/${gift}.webm`]);
  execFileSync('ffmpeg', [...src, '-c:v', 'libx264', '-crf', '27', '-preset', 'veryslow', '-movflags', '+faststart', `${out}/${gift}.mp4`]);
})();
