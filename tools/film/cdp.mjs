// drive a private Chrome over its debugging port
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
export async function launch({ w = 1536, h = 864, dpr = 1.25, port = 9333, free = false, extra = [] } = {}) {
  const dir = mkdtempSync(join(here, 'profile-'));
  const p = spawn(process.env.EXE || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, `--window-size=${w},${h}`,
    '--no-first-run', '--no-default-browser-check', '--mute-audio', ...(free ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []), '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-extensions', '--disable-background-networking', '--js-flags=--expose-gc', ...extra, 'about:blank'], { stdio: 'ignore' });
  let t; for (let i = 0; i < 60 && !t; i++) { await new Promise(r => setTimeout(r, 200)); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map(), on = []; const log = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w[1](new Error(JSON.stringify(d.error))) : w[0](d.result); } else on.forEach(f => f(d)); };
  const send = (method, params = {}) => new Promise((a, b) => { wait.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
  on.push(d => { if (d.method === 'Runtime.exceptionThrown') log.push('EXC ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) log.push(d.params.type + ' ' + d.params.args.map(a => a.value ?? a.description).join(' ')); if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) log.push(d.params.response.status + ' ' + d.params.response.url); });
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${expr}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const seed = (s = 7) => send('Page.addScriptToEvaluateOnNewDocument', { source: `{let a=${s};Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}` });
  const pre = (source) => send('Page.addScriptToEvaluateOnNewDocument', { source });
  const go = (url) => send('Page.navigate', { url });
  const until = async (cond, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`return !!(${cond})`)) return Date.now() - t0; } catch {} await new Promise(r => setTimeout(r, 100)); } throw new Error('timeout ' + cond); };
  const shot = async (file) => { const { writeFileSync } = await import('node:fs'); const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); writeFileSync(file, Buffer.from(r.data, 'base64')); };
  process.on('exit', () => p.kill()); process.on('uncaughtException', (e) => { console.log('FAILED', e.message); p.kill(); process.exit(1); });
  const close = async () => { try { await send('Browser.close'); } catch {} await new Promise(r => setTimeout(r, 800)); p.kill(); await new Promise(r => setTimeout(r, 400)); try { rmSync(dir, { recursive: true, force: true }); } catch {} };
  return { send, ev, seed, pre, go, until, shot, close, log, on };
}
