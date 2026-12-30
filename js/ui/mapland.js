// PARAXITICAL — UI, the sheet the map is drawn on (js/ui/worldmap.js puts the road, the great ones and the jobs on it).
// Three lands, one for each great one of the Decree (December 29, Yuval's request): each is on a sheet of its own kind, drawn in its own ink and
// full of its own things, and the three are sewn together. The sea on wet sailcloth, the flesh on skin, the church on a gilded page.
const n1 = (v) => Math.round(v * 10) / 10;
// small things that fill a land. x, y: the foot; s: how big; c: the land's colours
const G = {
  // the sea
  wave: (x, y, s) => `<path d="M${n1(x - 20 * s)} ${y} q${n1(5 * s)} ${n1(-8 * s)} ${n1(10 * s)} 0 t${n1(10 * s)} 0 t${n1(10 * s)} 0 t${n1(10 * s)} 0" stroke-width="1.3" opacity=".75"/>`,
  wreck: (x, y, s, c) => { const hull = 'M-38 -16 L-30 10 Q-6 20 22 14 L40 -14 Z'; return `<g transform="translate(${x} ${y}) scale(${s})"><clipPath id="w${x}_${y}"><path d="M-60 -80 H60 V0 q-8 -5 -15 0 t-15 0 t-15 0 t-15 0 t-15 0 t-15 0 t-15 0 t-15 0 Z"/></clipPath>
    <g transform="rotate(13)" opacity=".2"><path d="${hull}" fill="${c.dark}" stroke="none"/></g><g clip-path="url(#w${x}_${y})"><g transform="rotate(13)"><path d="M-8 -14 L-14 -56 M-28 -40 L4 -46 M16 -14 L20 -38" stroke-width="3"/><path d="M-26 -39 Q-20 -28 -25 -18 L-19 -23 L-14 -16 L-10 -24 L-3 -18 Q-2 -34 1 -45 Z" fill="${c.pale}"/><path d="${hull}" fill="${c.dark}"/><path d="M-36 -8 L36 -6 M-33 0 L30 2" stroke="${c.pale}" stroke-width="1.1"/></g></g>
    <path d="M-52 0 q3.5 -5 7 0 t15 0 t15 0 t15 0 t15 0 t15 0 t15 0 t9 0" stroke-width="2"/><path d="M-36 7 q7 -4 14 0 t14 0 M10 8 q7 -4 14 0 t14 0" stroke-width="1.3"/></g>`; },
  arms: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${[[-26, 1, 34], [-6, -1, 50], [16, 1, 40]].map(([a, k, h]) => `<path d="M${a - 5} 0 C${a - 8 * k} ${-h * 0.5} ${a + 16 * k} ${-h * 0.6} ${a + 7 * k} ${-h} C${a + 3 * k} ${-h - 9} ${a - 10 * k} ${-h - 6} ${a - 6 * k} ${-h + 4} C${a + 1 * k} ${-h + 1} ${a + 2 * k} ${-h + 5} ${a} ${-h + 10} C${a + 8 * k} ${-h * 0.55} ${a - 2 * k} ${-h * 0.4} ${a + 6} 0 Z" fill="${c.dark}"/><path d="M${a + 2 * k} ${-h * 0.3} h2 M${a + 5 * k} ${-h * 0.5} h2 M${a + 8 * k} ${-h * 0.68} h2" stroke="${c.pale}" stroke-width="3"/>`).join('')}<path d="M-46 2 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0" stroke-width="1.6"/></g>`,
  whirl: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s} ${n1(s * 0.5)})"><path d="M0 0 C6 -4 10 4 2 10 C-10 16 -20 2 -12 -10 C-2 -24 24 -18 26 2 C28 24 -4 34 -24 22 C-44 8 -38 -26 -10 -34 C22 -42 46 -20 44 8" stroke-width="2.6"/></g>`,
  hook: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-46 M-13 -40 H13" stroke-width="3.4"/><path d="M-10 -40 v10 q0 8 -6 7 q-5 -1 -3 -6 M10 -40 v14 q0 9 7 8 q5 -1 3 -7" stroke-width="2.2"/><path d="M-12 1 q6 -5 12 0 t12 0" stroke-width="1.6"/></g>`,
  bone: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-24 0 Q0 -7 22 -2 M-16 -1 l-3 -10 M-16 -1 l1 9 M-8 -3 l-2 -12 M-8 -3 l2 11 M0 -4 l0 -12 M0 -4 l3 10 M8 -4 l1 -9 M8 -4 l3 8 M-24 0 l-8 -7 M-24 0 l-8 6" stroke-width="1.8"/><path d="M20 -8 Q34 -6 35 0 Q30 6 20 5 Z" stroke-width="1.8"/><circle cx="27" cy="-2" r="1.6"/></g>`,
  // the flesh
  mouth: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 -8 Q0 -32 30 -8 Q0 14 -30 -8 Z" fill="${c.dark}" stroke-width="3.4"/><path d="M-20 -13 l4 8 l4 -11 l4 10 l5 -12 l4 11 l5 -11 l4 9 l5 -7 M-16 -2 l4 -6 l5 8 l5 -8 l5 8 l5 -8 l4 6" stroke="${c.pale}" stroke-width="1.7"/><path d="M-36 -9 q-5 -1 -8 -5 M36 -9 q5 -1 8 -5 M-34 -3 q-5 3 -9 3 M34 -3 q5 3 9 3" stroke-width="1.3"/></g>`,
  eye: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-17 -7 Q0 -22 17 -7 Q0 5 -17 -7 Z" fill="${c.pale}" stroke-width="2.2"/><circle cx="0" cy="-8" r="5" fill="${c.dark}"/><path d="M-19 -11 q-3 -3 -4 -7 M-9 -17 q-2 -4 -1 -7 M3 -19 q1 -4 3 -6 M14 -14 q3 -3 6 -5" stroke-width="1.3"/></g>`,
  hand: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0 L-5 -17 L-13 -26 Q-15 -30 -11 -30 L-5 -24 L-7 -39 Q-6 -43 -3 -40 L-1 -27 L1 -43 Q3 -46 5 -42 L4 -27 L8 -39 Q11 -41 11 -37 L8 -23 L13 -29 Q17 -29 15 -25 L7 -13 L7 0 Z" fill="${c.pale}" stroke-width="1.7"/><path d="M-15 1 Q-6 -5 0 0 T16 1" stroke-width="2"/></g>`,
  vine: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0 Q-2 -18 -4 -30 Q-14 -38 -20 -34 M-3 -24 Q8 -34 6 -48 M2 -34 Q14 -38 20 -32 M4 -1 Q3 -16 0 -28" stroke-width="3"/><circle cx="-20" cy="-26" r="6" fill="${c.pale}" stroke-width="1.5"/><circle cx="20" cy="-24" r="6" fill="${c.pale}" stroke-width="1.5"/><circle cx="7" cy="-40" r="5.5" fill="${c.pale}" stroke-width="1.5"/><path d="M-22 -27 h1 M-19 -27 h1 M-21 -23 h3 M18 -25 h1 M21 -25 h1 M19 -21 h3 M5 -41 h1 M8 -41 h1 M6 -37 h2" stroke-width="1.6"/></g>`,
  rib: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-24 0 Q-34 -26 -14 -36 M-12 0 Q-22 -30 -2 -42 M0 0 Q-10 -32 12 -43 M12 0 Q4 -28 24 -37 M24 0 Q18 -20 33 -28" stroke-width="3"/><path d="M-30 1 Q0 -7 32 1" stroke-width="2"/></g>`,
  // the church
  chapel: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0 V-17 L-10 -28 H12 L20 -17 V0 Z" fill="${c.pale}"/><path d="M-22 -17 L-10 -28 H12 L20 -17 Z" fill="${c.dark}"/><path d="M-26 0 V-34 L-19 -54 L-12 -34 V0 Z" fill="${c.pale}"/><path d="M-26 -34 L-19 -54 L-12 -34 Z" fill="${c.dark}"/><path d="M-19 -54 V-68 M-23 -58 H-15" stroke-width="1.8"/><path d="M-21 -4 V-12 Q-19 -16 -17 -12 V-4 Z M0 0 V-9 Q4 -14 8 -9 V0 Z" fill="${c.dark}" stroke-width="1"/></g>`,
  cross: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-34 M-9 -11 H9" stroke-width="3.6" stroke="${c.dark}"/><path d="M-12 1 Q0 -6 12 1" stroke-width="1.6"/></g>`,
  tower: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 0 L-8 -38 H-12 V-48 H-7 V-44 H-2.5 V-48 H2.5 V-44 H7 V-48 H12 V-38 H8 L10 0 Z" fill="${c.pale}"/><path d="M0 -48 V-66 L15 -61 L0 -56" fill="${c.red}" stroke-width="1.6"/><path d="M-2 -22 v-7 h4 v7 Z M-3 0 v-9 q3 -5 6 0 v9 Z" fill="${c.dark}" stroke-width="1"/></g>`,
  yard: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 0 L-18 -13 H28 L18 0 Z M-26 -4 H21 M-22 -9 H25 M-12 0 L-1 -13 M4 0 L13 -13" stroke-width="1.2"/></g>`,
  bell: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-17 0 L-13 -36 H13 L17 0 M-17 -37 H17" stroke-width="3"/><path d="M0 -35 c-7 0 -8 8 -8 14 l-4 7 h24 l-4 -7 c0 -6 -1 -14 -8 -14 Z" fill="${c.gold}" stroke-width="1.6"/><circle cx="0" cy="-11" r="2.4" fill="${c.dark}"/></g>`,
  // the burnt land of the Rival
  hole: (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-28 2 Q-14 -18 0 -16 Q16 -18 28 2" fill="${c.pale}"/><ellipse cx="0" cy="-10" rx="11" ry="5.5" fill="${c.dark}"/><path d="M-20 0 l3 -6 M20 0 l-3 -6 M10 1 l-1 -4" stroke-width="1.2"/></g>`,
  gibbet: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-44 H20 M0 -32 L11 -44" stroke-width="3"/><path d="M18 -44 v8" stroke-width="1.4"/><circle cx="18" cy="-31" r="4" stroke-width="1.6"/></g>`,
  stake: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0 L-7 -28 M1 0 V-36 M10 0 L9 -26" stroke-width="2.6"/><circle cx="1" cy="-38" r="5" fill="none"/><path d="M-1 -39 h1 M3 -39 h1" stroke-width="2"/></g>`,
  hill: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-24 0 Q-8 -26 2 -20 Q14 -14 24 0"/><path d="M4 -16 l5 11 M10 -12 l4 8" stroke-width="1"/></g>`,
  dead: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 L-1 -16 L-9 -27 M-1 -16 L5 -30 M-5 -22 L-5 -31 M0 -10 L9 -19 M5 -15 L13 -16" stroke-width="2.2"/></g>`,
};

// a great one's land: the sheet (light, middle, dark rim), the ink, the colours of its things, and what is sown: kind, how many, from y to y, sizes, room round each
const LANDS = {
  motherHooks: {
    sheet: ['#a9b3aa', '#7d918f', '#2d4149'], ink: '#1b2f37', c: { pale: '#b9b698', dark: '#22363e', red: '#6a2018', gold: '#8a6a38' },
    sow: [['wreck', 3, 372, 660, 0.95, 1.25, 120], ['wreck', 1, 95, 130, 0.8, 0.9, 90], ['arms', 3, 90, 680, 0.8, 1.1, 120], ['whirl', 3, 370, 660, 0.8, 1.2, 100], ['hook', 5, 110, 670, 0.8, 1.05, 80], ['bone', 5, 340, 680, 0.8, 1.1, 70], ['wave', 60, 40, 690, 0.7, 1.1, 34]],
    // the road runs on a spit of sand; round it the lines of the tide
    ground: (road, L) => { const p = `M70 330 L${road[0]} ` + road.slice(1).map(q => `C${q}`).join(' ') + ` L${L}`, w = (k, col, o = 1) => `<path d="${p}" stroke="${col}" stroke-width="${k}" opacity="${o}" stroke-linejoin="round"/>`;
      return w(196, '#1b2f37', 0.16) + w(193, '#83958f') + w(168, '#1b2f37', 0.26) + w(165, '#879891') + w(142, '#1b2f37', 0.45) + w(139, '#8d9c94') + w(116, '#2a2a20', 0.8) + w(112, '#c3b48a'); },
  },
  choirColossus: {
    sheet: ['#c9a084', '#a06c58', '#38130f'], ink: '#45130f', c: { pale: '#d2ae92', dark: '#3a0e0c', red: '#7a1c16', gold: '#8a6a38' },
    sow: [['mouth', 6, 80, 690, 0.8, 1.25, 105], ['vine', 7, 90, 690, 0.9, 1.2, 84], ['rib', 4, 340, 690, 0.8, 1.15, 96], ['eye', 8, 60, 690, 0.65, 1, 66], ['hand', 14, 90, 690, 0.65, 0.95, 48]],
    // veins under the skin
    ground: (road, L, x0, x1, rnd) => { let s = ''; const grow = (x, y, a, l, w) => { if (w < 0.9) return; let p = `M${n1(x)} ${n1(y)}`; for (let i = 0; i < l; i++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 17; y += Math.sin(a) * 17; p += ` L${n1(x)} ${n1(y)}`; if (rnd() < 0.24) grow(x, y, a + (rnd() < 0.5 ? 0.8 : -0.8), Math.ceil(l * 0.6), w * 0.62); } s += `<path d="${p}" stroke="#5a1713" stroke-width="${n1(w)}" opacity=".5"/><path d="${p}" stroke="#d79a80" stroke-width="${n1(w * 0.3)}" opacity=".55" transform="translate(-1 -1)"/>`; };
      for (const [x, y, a] of [[x0 + 20, 690, -1.1], [x1 - 60, 692, -1.9], [(x0 + x1) / 2 + 10, 694, -1.5], [x1 - 14, 350, 2.8], [x0 + 12, 400, 0.3], [(x0 + x1) / 2 + 40, 10, 1.7], [x1 - 40, 12, 2.0]]) grow(x, y, a, 13, 6.5); return s; },
  },
  bellAbbot: {
    sheet: ['#e6d6a6', '#cfb87e', '#5e4120'], ink: '#4a3013', c: { pale: '#ecdfb8', dark: '#3e2712', red: '#8a1c16', gold: '#b98a34' },
    sow: [['chapel', 7, 70, 690, 0.8, 1.15, 88], ['tower', 6, 80, 690, 0.8, 1.1, 80], ['bell', 4, 340, 690, 0.8, 1.05, 90], ['cross', 13, 70, 690, 0.7, 1, 52], ['yard', 11, 340, 690, 0.8, 1.2, 62]],
    // the page is ruled and framed in gold, and light falls from the great one's house
    ground: (road, l, x0, x1, rnd, m, L, R) => { let s = ''; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = i % 2 ? 330 : 190; s += `<path d="M${n1(m[0] + Math.cos(a) * 74)} ${n1(m[1] - 60 + Math.sin(a) * 74)} L${n1(m[0] + Math.cos(a) * r)} ${n1(m[1] - 60 + Math.sin(a) * r)}" stroke="#b98a34" stroke-width="${i % 2 ? 1.6 : 3}" opacity=".5"/>`; }
      const Y = Array.from({ length: 28 }, (_, i) => i / 27), f = (k, w, c) => { const y = (t) => 24 + k + t * (654 - 2 * k); return `<path d="M${Y.map(t => `${n1(L(y(t)) + 26 + k)} ${n1(y(t))}`).join(' L')} L${Y.map(t => `${n1(R(y(1 - t)) - 24 - k)} ${n1(y(1 - t))}`).join(' L')} Z" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`; }; s += f(0, 5, '#a87c2c') + f(8, 1.6, '#4a3013');
      for (const [x, y, k, q] of [[L(24) + 26, 24, 1, 1], [R(24) - 24, 24, -1, 1], [L(678) + 26, 678, 1, -1], [R(678) - 24, 678, -1, -1]]) s += `<g transform="translate(${x} ${y}) scale(${k} ${q})"><path d="M-7 -7 H34 Q30 10 14 12 Q12 30 -7 34 Z" fill="#8a1c16" stroke="#a87c2c" stroke-width="3"/><path d="M4 4 V20 M0 14 H9" stroke="#e6d6a6" stroke-width="2.4"/></g>`; return s; },
  },
  rivalParasite: {
    sheet: ['#c0a47c', '#96754f', '#2c1a10'], ink: '#33200f', c: { pale: '#b99c70', dark: '#23140a', red: '#6a2018', gold: '#8a6a38' },
    sow: [['hole', 11, 80, 690, 0.8, 1.35, 84], ['gibbet', 5, 90, 690, 0.8, 1.05, 90], ['stake', 6, 90, 690, 0.8, 1.1, 74], ['dead', 12, 80, 690, 0.8, 1.2, 52], ['hill', 10, 340, 690, 0.9, 1.4, 70]],
    ground: (road, L, x0, x1, rnd) => { let s = ''; for (let i = 0; i < 9; i++) { let x = x0 + rnd() * (x1 - x0), y = 350 + rnd() * 330, p = `M${n1(x)} ${n1(y)}`; for (let k = 0; k < 7; k++) { x += 12 + rnd() * 16; y += (rnd() - 0.5) * 34; p += ` L${n1(x)} ${n1(y)}`; } s += `<path d="${p}" stroke="#23140a" stroke-width="2" opacity=".5"/>`; } return s; },
  },
};
// the landmark that says who lives there. x, y: its foot
const HOME = {
  // the ship they hung her from, and her sign over it
  motherHooks: (x, y) => { const hull = 'M-50 14 Q-48 -34 -60 -54 L52 -46 Q46 -8 26 14 Z', at = `translate(${x} ${y}) scale(0.8)`; return `<path d="M${x - 58} ${y - 40} Q${x - 68} ${y + 30} ${x - 36} ${y + 42} Q${x + 20} ${y + 44} ${x + 44} ${y + 8} Q${x + 52} ${y - 14} ${x + 40} ${y - 44} Z" fill="#84968f" stroke="none"/><path d="M${x - 55} ${y - 6} Q${x - 62} ${y + 32} ${x - 36} ${y + 42} Q${x + 20} ${y + 44} ${x + 44} ${y + 8} Q${x + 47} ${y} ${x + 47} ${y - 8}" stroke-width="2"/>
    <g transform="${at}"><clipPath id="wl"><path d="M-110 -150 H110 V0 q-9 -7 -17 0 t-17 0 t-17 0 t-17 0 t-17 0 t-17 0 t-17 0 t-17 0 t-17 0 t-17 0 t-17 0 t-17 0 t-16 0 Z"/></clipPath><g transform="rotate(-6)" opacity=".22"><path d="${hull}" fill="#22363e" stroke="none"/></g>
    <g clip-path="url(#wl)"><g transform="rotate(-6)"><path d="M-14 -50 L-18 -118 M26 -48 L30 -94 M-46 -104 L12 -110 M10 -84 L48 -88" stroke-width="4"/><path d="M-42 -102 Q-36 -82 -42 -64 L-32 -72 L-26 -62 L-18 -74 L-8 -64 L2 -76 L8 -68 Q6 -88 8 -108 Z" fill="#b9b698" stroke-width="1.8"/><circle cx="-17" cy="-88" r="15" stroke-width="3.4" stroke="#6a2018"/><path d="M-17 -102 V-88 q0 8 7 8 q7 0 6 -9" stroke-width="3" stroke="#6a2018"/>
    <path d="${hull}" fill="#22363e" stroke-width="2.4"/><path d="M-55 -43 L49 -35 M-52 -31 L46 -24 M-50 -19 L40 -13" stroke="#8d9c94" stroke-width="1.4"/><path d="M40 -86 v22 q0 9 -7 8 q-5 -1 -3 -7" stroke-width="2.4"/></g></g>
    <path d="M-68 0 q4 -7 8 0 t17 0 t17 0 t17 0 t17 0 t17 0 t17 0 t12 0" stroke-width="2.4"/><path d="M-44 11 q8 -6 16 0 t16 0 M4 13 q8 -6 16 0 t16 0 M-20 22 q8 -6 16 0 t16 0" stroke-width="1.6"/></g>`; },
  // the abbey: its door is a mouth, and he looks out of every window
  choirColossus: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-64 0 V-52 L-46 -76 L-28 -60 V-96 L-16 -122 L-2 -96 V-70 L22 -88 L44 -62 V-40 L62 -30 V0 Z" fill="#b5836c" stroke-width="2.6"/><path d="M-64 0 Q-74 -26 -58 -40 Q-52 -20 -44 0 M62 0 Q76 -22 58 -36 Q48 -18 46 0 M-28 -70 Q-10 -56 -2 -78" fill="#7a2a20" stroke-width="2"/>
    <path d="M-34 0 Q-38 -46 0 -48 Q38 -46 34 0 Z" fill="#2a0806" stroke-width="3.4"/><path d="M-32 -20 l9 7 l1 -17 l9 11 l6 -15 l7 14 l7 -14 l6 15 l9 -11 l1 17 l9 -7 M-30 -1 l6 -13 l8 12 l8 -13 l8 13 l8 -13 l8 13 l8 -12 l6 13" stroke="#e0c8a4" stroke-width="2"/>
    <path d="M-22 -92 q6 -7 12 0 q-6 7 -12 0 Z M-54 -52 q6 -7 12 0 q-6 7 -12 0 Z M20 -68 q6 -7 12 0 q-6 7 -12 0 Z" fill="#e0c8a4" stroke-width="1.6"/><circle cx="-16" cy="-92" r="2.4" fill="#2a0806"/><circle cx="-48" cy="-52" r="2.4" fill="#2a0806"/><circle cx="26" cy="-68" r="2.4" fill="#2a0806"/></g>`,
  // the cathedral of the false god: the bell in its tower, the cross turned over
  bellAbbot: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-62 0 V-54 L-52 -84 L-42 -54 V0 Z M62 0 V-54 L52 -84 L42 -54 V0 Z" fill="#ecdfb8" stroke-width="2.2"/><path d="M-62 -54 L-52 -84 L-42 -54 Z M62 -54 L52 -84 L42 -54 Z" fill="#8a1c16" stroke-width="2.2"/><path d="M-42 0 V-44 H-27 V-92 H27 V-44 H42 V0 Z" fill="#ecdfb8" stroke-width="2.4"/><path d="M-32 -92 L0 -126 L32 -92 Z" fill="#b98a34" stroke-width="2.4"/>
    <path d="M0 -89 c-11 0 -13 11 -13 21 l-6 9 h38 l-6 -9 c0 -10 -2 -21 -13 -21 Z" fill="#b98a34" stroke-width="2"/><circle cx="0" cy="-55" r="3.6" fill="#3e2712"/><path d="M0 -44 V-20 M-6 -27 H6" stroke="#8a1c16" stroke-width="3.6"/><path d="M-9 0 V-10 Q0 -20 9 -10 V0 Z M-34 -8 V-24 Q-31 -30 -28 -24 V-8 Z M34 -8 V-24 Q31 -30 28 -24 V-8 Z M-54 -12 V-30 Q-52 -35 -50 -30 V-12 Z M54 -12 V-30 Q52 -35 50 -30 V-12 Z" fill="#3e2712" stroke-width="1.2"/></g>`,
  // holes in the ground, and what comes out of them
  rivalParasite: (x, y) => { const w = `M${x - 33} ${y - 14} C${x - 40} ${y - 66} ${x - 4} ${y - 58} ${x - 12} ${y - 92} M${x + 29} ${y - 18} C${x + 48} ${y - 58} ${x + 12} ${y - 70} ${x + 26} ${y - 106}`;
    return `<path d="M${x - 60} ${y} Q${x - 34} ${y - 34} ${x - 6} ${y} M${x} ${y + 2} Q${x + 28} ${y - 44} ${x + 58} ${y + 2}" fill="#b99c70" stroke-width="2.2"/><ellipse cx="${x - 33}" cy="${y - 13}" rx="11" ry="6" fill="#23140a"/><ellipse cx="${x + 29}" cy="${y - 17}" rx="13" ry="7" fill="#23140a"/><path d="${w}" stroke-width="9"/><path d="${w}" stroke="#b99c70" stroke-width="5" stroke-dasharray="3 3"/>`; },
};

