// PARAXITICAL — where the worm comes from: the Lord's Eye, open in the sky, weeps it. The worm lies curled up inside the tear, the tear falls and bursts
// on the floor, and the same worm lies there under the YOU arrow (December 27, Ofek: "it isn't clear that the tear IS the worm"). In the opening's
// own field, before the crawl (crawl.js, phase 'born'). It starts in one of three places:
//   after the film (film.js)   the film's own Eye hangs in this sky, and it weeps at once, while the voice of the film says its last words
//   the film was skipped       the tear grows and falls in the game's own sky, with the film's last words
//   there was no film          first the Eye tells the story in a few words, hurt by what it says; a click goes on to the next ones
import * as THREE from 'three';
import { R, addShake, worldToScreen } from '../engine/render.js';
import { magicFx, ring } from '../engine/fx.js';
import { glow } from '../engine/textures.js';
import { SFX } from '../engine/audio.js';
import { lordEyeMesh } from '../world/set25.js';
import { LOOK25 } from '../sculpt/flag.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const SWELL = 10.6, NAME = 11.3, FALL = 13.6, DROP = 0.7, OUT = 0.45; // seconds: the tear grows, YOU, it falls, how long that takes, the worm unrolls
const LINES = [[0.9, 3.1, 'WORM. MY SON.'], [3.3, 5.5, 'MY CHILDREN BETRAYED ME.', 1], [5.7, 7.9, 'THREE OF THEM MUST DIE.', 1], [8.1, 10.5, 'RIP MY SOUL OUT OF THEIR HEARTS.', 1], [10.9, FALL + DROP, 'GO, WORM!<br>AND FIND YOUR HOST.']]; // what the Eye says: from, until, the words, 1 = it hurts
const WIDE = 1.02, TALL = 1.35, BULB = -0.42; // the tear, in units of the crawling worm: it lies curled in the bulb
const SKY = LOOK25 ? { x: -2.6, y: 3.7, z: -13.4, w: 14, h: 7.6 } : { x: -2.6, y: 5.2, z: -7.5, w: 10, h: 5.4 }; // (the clear sky between the bent tree and the gallows)
const LOW = 0.45; // the film's Eye hangs a little lower, so that the window's edge doesn't cut its upper lid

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

// the film's Eye, hung in the game's sky as a picture where the game has its own. It passes through the picture's grade like everything in the scene
// (js/sculpt/post.js), so its light is first bent the other way: it looks just as it did in the film
function hungEye() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uMap: { value: null }, uA: { value: 0 }, uBend: { value: R.composer ? 1 : 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform float uA; uniform float uBend;
      void main(){ vec4 t = texture2D(uMap, vUv); vec3 y = min(pow(t.rgb, vec3(2.2)), vec3(0.93)), a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y;
        gl_FragColor = vec4(mix(y, (sqrt(b * b + 0.56 * a * y) - b) / (2.0 * a) / 1.34, uBend), t.a * uA);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; return m;
}
// the worm rolled up on its line, its head in front and looking to the right; the way it then crawls unrolls it
function curl(W, x) {
  let a = Math.PI / 2; const c = V(x, 0.18, 0), P = [];
  for (let i = 0; i < 60; i++) { const r = 0.6 - 0.19 * i / 59; P.push(V(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r)); a += 0.05 / r; }
  W.path = P; W.pos.copy(P[0]); W.speed = 0; return c;
}

// the updater of the scene: crawl.js calls it every frame until it answers true. film: the film that plays over it, if there is one
export function tearFalls(x, film = null) {
  let t = 0, voice = null, shown = null, eye = null, tear = null, halo = null, say = [], mid = null, from = null, said = -1, pain = 0, burst = false;
  const at = V(), land = V(x, 0.18 + 0.1, 0.1), dir = V();
  const start = (C) => {
    mid = curl(C.worm, x); C.worm.g.visible = false;
    eye = skyEye(SKY.x); C.dom.push({ remove: eye.leave });
    if (film) film.eyeAt = () => { const a = worldToScreen(V(SKY.x, SKY.y - LOW, SKY.z)), b = worldToScreen(V(SKY.x - SKY.w * 0.46, SKY.y - LOW, SKY.z)); return [a.x, a.y, a.x - b.x]; }; // (0.46: from the middle of the picture of it to the corner of the Eye, set25.js)
    if (film) { // (it waits there unseen, so that its program is ready)
      shown = hungEye(); shown.position.copy(eye.position); R.world.add(shown); C.dom.push({ remove() { shown.removeFromParent(); shown.geometry.dispose(); shown.material.uniforms.uMap.value?.dispose(); shown.material.dispose(); } });
      film.hang = (pic, E) => { const w = SKY.w * 0.46 / E.w, h = w * pic.height / pic.width; shown.scale.set(w, h, 1); shown.position.set(SKY.x + (0.5 - E.x) * w, SKY.y - LOW + (E.y - 0.5) * h, SKY.z); shown.material.uniforms.uMap.value = new THREE.CanvasTexture(pic); eye.hold.show = 0; };
    }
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
      if (!film.met) { film.met = true; if (film.lost) eye.hold.lid = 0.02; else if (film.skipped) { t = SWELL - 0.1; said = LINES.length - 2; } else { voice = film; t = SWELL + film.weeps(); said = LINES.length - 1; } }
      film = null; // (it fades by itself from here)
    }
    if (C.hurry && t < FALL) { const next = !voice && LINES.find(([a]) => a > t + 0.1); t = next ? next[0] : FALL - 0.05; C.hurry = false; }
    t += dt; if (voice?.el) t = Math.max(t, SWELL + voice.weeps()); const W = C.worm, H = eye.hold;
    // the Eye: opens, winces at every one of its children it speaks of, and shuts when the tear has left it
    LINES.forEach(([a, z, , hurts], i) => { if (t >= a && i > said) { said = i; if (t < FALL) { SFX.lord(); if (hurts) { pain = 1; addShake(0.25); } } } say[i].classList.toggle('in', !voice && t >= a && t < z); say[i].classList.toggle('out', t >= z); });
    pain = Math.max(t > SWELL + 0.6 ? (t < FALL ? 0.15 : 0) : said > 0 && t < SWELL && !voice ? 0.32 : 0, pain - dt * 1.1); // (it goes on hurting between the words, angry red until it weeps, then calmer)
    const open = ease((t - 0.35) / 0.6) * (1 - ease((t - FALL - 0.25) / 0.9)), lid = open * (1 - 0.72 * Math.sin(Math.min(1, pain) * Math.PI * 0.5) ** 2);
    H.lid += (Math.max(0.02, lid) - H.lid) * Math.min(1, dt * 16); H.pain = pain;
    if (shown) shown.material.uniforms.uA.value = H.show === 0 ? open : 0;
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
