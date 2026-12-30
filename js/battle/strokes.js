// PARAXITICAL — gesture geometry: which spell a drawn stroke is (classifyStroke), and the line tests the spells use.
import { clamp } from './parts.js';
// ---------- gesture classification ----------
// "Autocorrect" (December 22): a stroke is judged by its overall shape, never by exact limits. The path is redrawn as
// evenly spaced points and smoothed, so a shaky hand, a slow or rushed stroke, a hook at the end or a small drawing do not
// matter; every shape then gets a score from 0 to 1 and the best one the player CAN cast wins.
// Quiet on purpose: a corrected cast looks exactly like a clean one.
const N = 40;
const clamp01 = (v) => clamp(v, 0, 1);
const ramp = (v, a, b) => clamp01((v - a) / (b - a)); // 0 at a, 1 at b (b may be the smaller one)
function even(pts, n) {
  let len = 0; const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  if (len < 1) return null;
  const out = []; let k = 1;
  for (let i = 0; i < n; i++) {
    const d = len * i / (n - 1);
    while (k < pts.length - 1 && at[k] < d) k++;
    const f = clamp01((d - at[k - 1]) / (at[k] - at[k - 1] || 1)), a = pts[k - 1], b = pts[k];
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  }
  return out;
}
const smooth = (p) => p.map((q, i) => { // the two ends stay where the hand put them
  if (!i || i === p.length - 1) return q;
  return { x: (p[i - 1].x + q.x * 2 + p[i + 1].x) / 4, y: (p[i - 1].y + q.y * 2 + p[i + 1].y) / 4 };
});
// how often the path turns back along one direction; a turn counts once it has come back a fifth of the drawing's size
function turnsBack(p, ux, uy, size) {
  let n = 0, dir = 0, ext = p[0].x * ux + p[0].y * uy;
  for (const q of p) {
    const v = q.x * ux + q.y * uy;
    if (!dir) { if (Math.abs(v - ext) > size * 0.2) { dir = Math.sign(v - ext); ext = v; } continue; }
    if ((v - ext) * dir > 0) ext = v;
    else if ((ext - v) * dir > size * 0.2) { n++; dir = -dir; ext = v; }
  }
  return n;
}
function measure(pts) {
  if (pts.length < 2) return null;
  let p = even(pts, N); if (!p) return null;
  p = smooth(smooth(smooth(p)));
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, cx = 0, cy = 0, len = 0, turn = 0, wig = 0, last = null;
  for (let i = 0; i < N; i++) {
    const q = p[i]; minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x); minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y); cx += q.x / N; cy += q.y / N;
    if (!i) continue;
    const dx = q.x - p[i - 1].x, dy = q.y - p[i - 1].y; len += Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx);
    if (last != null) { let d = a - last; if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; turn += d; wig += Math.abs(d); }
    last = a;
  }
  const a = pts[0], b = pts[pts.length - 1], chord = Math.hypot(b.x - a.x, b.y - a.y), diag = Math.hypot(maxX - minX, maxY - minY);
  // a V: two straight arms that meet at the lowest point. even: how alike the arms are; bow: how far they bend; open: the angle between
  // them; tall: how high the shorter one rises
  let li = 0; for (let i = 1; i < N; i++) if (p[i].y > p[li].y) li = i;
  const tip = p[li], A = p[0], B = p[N - 1], la = Math.hypot(tip.x - A.x, tip.y - A.y), lb = Math.hypot(tip.x - B.x, tip.y - B.y);
  const bend = (i, j) => { // how far the path strays from the straight line between two of its points, as a share of that line
    const q = p[i], r = p[j], l = Math.hypot(r.x - q.x, r.y - q.y) || 1; let far = 0;
    for (let k = i; k <= j; k++) far = Math.max(far, Math.abs((r.x - q.x) * (q.y - p[k].y) - (q.x - p[k].x) * (r.y - q.y)) / l);
    return far / l;
  };
  const vee = { tip, even: Math.min(la, lb) / (Math.max(la, lb) || 1), bow: li > 2 && li < N - 3 ? Math.max(bend(0, li), bend(li, N - 1)) : 1,
    open: Math.acos(clamp(((A.x - tip.x) * (B.x - tip.x) + (A.y - tip.y) * (B.y - tip.y)) / (la * lb || 1), -1, 1)) * 180 / Math.PI, tall: Math.min(tip.y - A.y, tip.y - B.y) / (diag || 1) };
  // the main line of the stroke (its longest axis): a hook at either end barely moves it
  let xx = 0, xy = 0, yy = 0; for (const q of p) { const x = q.x - cx, y = q.y - cy; xx += x * x; xy += x * y; yy += y * y; }
  const th = Math.atan2(2 * xy, xx - yy) / 2; let ax = Math.cos(th), ay = Math.sin(th);
  if ((b.x - a.x) * ax + (b.y - a.y) * ay < 0) { ax = -ax; ay = -ay; }
  const wide = Math.hypot(xx - yy, 2 * xy), spread = Math.sqrt(Math.max(0, xx + yy - wide) / (xx + yy + wide || 1)); // 0: a line, 1: round (a dead straight one can come out a hair below 0)
  let back = 0; for (let k = 0; k < 6; k++) back = Math.max(back, turnsBack(p, Math.cos(k * Math.PI / 6), Math.sin(k * Math.PI / 6), diag));
  return { a, b, len, chord, diag, ax, ay, spread, back, dur: b.t - a.t, straight: chord / (len || 1), turn: Math.abs(turn) * 180 / Math.PI, oneWay: Math.abs(turn) / (wig || 1),
    cx, cy, bx: (minX + maxX) / 2, by: (minY + maxY) / 2, vee };
}
// every shape's score for a measured stroke
function scores(m) {
  const S = {};
  // round shapes keep turning the same way; the number of turns tells a ring from a coil
  const round = ramp(m.oneWay, 0.35, 0.8) * ramp(m.spread, 0.12, 0.4) * ramp(m.straight, 0.85, 0.5);
  S.circle = round * ramp(m.turn, 110, 230) * (1 - 0.75 * ramp(m.turn, 430, 600));
  S.spiral = round * ramp(m.turn, 340, 540);
  // a zigzag turns back on itself, left then right, so the turns cancel out
  S.zigzag = (m.back >= 2 ? 1 : m.back === 1 ? 0.45 : 0) * ramp(m.oneWay, 0.88, 0.5) * ramp(m.straight, 0.9, 0.65) * ramp(m.spread, 0.1, 0.34);
  // straight strokes: which way the main line points
  const line = ramp(m.straight, 0.35, 0.72) * ramp(m.spread, 0.6, 0.25) * ramp(m.dur, 2600, 1500);
  const off = Math.atan2(Math.abs(m.ax), Math.abs(m.ay)) * 180 / Math.PI; // degrees away from straight up or down
  S[m.ay > 0 ? 'swipeDown' : 'swipeUp'] = line * ramp(off, 72, 40);
  S.slash = line * ramp(off, 12, 42);
  const v = m.vee;
  S.vee = 1.1 * ramp(v.even, 0.35, 0.6) * ramp(v.bow, 0.24, 0.12) * ramp(v.open, 14, 26) * ramp(v.open, 125, 100) * ramp(v.tall, 0.22, 0.4) * (m.back > 1 ? 0.3 : 1);
  return S;
}
// can(type) says whether the player has a gift for that shape (leave it out to read the shape alone);
// ready(type) whether that gift is off its cooldown: between two close readings, the one that can be cast now wins
export function classifyStroke(pts, can, ready) {
  const m = measure(pts);
  if (!m || m.diag < 34) return null; // a click or a twitch
  const S = scores(m); let best = null, bs = 0.16;
  for (const t in S) { if (can && !can(t)) continue; const v = S[t] * (ready && !ready(t) ? 0.8 : 1); if (v > bs) { bs = v; best = t; } }
  if (!best) return null;
  if (best === 'circle' || best === 'zigzag') return { type: best, cx: m.bx, cy: m.by };
  if (best === 'spiral') return { type: best, cx: m.cx, cy: m.cy };
  if (best === 'vee') return { type: best, cx: m.vee.tip.x, cy: m.vee.tip.y };
  return { type: best, a: m.a, b: m.b, ...(best === 'slash' ? { down: m.ay > 0 && Math.abs(m.ay) > Math.abs(m.ax) } : {}) };
}

