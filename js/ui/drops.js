// PARAXITICAL — drops of essence that burst out of one thing on the screen and are sucked into another (a won bet: js/ui/results.js).
// Omer, December 30: they look like the essence sign on the board, and not a single one may just vanish: every drop goes in. So a drop is only ever taken away at the moment it has arrived.
// All of them are drawn on one canvas from one baked picture, so many cost little.
const W = 14, H = 18, UP = 8, PAD = 6; // the sign's own size (.flame in css/base.css), how much larger it is baked, and the room around it for its glow
let art = null;
function drop() {
  if (art) return art;
  art = document.createElement('canvas'); art.width = (W + PAD * 2) * UP; art.height = (H + PAD * 2) * UP;
  const c = art.getContext('2d'), p = new Path2D('M7 0 C10 6 14 8 13 13 C12 17 9 18 7 18 C4 18 1 16 1 12 C1 9 4 7 5 3 C6 6 7 7 8 8 C8 5 7 3 7 0 Z'); // (the very shape of .flame)
  c.scale(UP, UP); c.translate(PAD, PAD);
  const glow = c.createRadialGradient(7, 11.5, 3, 7, 11.5, 12); glow.addColorStop(0, 'rgba(70, 215, 120, 0.42)'); glow.addColorStop(0.5, 'rgba(60, 205, 110, 0.14)'); glow.addColorStop(1, 'rgba(60, 205, 110, 0)'); c.fillStyle = glow; c.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);
  const body = c.createRadialGradient(7, 12.6, 0.4, 7, 11.6, 9.4); for (const [k, v] of [[0, '#c4ecce'], [0.16, '#b2e3bf'], [0.4, '#62cc86'], [0.68, '#2fa65a'], [1, '#157038']]) body.addColorStop(k, v);
  c.fillStyle = body; c.fill(p); // (soft, with no line around it and no shine: as the sign is)
  return art;
}
// from, to: elements. n: how many. size: the sign's zoom where they go in. onIn(k): one has arrived, k from 0 to 1. onAll: the last one has.
// Gives back hurry(), which sends all that are left in at once
export function suckDrops({ wrap, from, to, n, size = 2.3, spread = 1, onIn, onAll }) {
  const pic = drop(), cv = document.createElement('canvas'), c = cv.getContext('2d'), w = wrap.offsetWidth, h = wrap.offsetHeight, R = wrap.getBoundingClientRect(), z = R.width / w || 1, dpr = Math.min(2, (window.devicePixelRatio || 1) * z);
  cv.className = 'drops'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); wrap.append(cv);
  const mid = (e, low = 0.5) => { const o = wrap.getBoundingClientRect(), q = e.getBoundingClientRect(); return [(q.left + q.width / 2 - o.left) / z, (q.top + q.height * low - o.top) / z]; };
  const [x0, y0] = mid(from), M = 34, inX = (x) => Math.max(M, Math.min(w - M, x)), inY = (y) => Math.max(M, Math.min(h - M, y));
  // each flies out to a place of its own, always on the screen, floats there, and then goes in: the nearest first, the last ones from the far corners
  const D = Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + Math.random() * 0.5, d = (0.3 + 0.7 * Math.sqrt((i + 0.5) / n)) * spread; return { x: inX(x0 + Math.cos(a) * d * w * 0.46), y: inY(y0 + Math.sin(a) * d * h * 0.55 + 40), s: 0.62 + Math.random() * 0.5, f: Math.random() * 6.28, go: 780 + (i / n) * 1050 + Math.random() * 90, ms: 520 + Math.random() * 160, turn: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.6), out: 420 + Math.random() * 260 }; });
  let left = n, t = 0, last = performance.now(), fast = false;
  const where = (d, t, [tx, ty]) => { // where a drop is at a time, and how far in (0: not on its way yet)
    const k = Math.min(1, t / d.out), e = 1 - (1 - k) ** 3, bx = x0 + (d.x - x0) * e, by = y0 + (d.y - y0) * e + Math.sin(t / 260 + d.f) * 7 * k;
    if (t < d.go) return [bx, by, 0];
    const q = Math.min(1, (t - d.go) / d.ms), r = 1 - q ** 2.6, a = d.turn * Math.sin(q * Math.PI) * 0.8, dx = bx - tx, dy = by - ty; // drawn in faster and faster, on a bow
    return [tx + (dx * Math.cos(a) - dy * Math.sin(a)) * r, ty + (dx * Math.sin(a) + dy * Math.cos(a)) * r, q];
  };
  const one = (d, x, y, turn, long, s, alpha) => { const u = size * d.s * s; c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(turn); c.scale(u / Math.sqrt(long), u * long); c.drawImage(pic, -W / 2 - PAD, -H * 0.62 - PAD, W + PAD * 2, H + PAD * 2); c.restore(); };
  const frame = (now) => {
    if (!cv.isConnected) return;
    t += Math.min(50, now - last); last = now; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const T = mid(to, 0.62);
    for (const d of D) {
      if (d.in) continue;
      const [x, y, q] = where(d, t, T);
      if (q >= 1) { d.in = true; left--; onIn?.((n - left) / n); continue; }
      const [px, py] = where(d, t - 16, T), vx = x - px, vy = y - py, v = Math.hypot(vx, vy), going = q > 0 ? Math.min(1, q * 4) : 0;
      const turn = going ? Math.atan2(vx, -vy) + Math.PI : 0, lean = Math.atan2(Math.sin(turn), Math.cos(turn)) * going + Math.sin(t / 300 + d.f) * 0.12 * (1 - going), s = Math.min(1, 0.45 + t / 260) * (1 - 0.45 * q ** 4), long = 1 + Math.min(0.7, v / 34) * going; // the round end first, the tail behind
      if (going) for (let j = 3; j > 0; j--) { const [gx, gy] = where(d, t - j * 17, T); one(d, gx, gy, lean, long, s * (1 - j * 0.16), 0.32 - j * 0.08); }
      one(d, x, y, lean, long, s, 1);
    }
    if (left) requestAnimationFrame(frame); else { cv.remove(); onAll?.(); }
  };
  requestAnimationFrame(frame);
  return () => { if (fast) return; fast = true; const G = Math.max(t, 200); D.forEach((d, i) => { if (!d.in && d.go > t) { d.go = G + (i % 12) * 14; d.ms = 320; } }); };
}
