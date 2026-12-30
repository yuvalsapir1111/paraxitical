// PARAXITICAL — the gifts' looks, the shared kit: pictures drawn in code (runes, seals, an eye, a skull, cracks), materials made of
// light, and small helpers. One family: old church things made of the worm's green light. Each gift has a file of its own in this
// folder; js/engine/fx.js and js/battle/ call them. The 3D look only: ?look=classic keeps the older effects of fx.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { R } from '../render.js';
import { timed, sprite } from '../fx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const out3 = (k) => 1 - (1 - k) ** 3, back = (k) => { const c = 1.9; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; };
// made once, at its first use, and kept: such a shape or material is shared by every cast, so kill() leaves it alone
const SHARED = new WeakSet(), lazy = (f) => { let v; return () => { if (!v) { v = f(); if (typeof v === 'object') SHARED.add(v); } return v; }; };
const G = 0x9dffb0, G2 = 0xc8ffd4, RED = 0xff2214, r1 = (k) => (Math.random() - 0.5) * k;
const _q = new THREE.Quaternion(), _Y = V(0, 1, 0), _m = new THREE.Matrix4(), _s = V(1, 1, 1);

// ---------- pictures drawn in code: runes, a rose window, an eye, a skull, cracks ----------
const RUNES = [[[0, 0, 0, 1], [0, 1, .5, .7], [0, .7, .5, .4]], [[0, 0, 0, 1], [0, 1, .5, .6], [.5, .6, .5, 0]], [[.1, 0, .1, 1], [.1, .75, .55, .5], [.55, .5, .1, .25]], [[0, 0, .5, 1], [0, 1, .5, 0]], [[.25, 0, .25, 1], [.25, 1, 0, .7], [.25, 1, .5, .7]],
  [[0, 0, 0, 1], [.5, 0, .5, 1], [0, .65, .5, .35]], [[.25, 0, .25, 1], [0, .65, .5, .35]], [[.5, 1, 0, .5], [0, .5, .5, 0]], [[0, 0, 0, 1], [0, 1, .5, .8], [.5, .8, 0, .55], [0, .55, .5, 0]], [[.25, 0, .25, 1], [0, .35, .25, .1], [.25, .1, .5, .35]],
  [[0, 0, .25, .5], [.5, 0, .25, .5], [.25, .5, 0, 1], [.25, .5, .5, 1]], [[0, 0, 0, 1], [.5, 0, .5, 1], [0, 1, .5, .5], [.5, 1, 0, .5]], [[.1, 0, .1, 1], [.1, 1, .5, .75], [.1, .5, .5, .25]], [[.5, .8, .25, 1], [.25, 1, 0, .8], [0, .8, .5, .2], [.5, .2, .25, 0], [.25, 0, 0, .2]]];
