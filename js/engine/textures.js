// PARAXITICAL — procedural canvas textures for a worn, painted, dark-ages look.
import * as THREE from 'three';

const cache = {};
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}
function rnd(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Light grey grunge to multiply over any colour (stains, scratches, blotches).
export function grunge() {
  if (cache.grunge) return cache.grunge;
  const c = canvas(256, 256), g = c.getContext('2d'), r = rnd(7);
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 220; i++) {
    const x = r() * 256, y = r() * 256, s = 4 + r() * 30;
    g.fillStyle = `rgba(${60 + r() * 60},${60 + r() * 60},${60 + r() * 60},${0.05 + r() * 0.12})`;
    g.beginPath(); g.ellipse(x, y, s, s * (0.4 + r()), r() * 3, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(30,30,30,0.18)';
  for (let i = 0; i < 70; i++) {
    g.lineWidth = 0.5 + r();
    g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40); g.stroke();
  }
  return (cache.grunge = tex(c));
}

// Stone blocks for walls and pillars.
export function stoneBlocks() {
  if (cache.stone) return cache.stone;
  const c = canvas(256, 256), g = c.getContext('2d'), r = rnd(11);
  g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, 256, 256);
  const rowH = 32;
  for (let y = 0; y < 256; y += rowH) {
    const off = (y / rowH) % 2 ? 32 : 0;
    for (let x = -off; x < 256; x += 64) {
      const v = 170 + r() * 60;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x + 2, y + 2, 60, rowH - 4);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x + 2, y + rowH - 8, 60, 6);
    }
  }
  g.globalAlpha = 0.6; g.drawImage(grunge().image, 0, 0); g.globalAlpha = 1;
  return (cache.stone = tex(c));
}

// Wet cobblestones (lane floor).
export function cobbles() {
  if (cache.cobbles) return cache.cobbles;
  const c = canvas(512, 256), g = c.getContext('2d'), r = rnd(21);
  g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 26) {
    for (let x = (y / 26) % 2 ? -18 : 0; x < 512; x += 36) {
      const v = 120 + r() * 90;
      g.fillStyle = `rgb(${v},${v},${v + 4})`;
      g.beginPath();
      g.roundRect(x + 2 + r() * 3, y + 2 + r() * 2, 30 + r() * 4, 20 + r() * 3, 6);
      g.fill();
      // wet highlight
      if (r() < 0.35) { g.fillStyle = 'rgba(220,255,230,0.25)'; g.fillRect(x + 6, y + 5, 10 + r() * 12, 3); }
    }
  }
  g.globalAlpha = 0.5; g.drawImage(grunge().image, 0, 0, 512, 256); g.globalAlpha = 1;
  return (cache.cobbles = tex(c));
}

