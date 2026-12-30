// HOSTBOUND 2.5D prototype — sample scenes. ?view=battle | boss | lineup
import * as THREE from 'three';
import { CAST, PROPS, abbotFlames, glowSprite } from '../../js/sculpt/models.js';
import { sculptMat, U } from '../../js/sculpt/look.js';
import { fbm } from '../../js/sculpt/sdf.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const view = new URLSearchParams(location.search).get('view') || 'battle';
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x16201c, 14, 34);
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 200);

// light: teal sky fill, a cold moon key that casts shadows, a green back rim
scene.add(new THREE.HemisphereLight(0x9cc0b0, 0x1a100c, 1.0));
const key = new THREE.DirectionalLight(0xe6efe2, 2.5); key.position.set(1.5, 8, 10); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -2, near: 1, far: 30 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
scene.add(key);
const back = new THREE.DirectionalLight(0x7fd69a, 1.6); back.position.set(3, 4, -8); scene.add(back);

// the painted world stays: the backdrop is the game's own painting, darkened into the fog
const tl = new THREE.TextureLoader();
function mist() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(40,58,52,0)'); g.addColorStop(0.55, 'rgba(40,58,52,0.85)'); g.addColorStop(1, 'rgba(40,58,52,0)');
  x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
  m.position.set(0, 0.9, -15); scene.add(m);
}
function backdrop(img) {
  mist();
  const tex = tl.load(img); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 36), new THREE.MeshBasicMaterial({ map: tex, color: 0x8a9a92, fog: false }));
  m.position.set(0, 9, -26); scene.add(m);
}
// mud ground: painted by noise into a canvas
function ground() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); const id = x.createImageData(1024, 1024);
  for (let j = 0; j < 1024; j++) for (let i = 0; i < 1024; i++) {
    const n = fbm(i / 60, j / 60, 0.5), m = fbm(i / 11 + 9, j / 11, 2.5), p = fbm(i / 110 + 4, j / 110, 7), st = fbm(i / 4, j / 4, 9);
    let r = 46 + n * 26 + m * 12, g = 38 + n * 20 + m * 9, b = 30 + n * 13 + m * 6;
    if (st > 0.62) { r += 22; g += 20; b += 18; }               // pebbles
    if (Math.abs(fbm(i / 200, j / 30, 3)) < 0.03) { r *= 0.6; g *= 0.6; b *= 0.6; } // ruts
    if (p > 0.42) { const e = Math.min(1, (p - 0.42) * 12); r = r * (1 - e) + 22 * e; g = g * (1 - e) + 36 * e; b = b * (1 - e) + 33 * e; } // puddles
    const k = (i + j * 1024) * 4; id.data[k] = r; id.data[k + 1] = g; id.data[k + 2] = b; id.data[k + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 2.5); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshToonMaterial({ map: tex }));
  g.rotation.x = -Math.PI / 2; g.position.z = -6; g.receiveShadow = true; scene.add(g);
}

function place(obj, x, z = 0, face = 1, y = 0) { const o = obj.root || obj; o.position.set(x, y, z); if (face < 0) o.rotation.y = Math.PI; scene.add(o); return obj; }
function glow(rig, v, color = 0x7dff8a) {
  const m = sculptMat(); m.userData.u.uGlow.value = v; m.userData.u.uGlowColor.value.set(color);
  rig.root.traverse(o => { if (o.isMesh && o.material?.isMeshToonMaterial) o.material = m; });
}
function lanternLight(x, z) { const l = new THREE.PointLight(0x8dff8a, 6, 7, 1.5); l.position.set(x + 0.65, 2.15, z); scene.add(l); }