function rune(g, i, w, h) { g.beginPath(); for (const [a, b, c, d] of RUNES[i % RUNES.length]) { g.moveTo((a - .25) * w * 2, (0.5 - b) * h); g.lineTo((c - .25) * w * 2, (0.5 - d) * h); } g.stroke(); }
function paint(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (!o.clear) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); } g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; if (o.glow) { g.shadowColor = '#fff'; g.shadowBlur = o.glow; } draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (o.wrap) t.wrapS = THREE.RepeatWrapping; return t;
}
const circle = (g, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
const TX = {
  ring: lazy(() => paint(512, 512, (g) => { g.translate(256, 256); circle(g, 236, 7); circle(g, 224, 2); circle(g, 172, 4); circle(g, 160, 1.5); g.lineWidth = 4.5;
    for (let i = 0; i < 20; i++) { g.save(); g.rotate(i / 20 * TAU); g.translate(0, -198); rune(g, i * 5 + 1, 13, 32); g.restore(); }
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * TAU); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -224); g.lineTo(0, i % 3 ? -229 : -234); g.stroke(); g.restore(); } }, { glow: 9 })),
  seal: lazy(() => paint(512, 512, (g) => { g.translate(256, 256); circle(g, 240, 6); circle(g, 196, 3); g.lineWidth = 4.5; for (let i = 0; i < 16; i++) { g.save(); g.rotate(i / 16 * TAU); g.translate(0, -218); rune(g, i * 3 + 2, 11, 28); g.restore(); }
    for (let k = 0; k < 2; k++) { g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + k * Math.PI / 4; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 192, Math.sin(a) * 192); } g.closePath(); g.stroke(); } circle(g, 92, 4); circle(g, 80, 2); }, { glow: 9 })),
  strip: lazy(() => paint(1024, 96, (g, w, h) => { g.lineWidth = 6; for (const y of [6, h - 6]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.lineWidth = 6; for (let i = 0; i < 22; i++) { g.save(); g.translate((i + .5) / 22 * w, h / 2); rune(g, i * 5 + 3, 15, 50); g.restore(); } }, { glow: 7, wrap: true })),
  runes: lazy(() => RUNES.slice(0, 8).map((_, i) => paint(64, 64, (g) => { g.translate(32, 32); g.lineWidth = 6; rune(g, i, 15, 40); }, { glow: 8 }))),
  shade: lazy(() => paint(128, 128, (g) => { const f = g.createRadialGradient(64, 64, 20, 64, 64, 63); f.addColorStop(0, '#fff'); f.addColorStop(.45, '#e4e4e4'); f.addColorStop(.75, '#777'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); })),
  crack: lazy(() => paint(512, 512, (g) => { g.translate(256, 256); let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const go = (x, y, a, w, n) => { for (let i = 0; i < n; i++) { const l = 16 + rnd() * 24, b = a + (rnd() - .5) * 1.1, X = x + Math.cos(b) * l, Y = y + Math.sin(b) * l; g.lineWidth = Math.max(1.2, w * (1 - i / n)); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (w > 3 && rnd() < .5) go(X, Y, b + (rnd() < .5 ? .8 : -.8), w * .5, 3); x = X; y = Y; if (Math.hypot(x, y) > 238) break; } };
    for (let i = 0; i < 11; i++) go(0, 0, i / 11 * TAU + rnd() * .3, 9, 9); }, { glow: 12 })),
  eye: lazy(() => paint(1024, 640, (g) => { g.translate(512, 320); g.lineWidth = 7;
    const lid = (k) => { g.beginPath(); g.moveTo(-400 * k, 0); g.quadraticCurveTo(0, -300 * k, 400 * k, 0); g.quadraticCurveTo(0, 300 * k, -400 * k, 0); g.stroke(); }; lid(1); g.lineWidth = 3; lid(.9);
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, e = 1 / Math.max(Math.abs(Math.cos(a)) / 410, Math.abs(Math.sin(a)) / 170), r0 = e * (1 + .05), r1 = r0 + (i % 2 ? 30 : 74); if (Math.abs(Math.cos(a)) > .985) continue; g.lineWidth = i % 2 ? 3 : 5; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * .98); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); }
    const f = g.createRadialGradient(0, 0, 20, 0, 0, 132); f.addColorStop(0, '#eafff0'); f.addColorStop(.35, '#5fd884'); f.addColorStop(1, '#0d4a24'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 130, 0, TAU); g.fill(); circle(g, 132, 8);
    for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; g.lineWidth = 2.4; g.beginPath(); g.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); g.lineTo(Math.cos(a) * 122, Math.sin(a) * 122); g.stroke(); }
    g.shadowBlur = 0; g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, -112); g.quadraticCurveTo(44, 0, 0, 112); g.quadraticCurveTo(-44, 0, 0, -112); g.fill(); }, { glow: 12 })),
  skull: lazy(() => paint(512, 512, (g) => { const f = g.createRadialGradient(256, 190, 30, 256, 230, 230); f.addColorStop(0, '#fff'); f.addColorStop(.75, '#9a9a9a'); f.addColorStop(1, '#444'); g.fillStyle = f;
    g.beginPath(); g.moveTo(256, 40); g.bezierCurveTo(400, 40, 440, 150, 420, 250); g.bezierCurveTo(414, 290, 380, 300, 372, 330); g.lineTo(352, 340); g.lineTo(346, 440); g.quadraticCurveTo(256, 480, 166, 440); g.lineTo(160, 340); g.lineTo(140, 330); g.bezierCurveTo(132, 300, 98, 290, 92, 250); g.bezierCurveTo(72, 150, 112, 40, 256, 40); g.fill();
    g.shadowBlur = 0; g.globalAlpha = .55; g.fillStyle = '#332'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 78, 226, 74, 62, s * .3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(256 + s * 118, 316, 26, 40, s * -.5, 0, TAU); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#00f'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 76, 236, 56, 48, s * .35, 0, TAU); g.fill(); g.beginPath(); g.moveTo(256 + s * 3, 290); g.lineTo(256 + s * 28, 342); g.lineTo(256 + s * 4, 334); g.fill(); }
    g.strokeStyle = '#00f'; g.lineWidth = 7; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(256 + i * 26, 366); g.lineTo(256 + i * 24, 446); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.moveTo(168, 402); g.quadraticCurveTo(256, 424, 344, 402); g.stroke(); }, { glow: 26 })),
};

