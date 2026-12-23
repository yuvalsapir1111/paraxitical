// PARAXITICAL — environments: gothic cathedral interiors, outdoor arenas, and the town street.
import * as THREE from 'three';
import { R, toon, inked, mulberry } from '../engine/render.js';
import { grunge, stoneBlocks, cobbles, emblem, stainedGlass, wood, parchment, glow, lordEye } from '../engine/textures.js';
import { ART } from '../art/art.js';
import { GFX } from '../engine/gfx.js';
import { mergeStatic, dropBatches, live } from './batch.js';
import { claimGlows } from '../engine/swarm.js';
import { LOOK25 } from '../sculpt/flag.js';
import { loadSet, setNow, placeSet, lordEyeMesh } from './set25.js';
import { hamletPlaces } from './hamlet25.js';

const G = {};
function geo() {
  if (G.box) return G;
  G.box = new THREE.BoxGeometry(1, 1, 1);
  G.cone4 = new THREE.ConeGeometry(0.75, 1, 4);
  G.cone = new THREE.ConeGeometry(0.5, 1, 8);
  G.cyl8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  G.cylT = new THREE.CylinderGeometry(0.35, 0.5, 1, 6);
  G.sph = new THREE.IcosahedronGeometry(0.5, 1);
  G.rock = new THREE.DodecahedronGeometry(0.5, 0);
  G.plane = new THREE.PlaneGeometry(1, 1);
  G.banner = new THREE.PlaneGeometry(1, 1, 1, 6);
  G.arch = new THREE.TorusGeometry(1, 0.12, 6, 20, Math.PI);
  G.prism = (() => { const g = new THREE.CylinderGeometry(0, 0.75, 1, 4, 1); g.rotateY(Math.PI / 4); return g; })();
  return G;
}

export const SCENE = { kind: null, stations: [], eye: null, sky: null, lights: [] };

const LANTERN_LIGHTS = { n: 0 };
R.beforeRender = () => SCENE.hidden?.();

export function clearWorld() {
  const W = R.world;
  dropBatches(W); SCENE.hidden = null;
  while (W.children.length) W.remove(W.children[0]);
  for (const l of SCENE.lights) l.parent?.remove(l);
  SCENE.lights = []; LANTERN_LIGHTS.n = 0; SCENE.stations = []; SCENE.eye = null; SCENE.sky = null;
  R.animated.length = 0; SCENE.token = null; SCENE.set = null; SCENE.places = null;
}

// ---------- Sky with banded clouds, moon or a watching eye ----------
function skyMaterial(top, bot, accent, eye) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(top) }, uBot: { value: new THREE.Color(bot) }, uAcc: { value: new THREE.Color(accent) },
      uTime: { value: 0 }, uEye: { value: eye ? 1 : 0 }, uLook: { value: new THREE.Vector2(0, 0) }, uBlink: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform vec3 uTop, uBot, uAcc; uniform float uTime, uEye, uBlink; uniform vec2 uLook;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
      void main(){
        vec2 uv = vUv;
        float t = smoothstep(0.0, 1.0, uv.y);
        vec3 c = mix(uBot, uTop, t);
        // swirling clouds around the centre (posterised for a cel look)
        vec2 cp = (uv - vec2(0.5, 0.72)) * vec2(2.6, 1.0);
        float ang = atan(cp.y, cp.x), rad = length(cp);
        vec2 sw = vec2(ang * 1.2 + rad * 3.0 - uTime * 0.02, rad * 5.0);
        float n = fbm(vec2(uv.x * 5.0 + uTime * 0.008, uv.y * 3.0) + sw * 0.35 * uEye);
        float band = floor(n * 5.0) / 5.0;
        c = mix(c, mix(uBot, uAcc, 0.25) * 1.25, smoothstep(0.35, 0.9, band) * 0.55 * (1.0 - t * 0.4));
        if (uEye > 0.5) {
          // almond eye shape
          vec2 e = (uv - vec2(0.5, 0.74)) * vec2(2.4, 1.0);
          float open = 1.0 - uBlink;
          float lid = 0.11 * open * (1.0 - pow(abs(e.x) / 0.36, 2.0));
          float inEye = step(abs(e.x), 0.36) * step(abs(e.y), lid);
          vec2 ip = e - uLook * 0.08;
          float iris = smoothstep(0.075, 0.068, length(ip));
          float pupil = smoothstep(0.016, 0.012, abs(ip.x)) * step(length(ip), 0.06);
          vec3 sclera = mix(vec3(0.55, 0.58, 0.52), uBot * 1.4, 0.5);
          vec3 ec = sclera;
          ec = mix(ec, uAcc * 0.9, iris);
          ec = mix(ec, vec3(0.02), pupil);
          // veins
          ec *= 1.0 - 0.25 * step(0.86, fbm(e * 40.0)) * (1.0 - iris);
          c = mix(c, ec, inEye);
          // dark lid line and glow
          float edge = step(abs(e.x), 0.36) * smoothstep(0.012, 0.0, abs(abs(e.y) - lid)) ;
          c = mix(c, vec3(0.02), edge * 0.85);
          c += uAcc * 0.18 * smoothstep(0.5, 0.0, length(e)) * open;
        } else {
          vec2 d = (uv - vec2(0.74, 0.74)) * vec2(2.4, 1.0);
          float r = length(d);
          c = mix(c, uAcc * 1.05, step(r, 0.06));
          c += uAcc * 0.22 * smoothstep(0.3, 0.06, r);
        }
        // stars: a small soft point inside its cell (the whole cell used to light up, a grey square in the sky)
        vec2 sg = uv * vec2(420.0, 180.0);
        float s = step(0.9975, hash(floor(sg))) * smoothstep(0.24, 0.05, length(fract(sg) - 0.5)) * t;
        c += s * 0.7;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthWrite: false, fog: false,
  });
}

function addSky(p, eye) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(560, 220), skyMaterial(p.skyTop, p.skyBot, p.accent, eye));
  sky.position.set(0, 55, -160);
  R.world.add(sky);
  SCENE.sky = sky;
  let blinkT = 4;
  R.animated.push((t, dt) => {
    sky.material.uniforms.uTime.value = t;
    if (eye) {
      blinkT -= dt;
      const u = sky.material.uniforms;
      if (blinkT < 0) { u.uBlink.value = Math.min(1, u.uBlink.value + dt * 10); if (blinkT < -0.15) { blinkT = 3 + Math.random() * 6; } }
      else u.uBlink.value = Math.max(0, u.uBlink.value - dt * 8);
      if (SCENE.lookAt) u.uLook.value.lerp(SCENE.lookAt, Math.min(1, dt * 2));
    }
  });
}

function atmosphere(p, fogNear = 40, fogFar = 140) {
  R.scene.fog.color.setHex(p.fog);
  R.scene.fog.near = fogNear; R.scene.fog.far = fogFar;
  R.scene.background.setHex(p.skyTop);
  R.rimColor.setHex(p.accent);
  R.hemi.color.setHex(0x8fa89a).lerp(new THREE.Color(p.accent), 0.3);
  R.hemi.groundColor.setHex(0x1a1014);
  R.keyLight.color.setHex(0xcfe0d4).lerp(new THREE.Color(p.accent), 0.25);
}

// Painted backdrop (if the art exists): a big plane far behind everything.
function paintedBackdrop(key, z = -60, w = 150, h = 84, y = 22) {
  const url = ART.get(key);
  if (!url) return false;
  const t = new THREE.TextureLoader().load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false }));
  m.position.set(0, y, z);
  m.renderOrder = -1;
  R.world.add(m);
  return m;
}

// ---------- Reusable props ----------
function stoneMat(c, k = 1) { return toon(new THREE.Color(c).multiplyScalar(k), { map: stoneBlocks(), rimStr: 0.22 }); }
function grungeMat(c, k = 1, rim = 0.25) { return toon(new THREE.Color(c).multiplyScalar(k), { map: grunge(), rimStr: rim }); }

function pillar(x, z, h, mat, w = 1.4) {
  const g = new THREE.Group();
  const shaft = inked(G.cyl8, mat, true, 0.05); shaft.scale.set(w, h, w); shaft.position.y = h / 2; g.add(shaft);
  const base = inked(G.box, mat, true, 0.05); base.scale.set(w * 1.5, 0.9, w * 1.5); base.position.y = 0.45; g.add(base);
  const cap = inked(G.box, mat, true, 0.05); cap.scale.set(w * 1.6, 0.7, w * 1.6); cap.position.y = h - 0.3; g.add(cap);
  // thin engaged columns for a gothic cluster look
  for (const dx of [-1, 1]) { const c = inked(G.cyl8, mat, true, 0.04); c.scale.set(w * 0.32, h, w * 0.32); c.position.set(dx * w * 0.55, h / 2, w * 0.2); g.add(c); }
  g.position.set(x, 0, z);
  R.world.add(g);
  return g;
}