// ---------- poses (facing +x) ----------
const P = {
  guard: { hipN: [0, 0, 0.35], knN: [0, 0, -0.35], hipF: [0, 0, -0.3], knF: [0, 0, -0.25], drop: 0.05, shN: [0.15, 0, 1.0], elN: [0, 0, 1.1], handN: [0, 0, -0.4], shF: [-0.2, 0, 0.5], elF: [0, 0, 1.4], spine: [0, 0, -0.08], neck: [0, 0, 0.08] },
  windup: { hipN: [0, 0, 0.55], knN: [0, 0, -0.6], hipF: [0, 0, -0.4], knF: [0, 0, -0.15], drop: 0.1, shN: [0.25, 0, 2.6], elN: [0, 0, 0.7], handN: [0, 0, 0.5], shF: [-0.35, 0, 0.55], elF: [0, 0, 1.4], spine: [0, 0, 0.12], neck: [0, 0, -0.08] },
  shield: { hipN: [0, 0, 0.3], knN: [0, 0, -0.3], hipF: [0, 0, -0.3], knF: [0, 0, -0.2], drop: 0.04, shN: [0, 0, 0.6], elN: [0, 0, 1.6], handN: [0, 0, -1.2], shF: [-0.25, 0, 0.75], elF: [0, 0, 1.0], spine: [0, 0, -0.05] },
  lunge: { pelvis: [0, 0, -0.55], hipN: [0, 0, 1.7], knN: [0, 0, -2.1], hipF: [0, 0, 0.7], knF: [0, 0, -2.0], drop: 0.48, shN: [0.25, 0, 1.5], elN: [0, 0, 0.25], shF: [-0.25, 0, 1.15], elF: [0, 0, 0.5], spine: [0, 0, -0.35], neck: [0, 0, 0.85] },
  heavy: { hipN: [0, 0, 0.25], knN: [0, 0, -0.25], hipF: [0, 0, -0.2], knF: [0, 0, -0.2], drop: 0.04, shN: [0, 0, -0.3], elN: [0, 0, 0.7], handN: [0, 0, 1.9], shF: [0, 0, 0.3], elF: [0, 0, 0.3], spine: [0, 0, -0.1], neck: [0, 0, 0.1] },
  limp: { hipN: [0, 0, 0.6], knN: [0, 0, -1.0], hipF: [0, 0, 0.2], knF: [0, 0, -0.7], shN: [0.3, 0, -0.5], elN: [0, 0, 0.3], shF: [-0.4, 0, 0.6], elF: [0, 0, 0.5], spine: [0, 0, -0.3], neck: [0, 0, -0.5], pelvis: [0, 0, 0.25] },
  dead: { pelvis: [0, 0, -1.5], drop: 0.78, hipN: [0, 0, 0.3], knN: [0, 0, -0.4], hipF: [0, 0, -0.1], knF: [0, 0, -0.6], shN: [0, 0, 2.6], elN: [0, 0, 0.2], shF: [0, 0, 1.6], spine: [0, 0, 0.1], neck: [0.4, 0, 0.3] },
  abbot: { shN: [0.2, 0, 0.9], elN: [0, 0, 0.9], handN: [0, 0, -0.6], shF: [-0.15, 0, 0.3], elF: [0, 0, 0.8], spine: [0, 0, 0.1], neck: [0, 0, -0.15] },
  stand: { shN: [0.1, 0, 0.1], elN: [0, 0, 0.3], shF: [-0.1, 0, -0.1], elF: [0, 0, 0.3], hipN: [0, 0, 0.08], hipF: [0, 0, -0.08] },
};