// ---------- materials ----------
const NOISE = `float hh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return nn(p) * 0.55 + nn(p * 2.1 + 3.7) * 0.3 + nn(p * 4.3 + 9.1) * 0.15; }`;
const END = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const PAL = { green: [V(.006, .05, .024), V(.03, .27, .11), V(.36, 1.4, .66)], red: [V(.045, .004, .004), V(.3, .02, .015), V(1.45, .2, .12)], gold: [V(.06, .035, .01), V(.36, .2, .055), V(1.4, .85, .32)], cup: [V(.03, .016, .008), V(.2, .1, .035), V(.95, .5, .16)], fire: [V(.1, .02, .0), V(.8, .12, .015), V(1.7, .85, .25)], bell: [V(.02, .022, .012), V(.3, .19, .06), V(.42, 1.45, .7)], wine: [V(.22, .006, .004), V(.6, .02, .012), V(2.2, .16, .08)] };
// a solid thing made of light: dark glass inside, a burning rim, and it comes and goes by burning away (uD)
function ghost(pal = 'green', scale = 2.2, o = {}) {
  const p = PAL[pal];
  return new THREE.ShaderMaterial({ transparent: true, side: o.side ?? THREE.FrontSide, uniforms: { c0: { value: p[0] }, c1: { value: p[1] }, c2: { value: p[2] }, uA: { value: 1 }, uD: { value: 0 }, uT: { value: 0 }, uHot: { value: 0 }, uS: { value: scale }, uC: { value: o.clear ?? .8 } },
    vertexShader: `varying vec3 vN, vV, vP; void main(){ vec4 p = vec4(position, 1.0); vec3 n = normal;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
      #endif
      vP = p.xyz; vec4 mv = modelViewMatrix * p; vN = normalMatrix * n; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: NOISE + `uniform vec3 c0, c1, c2; uniform float uA, uD, uT, uHot, uS, uC; varying vec3 vN, vV, vP; void main(){
      float n = fb(vP * uS + vec3(0.0, -uT * 0.7, uT * 0.2)), cut = uD * 1.05 - 0.04; if (n * 0.9 + 0.05 < cut) discard;
      vec3 N = normalize(vN); float rim = pow(1.0 - abs(dot(N, normalize(vV))), 1.8), l = 0.35 + 0.65 * max(0.0, dot(N, normalize(vec3(-0.35, 0.8, 0.5))));
      float edge = uD > 0.001 ? smoothstep(0.13, 0.0, n * 0.9 + 0.05 - cut) : 0.0;
      float vein = smoothstep(0.05, 0.0, abs(n - 0.5)) * 0.22; vec3 c = c0 + c1 * l * (0.25 + 1.9 * n * n) + c2 * (rim * 0.7 + vein + edge * 1.1) + c2 * uHot * (0.25 + rim);
      gl_FragColor = vec4(c, uA * min(1.0, uC + (1.0 - uC) * (rim * 1.5 + edge)));` + END + '}' });
}
const lit = (map, color = G, k = 1.5, o = {}) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...o }); m.color.set(color).multiplyScalar(k); m.userData.c = m.color.clone(); return m; };
const flatGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), upGeo = new THREE.PlaneGeometry(1, 1); SHARED.add(flatGeo).add(upGeo);
const floorMark = (map, pos, size, color, k) => { const m = new THREE.Mesh(flatGeo, lit(map, color, k, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.position.set(pos.x, 0.05, pos.z); m.scale.setScalar(size); m.renderOrder = 4; return m; };
const sign = (map, pos, size, color, k) => { const m = new THREE.Mesh(upGeo, lit(map, color, k)); m.position.copy(pos); m.scale.setScalar(size); m.renderOrder = 6; return m; };
// a soft dark patch behind a thing made of light: without it, it is lost in front of candles and bright walls
const shadeMat = () => new THREE.MeshBasicMaterial({ color: 0x050302, alphaMap: TX.shade(), transparent: true, depthWrite: false, fog: false });
const shade = (pos, w, h = w) => { const m = new THREE.Mesh(upGeo, shadeMat()); m.position.copy(pos); m.scale.set(w, h, 1); m.renderOrder = 4; return m; };
// streaming light on a surface of its own: beams, funnels, the inside of a gate. kind: extra GLSL that sets float a (0..1) from vec2 q (uv) and float t
const stream = (glsl, pal = 'green', o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.add === false ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c1: { value: PAL[pal][1] }, c2: { value: PAL[pal][2] }, uA: { value: 1 }, uT: { value: 0 }, uK: { value: 0 }, tM: { value: o.map || null } },
  vertexShader: `varying vec2 q; varying vec3 vN, vV; void main(){ q = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: NOISE + `uniform vec3 c1, c2; uniform sampler2D tM; uniform float uA, uT, uK; varying vec2 q; varying vec3 vN, vV; void main(){ float t = uT, a = 0.0, hot = 0.0, face = abs(dot(normalize(vN), normalize(vV))); float w = q.x * 6.28318;
    ${glsl}
    a = clamp(a, 0.0, 1.0); ${o.own ? '' : 'gl_FragColor = vec4(c1 * 1.4 + c2 * hot, a * uA);'}` + END + '}' });
// out of the world, and off the graphics card (a fight casts hundreds of these)
const kill = (o) => { o.removeFromParent(); o.traverse(m => { const a = m.material, g = m.geometry; if (a && !SHARED.has(a)) { if (a.map?.userData.strip) STRIPS.push(a.map); a.dispose?.(); } if (g && !m.isSprite && !SHARED.has(g)) g.dispose(); if (m.isInstancedMesh) m.dispose(); }); };
const mesh = (geo, mat, order = 5) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.frustumCulled = false; return m; };
// keeps a thing alive while on(dt, t) returns true. gone: what to forget if the fight is cleared away before that
const live = (obj, on, gone) => { if (obj) R.fx.add(obj); const e = timed(null, 1e9, (e, dt) => { if (on(dt, e.t) === false) { e.done = true; if (obj) kill(obj); } }); if (obj) e.off = () => { kill(obj); gone?.(); }; return e; }; // (off: the fight is cleared away, js/engine/fx.js)
const play = (obj, dur, on) => { R.fx.add(obj); on(0, 0); const e = timed(null, dur + 1, (e) => { const k = e.t / dur; if (k >= 1) { e.done = true; kill(obj); } else on(k, e.t); }); e.off = () => kill(obj); return e; };

// a rune that flies
function runeMote(p, v, size = 0.28, life = 0.4, color = G2) { const m = sign(TX.runes()[Math.floor(Math.random() * 8)], p, size, color, 1.7); play(m, life, (k) => { m.position.set(p.x + v.x * k * life, p.y + v.y * k * life, p.z + v.z * k * life); m.material.opacity = Math.sin(Math.PI * Math.min(1, k + 0.12)); }); }
// a hoop of runes across a direction, that opens and fades
const hoopGeo = lazy(() => new THREE.CylinderGeometry(1, 1, 0.2, 40, 1, true)), STRIPS = [], stripOf = () => { let t = STRIPS.pop(); if (!t) { t = TX.strip().clone(); t.userData.strip = true; } return t; }; // (each hoop turns its own copy of the runes; the copies are used again)
function hoop(p, dir, r0, r1, life, color = G, k0 = 1.7, wait = 0) {
  const m = mesh(hoopGeo(), lit(stripOf(), color, k0)); m.position.copy(p); m.quaternion.setFromUnitVectors(_Y, dir); m.visible = false;
  play(m, life + wait, (k, t) => { const u = clamp((t - wait) / life); m.visible = t >= wait; const r = r0 + (r1 - r0) * out3(u); m.scale.set(r, 1 + u * 0.4, r); m.material.opacity = (1 - u) ** 1.3; m.material.map.offset.x = u * 0.2; });
}
// splinters of lit glass
const shardGeo = lazy(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .5, 0, -.22, -.2, 0, .3, -.36, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2]); return g; });
function glass(p, n = 24, speed = 7, size = 0.4, up = 2, life = 0.9, cols = [0x9dffb0, 0x2fae5c, 0x38c9a4, 0xffc45a]) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), m = new THREE.InstancedMesh(shardGeo(), mat, n), c = new THREE.Color(), P = []; m.frustumCulled = false; m.renderOrder = 7;
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = speed * (0.35 + Math.random()); P.push({ p: p.clone().add(V(r1(.7), r1(1.4), r1(.3))), v: V(Math.cos(a) * s, Math.sin(a) * s * .8 + up, r1(3)), a: V(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: V(r1(18), r1(18), r1(10)), s: size * (.4 + Math.random()) }); m.setColorAt(i, c.set(cols[i % cols.length]).multiplyScalar(1.5)); }
  const e = new THREE.Euler(); play(m, life, (k, t) => { P.forEach((o, i) => { e.set(o.a.x + o.w.x * t, o.a.y + o.w.y * t, o.a.z + o.w.z * t); _m.compose(V(o.p.x + o.v.x * t * (1 - k * .4), Math.max(.06, o.p.y + o.v.y * t - 7 * t * t), o.p.z + o.v.z * t), _q.setFromEuler(e), _s.setScalar(o.s * (1 - k * .5))); m.setMatrixAt(i, _m); }); m.instanceMatrix.needsUpdate = true; mat.opacity = 1 - k * k; });
}
// every cast: a small hoop of runes opens round the hand
function handRune(p) { const m = sign(TX.ring(), p.clone().setZ(p.z + .35), .2, G2, 1.6); play(m, .5, (k) => { m.scale.setScalar(.35 + .75 * out3(k)); m.rotation.z = k * 2; m.material.opacity = (1 - k) ** 1.2; }); }
function castGlint(p) { sprite('flareStar', p, { size: 1.1, color: G2, life: 0.2, grow: 0.3, opacity: 0.8, fadeIn: 0.01 }); }

