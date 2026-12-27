// Three Tolls, the film: what is built only for it. A great bell on its beam, chains, sparks, fog, motes, and the Lord's Eye seen from near.
import * as THREE from 'three';
import { sculptMat, partMesh } from '../sculpt/look.js';

export const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296 * 2 - 1; };
export function noise(x, y = 0, z = 0) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), s = (v) => v * v * (3 - 2 * v), u = s(x - a), v = s(y - b), w = s(z - c);
  const L = (d, e) => mix(h3(a, b + d, c + e), h3(a + 1, b + d, c + e), u); return mix(mix(L(0, 0), L(1, 0), v), mix(L(0, 1), L(1, 1), v), w);
}
export const fbm = (x, y = 0, z = 0) => noise(x, y, z) * 0.55 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.16;
const rgb = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], lerp3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const PAT = { mail: 1, wood: 3, metal: 4, skin: 5, cloth: 6, stone: 7, leather: 8, wet: 13, gold: 14 };

// a mesh of the game's own look from a grid of points: P(i, j) -> [x, y, z], C(i, j) -> [r, g, b, pattern]
function grid(nu, nv, P, C, flip = false) {
  const n = nu * nv, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), pat = new Float32Array(n), idx = new Uint32Array((nu - 1) * (nv - 1) * 6);
  for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++, k++) { const p = P(i, j), c = C(i, j, p); pos.set(p, k * 3); col[k * 3] = clamp(c[0]); col[k * 3 + 1] = clamp(c[1]); col[k * 3 + 2] = clamp(c[2]); pat[k] = c[3]; }
  let o = 0; for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1; idx.set(flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d], o); o += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aPat', new THREE.BufferAttribute(pat, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); return g;
}
// closes the seam of a turned shape: the first and the last column share one normal
function seam(g, nu, nv) { const N = g.attributes.normal; for (let j = 0; j < nv; j++) { const a = j * nu, b = a + nu - 1, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g; }
export function paint(g, hex, pat, k = 0.25, f = 6) { // colour and pattern for a plain geometry
  const P = g.attributes.position, c0 = rgb(hex), n = P.count, col = new Float32Array(n * 3), pt = new Float32Array(n).fill(pat);
  for (let i = 0; i < n; i++) { const s = 1 + k * fbm(P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); for (let c = 0; c < 3; c++) col[i * 3 + c] = clamp(c0[c] * s); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aPat', new THREE.BufferAttribute(pt, 1)); return g;
}
const mesh = (g, m) => { const o = partMesh(g, m ? { mat: m } : {}); o.castShadow = o.receiveShadow = true; return o; };

// ---------- the great bell ----------
export const BELL_H = 2.3;
const PROFILE = new THREE.CatmullRomCurve3([[1.2, 0], [1.205, 0.07], [1.13, 0.17], [1.0, 0.36], [0.875, 0.66], [0.79, 1.0], [0.735, 1.35], [0.7, 1.66], [0.655, 1.87], [0.54, 2.05], [0.34, 2.17], [0.001, 2.21]].map(([r, y]) => V(r, y, 0)), false, 'centripetal');
export const bellR = (() => { const T = Array.from({ length: 400 }, (_, i) => PROFILE.getPoint(i / 399)); return (y) => { let i = 1; while (i < 399 && T[i].y < y) i++; const a = T[i - 1], b = T[i]; return mix(a.x, b.x, clamp((y - a.y) / (b.y - a.y || 1))); }; })();
// o: patina 0..1 (how green), base colour, crack: the angle where it is split (0 = +x, PI/2 = to the camera), seed
export function greatBell({ patina = 0.5, base = 0x8a6430, crack = 1.2, seed = 1, wax = 0 } = {}) {
  const NU = 721, NV = 430, green = rgb(0x4d6e62), bz = rgb(base), dark = rgb(0x1c130c), bright = rgb(0xd9a85a);
  const pts = Array.from({ length: NV }, (_, j) => PROFILE.getPointAt(j / (NV - 1)));
  const path = []; { const r = rng(seed * 31 + 5); let a = 0; for (let y = -0.03, i = 0; y < 1.75; y += 0.11 + r() * 0.1, i++) { path.push([a, y]); a += (i % 2 ? 1 : -1) * (0.03 + r() * 0.075) + (r() - 0.5) * 0.03; } }
  const crackAt = (y) => { let i = 1; while (i < path.length - 1 && path[i][1] < y) i++; const [a, p] = path[i - 1], [b, q] = path[i]; return mix(a, b, clamp((y - p) / (q - p))); };
  const top = path.at(-1)[1], H = new Float32Array(NU * NV);
  const ridge = (y, at, w) => smooth(w, w * 0.35, Math.abs(y - at));
  const relief = (a, y) => {
    let d = 0; for (const [at, w, k] of [[0.055, 0.03, 0.022], [0.235, 0.014, 0.016], [0.275, 0.022, 0.026], [0.32, 0.012, 0.014], [0.62, 0.016, 0.02], [0.655, 0.009, 0.012], [1.34, 0.01, 0.012], [1.375, 0.018, 0.022], [1.62, 0.02, 0.026], [1.665, 0.01, 0.014], [1.9, 0.016, 0.02]]) d += k * ridge(y, at, w);
    { // an arcade of pointed arches round the waist, a hooded figure in every second one
      const n = 14, q = ((a / TAU * n) % 1 + 1) % 1 - 0.5, id = Math.floor(((a / TAU * n) % n + n) % n), w = TAU * bellR(1) / n, x = Math.abs(q) * w, s = 1.02;
      const arch = y < s ? Math.abs(x - 0.155) : Math.abs(Math.hypot(x + 0.09, y - s) - 0.245); if (y > 0.68 && y < 1.31) { d += 0.022 * smooth(0.024, 0.008, arch) * (y > s && x > 0.17 ? 0 : 1); d += 0.012 * smooth(0.012, 0.004, Math.abs(x - 0.188)) * (y < 1.12 ? 1 : 0); }
      const inside = y < s ? x < 0.14 : Math.hypot(x + 0.09, y - s) < 0.225;
      if (inside && y > 0.68) { d -= 0.012; if (id % 2 === 0) { const b = smooth(0.03, -0.02, x - mix(0.115, 0.055, clamp((y - 0.7) / 0.3))) * smooth(1.05, 0.98, y), hd = smooth(0.062, 0.03, Math.hypot(x, (y - 1.04) * 0.85)); d += 0.034 * Math.max(b * (0.75 + 0.25 * Math.cos(x * 90)), hd) - 0.02 * smooth(0.032, 0.018, Math.hypot(x, (y - 1.03) * 0.8)); }
        else { const e = Math.hypot(x / 0.1, (y - 0.98) / 0.045); d += 0.02 * smooth(1.15, 0.95, e) - 0.014 * smooth(0.55, 0.4, Math.hypot(x / 0.045, (y - 0.98) / 0.04)); d += 0.014 * smooth(0.02, 0.006, x) * (y < 0.9 && y > 0.7 ? 1 : 0) + 0.014 * smooth(0.02, 0.006, Math.abs(y - 0.8)) * (x < 0.06 ? 1 : 0); } }
    }
    { // two lines of letters nobody can read
      for (const [y0, hh, n] of [[0.47, 0.055, 52], [1.5, 0.05, 40]]) { const v = (y - y0) / hh; if (Math.abs(v) > 1) continue; const c = ((a / TAU * n) % n + n) % n, i = Math.floor(c), u = (c - i - 0.5) * 2, q = h3(i, seed, 3), p = h3(i, seed, 9); if (Math.abs(u) > 0.78 || q > 0.8) continue;
        const s = Math.min(Math.abs(u + 0.5), Math.abs(u - 0.45) + (p > 0 ? 0 : 9), Math.abs(v - q * u * 0.9) * 0.8, Math.abs(Math.abs(v) - 0.85) + (p > 0.3 ? 9 : 0)); d += 0.013 * smooth(0.26, 0.1, s); }
    }
    { const n = 9, q = ((a / TAU * n) % 1 + 1) % 1 - 0.5, x = Math.abs(q) * TAU * bellR(1.76) / n, e = Math.hypot(x, (y - 1.765) * 1.1); d += 0.03 * smooth(0.075, 0.03, e) * (0.7 + 0.3 * Math.cos(Math.atan2(y - 1.765, x) * 8)); } // roses on the shoulder
    return d;
  };
  const chip = (a) => 0.02 + 0.16 * smooth(0.18, 0.75, noise(Math.cos(a) * 3.1 + 5, Math.sin(a) * 3.1, seed)) + 0.05 * smooth(0.0, 0.7, noise(Math.cos(a) * 11, Math.sin(a) * 11, seed + 4));
  const crackD = (a, y) => { let d = ((a - crack) % TAU + TAU) % TAU; if (d > Math.PI) d -= TAU; return Math.abs(d - crackAt(y)); };
  const outer = seam(grid(NU, NV, (i, j) => {
    const a = i / (NU - 1) * TAU, p = pts[j], n = PROFILE.getTangentAt(j / (NV - 1)), nx = n.y, ny = -n.x; let y = p.y, d = relief(a, y) + 0.012 * fbm(Math.cos(a) * 4, y * 4, Math.sin(a) * 4 + seed);
    const c = crackD(a, y), w = 0.012 + 0.02 * smooth(1.2, 0, y); if (y < top) d -= 0.07 * smooth(w * 1.9, w * 0.5, c); H[j * NU + i] = d;
    const bite = chip(a); y = Math.max(y, mix(bite, y, smooth(0, 0.34, y)));
    const r = p.x + nx * d; return [Math.cos(a) * r, y + ny * d, Math.sin(a) * r];
  }, (i, j, p) => {
    const a = i / (NU - 1) * TAU, y = pts[j].y, d = H[j * NU + i], x = Math.cos(a), z = Math.sin(a);
    const run = fbm(x * 6 + 3, y * 0.9 + seed, z * 6), blot = fbm(x * 3, y * 2.2, z * 3 + seed * 2), g = patina * smooth(-0.35, 0.5, run + blot * 0.7 + 0.25 * smooth(0.02, -0.01, d));
    let c = lerp3(bz, bz.map(v => v * 0.55), smooth(0.1, 0.6, blot + 0.2)); c = lerp3(c, bright, 0.55 * smooth(0.016, 0.034, d) * (1 - g * 0.8)); c = lerp3(c, green.map(v => v * (0.75 + 0.35 * fbm(x * 14, y * 14, z * 14))), g); c = lerp3(c, dark, 0.75 * smooth(0.006, -0.014, d)); c = lerp3(c, dark, 0.6 * smooth(0.22, 0, y) * smooth(-0.2, 0.4, run));
    if (y < top) c = lerp3(c, [0.03, 0.02, 0.015], smooth(0.05, 0.012, crackD(a, y)));
    return [...c, PAT.gold];
  }, false), NU, NV);
  const NVi = 90, inner = seam(grid(361, NVi, (i, j) => { const a = i / 360 * TAU, y0 = j / (NVi - 1) * 1.98, r = Math.max(0.01, bellR(y0) - 0.13 - 0.03 * smooth(0.3, 0, y0)), y = Math.max(y0, mix(chip(a), y0, smooth(0, 0.34, y0))); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, (i, j) => { const y = j / (NVi - 1), k = 0.55 - 0.45 * smooth(0, 0.5, y); return [...bz.map(v => v * k), PAT.metal]; }, true), 361, NVi);
  const lip = seam(grid(721, 5, (i, j) => { const a = i / 720 * TAU, k = j / 4, y = Math.max(0, chip(a)), r = mix(bellR(0) + relief(a, 0), bellR(0) - 0.16, k); return [Math.cos(a) * r, y - 0.015 * Math.sin(k * Math.PI), Math.sin(a) * r]; }, (i) => [...bz.map(v => v * (0.75 + 0.3 * noise(i * 0.3))), PAT.gold], true), 721, 5);
  const bell = new THREE.Group(), body = new THREE.Group(); bell.add(body); body.add(mesh(outer), mesh(inner), mesh(lip));
  // fire in the crack: a ribbon that lies in it, lit from the blow outward
  const rib = []; const NS = 160; for (let i = 0; i <= NS; i++) { const y = mix(0.02, top, i / NS), a = crack + crackAt(y), w = (0.015 + 0.02 * smooth(1.2, 0, y)) * (0.7 + 0.5 * noise(i * 0.4)) * smooth(top, top - 0.25, y); rib.push([a - w, a + w, y]); }
  const fg = new THREE.BufferGeometry(), fp = [], fk = [], fi = []; rib.forEach(([a, b, y], i) => { const r = bellR(y) + 0.006; for (const [q, s] of [[a, -1], [(a + b) / 2, 0], [b, 1]]) { fp.push(Math.cos(q) * (r - (s ? 0 : 0.012)), Math.max(y, chip(q)), Math.sin(q) * (r - (s ? 0 : 0.012))); fk.push(i / NS, s); } if (i) { const k = i * 3; fi.push(k - 3, k - 2, k, k - 2, k + 1, k, k - 2, k - 1, k + 1, k - 1, k + 2, k + 1); } });
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('k', new THREE.Float32BufferAttribute(fk, 2)); fg.setIndex(fi);
  const fire = new THREE.Mesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uTo: { value: 0 } }, vertexShader: 'attribute vec2 k; varying vec2 q; void main(){ q=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float uK, uTo; void main(){ float e=1.-abs(q.y), a=smoothstep(uTo, uTo-.12, q.x)*uK; gl_FragColor=vec4(mix(vec3(1.,.16,.02), vec3(1.,.72,.3), e*e)*(.4+e*3.2)*a, 1.); }' }));
  body.add(fire);
  // its crown: loops of bronze over the shaft
  const loop = new THREE.TorusGeometry(0.17, 0.05, 12, 28); for (let i = 0; i < 3; i++) { const l = mesh(paint(loop.clone(), base, PAT.gold, 0.4, 5)); l.position.y = 2.3; l.rotation.y = i * Math.PI / 3; l.scale.y = 1.25; body.add(l); }
  // clapper
  const cl = new THREE.Group(); cl.position.y = 1.85; const rod = mesh(paint(new THREE.CylinderGeometry(0.035, 0.05, 1.75, 12, 10), 0x2c2825, PAT.metal)); rod.position.y = -0.87; const ball = mesh(paint(new THREE.SphereGeometry(0.2, 40, 28), 0x4a3a28, PAT.metal, 0.4)); ball.position.y = -1.82; ball.scale.y = 1.15; const tail = mesh(paint(new THREE.CylinderGeometry(0.05, 0.075, 0.22, 14), 0x35302b, PAT.metal)); tail.position.y = -2.1; cl.add(rod, ball, tail); bell.add(cl);
  Object.assign(bell.userData, { body, clapper: cl, fire: fire.material.uniforms }); return bell;
}

