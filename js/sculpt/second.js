// PARAXITICAL — what moves by itself on a great one that has changed (tools/bosses/second.py, js/battle/phase2.js): the Prince's wings and
// tail, the butterfly's four wings and its belly, the Mother's risen hair.
// body.wing says what the wings do: null (by the pose), 'open' held wide, 'beat' in the air, 'fold' swept back for a dive or a sweep, 'limp' hanging.
// Only looks: nothing here hits anybody
// up: how high, back: how far swept to the rear, amp: the beat, w: how fast, tip: the outer half's own bend, lag: how far it trails
const WINGS = {
  demon: { rest: { up: 0.5, back: 0.5, amp: 0.05, w: 1.5, tip: -0.35 }, open: { up: 0.62, back: -0.1, amp: 0.04, w: 2.4, tip: 0.1 }, beat: { up: 0.35, back: 0.05, amp: 0.62, w: 9, tip: 0.05, lag: 0.45 }, fold: { up: 0.95, back: 0.75, amp: 0.03, w: 22, tip: 0.35 }, limp: { up: -0.55, back: 0.35, amp: 0, w: 1, tip: -0.4 } },
  larva: { rest: { up: 0.15, back: 0.1, amp: 0.34, w: 5.2, tip: 0 }, open: { up: 0.42, back: -0.1, amp: 0.05, w: 3, tip: 0 }, beat: { up: 0.15, back: 0.1, amp: 0.46, w: 6.4, tip: 0 }, fold: { up: 0.5, back: 0.85, amp: 0.05, w: 24, tip: 0 }, limp: { up: -0.42, back: 0.3, amp: 0.02, w: 1.2, tip: 0 } },
};
export function stirSecond(body, pv, how) {
  const an = body.animate.bind(body), S = WINGS[how], own = {}; for (const k in pv) own[k] = pv[k].rotation.clone();
  const s = { up: 0, back: 0, amp: 0, tip: 0 }, hair = Object.keys(pv).filter(k => k.startsWith('hair')); let t = Math.random() * 9, ph = 0, hit = 0, first = true;
  body.animate = (dt, st) => {
    an(dt, st); t += dt; const gone = st.mode === 'dead' || st.mode === 'down' || st.mode === 'stun', a = st.mode === 'attack' ? st.t || 0 : -1;
    if (S) {
      const q = S[gone || body.limp ? 'limp' : body.wing || (st.mode === 'cast' || a >= 0 && a < 0.5 ? 'open' : 'rest')], k = first ? 1 : 1 - Math.exp(-dt * (body.wing === 'fold' ? 14 : 7)); first = false;
      for (const n in s) s[n] += (q[n] - s[n]) * k; ph += dt * q.w; const b = Math.sin(ph) + 0.2 * Math.sin(ph * 2), l = Math.sin(ph - 1.1) * (q.lag || 0);
      for (const [n, d] of [['wingN', 1], ['wingF', -1]]) { const g = pv[n]; if (g?.parent) { g.rotation.z = -d * (s.up + s.amp * b); g.rotation.y = d * s.back; } }
      for (const [n, d] of [['tipN', 1], ['tipF', -1]]) { const g = pv[n]; if (g?.parent) { g.rotation.z = -d * (s.tip + l); g.rotation.y = d * s.back * 0.35; } }
      for (const [n, d] of [['lowN', 1], ['lowF', -1]]) { const g = pv[n]; if (g?.parent) { g.rotation.z = -d * (s.up * 0.55 - 0.1 + s.amp * 0.85 * Math.sin(ph - 0.75)); g.rotation.y = d * s.back * 0.9; } }
    }
    if (pv.tail) { const c = pv.tail; c.rotation.set(own.tail.x + (gone ? 0.35 : 0.12 * Math.sin(t * 1.3)) - (a >= 0 ? 0.25 : 0), own.tail.y + 0.32 * Math.sin(t * 1.7) * (gone ? 0.2 : 1), 0); }
    if (pv.belly) { const g = pv.belly; hit += ((a >= 0.4 && a < 0.8 || st.mode === 'cast' ? 1 : 0) - hit) * Math.min(1, dt * 8); g.rotation.set(own.belly.x + (gone || body.limp ? 0.2 : -0.12 * Math.sin(ph - 0.9)) - 0.35 * hit, 0.09 * Math.sin(t * 1.3), 0); const q = 1 + 0.035 * Math.sin(t * 2.6); g.scale.set(q, 1 + (1 - q) * 0.6, q); }
    hair.forEach((k, i) => { const g = pv[k]; if (!g.parent) return; const f = gone || body.limp ? 0.25 : 1; g.rotation.set(own[k].x + (0.13 * Math.sin(t * 1.25 + i * 1.9) + 0.05 * Math.sin(t * 2.7 + i)) * f, own[k].y + 0.12 * Math.sin(t * 0.9 + i * 2.6) * f, own[k].z + 0.13 * Math.sin(t * 1.05 + i * 1.3) * f); });
  };
}