function banner(x, y, z, w, h, color, kind, sway = true) {
  const mat = new THREE.MeshToonMaterial({ map: emblem(color, '#b89a52', true, kind), gradientMap: R.ramp, side: THREE.DoubleSide, alphaTest: 0.5 });
  const geo = new THREE.PlaneGeometry(w, h, 1, 8);
  geo.translate(0, -h / 2, 0);
  const m = live(new THREE.Mesh(geo, mat));
  m.position.set(x, y, z);
  R.world.add(m);
  // rod
  const rod = new THREE.Mesh(G.box, toon(0x2a2018)); rod.scale.set(w * 1.2, 0.1, 0.1); rod.position.set(x, y + 0.05, z); R.world.add(rod);
  if (sway) {
    const pos = geo.attributes.position, base = pos.array.slice();
    const ph = Math.random() * 6;
    R.animated.push((t) => {
      for (let i = 0; i < pos.count; i++) {
        const yy = base[i * 3 + 1];
        const k = -yy / h;
        pos.array[i * 3 + 2] = base[i * 3 + 2] + Math.sin(t * 1.3 + ph + k * 3) * 0.12 * k;
        pos.array[i * 3] = base[i * 3] + Math.sin(t * 0.9 + ph + k * 2) * 0.05 * k;
      }
      pos.needsUpdate = true;
    });
  }
  return m;
}

const flameMat = () => new THREE.SpriteMaterial({ map: glow(), color: 0xffb060, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
const greenGlowMat = () => new THREE.SpriteMaterial({ map: glow(), color: 0x8cff9c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });

function candles(x, z, n, rng, base = 0) {
  const wax = toon(0xd8ccb0, { rimStr: 0.3 });
  const sprites = [];
  for (let i = 0; i < n; i++) {
    const h = 0.4 + rng() * 1.1;
    const c = inked(G.cyl8, wax, true, 0.02);
    c.scale.set(0.16, h, 0.16);
    const cx = x + (rng() - 0.5) * 2.2, cz = z + (rng() - 0.5) * 1.2;
    c.position.set(cx, base + h / 2, cz);
    R.world.add(c);
    const f = new THREE.Sprite(flameMat());
    f.scale.set(0.5, 0.7, 1);
    f.position.set(cx, base + h + 0.18, cz);
    R.world.add(f);
    sprites.push(f);
  }
  const ph = rng() * 10;
  R.animated.push((t) => { for (let i = 0; i < sprites.length; i++) { const k = 0.85 + Math.sin(t * 11 + i * 2.1 + ph) * 0.1 + Math.sin(t * 23 + i) * 0.05; sprites[i].scale.set(0.45 * k, 0.7 * k, 1); } });
}

function lantern(x, y, z, green = true) {
  const g = live(new THREE.Group()); // it swings
  const frame = toon(0x1a1a1a, { rimStr: 0.6 });
  const body = inked(G.box, frame, true, 0.02); body.scale.set(0.5, 0.7, 0.5); g.add(body);
  const top = inked(G.cone4, frame, true, 0.02); top.scale.set(0.5, 0.35, 0.5); top.position.y = 0.52; g.add(top);
  const inner = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: green ? 0x9dffb0 : 0xffc070 })); inner.scale.set(0.38, 0.52, 0.52); g.add(inner);
  const s = new THREE.Sprite(green ? greenGlowMat() : flameMat()); s.scale.set(3.2, 3.2, 1); g.add(s);
  g.position.set(x, y, z);
  R.world.add(g);
  const ph = Math.random() * 6;
  // a real light that throws moving glow on the ground and walls, capped per scene
  let light = null;
  if (LANTERN_LIGHTS.n < (GFX.low ? 1 : 4)) { // each light costs every pixel: Low keeps one
    LANTERN_LIGHTS.n++;
    light = new THREE.PointLight(green ? 0x9dffb0 : 0xffb060, 6, 8, 1.6);
    light.position.set(0, -0.2, 0.4); g.add(light);
  }
  let gust = 0;
  const baseC = new THREE.Color(green ? 0x9dffb0 : 0xffc070);
  R.animated.push((t) => {
    // irregular flicker: two waves plus a rare sputter
    if (Math.random() < 0.012) gust = 0.25 + Math.random() * 0.25;
    gust *= 0.9;
    const k = 0.9 + Math.sin(t * 5 + ph) * 0.06 + Math.sin(t * 17 + ph * 1.7) * 0.05 + Math.sin(t * 31 + ph) * 0.02 - gust;
    s.scale.set(3.2 * k, 3.2 * k, 1);
    s.material.opacity = 0.75 + k * 0.25;
    inner.material.color.copy(baseC).multiplyScalar(0.7 + k * 0.35);
    g.rotation.z = Math.sin(t * 1.3 + ph) * 0.05 + Math.sin(t * 2.9 + ph) * 0.02;
    if (light) { light.intensity = 6 * k * k; light.position.x = Math.sin(t * 1.3 + ph) * 0.15; }
  });
  return g;
}

function rubbleForeground(p, rng, count = 10) {
  const mat = grungeMat(p.stone, 0.45, 0.35);
  for (let i = 0; i < count; i++) {
    const r = inked(rng() < 0.5 ? G.box : G.rock, mat, true, 0.05);
    const s = 0.8 + rng() * 2.2;
    r.scale.set(s * (1 + rng()), s * 0.7, s);
    r.rotation.set(rng() * 0.5, rng() * 6, rng() * 0.5);
    const side = i % 2 ? 1 : -1;
    r.position.set(side * (12 + rng() * 12) + (rng() - 0.5) * 6, s * 0.2, 7 + rng() * 6);
    R.world.add(r);
  }
}

function dust(color = 0x9dffb0, n = 70) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 50; pos[i * 3 + 1] = Math.random() * 14; pos[i * 3 + 2] = (Math.random() - 0.5) * 16; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.09, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  R.world.add(pts);
  R.animated.push((t, dt) => {
    for (let i = 0; i < n; i++) {
      pos[i * 3 + 1] += dt * (0.2 + (i % 5) * 0.05);
      pos[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.2;
      if (pos[i * 3 + 1] > 14) pos[i * 3 + 1] = 0;
    }
    geo.attributes.position.needsUpdate = true;
  });
}

function floor(p, w = 160, tint = 1) {
  const t = cobbles().clone(); t.needsUpdate = true; t.repeat.set(w / 6, 30 / 6);
  const fm = toon(new THREE.Color(p.ground).multiplyScalar(1.7 * tint), { map: t, rimStr: 0.05 });
  const f = new THREE.Mesh(new THREE.BoxGeometry(w, 2, 40), fm);
  f.position.set(0, -1, -6); f.receiveShadow = true;
  R.world.add(f);
  // wet sheen: a few long translucent streaks catching the window light
  const sheenMat = new THREE.MeshBasicMaterial({ color: p.accent, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(G.plane, sheenMat);
    s.rotation.x = -Math.PI / 2;
    s.scale.set(2 + Math.random() * 5, 0.6 + Math.random() * 1.2, 1);
    s.position.set(-30 + i * 7.5 + Math.random() * 3, 0.03, -4 + Math.random() * 7);
    R.world.add(s);
  }
}

function statue(x, z, s, mat, halo = true) {
  const g = new THREE.Group();
  const ped = inked(G.box, mat, true, 0.05); ped.scale.set(2.4, 1.6, 2); ped.position.y = 0.8; g.add(ped);
  const robe = inked(G.cone, mat, true, 0.05); robe.scale.set(1.9, 4.4, 1.5); robe.position.y = 3.8; g.add(robe);
  const sh = inked(G.sph, mat, true, 0.05); sh.scale.set(1.5, 1.0, 1.1); sh.position.y = 5.6; g.add(sh);
  const hood = inked(G.cone, mat, true, 0.05); hood.scale.set(1.0, 1.4, 1.0); hood.position.y = 6.6; g.add(hood);
  const face = new THREE.Mesh(G.sph, toon(0x050505)); face.scale.set(0.55, 0.65, 0.3); face.position.set(0, 6.35, 0.38); g.add(face);
  const book = inked(G.box, mat, true, 0.04); book.scale.set(0.9, 1.1, 0.25); book.position.set(0, 4.8, 0.85); book.rotation.x = -0.2; g.add(book);
  if (halo) {
    const gold = toon(0xb89a52, { rimStr: 0.8, emissive: 0x3a2a08, emissiveIntensity: 0.6 });
    const ring = inked(new THREE.TorusGeometry(1.3, 0.07, 6, 32), gold, true, 0.02); ring.position.set(0, 6.7, -0.4); g.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const ray = new THREE.Mesh(G.box, gold); ray.scale.set(0.12, 0.7 + (i % 2) * 0.4, 0.05);
      ray.position.set(Math.cos(a) * 1.75, 6.7 + Math.sin(a) * 1.75, -0.4); ray.rotation.z = a - Math.PI / 2; g.add(ray);
    }
  }
  g.scale.setScalar(s);
  g.position.set(x, 0, z);
  R.world.add(g);
  return g;
}

function vines(x, y0, z, h, rng) {
  const mat = toon(0x2f4a2c, { rimStr: 0.5 });
  for (let i = 0; i < 9; i++) {
    const l = new THREE.Mesh(G.sph, mat);
    l.scale.set(0.5 + rng() * 0.5, 0.25, 0.2);
    l.position.set(x + Math.sin(i * 1.7) * 0.6, y0 + i * (h / 9), z + 0.8);
    l.rotation.z = rng() * 3;
    R.world.add(l);
  }
}

