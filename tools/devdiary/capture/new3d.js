const { open, record, shot } = require('./lib'); const makeBot = require('./bot');
const part = process.argv[2] || 'all';
const RP = '/js/engine/render.js';
(async () => {
  if (part === 'all' || part === 'a') {
    const env = await open('http://localhost:8765/', { store: { 'paraxitical.gfx': 'high' } }); const p = env.page;
    await p.waitForFunction(() => window.HB && HB.state === 'title', null, { timeout: 90000 });
    await p.waitForTimeout(12000);
    await shot(env, 'new_title'); await record(env, 'new_title', 7);
    await p.evaluate(() => HB.startRun('vermis', 'bells', true));
    await p.waitForTimeout(1500); await shot(env, 'new_lord'); await record(env, 'new_lord', 3);
    for (let i = 0; i < 8 && await p.evaluate(() => HB.state !== 'chart'); i++) { await p.mouse.click(960, 540); await p.waitForTimeout(1200); }
    await p.waitForTimeout(1500); await shot(env, 'new_chart');
    await p.evaluate(() => HB.chooseWorld(0)); await p.waitForTimeout(4000);
    await shot(env, 'new_pick');
    await record(env, 'new_pick', 4, async (pg, i) => { if (i === 30) await pg.mouse.move(700, 500); if (i === 70) await pg.mouse.move(1000, 500); });
    await p.evaluate(() => HB.possess(HB.cands[0]));
    await record(env, 'new_possess', 6);
    await p.waitForTimeout(3000); await shot(env, 'new_after_possess');
    await record(env, 'new_tut', 10);
    await shot(env, 'new_tut_end');
    await env.browser.close();
  }
  if (part === 'all' || part === 'b') {
    const env = await open('http://localhost:8765/', { store: { 'paraxitical.gfx': 'high' } }); const p = env.page;
    await p.waitForFunction(() => window.HB && HB.state === 'title', null, { timeout: 90000 });
    await p.waitForTimeout(6000);
    await p.evaluate(() => {
      const app = window.HB, g = app.game; app.menuFight?.stop(); g.newRun('vermis', 'bells'); g.run.tutorial = false; g.meta.skipLessons = true; app.chart(); app.chooseWorld(0);
      const c = app.cands[0]; c.cost = 0; g.possess(c, app.cands); g.run.le = 900;
      g.run.spells = { grasp: 2, hurl: 2, rend: 1, ground: 2, vortex: 1, leech: 1, smite: 1, sever: 1, boil: 1, puppet: 1 };
      c.gear = { weapon: 'pike', head: 'thornCrown', chest: 'templarPlate', shoulders: 'spikedPauldrons', legs: 'chausses', feet: 'sabatons' };
      app.town();
    });
    await p.waitForTimeout(8000);
    await shot(env, 'new_town'); await record(env, 'new_town', 6, async (pg, i) => { if (i === 40) await pg.mouse.move(960, 420); if (i === 110) await pg.mouse.move(1350, 600); });
    await p.evaluate(() => { const ms = HB.game.makeMissions(); HB.embark(ms[1] || ms[0]); });
    await p.waitForFunction(() => HB.state === 'battle' && HB.battle && HB.battle.enemies.length, null, { timeout: 90000 });
    await p.waitForTimeout(8000);
    await shot(env, 'new_battle');
    await record(env, 'new_battle', 20, makeBot(RP));
    await p.evaluate(() => HB.battle.spawnBoss('motherHooks')); await p.waitForTimeout(500);
    await record(env, 'new_boss', 9, makeBot(RP, { kinds: ['hurl', 'vortex', 'hurl', 'ground'] }));
    await shot(env, 'new_boss_end');
    await env.browser.close();
  }
})();
