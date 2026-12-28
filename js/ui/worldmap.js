// PARAXITICAL — UI, the map (December 25, it replaced the mission board): one road from home through the three great ones.
// Favour is distance on that road: every job won moves the worm's body closer to the next great one, and the walk is shown the
// next time the map is opened. The jobs are places on side paths; a great one is a place on the road, entered there.
// What a job is and how it is chosen (contracts, setting out) stays in panels.js (panelMissions); this file only draws.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { ART } from '../art/art.js';
import { SFX } from '../engine/audio.js';
import { GLYPH } from './glyphs.js';
import { portrait } from './portraits.js';
import { esc } from './common.js';

const W = 1360, H = 700;
const LAIR = [[470, 165], [870, 230], [1255, 165]]; // where the three great ones live
// the road, a stretch for each great one: a start, then cubic curves (two handles and an end)
const ROAD = [
  [[165, 300], [165, 250, 190, 200, 235, 205], [290, 210, 250, 315, 310, 315], [375, 315, 340, 205, 397, 185]],
  [[543, 188], [592, 200, 570, 320, 630, 315], [695, 308, 650, 170, 715, 165], [770, 160, 745, 235, 797, 235]],
  [[943, 240], [992, 250, 975, 330, 1030, 325], [1095, 318, 1045, 195, 1105, 185], [1130, 180, 1150, 180, 1182, 178]],
];
const MARK = [[615, 148], [1010, 172], [1128, 146]]; // the landmark by each lair (its foot)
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