function godRay(x, y, z, w, h, color) {
  const m = new THREE.Mesh(G.plane, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.scale.set(w, h, 1);
  m.position.set(x, y, z);
  m.rotation.z = -0.35;
  R.world.add(m);
  const ph = Math.random() * 6;
  R.animated.push((t) => { m.material.opacity = 0.055 + Math.sin(t * 0.7 + ph) * 0.02; });
}

// ---------- Arena: cathedral interior ----------
function cathedral(world, rng) {
  const p = world.palette;
  const sm = stoneMat(p.stone, 1.25), smDark = stoneMat(p.stone, 0.85);
  floor(p, 180, 1);
  // back wall
  const wall = new THREE.Mesh(G.box, sm); wall.scale.set(200, 40, 2); wall.position.set(0, 20, -20); R.world.add(wall);
  // windows in the back wall, with light shafts
  const glassCols = [['#a12a2a', '#3f8a5a', '#2c5a6a', '#c9a24a'], ['#3f8a5a', '#2a6a4a', '#a12a2a', '#7aa08a'], ['#8e1b1b', '#5a2a3a', '#3f8a5a', '#c9a24a']];
  for (let i = -4; i <= 4; i++) {
    const x = i * 10 + 5;
    const gm = new THREE.MeshBasicMaterial({ map: stainedGlass(i + 7, glassCols[(i + 9) % 3]), fog: false });
    const w = new THREE.Mesh(G.plane, gm); w.scale.set(4.2, 9.5, 1); w.position.set(x, 11, -18.9); R.world.add(w);
    const fr = inked(G.arch, smDark, true, 0.04); fr.scale.set(2.25, 2.4, 2.5); fr.position.set(x, 13.6, -18.7); R.world.add(fr);
    godRay(x + 3, 7, -10, 4, 20, i % 2 ? 0x9dffb0 : 0xff9a9a);
  }
  // back row of pillars with arches
  for (let i = -5; i <= 5; i++) {
    pillar(i * 10, -13, 24, sm, 1.7);
    if (i < 5) { const a = inked(G.arch, sm, true, 0.05); a.scale.set(5, 4.5, 5); a.position.set(i * 10 + 5, 19, -13); R.world.add(a); }
    if (rng() < 0.6) vines(i * 10, 0.5, -13, 10 + rng() * 8, rng);
  }
  // mid row of thick pillars framing the lane
  for (let i = -3; i <= 3; i++) {
    const x = i * 13 + (i === 0 ? 6.5 : 0);
    pillar(x, -6.5, 26, smDark, 2.0);
    if (rng() < 0.85) banner(x + 1.6, 15, -5.4, 2.0, 6.5, rng() < 0.7 ? '#6e1a1a' : '#2c3a32', world.id === 'oruth' ? 'bell' : 'cross');
  }
  // hooded statue with halo, candles and altar steps
  const statX = -8 + rng() * 6;
  statue(statX, -11, 1.25, stoneMat(p.stone, 1.0));
  for (let s = 0; s < 3; s++) { const st = inked(G.box, smDark, true, 0.04); st.scale.set(10 - s * 2.5, 0.5, 4 - s); st.position.set(statX, 0.25 + s * 0.5, -10 + s * 0.4); R.world.add(st); }
  candles(statX - 4, -9.5, 7, rng, 0.5);
  candles(statX + 4, -9.5, 6, rng, 0.5);
  candles(18, -8, 6, rng, 0);
  candles(-24, -8, 5, rng, 0);
  const warm = new THREE.PointLight(0xffa050, 18, 14, 1.8); warm.position.set(statX, 3, -7); R.world.add(warm);
  const cold = new THREE.PointLight(p.accent, 22, 26, 1.5); cold.position.set(10, 9, -12); R.world.add(cold);
  const ph = rng() * 6; R.animated.push((t) => { warm.intensity = 16 + Math.sin(t * 9 + ph) * 2 + Math.sin(t * 21) * 1.2; });
  rubbleForeground(p, rng, 12);
  dust(p.accent, 80);
}

// ---------- Arena: outdoor (marsh, woods, steppe) ----------
function outdoor(world, rng) {
  const p = world.palette;
  addSky(p, false);
  floor(p, 220, 0.9);
  const style = world.style;
  for (let layer = 0; layer < 3; layer++) {
    const z = [-95, -60, -30][layer];
    const count = [24, 18, 12][layer];
    const span = [300, 220, 150][layer];
    const mat = grungeMat(p.stone, [0.5, 0.7, 0.95][layer], 0.3);
    for (let i = 0; i < count; i++) {
      const x = (i / count - 0.5) * span + (rng() - 0.5) * 8;
      outdoorProp(style, x, z + (rng() - 0.5) * 6, mat, rng, layer, p);
    }
  }
  if (style === 'marsh') {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 60), toon(new THREE.Color(p.skyBot).multiplyScalar(1.1), { rimStr: 0.6, transparent: true, opacity: 0.8 }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.2, -42); R.world.add(water);
  }
  // gallows / poles near the lane
  const wm = toon(0x3a2c22, { map: wood(), rimStr: 0.3 });
  for (let i = 0; i < 4; i++) {
    const x = -24 + i * 16 + (rng() - 0.5) * 5;
    const post = inked(G.box, wm, true, 0.04); post.scale.set(0.4, 7, 0.4); post.position.set(x, 3.5, -7); R.world.add(post);
    const arm = inked(G.box, wm, true, 0.04); arm.scale.set(3, 0.35, 0.35); arm.position.set(x + 1.3, 6.8, -7); R.world.add(arm);
    if (style !== 'steppe') {
      const rope = new THREE.Mesh(G.box, toon(0x5a4a30)); rope.scale.set(0.05, 1.4, 0.05); rope.position.set(x + 2.4, 6, -7); R.world.add(rope);
      const body = live(inked(G.box, toon(0x2a2a26), true, 0.04)); body.scale.set(0.5, 1.5, 0.35); body.position.set(x + 2.4, 4.5, -7); R.world.add(body);
      const ph = rng() * 6; R.animated.push((t) => { body.rotation.z = Math.sin(t * 0.8 + ph) * 0.06; });
    } else {
      const skull = inked(G.sph, toon(0xc9c2b0), true, 0.03); skull.scale.setScalar(0.6); skull.position.set(x, 7.4, -7); R.world.add(skull);
    }
    lantern(x + 1.2, 5.2, -6.6, true);
  }
  for (let i = 0; i < 3; i++) banner(-20 + i * 20 + rng() * 4, 8, -8.5, 1.6, 4.5, '#6e1a1a', 'cross');
  rubbleForeground(p, rng, 10);
  dust(p.accent, 50);
}

function outdoorProp(style, x, z, mat, rng, layer, p) {
  const s = [3.2, 2.2, 1.5][layer];
  const add = (m) => R.world.add(m);
  if (style === 'marsh' || style === 'woods') {
    const h = (5 + rng() * 7) * s;
    const trunk = inked(G.cylT, mat, layer > 0, 0.05);
    trunk.scale.set(0.5 * s, h, 0.5 * s); trunk.position.set(x, h / 2, z); trunk.rotation.z = (rng() - 0.5) * 0.15; add(trunk);
    const nb = 2 + Math.floor(rng() * 3);
    for (let b = 0; b < nb; b++) {
      const br = inked(G.cylT, mat, layer > 0, 0.05);
      const bl = (2 + rng() * 3) * s, by = h * (0.55 + rng() * 0.4), dir = rng() < 0.5 ? -1 : 1;
      br.scale.set(0.18 * s, bl, 0.18 * s); br.position.set(x + dir * bl * 0.35, by, z); br.rotation.z = dir * -(0.8 + rng() * 0.5); add(br);
      if (style === 'woods' && layer === 2 && rng() < 0.5) {
        const hx = x + dir * bl * 0.6;
        const rope = new THREE.Mesh(G.box, mat); rope.scale.set(0.03 * s, 1.2 * s, 0.03 * s); rope.position.set(hx, by - 0.6 * s, z); add(rope);
        const body = inked(G.box, mat, true, 0.05); body.scale.set(0.35 * s, 1.1 * s, 0.25 * s); body.position.set(hx, by - 1.7 * s, z); add(body);
      }
    }
    if (style === 'marsh' && rng() < 0.5) {
      const hut = inked(G.box, mat, layer > 0, 0.05); hut.scale.set(3 * s, 2 * s, 2 * s); hut.position.set(x + 3 * s, 3.5 * s, z); add(hut);
      const roof = inked(G.prism, mat, layer > 0, 0.05); roof.scale.set(4 * s, 1.6 * s, 2.6 * s); roof.position.set(x + 3 * s, 5.3 * s, z); add(roof);
      const win = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0xffb060 })); win.scale.set(0.5 * s, 0.5 * s, 0.1); win.position.set(x + 3 * s, 3.6 * s, z + s + 0.06); add(win);
    }
  } else {
    const hill = inked(G.sph, mat, layer > 0, 0.05);
    const w = (6 + rng() * 8) * s;
    hill.scale.set(w, (2 + rng() * 3) * s, w * 0.5); hill.position.set(x, 0, z); add(hill);
    if (rng() < 0.6) {
      const pole = new THREE.Mesh(G.box, mat); const h = (4 + rng() * 3) * s;
      pole.scale.set(0.15 * s, h, 0.15 * s); pole.position.set(x + 2 * s, h / 2, z + 1); add(pole);
      const skull = inked(G.sph, mat, true, 0.05); skull.scale.setScalar(0.5 * s); skull.position.set(x + 2 * s, h + 0.2 * s, z + 1); add(skull);
    }
    if (layer === 0 && rng() < 0.3) {
      // burning city glow on the horizon
      const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xff5030, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      glowS.scale.set(40, 16, 1); glowS.position.set(x, 4, z + 2); add(glowS);
    }
  }
}