// Red cloth banner / tabard with a gold cross emblem; tattered bottom drawn with transparency.
export function emblem(color = '#7a1c1c', gold = '#b89a52', tattered = false, kind = 'cross') {
  const key = `em${color}${gold}${tattered}${kind}`;
  if (cache[key]) return cache[key];
  const c = canvas(128, 256), g = c.getContext('2d'), r = rnd(color.length * 31 + (tattered ? 5 : 1));
  g.fillStyle = color; g.fillRect(0, 0, 128, 256);
  // folds
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.1})`; g.fillRect(i * 22 + r() * 6, 0, 6 + r() * 6, 256); }
  g.strokeStyle = gold; g.lineWidth = 7; g.fillStyle = gold;
  if (kind === 'cross') {
    g.beginPath(); g.moveTo(64, 50); g.lineTo(64, 170); g.moveTo(34, 92); g.lineTo(94, 92); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(64, 92, 22, 0, 7); g.stroke();
  } else if (kind === 'bell') {
    g.beginPath(); g.moveTo(44, 130); g.quadraticCurveTo(46, 70, 64, 66); g.quadraticCurveTo(82, 70, 84, 130); g.closePath(); g.fill();
    g.beginPath(); g.arc(64, 138, 6, 0, 7); g.fill();
  } else if (kind === 'eye') {
    g.beginPath(); g.ellipse(64, 100, 34, 16, 0, 0, 7); g.lineWidth = 5; g.stroke();
    g.beginPath(); g.arc(64, 100, 9, 0, 7); g.fill();
  }
  // border trim
  g.strokeStyle = gold; g.lineWidth = 3; g.strokeRect(8, 8, 112, 240);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.7; g.drawImage(grunge().image, 0, 0, 128, 256);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (tattered) {
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.moveTo(0, 256);
    for (let x = 0; x <= 128; x += 8) g.lineTo(x, 200 + r() * 56);
    g.lineTo(128, 256); g.closePath(); g.fill();
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(r() * 128, 60 + r() * 150, 2 + r() * 5, 3 + r() * 8, 0, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return (cache[key] = t);
}

// Tattered cloth (capes): folds, grime, ragged hem and holes.
export function rag(color = '#6b1c1c', seed = 3) {
  const key = 'rag' + color + seed;
  if (cache[key]) return cache[key];
  const c = canvas(128, 256), g = c.getContext('2d'), r = rnd(seed * 71);
  g.fillStyle = color; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.15})`; g.fillRect(i * 19 + r() * 6, 0, 5 + r() * 7, 256); }
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.05})`; g.fillRect(i * 25 + r() * 8, 0, 3 + r() * 4, 256); }
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,10,5,0.5)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.7; g.drawImage(grunge().image, 0, 0, 128, 256);
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1;
  g.beginPath(); g.moveTo(0, 256);
  for (let x = 0; x <= 128; x += 6) g.lineTo(x, 150 + r() * 106 * (0.4 + 0.6 * Math.abs(Math.sin(x * 0.07))));
  g.lineTo(128, 256); g.closePath(); g.fill();
  for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(r() * 128, 80 + r() * 110, 2 + r() * 5, 3 + r() * 9, r(), 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return (cache[key] = t);
}

// Stained glass: pointed-arch window with red and green panes and a saint silhouette.
export function stainedGlass(seed = 1, colors = ['#a12a2a', '#3f8a5a', '#2c5a6a', '#c9a24a']) {
  const key = 'sg' + seed + colors.join('');
  if (cache[key]) return cache[key];
  const c = canvas(128, 256), g = c.getContext('2d'), r = rnd(seed * 97);
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256);
  // arch clip
  g.save();
  g.beginPath(); g.moveTo(8, 256); g.lineTo(8, 70); g.quadraticCurveTo(8, 8, 64, 4); g.quadraticCurveTo(120, 8, 120, 70); g.lineTo(120, 256); g.closePath(); g.clip();
  // voronoi-ish panes
  const pts = []; for (let i = 0; i < 26; i++) pts.push([r() * 128, r() * 256, colors[Math.floor(r() * colors.length)]]);
  const img = g.createImageData(128, 256), cols = pts.map(p => new THREE.Color(p[2])), px = Float64Array.from(pts, p => p[0]), py = Float64Array.from(pts, p => p[1]);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
    let best = 1e9, best2 = 1e9, bi = 0;
    for (let i = 0; i < pts.length; i++) { const dx = px[i] - x, dy = py[i] - y, d = dx * dx + dy * dy; if (d < best) { best2 = best; best = d; bi = i; } else if (d < best2) best2 = d; }
    const edge = Math.sqrt(best2) - Math.sqrt(best) < 2.2;
    const col = cols[bi];
    const k = edge ? 0.05 : 0.75 + ((x * 7 + y * 3) % 11) / 40;
    const o = (y * 128 + x) * 4;
    img.data[o] = col.r * 255 * k; img.data[o + 1] = col.g * 255 * k; img.data[o + 2] = col.b * 255 * k; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.restore();
  // lead frame
  g.strokeStyle = '#0a0a0a'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(8, 256); g.lineTo(8, 70); g.quadraticCurveTo(8, 8, 64, 4); g.quadraticCurveTo(120, 8, 120, 70); g.lineTo(120, 256); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(64, 4); g.lineTo(64, 256); g.moveTo(8, 130); g.lineTo(120, 130); g.stroke();
  // saint silhouette
  g.fillStyle = 'rgba(10,20,15,0.55)';
  g.beginPath(); g.arc(64, 92, 13, 0, 7); g.fill();
  g.beginPath(); g.moveTo(44, 250); g.lineTo(50, 112); g.lineTo(78, 112); g.lineTo(84, 250); g.fill();
  g.strokeStyle = 'rgba(230,200,110,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(64, 92, 20, 0, 7); g.stroke();
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return (cache[key] = t);
}

// Wood planks.
export function wood() {
  if (cache.wood) return cache.wood;
  const c = canvas(128, 128), g = c.getContext('2d'), r = rnd(33);
  for (let y = 0; y < 128; y += 16) {
    const v = 140 + r() * 60;
    g.fillStyle = `rgb(${v},${v * 0.85},${v * 0.7})`; g.fillRect(0, y, 128, 15);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y + 15, 128, 1);
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, y + 3 + r() * 10); g.bezierCurveTo(40, y + r() * 15, 80, y + r() * 15, 128, y + 3 + r() * 10); g.stroke(); }
  }
  return (cache.wood = tex(c));
}

// Parchment poster for the mission board.
export function parchment(seed = 1, title = '') {
  const key = 'pa' + seed + title;
  if (cache[key]) return cache[key];
  const c = canvas(128, 160), g = c.getContext('2d'), r = rnd(seed * 13);
  g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, 128, 160);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.8; g.drawImage(grunge().image, 0, 0, 128, 160);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = '#2a1e16'; g.font = 'bold 15px serif'; g.textAlign = 'center';
  g.fillText(title, 64, 26);
  g.fillStyle = 'rgba(40,30,20,0.55)';
  for (let i = 0; i < 7; i++) g.fillRect(16, 50 + i * 12, 70 + r() * 26, 3);
  g.fillStyle = '#7a1414'; g.beginPath(); g.arc(64, 140, 10, 0, 7); g.fill();
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return (cache[key] = t);
}

// Soft glow sprite (candles, lanterns, magic).
export function glow() {
  if (cache.glow) return cache.glow;
  const c = canvas(64, 64), g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return (cache.glow = t);
}

// a shaft of light: brightest down its middle, gone at its sides, thinning just before it meets the floor
export function shaft() {
  if (cache.shaft) return cache.shaft;
  const c = canvas(64, 128), g = c.getContext('2d'), a = g.createLinearGradient(0, 0, 64, 0), b = g.createLinearGradient(0, 0, 0, 128);
  for (const [k, o] of [[0, 0], [0.25, 0.22], [0.42, 0.7], [0.5, 1], [0.58, 0.7], [0.75, 0.22], [1, 0]]) a.addColorStop(k, `rgba(255,255,255,${o})`);
  g.fillStyle = a; g.fillRect(0, 0, 64, 128);
  b.addColorStop(0, 'rgba(0,0,0,1)'); b.addColorStop(0.96, 'rgba(0,0,0,1)'); b.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = b; g.fillRect(0, 0, 64, 128);
  return (cache.shaft = new THREE.CanvasTexture(c));
}

// The Lord's eye, as it floats over one of its casters: an almond of green fire with a slit pupil and rays.
export function lordEye() {
  if (cache.lordEye) return cache.lordEye;
  const W = 256, H = 160, c = canvas(W, H), g = c.getContext('2d');
  const cx = W / 2, cy = H / 2;
  // the halo is squashed to the picture's shape: a round one was cut off at the top and bottom and showed as a box in the sky
  g.save(); g.translate(cx, cy); g.scale(1, H / W);
  const halo = g.createRadialGradient(0, 0, 10, 0, 0, W / 2);
  halo.addColorStop(0, 'rgba(120,255,150,0.55)'); halo.addColorStop(1, 'rgba(120,255,150,0)');
  g.fillStyle = halo; g.fillRect(-W / 2, -W / 2, W, W);
  g.restore();
  g.strokeStyle = 'rgba(157,255,176,0.8)'; g.lineWidth = 3;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r0 = 58, r1 = i % 2 ? 72 : 80; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.75); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.75); g.stroke(); }
  const lid = () => { g.beginPath(); g.moveTo(cx - 92, cy); g.quadraticCurveTo(cx, cy - 66, cx + 92, cy); g.quadraticCurveTo(cx, cy + 66, cx - 92, cy); g.closePath(); };
  lid(); g.fillStyle = '#0c1a10'; g.fill();
  g.save(); lid(); g.clip();
  const iris = g.createRadialGradient(cx, cy, 4, cx, cy, 34);
  iris.addColorStop(0, '#eaffd8'); iris.addColorStop(0.35, '#7dff8f'); iris.addColorStop(1, '#1f6a30');
  g.fillStyle = iris; g.beginPath(); g.arc(cx, cy, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#050805'; g.beginPath(); g.ellipse(cx, cy, 5, 26, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  lid(); g.strokeStyle = '#9dffb0'; g.lineWidth = 5; g.stroke();
  const t = new THREE.CanvasTexture(c);
  return (cache.lordEye = t);
}