// where one land ends and the next begins: straight down past the great ones, then wider round the land the body is in, for its jobs lie there
const TOP = [540, 940], LOW = [[552, 960], [448, 984], [452, 836]];
export function seamAt(i, y, step) { const t = Math.min(1, Math.max(0, (y - 325) / 80)); return TOP[i] + (LOW[step][i] - TOP[i]) * t * t * (3 - 2 * t); }
const made = {};
// the whole sheet as one picture, made once per decree (the browser keeps it as a flat image). M: the map's own measures (js/ui/worldmap.js)
export function land(decree, step, { W, H, LAIR, ROAD, MARK, WALK }) {
  const key = decree.id + step; if (made[key]) return made[key];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, road = WALK.flat();
  const free = (x, y, r) => !(x < 370 && y < 150) && !(y > 334 && y < 442) // (the lands' names are written there)
     && !road.some(p => Math.hypot(p[0] - x, p[1] - y + 14) < 44 + r) && !LAIR.some(l => Math.hypot(l[0] - x, l[1] + 10 - y) < 104 + r) && !MARK.some(m => Math.abs(m[0] - x) < 78 + r && y > m[1] - 140 && y < m[1] + 40) && Math.hypot(x - 100, y - 290) > 96 + r && Math.hypot(x - (step ? 111 : W - 111), y - 604) > 72 + r; // (home, and the compass)
  // the torn line between two lands, from the top to the bottom
  const cuts = 28, seam = TOP.map((_, i) => Array.from({ length: cuts + 1 }, (_, k) => { const y = k * H / cuts; return [Math.round(seamAt(i, y, step) + 6 * Math.sin(k * 0.85 + i * 2) + (rnd() - 0.5) * 7), Math.round(y)]; }));
  const line = (P) => P.map(p => p.join(' ')).join(' L');
  const outer = ['M10 14 L180 8 L420 15 L700 7 L980 14 L1210 7 L1351 13 L1347 190 L1354 360 L1346 540 L1352 690 L1130 694 L860 687 L560 694 L300 688 L9 693 L14 500 L6 330 L13 160 Z'][0];
  const shapes = [`M0 0 L${line(seam[0])} L0 ${H} Z`, `M${line(seam[0])} L${line([...seam[1]].reverse())} Z`, `M${line(seam[1])} L${W} ${H} L${W} 0 Z`], edges = [0, ...TOP, W];
  const one = (great, i) => {
    const L = (y) => (i ? seamAt(i - 1, y, step) : 0), R = (y) => (i < 2 ? seamAt(i, y, step) : W); // its left and right side at a height
    const Z = LANDS[great.boss] || LANDS.rivalParasite, x0 = edges[i], x1 = edges[i + 1], put = [];
    for (const [kind, n, y0, y1, s0, s1, gap] of Z.sow) for (let k = 0, c = 0; c < n && k < 300; k++) {
      const y = Math.round(y0 + rnd() * (y1 - y0)), a = Math.max(L(y), L(y - 60)) + 44, b = Math.min(R(y), R(y - 60)) - 44, x = Math.round(a + rnd() * (b - a));
      if (!free(x, y, kind === 'wave' ? 22 : 10) || put.some(p => Math.hypot(p.x - x, (p.y - y) * 1.3) < Math.min(gap, p.gap) * 0.5 + gap * 0.5)) continue;
      put.push({ x, y, kind, gap, s: +(s0 + rnd() * (s1 - s0)).toFixed(2) }); c++;
    }
    const ink = put.sort((a, b) => a.y - b.y).map(p => G[p.kind](p.x, p.y, p.s, Z.c)).join(''), [a, b, c] = Z.sheet, cx = (x0 + x1) / 2;
    return `<radialGradient id="p${i}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="270" r="470" gradientTransform="translate(${cx} 0) scale(${((x1 - x0) / 620).toFixed(2)} 1) translate(${-cx} 0)"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient><clipPath id="c${i}"><path d="${shapes[i]}"/></clipPath>
      <path d="${shapes[i]}" fill="#0c0705" opacity=".55" transform="translate(${i ? -5 : 5} 3)"/><g clip-path="url(#c${i})"><rect width="${W}" height="${H}" fill="url(#p${i})"/>
      <g fill="none" stroke-linecap="round" filter="url(#wob)">${Z.ground(ROAD[i], LAIR[i], x0, x1, rnd, MARK[i], L, R)}</g>
      <g filter="url(#wob)" fill="none" stroke="${Z.ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g opacity=".72">${ink}</g><g transform="translate(${MARK[i][0]} ${MARK[i][1]}) scale(${MARK[i][2]}) translate(${-MARK[i][0]} ${-MARK[i][1]})">${HOME[great.boss]?.(...MARK[i]) || ''}</g></g></g>`;
  };
  // sewn with a thin dark thread, drawn like everything else
  const sewn = seam.map((P, i) => { let s = `<path d="M${line(P)}" stroke-width="2.4"/>`; for (let y = 16; y < H - 10; y += 19) { const k = Math.min(P.length - 2, Math.floor(y / H * cuts)), t = y / H * cuts - k, x = P[k][0] + (P[k + 1][0] - P[k][0]) * t, a = 7 + rnd() * 2, r = 3 + rnd() * 2; s += `<path d="M${n1(x - a)} ${n1(y - r)} L${n1(x + a)} ${n1(y + r)}" stroke-width="2"/>`; } return s; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>
    <filter id="st" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 .14  0 0 0 0 .08  0 0 0 0 .05  1.7 0 0 0 -.66"/></filter>
    <filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .13  0 0 0 0 .08  0 0 0 .5 -.16"/></filter>
    <filter id="wob" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
    <filter id="torn"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="2"/><feDisplacementMap in="SourceGraphic" scale="13"/></filter>
    <clipPath id="cp"><path d="${outer}"/></clipPath></defs>
    <path d="${outer}" fill="#1d120a" filter="url(#torn)"/><g clip-path="url(#cp)">${decree.steps.slice(0, 3).map(one).join('')}
    <rect width="${W}" height="${H}" filter="url(#st)" opacity=".6"/><rect width="${W}" height="${H}" filter="url(#gr)" opacity=".5"/><g fill="none" stroke="#24150c" stroke-linecap="round" opacity=".85" filter="url(#wob)">${sewn}</g>
    <path d="M8 352 H1352" stroke="#3a2815" stroke-width="2" opacity=".2"/><path d="M8 354 H1352" stroke="#f0e2b8" stroke-width="1.5" opacity=".2"/></g></svg>`;
  return made[key] = `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
}
