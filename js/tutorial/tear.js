// PARAXITICAL — where the worm comes from: the Lord's Eye opens in the sky, bells far away hurt it until it has had enough, and it
// weeps and calls its child for help (December 27, Ofek). The worm lies curled up inside the tear, under the YOU arrow; the tear falls, bursts on the floor, and the same
// arrow stands over the same worm (December 27, Ofek: "it isn't clear that the tear IS the worm"). Who rings the bells is not
// told here: BEAT ALL 3 shows it (js/ui/story.js). One shot of about ten seconds in the opening's own field, before the crawl
// (crawl.js, phase 'born'); a click hurries it on.
// After the film (film.js) the bells have rung and the words are said: it starts where that ends, on the same Eye, about to weep.
import * as THREE from 'three';
import { R, addShake, worldToScreen } from '../engine/render.js';
import { magicFx, ring } from '../engine/fx.js';
import { glow } from '../engine/textures.js';
import { SFX } from '../engine/audio.js';
import { lordEyeMesh } from '../world/set25.js';
import { LOOK25 } from '../sculpt/flag.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const TOLLS = [1.2, 2, 2.8], SWELL = 4.7, NAME = 5.4, FALL = 8.7, DROP = 0.7, OUT = 0.45; // seconds: three bells, the tear grows, YOU, it falls, how long that takes, the worm unrolls
const SEEN = 3.7; // where it starts after the film
const LINES = [[3.2, 4.7, 'I\'VE HAD ENOUGH.'], [5.1, 7.5, 'COME, MY CHILD.<br>I NEED YOUR HELP.'], [7.7, FALL + DROP, 'YOU ARE MY TEAR.']]; // what the Eye says: from, until
const WIDE = 1.02, TALL = 1.35, BULB = -0.42; // the tear, in units of the crawling worm: it lies curled in the bulb
const SKY = LOOK25 ? { x: -2.6, y: 3.7, z: -13.4, w: 14, h: 7.6 } : { x: -2.6, y: 5.2, z: -7.5, w: 10, h: 5.4 }; // (the clear sky between the bent tree and the gallows)

function tearMesh() {
  const pts = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI; return new THREE.Vector2(Math.max(0.0001, Math.sin(a) * Math.sin(a / 2) ** 1.5 * WIDE / 0.7), Math.cos(a) * TALL); });
  return new THREE.Mesh(new THREE.LatheGeometry(pts.reverse(), 36), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: { uA: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 vN; varying vec3 vV; uniform float uA;
      void main(){ vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))), e = pow(f, 2.0);
        float wet = smoothstep(0.93, 0.985, dot(n, normalize(vec3(-0.5, 0.45, 0.74)))) + 0.5 * smoothstep(0.96, 0.99, dot(n, normalize(vec3(0.55, -0.5, 0.67))));
        vec3 c = mix(vec3(0.02, 0.20, 0.07), vec3(0.42, 1.0, 0.52), e) + vec3(0.9, 1.0, 0.9) * wet;
        gl_FragColor = vec4(c, clamp(0.05 + e * 0.85 + wet * 0.8, 0.0, 1.0) * uA);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
}
// the Lord's Eye, open in the sky behind the field; also behind the mage, who comes from it (giant.js). `hold` = { lid, pain }
// `near`: hung before the trees and the chapel, and smaller by as much: at the ends of the field the painted sky bends forward and would cut it in two
const NEAR = { y: 3.3, z: -2.6, k: 0.62 };
export function skyEye(x, near = false) {
  const n = near && LOOK25, e = lordEyeMesh(SKY.w * (n ? NEAR.k : 1), SKY.h * (n ? NEAR.k : 1), 0); e.position.set(x, n ? NEAR.y : SKY.y, n ? NEAR.z : SKY.z); e.hold = { lid: 0.02, pain: 0 }; R.world.add(e); return e;
}
export const tearSample = tearMesh; // (js/engine/warm.js builds its program ahead of time)

