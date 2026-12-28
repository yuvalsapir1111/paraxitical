// the pictures of the three traitors (js/film/traitors.js) as png layers: how to call it is in README.md
import { boot } from './h.mjs'; import { writeFileSync } from 'node:fs';
const [, , WHAT, W, H, ...rest] = process.argv, OUT = process.env.OUT || 'ly', T0 = Date.now();
const x = await boot({ port: 9741, w: +W, h: +H, url: 'http://127.0.0.1:8797/' }), { c } = x; await x.freeze(3);
console.log(JSON.stringify(await c.ev(`__V.q.length=0;__V.raf.length=0;window.F=await import('./js/film/traitors.js?'+Date.now());return await F.ready()`)), ((Date.now() - T0) / 1000).toFixed(0) + 's');
const save = (n, u) => writeFileSync(`${OUT}-${n}.png`, Buffer.from(u.split(',')[1], 'base64'));
for (const job of rest) { const [name, call] = job.split('='); const r = await c.ev(`return await F.${call}`); if (typeof r === 'string') save(name, r); else { save(name, r.url); console.log(name, r.chest.map(v => v.toFixed(1)).join(' ')); } }
console.log('errors', x.errs(), ((Date.now() - T0) / 1000).toFixed(0) + 's'); await c.close(); process.exit(0);