// ---------- the beam it hangs on ----------
function timber(w, h, d, hex = 0x4a3524, seed = 0) {
  const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w * 14), 8, 8), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = fbm(x * 1.6 + seed, y * 7, z * 7) * 0.035 + noise(x * 5, y * 16 + seed, z * 16) * 0.014, e = 1 - 0.05 * smooth(0.36, 0.5, Math.abs(y / h)) * smooth(0.36, 0.5, Math.abs(z / d)); P.setXYZ(i, x + n * 0.6, y * e + n, z * e + n); }
  g.computeVertexNormals(); return mesh(paint(g, hex, PAT.wood, 0.45, 3));
}
export function yoke(len = 4.4) {
  const g = new THREE.Group(), b = timber(len, 0.46, 0.46); b.position.y = 0.2; g.add(b); const iron = 0x3a3532;
  for (const x of [-0.42, 0.42]) { const s = mesh(paint(new THREE.TorusGeometry(0.335, 0.05, 8, 4), iron, PAT.metal, 0.3)); s.geometry.rotateZ(Math.PI / 4); s.rotation.y = Math.PI / 2; s.position.set(x, 0.2, 0); s.scale.set(1, 1, 2.2); g.add(s); }
  for (const x of [-len / 2 + 0.25, len / 2 - 0.25]) { const s = mesh(paint(new THREE.TorusGeometry(0.335, 0.05, 8, 4), iron, PAT.metal, 0.3)); s.geometry.rotateZ(Math.PI / 4); s.rotation.y = Math.PI / 2; s.position.set(x, 0.2, 0); s.scale.set(1, 1, 3); g.add(s); }
  return g;
}