// ---------- The Blender sets (js/world/set25.js) ----------
// Puts a set up; if it is still downloading, it appears when it lands (unless the player has moved on).
function stage(kind, name, extra) {
  clearWorld(); SCENE.kind = kind; SCENE.set = name;
  R.scene.background.setHex(0x0b0c10); R.scene.fog.color.setHex(0x1a2028); R.scene.fog.near = 60; R.scene.fog.far = 400;
  const up = () => placeSet(setNow(name));
  if (setNow(name)) up();
  else { const token = SCENE.token = {}; loadSet(name).then(() => { if (SCENE.token === token && SCENE.set === name) up(); }, (e) => { console.warn('set did not load', name, e); window.HB?.ui?.toast('The world could not be downloaded. Reload the page.', 6000); }); }
  extra?.();
}

// ---------- Public: build the fight arena ----------
export function buildArena(world) {
  if (LOOK25) return stage('arena', world.id);
  geo(); clearWorld();
  SCENE.kind = 'arena';
  const p = world.palette;
  const rng = mulberry(world.id.length * 997 + world.name.length * 31 + Math.floor(Math.random() * 1000));
  const interior = ['spires', 'cathedral', 'tombs', 'abbey'].includes(world.style);
  if (interior) { atmosphere(p, 30, 120); cathedral(world, rng); }
  else { atmosphere(p, 40, 150); outdoor(world, rng); }
  const back = paintedBackdrop('bg_' + world.id, -21.5, 156, 52, 17); // painted art is 3:1
  // arena edges: dark stone posts so thrown bodies have walls to splat on
  const em = stoneMat(p.stone, 0.6);
  for (const sx of [-19, 19]) {
    const post = inked(G.box, em, true, 0.05); post.scale.set(1.0, 9, 1.4); post.position.set(sx, 4.5, -3.2); R.world.add(post);
    const cap = inked(G.prism, em, true, 0.05); cap.scale.set(1.6, 1.8, 1.8); cap.position.set(sx, 9.9, -3.2); R.world.add(cap);
  }
  claimGlows(R.world);
  // still pieces become a few big ones; with a painted backdrop, what stands behind it is only drawn when the view
  // reaches past the painting's edge (a very tall window)
  const { behind } = mergeStatic(R.world, { split: back ? -21.6 : -Infinity });
  if (back) {
    const things = [...behind, SCENE.sky, ...R.world.children.filter(o => o.isSprite && o.position.z < -21.6)].filter(Boolean), v = new THREE.Vector3();
    SCENE.hidden = () => { // called before each frame: do the four corners of the view land on the painting?
      const cam = R.camera; let in4 = true;
      cam.updateMatrixWorld();
      for (let i = 0; i < 4 && in4; i++) {
        v.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, 0.5).unproject(cam).sub(cam.position);
        const k = (-21.5 - cam.position.z) / v.z, x = cam.position.x + v.x * k, y = cam.position.y + v.y * k;
        in4 = v.z < 0 && Math.abs(x) < 77.5 && y > -8.5 && y < 42.5;
      }
      for (const o of things) o.visible = !in4;
    };
  }
}

