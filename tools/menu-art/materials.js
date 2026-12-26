// PARAXITICAL — paints the materials of the menus (old wood, hammered iron, vellum, hide, stone). A tool: the game loads the saved pictures (assets/ui/tex).
const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function noise(x, w, h, r, k, lo = 0) { const d = x.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const n = (r() - 0.5) * k + lo; a[i] += n; a[i + 1] += n; a[i + 2] += n; } x.putImageData(d, 0, 0); }
function blotch(x, w, h, r, n, size, cols) { for (let i = 0; i < n; i++) { const X = r() * w, Y = r() * h, R = size * (0.3 + r()), g = x.createRadialGradient(X, Y, 0, X, Y, R), c = cols[Math.floor(r() * cols.length)]; g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); } }
export function wood(w = 1200, h = 700, planks = 9, seed = 3) {
  const [c, x] = cv(w, h), r = rng(seed), pw = w / planks;
  for (let p = 0; p < planks; p++) { const x0 = p * pw, t = 0.75 + r() * 0.5; x.save(); x.beginPath(); x.rect(x0, 0, pw + 1, h); x.clip();
    x.fillStyle = `rgb(${46 * t | 0},${31 * t | 0},${20 * t | 0})`; x.fillRect(x0, 0, pw + 1, h);
    const kx = x0 + pw * (0.25 + r() * 0.5), ky = r() * h, ks = 26 + r() * 40, knot = r() < 0.7, a = r() * 9;
    for (let i = 0; i < pw * 0.9; i++) { const gx = x0 + r() * pw, dark = r() < 0.62; x.strokeStyle = dark ? `rgba(12,7,3,${0.08 + r() * 0.28})` : `rgba(140,98,60,${0.03 + r() * 0.1})`; x.lineWidth = 0.5 + r() * 1.6; x.beginPath();
      for (let y = -10; y <= h + 10; y += 12) { let X = gx + Math.sin(y * 0.006 + a + gx * 0.02) * 7 + Math.sin(y * 0.021 + a) * 2; if (knot) { const dy = (y - ky) / ks, push = Math.exp(-dy * dy) * ks * 0.42; X += (X < kx ? -1 : 1) * push * Math.exp(-Math.abs(X - kx) / ks); } y < 0 ? x.moveTo(X, y) : x.lineTo(X, y); } x.stroke(); }
    if (knot) { for (let q = 6; q > 0; q--) { x.strokeStyle = `rgba(10,5,2,${0.3 + (6 - q) * 0.09})`; x.lineWidth = 2; x.beginPath(); x.ellipse(kx, ky, q * 2.4, q * 4.4, 0, 0, 7); x.stroke(); } x.fillStyle = 'rgba(8,4,2,.8)'; x.beginPath(); x.ellipse(kx, ky, 4, 8, 0, 0, 7); x.fill(); }
    x.restore(); const g = x.createLinearGradient(x0, 0, x0 + pw, 0); g.addColorStop(0, 'rgba(0,0,0,.92)'); g.addColorStop(0.035, 'rgba(0,0,0,.35)'); g.addColorStop(0.07, 'rgba(255,200,140,.07)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(0.95, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = g; x.fillRect(x0, 0, pw, h); }
  noise(x, w, h, r, 11); return c;
}
export function iron(w = 512, h = 256, seed = 5) {
  const [c, x] = cv(w, h), r = rng(seed); x.fillStyle = '#2b2a29'; x.fillRect(0, 0, w, h); blotch(x, w, h, r, 26, 90, ['rgba(74,66,58,.32)', 'rgba(8,8,9,.4)', 'rgba(86,48,26,.2)', 'rgba(70,74,78,.24)']);
  for (let i = 0; i < w * h / 260; i++) { const X = r() * w, Y = r() * h, R = 5 + r() * 13, g = x.createRadialGradient(X - R * 0.3, Y - R * 0.35, 0, X, Y, R); g.addColorStop(0, `rgba(0,0,0,${0.1 + r() * 0.13})`); g.addColorStop(0.72, 'rgba(0,0,0,0)'); g.addColorStop(0.86, `rgba(190,180,165,${0.03 + r() * 0.07})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); }
  for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '200,190,170' : '0,0,0'},${0.05 + r() * 0.12})`; x.lineWidth = 0.6; const X = r() * w, Y = r() * h; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (r() - 0.4) * 60, Y + (r() - 0.5) * 16); x.stroke(); }
  noise(x, w, h, r, 13); return c;
}
export function vellum(w = 512, h = 700, seed = 8, dark = false) {
  const [c, x] = cv(w, h), r = rng(seed); x.fillStyle = dark ? '#3a2c1e' : '#b9a478'; x.fillRect(0, 0, w, h); blotch(x, w, h, r, 40, 150, dark ? ['rgba(90,66,40,.25)', 'rgba(12,7,4,.35)'] : ['rgba(226,208,160,.35)', 'rgba(110,78,40,.22)', 'rgba(70,44,20,.14)']);
  for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(${dark ? '0,0,0' : '70,48,24'},${0.04 + r() * 0.08})`; x.lineWidth = 0.5; const X = r() * w, Y = r() * h, a = r() * 6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * 14, Y + Math.sin(a) * 14); x.stroke(); }
  const e = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.54); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, dark ? 'rgba(0,0,0,.8)' : 'rgba(44,24,8,.72)'); x.fillStyle = e; x.fillRect(0, 0, w, h); noise(x, w, h, r, 14); return c;
}
export function stone(w = 1000, h = 640, rows = 9, seed = 4) {
  const [c, x] = cv(w, h), r = rng(seed); x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, w, h); const rh = h / rows;
  for (let j = 0; j < rows; j++) for (let X = -r() * 90; X < w;) { const bw = 80 + r() * 90, t = 0.7 + r() * 0.55, g = x.createLinearGradient(0, j * rh, 0, (j + 1) * rh); g.addColorStop(0, `rgb(${58 * t | 0},${56 * t | 0},${55 * t | 0})`); g.addColorStop(1, `rgb(${28 * t | 0},${27 * t | 0},${28 * t | 0})`); x.fillStyle = g; x.beginPath(); x.roundRect(X + 2, j * rh + 2, bw - 4, rh - 4, 5); x.fill(); X += bw; }
  blotch(x, w, h, r, 60, 80, ['rgba(0,0,0,.35)', 'rgba(80,84,74,.14)', 'rgba(30,40,26,.25)']); noise(x, w, h, r, 20); return c;
}