// ---------- the drawing of the land: ink on old parchment ----------
const LAND = {
  hill: (x, y, s) => `<path d="M${x - 24 * s} ${y} Q${x - 8 * s} ${y - 26 * s} ${x + 2 * s} ${y - 20 * s} Q${x + 14 * s} ${y - 14 * s} ${x + 24 * s} ${y}"/><path d="M${x + 4 * s} ${y - 16 * s} l${5 * s} ${11 * s} M${x + 10 * s} ${y - 12 * s} l${4 * s} ${8 * s}" stroke-width="1"/>`,
  peak: (x, y, s) => `<path d="M${x - 26 * s} ${y} L${x - 4 * s} ${y - 44 * s} L${x + 2 * s} ${y - 36 * s} L${x + 26 * s} ${y}" fill="#c3b189"/><path d="M${x - 4 * s} ${y - 44 * s} L${x + 1 * s} ${y - 24 * s} L${x - 3 * s} ${y - 14 * s} L${x + 5 * s} ${y}" stroke-width="1.2"/><path d="M${x + 5 * s} ${y - 28 * s} l${9 * s} ${20 * s} M${x + 7 * s} ${y - 20 * s} l${6 * s} ${15 * s} M${x + 8 * s} ${y - 12 * s} l${3 * s} ${9 * s}" stroke-width="1"/>`,
  tree: (x, y, s) => `<path d="M${x} ${y} L${x - 1 * s} ${y - 16 * s} L${x - 9 * s} ${y - 27 * s} M${x - 1 * s} ${y - 16 * s} L${x + 5 * s} ${y - 30 * s} M${x - 5 * s} ${y - 22 * s} L${x - 5 * s} ${y - 31 * s} M${x} ${y - 10 * s} L${x + 9 * s} ${y - 19 * s} M${x + 5 * s} ${y - 15 * s} L${x + 13 * s} ${y - 16 * s}"/>`,
  grave: (x, y, s) => `<path d="M${x} ${y} V${y - 20 * s} M${x - 7 * s} ${y - 13 * s} H${x + 7 * s}" stroke-width="2.4"/><path d="M${x - 10 * s} ${y} Q${x} ${y - 5 * s} ${x + 10 * s} ${y}"/>`,
};
// the landmark that says who lives there
const HOME = {
  // chains and hooks on tall posts, over the marsh
  motherHooks: (x, y) => `<path d="M${x - 44} ${y} V${y - 96} M${x + 6} ${y} V${y - 112} M${x + 48} ${y} V${y - 84}" stroke-width="5"/><path d="M${x - 44} ${y - 92} Q${x - 18} ${y - 62} ${x + 6} ${y - 108} Q${x + 30} ${y - 64} ${x + 48} ${y - 80}" stroke-width="2.6" stroke-dasharray="6 3"/>
    <path d="M${x - 20} ${y - 74} v20 q0 13 -10 11 q-8 -2 -5 -9 M${x + 28} ${y - 76} v22 q0 13 -10 11 q-8 -2 -5 -9" stroke-width="3"/><path d="M${x - 62} ${y + 6} h30 M${x - 18} ${y + 9} h38 M${x + 32} ${y + 5} h28 M${x - 56} ${y} l-3 -12 M${x - 50} ${y} l2 -15 M${x + 22} ${y + 2} l-3 -14 M${x + 60} ${y} l3 -12"/>`,
  // a church with its roof gone, and mouths in its windows
  choirColossus: (x, y) => `<path d="M${x - 56} ${y} V${y - 60} L${x - 34} ${y - 84} V${y - 108} L${x - 22} ${y - 96} L${x - 14} ${y - 74} L${x + 4} ${y - 62} L${x + 20} ${y - 72} V${y - 56} L${x + 52} ${y - 40} V${y} Z" fill="#b9a67d" stroke-width="2.4"/>
    <path d="M${x - 44} ${y} V${y - 30} Q${x - 34} ${y - 50} ${x - 24} ${y - 30} V${y} Z M${x - 10} ${y} V${y - 28} Q${x} ${y - 46} ${x + 10} ${y - 28} V${y} Z M${x + 24} ${y} V${y - 20} Q${x + 32} ${y - 34} ${x + 40} ${y - 20} V${y} Z" fill="#2a1a12"/><path d="M${x - 40} ${y - 22} l4 6 l4 -6 l4 6 M${x - 6} ${y - 20} l4 6 l4 -6 l4 6" stroke="#d8c8a0" stroke-width="1.6"/>`,
  // a bell as big as its tower
  bellAbbot: (x, y) => `<path d="M${x - 34} ${y} L${x - 26} ${y - 82} H${x + 26} L${x + 34} ${y} Z" fill="#b9a67d" stroke-width="2.4"/><path d="M${x - 34} ${y - 82} L${x} ${y - 124} L${x + 34} ${y - 82} Z" fill="#4a3424" stroke-width="2.4"/>
    <path d="M${x} ${y - 78} c-14 0 -15 14 -15 26 l-6 11 h42 l-6 -11 c0 -12 -1 -26 -15 -26 Z" fill="#2a1a12"/><circle cx="${x}" cy="${y - 37}" r="4" fill="#2a1a12"/><path d="M${x - 9} ${y} V${y - 18} Q${x} ${y - 28} ${x + 9} ${y - 18} V${y}" fill="#2a1a12"/>`,
  // holes in the ground, and what comes out of them
  rivalParasite: (x, y) => `<path d="M${x - 60} ${y} Q${x - 34} ${y - 34} ${x - 6} ${y} M${x} ${y + 2} Q${x + 28} ${y - 44} ${x + 58} ${y + 2}" fill="#b9a67d" stroke-width="2.2"/><ellipse cx="${x - 33}" cy="${y - 13}" rx="11" ry="6" fill="#2a1a12"/><ellipse cx="${x + 29}" cy="${y - 17}" rx="13" ry="7" fill="#2a1a12"/>
    <path d="M${x - 33} ${y - 14} C${x - 40} ${y - 66} ${x - 4} ${y - 58} ${x - 12} ${y - 92} M${x + 29} ${y - 18} C${x + 48} ${y - 58} ${x + 12} ${y - 70} ${x + 26} ${y - 106}" stroke-width="9"/><path d="M${x - 33} ${y - 14} C${x - 40} ${y - 66} ${x - 4} ${y - 58} ${x - 12} ${y - 92} M${x + 29} ${y - 18} C${x + 48} ${y - 58} ${x + 12} ${y - 70} ${x + 26} ${y - 106}" stroke="#b9a67d" stroke-width="5" stroke-dasharray="3 3"/>`,
};
const lands = {};
// the whole sheet as one picture (drawn once per decree, so the browser keeps it as a flat image)
function land(decree) {
  if (lands[decree.id]) return lands[decree.id];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const road = WALK.flat(), free = (x, y) => x > 40 && x < W - 40 && !(x < 370 && y < 130) && !road.some(p => Math.hypot(p[0] - x, p[1] - y + 12) < 42) && !LAIR.some(l => Math.hypot(l[0] - x, l[1] + 10 - y) < 112) && !MARK.some(m => Math.abs(m[0] - x) < 88 && y > m[1] - 135 && y < m[1] + 34) && Math.hypot(x - 100, y - 290) > 100;
  const put = [];
  const sow = (kind, n, x0, x1, y0, y1, s0, s1, gap) => { for (let i = 0, k = 0; i < n && k < 400; k++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); if (!free(x, y) || put.some(p => Math.hypot(p.x - x, (p.y - y) * 1.4) < gap)) continue; put.push({ x, y, kind, s: s0 + rnd() * (s1 - s0) }); i++; } };
  sow('peak', 12, 380, 1330, 60, 110, 0.9, 1.3, 46); sow('tree', 26, 40, 1330, 120, 400, 0.8, 1.2, 40); sow('grave', 9, 60, 1320, 330, 420, 0.8, 1, 60);
  sow('hill', 26, 40, 1330, 410, 690, 0.9, 1.4, 74); sow('tree', 30, 40, 1330, 410, 690, 0.8, 1.2, 50);
  const ink = put.sort((a, b) => a.y - b.y).map(p => LAND[p.kind](Math.round(p.x), Math.round(p.y), +p.s.toFixed(2))).join('');
  const homes = decree.steps.map((s, i) => HOME[s.boss]?.(...MARK[i]) || '').join('');
  const edge = 'M10 14 L180 8 L420 15 L700 7 L980 14 L1210 7 L1351 13 L1347 190 L1354 360 L1346 540 L1352 690 L1130 694 L860 687 L560 694 L300 688 L9 693 L14 500 L6 330 L13 160 Z';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>
    <filter id="st" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .12  0 0 0 0 .05  1.7 0 0 0 -.62"/></filter>
    <filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .13  0 0 0 0 .06  0 0 0 .5 -.16"/></filter>
    <filter id="wob"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
    <filter id="torn"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="2"/><feDisplacementMap in="SourceGraphic" scale="13"/></filter>
    <radialGradient id="pg" cx=".46" cy=".4" r=".75"><stop offset="0" stop-color="#d3c29a"/><stop offset=".55" stop-color="#b8a478"/><stop offset=".85" stop-color="#7d6540"/><stop offset="1" stop-color="#3a2815"/></radialGradient>
    <clipPath id="cp"><path d="${edge}"/></clipPath></defs>
    <path d="${edge}" fill="#1d120a" filter="url(#torn)"/><g transform="translate(6 4) scale(.991)"><path d="${edge}" fill="url(#pg)" filter="url(#torn)"/></g>
    <g clip-path="url(#cp)"><rect width="${W}" height="${H}" filter="url(#st)" opacity=".75"/><rect width="${W}" height="${H}" filter="url(#gr)" opacity=".5"/>
    <path d="M455 8 V692 M905 8 V692 M8 352 H1352" stroke="#3a2815" stroke-width="2" opacity=".22"/><path d="M457 8 V692 M907 8 V692 M8 354 H1352" stroke="#f0e2b8" stroke-width="1.5" opacity=".22"/>
    <g filter="url(#wob)" fill="none" stroke="#3a2416" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g opacity=".62">${ink}</g><g opacity=".92">${homes}</g></g></g></svg>`;
  return lands[decree.id] = `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
}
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

    // the jobs lie on side paths around the body, wherever it stands
    const jobs = ms.map((m, i) => ({ m, i })).filter(o => !o.m.decree), JW = 300, LW = 170;
    const width = jobs.length * JW + (lock ? LW : 0), left = Math.max(30, Math.min(W - 30 - width, roadAt(at.s, at.f)[0] - jobs.length * JW / 2));
    const jx = jobs.map((_, k) => left + k * JW + 72), jy = 512; // the middle of each picture
    const place = ({ m, i }, k) => `<div class="jm-job tier-${m.tier}" data-act="msel" data-arg="${i}" data-job="${i}" style="left:${left + k * JW}px;top:${jy - 76}px" title="${esc(m.text)}">
        <div class="jm-pic">${this.posterArt(m)}<div class="jm-go">${GLYPH.might}</div>${m.boss ? `<div class="jm-q">${GLYPH.boss}?</div>` : ''}</div>
        <div class="jm-info"><div class="ptier">${m.tierLabel} ${fit(m)}</div><div class="jm-t">${esc(m.title)}</div><div class="pskulls" title="Danger">${skulls(m)}</div>${rd(i)}</div>
        <div class="jm-pay">${pay(m)}</div>${m.shade ? '<div class="plong" title="Only a shade: weaker than the great one on the road, and it pays less">Shade of a boss · pays less</div>' : m.attrition ? '<div class="plong" title="Many small waves. The body does not heal between them: only foes killed by your gifts, not by its own blade, give health back.">Long fight · gift kills heal</div>' : ''}
      </div>`;
    const pips = ([have, need], word, tip) => `<div class="pl-row" title="${tip}"><span class="pl-w">${word}</span><span class="rank">${Array.from({ length: need }, (_, k) => `<i class="${k < have ? 'on' : ''}"></i>`).join('')}</span></div>`;
    const shut = !lock ? '' : `<div class="jm-job shut tier-hard" style="left:${left + jobs.length * JW}px;top:${jy - 76}px;width:${LW}px"><div class="jm-pic">${GLYPH.lock}</div><div class="ptier">Hard</div>${pips(lock.medium, 'Medium', 'Medium jobs won')}${pips(lock.upgrades, 'Upgrades', 'Upgrades bought: gear or passives')}</div>`;

    const sides = (f) => { const [x, y] = roadAt(at.s, f); return jx.map((X, k) => `<path class="jm-side" data-job="${jobs[k].i}" d="M${x} ${y} C${x + (X - x) * 0.12} ${y + 110} ${X - (X - x) * 0.1} ${jy - 170} ${X} ${jy - 66}"/>`).join(''); };
    const fogs = LAIR.map(([x, y], i) => i <= at.s ? '' : `<div class="jm-fog ${i % 2 ? 'b' : ''}" style="left:${x - 260}px;top:${y - 210}px"></div>`).join('');
    const stops = (r.mapWon || []).filter(([s]) => s <= at.s).map(([s, f]) => { const [x, y] = roadAt(s, f); return `<div class="jm-stop" style="left:${x}px;top:${y}px">${GLYPH.might}</div>`; }).join('');
    this.panel(`<div class="jmap" style="background-image:${land(D).replace(/"/g, "'")}">
      <svg class="jm-road" viewBox="0 0 ${W} ${H}">${ROAD.map(s => `<path class="jm-way" d="${d(s)}"/>`).join('')}${ROAD.map((s, i) => `<path class="jm-gone" data-s="${i}" pathLength="1" d="${d(s)}"/>`).join('')}<path class="jm-next" pathLength="1" d="${d(ROAD[at.s])}"/><g class="jm-sides">${sides(at.f)}</g></svg>
      ${fogs}${stops}<div class="jm-title">${esc(D.name)}</div><div class="jm-home">${HOME_SVG}</div><div class="jm-compass" style="left:${left > 300 ? 46 : W - 176}px">${COMPASS}</div>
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
