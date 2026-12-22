// Virtual-time frame capture: the page's clock only moves when we step it, so slow software
// rendering still gives smooth 30 fps footage.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
// three.js is served from a local copy (npm i three@0.170.0 in this folder) instead of the CDN
const THREE_DIR = process.env.THREE_DIR || path.join(__dirname, 'node_modules/three');
const OUT = process.env.CLIPS_DIR || path.join(__dirname, '../remotion/public/clips');
fs.mkdirSync(OUT, { recursive: true });

const INIT = `(() => {
  const rNow = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
  const dateOff = Date.now() - rNow();
  let vt = rNow(), base = 0, manual = false, nextId = 1;
  const timers = new Map(); let rafs = [];
  performance.now = () => manual ? vt : (vt = rNow() - base);
  Date.now = () => Math.round(dateOff + performance.now());
  window.requestAnimationFrame = (cb) => { const id = nextId++; rafs.push({ id, cb }); return id; };
  window.cancelAnimationFrame = (id) => { rafs = rafs.filter(r => r.id !== id); };
  const add = (cb, ms, rep, args) => { const id = nextId++; ms = Math.max(0, +ms || 0); timers.set(id, { cb, due: performance.now() + ms, ms, rep, args }); return id; };
  window.setTimeout = (cb, ms, ...a) => add(cb, ms, false, a);
  window.setInterval = (cb, ms, ...a) => add(cb, Math.max(4, +ms || 0), true, a);
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  const runTimers = () => {
    for (let guard = 0; guard < 500; guard++) {
      let best = null, bid = 0;
      for (const [id, t] of timers) if (t.due <= vt && (!best || t.due < best.due)) { best = t; bid = id; }
      if (!best) break;
      if (best.rep) best.due += best.ms; else timers.delete(bid);
      try { typeof best.cb === 'function' ? best.cb(...best.args) : eval(best.cb); } catch (e) { console.error(e); }
    }
  };
  const flush = () => { const q = rafs; rafs = []; for (const r of q) { try { r.cb(vt); } catch (e) { console.error(e); } } };
  const pump = () => { if (!manual) { vt = rNow() - base; runTimers(); flush(); } rRAF(pump); };
  rRAF(pump);
  window.__vt = {
    manual() { manual = true; },
    free() { base = rNow() - vt; manual = false; },
    step(ms) { vt += ms; runTimers(); flush(); },
  };
})();`;

async function open(url, { w = 1920, h = 1080, store = null } = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await ctx.addInitScript(INIT);
  if (store) await ctx.addInitScript(`(()=>{const s=${JSON.stringify(store)};for(const k in s)localStorage.setItem(k,s[k]);})()`);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('pageerror:', e.message));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', r => {
    const rel = r.request().url().split('three@0.170.0/')[1];
    r.fulfill({ path: path.join(THREE_DIR, rel), contentType: 'text/javascript' });
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Animation.enable');
  await page.goto(url);
  return { browser, page, cdp };
}

// record `sec` seconds at 30 fps. each(page, frameIndex) runs before each step (may be async).
async function record(env, name, sec, each = null, { fps = 30, quality = 90 } = {}) {
  const { page, cdp } = env;
  const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.__vt.manual());
  const n = Math.round(sec * fps), dt = 1000 / fps;
  let t0 = Date.now();
  for (let i = 0; i < n; i++) {
    if (each) await each(page, i);
    await page.evaluate((d) => window.__vt.step(d), dt);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality });
    fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), Buffer.from(data, 'base64'));
    if (i % 15 === 14) { // keep CSS animations roughly in step with the virtual clock
      const real = (Date.now() - t0) / 15; t0 = Date.now();
      await cdp.send('Animation.setPlaybackRate', { playbackRate: Math.min(1, dt / real) });
    }
  }
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
  await page.evaluate(() => window.__vt.free());
  const mp4 = path.join(OUT, name + '.mp4');
  execSync(`ffmpeg -v error -y -framerate ${fps} -i ${dir}/%05d.jpg -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p ${mp4}`);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('clip', name, n, 'frames');
  return mp4;
}
async function shot(env, name) { await env.page.screenshot({ path: path.join(OUT, name + '.png') }); }
module.exports = { open, record, shot, OUT };