// ---------- a lesson asks for one shape ----------
// A fight takes the closest gift the player has, because a stroke in a fight always means one of them. A lesson must not (December 30, Yuval:
// "anything you draw completes it"): here a stroke is read against every shape there is, and then it has to look like the one that was asked
// for. A shaky hand passes, another shape or a scribble doesn't. Measured on generated drawings, 400 of each kind.
export function drawnRight(pts, want) {
  const m = measure(pts); if (!m || m.diag < 34) return false;
  const S = scores(m); let best = null; for (const t in S) if (!best || S[t] > S[best]) best = t;
  if (!(S[want] >= 0.3) || best !== want && !(want === 'slash' && S.slash > S[best] * 0.85)) return false; // (a steep slash is still a slash)
  const p = smooth(even(pts, N)), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  if (want === 'circle') { // it closes (or runs a little over), and it has no corners: every point about as far out as the next
    const w = Math.max(...p.map(q => Math.abs(q.x - m.bx))), h = Math.max(...p.map(q => Math.abs(q.y - m.by))), r = p.map(q => Math.hypot((q.x - m.bx) / w, (q.y - m.by) / h)), mid = r.reduce((x, y) => x + y) / N;
    const near = Math.min(...p.slice(-10).map(q => far(q, p[0])), ...p.slice(0, 10).map(q => far(q, p[N - 1])));
    const way = (i, j) => Math.atan2(p[j].y - p[i].y, p[j].x - p[i].x); let sharp = 0; // three sharp corners or more: a box or a triangle
    for (let i = 3; i < N - 3; i++) { const d = way(i, i + 3) - way(i - 3, i); if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 1.15) { sharp++; i += 4; } }
    return sharp < 3 && near < m.diag * 0.3 && Math.min(w, h) / Math.max(w, h) > 0.35 && Math.sqrt(r.reduce((x, y) => x + (y - mid) ** 2, 0) / N) < 0.125;
  }
  if (want === 'spiral') { // out from the middle, or in to it, all the way
    const r = p.map(q => far(q, { x: m.cx, y: m.cy })); if (r[0] > r[N - 1]) r.reverse();
    const part = (a, b) => r.slice(a, b).reduce((x, y) => x + y) / (b - a), k = N / 4;
    return part(0, k) < part(2 * k, 3 * k) && part(3 * k, N) > 1.6 * part(0, k) && m.oneWay > 0.6;
  }
  if (want === 'zigzag') { // straight lines, and at every corner it turns sharply the other way
    const C = corners(p, m.diag * 0.13), turns = [];
    for (let i = 1; i < C.length - 1; i++) { const a = Math.atan2(C[i].y - C[i - 1].y, C[i].x - C[i - 1].x), b = Math.atan2(C[i + 1].y - C[i].y, C[i + 1].x - C[i].x); turns.push(Math.atan2(Math.sin(b - a), Math.cos(b - a))); }
    return turns.length > 1 && turns.every((t, i) => Math.abs(t) > 1.2 && (!i || t * turns[i - 1] < 0));
  }
  if (want === 'vee') return true; // (its score is already strict)
  return m.straight > 0.88; // one line
}
// the corners of a path: the ends, and wherever it strays farther than tol from the straight line between two corners
function corners(p, tol) {
  const a = p[0], b = p[p.length - 1], l = Math.hypot(b.x - a.x, b.y - a.y); let k = 0, d = tol;
  for (let i = 1; i < p.length - 1; i++) { const q = p[i], f = l < 1 ? Math.hypot(q.x - a.x, q.y - a.y) : distSeg(q, a, b); if (f > d) { d = f; k = i; } }
  return k ? [...corners(p.slice(0, k + 1), tol).slice(0, -1), ...corners(p.slice(k), tol)] : [a, b];
}

export function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l = dx * dx + dy * dy || 1;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}
export function segIntersect(p1, p2, p3, p4) {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (Math.abs(d) < 1e-6) return false;
  const u = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  const v = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}