// ---------- chains ----------
const LINK = (() => { const p = new THREE.CurvePath(), s = 0.62, r = 0.42; const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; pts.push(V(Math.cos(a) * r, Math.sin(a) * r + (Math.sin(a) > 0 ? s : -s) * 0.5, 0)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 0.135, 8, true); })();
export function chain(points, w = 0.16, hex = 0x4b443e) { // links along a line; userData.lay(points) moves them
  const n0 = 220, geo = paint(LINK.clone(), hex, PAT.metal, 0.5, 2), mat = sculptMat(), im = new THREE.InstancedMesh(geo, mat, n0); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  const patched = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => { patched(sh); }; const o = new THREE.Object3D(), up = V(0, 1, 0), q = new THREE.Quaternion(), tw = new THREE.Quaternion();
  im.userData.lay = (P) => { const c = new THREE.CatmullRomCurve3(P), L = c.getLength(), n = Math.min(n0, Math.round(L / (w * 1.12))); im.count = n; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; o.position.copy(c.getPointAt(k)); q.setFromUnitVectors(up, c.getTangentAt(k)); tw.setFromAxisAngle(up, i % 2 ? Math.PI / 2 : 0); o.quaternion.copy(q).multiply(tw); o.scale.setScalar(w); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; };
  im.userData.lay(points); return im;
}
export const sag = (a, b, d, n = 9) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1); return a.clone().lerp(b, k).add(V(0, -Math.sin(k * Math.PI) * d, 0)); });

