// a clock the recorder owns: after __V.on every timer, frame and CSS animation moves only when __V.step(ms) says so
(() => {
  const rp = performance.now.bind(performance), rd = Date.now.bind(Date), rst = setTimeout.bind(window), rct = clearTimeout.bind(window), rsi = setInterval.bind(window), rci = clearInterval.bind(window), rraf = requestAnimationFrame.bind(window);
  const V = window.__V = { on: false, t: 0, d0: 0, q: [], raf: [], id: 1e7 };
  performance.now = () => V.on ? V.t : rp();
  Date.now = () => V.on ? V.d0 + V.t : rd();
  window.setTimeout = (f, ms = 0, ...a) => { if (!V.on) return rst(f, ms, ...a); const id = V.id++; V.q.push({ id, at: V.t + (+ms || 0), f: () => typeof f === 'function' && f(...a) }); return id; };
  window.clearTimeout = (id) => { if (id >= 1e7) V.q = V.q.filter(q => q.id !== id); else rct(id); };
  window.setInterval = (f, ms = 0, ...a) => { if (!V.on) return rsi(f, ms, ...a); const id = V.id++; V.q.push({ id, at: V.t + ms, every: Math.max(4, ms), f: () => f(...a) }); return id; };
  window.clearInterval = (id) => { if (id >= 1e7) V.q = V.q.filter(q => q.id !== id); else rci(id); };
  window.requestAnimationFrame = (f) => { if (V.on) { const id = V.id++; V.raf.push({ id, f }); return id; } return rraf(t => { if (V.on) V.raf.push({ id: 0, f }); else f(t); }); };
  const rcaf = cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (id) => { if (id >= 1e7) V.raf = V.raf.filter(r => r.id !== id); else rcaf(id); };
  const seen = new WeakMap();
  V.start = () => { V.t = rp(); V.d0 = rd() - V.t; V.on = true; V.anims(0); };
  V.anims = (ms) => {
    for (const a of document.getAnimations()) {
      try {
        if (!seen.has(a)) { const c = +a.currentTime || 0; a.pause(); seen.set(a, V.t); a.currentTime = V.t === V.t0 ? c : Math.min(c, ms); continue; }
        if (a.playState === 'finished' || a.playState === 'idle') continue;
        const end = a.effect.getComputedTiming().endTime, n = (+a.currentTime || 0) + ms;
        if (n >= end && isFinite(end)) a.finish(); else a.currentTime = n;
      } catch {}
    }
  };
  V.step = (ms) => {
    V.t += ms;
    for (let g = 0; g < 400; g++) { let k = -1; for (let i = 0; i < V.q.length; i++) if (V.q[i].at <= V.t && (k < 0 || V.q[i].at < V.q[k].at)) k = i; if (k < 0) break; const q = V.q[k]; if (q.every) q.at += q.every; else V.q.splice(k, 1); try { q.f(); } catch (e) { console.error(e); } }
    const r = V.raf; V.raf = []; for (const x of r) { try { x.f(V.t); } catch (e) { console.error(e); } }
    V.anims(ms);
  };
  // one stream of chance for the game, so BEFORE and AFTER play the same moment
  let a = 7; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.__seed = (s) => { a = s; };
})();
