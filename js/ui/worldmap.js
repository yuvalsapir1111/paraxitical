// PARAXITICAL — UI, the map (December 25, it replaced the mission board): one road from home through the three great ones.
// Favour is distance on that road: every job won moves the worm's body closer to the next great one, and the walk is shown the
// next time the map is opened. The jobs are places on side paths; a great one is a place on the road, entered there.
// The sheet itself, a land for each great one, is js/ui/mapland.js. What a job is and how it is chosen (contracts, setting out) stays in panels.js (panelMissions); this file only draws.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { ART } from '../art/art.js';
import { SFX } from '../engine/audio.js';
import { GLYPH } from './glyphs.js';
import { portrait } from './portraits.js';
import { esc } from './common.js';
import { ZONES } from '../game/data.js';
import { land, seamAt } from './mapland.js';

const W = 1360, H = 700;
const LAIR = [[470, 165], [870, 230], [1255, 165]]; // where the three great ones live
// the road, a stretch for each great one: a start, then cubic curves (two handles and an end)
const ROAD = [
  [[165, 300], [165, 250, 190, 200, 235, 205], [290, 210, 250, 315, 310, 315], [375, 315, 340, 205, 397, 185]],
  [[543, 188], [592, 200, 570, 320, 630, 315], [695, 308, 650, 170, 715, 165], [770, 160, 745, 235, 797, 235]],
  [[943, 240], [992, 250, 975, 330, 1030, 325], [1095, 318, 1045, 195, 1105, 185], [1130, 180, 1150, 180, 1182, 178]],
];
const MARK = [[338, 164, 0.85], [632, 168, 1.16], [1046, 172, 1.16]]; // the landmark in each land: its foot, and how big
const HIDE = 0.86; // while a great one still hides, the road stops short of her

