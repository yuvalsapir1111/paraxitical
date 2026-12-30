// PARAXITICAL — the Lord's gifts, alive: behind the window of every card (UI.boonChoice, js/ui/setup.js) stands the thing
// itself, lit and moving. One small renderer draws them all; the scenes are kept, so a gift seen before is there at once.
import * as THREE from 'three';
import { GFX } from '../engine/gfx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lathe = (p, n = 40, from = 0, len = Math.PI * 2) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n, from, len);
const std = (color, roughness, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const wetSkin = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.18, ...o });
const IRON = () => std(0x4a4642, 0.5, 0.75), BONE = () => std(0xcbb98e, 0.55), GOLD = () => std(0x9a7434, 0.42, 0.85);
const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

// ---------- things that burn ----------
const fire = (col, core) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(col) }, k: { value: new THREE.Color(core) } },
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform float t; uniform vec3 c,k; float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);} float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 q){return n(q)*.55+n(q*2.1)*.3+n(q*4.3)*.15;}
    void main(){ vec2 q=u; float y=q.y; q.x+=(fb(vec2(q.x*3.,y*2.6-t*1.7))-.5)*.62*y; float w=.36*pow(max(0.,1.-y),.65)*smoothstep(-.05,.16,y); float d=abs(q.x-.5)/max(.001,w); float a=smoothstep(1.,.25,d)*smoothstep(1.,.5,y+(fb(vec2(u.x*5.,y*4.-t*2.6))-.5)*.75); vec3 o=mix(c,k,smoothstep(.75,.0,d)*smoothstep(.75,.1,y)); gl_FragColor=vec4(o*a*1.5,a); }` });
const flame = (h, col, core) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.72, h).translate(0, h / 2, 0), fire(col, core)); m.renderOrder = 5; return m; };

// a soft thing with a spine: `line(s)` says where it runs, s from 0 to 1 (a tongue, a worm, a nerve)
function limb(N, M, r, flat, tint, mat) {
  const pos = new Float32Array(N * M * 3), col = new Float32Array(N * M * 3), idx = [], geo = new THREE.BufferGeometry(), k = new THREE.Color();
  for (let i = 0; i < N; i++) for (let m = 0; m < M; m++) { tint(k, i / (N - 1), m / M * 6.283); k.toArray(col, (i * M + m) * 3); if (i < N - 1) { const a = i * M + m, b = i * M + (m + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); } }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat), p = V(), a = V(), b = V(), t = V(), u = V(), w = V(); mesh.frustumCulled = false; mat.vertexColors = true; mat.side = THREE.DoubleSide;
  mesh.bend = (line) => {
    for (let i = 0; i < N; i++) { const s = i / (N - 1); line(s, p); line(Math.max(0, s - 0.01), a); line(Math.min(1, s + 0.01), b); t.subVectors(b, a).normalize(); u.set(0, 0, 1).addScaledVector(t, -t.z).normalize(); w.crossVectors(u, t);
      for (let m = 0; m < M; m++) { const q = m / M * 6.283, R = r(s, q), j = (i * M + m) * 3, x = Math.cos(q) * R, y = Math.sin(q) * R * flat; pos[j] = p.x + w.x * x + u.x * y; pos[j + 1] = p.y + w.y * x + u.y * y; pos[j + 2] = p.z + w.z * x + u.z * y; } }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return mesh;
}

// ---------- the gifts ----------
// each builds itself into `g` and returns what moves it: (t) seconds. L is the card's own light
const cycle = (t, n = 5) => (t % n) / n;
function hourglass(g, L) { // this body grows younger: the glass turns over, and the sand is back on top
  const prof = (y) => 0.05 + 0.4 * Math.pow(Math.sin(Math.min(1, Math.abs(y) / 0.62) * Math.PI * 0.5), 0.9) * (Math.abs(y) > 0.55 ? 0.94 : 1);
  add(g, lathe(Array.from({ length: 41 }, (_, i) => { const y = -0.66 + i * 0.033; return [prof(y), y]; }), 48), new THREE.MeshPhysicalMaterial({ color: 0xcfe0d8, transparent: true, opacity: 0.2, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  const cap = lathe([[0, 0], [0.55, 0], [0.58, 0.03], [0.58, 0.08], [0.5, 0.12], [0.46, 0.15], [0, 0.15]], 44); for (const s of [1, -1]) { const c = add(g, cap, IRON(), 0, s * 0.66); if (s < 0) c.rotation.x = Math.PI; }
  const post = lathe([[0.05, -0.68], [0.035, -0.5], [0.06, -0.3], [0.035, -0.1], [0.055, 0], [0.035, 0.1], [0.06, 0.3], [0.035, 0.5], [0.05, 0.68]], 14); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; add(g, post, BONE(), Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); }
  const sand = std(0xd2a24e, 0.9, 0, { emissive: 0x6a3e10, emissiveIntensity: 0.6 }), fill = (lo, hi) => lathe([[0, lo], ...Array.from({ length: 13 }, (_, i) => { const y = lo + (hi - lo) * i / 12; return [Math.max(0.01, prof(y) - 0.03), y]; }), [0, hi]], 32);
  const up = add(g, fill(0.02, 0.4), sand), dn = add(g, fill(-0.62, -0.3), sand); add(g, new THREE.CylinderGeometry(0.012, 0.016, 0.62, 8), sand, 0, -0.3);
  let was = -1; const set = (k) => { if (Math.abs(k - was) < 0.012) return; was = k; up.geometry.dispose(); up.geometry = fill(0.02, 0.05 + 0.5 * k); dn.geometry.dispose(); dn.geometry = fill(-0.62, -0.6 + 0.5 * (1 - k)); };
  L.color.set(0xe8b070); g.scale.setScalar(0.95);
  return (t) => { const c = cycle(t); g.rotation.z = c < 0.2 ? Math.PI * (1 - Math.cos(c / 0.2 * Math.PI)) / 2 : 0; g.rotation.y = 0.35 + Math.sin(t * 0.6) * 0.12; set(c < 0.2 ? 0.22 : 0.22 + 0.7 * Math.min(1, (c - 0.2) / 0.6)); };
}
function fireBowl(g, L) { // life essence: the green fire leaps up
  add(g, lathe([[0, 0], [0.2, 0.02], [0.44, 0.16], [0.56, 0.38], [0.6, 0.4], [0.62, 0.45], [0.56, 0.46], [0.42, 0.3], [0, 0.22]], 44), std(0x3d3a37, 0.55, 0.7, { side: THREE.DoubleSide }));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, l = add(g, new THREE.CapsuleGeometry(0.035, 0.42, 4, 8), IRON(), Math.cos(a) * 0.36, -0.12, Math.sin(a) * 0.36); l.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); }
  for (let i = 0; i < 16; i++) add(g, new THREE.DodecahedronGeometry(0.07 + (i % 4) * 0.018, 0), std(0x15120f, 0.95, 0, { emissive: 0x2f9a4a, emissiveIntensity: 0.25 + (i % 3) * 0.4 }), Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.32, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i));
  const F = [flame(1, 0x1f9a48, 0xc8ffd0), flame(0.8, 0x1c8a40, 0x9dffb0), flame(0.7, 0x1c8a40, 0x9dffb0)]; F.forEach((f, i) => { f.position.set([0, -0.2, 0.21][i], 0.27, [0, 0.06, 0.05][i]); g.add(f); });
  g.position.y = -0.5; g.rotation.y = 0.2; L.color.set(0x7dff9a); L.position.set(0, 0.6, 1);
  return (t) => { const grow = 0.75 + 0.6 * clamp((t % 5 - 0.8) / 1.6, 0, 1); F.forEach((f, i) => { f.material.uniforms.t.value = t * 1.1 + i * 7; f.scale.setScalar(grow * (i ? 0.8 : 1)); }); L.intensity = 5 * grow + Math.sin(t * 17) * 0.4; };
}
function candles(g, L) { // bodies age slower: of two candles lit together, the right one burns down slower
  const wax = new THREE.MeshPhysicalMaterial({ color: 0xd9c596, roughness: 0.5, clearcoat: 0.4, emissive: 0x5a3010, emissiveIntensity: 0.35 }), H = 1.15;
  const one = (x) => { const c = new THREE.Group(); c.scale.setScalar(1.3); c.position.set(x, -0.79, 0); g.add(c);
    const b = add(c, lathe([[0, 0], [0.19, 0], [0.18, 0.5], [0.185, 0.96], [0.16, 1], [0.1, 0.965], [0, 0.955]], 30), wax), drips = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + 0.3, l = 0.14 + (i * 37 % 10) * 0.03; return [add(c, new THREE.CapsuleGeometry(0.028, l, 4, 10), wax, Math.cos(a) * 0.185, 0, Math.sin(a) * 0.185), l]; });
    const wick = add(c, new THREE.CylinderGeometry(0.01, 0.012, 0.08, 6), std(0x120c08, 1)), f = flame(0.42, 0xff7a1c, 0xffe2a0); c.add(f); add(c, lathe([[0, 0], [0.3, 0], [0.36, 0.06], [0.33, 0.07], [0.27, 0.03], [0, 0.03]], 34), IRON(), 0, -0.03);
    return (k, t) => { const h = H * k; b.scale.y = h; for (const [d, l] of drips) d.position.y = Math.max(0.05, h - 0.03 - l / 2); wick.position.y = h; f.position.y = h + 0.01; f.material.uniforms.t.value = t + x * 9; }; };
  const a = one(-0.55), b = one(0.55);
  return (t) => { const c = Math.min(1, t % 5 / 4); a(1 - 0.8 * c, t); b(1 - 0.5 * c, t); L.intensity = 6 + Math.sin(t * 19) * 0.5 + Math.sin(t * 31) * 0.3; };
}
function loreBook(g, L) { // worm XP: the book that should not be read, and its reader
  const page = std(0xb9a679, 0.95), leaf = (d) => { const p = new THREE.PlaneGeometry(0.86, 1.1, 14, 1).rotateX(-Math.PI / 2).translate(d * 0.43, 0, 0), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = Math.abs(a.getX(i)); a.setY(i, 0.1 + 0.13 * Math.sin(Math.min(1, x / 0.5) * Math.PI / 2) - x * 0.1); } p.computeVertexNormals(); return p; };
  for (const d of [1, -1]) { add(g, leaf(d), page); const c = add(g, new THREE.BoxGeometry(0.92, 0.05, 1.18), std(0x3a1a14, 0.7), d * 0.46, 0.0, 0); c.rotation.z = d * 0.03; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const r = add(g, new THREE.PlaneGeometry(0.16, 0.035).rotateX(-Math.PI / 2), std(0x0c1a0e, 1, 0, { emissive: 0x4fd46e, emissiveIntensity: 1 }), d * (0.26 + j * 0.2), 0.226 - j * 0.012, -0.4 + i * 0.16); r.userData.i = i * 3 + j; r.scale.x = 0.6 + ((i * 7 + j * 3) % 5) * 0.09; } }
  const runes = g.children.filter(c => c.userData.i !== undefined), worm = limb(46, 14, (s) => 0.105 * Math.sin(Math.min(1, (1 - s) * 9) * Math.PI / 2) * (1 + 0.09 * Math.sin(s * 74)), 1, (k, s) => k.set(0xd9b398).lerp(new THREE.Color(0x7a4636), 0.3 + 0.4 * Math.abs(Math.sin(s * 37))), wetSkin(0xffffff, { emissive: 0x3a2418, emissiveIntensity: 0.5 })); g.add(worm);
  g.rotation.x = 0.42; g.position.y = -0.62; L.color.set(0x9dffb0); L.position.set(0, 0.9, 1.6);
  return (t) => { const read = Math.sin(t * 0.9) * 0.34; worm.bend((s, p) => p.set(Math.sin(s * 5 - t * 1.6) * 0.1 * s + read * s * s, 0.12 + s * 0.98 - s * s * 0.2, 0.05 + s * s * 0.42 + Math.sin(s * 4 + t) * 0.03)); for (const r of runes) r.material.emissiveIntensity = 0.35 + 1.5 * Math.max(0, Math.sin(t * 2.2 - r.userData.i * 0.5)) ** 4; L.intensity = 4.4 + Math.sin(t * 2.2); };
}
function bellShard(g, L) { // spells hit harder: a broken bell that still rings
  const len = 5.2, bell = lathe([[0.02, 0.74], [0.17, 0.72], [0.27, 0.62], [0.32, 0.36], [0.38, 0.06], [0.5, -0.2], [0.58, -0.32], [0.56, -0.38], [0.5, -0.36], [0.42, -0.2], [0.31, 0.06], [0.25, 0.36], [0.2, 0.56], [0.02, 0.64]], 60, 0.89, len), a = bell.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), row = Math.floor(i / 14) / 60, edge = Math.max(0, 1 - Math.min(row, 1 - row) * 9), q = (Math.sin(y * 17) * 0.16 + Math.sin(y * 41 + 2) * 0.09) * edge, c = Math.cos(q), s = Math.sin(q); a.setXYZ(i, x * c - z * s, y, x * s + z * c); }
  bell.computeVertexNormals(); const swing = new THREE.Group(); swing.position.y = 0.72; g.add(swing); const b = new THREE.Group(); b.position.y = -0.72; swing.add(b);
  add(b, bell, std(0x8a6a34, 0.36, 0.85, { side: THREE.DoubleSide })); add(b, new THREE.TorusGeometry(0.09, 0.03, 10, 24), GOLD(), 0, 0.8); const beam = add(g, new THREE.CylinderGeometry(0.05, 0.05, 2.6, 12), IRON(), 0, 0.88); beam.rotation.z = Math.PI / 2;
  const tongue = new THREE.Group(); tongue.position.y = 0.55; b.add(tongue); add(tongue, new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8), IRON(), 0, -0.36); add(tongue, new THREE.SphereGeometry(0.085, 18, 14), IRON(), 0, -0.76);
  g.position.y = -0.08; L.color.set(0xffc070);
  return (t) => { const w = Math.sin(t * 2.6); swing.rotation.z = w * 0.3; tongue.rotation.z = -Math.sin(t * 2.6 - 0.7) * 0.34; g.rotation.y = 0.12; L.intensity = 4 + 9 * Math.max(0, 1 - (t * 2.6 / Math.PI % 1) * 4); };
}
function hookChain(g, L) { // Grasp holds longer
  const link = new THREE.TorusGeometry(0.1, 0.032, 10, 26).scale(1, 1.45, 1), iron = std(0x57514b, 0.42, 0.85), J = []; let at = g; g.position.y = 1.12;
  for (let i = 0; i < 6; i++) { const j = new THREE.Group(); j.position.y = i ? -0.2 : 0; at.add(j); add(j, link, iron, 0, -0.1).rotation.y = i % 2 ? Math.PI / 2 : 0; J.push(j); at = j; }
  const h = new THREE.Group(); h.position.y = -0.24; at.add(h); add(h, new THREE.CapsuleGeometry(0.045, 0.2, 6, 12), iron, 0, -0.08); const bend = add(h, new THREE.TorusGeometry(0.21, 0.045, 12, 36, Math.PI * 1.28), iron, -0.21, -0.2); bend.rotation.z = -Math.PI * 1.28;
  const e = Math.PI * 1.28, tip = add(h, new THREE.ConeGeometry(0.046, 0.2, 12), iron, -0.21 + 0.21 * Math.cos(-e), -0.2 + 0.21 * Math.sin(-e)); tip.position.y += 0.07; tip.position.x -= 0.03; tip.rotation.z = 0.35;
  const drop = add(h, new THREE.SphereGeometry(0.03, 12, 10).scale(1, 1.5, 1), wetSkin(0x6a0a08)); add(h, new THREE.SphereGeometry(0.048, 14, 10).scale(1, 1.3, 1), wetSkin(0x6a0a08), -0.21, -0.43);
  J.push(h); L.color.set(0xffb070);
  return (t) => { J.forEach((j, i) => { j.rotation.z = Math.sin(t * 1.9 - i * 0.28) * (0.05 + i * 0.008); j.rotation.y = i === 6 ? 0.4 + Math.sin(t * 0.8) * 0.5 : 0; }); const f = cycle(t, 2.6); drop.position.set(-0.21, -0.46 - Math.max(0, f - 0.6) ** 2 * 7, 0); drop.scale.setScalar(Math.min(1, f * 2)); };
}
function choirTongue(g, L) { // more favour: the jaw is dead, the tongue still sings
  const bone = BONE(), bow = (a, r = 0.62) => V(Math.sin(a) * r, 0, Math.cos(a) * r * 0.95 - 0.15), arc = new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => { const a = -1.75 + i * 0.25; return bow(a).setY(-0.08 + Math.max(0, Math.abs(a) - 1.1) * 0.9); }));
  add(g, new THREE.TubeGeometry(arc, 50, 0.115, 12), bone); for (let i = 0; i < 13; i++) { const a = -1.32 + i * 0.22, p = bow(a, 0.61), q = add(g, new THREE.CapsuleGeometry(0.036, i % 6 === 3 ? 0.17 : 0.09, 4, 8), std(0xd8caa0, 0.35), p.x, 0.1, p.z); q.rotation.z = Math.sin(i * 5) * 0.12; q.scale.z = 0.75; }
  const tongue = limb(34, 18, (s, q) => (0.2 * Math.pow(Math.max(0, 1 - s ** 6), 0.5) * (1 - 0.32 * s)) * (Math.abs(Math.cos(q)) < 0.25 ? 0.82 : 1), 0.42, (k, s, q) => k.set(0xa8332e).lerp(new THREE.Color(0x4a0f10), 0.55 * (1 - s) + 0.2 * Math.abs(Math.sin(s * 40 + q * 3))), wetSkin(0xffffff)); g.add(tongue);
  g.position.y = -0.55; g.rotation.x = 0.24; L.color.set(0xffb080);
  return (t) => { const sing = 0.5 + 0.5 * Math.sin(t * 2.4) * Math.sin(t * 1.3 + 1); tongue.bend((s, p) => p.set(Math.sin(s * 3.4 - t * 2.6) * 0.17 * s, 0.02 + s * (0.72 + 0.38 * sing), -0.25 + Math.sin(s * 2.6) * (0.42 - 0.2 * sing) + Math.sin(s * 5 - t * 3.1) * 0.05 * s)); g.rotation.y = Math.sin(t * 0.7) * 0.25; };
}
function rivalEye(g, L) { // more critical blows: it finds the weak spot, and looks at it
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); x.fillStyle = '#d8cdb4'; x.fillRect(0, 0, 1024, 512); const cx = 512, cy = 256;
  for (let i = 0; i < 46; i++) { let a = R() * 6.283, r = 250 - R() * 40; x.strokeStyle = `rgba(${130 + R() * 50 | 0},20,16,${0.25 + R() * 0.45})`; x.lineWidth = 1 + R() * 3; x.beginPath(); for (let j = 0; j < 12; j++) { x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); a += (R() - 0.5) * 0.24; r -= 9 + R() * 5; } x.stroke(); }
  const ring = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }, ir = x.createRadialGradient(cx, cy, 24, cx, cy, 88); ir.addColorStop(0, '#ffd65a'); ir.addColorStop(0.55, '#c0691a'); ir.addColorStop(1, '#3a1206'); ring(94, '#1c0b05'); ring(86, ir); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; x.strokeStyle = i % 2 ? 'rgba(50,14,2,.4)' : 'rgba(255,220,120,.3)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); x.lineTo(cx + Math.cos(a) * (66 + R() * 18), cy + Math.sin(a) * (66 + R() * 18)); x.stroke(); } x.fillStyle = '#050202'; x.beginPath(); x.ellipse(cx, cy, 17, 52, 0, 0, 7); x.fill();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const eye = new THREE.Group(); g.add(eye); add(eye, new THREE.SphereGeometry(0.56, 48, 32).rotateY(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }));
  const red = (k, s) => k.set(0x8a2a22).lerp(new THREE.Color(0x3a0a0a), s), nerves = [[0.13, 0, 1], [0.05, 0.5, 0.8], [0.045, -0.6, 0.75]].map(([r, o, l]) => { const m = limb(22, 9, (s) => r * (1 - s * 0.55), 1, red, wetSkin(0xffffff)); m.o = [o, l]; g.add(m); return m; });
  g.position.y = -0.12; L.color.set(0xffc890); const look = (n) => [Math.sin(n * 12.9898) * 0.62, Math.sin(n * 78.233) * 0.3];
  return (t) => { const n = Math.floor(t / 0.9), k = Math.min(1, (t / 0.9 % 1) * 7), e = k * k * (3 - 2 * k), a = n % 3 === 2 ? [0, 0] : look(n), b = (n + 2) % 3 === 2 ? [0, 0] : look(n - 1); eye.rotation.y = b[0] + (a[0] - b[0]) * e; eye.rotation.x = b[1] + (a[1] - b[1]) * e; eye.position.y = Math.sin(t * 1.7) * 0.03;
    for (const m of nerves) m.bend((s, p) => p.set(Math.sin(eye.rotation.y) * -0.4 * (1 - s) + m.o[0] * s + Math.sin(s * 5 - t * 2) * 0.07 * s, -0.12 - s * 0.62 * m.o[1], -0.46 + s * 0.35)); };
}
function ashHeart(g, L) { // more health: burned to ash, and it will not stop
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { let px = R() * 512, py = R() * 512, a = R() * 6.283; for (const [w, f] of [[9, 'rgba(120,26,4,.5)'], [3, '#ffa040']]) { let X = px, Y = py, A = a; const s0 = s; x.strokeStyle = f; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); for (let j = 0; j < 9; j++) { A += (R() - 0.5) * 1.5; X += Math.cos(A) * 19; Y += Math.sin(A) * 19; x.lineTo(X, Y); } x.stroke(); if (w > 5) s = s0; } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; const ash = new THREE.MeshStandardMaterial({ color: 0x5c5650, roughness: 0.95, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1 });
  const h = new THREE.SphereGeometry(0.6, 56, 40), a = h.attributes.position; for (let i = 0; i < a.count; i++) { let X = a.getX(i), Y = a.getY(i), Z = a.getZ(i); const n = 1 + 0.035 * Math.sin(X * 13 + Y * 7) * Math.sin(Z * 11 - Y * 5), w = 0.62 + 0.5 * clamp((Y + 0.6) / 1.1, 0, 1); a.setXYZ(i, (X * w - (0.6 - Y) * 0.16 + 0.08) * n, Y * 1.12 * n - Math.exp(-((X - 0.06) ** 2) * 60) * 0.1 * clamp(Y * 3, 0, 1), Z * w * 0.86 * n); } h.computeVertexNormals();
  const beat = new THREE.Group(); g.add(beat); add(beat, h, ash); for (const [p, r] of [[[V(0.02, 0.5), V(0.02, 0.78), V(0.2, 0.96), V(0.42, 0.9), V(0.5, 0.72)], 0.12], [[V(-0.18, 0.46), V(-0.24, 0.72), V(-0.36, 0.92)], 0.09], [[V(0.3, 0.34, 0.1), V(0.46, 0.5, 0.12), V(0.62, 0.52, 0.1)], 0.075]]) add(beat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 24, r, 14), std(0x4c4640, 0.95, 0, { side: THREE.DoubleSide }));
  g.position.y = -0.14; g.scale.setScalar(0.92); L.color.set(0xff8040);
  return (t) => { const c = t * 1.15 % 1, b = Math.exp(-c * 11) + 0.65 * Math.exp(-Math.max(0, c - 0.24) * 13) * (c > 0.24); beat.scale.set(1 + 0.07 * b, 1 - 0.03 * b, 1 + 0.07 * b); ash.emissiveIntensity = 0.5 + 2.6 * b; L.intensity = 2.5 + 7 * b; g.rotation.y = -0.25 + Math.sin(t * 0.5) * 0.3; };
}
function ferryCoin(g, L) { // more essence: the coin for the ferryman, spun and never paid
  const rim = std(0xa8782c, 0.32, 0.9), old = std(0x6a4a20, 0.55, 0.8), c = new THREE.Group(); g.add(c);
  add(c, lathe([[0, -0.05], [0.56, -0.05], [0.6, -0.075], [0.66, -0.07], [0.68, 0], [0.66, 0.07], [0.6, 0.075], [0.56, 0.05], [0, 0.05]], 60).rotateX(Math.PI / 2), rim);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; for (const s of [1, -1]) add(c, new THREE.SphereGeometry(0.018, 8, 6), old, Math.cos(a) * 0.55, Math.sin(a) * 0.55, s * 0.055); }
  for (const s of [1, -1]) { // a skull on both faces, so nobody can win the toss
    const f = new THREE.Group(); f.position.z = s * 0.05; if (s < 0) f.rotation.y = Math.PI; c.add(f);
    add(f, new THREE.SphereGeometry(0.27, 30, 20).scale(1, 0.95, 0.24), rim, 0, 0.1); add(f, new THREE.BoxGeometry(0.27, 0.2, 0.08), rim, 0, -0.17, 0.01);
    for (const e of [1, -1]) add(f, new THREE.SphereGeometry(0.075, 16, 12).scale(1, 1.1, 0.5), std(0x140c06, 1), e * 0.11, 0.07, 0.05); add(f, new THREE.ConeGeometry(0.035, 0.08, 3).scale(1, 1, 0.5), std(0x140c06, 1), 0, -0.05, 0.05);
    for (let i = -2; i < 3; i++) add(f, new THREE.BoxGeometry(0.012, 0.15, 0.02), std(0x140c06, 1), i * 0.05, -0.2, 0.05);
  }
  const water = add(g, new THREE.CylinderGeometry(1.15, 1.15, 0.04, 50), wetSkin(0x0c2a24, { roughness: 0.12 }), 0, -0.77); water.scale.z = 0.9; L.color.set(0x8dffb0); L.position.set(0.3, 0.2, 1.5);
  return (t) => { const k = cycle(t, 3.4), up = k < 0.7 ? k / 0.7 : 1, h = Math.sin(up * Math.PI) * 0.42; c.position.y = 0.02 + h; c.rotation.set(0, t * 1.3, 0); c.rotation.x = up < 1 ? up * Math.PI * 4 : 0; L.intensity = 5 + Math.sin(t * 11) * 0.4; };
}
function mothWing(g, L) { // gifts come back sooner: a moth that never rests
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#4e3c28'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(${i % 2 ? '40,26,16' : '170,140,96'},0.16)`; const a = i * 0.618 * 6.283; x.beginPath(); x.moveTo(20, 256); x.lineTo(20 + Math.cos(a) * 560, 256 + Math.sin(a) * 560); x.stroke(); }
  for (const [px, py, r] of [[300, 330, 74], [250, 130, 50]]) for (const [k, f] of [[1, '#2a1a10'], [0.78, '#a8742c'], [0.55, '#2a1008'], [0.28, '#9dffb0']]) { x.fillStyle = f; x.beginPath(); x.arc(px, py, r * k, 0, 7); x.fill(); } x.fillStyle = 'rgba(30,18,10,.75)'; x.fillRect(452, 0, 60, 512);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x3a2a14, emissiveIntensity: 0.5 });
  const wing = (P) => { const s = new THREE.Shape(); s.moveTo(0, 0); for (const q of P) s.bezierCurveTo(...q); const geo = new THREE.ShapeGeometry(s, 20), p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i); u.setXY(i, X / 1.05, (Y + 0.65) / 1.5); p.setZ(i, 0.1 * Math.sin(X * 3) - 0.05 * Y * Y); } geo.computeVertexNormals(); return geo; };
  const fore = wing([[0.1, 0.5, 0.6, 0.86, 1.02, 0.78], [0.98, 0.5, 0.86, 0.26, 0.72, 0.06], [0.5, -0.04, 0.2, -0.06, 0, 0]]), hind = wing([[0.3, 0.02, 0.66, 0.05, 0.72, -0.16], [0.74, -0.5, 0.42, -0.72, 0.26, -0.6], [0.12, -0.44, 0.04, -0.2, 0, 0]]);
  const m = new THREE.Group(); g.add(m); m.rotation.x = -0.35; const W = [1, -1].map(s => { const w = new THREE.Group(); w.scale.x = s; m.add(w); add(w, hind, mat, 0.03, -0.02, -0.02); add(w, fore, mat, 0.03, 0.05); return w; });
  const fur = std(0x5a452c, 1); add(m, new THREE.SphereGeometry(0.13, 20, 16).scale(1, 1.3, 1), fur, 0, 0.12, 0.03); for (let i = 0; i < 6; i++) add(m, new THREE.SphereGeometry(0.105 - i * 0.011, 16, 12), std(i % 2 ? 0x7a6038 : 0x3a2a1a, 1), 0, -0.04 - i * 0.085, 0.02); add(m, new THREE.SphereGeometry(0.08, 16, 12), fur, 0, 0.31, 0.05);
  for (const s of [1, -1]) { add(m, new THREE.SphereGeometry(0.03, 10, 8), wetSkin(0x100806), s * 0.055, 0.33, 0.1); add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.03, 0.37, 0.06), V(s * 0.14, 0.52, 0.1), V(s * 0.3, 0.6, 0.08)]), 14, 0.012, 6), fur); }
  L.color.set(0x9dffb0); L.position.set(0, 0.7, 1.5);
  return (t) => { const b = t % 4 < 2.6 ? Math.sin(t * 15) * 0.55 + 0.25 : 0.12 + Math.sin(t * 2) * 0.1; W.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * b; }); m.position.set(Math.sin(t * 1.1) * 0.1, 0.05 + Math.sin(t * 2.3) * 0.07, 0); m.rotation.z = Math.sin(t * 0.9) * 0.12; };
}
function gallowsHand(g, L) { // thrown foes are hurt more: a hanged man's hand that still wants to grip
  const dead = wetSkin(0x54573f, { roughness: 0.6, clearcoat: 0.35 }), nail = std(0x1c140c, 0.4), arm = new THREE.Group(); g.add(arm); arm.position.y = -0.5;
  add(arm, lathe([[0.17, -0.3], [0.15, 0], [0.17, 0.2], [0.2, 0.32], [0.1, 0.42], [0, 0.44]], 26).scale(1, 1, 0.72), dead); add(arm, new THREE.SphereGeometry(0.27, 28, 20).scale(1.02, 1.12, 0.42), dead, 0, 0.5); for (let i = 0; i < 4; i++) add(arm, new THREE.CapsuleGeometry(0.03, 0.24, 4, 8), dead, -0.14 + i * 0.09, 0.56, 0.085).rotation.z = 0.14 - i * 0.1;
  for (let i = 0; i < 4; i++) add(arm, new THREE.TorusGeometry(0.185, 0.032, 10, 30).rotateX(Math.PI / 2).scale(1, 1, 0.8), std(0x9a8252, 0.95), 0, -0.02 + i * 0.058); const tail = limb(16, 8, () => 0.03, 1, (k) => k.set(0x9a8252), std(0xffffff, 0.95)); arm.add(tail);
  const F = [[-0.2, 0.68, 0.2, 0.17], [-0.07, 0.74, 0.24, 0.05], [0.07, 0.73, 0.23, -0.05], [0.19, 0.66, 0.18, -0.18]].map(([x, y, l, tilt]) => { const J = []; let at = new THREE.Group(); at.position.set(x, y, 0); at.rotation.z = tilt; arm.add(at); for (let j = 0; j < 3; j++) { const n = new THREE.Group(); if (j) n.position.y = l * (1.05 - j * 0.12); at.add(n); const q = l * (1 - j * 0.14); add(n, new THREE.CapsuleGeometry(0.055 - j * 0.009, q * 0.95, 6, 12), dead, 0, q / 2); add(n, new THREE.SphereGeometry(0.068 - j * 0.008, 12, 10), dead); if (j === 2) add(n, new THREE.SphereGeometry(0.036, 10, 8).scale(1, 1.6, 0.5), nail, 0, q * 0.95, -0.045); J.push(n); at = n; } return J; });
  const th = new THREE.Group(); th.position.set(0.22, 0.42, 0.05); arm.add(th); th.rotation.z = -0.85; add(th, new THREE.CapsuleGeometry(0.07, 0.2, 6, 12), dead, 0, 0.13); const t2 = new THREE.Group(); t2.position.y = 0.28; th.add(t2); add(t2, new THREE.CapsuleGeometry(0.058, 0.15, 6, 12), dead, 0, 0.09);
  g.rotation.y = -0.25; L.color.set(0xffb070);
  return (t) => { const c = cycle(t, 3.2), k = c < 0.45 ? 0.15 + 0.05 * Math.sin(t * 5) : c < 0.55 ? (c - 0.45) * 10 : c < 0.85 ? 1 : 1 - (c - 0.85) / 0.15 * 0.85; F.forEach((J, i) => J.forEach((n, j) => { n.rotation.x = k * (j ? 1.35 : 1.05) + Math.sin(t * 3 + i) * 0.03; })); th.rotation.y = -k * 0.9; t2.rotation.z = k * 0.8; arm.rotation.z = Math.sin(t * 1.2) * 0.07; arm.position.x = c > 0.55 && c < 0.85 ? Math.sin(t * 60) * 0.012 : 0;
    tail.bend((s, p) => p.set(-0.16 - 0.16 * s, 0.05 - s * 0.36, 0.1 + 0.05 * Math.sin(s * 5 + t * 2))); };
}
const MAKE = { ferryCoin, mothWing, gallowsHand, youth: hourglass, essence: fireBowl, xp: loreBook, saintBone: candles, bellShard, hookChain, choirTongue, rivalEye, ashHeart };

