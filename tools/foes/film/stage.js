// films zone foes in the real game.  node stage.js <world> <out> <foe,foe,...> [--still] [--fps=24] [--w=640 --h=720] [--gfx=high]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const A = process.argv.slice(2), pos = A.filter(a => !a.startsWith('--')), F = Object.fromEntries(A.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), [world, out, list] = pos;
const W = +(F.w || 640), H = +(F.h || 720), FPS = +(F.fps || 24), still = 'still' in F, gfx = F.gfx || 'high', port = F.port || 8770;
(async () => {
  const br = await chromium.launch({ args: ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'warning' && /could not load|2\.5D/.test(m.text()) && errs.push(m.text()));
  await p.addInitScript(g => localStorage.setItem('paraxitical.gfx', g), gfx); await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.HB && HB.state === 'title', null, { timeout: 90000 });
  await p.evaluate((world) => { const g = HB.game; HB.menuFight?.stop(); g.newRun('vermis', 'bells', false); g.meta.skipLessons = true; HB.chart(); HB.chooseWorld(0); const c = HB.cands[0]; c.cost = 0; c.worldId = world; g.possess(c, HB.cands); const m = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1 }); m.waves = [[]]; HB.embark(m, null); }, world);
  await p.waitForFunction(() => HB.state === 'battle' && HB.battle, null, { timeout: 60000 }); await p.evaluate(() => { HB.battle.nextWave = () => {}; }); await p.waitForTimeout(1500);
  await p.evaluate(async () => {
    const { R } = await import(document.querySelector('link[href*="engine/render.js"]').href); window.RR = R;
    const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { display: none !important; } body > canvas ~ canvas { display: none !important; }'; document.head.append(st);
    const f = HB.frame.bind(HB); HB.frame = () => {}; let now = performance.now(); performance.now = () => now; window.step = (dt) => { now += dt * 1000; HB.freezeT = 1e9; f(dt); };
    const B = HB.battle; B.spawnQueue.length = 0; for (const x of B.enemies) x.remove(); B.enemies.length = 0; for (const q of B.props || []) q.remove?.(); if (B.props) B.props.length = 0; B.host.body.root.visible = false; B.host.body.shadow.visible = false;
    window.CAM = { y: 1.15, d: 7.2, x: 0, pitch: 0.1 }; const cam = R.camera, rend = R.renderer; // our own camera, set just before each picture
    const place = () => { if (R.spellLight) R.spellLight.intensity = 0; cam.position.set(CAM.x, CAM.y + Math.sin(CAM.pitch) * CAM.d, CAM.z0 + Math.cos(CAM.pitch) * CAM.d); cam.lookAt(CAM.x, CAM.y, CAM.z0); cam.fov = CAM.fov || 28; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }; CAM.z0 = 0;
    const ob = R.scene.onBeforeRender; const r0 = R.composer ? R.composer.render.bind(R.composer) : null; if (r0) R.composer.render = (...a) => { place(); r0(...a); }; else { const q = rend.render.bind(rend); rend.render = (s, c) => { if (c === cam) place(); q(s, c); }; }
  });
  await p.addScriptTag({ path: path.join(__dirname, 'film.js') });
  fs.mkdirSync(out, { recursive: true });
  if (list.includes('=')) { // whole rosters side by side:  name=foe,foe,foe;name=foe,foe
    fs.mkdirSync(out, { recursive: true });
    for (const one of list.split(';')) { const [name, ks] = one.split('=');
      await p.evaluate(async (kinds) => {
        const B = HB.battle; for (const x of B.enemies) x.remove(); B.enemies.length = 0; const n = kinds.length, L = kinds.map(k => B.spawnEnemy(k, 1)); window.E = L[0]; CAM.y = 1.3; CAM.d = 7.5; CAM.pitch = .1; CAM.x = 0;
        const gap = 1.72, H = L.map(e => e.body.fit.scale.y * e.body.inner.scale.y / 1.15);
        for (let r = 0; r < 16; r++) { L.forEach((e, i) => { const u = i - (n - 1) / 2, big = H[i] > 1.12; e.entering = e.rise = 0; e.speed = 0; const yaw = (90 + 9 * u) * Math.PI / 180; e.pos.set(u * gap, e.def.flying ? .3 : 0, big ? -.45 : (i % 2 ? .1 : .35)); e.hx = Math.cos(yaw); e.hz = Math.sin(yaw); e.body.animate(.06, { mode: 'idle', speed: 1, facing: Math.sign(e.hx) || 1, hx: e.hx, hz: e.hz }); e.sync(); }); }
        step(.02); step(.02); step(.02);
      }, ks.split(','));
      await p.screenshot({ path: `${out}/${name}.png` }); console.log(name, 'ok'); }
    console.log('errors', JSON.stringify([...new Set(errs)].slice(0, 4))); return br.close();
  }
  if (list === 'boss') { // the Flesh Colossus and his bugs
    await p.addScriptTag({ path: path.join(__dirname, 'boss.js') });
    await p.evaluate(async () => { const { BAKED } = await import(document.querySelector('link[href*="sculpt/dress25.js"]').href); BAKED.first = 'choirColossus'; while (!BAKED.has('choirColossus')) await new Promise(r => setTimeout(r, 200)); });
    await p.evaluate(async (mouths) => { const B = HB.battle, e = window.E = B.spawnBoss('choirColossus', { x: 0 }); e.entering = 0; e.pos.set(0, 0, 0); e.speed = 0; const b = e.body, h = window.TALL = b.fit.scale.y * b.inner.scale.y / 1.15; Object.assign(CAM, { tall: h, y: .98 * h, d: 5.35 * h, x: 0, pitch: .15 }); window.pose = (dt, st, x, yaw) => { e.pos.x = x; e.hx = Math.cos(yaw); e.hz = Math.sin(yaw); b.animate(dt, { speed: 1, facing: Math.sign(e.hx) || -1, hx: e.hx, hz: e.hz, ...st }); e.sync(); }; await startBoss(mouths); }, JSON.parse(fs.readFileSync(path.join(__dirname, 'mouths.json'))));
    const dir = `${out}/fr_boss`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const N = Math.round(+(F.secs || 9) * FPS), only = F.at ? F.at.split(',').map(Number) : null;
    for (let i = 0; i < N; i++) { await p.evaluate(([t, dt]) => window.bossStep(t, dt), [i / FPS, 1 / FPS]); if (!only || only.some(a => Math.abs(a - i / FPS) < .5 / FPS)) { await p.screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 94 }); if (only) console.log(i, JSON.stringify(await p.evaluate(() => bossInfo()))); } }
    console.log('boss ok errors', JSON.stringify([...new Set(errs)].slice(0, 4))); return br.close();
  }
  for (const kind of list.split(',')) {
    const info = await p.evaluate(async (kind) => {
      const B = HB.battle; for (const x of B.enemies) x.remove(); B.enemies.length = 0; const e = window.E = B.spawnEnemy(kind, 1); e.entering = e.rise = 0; e.pos.set(0, 0, 0); e.speed = 0; const b = e.body, FLY = e.def.flying, k = b.fit.scale.y * b.inner.scale.y * 1; window.K = k;
      const h = window.TALL = Math.max(1, k / 1.15); CAM.y = (FLY ? 1.45 : 1.16) * h; CAM.d = (/ray|jelly|moth|cherub|gargoyle|angel/.test(kind) ? 8.4 : 6.5) * h; CAM.tall = h;
      window.pose = (dt, st, x, yaw) => { e.pos.x = x; e.hx = Math.cos(yaw); e.hz = Math.sin(yaw); b.animate(dt, { speed: 1, facing: Math.sign(e.hx) || -1, hx: e.hx, hz: e.hz, ...st }); e.sync(); }; return { k, sculpted: !!b.sculpted, flying: !!e.def.flying };
    }, kind);
    if (!info.sculpted) { console.log(kind, 'NOT SCULPTED'); continue; }
    const fly = info.flying ? 0.35 : 0;
    if (still) {
      const views = F.views ? F.views.split(',').map(Number) : [140, 35]; let n = 0;
      for (const deg of views) { await p.evaluate(([deg, fly, m]) => { for (let i = 0; i < 12; i++) pose(0.05, { mode: m }, 0, deg * Math.PI / 180); E.pos.y = fly; E.sync(); step(0.02); step(0.02); }, [deg, fly, F.mode || 'idle']); await p.screenshot({ path: `${out}/${kind}_${n++}.png` }); }
    } else {
      const dir = `${out}/fr_${kind}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const T = +(F.secs || 7.2), N = Math.round(T * FPS), only = F.at ? F.at.split(',').map(Number) : null;
      await p.evaluate((kind) => window.startFilm(kind), kind);
      for (let i = 0; i < N; i++) {
        await p.evaluate(([t, dt]) => window.filmStep(t, dt), [i / FPS, 1 / FPS]);
        if (!only || only.some(a => Math.abs(a - i / FPS) < .5 / FPS)) await p.screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 94 });
      }
    }
    console.log(kind, 'ok');
  }
  console.log('errors', JSON.stringify([...new Set(errs)].slice(0, 4))); await br.close();
})().catch(e => { console.log('ERR', e.message.slice(0, 600)); process.exit(1); });