const merge = (list) => mergeGeometries(list.map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k in n.attributes) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; }));
const FLAME = `float x = (q.x - 0.5) * 2.0, y = q.y, n = fb(vec3(x * 1.5 + uK * 7.0, y * 1.7 - t * 2.1, uK * 13.0 + t * 0.3)); float wd = mix(0.95, 0.12, pow(y, 0.75)) * smoothstep(-0.12, 0.16, y);
    float s = 1.0 - abs(x + (n - 0.5) * 0.9 * y) / max(0.02, wd); a = smoothstep(0.0, 0.45, s - (1.0 - n) * 0.55 * (0.35 + y)); hot = smoothstep(0.35, 0.95, s - y * 0.45) * 0.95; a *= smoothstep(1.0, 0.75, y);`;
const flameQuad = (pal, seed = Math.random()) => { const m = mesh(upGeo, stream(FLAME, pal), 6); m.material.uniforms.uK.value = seed; return m; };
const away = (e) => !e.body.root.parent; // taken off the field, dead or alive (the opening does that)
const setU = (m, o) => { for (const k in o) m.material.uniforms[k].value = o[k]; };

export { V, clamp, TAU, out3, back, lazy, G, G2, RED, r1, _Y, TX, NOISE, END, lit, upGeo, floorMark, sign, shade, shadeMat, stream, ghost, mesh, live, play, kill, hoop, hoopGeo, shardGeo, glass, merge, flameQuad, setU, stripOf, away, runeMote, handRune, castGlint };
