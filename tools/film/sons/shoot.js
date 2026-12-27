// node shoot.js still <out prefix> <t,t,…> [N] | run <dir> <first> <end> <step> <offset> [N]
const { chromium } = require('playwright'), fs = require('fs');
const [mode, out, a, b, c, d, e] = process.argv.slice(2), W = +(process.env.W || 960), H = W * 9 / 16, FPS = +(process.env.FPS || 24), MOD = process.env.MOD || 'sons';
(async () => {
  const T0 = Date.now(), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage({ viewport: { width: W, height: H } }), log = [];
  p.on('pageerror', x => log.push('EXC ' + x.message)); p.on('console', m => { if (m.type() === 'error') log.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { localStorage.setItem('paraxitical.gfx', 'high'); let s = 3; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
  await p.goto(process.env.URL || 'http://127.0.0.1:8797/'); await p.waitForFunction(() => window.HB && HB.state === 'title', null, { timeout: 60000 });
  const info = await p.evaluate(async ([MOD, W]) => { HB.frame = () => {}; HB.menuFight?.stop?.(); await new Promise(r => setTimeout(r, 300)); const F = window.FILM = await import('./js/film/' + MOD + '.js'); const r = await F.setup(); F.R.renderer.setPixelRatio(1); return [r, F.R.renderer.domElement.width, !!F.R.composer]; }, [MOD, W]);
  console.log('ready', JSON.stringify(info), ((Date.now() - T0) / 1000).toFixed(0) + 's');
  const SEG = process.env.WARP ? JSON.parse(fs.readFileSync(process.env.WARP)).seg : null, warp = (t) => { if (!SEG) return t; const [a, b, c, d] = SEG.find(s => t < s[1]) || SEG.at(-1); return Math.min(d - 1e-3, c + (t - a) / (b - a) * (d - c)); }; // the voice's time to the film's
  const snap = async (t, N) => Buffer.from((await p.evaluate(([t, N]) => { FILM.shoot(t, { N, fps: 24 }); return FILM.R.renderer.domElement.toDataURL('image/jpeg', 0.95); }, [t, N])).split(',')[1], 'base64');
  if (mode === 'still') for (const t of a.split(',').map(Number)) { const s = Date.now(); fs.writeFileSync(`${out}-${t.toFixed(2).padStart(5, '0')}.jpg`, await snap(t, b === 'auto' ? b : +(b || 1))); console.log(t, Date.now() - s + 'ms'); }
  else { fs.mkdirSync(out, { recursive: true }); let k = 0; const s = Date.now(); for (let f = +a + +d; f < +b; f += +c) { const file = `${out}/${String(f).padStart(4, '0')}.jpg`; if (fs.existsSync(file)) continue; fs.writeFileSync(file, await snap(warp((f + 0.5) / FPS), e === 'auto' ? e : +(e || 4))); if (++k % 25 === 0) console.log(f, ((Date.now() - s) / k | 0) + 'ms a frame'); } console.log('done', k); }
  console.log('errors', JSON.stringify([...new Set(log)].slice(0, 6)), ((Date.now() - T0) / 1000).toFixed(0) + 's'); await br.close();
})().catch(x => { console.log('FAILED', x.message.slice(0, 900)); process.exit(1); });
