// PARAXITICAL — gesture geometry: which spell a drawn stroke is (classifyStroke), and the line tests the spells use.
import { clamp } from './parts.js';
// ---------- gesture classification ----------
// measure a stroke once: the numbers both the strict and the forgiving reads use
function measure(pts) {
  const rs = [pts[0]];
  let acc = 0, len = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    acc += d; len += d;
    if (acc >= 10) { rs.push(pts[i]); acc = 0; }
  }
  if (rs.length < 3) return null;
  const a = pts[0], b = pts[pts.length - 1];
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  let turn = 0, wig = 0;
  for (let i = 2; i < rs.length; i++) {
    const a1 = Math.atan2(rs[i - 1].y - rs[i - 2].y, rs[i - 1].x - rs[i - 2].x);
    const a2 = Math.atan2(rs[i].y - rs[i - 1].y, rs[i].x - rs[i - 1].x);
    let d = a2 - a1;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    turn += d; wig += Math.abs(d);
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, cx = 0, cy = 0;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); cx += p.x; cy += p.y; }
  cx /= pts.length; cy /= pts.length;
  // sideways reversals, for the zigzag
  let rev = 0, lastS = 0, run = 0;
  for (let i = 1; i < rs.length; i++) {
    const dx = rs[i].x - rs[i - 1].x; const s = Math.abs(dx) < 2 ? 0 : Math.sign(dx);
    if (!s) continue;
    if (s !== lastS) { if (lastS && run > 30) rev++; lastS = s; run = 0; }
    run += Math.abs(dx);
  }
  if (run <= 30) rev = Math.max(0, rev - 1);
  return { a, b, len, chord, dur: b.t - a.t, straight: chord / (len || 1), absTurn: Math.abs(turn) * 180 / Math.PI,
    diag: Math.hypot(maxX - minX, maxY - minY), wiggle: 1 - Math.abs(turn) / (wig || 1), cx, cy, bx: (minX + maxX) / 2, by: (minY + maxY) / 2, rev };
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
function line(m) {
  const dy = m.b.y - m.a.y, dx = m.b.x - m.a.x;
  if (dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.6) return { type: 'swipeDown', a: m.a, b: m.b };
  if (dy < 0 && Math.abs(dy) > Math.abs(dx) * 1.6) return { type: 'swipeUp', a: m.a, b: m.b };
  return { type: 'slash', a: m.a, b: m.b, down: dy > 0 && Math.abs(dy) > Math.abs(dx) };
}
// the clean read: a shape drawn the way the lessons teach it
function strict(m) {
  if (m.absTurn >= 560 && m.diag > 50) return { type: 'spiral', cx: m.cx, cy: m.cy };
  if (m.absTurn >= 250 && m.chord < m.diag * 0.55 && m.diag > 55) return { type: 'circle', cx: m.bx, cy: m.by };
  if (m.rev >= 2 && m.straight < 0.6 && m.diag > 70 && m.absTurn < 250) return { type: 'zigzag', cx: m.bx, cy: m.by };
  if (m.straight > 0.82 && m.chord > 80 && m.dur < 520) return line(m);
  return null;
}
// the forgiving read ("autocorrect"): when the clean read fails, or names a gift the player can't cast,
// take the closest shape the player CAN cast. Quiet on purpose: the cast looks exactly like a clean one.
function forgiving(m, can) {
  const opts = [];
  if (m.diag > 40) {
    const closed = 1 - clamp01(m.chord / (m.diag || 1));
    opts.push(['spiral', clamp01((m.absTurn - 380) / 120) * 0.6 + closed * 0.4, () => ({ type: 'spiral', cx: m.cx, cy: m.cy })]);
    opts.push(['circle', (clamp01((m.absTurn - 150) / 120) * 0.65 + closed * 0.35) * (m.absTurn > 450 ? 0.8 : 1), () => ({ type: 'circle', cx: m.bx, cy: m.by })]);
  }
  if (m.diag > 50 && m.absTurn < 400) opts.push(['zigzag', (clamp01(m.rev / 2) * 0.7 + clamp01((0.8 - m.straight) / 0.4) * 0.3) * clamp01(m.wiggle * 1.6), () => ({ type: 'zigzag', cx: m.bx, cy: m.by })]);
  if (m.chord > 60 && m.dur < 900) {
    const l = line(m);
    opts.push([l.type, clamp01((m.straight - 0.55) / 0.3) * 0.8 + clamp01((m.chord - 50) / 60) * 0.2, () => l]);
    // a sloppy slant counts as a swipe if that's the only straight gift the player has
    const dy = m.b.y - m.a.y, dx = m.b.x - m.a.x;
    if (l.type === 'slash' && Math.abs(dy) > Math.abs(dx) * 0.8) {
      const t = dy > 0 ? 'swipeDown' : 'swipeUp';
      opts.push([t, clamp01((m.straight - 0.55) / 0.3) * 0.7, () => ({ type: t, a: m.a, b: m.b })]);
    }
  }
  let best = null, bs = 0.5; // below half a match it's a scribble, not a spell
  for (const [t, sc, mk] of opts) if ((!can || can(t)) && sc > bs) { bs = sc; best = mk; }
  return best ? best() : null;
}
// can(type) says whether the player has a gift for that shape; leave it out for the clean read only
export function classifyStroke(pts, can) {
  const m = measure(pts);
  if (!m) return null;
  const g = strict(m);
  if (g && (!can || can(g.type))) return g;
  if (!can) return g;
  return forgiving(m, can) || g;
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