// ---------- Public: build the town street ----------
// Returns the station list: [{ id, x, label, key }]
export function buildTown(world) {
  geo(); clearWorld();
  SCENE.kind = 'town';
  const p = world.palette;
  const rng = mulberry(world.id.length * 131 + 7);
  atmosphere(p, 36, 160);
  addSky(p, true);
  floor(p, 220, 1.05);
  const painted = paintedBackdrop('town_' + world.id, -70, 144, 48, 0.5) || paintedBackdrop('town', -70, 144, 48, 0.5); // painted art is 3:1

  const plaster = toon(0x8f8a7c, { map: grunge(), rimStr: 0.2 });
  const beam = toon(0x2a2018, { map: wood(), rimStr: 0.2 });
  const roofM = toon(0x2e2a2c, { map: grunge(), rimStr: 0.35 });
  const sm = stoneMat(p.stone, 1.1);

  // far: cathedral silhouette with green rose window, bell tower
  const cath = new THREE.Group();
  const cm = grungeMat(p.stone, 0.55, 0.3);
  const nave = inked(G.box, cm, true, 0.08); nave.scale.set(30, 18, 10); nave.position.set(0, 9, 0); cath.add(nave);
  for (const dx of [-16, -9, 9, 16]) { const t = inked(G.box, cm, true, 0.08); t.scale.set(4, 30, 4); t.position.set(dx, 15, 0); cath.add(t); const sp = inked(G.cone4, cm, true, 0.08); sp.scale.set(3.4, 12, 3.4); sp.position.set(dx, 36, 0); sp.rotation.y = Math.PI / 4; cath.add(sp); }
  const rose = new THREE.Mesh(new THREE.CircleGeometry(3.6, 24), new THREE.MeshBasicMaterial({ map: stainedGlass(3, ['#3f8a5a', '#7fbf8a', '#2a6a4a', '#9dffb0']), fog: false }));
  rose.position.set(0, 12, 5.1); cath.add(rose);
  const rg = new THREE.Sprite(greenGlowMat()); rg.scale.set(16, 16, 1); rg.position.set(0, 12, 6); cath.add(rg);
  cath.position.set(8, 0, -75); if (!painted) R.world.add(cath);

  // mid: rows of half-timbered houses (both sides, set back)
  const houseRow = (z, n, scale, dark) => {
    for (let i = 0; i < n; i++) {
      const x = -60 + i * (120 / n) + (rng() - 0.5) * 3;
      const w = (4 + rng() * 3) * scale, h = (4.5 + rng() * 4) * scale, d = 5 * scale;
      const hm = dark ? grungeMat(0x55524a, 0.6, 0.2) : plaster;
      const house = inked(G.box, hm, true, 0.05); house.scale.set(w, h, d); house.position.set(x, h / 2, z); R.world.add(house);
      if (!dark) {
        // timber beams on the facade
        for (const bx of [-0.5, 0, 0.5]) { const b = new THREE.Mesh(G.box, beam); b.scale.set(0.25, h, 0.1); b.position.set(x + bx * w * 0.95, h / 2, z + d / 2 + 0.05); R.world.add(b); }
        for (const by of [0.33, 0.66]) { const b = new THREE.Mesh(G.box, beam); b.scale.set(w, 0.25, 0.1); b.position.set(x, h * by, z + d / 2 + 0.05); R.world.add(b); }
        const db = new THREE.Mesh(G.box, beam); db.scale.set(0.2, w * 0.6, 0.1); db.position.set(x - w * 0.25, h * 0.5, z + d / 2 + 0.06); db.rotation.z = 0.8; R.world.add(db);
      }
      const roof = inked(G.prism, roofM, true, 0.05); roof.scale.set(w * 1.45, 3 * scale, d * 1.35); roof.position.set(x, h + 1.5 * scale, z); R.world.add(roof);
      // windows: warm or green glow
      const nw = 1 + Math.floor(rng() * 3);
      for (let k = 0; k < nw; k++) {
        if (rng() < 0.3) continue;
        const green = rng() < 0.3;
        const win = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: green ? 0x9dffb0 : 0xffc070, fog: true }));
        win.scale.set(0.7 * scale, 1.0 * scale, 0.1);
        win.position.set(x + (k - (nw - 1) / 2) * w * 0.3, h * (0.45 + rng() * 0.3), z + d / 2 + 0.08);
        R.world.add(win);
      }
      if (!dark && rng() < 0.35) { const ch = inked(G.box, sm, true, 0.04); ch.scale.set(0.8, 2.5, 0.8); ch.position.set(x + w * 0.3, h + 2.5 * scale, z); R.world.add(ch); }
    }
  };
  if (!painted) houseRow(-50, 16, 1.5, true);
  houseRow(-30, 12, painted ? 0.85 : 1.15, false);

  // bell tower centre-back with a green-lit bell
  if (!painted) {
  const tw = inked(G.box, sm, true, 0.06); tw.scale.set(5, 24, 5); tw.position.set(-4, 12, -26); R.world.add(tw);
  const tr = inked(G.cone4, roofM, true, 0.06); tr.scale.set(4.6, 7, 4.6); tr.position.set(-4, 27.5, -26); tr.rotation.y = Math.PI / 4; R.world.add(tr);
  const opening = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0x0c1a10 })); opening.scale.set(2.4, 3.6, 0.1); opening.position.set(-4, 20, -23.45); R.world.add(opening);
  const bellG = new THREE.Sprite(greenGlowMat()); bellG.scale.set(7, 7, 1); bellG.position.set(-4, 20, -23); R.world.add(bellG);
  banner(-4, 16, -23.3, 2.2, 5, '#6e1a1a', 'bell');
  }

  // bunting between houses
  const buntM = new THREE.MeshToonMaterial({ color: 0x6e1a1a, gradientMap: R.ramp, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 3), buntM);
    f.rotation.z = Math.PI; f.position.set(8 + i * 1.3, 11 - Math.sin(i / 13 * Math.PI) * 1.6, -16); R.world.add(f);
  }

  // crowd silhouettes milling about
  const crowdM = toon(0x16191a, { rimStr: 0.5 });
  const crowd = [];
  for (let i = 0; i < 14; i++) {
    const c = live(new THREE.Group());
    const body = inked(G.cone, crowdM, true, 0.03); body.scale.set(0.9, 1.9, 0.7); body.position.y = 0.95; c.add(body);
    const head = inked(G.sph, crowdM, true, 0.03); head.scale.setScalar(0.42); head.position.y = 2.05; c.add(head);
    if (rng() < 0.4) { const hat = inked(G.cyl8, crowdM, true, 0.02); hat.scale.set(0.9, 0.08, 0.9); hat.position.y = 2.3; c.add(hat); }
    c.position.set(-30 + rng() * 60, 0, -12 - rng() * 6);
    c.userData.v = (rng() - 0.5) * 0.8;
    R.world.add(c); crowd.push(c);
  }
  R.animated.push((t, dt) => { for (const c of crowd) { c.position.x += c.userData.v * dt; if (Math.abs(c.position.x) > 34) c.userData.v *= -1; c.position.y = Math.abs(Math.sin(t * 3 + c.position.x)) * 0.05; } });

  // ---- Stations ----
  const stations = [];
  // Mission board
  {
    const x = -11;
    const wm = toon(0x3a2c22, { map: wood(), rimStr: 0.3 });
    const g = new THREE.Group();
    for (const dx of [-2.2, 2.2]) { const post = inked(G.box, wm, true, 0.04); post.scale.set(0.35, 4.6, 0.35); post.position.set(dx, 2.3, 0); g.add(post); }
    const board = inked(G.box, wm, true, 0.04); board.scale.set(4.8, 2.8, 0.2); board.position.set(0, 3, 0); g.add(board);
    const roof = inked(G.prism, roofM, true, 0.04); roof.scale.set(6.6, 1.1, 1.6); roof.position.set(0, 4.95, 0); g.add(roof);
    const titles = ['WANTED', 'BY DECREE', 'TITHE', 'HERESY'];
    for (let i = 0; i < 3; i++) {
      const pm = new THREE.MeshToonMaterial({ map: parchment(i + 1, titles[i]), gradientMap: R.ramp });
      const paper = new THREE.Mesh(G.plane, pm); paper.scale.set(1.25, 1.7, 1); paper.position.set(-1.5 + i * 1.5, 3, 0.12); paper.rotation.z = (rng() - 0.5) * 0.1; g.add(paper);
    }
    const sign = inked(G.box, toon(0xb8ab8c, { map: grunge() }), true, 0.03); sign.scale.set(3.4, 0.6, 0.1); sign.position.set(0, 4.65, 0.25); g.add(sign);
    g.position.set(x, 0, -3.5);
    R.world.add(g);
    lantern(x + 2.9, 4.6, -3.1, true);
    stations.push({ id: 'missions', x, label: 'Mission Board', verb: 'View missions' });
  }
  // Smith
  {
    const x = 3;
    const wm = toon(0x3a2c22, { map: wood(), rimStr: 0.3 });
    const g = new THREE.Group();
    const back = inked(G.box, sm, true, 0.04); back.scale.set(6, 4, 1); back.position.set(0, 2, -1.6); g.add(back);
    for (const dx of [-2.8, 2.8]) { const post = inked(G.box, wm, true, 0.04); post.scale.set(0.3, 4.2, 0.3); post.position.set(dx, 2.1, 0.8); g.add(post); }
    const awn = new THREE.Mesh(G.box, new THREE.MeshToonMaterial({ color: 0x6b6150, gradientMap: R.ramp, map: grunge() })); awn.scale.set(6.6, 0.15, 3.2); awn.position.set(0, 4.3, -0.3); awn.rotation.x = 0.18; g.add(awn);
    const forge = inked(G.box, sm, true, 0.04); forge.scale.set(1.8, 1.6, 1.4); forge.position.set(-1.4, 0.8, -0.6); g.add(forge);
    const fire = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0xff7a30 })); fire.scale.set(1.0, 0.5, 0.2); fire.position.set(-1.4, 1.2, 0.12); g.add(fire);
    const fs = new THREE.Sprite(flameMat()); fs.scale.set(4, 4, 1); fs.position.set(-1.4, 1.4, 0.4); g.add(fs);
    const anvil = inked(G.box, toon(0x2a2c2e, { rimStr: 0.8 }), true, 0.03); anvil.scale.set(1.0, 0.45, 0.5); anvil.position.set(1.2, 0.95, 0.2); g.add(anvil);
    const ab = inked(G.box, toon(0x2a2c2e), true, 0.03); ab.scale.set(0.5, 0.7, 0.4); ab.position.set(1.2, 0.35, 0.2); g.add(ab);
    for (let i = 0; i < 5; i++) { const tool = new THREE.Mesh(G.box, toon(0x1a1a1a, { rimStr: 0.8 })); tool.scale.set(0.08, 0.9, 0.08); tool.position.set(-2 + i * 0.5, 2.9, -1.05); g.add(tool); }
    const wheel = inked(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 14), sm, true, 0.03); wheel.rotation.x = Math.PI / 2; wheel.position.set(3.6, 0.8, 0.4); g.add(wheel);
    const sign = inked(G.box, toon(0x5a1a1a, { map: grunge() }), true, 0.03); sign.scale.set(2.2, 0.6, 0.1); sign.position.set(0, 3.7, 1.1); g.add(sign);
    g.position.set(x, 0, -3.8);
    R.world.add(g);
    const fl = new THREE.PointLight(0xff7a30, 20, 10, 1.6); fl.position.set(x - 1.4, 1.8, -2.4); R.world.add(fl);
    R.animated.push((t) => { fl.intensity = 18 + Math.sin(t * 13) * 3 + Math.sin(t * 29) * 2; fs.scale.setScalar(3.6 + Math.sin(t * 15) * 0.4); });
    stations.push({ id: 'smith', x, label: 'Smith', verb: 'Upgrade host' });
  }
  // Advisor shrine
  {
    const x = 16;
    const g = new THREE.Group();
    const niche = inked(G.box, sm, true, 0.05); niche.scale.set(5.5, 7, 1.6); niche.position.set(0, 3.5, -1.2); g.add(niche);
    const arch = inked(G.arch, sm, true, 0.04); arch.scale.set(1.9, 1.9, 4); arch.position.set(0, 4.8, -0.3); g.add(arch);
    R.world.add(g);
    g.position.set(x, 0, -3.8);
    statue(x, -4.4, 0.62, stoneMat(0x6a6e66, 1.0));
    candles(x - 1.8, -2.6, 6, rng, 0);
    candles(x + 1.8, -2.6, 6, rng, 0);
    lantern(x - 3.4, 5.2, -3, true);
    lantern(x + 3.4, 5.2, -3, true);
    const ban1 = banner(x - 4.2, 6.5, -2.3, 1.2, 3.6, '#c9c2b0', 'eye');
    stations.push({ id: 'advisors', x, label: 'Advisor Shrine', verb: 'Consult the dead' });
  }
  // The leaving altar: a dark well in the square
  {
    const x = -22;
    const well = inked(G.cyl8, sm, true, 0.05); well.scale.set(2.6, 1.2, 2.6); well.position.set(x, 0.6, -2.6); R.world.add(well);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), new THREE.MeshBasicMaterial({ color: 0x020302 })); hole.rotation.x = -Math.PI / 2; hole.position.set(x, 1.22, -2.6); R.world.add(hole);
    const cross = inked(G.box, sm, true, 0.03); cross.scale.set(0.25, 1.8, 0.25); cross.position.set(x, 2.1, -2.6); R.world.add(cross);
    const cb = inked(G.box, sm, true, 0.03); cb.scale.set(1, 0.22, 0.22); cb.position.set(x, 2.5, -2.6); R.world.add(cb);
    const wg = new THREE.Sprite(greenGlowMat()); wg.scale.set(3, 3, 1); wg.position.set(x, 1.4, -2.6); R.world.add(wg);
    stations.push({ id: 'leave', x, label: 'The Black Well', verb: 'Leave this body' });
  }
  // foreground: barrels, fence posts, gate
  const wm = toon(0x2a2018, { map: wood(), rimStr: 0.35 });
  for (let i = 0; i < 6; i++) {
    const x = -30 + i * 11 + (rng() - 0.5) * 4;
    const b = inked(new THREE.CylinderGeometry(0.55, 0.5, 1.1, 10), wm, true, 0.04); b.position.set(x, 0.55, 5.5 + rng() * 1.5); R.world.add(b);
    if (rng() < 0.5) { const c = inked(G.box, wm, true, 0.04); c.scale.set(0.9, 0.9, 0.9); c.position.set(x + 1.1, 0.45, 5.8); c.rotation.y = rng(); R.world.add(c); }
  }
  dust(p.accent, 40);
  mergeStatic(R.world); claimGlows(R.world);
  SCENE.stations = stations;
  return stations;
}

// ---------- Public: a quiet void scene for menus ----------
export function buildVoid(palette) {
  if (LOOK25) return stage('void', 'void', () => { const e = lordEyeMesh(8.6, 5.2); e.position.set(0, 3.3, -10.5); R.world.add(e); SCENE.eye = e; dust(0xffb765, 40); });
  geo(); clearWorld();
  SCENE.kind = 'void';
  atmosphere(palette, 30, 140);
  addSky(palette, true);
  const fm = toon(new THREE.Color(palette.ground).multiplyScalar(0.9), { map: grunge(), rimStr: 0.1 });
  const f = new THREE.Mesh(new THREE.BoxGeometry(200, 2, 60), fm); f.position.set(0, -1, -10); R.world.add(f);
  const rng = mulberry(5);
  const cm = grungeMat(palette.stone, 0.5, 0.3);
  for (let i = 0; i < 30; i++) {
    const s = inked(G.box, cm, true, 0.06);
    const h = 8 + rng() * 26, w = 2 + rng() * 4;
    s.scale.set(w, h, w); s.position.set(-90 + i * 6 + rng() * 3, h / 2, -40 - rng() * 30); R.world.add(s);
    const sp = inked(G.cone4, cm, true, 0.06); sp.scale.set(w * 0.9, w * 2.6, w * 0.9); sp.rotation.y = Math.PI / 4; sp.position.set(s.position.x, h + w * 1.3, s.position.z); R.world.add(sp);
  }
  mergeStatic(R.world);
  dust(palette.accent, 60);
}

