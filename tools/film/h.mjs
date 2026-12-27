// my test bench for the real game: virtual clock, a stage in a battle, contact sheets
import { launch } from './cdp.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
export const nap = ms => new Promise(r => setTimeout(r, ms));
export async function boot({ port = 9501, w = 960, h = 540, gfx = 'high', virtual = true, q = '', url = 'http://127.0.0.1:8765/', swap = '' } = {}) {
  const c = await launch({ w, h, dpr: 1, port }); if (virtual) await c.pre(readFileSync('clock.js', 'utf8')); await c.pre(`localStorage.setItem('paraxitical.gfx','${gfx}')`);
  if (swap) { await c.send('Fetch.enable', { patterns: [{ urlPattern: '*tutorial/giant.js*' }] }); c.on.push(d => { if (d.method === 'Fetch.requestPaused') c.send('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }], body: readFileSync(swap).toString('base64') }); }); }
  await c.go(url + q); await c.until(`window.HB && !document.getElementById('boot') && HB.menuFight?.battle`, 40000).catch(e => { console.log('NOT READY', c.log.slice(0, 6)); throw e; }); await nap(300);
  await c.ev(`const THREE=await import('three'),{R}=await import('./js/engine/render.js'),FXM=await import('./js/engine/fx.js'); const PX=window.PX={THREE,R,FXM,Z:null};
    const cam=()=>{const z=PX.Z;if(!z)return;R.camX=R.camTargetX=z.x;R.camZoom=z.zoom;R.lift=R.liftNow=z.lift;R.spread=R.spreadNow=z.spread;R.camZ=R.camTargetZ=0;};
    PX.cam=(x,zoom,lift=.75,spread=1)=>{PX.Z={x,zoom,lift,spread}};
    PX.V=(x,y,z)=>new THREE.Vector3(x,y,z);PX.ws=(p)=>{const v=p.clone().project(R.camera);return {x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight}};
    PX.stage=(play,{real=false,props=false}={})=>{const b=HB.battle;for(const e of b.enemies)e.remove();b.enemies.length=0;b.spawnQueue.length=0;b.corpses.length=0;if(!props){for(const q of b.props||[])q.remove();b.props=[];}let t=0;const up=b.update.bind(b);
      b.update=(dt)=>{if(!real&&b.hitstop>0){b.hitstop-=dt;dt*=.05}t+=dt;cam();if(real){play(dt,t,b);up(dt);cam();return}play(dt,t,b)};return b};
    PX.foe=(type,x,extra)=>{const e=HB.battle.spawnEnemy(type,1,extra);e.pos.x=x;e.entering=0;e.look(-1,0);e.sync();return e}; return 1`);
  const D = (a, arg) => c.ev(`const t=document.getElementById('dev');if(t.classList.contains('hidden'))document.getElementById('dev-tab').click();const b=document.querySelector('[data-dev="${a}"]${arg !== undefined ? `[data-arg="${arg}"]` : ''}');if(b)b.click();if(!t.classList.contains('hidden'))document.querySelector('[data-dev="close"]').click();return !!b`);
  const step = (ms = 1000 / 60, n = 1) => c.ev(`for(let i=0;i<${n};i++)__V.step(${ms});return 1`);
  const x = { c, D, step, nap, w, h,
    freeze: (seed = 7) => c.ev(`__V.start();__seed(${seed});return 1`),
    hideUi: () => c.ev(`const s=document.createElement('style');s.textContent='#dev-tab,.toast,#toast,#toasts,#hud,.hud,#hint,.hint,.lord,#coach,.wave,.banner,.goals,#youmark,.youmark,.boss-bar,#cursor,.combo{opacity:0!important}';document.head.append(s);return 1`),
    fight: async (o = {}) => {
      await x.freeze(o.seed || 5); await D('quick'); await step(33, 30); await nap(300); await D('spells', String(o.spells ?? 3)); await step(33, 5);
      await c.ev(`__seed(${o.seed || 5});const h=HB.game.host;Object.assign(h,${JSON.stringify({ archetype: 'butcher', weapon: 'axe', age: 24, ...(o.host || {}) })});${o.gear ? `h.gear=${JSON.stringify(o.gear)};` : ''}HB.embark(HB.game.makeMission({type:'purge',tier:'easy',difficulty:3,...${JSON.stringify(o.mission || {})}}));return 1`);
      for (let i = 0; i < 60 && !(await c.ev(`return !!(HB.battle&&HB.battle.host&&!HB.battle.entrance)`)); i++) { await step(33, 2); await nap(200); }
      await step(33, 60); await nap(300); if (!o.ui) await x.hideUi(); await c.ev(`HB.ui.over.innerHTML='';__seed(11);return 1`);
    },
    // n pictures, `every` frames apart, as one sheet
    sheet: async (file, n, every = 6, cols = 4, scale = 0.5, clip = null) => {
      const d = 'f-' + port; rmSync(d, { recursive: true, force: true }); mkdirSync(d);
      for (let i = 0; i < n; i++) { await step(1000 / 60, every); const r = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 85, clip: { x: 0, y: 0, width: w, height: h, scale: 1, ...clip } }); writeFileSync(`${d}/${String(i).padStart(3, '0')}.jpg`, Buffer.from(r.data, 'base64')); }
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${d}/%03d.jpg`, '-vf', `scale=iw*${scale}:-1,tile=${cols}x${Math.ceil(n / cols)}`, '-frames:v', '1', file]); if (r.status) console.log(String(r.stderr).slice(0, 300));
    },
    errs: () => c.log.filter(l => !/Failed to fetch|READ-usage|favicon|GPU stall/.test(l)).slice(0, 6),
  };
  return x;
}
