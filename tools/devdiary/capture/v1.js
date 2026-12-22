const { open, record, shot } = require('./lib'); const makeBot = require('./bot');
const port = process.argv[2] || 8767, tag = process.argv[3] || 'v1', rp = process.argv[4] || '/js/render.js';
(async () => {
  const env = await open(`http://localhost:${port}/`); const p = env.page;
  await p.waitForFunction(() => window.HB && HB.state === 'title', null, { timeout: 90000 });
  await p.waitForTimeout(4000);
  await shot(env, tag + '_title'); if (tag === 'v1') await record(env, tag + '_title', 3);
  await p.evaluate(() => {
    const app = window.HB, g = app.game; g.newRun('vermis', 'bells'); g.run.tutorial = false; app.chart(); app.chooseWorld(0);
    const c = app.cands[0]; c.cost = 0; g.possess(c, app.cands); g.run.le = 900;
    g.run.spells = { grasp: 2, hurl: 2, rend: 1, ground: 1, vortex: 1, leech: 1, smite: 1, sever: 1, boil: 1, puppet: 1 };
    app.town();
  });
  await p.waitForTimeout(5000);
  await shot(env, tag + '_town'); if (tag === 'v1') await record(env, tag + '_town', 3);
  await p.evaluate(() => { const ms = HB.game.makeMissions(); HB.embark(ms[1] || ms[0], 0); });
  await p.waitForFunction(() => HB.state === 'battle' && HB.battle && HB.battle.enemies.length, null, { timeout: 60000 });
  await p.waitForTimeout(6000);
  await shot(env, tag + '_battle');
  await record(env, tag + '_battle', +(process.argv[5] || 14), makeBot(rp));
  await shot(env, tag + '_battle_end');
  await env.browser.close();
})();
