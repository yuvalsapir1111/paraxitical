// one of the great ones, dead, in its second body: the frames of its fall, for the scene of the three traitors (js/ui/story.js soulHome):
//   node dying.mjs <motherHooks|choirColossus|bellAbbot> <folder> [seed] [t,t,... (small and rough)]      then: python dying.py <folder> <id> ../../assets/story
// (the films' copy of the game is on port 8797, as for tools/film/falls/shoot.js)
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [id, out, seed = '1', ts] = process.argv.slice(2), N = 20, FPS = 15;
const br = await chromium.launch({ args: ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage({ viewport: ts ? { width: 510, height: 360 } : { width: 1020, height: 720 } }), log = [];
p.on('pageerror', x => log.push(x.message)); await p.addInitScript(() => { localStorage.setItem('paraxitical.gfx', 'high'); });
await p.goto(process.env.URL || 'http://127.0.0.1:8797/'); await p.waitForFunction(() => window.HB && HB.state === 'title', null, { timeout: 90000 });
console.log(JSON.stringify(await p.evaluate(async ([id, seed]) => { HB.frame = () => {}; HB.menuFight?.stop?.(); await new Promise(r => setTimeout(r, 300)); const F = window.F = await import('./js/film/traitors.js'); F.R.renderer.setPixelRatio(1); await F.ready(); return F.dying(id, seed); }, [id, +seed])));
fs.mkdirSync(out, { recursive: true }); const T = ts ? ts.split(',').map(Number) : Array.from({ length: N }, (_, i) => i / FPS);
for (const [i, t] of T.entries()) { const r = await p.evaluate(([t, fine]) => F.fallen(t, fine), [t, !ts]); fs.writeFileSync(`${out}/${id}-${String(i).padStart(2, '0')}.png`, Buffer.from(r.url.split(',')[1], 'base64')); if (!i) { console.log('chest', r.chest); fs.writeFileSync(`${out}/${id}.json`, JSON.stringify(r.chest)); } }
console.log('errors', log.slice(0, 4)); await br.close();