// ---------- the windows ----------
let GL = null; const SEEN = new Map();
function renderer() {
  if (GL) return GL;
  GL = new THREE.WebGLRenderer({ antialias: !GFX.low, alpha: true, preserveDrawingBuffer: true }); GL.debug.checkShaderErrors = false; // (it makes the browser wait: js/engine/render.js)
  GL.outputColorSpace = THREE.SRGBColorSpace; GL.toneMapping = THREE.ACESFilmicToneMapping; GL.toneMappingExposure = 1.2; GL.setClearColor(0, 0); GL.setPixelRatio(1);
  return GL;
}
function scene(kind) {
  if (SEEN.has(kind)) return SEEN.get(kind);
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 340 / 300, 0.1, 30), g = new THREE.Group(), L = new THREE.PointLight(0xffa050, 6, 6); cam.position.set(0, 0.55, 4.6); cam.lookAt(0, 0.1, 0); L.position.set(0, 1.2, 1.4);
  s.add(new THREE.HemisphereLight(0x8a94ac, 0x5a4028, 1.7), L, g); for (const [c, i, ...p] of [[0xffc488, 3.4, -3, 3, 4], [0x8fb0e8, 2.2, 4, 1.5, -2]]) { const d = new THREE.DirectionalLight(c, i); d.position.set(...p); s.add(d); }
  if (kind !== 'hookChain' && kind !== 'bellShard') add(s, new THREE.CylinderGeometry(1.25, 1.35, 0.14, 40), std(0x3a3632, 0.95), 0, -0.86);
  const v = { s, cam, tick: (MAKE[kind] || candles)(g, L) }; v.tick(0); SEEN.set(kind, v); return v;
}
// Draws each gift into the canvas of its card until the cards are gone. The one under the pointer moves at full speed, the others
// at half of it, and on Low graphics slower still. A window stays dark until its thing is ready, so nothing waits for it.
export function showGifts(canvases, kinds) {
  let views; try { const r = renderer(); views = kinds.map(scene); const k = GFX.low ? 0.7 : 1; canvases.forEach(c => { c.width = 340 * k; c.height = 300 * k; c.parentNode.classList.add('dark'); }); r.setSize(canvases[0].width, canvases[0].height, false); } catch (e) { console.warn('gifts: no windows', e); return; }
  const t0 = performance.now(), last = canvases.map(() => -1e9), ready = canvases.map(() => false), gap = GFX.low ? [50, 110] : [0, 30];
  views.forEach((v, i) => GL.compileAsync(v.s, v.cam).catch(() => {}).then(() => { ready[i] = true; canvases[i].parentNode?.classList.remove('dark'); }));
  const loop = () => {
    if (!canvases[0].isConnected) return; const now = performance.now();
    canvases.forEach((c, i) => { if (!ready[i] || now - last[i] < gap[c.closest('.gift')?.matches(':hover, .took') ? 0 : 1]) return; last[i] = now; views[i].tick((now - t0) / 1000); GL.render(views[i].s, views[i].cam); const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(GL.domElement, 0, 0); });
    requestAnimationFrame(loop);
  };
  loop();
}