// the worm rolled up on its line, its head in front and looking to the right; the way it then crawls unrolls it
function curl(W, x) {
  let a = Math.PI / 2; const c = V(x, 0.18, 0), P = [];
  for (let i = 0; i < 60; i++) { const r = 0.6 - 0.19 * i / 59; P.push(V(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r)); a += 0.05 / r; }
  W.path = P; W.pos.copy(P[0]); W.speed = 0; return c;
}

// the updater of the scene: crawl.js calls it every frame until it answers true. film: the film that plays over it, if there is one
export function tearFalls(x, film = null) {
  let calm = false, t = 0, eye = null, tear = null, halo = null, say = [], mid = null, from = null, tolled = 0, pain = 0, tired = false, burst = false;
  const at = V(), land = V(x, 0.18 + 0.1, 0.1), dir = V();
  const start = (C) => {
    mid = curl(C.worm, x); C.worm.g.visible = false;
    eye = skyEye(SKY.x); C.dom.push({ remove: eye.leave });
    tear = tearMesh(); tear.renderOrder = 12; tear.visible = false; R.fx.add(tear);
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x6aff8a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); R.fx.add(halo);
    say = LINES.map(([, , words]) => { const el = document.createElement('div'); el.className = 'tear-say'; el.innerHTML = words; document.body.appendChild(el); C.dom.push(el); return el; });
    for (const o of [tear, halo]) C.dom.push({ remove() { o.removeFromParent(); o.material.dispose(); if (o !== halo) o.geometry.dispose(); } });
    R.camX = R.camTargetX = SKY.x; R.camZoom = 1.1; R.lift = R.liftNow = 1.15; R.camY = 0; R.camLook = 4;
  };
  return (dt, C) => {
    if (!eye) start(C);
    if (film) {
      eye.hold.lid = 1; if (!film.over) { C.hurry = false; return false; } // (it waits behind the film, with its Eye open)
      if (!film.met) { film.met = true; if (!film.lost) { t = film.skipped ? LINES[0][0] - 0.05 : SEEN; tolled = TOLLS.length + 1; calm = tired = !film.skipped; pain = calm ? 0 : 0.6; } else eye.hold.lid = 0.02; }
      const m = eye.material.uniforms.uLook.value, p = eye.position, c = worldToScreen(at.set(p.x + m.x * 0.11 * SKY.w, p.y + m.y * 0.056 * SKY.h, p.z), { x: 0, y: 0 }), e = worldToScreen(at.setX(at.x + 0.15 * SKY.w), { x: 0, y: 0 });
      eye.hold.show = film.melt(dt, c.x, c.y, Math.abs(e.x - c.x)); if (!film.el) film = null;
    }
    if (C.hurry && t < FALL) { t = Math.max(t, FALL - 0.05); C.hurry = false; }
    t += dt; const W = C.worm, H = eye.hold;
    // the Eye: opens, hurt by three bells, and shuts when the tear has left it
    if (t > 0.35 && !tolled) { tolled = 1; SFX.lord(); }
    if (tolled <= TOLLS.length && tolled && t > TOLLS[tolled - 1]) { tolled++; pain = 1; SFX.bell(0.8); addShake(0.35); }
    if (t > LINES[0][0] && tolled > TOLLS.length && !tired) { tired = true; SFX.lord(); addShake(0.25); }
    pain = Math.max(t > SWELL + 0.6 ? (t < FALL ? 0.15 : 0) : t > TOLLS.at(-1) ? (calm ? 0 : 0.5) : tolled > 1 ? 0.32 : 0, pain - dt * 1.1); // (it goes on hurting between the bells, angry red until it weeps, then calmer)
    LINES.forEach(([a, z], i) => { say[i].classList.toggle('in', t >= a && t < z && !(calm && !i)); say[i].classList.toggle('out', t >= z); });
    const open = ease((t - 0.35) / 0.6) * (1 - ease((t - FALL - 0.25) / 0.9)), lid = open * (1 - 0.72 * Math.sin(Math.min(1, pain) * Math.PI * 0.5) ** 2);
    H.lid += (Math.max(0.02, lid) - H.lid) * Math.min(1, dt * 16); H.pain = pain;
    // the tear: at the corner of the lower lid, so near to the lens that nothing of the field hides it
    const grown = ease((t - SWELL) / 1.1), fall = clamp((t - FALL) / DROP, 0, 1), s = 0.12 + 0.88 * grown;
    if (t > SWELL && !burst) {
      dir.set(SKY.x - SKY.w * 0.17, SKY.y - SKY.h * 0.2, SKY.z).sub(R.camera.position); at.copy(R.camera.position).addScaledVector(dir, (0.1 - R.camera.position.z) / dir.z); at.y -= s * TALL * 0.72;
      if (!tear.visible) { tear.visible = halo.visible = W.g.visible = true; SFX.squelch(0.5); }
      if (fall > 0) { from ??= (SFX.whisper?.(), at.clone()); at.lerpVectors(from, land, fall * fall).setY(from.y + (land.y + 0.6 - from.y) * fall * fall); }
      const w = Math.sin(t * 7) * 0.03 * (1 - fall), long = 1 + 0.14 * Math.sin(fall * Math.PI);
      tear.position.copy(at); tear.scale.set(s * (1 - w) / long, s * (1 + w) * long, s * (1 - w) / long);
      halo.position.copy(at).setZ(at.z - 1.2); halo.scale.setScalar(5.2 * s); halo.material.opacity = 0.3 * grown;
      hang(W, at.x, at.y + BULB * s, at.z, s, -Math.PI / 2);
      R.spellLight.position.set(at.x - 0.6, at.y + 0.8, at.z + 2.6); R.spellLight.intensity = 16 * grown; // (the worm inside is seen by it)
      if (t > NAME) { C.you = V(at.x, at.y + TALL * s * 0.72, at.z); }
    }
    // the lens goes down with it, to where the crawl begins
    const k = ease((t - FALL + 0.1) / 1.05); R.camTargetX = SKY.x - 0.3 * k; R.lift = R.liftNow = 1.15 - 2.05 * k; R.camZoom = 1.1 + (C.zoom - 1.1) * k; R.camY = -2.2 * k; R.camLook = 4 - 1.6 * k;
    if (fall >= 1 && !burst) {
      burst = true; C.you = null; SFX.squelch(1); SFX.splat?.(); SFX.possess(); addShake(0.4);
      const p = V(x, 0.5, 0.4); magicFx(p, 0x9dffb0, 1.6); ring(V(x, 0.1, 0), 0x9dffb0, 4.5, 0.7); ring(V(x, 0.1, 0), 0xe8ffe8, 2.4, 0.45);
      R.spellLight.position.set(x, 1.6, 2.2); R.spellLight.intensity = LOOK25 ? 34 : 60;
    }
    if (burst) { // the skin of the tear flies apart, and the worm falls flat on its belly
      const u = (t - FALL - DROP) / OUT, b = clamp(u * 3, 0, 1), f = ease(u);
      tear.scale.set(1 + b * 1.1, 1 - b * 0.75, 1 + b * 1.1); tear.position.y = at.y - b * 0.5; tear.material.uniforms.uA.value = halo.material.opacity = 1 - b; halo.material.opacity *= 0.3;
      hang(W, x, land.y + (at.y + BULB - land.y) * (1 - f), 0.1 * (1 - f), 1, -Math.PI / 2 * (1 - f)); if (f >= 1) W.g.position.set(0, 0, 0);
      R.spellLight.intensity = Math.max(0, R.spellLight.intensity - dt * 40); C.you = V(x, 1, 0);
    }
    return burst && t > FALL + DROP + OUT;
  };
  // the curled worm, moved as one: its middle at (px, py, pz), tilted by `tilt` to show its whole ring to the lens
  function hang(W, px, py, pz, s, tilt) {
    const g = W.g; g.rotation.set(tilt, 0, 0); g.scale.setScalar(s); g.position.copy(mid).multiplyScalar(-s).applyEuler(g.rotation).add(V(px, py, pz));
    if (!tilt && s === 1) g.position.set(0, 0, 0);
  }
}
