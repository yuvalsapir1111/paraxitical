// how the three falls are filmed (README.md):
//   node shoot.js still <film> <out prefix> <t,t,...> [samples|auto]          single pictures
//   node shoot.js run <film> <dir> <first> <end> <step> <offset> [samples|auto]   frames 24 a second; run it with offsets 0..step-1 side by side
// CAM='{"px":0,"py":2,"pz":14,"lx":0,"ly":2,"lz":-4,"fov":40}': look from there instead. URL: the films' copy of the game. W: width
const { chromium } = require('playwright'), fs = require('fs');
const [mode, film, out, a, b, c, d, e] = process.argv.slice(2), W = +(process.env.W || 960), H = W * 9 / 16, FPS = 24, SPEED = +(process.env.SPEED || 1); // SPEED: the film runs this much faster (the Tower's: 1.15)
(async () => {
  const T0 = Date.now(), br = await chromium.launch({ args: ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage({ viewport: { width: W, height: H } }), log = [];
  p.on('pageerror', x => log.push('EXC ' + x.message)); p.on('console', m => { if (m.type() === 'error' || /could not|not valid|Shader/.test(m.text())) log.push(m.text().slice(0, 900)); });
  await p.addInitScript(() => { localStorage.setItem('paraxitical.gfx', 'high'); let s = 3; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
  await p.goto(process.env.URL || 'http://127.0.0.1:8797/'); await p.waitForFunction(() => window.HB && HB.state === 'title', null, { timeout: 60000 });
  const info = await p.evaluate(async ([film, W, cam]) => { HB.frame = () => {}; HB.menuFight?.stop?.(); await new Promise(r => setTimeout(r, 300)); const F = window.FILM = await import('./js/film/falls.js'), r = await F.setup(film); F.R.renderer.setPixelRatio(1); if (cam) F.S.over = { cam: [[0, cam]] }; return [r, F.R.renderer.domElement.width]; }, [film, W, process.env.CAM ? JSON.parse(process.env.CAM) : null]).catch(x => { console.log('SETUP', x.message.slice(0, 900), log.slice(0, 5)); process.exit(1); });
  console.log('ready', JSON.stringify(info), ((Date.now() - T0) / 1000).toFixed(0) + 's');
  const snap = async (t, N) => Buffer.from((await p.evaluate(([t, N]) => { FILM.shoot(t, { N, fps: 24 }); return FILM.R.renderer.domElement.toDataURL('image/jpeg', 0.95); }, [t, N])).split(',')[1], 'base64');
  if (mode === 'still') for (const t of a.split(',').map(Number)) { const s = Date.now(); fs.writeFileSync(`${out}-${t.toFixed(2).padStart(5, '0')}.jpg`, await snap(t, b === 'auto' ? b : +(b || 1))); console.log(t, Date.now() - s + 'ms'); }
  else { fs.mkdirSync(out, { recursive: true }); let k = 0; const s = Date.now(); for (let f = +a + +d; f < +b; f += +c) { const file = `${out}/${String(f).padStart(4, '0')}.jpg`; if (fs.existsSync(file)) continue; fs.writeFileSync(file + '.part', await snap((f + 0.5) / FPS * SPEED, e === 'auto' || !e ? 'auto' : +e)); fs.renameSync(file + '.part', file); if (++k % 25 === 0) console.log(f, ((Date.now() - s) / k).toFixed(0) + 'ms a frame'); } }
  console.log('errors', JSON.stringify([...new Set(log)].slice(0, 6)), ((Date.now() - T0) / 1000).toFixed(0) + 's'); await br.close();
})().catch(x => { console.log('FAILED', x.message.slice(0, 900)); process.exit(1); });
