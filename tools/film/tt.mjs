// stills and frames of the film. node tt.mjs still <out prefix> <t,t,t> [N]   |  node tt.mjs run <dir> <first> <end> <N>
import { boot } from './h.mjs'; import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
const [, , MODE, OUT, A, B, C4] = process.argv, T0 = Date.now(), W = +(process.env.W || 1280), H = W * 9 / 16;
const x = await boot({ port: +(process.env.DP || 9730), w: W, h: H, url: 'http://127.0.0.1:8797/' }), { c } = x; await x.freeze(3);
const st = await c.ev(`__V.q.length=0;__V.raf.length=0;const F=window.FILM=await import('./js/film/tolls.js?'+${Date.now()});const r=await F.setup();window.GRAB=(q)=>document.querySelector('canvas#game,canvas').toDataURL('image/jpeg',q);return [r,F.R.renderer.getPixelRatio(),F.R.renderer.domElement.width,!!F.R.composer]`);
console.log('ready', JSON.stringify(st), ((Date.now() - T0) / 1000).toFixed(0) + 's');
const snap = async (t, N) => { const u = await c.ev(`__V.t=__V.d0*0+${(100 + t) * 1000};FILM.shoot(${t},{N:${JSON.stringify(N)}});return FILM.R.renderer.domElement.toDataURL('image/jpeg',.96)`); return Buffer.from(u.split(',')[1], 'base64'); };
if (MODE === 'still') { if (process.env.OVER) await c.ev(`FILM.S.over=${process.env.OVER};return 1`); for (const t of A.split(',').map(Number)) { const s = Date.now(); writeFileSync(`${OUT}-${t.toFixed(2)}.jpg`, await snap(t, B === "auto" ? B : +(B || 1))); console.log(t, Date.now() - s + 'ms'); } }
else { mkdirSync(OUT, { recursive: true }); let k = 0; const s = Date.now(); for (let f = +A; f < +B; f++) { const file = `${OUT}/${String(f).padStart(4, '0')}.jpg`; if (existsSync(file)) continue; writeFileSync(file, await snap((f + 0.5) / 30, C4 === "auto" ? C4 : +(C4 || 8))); if (++k % 30 === 0) console.log(f, ((Date.now() - s) / k | 0) + 'ms a frame'); } console.log('done', k); }
console.log('errors', x.errs(), ((Date.now() - T0) / 1000).toFixed(0) + 's'); await c.close(); process.exit(0);