const t0 = performance.now();
if (view === 'portrait') {
  // one character, three-quarters to the camera; ?who=grunt&pose=stand&zoom=head|body
  const q = new URLSearchParams(location.search), who = q.get('who') || 'host', zoom = q.get('zoom') || 'body';
  scene.background = new THREE.Color(0x1d2622); scene.fog = null; ground();
  const r = CAST[who](); r.pose(P[q.get('pose') || 'stand']); if (who === 'bellAbbot') abbotFlames(r);
  place(r, 0, 0, 1); r.root.rotation.y = -(+(q.get('turn') || 0.75));
  r.root.updateMatrixWorld(true);
  const hp = new THREE.Vector3(); r.neck.getWorldPosition(hp); const sc = r.sp.scale ?? 1;
  if (zoom === 'head') { camera.position.set(hp.x + 0.15 * sc, hp.y + 0.2 * sc, hp.z + 0.9 * sc); camera.lookAt(hp.x, hp.y + 0.12 * sc, hp.z); }
  else { const h = hp.y + 0.3 * sc; camera.position.set(0.2, h * 0.62, h * 2.2 + 0.6); camera.lookAt(0, h * 0.5, 0); }
} else if (view === 'lineup') {
  scene.background = new THREE.Color(0x1d2622); scene.fog = null;
  ground();
  const list = [['host', 'guard'], ['bellAbbot', 'abbot']];
  const xs = { host: -5.6, grunt: -3.9, knight: -2.1, ghoul: -0.4, brute: 1.2, bellAbbot: 3.6 };
  for (const [k, p] of list) {
    const r = CAST[k](); r.pose(P[p]); if (k === 'bellAbbot') abbotFlames(r);
    place(r, xs[k], 0, 1); r.root.rotation.y = -0.5;
  }
  const keg = PROPS.keg(); keg.position.set(5.6, 0, 1.4); scene.add(keg);
  const rock = PROPS.rock(2, 0.4); rock.position.set(-0.9, 0, 1.6); scene.add(rock);
  camera.position.set(0.1, 2.4, 13.8); camera.lookAt(0.1, 1.7, 0);
} else if (view === 'battle') {
  backdrop('../../assets/bg/gallow.png'); ground();
  const post = PROPS.lanternPost(); post.position.set(-4.2, 0, -1.6); scene.add(post); lanternLight(-4.2, -1.6);
  const host = place(CAST.host(), -2.3, 0.2, 1); host.pose(P.windup);
  // a militia man held up in the worm's grasp, glowing green
  const held = place(CAST.host(), -0.4, 0.3, -1, 1.15); held.pose(P.limp); held.root.rotation.z = 0.25; glow(held, 0.55);
  for (let i = 0; i < 14; i++) { const s = glowSprite(0x7dff8a, 0.06 + Math.random() * 0.08); s.position.set(-0.4 + (Math.random() - 0.5) * 1.0, 1.4 + Math.random() * 1.6, 0.3 + (Math.random() - 0.5) * 0.6); scene.add(s); }
  const halo = glowSprite(0x4dff6a, 3.2); halo.material.opacity = 0.35; halo.position.set(-0.4, 2.1, 0.2); scene.add(halo);
  const knight = place(CAST.host(), 1.5, -0.1, -1); knight.pose(P.shield);
  const ghoul = place(CAST.host(), 3.1, 0.5, -1); ghoul.pose(P.lunge);
  // a dead militia man, his arm cut off and thrown aside
  const dead = place(CAST.host(), 0.9, 1.4, 1); dead.pose(P.dead); dead.root.rotation.y = -0.3;
  const arm = dead.sever('elN', scene); arm.position.set(1.9, 0.1, 2.5); arm.rotation.set(0.3, 0.9, 1.57);
  const pool = PROPS.bloodPool(0.55, 3); pool.position.set(1.0, 0.005, 1.5); scene.add(pool);
  const pool2 = PROPS.bloodPool(0.22, 5); pool2.position.set(1.95, 0.005, 2.4); scene.add(pool2);
  const keg = PROPS.keg(); keg.position.set(-3.4, 0, 1.0); scene.add(keg);
  for (const [x, z, s, sd] of [[4.4, -0.6, 0.55, 1], [-5.2, 1.8, 0.45, 4], [5.2, 2.2, 0.3, 7], [-1.4, -1.4, 0.35, 9]]) { const r = PROPS.rock(sd, s); r.position.set(x, 0, z); scene.add(r); }
  camera.position.set(0.2, 1.9, 9.0); camera.lookAt(0.2, 1.3, 0);
} else if (view === 'boss') {
  backdrop('../../assets/bg/vhal.png'); ground();
  const post = PROPS.lanternPost(); post.position.set(-4.6, 0, -2); scene.add(post); lanternLight(-4.6, -2);
  const host = place(CAST.host(), -2.1, 0.8, 1); host.pose(P.guard);
  const abbot = place(CAST.bellAbbot(), 1.4, -0.6, -1); abbot.pose(P.abbot); abbotFlames(abbot);
  const brute = place(CAST.host(), 4.2, 0.3, -1); brute.pose(P.heavy);
  const l = new THREE.PointLight(0xffa060, 2.5, 4, 1.8); l.position.set(1.8, 2.6, 0.8); scene.add(l);
  for (const [x, z, s, sd] of [[-4.6, 1.8, 0.5, 2], [5.6, 2.0, 0.4, 5], [-0.6, 1.6, 0.3, 8]]) { const r = PROPS.rock(sd, s); r.position.set(x, 0, z); scene.add(r); }
  camera.position.set(0.3, 2.3, 10.0); camera.lookAt(0.3, 1.75, 0);
}
const camQ = new URLSearchParams(location.search).get('cam');
if (camQ) { const c = camQ.split(',').map(Number); camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], 0); }
window.BUILD_MS = performance.now() - t0;
// post: bloom on glows, then a grade that pulls the colours toward the painted art
const comp = new EffectComposer(renderer);
comp.addPass(new RenderPass(scene, camera));
comp.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.45, 0.9));
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.3,0.59,0.11));
      c = mix(vec3(l), c, 0.82);                                   // a little less colour
      c = mix(c * vec3(0.82, 1.0, 0.96), c, smoothstep(0.1, 0.55, l)); // teal shadows
      c = (c - 0.45) * 1.1 + 0.45;                                  // contrast
      c *= 1.0 - 0.38 * pow(length((vUv - 0.5) * vec2(1.1, 1.3)), 2.2); // vignette
      c += (h(vUv * 900.0 + uTime) - 0.5) * 0.035;                  // grain
      gl_FragColor = vec4(c, 1.0);
    }`,
});
comp.addPass(new OutputPass());
comp.addPass(grade);
function frame(t) { grade.uniforms.uTime.value = (t || 0) * 0.001 % 10; comp.render(); }
renderer.setAnimationLoop(frame);
window.READY = true;