// ---------- air ----------
const NOISE = `float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return v; }`;
export function fogCard(w, h, color, k, seed = 0, add = false) { // a drifting bank of mist, soft at its edges
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) }, uK: { value: k }, uS: { value: seed }, uR: { value: w / h } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uT,uK,uS,uR; uniform vec3 uC; ${NOISE}
    void main(){ vec2 p=vec2(u.x*uR,u.y)*1.7+uS; float a=fb(p+vec2(uT*.10,uT*.02)+fb(p*1.3-uT*.05)*.9); a=smoothstep(.34,.86,a); vec2 e=smoothstep(vec2(0.),vec2(.34),u)*smoothstep(vec2(0.),vec2(.34),1.-u); gl_FragColor=vec4(uC, a*e.x*e.y*uK); }` }));
  m.renderOrder = 4; m.tick = (t) => { m.material.uniforms.uT.value = t; }; return m;
}
export function motes(n, box, color, size, seed = 1, rise = 0.25) { // ash and dust in the light, closed form in t
  const r = rng(seed), g = new THREE.BufferGeometry(), a = [], b = []; for (let i = 0; i < n; i++) { a.push(r(), r(), r()); b.push(r(), r()); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('b', new THREE.Float32BufferAttribute(b, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) }, uA: { value: V(...box[0]) }, uB: { value: V(...box[1]) }, uZ: { value: size }, uW: { value: rise }, uGust: { value: 0 } },
    vertexShader: 'attribute vec2 b; uniform float uT,uZ,uW,uGust; uniform vec3 uA,uB; varying float k; void main(){ vec3 p=position; p.x+=uT*.022*(b.x-.3)+sin(uT*.8+b.y*40.)*.008+uGust*(.02+.05*b.x); p.y+=uT*.03*uW*(.4+b.y)/.25+sin(uT*1.1+b.x*30.)*.01; p=mix(uA,uB,fract(p)); vec4 v=modelViewMatrix*vec4(p,1.); k=(.35+.65*abs(sin(uT*(1.+b.x*2.)+b.y*50.)))*(.25+.75*b.x*b.x); gl_Position=projectionMatrix*v; gl_PointSize=clamp(uZ*(.4+b.x*b.x*1.6)/-v.z*1080.,1.,26.); }',
    fragmentShader: 'uniform vec3 uC; varying float k; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uC*k*pow(max(0.,1.-d),1.6),1.); }' }));
  m.frustumCulled = false; m.renderOrder = 6; m.tick = (t) => { m.material.uniforms.uT.value = t; }; return m;
}

// ---------- the blow: sparks, a ring of pressure, a flash; all of it a plain function of the time since the blow ----------
export function impact(at, n, seed, dir, k = 1) {
  const g = new THREE.Group(); g.position.copy(at); const r = rng(seed), S = [];
  for (let i = 0; i < n; i++) { const d = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().addScaledVector(dir, 0.55 + r() * 0.7).normalize(), hot = r() ** 2; S.push({ d, v: (2.5 + 15 * hot) * k, w: 0.007 + 0.013 * r(), life: 0.22 + 0.95 * r() * (1 - hot * 0.4), l: 0.018 + 0.02 * r(), h: r(), dr: 1.4 + r() * 2.4 }); }
  const N = n * 4, pos = new Float32Array(N * 3), uv = new Float32Array(N * 2), kk = new Float32Array(N * 2), idx = []; for (let i = 0; i < n; i++) { uv.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8); const q = i * 4; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('q', new THREE.BufferAttribute(uv, 2)); sg.setAttribute('k', new THREE.BufferAttribute(kk, 2).setUsage(THREE.DynamicDrawUsage)); sg.setIndex(idx);
  const sm = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 q,k; varying vec2 u,v; void main(){ u=q; v=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u,v; void main(){ float e=1.-u.y*u.y, a=pow(max(0.,u.x),1.4)*e*v.x; gl_FragColor=vec4(mix(vec3(1.,.22,.03),vec3(1.,.82,.5),v.y)*a*(2.2+3.*v.y),1.); }' })); sm.frustumCulled = false; sm.renderOrder = 8; g.add(sm);
  const ringM = () => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uR: { value: 0 }, uK: { value: 0 }, uW: { value: 0.05 }, uC: { value: new THREE.Color(1, 0.72, 0.38) } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uR,uK,uW; uniform vec3 uC; ${NOISE} void main(){ float d=length(u), a=atan(u.y,u.x); float x=(d-uR)/uW; float line=exp(-x*x*(x>0.?9.:1.1)); line*=.25+1.1*n(vec2(a*5.,uR*4.))*n(vec2(a*13.+7.,2.)); gl_FragColor=vec4(uC*line*uK,1.); }` }));
  const rings = [0, 1, 2].map(() => { const m = ringM(); m.renderOrder = 7; g.add(m); return m; });
  const star = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uK,uT; ${NOISE} void main(){ float d=length(u), a=atan(u.y,u.x), edge=max(0.,1.-d); float ray=pow(n(vec2(a*7.+3.,uT*3.)),4.)*3.+pow(n(vec2(a*17.,uT*5.)),6.)*4.; float core=exp(-d*d*150.)*6.+exp(-d*10.)*.9; float an=exp(-abs(u.y)*46.)*exp(-abs(u.x)*2.6)*1.5; gl_FragColor=vec4((vec3(1.,.74,.42)*core+vec3(1.,.5,.18)*(ray*exp(-d*3.6)*.9+an))*edge*uK,1.); }` })); star.scale.setScalar(4.6 * k); star.renderOrder = 9; g.add(star);
  const a = V(), b = V(), side = V(), eye = V();
  g.tick = (t, cam) => {
    g.visible = t >= 0; if (t < 0) return; eye.copy(cam.position).sub(g.position);
    for (const m of [star, ...rings]) m.quaternion.copy(cam.quaternion);
    S.forEach((s, i) => { // drag slows them, their weight pulls them down
      const p = (q, o) => { const u = Math.max(0, q), f = (1 - Math.exp(-s.dr * u)) / s.dr; o.copy(s.d).multiplyScalar(s.v * f); o.y -= 4.9 * u * u * 0.75; if (o.y < -g.position.y + 0.03) o.y = -g.position.y + 0.03; return o; };
      p(t - s.l * (1 + 1.2 * (1 - s.h)), a); p(t, b); const L = 1 - smooth(s.life * 0.55, s.life, t); side.copy(b).sub(a).cross(eye).normalize().multiplyScalar(s.w * (0.5 + 0.5 * L) * k);
      const o = i * 12; pos[o] = a.x - side.x; pos[o + 1] = a.y - side.y; pos[o + 2] = a.z - side.z; pos[o + 3] = a.x + side.x; pos[o + 4] = a.y + side.y; pos[o + 5] = a.z + side.z; pos[o + 6] = b.x - side.x; pos[o + 7] = b.y - side.y; pos[o + 8] = b.z - side.z; pos[o + 9] = b.x + side.x; pos[o + 10] = b.y + side.y; pos[o + 11] = b.z + side.z;
      const heat = clamp(1.15 - t / s.life + s.h * 0.2); for (let j = 0; j < 4; j++) { kk[i * 8 + j * 2] = L; kk[i * 8 + j * 2 + 1] = heat; }
    });
    sg.attributes.position.needsUpdate = sg.attributes.k.needsUpdate = true;
    rings.forEach((m, i) => { const q = t - i * 0.05, R = Math.max(0.01, 13 * (1 - Math.exp(-q * 2.6))); m.visible = q > 0 && q < 0.6; m.scale.setScalar(R * 1.15 + 0.01); const u = m.material.uniforms; u.uR.value = 0.86; u.uW.value = 0.10 + 0.05 * i; u.uK.value = [0.5, 0.26, 0.14][i] * k * Math.exp(-q * 5.2) * smooth(0.6, 0.35, q); });
    star.material.uniforms.uK.value = Math.exp(-t * 13) * 0.62; star.material.uniforms.uT.value = 1 + t; star.visible = t < 0.6;
  };
  return g;
}
export function puffs(at, n, seed, color, k = 1, spread = V(3, 0.6, 1.5)) { // dust thrown up, or steam blown out
  const r = rng(seed), g = new THREE.Group(), L = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: 0 }, uS: { value: r() * 50 }, uT: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform vec3 uC; uniform float uK,uS,uT; ${NOISE} void main(){ float d=length(u); float a=smoothstep(1.,.1,d+(fb(u*1.6+uS+uT*.25)-.5)*1.1); a*=.5+.7*fb(u*2.6-uS); gl_FragColor=vec4(uC*(.7+.5*fb(u*3.+uS)),a*uK); }` })); m.renderOrder = 5; g.add(m); L.push({ m, d: V((r() * 2 - 1) * spread.x, r() * spread.y, (r() * 2 - 1) * spread.z), s: 0.6 + r(), at: r() * 0.12, life: 0.7 + r() * 0.8 }); }
  g.position.copy(at); g.tick = (t, cam) => { g.visible = t > 0; for (const p of L) { const q = t - p.at, f = 1 - Math.exp(-Math.max(0, q) * 2.4); p.m.visible = q > 0 && q < p.life; p.m.quaternion.copy(cam.quaternion); p.m.position.copy(p.d).multiplyScalar(f); p.m.scale.setScalar(p.s * (0.7 + 2.1 * f) * k); p.m.material.uniforms.uK.value = 0.5 * smooth(0, 0.06, q) * (1 - smooth(p.life * 0.25, p.life, q)); p.m.material.uniforms.uT.value = q; } };
  return g;
}
export { NOISE, mesh };