const d = (s) => `M${s[0]} ` + s.slice(1).map(c => `C${c}`).join(' ');
// points along a stretch, evenly enough to walk on: [x, y, distance so far]
const WALK = ROAD.map(s => {
  const out = [[...s[0], 0]]; let [x0, y0] = s[0];
  for (const [ax, ay, bx, by, x, y] of s.slice(1)) {
    for (let i = 1; i <= 24; i++) {
      const t = i / 24, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], p = out[out.length - 1];
      const px = k[0] * x0 + k[1] * ax + k[2] * bx + k[3] * x, py = k[0] * y0 + k[1] * ay + k[2] * by + k[3] * y;
      out.push([px, py, p[2] + Math.hypot(px - p[0], py - p[1])]);
    }
    x0 = x; y0 = y;
  }
  return out;
});
const roadAt = (s, f) => {
  const P = WALK[s], L = P[P.length - 1][2] * Math.min(1, Math.max(0, f)), i = Math.max(1, P.findIndex(p => p[2] >= L)), a = P[i - 1], b = P[i], k = (L - a[2]) / (b[2] - a[2] || 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};

// home: the hamlet the road starts from
const HOME_SVG = `<svg viewBox="0 0 120 96" fill="#3a2416" stroke="#20120a" stroke-width="2" stroke-linejoin="round"><path d="M8 88 V58 L26 40 L44 58 V88 Z"/><path d="M78 88 V62 L95 46 L112 62 V88 Z"/><path d="M42 88 V38 L60 8 L78 38 V88 Z"/><path d="M60 8 V-2" stroke-width="3"/><path d="M53 88 V72 Q60 62 67 72 V88 Z M20 70 h11 v10 h-11 Z M89 70 h11 v10 h-11 Z M55 42 h10 v13 h-10 Z" fill="#ffcf7a" stroke="none"/></svg>`;
const COMPASS = `<svg viewBox="0 0 120 120" fill="none" stroke="#3a2416" stroke-width="2"><circle cx="60" cy="60" r="40"/><circle cx="60" cy="60" r="34" stroke-width="1"/><path d="M60 4 L68 52 L60 60 L52 52 Z M60 116 L52 68 L60 60 L68 68 Z M4 60 L52 52 L60 60 L52 68 Z M116 60 L68 68 L60 60 L68 52 Z" fill="#3a2416"/><path d="M42 60 Q60 44 78 60 Q60 76 42 60 Z" fill="#c8b68c"/><circle cx="60" cy="60" r="6" fill="#3a2416"/></svg>`;

export class UIWorldMap {
  // where the body stands on the road: which stretch, and how far along it
  mapSpot() {
    const g = this.game, G = g.bossGoal();
    return { s: Math.min(g.run.decreeStep, LAIR.length - 1), f: G.ready ? 1 : Math.min(G.frac, G.jobs ? HIDE : 1) };
  }
  // J: what panelMissions knows about the jobs. ms: the jobs; skulls(m), fit(m), pay(...), rd(i): pieces of a poster, drawn
  // the same here; lock: how far the hard jobs are ({ medium: [have, need], upgrades: [have, need] }) or null
  missionMap({ ms, skulls, fit, pay, rd, lock }) {
    const g = this.game, r = g.run, D = g.decree, G = g.bossGoal(), at = this.mapSpot();
    const told = g.countsFavour(); // favour in numbers waits until the victory board has said what it is
    const boss = ms.findIndex(m => m.decree);
    const was = r.mapAt && (r.mapAt.s < at.s || r.mapAt.s === at.s && r.mapAt.f < at.f - 0.001) ? r.mapAt : r.mapAt ? null : { s: at.s, f: 0 }; // where it stood the last time the map was open
    const start = was || at, felled = was && r.mapAt && was.s < at.s; // a great one has died since
    const lairs = D.steps.slice(0, LAIR.length).map((s, i) => {
      const st = i < r.decreeStep ? 'done' : i > r.decreeStep ? 'far' : boss >= 0 ? 'ready' : 'next', m = st === 'ready' && ms[boss];
      const pic = ART.has('boss_' + s.boss) ? `<img src="${ART.get('boss_' + s.boss)}" alt="">` : GLYPH.boss;
      const line = m ? rd(boss) : st === 'next' && told ? (G.jobs && G.frac >= 1 ? `<div class="jm-need" title="She still hides. Win ${G.jobs} more to find her">${GLYPH.might}${Array.from({ length: g.constructor.BOSS_JOBS }, (_, k) => `<i class="${k < g.constructor.BOSS_JOBS - G.jobs ? 'on' : ''}"></i>`).join('')}</div>`
        : `<div class="jm-need" title="The Lord's favour. Every job won brings you closer">${GLYPH.favour}<b>${Math.min(Math.round(G.have), G.need)}</b> / ${G.need}</div>`) : '';
      return `<div class="jm-lair ${st} ${i === at.s - 1 && felled ? 'falling' : ''}" ${m ? `data-act="msel" data-arg="${boss}"` : ''} style="left:${LAIR[i][0]}px;top:${LAIR[i][1]}px" title="${esc(st === 'far' ? 'Another great one, further on' : `${s.name}: ${s.text}`)}">
        <div class="jm-face">${pic}${m ? `<div class="jm-go">${GLYPH.might}</div>` : ''}</div>${st === 'done' ? '<svg class="jm-x" viewBox="0 0 100 100"><path d="M14 18 Q48 46 88 84"/><path d="M86 14 Q54 50 12 88"/></svg>' : ''}
        ${st === 'far' ? '' : `<div class="jm-name">${esc(s.name)}</div>`}${line}</div>`;
    }).join('');

    // the jobs lie on side paths in the land the body is in, never in the next one
    const jobs = ms.map((m, i) => ({ m, i })).filter(o => !o.m.decree), side = (i, y) => (i < 0 ? 0 : i > 1 ? W : seamAt(i, y, at.s)), X0 = side(at.s - 1, 600), X1 = side(at.s, 600), n = jobs.length + (lock ? 1 : 0), JW = Math.min(150, (X1 - X0 - 36) / n);
    const left = (X0 + X1 - n * JW) / 2, jx = jobs.map((_, k) => left + (k + 0.5) * JW), jy = 458; // the middle of each picture
    const place = ({ m, i }, k) => `<div class="jm-job tier-${m.tier}" data-act="msel" data-arg="${i}" data-job="${i}" style="left:${left + k * JW}px;top:${jy - 58}px;width:${JW}px" title="${esc(m.text)}">
        <div class="jm-pic">${this.posterArt(m)}<div class="jm-go">${GLYPH.might}</div>${m.boss ? `<div class="jm-q">${GLYPH.boss}?</div>` : ''}</div>
        <div class="ptier">${m.tierLabel} ${fit(m)}</div><div class="jm-info"><div class="jm-t">${esc(m.title)}</div><div class="pskulls" title="Danger">${skulls(m)}</div>${rd(i)}</div>
        <div class="jm-pay">${pay(m)}</div>${m.shade ? '<div class="plong" title="Shade of a great one: weaker than the real one on the road, and it pays less">Boss shade</div>' : m.attrition ? '<div class="plong" title="Many small waves. The body does not heal between them: only foes killed by your gifts, not by its own blade, give health back.">Long fight</div>' : ''}
      </div>`;
    const pips = ([have, need], word, tip) => `<div class="pl-row" title="${tip}"><span class="pl-w">${word}</span><span class="rank">${Array.from({ length: need }, (_, k) => `<i class="${k < have ? 'on' : ''}"></i>`).join('')}</span></div>`;
    const shut = !lock ? '' : `<div class="jm-job shut tier-hard" style="left:${left + jobs.length * JW}px;top:${jy - 58}px;width:${JW}px"><div class="jm-pic">${GLYPH.lock}</div><div class="ptier">Hard</div>${pips(lock.medium, 'Medium', 'Medium jobs won')}${pips(lock.upgrades, 'Upgrades', 'Upgrades bought: gear or passives')}</div>`;

    const sides = (f) => { const [x, y] = roadAt(at.s, f); return jx.map((X, k) => `<path class="jm-side" data-job="${jobs[k].i}" d="M${x} ${y} C${x + (X - x) * 0.12} ${y + 90} ${X - (X - x) * 0.1} ${jy - 130} ${X} ${jy - 56}"/>`).join(''); };
    const fogs = LAIR.map(([x, y], i) => i <= at.s ? '' : `<div class="jm-fog ${i % 2 ? 'b' : ''}" style="left:${x - 260}px;top:${y - 210}px"></div>`).join('');
    const names = D.steps.slice(0, LAIR.length).map((s, i) => `<div class="jm-zone z-${s.boss} ${i > at.s ? 'far' : ''}" style="left:${(side(i - 1, 365) + side(i, 365)) / 2}px">${esc(ZONES[s.boss].name)}</div>`).join('');
    const stops = (r.mapWon || []).filter(([s]) => s <= at.s).map(([s, f]) => { const [x, y] = roadAt(s, f); return `<div class="jm-stop" style="left:${x}px;top:${y}px">${GLYPH.might}</div>`; }).join('');
    this.panel(`<div class="jmap" style="background-image:${land(D, at.s, { W, H, LAIR, ROAD, MARK, WALK }).replace(/"/g, "'")}">
      <svg class="jm-road" viewBox="0 0 ${W} ${H}">${ROAD.map(s => `<path class="jm-way" d="${d(s)}"/>`).join('')}${ROAD.map((s, i) => `<path class="jm-gone" data-s="${i}" pathLength="1" d="${d(s)}"/>`).join('')}<path class="jm-next" pathLength="1" d="${d(ROAD[at.s])}"/><g class="jm-sides">${sides(at.f)}</g></svg>
      ${names}${fogs}${stops}<div class="jm-title">${esc(D.name)}</div><div class="jm-home">${HOME_SVG}</div><div class="jm-compass" style="left:${at.s ? 46 : W - 176}px">${COMPASS}</div>
      ${lairs}${jobs.map(place).join('')}${shut}
      <div class="jm-ghost"></div><div class="jm-you" title="You are here"><img src="${portrait(g.host, g.world, r.parasite)}" alt=""></div></div>`);
    const map = this.over.querySelector('.jmap'), you = map.querySelector('.jm-you'), gone = [...map.querySelectorAll('.jm-gone')], next = map.querySelector('.jm-next'), ghost = map.querySelector('.jm-ghost');
    map.parentNode.classList.add('map-panel');
    const stand = (s, f) => {
      const [x, y] = roadAt(s, f); you.style.transform = `translate(${x}px, ${y}px)`;
      gone.forEach((p, i) => { p.style.strokeDasharray = `${i < s ? 1 : i > s ? 0 : f} 2`; });
    };
    stand(start.s, start.f);
    // a job under the mouse shows how far along the road it would take you
    const show = (i) => {
      map.querySelectorAll('.jm-side').forEach(p => p.classList.toggle('on', p.dataset.job === String(i)));
      const m = ms[i]; map.classList.toggle('peek', !!m && !m.decree && at.f < 1); if (!m || m.decree) return;
      const jobsLeft = Math.max(0, G.jobs - 1), to = Math.min(1, (G.have + Math.round(m.satBase * (g.host.affinity.best === m.type ? 1.1 : 1))) / G.need), f = Math.max(at.f, jobsLeft ? Math.min(HIDE, to) : to), [x, y] = roadAt(at.s, f);
      next.style.strokeDasharray = `0 ${at.f} ${f - at.f} 2`; ghost.style.transform = `translate(${x}px, ${y}px)`;
    };
    map.querySelectorAll('.jm-job[data-job]').forEach(e => { e.addEventListener('mouseenter', () => show(+e.dataset.job)); e.addEventListener('mouseleave', () => show(-1)); });
    if (!was) return;
    // the walk from where it stood to where it stands now
    r.mapWon = [...(r.mapWon || []), ...(r.mapAt && at.f > 0.03 && at.f < 0.97 ? [[at.s, +at.f.toFixed(3)]] : [])]; r.mapAt = at; g.saveRun();
    map.classList.add('walking');
    const legs = felled ? [[was.s, was.f, 1], [at.s, 0, at.f]] : [[at.s, was.f, at.f]];
    const leg = (n) => {
      if (n >= legs.length) { map.classList.remove('walking'); SFX.tick?.(); if (at.f >= 1 && boss >= 0) { map.querySelector('.jm-lair.ready')?.classList.add('wake'); SFX.lord?.(); } return; }
      const [s, a, b] = legs[n], ms_ = 350 + 1300 * (b - a); let t0 = 0, step = 0;
      const tick = (now) => {
        if (!map.isConnected) return; // closed, or a job was picked on the way
        t0 = t0 || now; const k = Math.min(1, (now - t0) / ms_), e = k * k * (3 - 2 * k);
        stand(s, a + (b - a) * e);
        if (Math.floor(k * ms_ / 260) > step) { step++; SFX.step?.(0); }
        if (k < 1) return requestAnimationFrame(tick);
        if (felled && n === 0) { map.querySelector('.jm-lair.falling')?.classList.add('fell'); SFX.slam?.(); return setTimeout(() => leg(1), 700); }
        leg(n + 1);
      };
      requestAnimationFrame(tick);
    };
    setTimeout(() => leg(0), 450);
  }
}