// ---------- The hamlet in 3D (the town painting, assets/town/hamlet3.jpg, built as a scene) ----------
// Left to right as painted: the Black Well, the Mission Board, the Apothecary, the Cathedral with the Lord's eye
// over it, the Weaponsmith's forge, the Armourer's stall; the chained Tower on its crag behind.
// Returns { places: id -> { g: group, box: [min, max] world box for clicking, glow: sprite } }.
const TOWN_PAL = { fog: 0x16231f, skyTop: 0x0b1513, skyBot: 0x2a4a40, accent: 0x8cff9c, ground: 0x3a3226, stone: 0x5d615c };
function triPrism(w, h, d) { // a gable roof: a triangle w wide, h high, run d deep along z
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}
export function buildTown3D(world) {
  if (LOOK25) { stage('town3d', 'town'); return (SCENE.places = hamletPlaces()); }
  geo(); clearWorld();
  SCENE.kind = 'town3d';
  const p = TOWN_PAL;
  atmosphere(p, 44, 150);
  R.keyLight.intensity = Math.max(R.keyLight.intensity, 1.1);
  const rng = mulberry(77);
  const W = R.world;
  // materials
  const stone = stoneMat(p.stone, 0.75), stoneDk = stoneMat(p.stone, 0.5), stoneLt = stoneMat(0x7a7c74, 0.9);
  const woodT = wood();
  const woodM = toon(0x6a4a2e, { map: woodT, rimStr: 0.2 }), woodDk = toon(0x3e2a1a, { map: woodT, rimStr: 0.2 });
  const plaster = grungeMat(0xc2b090, 0.95, 0.15), slate = grungeMat(0x3c4046, 0.9, 0.3), shingle = grungeMat(0x5a3e2a, 0.9, 0.25);
  const iron = toon(0x3a3e40, { rimStr: 0.6 }), steel = toon(0x9aa0a4, { rimStr: 0.8 }), black = new THREE.MeshBasicMaterial({ color: 0x060807 });
  const greenWin = new THREE.MeshBasicMaterial({ color: 0x8cff9c, fog: true }), redWin = new THREE.MeshBasicMaterial({ color: 0xff3a24, fog: true });
  const parch = toon(0xd8c8a0, { map: parchment(3), rimStr: 0.1 });
  // builders: every piece is inked and lands in the group it belongs to
  const put = (g, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, ink = true) => {
    const m = ink ? inked(geo, mat, true, 0.04) : new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  const box = (g, mat, x, y, z, w, h, d, ry = 0) => put(g, G.box, mat, x, y + h / 2, z, w, h, d, ry);
  const roof = (g, mat, x, y, z, w, h, d, ry = 0) => put(g, triPrism(w, h, d), mat, x, y, z, 1, 1, 1, ry);
  const glowAt = (g, x, y, z, s, color, op = 0.8) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: true })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); g.add(sp); return sp; };
  const win = (g, x, y, z, w, h, mat = greenWin, ry = 0) => { // a lit lancet window, its arch on top
    const m = new THREE.Mesh(G.plane, mat); m.scale.set(w, h, 1); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
    const a = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 12, 0, Math.PI), mat); a.position.set(x, y + h / 2, z); a.rotation.y = ry; g.add(a);
    glowAt(g, x, y, z + 0.3, Math.max(w, h) * 1.6, mat.color.getHex(), 0.35);
    return m;
  };
  const smoke = (g, x, y, z, color = 0x8a948e, n = 7) => { // a slow column of smoke
    const puffs = [];
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, opacity: 0.3, depthWrite: false, fog: true })); g.add(s); puffs.push(s); }
    R.animated.push((t) => puffs.forEach((s, i) => { const k = ((t * 0.12 + i / n) % 1); s.position.set(x + Math.sin(k * 5 + i) * 0.6 + k * 2.5, y + k * 9, z); const sc = 1.2 + k * 3.5; s.scale.set(sc, sc, 1); s.material.opacity = 0.32 * (1 - k); }));
  };
  const wisps = (g, x, y, z, n = 5) => { // green vapour off the well and the cauldron
    const ws = [];
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(greenGlowMat()); g.add(s); ws.push(s); }
    R.animated.push((t) => ws.forEach((s, i) => { const k = ((t * 0.22 + i / n) % 1); s.position.set(x + Math.sin(t * 1.3 + i * 2) * 0.35 * (0.3 + k), y + k * 3.2, z); const sc = 0.6 + k * 1.2; s.scale.set(sc, sc * 1.4, 1); s.material.opacity = 0.55 * Math.sin(k * Math.PI); }));
  };
  const places = {};
  const place = (id, x, z, hit, label) => { const g = new THREE.Group(); g.position.set(x, 0, z); W.add(g); places[id] = { g, hit, label }; return g; };

  // ground: muddy earth, the cart track to the cathedral steps, puddles that hold the green light
  const gm = toon(new THREE.Color(p.ground).multiplyScalar(1.25), { map: grunge(), rimStr: 0.05 });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(140, 2, 70), gm); ground.position.set(0, -1, -14); ground.receiveShadow = true; W.add(ground);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), toon(0x2a2219, { map: grunge(), rimStr: 0 }));
  for (let i = 0; i < 26; i++) { // the track: patches along a lazy S from the front to the steps
    const t = i / 25, z = 12 - t * 19, x = Math.sin(t * 3.2) * 2.2 - t * 0.6;
    const s = track.clone(); s.rotation.x = -Math.PI / 2; s.rotation.z = rng(); s.scale.set(3.2 - t * 1.2 + rng(), 2.4, 1); s.position.set(x, 0.015 + i * 0.0004, z); s.receiveShadow = true; W.add(s);
  }
  const pud = new THREE.MeshBasicMaterial({ color: 0x5aa07a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, z, w, d] of [[-9, 6, 3.4, 1.2], [9.5, 4.5, 4.2, 1.4], [0.5, 9, 2.4, 0.9], [-14, 1, 2, 0.7]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20), pud); m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.position.set(x, 0.03, z); W.add(m); }
  // the sky, the Lord's eye in the clouds over the cathedral
  addSky(p, false);
  const eye = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ map: lordEye(), transparent: true, opacity: 0.85, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  eye.position.set(0.5, 30, -44); eye.scale.set(1.1, 1.1, 1); W.add(eye); SCENE.eye = eye;
  const eyeHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x5aff8a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  eyeHalo.scale.set(44, 26, 1); eyeHalo.position.set(0.5, 30, -45); W.add(eyeHalo);
  R.animated.push((t) => { const k = 0.85 + Math.sin(t * 0.8) * 0.1; eye.scale.set(1.1, 1.1 * (0.92 + 0.08 * Math.sin(t * 0.5)), 1); eyeHalo.material.opacity = 0.3 * k; });
  // far hills and dead trees
  const hill = grungeMat(0x1c2a26, 1, 0.1);
  for (let i = 0; i < 9; i++) { const h = put(W, G.sph, hill, -60 + i * 15 + rng() * 6, -2, -55 - rng() * 10, 22 + rng() * 14, 10 + rng() * 9, 10, 0, false); h.castShadow = false; }
  const deadTree = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); W.add(g);
    put(g, G.cylT, woodDk, 0, 2, 0, 0.6, 4, 0.6);
    for (let i = 0; i < 5; i++) { const b = put(g, G.cylT, woodDk, 0, 0, 0, 0.18, 2.2, 0.18); b.position.set(Math.cos(i * 1.7) * 0.5, 3 + i * 0.35, Math.sin(i * 1.7) * 0.3); b.rotation.set(Math.sin(i * 2.1) * 0.5, 0, (i % 2 ? 1 : -1) * (0.7 + rng() * 0.4)); }
  };
  deadTree(-19.5, -4, 1.3); deadTree(-22, -10, 1.6); deadTree(21, -9, 1.4);

  // ---- the chained Tower on its crag, far back left ----
  {
    const g = place('tower', -13.5, -19, [[-3, 7, -2], [3, 25, 2]], [0, 23, 2]);
    for (let i = 0; i < 9; i++) { const r = put(g, G.rock, stoneDk, (rng() - 0.5) * 7, 1 + rng() * 3.5, (rng() - 0.5) * 4, 4 + rng() * 3, 5 + rng() * 4, 4 + rng() * 2); r.rotation.set(rng(), rng() * 6, rng()); }
    box(g, stone, 0, 6, 0, 3.6, 14, 3.6);
    box(g, stone, 0, 19.6, 0, 4.4, 1, 4.4);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { box(g, stone, s * 1.75, 20.6, -1.75 + i * 1.17, 0.7, 1.1, 0.6); box(g, stone, -1.75 + i * 1.17, 20.6, s * 1.75, 0.6, 1.1, 0.7); }
    box(g, stone, 1.4, 20.5, 1.2, 1.2, 3.2, 1.2); put(g, G.cone4, slate, 1.4, 24.6, 1.2, 1.1, 1.8, 1.1, Math.PI / 4);
    // chains wound round it
    for (let i = 0; i < 4; i++) { const c = box(g, iron, 0, 7.5 + i * 3, 0, 3.9, 0.22, 3.9); c.rotation.z = (i % 2 ? 0.35 : -0.35); }
    win(g, 0, 16.5, 1.82, 0.5, 1.1);
    win(g, 0, 7.4, 1.82, 1.1, 1.6, redWin); glowAt(g, 0, 7.4, 2.4, 3.5, 0xff3a24, 0.4);
    for (let i = 0; i < 7; i++) box(g, stoneDk, 2.6 + i * 0.5, 6 - i * 0.85, 1.6 + i * 0.25, 1.2, 0.35, 1.4); // the stair up the crag
  }

  // ---- the Black Well (leave), front left ----
  {
    const g = place('leave', -15.2, 3.4, [[-2.2, 0, -1.6], [2.4, 4.4, 1.6]], [0, 3.8, 0.5]);
    put(g, new THREE.CylinderGeometry(1.45, 1.55, 1.3, 16, 1, true), stoneLt, 0, 0.65, 0).material.side = THREE.DoubleSide;
    put(g, new THREE.TorusGeometry(1.45, 0.18, 6, 18), stoneLt, 0, 1.3, 0, 1, 1, 1).rotation.x = Math.PI / 2;
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.35, 18), new THREE.MeshBasicMaterial({ color: 0x0c1a12 })); water.rotation.x = -Math.PI / 2; water.position.y = 1.0; g.add(water);
    glowAt(g, 0, 1.4, 0, 3.6, 0x7dff8a, 0.55);
    for (const s of [-1, 1]) box(g, woodDk, s * 1.55, 0, 0, 0.25, 3.6, 0.25);
    put(g, G.cyl8, woodM, 0, 3.4, 0, 0.3, 3.5, 0.3).rotation.z = Math.PI / 2;
    put(g, G.cyl8, woodDk, 2.0, 3.0, 0, 0.12, 0.8, 0.12).rotation.z = 0.4; // the crank
    box(g, toon(0x9a8a64), 0, 2.2, 0, 0.05, 1.2, 0.05);
    put(g, new THREE.CylinderGeometry(0.3, 0.24, 0.45, 10), woodM, 0, 2.1, 0);
    wisps(g, 0, 1.3, 0.2, 6);
  }
  // ---- the Mission Board ----
  {
    const g = place('missions', -11.6, 1.6, [[-2.2, 0, -0.8], [2.2, 4.8, 0.8]], [0.5, 6.2, 0.5]);
    for (const s of [-1, 1]) box(g, woodDk, s * 1.7, 0, 0, 0.3, 4.1, 0.3);
    box(g, woodM, 0, 1.4, 0, 3.6, 2.3, 0.18);
    roof(g, shingle, 0, 4.0, 0, 4.4, 0.9, 1.4);
    for (let i = 0; i < 7; i++) { const n = new THREE.Mesh(G.plane, parch); n.scale.set(0.55 + rng() * 0.2, 0.7 + rng() * 0.2, 1); n.position.set(-1.3 + (i % 4) * 0.85 + rng() * 0.1, 2.0 + Math.floor(i / 4) * 0.95 + rng() * 0.1, 0.1); n.rotation.z = (rng() - 0.5) * 0.25; g.add(n); }
    const lan = lantern(-9.2, 3.2, 1.9); lan.scale.setScalar(0.7);
  }
  // ---- the Apothecary: a half-timbered house, a flask on its sign, a cauldron at the door ----
  {
    const g = place('apothecary', -6.6, -3.2, [[-3, 0, -2.4], [3.4, 9, 2.6]], [0, 9.6, 1]);
    box(g, stone, 0, 0, 0, 5, 2.8, 4.2);
    box(g, plaster, 0, 2.8, 0.2, 5.6, 3.0, 4.6);
    for (const x of [-2.75, -1, 0.9, 2.75]) box(g, woodDk, x, 2.8, 2.52, 0.2, 3.0, 0.08);
    box(g, woodDk, 0, 2.8, 2.52, 5.6, 0.2, 0.1); box(g, woodDk, 0, 5.6, 2.52, 5.6, 0.2, 0.1);
    for (const s of [-1, 1]) { const b = box(g, woodDk, s * 1.8, 3.2, 2.54, 0.14, 2.5, 0.06); b.rotation.z = s * 0.6; }
    roof(g, shingle, 0, 5.8, 0.2, 6.6, 3.6, 5.4).rotation.y = Math.PI / 2;
    box(g, stoneDk, -1.6, 7.2, -0.8, 0.8, 3.0, 0.8);
    win(g, 0.6, 4.3, 2.58, 0.9, 1.0, new THREE.MeshBasicMaterial({ color: 0xd8c070 }));
    // the stall under an awning: shelves of coloured bottles
    box(g, woodM, 0, 0, 2.6, 3.8, 1.0, 0.8);
    const cols = [0x6aff8a, 0xc43a3a, 0x4a7ad8, 0xd8b04a, 0x9a5ad8];
    for (let i = 0; i < 9; i++) put(g, G.cyl8, new THREE.MeshBasicMaterial({ color: cols[i % 5] }), -1.6 + i * 0.4, 1.2, 2.7 + (i % 2) * 0.2, 0.16, 0.4, 0.16, 0, false);
    put(g, new THREE.BoxGeometry(1, 0.08, 1), shingle, 0, 2.6, 3.2, 4.2, 1, 1.4).rotation.x = 0.35;
    // the sign: a flask hanging off an iron bracket
    box(g, iron, 2.6, 4.2, 2.9, 1.4, 0.1, 0.1);
    put(g, G.sph, new THREE.MeshBasicMaterial({ color: 0x5aff7a, transparent: true, opacity: 0.85 }), 3.1, 3.4, 2.9, 0.7, 0.7, 0.7, 0, false);
    put(g, G.cyl8, steel, 3.1, 3.9, 2.9, 0.18, 0.4, 0.18);
    glowAt(g, 3.1, 3.4, 3.2, 2.2, 0x6aff8a, 0.5);
    // the cauldron
    const cm = put(g, G.sph, iron, 3.2, 0.65, 4.4, 1.4, 1.1, 1.4);
    const brew = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({ color: 0x5aff6a })); brew.rotation.x = -Math.PI / 2; brew.position.set(3.2, 1.12, 4.4); g.add(brew);
    glowAt(g, 3.2, 1.3, 4.4, 2.6, 0x6aff8a, 0.6); wisps(g, 3.2, 1.2, 4.4, 5); void cm;
  }
  // ---- the Cathedral of the Lord (worm) ----
  {
    const g = place('worm', 0.5, -15, [[-7, 0, -6], [7, 22, 8]], [0, 15.5, 6]);
    box(g, stone, 0, 0, -1, 11, 12, 12);                       // the nave
    roof(g, slate, 0, 12, -1, 11.6, 5, 12.2);
    box(g, stone, 0, 0, 5.6, 8, 13, 1.6);                      // the west front
    roof(g, stone, 0, 13, 5.6, 8, 4.2, 1.6);
    for (const s of [-1, 1]) {                                 // the towers and their spires
      box(g, stone, s * 5.4, 0, 5.2, 3, 16, 3);
      put(g, G.cone4, slate, s * 5.4, 19.5, 5.2, 2.4, 7, 2.4, Math.PI / 4);
      for (const k of [-1, 1]) put(g, G.cone4, stoneDk, s * 5.4 + k * 1.35, 17, 6.6, 0.35, 2.2, 0.35, Math.PI / 4);
      win(g, s * 5.4, 11, 6.75, 0.8, 2.0);
      win(g, s * 5.4, 5.6, 6.75, 0.8, 2.2);
      for (let i = 0; i < 3; i++) win(g, s * 5.6, 6 + i * 0, -4.2 + i * 3.2, 0.9, 3, greenWin, s * Math.PI / 2).position.x = s * 5.55;
    }
    put(g, G.cone4, slate, 0, 18.8, -2, 1.3, 9, 1.3, Math.PI / 4);  // the spire over the crossing
    box(g, iron, 0, 17.6, 6.4, 0.25, 2.2, 0.25); box(g, iron, 0, 18.6, 6.4, 1.2, 0.25, 0.25); // the cross on the gable
    // the rose window: green glass, the eye's own colour
    const rose = new THREE.Mesh(new THREE.CircleGeometry(2.3, 28), new THREE.MeshBasicMaterial({ color: 0x8cff9c, map: stainedGlass(4, ['#3a8a4a', '#7dff8f', '#2c6a4a', '#c8ffb0']) }));
    rose.position.set(0, 9.4, 6.45); g.add(rose);
    put(g, new THREE.TorusGeometry(2.35, 0.22, 6, 28), stoneLt, 0, 9.4, 6.45);
    for (let i = 0; i < 8; i++) { const r = box(g, stoneLt, 0, 9.4 - 2.2, 6.47, 0.12, 4.4, 0.1); r.position.y = 9.4; r.rotation.z = i * Math.PI / 8; }
    glowAt(g, 0, 9.4, 7.2, 8, 0x7dff8a, 0.45);
    // the door: a pointed arch in a deep frame
    box(g, stoneDk, 0, 0, 6.45, 3.6, 4.6, 0.3);
    box(g, woodDk, 0, 0, 6.65, 2.4, 3.6, 0.1);
    put(g, new THREE.CircleGeometry(1.2, 12, 0, Math.PI), woodDk, 0, 3.6, 6.7, 1, 1.2, 1, 0, false);
    // the steps down to the square
    for (let i = 0; i < 6; i++) box(g, stoneLt, 0, 0, 7 + i * 0.55, 6.4 - i * 0.2, 1.65 - i * 0.28, 0.6);
    // red banners with a white cross
    banner(0.5 - 3.1, 8.2, -15 + 6.55, 1.3, 3.6, '#7a1c1c', 'cross'); banner(0.5 + 3.1, 8.2, -15 + 6.55, 1.3, 3.6, '#7a1c1c', 'cross');
    godRay(0.5, 18, -12, 10, 30, 0x8cff9c);
  }
  // ---- the Weaponsmith's forge ----
  {
    const g = place('weaponsmith', 5.6, -1.8, [[-3.2, 0, -2.4], [3.2, 9, 2.8]], [0.5, 6.2, 2]);
    box(g, stoneDk, 0, 0, -1.6, 5.6, 4.6, 1);                  // the back wall with the hearth
    box(g, stone, -0.2, 0, -0.9, 2.6, 2.6, 1.4);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.75, 14), new THREE.MeshBasicMaterial({ color: 0xff7a24 })); mouth.position.set(-0.2, 1.3, -0.18); g.add(mouth);
    glowAt(g, -0.2, 1.3, 0.3, 3.4, 0xff8a3a, 0.9);
    const fl = new THREE.PointLight(0xff8a3a, 10, 10, 1.6); fl.position.set(-0.2, 1.5, 1.2); g.add(fl);
    R.animated.push((t) => { fl.intensity = 9 + Math.sin(t * 13) * 1.5 + Math.sin(t * 29) * 1; });
    box(g, stone, -0.2, 2.6, -1.2, 1.4, 6.2, 1.2);              // the chimney
    smoke(g, -0.2, 9, -1.2);
    for (const [x, z] of [[-2.7, 2.2], [2.7, 2.2], [-2.7, -1.2], [2.7, -1.2]]) box(g, woodDk, x, 0, z, 0.3, 4.4, 0.3);
    const rf = put(g, new THREE.BoxGeometry(1, 1, 1), shingle, 0, 4.7, 0.6, 6.4, 0.25, 4.6); rf.rotation.x = 0.28;
    // the anvil on its stump, a grindstone, a rack of blades
    put(g, G.cyl8, woodM, 0.9, 0.45, 1.4, 0.8, 0.9, 0.8);
    box(g, iron, 0.9, 0.9, 1.4, 1.0, 0.35, 0.45); box(g, iron, 1.45, 1.1, 1.4, 0.4, 0.15, 0.3);
    const gs = put(g, G.cyl8, stoneLt, -2.0, 0.9, 1.7, 1.1, 0.2, 1.1); gs.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { box(g, steel, 1.6 + i * 0.22, 0.4, -0.6, 0.07, 1.7 + (i % 2) * 0.4, 0.04); box(g, woodDk, 1.6 + i * 0.22, 0.25, -0.6, 0.14, 0.3, 0.1); }
    box(g, woodDk, 2.15, 1.6, -0.6, 1.6, 0.1, 0.3);
    // the sign: crossed swords on a shield
    box(g, iron, -3.0, 4.0, 2.4, 1.1, 0.1, 0.1);
    put(g, G.box, woodM, -3.4, 3.2, 2.4, 0.9, 1.1, 0.1);
    for (const s of [-1, 1]) { const b = box(g, steel, -3.4, 2.75, 2.48, 0.08, 0.9, 0.04); b.rotation.z = s * 0.7; }
  }
  // ---- the Armourer's stall: a plate harness on its stand, helms on the shelf ----
  {
    const g = place('armourer', 11.2, -3.2, [[-3.2, 0, -2.4], [3.2, 7.4, 3]], [0.3, 7.6, 1.5]);
    box(g, plaster, 0, 0, -1.8, 6, 4.4, 0.8);
    for (const x of [-2.9, 2.9]) box(g, woodDk, x, 0, 1.8, 0.3, 4.2, 0.3);
    box(g, woodDk, 0, 4.2, 1.8, 6.2, 0.3, 0.3);
    roof(g, slate, 0, 4.4, 0, 6.8, 2.6, 4.6).rotation.y = Math.PI / 2;
    box(g, slate, -0.6, 5.0, 1.3, 1.5, 1.4, 1.2); roof(g, slate, -0.6, 6.4, 1.3, 1.7, 0.9, 1.3); // a dormer
    win(g, -0.6, 5.6, 1.95, 0.6, 0.6, new THREE.MeshBasicMaterial({ color: 0xd8c070 }));
    box(g, woodM, 0.6, 1.8, -1.3, 4, 0.15, 0.6); box(g, woodM, 0.6, 2.8, -1.3, 4, 0.15, 0.6);
    for (let i = 0; i < 4; i++) { const h = put(g, new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel, -0.6 + i * 0.9, 1.95 + (i % 2), -1.3); h.scale.y = 1.2; }
    const sh = put(g, G.cyl8, toon(0x6a4a2e, { map: woodT }), 2.3, 2.3, -1.35, 1.3, 0.12, 1.3); sh.rotation.x = Math.PI / 2;
    put(g, G.sph, steel, 2.3, 2.3, -1.25, 0.3, 0.3, 0.15);
    // a mail shirt on a post
    box(g, woodDk, -2.0, 0, 0.4, 0.12, 2.4, 0.12);
    box(g, toon(0x6a7070, { rimStr: 0.7 }), -2.0, 1.2, 0.4, 0.9, 1.2, 0.45);
    // the sign: a great helm
    box(g, iron, 2.7, 4.0, 2.3, 1.2, 0.1, 0.1);
    put(g, G.box, woodM, 3.1, 3.2, 2.3, 0.9, 1.1, 0.1);
    put(g, G.cyl8, steel, 3.1, 3.2, 2.36, 0.5, 0.6, 0.12);
    lantern(11.2 + 1.6, 3.7, -3.2 + 1.9, false).scale.setScalar(0.6);
  }
  // (the Scriptorium tower that stood at the right end was removed on December 18: the Goal button does its job)
  // loose stones and barrels about the square
  const rk = grungeMat(p.stone, 0.6, 0.3);
  for (let i = 0; i < 18; i++) { const r = put(W, G.rock, rk, (rng() - 0.5) * 38, 0.1, 5 + rng() * 9, 0.4 + rng() * 0.6, 0.25 + rng() * 0.3, 0.4 + rng() * 0.5); r.rotation.y = rng() * 6; }
  for (const [x, z] of [[2.6, 1.4], [8.4, 1.6], [-4, 1.4]]) put(W, new THREE.CylinderGeometry(0.5, 0.45, 1.1, 12), woodM, x, 0.55, z);
  dust(0x9dffb0, 60);
  // hover: a soft glow behind the place, and it rises a little
  for (const [id, P] of Object.entries(places)) {
    const [mn, mx] = P.hit;
    P.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: id === 'tower' ? 0xff6a3a : 0x9dffb0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    P.glow.position.set((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2] - 0.5); P.glow.scale.set((mx[0] - mn[0]) * 1.8, (mx[1] - mn[1]) * 1.4, 1); P.g.add(P.glow);
    P.on = 0;
  }
  // XP to spend: gold light bursts behind the Cathedral and out of its rose window (townFlash). One flash every 1.5 s,
  // quick up and slow down, well under the three a second that can harm a photosensitive player
  {
    const P = places.worm, gold = (x, y, z, w, h) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.set(w, h, 1); P.g.add(s); return s; };
    const back = gold(0, 12, -6.5, 34, 38), rose = gold(0, 9.4, 7.4, 19, 19);
    let c = 0;
    R.animated.push((t, dt) => {
      if (!P.flash && !c) return;
      c += dt / 1.5; if (c >= 1) c = P.flash ? c % 1 : 0; // the last flash fades out instead of being cut
      const k = c < 0.12 ? c / 0.12 : Math.pow(1 - (c - 0.12) / 0.88, 2);
      back.material.opacity = c ? k : 0; rose.material.opacity = c ? k : 0;
    });
  }
  R.animated.push((t, dt) => { for (const P of Object.values(places)) { const k = P.hot ? 1 : 0; P.on += (k - P.on) * Math.min(1, dt * 8); P.glow.material.opacity = P.on * 0.4; } });
  SCENE.places = places;
  mergeStatic(W); claimGlows(W);
  return places;
}
// where each place of the 3D hamlet falls on screen, as % of the window: { id: { l, t, w, h, lx, ly } }
export function townRects() {
  const out = {}, v = new THREE.Vector3();
  if (!SCENE.places) return out;
  R.camera.updateMatrixWorld(true);
  for (const [id, P] of Object.entries(SCENE.places)) {
    const [mn, mx] = P.hit; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? mx[0] : mn[0], i & 2 ? mx[1] : mn[1], i & 4 ? mx[2] : mn[2]).add(P.g.position).project(R.camera);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const l = (x0 + 1) * 50, r = (x1 + 1) * 50, t = (1 - y1) * 50, b = (1 - y0) * 50;
    v.set(...P.label).add(P.g.position).project(R.camera); // the label hangs over the door, not off the roof
    out[id] = { l, t: Math.max(0, t), w: r - l, h: b - Math.max(0, t), lx: (v.x + 1) * 50, ly: Math.max(9, (1 - v.y) * 50) };
  }
  return out;
}
// a body standing in the armourer's stall, wearing the goods
export function townDisplay(body) {
  const P = SCENE.places?.armourer; if (!P) return;
  body.root.position.set(0.7, 0, 0.8); body.root.rotation.y = 0.35; P.g.add(body.root);
  body.animate(0.05, { mode: 'idle', facing: 1 });
  if (body.shadow) body.shadow.visible = false;
}
export function townFlash(id, on) { const P = SCENE.places?.[id]; if (P) P.flash = on; }
export function townHover(id, on) { const P = SCENE.places?.[id]; if (P) P.hot = on; }
