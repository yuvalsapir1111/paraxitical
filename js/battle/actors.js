// PARAXITICAL — procedural cel-shaded bodies made of severable parts.
import * as THREE from 'three';
import { R, toon, inked } from '../engine/render.js';
import { addGib, blood, organs, guts } from '../engine/fx.js';
import { TUNE } from '../game/data.js';
import { LOOK25 } from '../sculpt/flag.js';
import { emblem, rag } from '../engine/textures.js';
import { dressBody, PUPPET } from '../art/puppet.js';
import { dressBug, BUG_TINT } from './bugs.js';
import { dressPuppetGear } from '../art/gearlook.js';
import { dressHostFrames, animateFrames } from '../art/hostart.js';
import { dress25, has25, stump25, release25, hostKind } from '../sculpt/dress25.js';
import { livePose, recoil } from './motion.js';

const G = {};
function geos() {
  if (G.ready) return G;
  G.ready = true;
  G.box = new THREE.BoxGeometry(1, 1, 1);
  G.limb = new THREE.CapsuleGeometry(0.5, 1, 3, 8); // unit capsule, scaled
  G.head = new THREE.IcosahedronGeometry(0.5, 1);
  G.sph = new THREE.SphereGeometry(0.5, 10, 8);
  G.cone = new THREE.ConeGeometry(0.5, 1, 8);
  G.cone4 = new THREE.ConeGeometry(0.5, 1, 4);
  G.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  G.stump = new THREE.CylinderGeometry(0.5, 0.5, 0.08, 10);
  G.torus = new THREE.TorusGeometry(0.5, 0.06, 6, 16, Math.PI * 1.1);
  const bell = new THREE.LatheGeometry([
    new THREE.Vector2(0.05, 1.0), new THREE.Vector2(0.28, 0.95), new THREE.Vector2(0.36, 0.7),
    new THREE.Vector2(0.4, 0.35), new THREE.Vector2(0.52, 0.08), new THREE.Vector2(0.56, 0.0), new THREE.Vector2(0.48, 0.0),
  ], 14);
  G.bell = bell;
  G.meat = toon(0x6e1414, { rimStr: 0.2, rough: 0.22 });
  G.bone = toon(0xd8cfba, { rimStr: 0.4 });
  G.eye = new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: true });
  G.eyeGreen = new THREE.MeshBasicMaterial({ color: 0x9dff9d, fog: true });
  G.eyeRed = new THREE.MeshBasicMaterial({ color: 0xff3030, fog: true });
  G.worm = toon(0x9ed99a, { emissive: 0x2c5a2c, emissiveIntensity: 0.8, rim: 0xc8ffc8, rimStr: 0.8 });
  if (LOOK25) { G.worm = wormMat(0xd9dcc0, 0x4dff5e); G.wormRed = wormMat(0xd8b0a0, 0xff3a22); return G; }
  G.wormRed = toon(0xc84040, { emissive: 0x5a0a0a, emissiveIntensity: 0.8, rim: 0xff9090, rimStr: 0.8 });
  return G;
}

// the worm: wet, pale, almost see-through, with a light beating inside it
const PULSE = { value: 0 };
export function wormMat(skin, light) {
  const m = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.16, transparent: true, opacity: 0.93 });
  m.userData.u = { uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(0xffffff) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.u, { uPulse: PULSE, uIn: { value: new THREE.Color(light) } });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPulse; uniform vec3 uIn; uniform float uFlash; uniform vec3 uFlashColor;')
      .replace('#include <opaque_fragment>', `float core = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        outgoingLight += uIn * pow(core, 1.6) * (0.5 + 0.45 * uPulse); diffuseColor.a = mix(0.98, 0.72, core); // the light sits deep, the skin is a film over it
        #include <opaque_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlashColor, uFlash);`);
  };
  m.customProgramCacheKey = () => 'reliquary-worm';
  return m;
}

function mesh(geo, mat, sx, sy, sz, x = 0, y = 0, z = 0, outline = true, thick = 0.03) {
  const m = inked(geo, mat, outline, thick);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  return m;
}

// ---------- Body ----------
// opts: scale, bulk, skin, cloth, cloth2, metal, head ('bare','hood','helm','mitre','skull'),
// weapon ('sword','axe','maul','flail','bow','claws','staff','none'), shield, hunch, parasite
export class Body {
  constructor(opts = {}) {
    geos();
    this.o = opts;
    const s = this.scale = opts.scale ?? 1;
    const bulk = opts.bulk ?? 1;
    this.mats = [];
    const M = (c, extra) => { const m = toon(c, extra); this.mats.push(m); return m; };
    this.skin = M(opts.skin ?? 0xb8a58f);
    this.cloth = M(opts.cloth ?? 0x4a4f52);
    this.cloth2 = M(opts.cloth2 ?? 0x2b2e30);
    this.metal = M(opts.metal ?? 0x8a9296, { rimStr: 0.8 });
    this.dark = M(0x1b1c1e);
    this.root = new THREE.Group();   // world position; rotates in the screen plane (spins, falls)
    this.yaw = new THREE.Group();    // facing
    this.inner = new THREE.Group();  // scaled container
    this.inner.scale.setScalar(s);
    this.root.add(this.yaw);
    this.yaw.add(this.inner);

    const legLen = 0.95, torsoH = 0.62 * (opts.tall ?? 1), tw = 0.5 * bulk, td = 0.3 * bulk;
    this.dims = { legLen, torsoH, tw, td };
    // pelvis
    const hips = this.hips = new THREE.Group();
    hips.position.y = legLen;
    this.inner.add(hips);
    hips.add(mesh(G.box, this.cloth2, tw * 0.95, 0.24, td * 0.95, 0, 0.02, 0));
    hips.add(mesh(G.box, this.dark, tw * 1.0, 0.07, td * 1.02, 0, 0.12, 0, false)); // belt
    // legs
    this.legL = this._leg(-tw * 0.26, legLen, bulk);
    this.legR = this._leg(tw * 0.26, legLen, bulk);
    hips.add(this.legL, this.legR);
    // torso
    const torso = this.torso = new THREE.Group();
    torso.position.y = 0.12;
    hips.add(torso);
    torso.add(mesh(G.box, this.cloth, tw, torsoH, td, 0, torsoH / 2, 0));
    if (opts.tabard) {
      const tm = new THREE.MeshToonMaterial({ map: emblem(opts.tabard, '#b89a52', true, opts.emblem || 'cross'), gradientMap: R.ramp, side: THREE.DoubleSide, alphaTest: 0.5 });
      const tl = torsoH * 0.8 + 0.75;
      const tg = new THREE.PlaneGeometry(tw * 0.78, tl); tg.translate(0, -tl / 2, 0);
      const tab = new THREE.Mesh(tg, tm);
      tab.position.set(0, torsoH * 0.88, td / 2 + (opts.armor ? 0.06 : 0.02));
      torso.add(tab);
      this.tabard = tab;
    } else {
      torso.add(mesh(G.box, this.cloth2, tw * 0.7, torsoH * 0.85, 0.04, 0, torsoH * 0.47, td / 2 + 0.01, false)); // tabard
    }
    if (opts.cape) {
      const cm = new THREE.MeshToonMaterial({ map: rag(opts.cape, Math.floor(Math.random() * 9)), gradientMap: R.ramp, side: THREE.DoubleSide, alphaTest: 0.5 });
      cm.userData.u = null;
      const cl = torsoH + legLen * (opts.capeLen ?? 0.95);
      const cg = new THREE.PlaneGeometry(tw * 1.7, cl, 4, 8); cg.translate(0, -cl / 2, 0);
      const cape = new THREE.Mesh(cg, cm);
      cape.position.set(0, torsoH - 0.02, -td / 2 - 0.05);
      torso.add(cape);
      this.cape = cape; this.capeBase = cg.attributes.position.array.slice(); this.capeLen = cl;
      this.capeSwing = 0;
    }
    if (opts.armor) {
      torso.add(mesh(G.box, this.metal, tw * 1.08, torsoH * 0.55, td * 1.1, 0, torsoH * 0.68, 0));
      for (const sx of [-1, 1]) torso.add(mesh(G.sph, this.metal, 0.32 * bulk, 0.22, 0.3 * bulk, sx * tw * 0.55, torsoH - 0.02, 0));
    }
    if (opts.hunch) torso.rotation.x = 0.45;
    // head
    const head = this.head = new THREE.Group();
    head.position.y = torsoH;
    torso.add(head);
    head.add(mesh(G.cyl, this.skin, 0.14, 0.14, 0.14, 0, 0.06, 0, false)); // neck
    const hs = opts.headSize ?? 1;
    head.add(mesh(G.head, this.skin, 0.36 * hs, 0.4 * hs, 0.36 * hs, 0, 0.27, 0));
    this.eyes = [];
    for (const ex of [-0.07, 0.07]) {
      const e = new THREE.Mesh(G.box, G.eye);
      e.scale.set(0.05, 0.03, 0.02);
      e.position.set(ex * hs, 0.3, 0.165 * hs);
      head.add(e); this.eyes.push(e);
    }
    this._headgear(opts.head ?? 'bare', hs);
    // arms
    this.armL = this._arm(-1, tw, torsoH, bulk);
    this.armR = this._arm(1, tw, torsoH, bulk);
    torso.add(this.armL, this.armR);
    this._weapon(opts.weapon ?? 'none');
    if (opts.shield) {
      const sh = mesh(G.box, this.metal, 0.08, 0.6, 0.45, -0.08, -0.45, 0.08);
      sh.add(mesh(G.box, this.cloth, 0.05, 0.4, 0.3, -0.04, 0, 0, false));
      this.armL.add(sh);
      this.shield = sh;
    }
    // blob shadow
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45 * bulk, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03;
    this.shadow = shadow; // placed in the world by its owner (stays flat on the ground)

    this.attached = { head: true, armL: true, armR: true, legL: true, legR: true, torso: true };
    this.phase = Math.random() * 6;
    this.flash = 0;
    this.swell = 0;
    this._baseMeshes = [];
    this.inner.traverse(o => { if (o.isMesh) this._baseMeshes.push(o); });
    if (opts.parasite) this.addParasite(opts.parasite);
  }

  _leg(x, len, bulk) {
    const g = new THREE.Group();
    g.position.set(x, 0, 0);
    g.add(mesh(G.limb, this.cloth2, 0.17 * bulk, len * 0.62, 0.17 * bulk, 0, -len * 0.42, 0));
    g.add(mesh(G.box, this.dark, 0.17 * bulk, 0.16, 0.3, 0, -len + 0.08, 0.05));
    return g;
  }
  _arm(side, tw, torsoH, bulk) {
    const g = new THREE.Group();
    g.position.set(side * (tw / 2 + 0.07 * bulk), torsoH - 0.08, 0);
    g.add(mesh(G.limb, this.cloth, 0.14 * bulk, 0.42, 0.14 * bulk, 0, -0.3, 0));
    g.add(mesh(G.sph, this.skin, 0.13 * bulk, 0.13 * bulk, 0.13 * bulk, 0, -0.62, 0, false));
    g.userData.side = side;
    return g;
  }
  _headgear(type, hs) {
    const h = this.head;
    if (type === 'hood') {
      h.add(mesh(G.cone, this.cloth, 0.46 * hs, 0.55 * hs, 0.46 * hs, 0, 0.42 * hs, -0.02));
      h.add(mesh(G.sph, this.cloth, 0.42 * hs, 0.4 * hs, 0.42 * hs, 0, 0.27 * hs, -0.04));
    } else if (type === 'helm') {
      h.add(mesh(G.cyl, this.metal, 0.42 * hs, 0.36 * hs, 0.42 * hs, 0, 0.32 * hs, 0));
      h.add(mesh(G.box, this.dark, 0.3 * hs, 0.04, 0.05, 0, 0.3 * hs, 0.2 * hs, false)); // visor slit
      h.add(mesh(G.cone4, this.metal, 0.3 * hs, 0.14, 0.3 * hs, 0, 0.56 * hs, 0, false));
    } else if (type === 'mitre') {
      h.add(mesh(G.cone4, this.cloth2, 0.36 * hs, 0.7 * hs, 0.3 * hs, 0, 0.72 * hs, 0));
    } else if (type === 'skull') {
      for (const e of this.eyes) e.material = G.eyeRed;
    } else if (type === 'crown') {
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2;
        h.add(mesh(G.cone4, this.metal, 0.07, 0.2, 0.07, Math.cos(a) * 0.15, 0.53, Math.sin(a) * 0.15, false));
      }
    } else {
      h.add(mesh(G.sph, this.cloth2, 0.38 * hs, 0.2 * hs, 0.38 * hs, 0, 0.42 * hs, -0.03, false)); // hair
    }
  }
  _weapon(type) {
    const a = this.armR;
    const w = new THREE.Group();
    w.position.set(0, -0.62, 0.02);
    a.add(w);
    this.weapon = w;
    const metal = this.metal;
    if (type === 'sword') {
      w.add(mesh(G.box, this.dark, 0.05, 0.22, 0.05, 0, 0, 0, false));
      w.add(mesh(G.box, metal, 0.3, 0.05, 0.06, 0, -0.1, 0, false));
      w.add(mesh(G.box, metal, 0.07, 0.95, 0.025, 0, -0.6, 0));
      w.rotation.x = 1.15;
    } else if (type === 'axe') {
      w.add(mesh(G.box, this.dark, 0.05, 0.9, 0.05, 0, -0.35, 0));
      w.add(mesh(G.box, metal, 0.05, 0.32, 0.3, 0, -0.72, 0.12));
      w.rotation.x = 1.1;
    } else if (type === 'maul') {
      w.add(mesh(G.box, this.dark, 0.07, 1.1, 0.07, 0, -0.45, 0));
      w.add(mesh(G.box, metal, 0.32, 0.32, 0.5, 0, -1.0, 0));
      w.rotation.x = 1.0;
    } else if (type === 'flail') {
      w.add(mesh(G.box, this.dark, 0.05, 0.5, 0.05, 0, -0.2, 0, false));
      w.add(mesh(G.sph, metal, 0.24, 0.24, 0.24, 0, -0.72, 0));
      w.rotation.x = 1.2;
    } else if (type === 'claws') {
      for (const dx of [-0.05, 0, 0.05]) w.add(mesh(G.cone4, G.bone, 0.04, 0.3, 0.04, dx, -0.12, 0.05, false));
      // left claws too
      const w2 = new THREE.Group(); w2.position.set(0, -0.62, 0.02); this.armL.add(w2);
      for (const dx of [-0.05, 0, 0.05]) w2.add(mesh(G.cone4, G.bone, 0.04, 0.3, 0.04, dx, -0.12, 0.05, false));
    } else if (type === 'bow') {
      const bow = mesh(G.torus, this.dark, 1.2, 1.2, 1.2, 0, 0, 0, false);
      bow.rotation.set(0, Math.PI / 2, Math.PI / 2 + 0.3);
      const g = new THREE.Group(); g.position.set(0, -0.62, 0.05); g.add(bow);
      this.armL.add(g);
      this.bow = g;
    } else if (type === 'staff') {
      w.add(mesh(G.box, this.dark, 0.08, 2.2, 0.08, 0, 0.2, 0));
      w.rotation.x = 0.2;
    } else if (type === 'spear') {
      w.add(mesh(G.box, this.dark, 0.05, 2.1, 0.05, 0, -0.45, 0, false));
      const tip = mesh(G.cone4, metal, 0.12, 0.4, 0.06, 0, -1.65, 0); tip.rotation.x = Math.PI; w.add(tip);
      w.rotation.x = 1.45;
    } else if (type === 'hook') {
      w.add(mesh(G.box, this.dark, 0.05, 0.8, 0.05, 0, -0.3, 0, false));
      w.add(mesh(G.torus, metal, 0.4, 0.4, 0.4, 0.08, -0.75, 0, false));
      w.rotation.x = 1.0;
    }
  }

  addParasite(kind) {
    geos();
    const add = (parent, m) => { parent.add(m); return m; };
    this.parasiteKind = kind;
    if (kind === 'vermis') {
      // worm tail curling out of the ear, glowing
      const t = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const seg = mesh(G.sph, G.worm, 0.09 - i * 0.012, 0.09 - i * 0.012, 0.09 - i * 0.012, 0.19 + i * 0.05, 0.3 - i * 0.07 + Math.sin(i) * 0.03, -0.02 - i * 0.03, false);
        t.add(seg);
      }
      add(this.head, t);
      this.wormTail = t;
      for (const e of this.eyes) e.material = G.eyeGreen;
    } else if (kind === 'heartwyrm') {
      const c = mesh(G.sph, G.worm, 0.24, 0.24, 0.12, 0, this.dims.torsoH * 0.62, this.dims.td / 2 + 0.03);
      add(this.torso, c);
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * Math.PI * 2;
        const t = add(this.torso, mesh(G.limb, G.worm, 0.04, 0.25, 0.04, Math.cos(a) * 0.17, this.dims.torsoH * 0.62 + Math.sin(a) * 0.17, this.dims.td / 2 + 0.03, false)); t.rotation.z = a + Math.PI / 2; (this.wormParts ||= []).push(t);
      }
      this.wormTail = c;
    } else if (kind === 'graftedHand') {
      const claw = new THREE.Group(); claw.position.set(0, -0.62, 0);
      claw.add(mesh(G.sph, G.worm, 0.2, 0.22, 0.2, 0, 0, 0));
      for (const dx of [-0.08, 0, 0.08]) claw.add(mesh(G.cone4, G.worm, 0.06, 0.42, 0.06, dx, -0.26, 0.04, false));
      add(this.armL, claw);
      this.wormTail = claw;
    } else if (kind === 'crown') {
      // the head becomes a crown of tendrils
      for (const c of [...this.head.children]) if (c !== this.head.children[0]) c.visible = false;
      const k = new THREE.Group();
      k.add(mesh(G.sph, G.worm, 0.3, 0.26, 0.3, 0, 0.24, 0));
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        const t = mesh(G.cone, G.worm, 0.07, 0.55, 0.07, Math.cos(a) * 0.14, 0.5, Math.sin(a) * 0.14, false);
        t.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
        k.add(t);
      }
      k.add(mesh(G.sph, G.eyeGreen, 0.08, 0.08, 0.08, 0, 0.28, 0.13, false));
      add(this.head, k);
      this.wormTail = k;
    } else if (kind === 'spineLeech') {
      for (let i = 0; i < 6; i++) { const t = add(this.torso, mesh(G.cone4, G.worm, 0.08, 0.25, 0.08, 0, 0.08 + i * 0.1, -this.dims.td / 2 - 0.05, false)); t.rotation.x = -1.3; (this.wormParts ||= []).push(t); }
      this.wormTail = this.torso;
    } else if (kind === 'gutMother') {
      const b = mesh(G.sph, G.worm, 0.42, 0.36, 0.32, 0, 0.12, this.dims.td / 2 - 0.02);
      add(this.torso, b);
      this.wormTail = b;
    } else if (kind === 'eyeSwarm') {
      for (let i = 0; i < 7; i++) {
        const e = mesh(G.sph, G.eyeGreen, 0.06, 0.06, 0.06, (Math.random() - 0.5) * 0.3, 0.2 + Math.random() * 0.25, 0.15 + Math.random() * 0.05, false);
        add(this.head, e); (this.wormParts ||= []).push(e);
      }
      this.wormTail = this.head;
    }
  }

  setEyes(mat) { for (const e of this.eyes) { e.material = mat === 'green' ? e.userData.lit || G.eyeGreen : mat === 'red' ? G.eyeRed : e.userData.own || G.eye; for (const s of e.userData.green || []) s.visible = mat === 'green'; if (this.sprite) { e.visible = !!mat; e.scale.set(0.09, 0.06, 0.09); e.position.z = Math.abs(e.position.z); } } }

  // Boil: how hot the body is, 0..1 (js/sculpt/look.js draws it; the old puppets only redden)
  setHeat(v) { if (this.u25) this.u25.uHeat.value = v; else if (v > 0) this.setFlash(v * 0.6, 0xff3020); }
  setFlash(v, color) {
    this.flash = v;
    for (const m of this.mats) { m.userData.u.uFlash.value = v; if (color) m.userData.u.uFlashColor.value.setHex(color); }
  }

  // world position of a part (for blood origins etc.)
  partPos(name, out = new THREE.Vector3()) {
    const p = this[name] || this.torso;
    p.getWorldPosition(out);
    if (name === 'torso') out.y += 0.3 * this.scale;
    if (name === 'head') out.y += 0.25 * this.scale;
    return out;
  }

  handPos() {
    const p = new THREE.Vector3(0, this.attached.armL ? -0.65 : 0.5, 0);
    (this.attached.armL ? this.armL : this.torso).localToWorld(p);
    return p;
  }

  // Detach a part as a flying gib. Returns true if it was attached.
  sever(name, vel = new THREE.Vector3(0, 4, 0), spin = 10) {
    if (!this.attached[name]) return false;
    const part = this[name];
    if (!part || !part.parent) return false;
    this.attached[name] = false;
    if (name === 'torso') { this.attached.head = this.attached.head && true; this.attached.armL = false; this.attached.armR = false; }
    const parent = part.parent;
    // stump on the body
    let stump;
    if (this.sculpted) { // sculpted bodies: a meat-and-bone cap on each side of the cut
      stump = stump25(this, name, false); stump.position.copy(part.position); parent.add(stump);
      part.add(stump25(this, name, true));
    } else {
      stump = mesh(G.stump, G.meat, 0.2, 1, 0.2, part.position.x, part.position.y, part.position.z, false);
      if (name.startsWith('arm')) stump.rotation.z = Math.PI / 2;
      parent.add(stump);
      // cap on the part
      part.add(mesh(G.stump, G.meat, 0.18, 1, 0.18, 0, 0, 0, false));
    }
    if (this.fused) release25(this, part);
    const wp = new THREE.Vector3(); part.getWorldPosition(wp);
    const v = vel.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 2));
    addGib(part, v, new THREE.Vector3((Math.random() - 0.5) * spin, (Math.random() - 0.5) * spin, (Math.random() - 0.5) * spin), name === 'torso' ? 0.35 * this.scale : 0.18 * this.scale, 2.0);
    // the part may be scaled by the inner container: preserve world scale
    blood(wp, 26, v.clone().normalize(), 7, 0.8);
    this.bleeding = Math.max(this.bleeding || 0, 1.4);
    this.stumpRefs = this.stumpRefs || [];
    this.stumpRefs.push(stump);
    (this.stumps = this.stumps || {})[name] = stump; // where the part was, for a body that falls later (js/battle/ragdoll.js)
    return true;
  }

  // Split at the waist: upper body flies, organs spill.
  splitTorso(vel = new THREE.Vector3(0, 6, 0)) {
    if (!this.attached.torso) return false;
    const wp = this.partPos('hips');
    wp.y += 0.15 * this.scale;
    this.sever('torso', vel, 8);
    guts(wp, vel.clone().normalize(), 6);
    organs(wp, 3, null, 5);
    return true;
  }

  // Blow the body apart in every direction.
  explode(dir = new THREE.Vector3(0, 1, 0), power = 9) {
    const order = ['head', 'armL', 'armR', 'legL', 'legR'];
    for (const n of order) {
      if (Math.random() < 0.85 || n === 'head') {
        const d = dir.clone().multiplyScalar(power * 0.6).add(new THREE.Vector3((Math.random() - 0.5) * power, Math.random() * power, (Math.random() - 0.5) * power * 0.5));
        this.sever(n, d, 16);
      }
    }
    const center = this.partPos('hips');
    this.splitTorso(dir.clone().multiplyScalar(power * 0.5).add(new THREE.Vector3(0, power * 0.6, 0)));
    blood(center, 60, dir, power, 1.6);
    organs(center, 4, dir, power);
  }

  // A random still-attached limb name (for incremental dismemberment).
  nextLimb() {
    const order = ['armL', 'armR', 'legL', 'legR', 'head'];
    const avail = order.filter(n => this.attached[n]);
    return avail.length ? avail[Math.floor(Math.random() * avail.length)] : null;
  }

  // ---------- Animation ----------
  // st: { mode: 'idle'|'walk'|'attack'|'flail'|'stun'|'down'|'dead'|'cast'|'shoot', t, speed, facing }
  // A sculpted body moves with all its joints (js/battle/motion.js), a dead one falls by its own weight (js/battle/ragdoll.js)
  animate(dt, st) {
    if (this.rag) { this.rag.step(dt); this.wounds(dt); }
    else if (this.sculpted && this.knL) livePose(this, dt, st);
    else this.gamePose(dt, st);
  }
  recoil(dirX, k) { recoil(this, dirX, k); } // struck: it bends back the way the blow went
  // the plain pose of five joints: all the old puppets have, and what the sculpted bodies start from
  gamePose(dt, st) {
    this.phase += dt * (st.speed ?? 1) * 8; PULSE.value = 0.5 + 0.5 * Math.sin(performance.now() * 0.0042);
    const ph = this.phase;
    const face = st.facing ?? 1;
    const yo = this.sprite ? 0.12 : 0.5; // painted puppets turn almost flat to the camera
    // turns the short way round, to any direction on the floor (st.hx, st.hz), a touch toward the camera so faces show
    const targetYaw = st.hx != null && !this.sprite ? Math.atan2(st.hx, st.hz + 0.3) : face > 0 ? Math.PI / 2 - yo : -Math.PI / 2 + yo;
    let turn = (targetYaw - this.yaw.rotation.y) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
    this.yaw.rotation.y += turn * Math.min(1, dt * 14);
    const L = this.legL, Rr = this.legR, aL = this.armL, aR = this.armR, T = this.torso;
    const hunch = this.o.hunch ? 0.45 : 0;
    let lift = 0;
    // reset
    let tilt = 0;
    // remember where every joint was, so the new pose is eased into instead of snapped to
    const J = [L, Rr, aL, aR, T];
    const prev = this._prevRot || (this._prevRot = new Float32Array(10));
    for (let i = 0; i < 5; i++) { prev[i * 2] = J[i].rotation.x; prev[i * 2 + 1] = J[i].rotation.z; }
    T.rotation.z = 0;
    switch (st.mode) {
      case 'walk': {
        // a heavy, trudging gait: legs swing longer forward than back, the body dips
        // as each foot lands, leans into the stride and rocks side to side
        const s = Math.sin(ph), c = Math.cos(ph);
        const sw = s * 0.5 + Math.sin(ph * 2) * 0.06;
        L.rotation.x = sw - 0.04; Rr.rotation.x = -sw - 0.04;
        aL.rotation.x = -s * 0.42 + 0.05; aR.rotation.x = s * 0.32 - 0.22;
        T.rotation.x = hunch + 0.12 + Math.abs(c) * 0.04;
        T.rotation.z = c * 0.035;
        lift = (1 - Math.abs(s)) * 0.1 - 0.03;
        tilt = s * 0.035;
        break;
      }
      case 'attack': {
        const t = st.t; // 0..1
        let ang;
        if (t < 0.45) ang = -2.6 * (t / 0.45);
        else if (t < 0.62) ang = -2.6 + 3.4 * ((t - 0.45) / 0.17);
        else ang = 0.8 * (1 - (t - 0.62) / 0.38);
        aR.rotation.x = ang;
        aL.rotation.x = -0.4;
        T.rotation.x = hunch + (t > 0.45 && t < 0.7 ? 0.3 : -0.1);
        L.rotation.x = 0.35; Rr.rotation.x = -0.25;
        break;
      }
      case 'shoot': {
        aL.rotation.x = -1.5; aR.rotation.x = -1.4 + Math.min(1, st.t * 1.5) * 0.4;
        aR.rotation.z = 0.25;
        L.rotation.x = 0.25; Rr.rotation.x = -0.25;
        T.rotation.x = hunch;
        break;
      }
      case 'cast': {
        aL.rotation.x = -2.6 + Math.sin(ph * 2) * 0.1; aR.rotation.x = -2.6 + Math.cos(ph * 2) * 0.1;
        aL.rotation.z = -0.4; aR.rotation.z = 0.4;
        T.rotation.x = hunch - 0.2;
        break;
      }
      case 'grip': {
        // the telekinetic reach: off-hand thrust at the target, lunging stance (from the reference)
        const ang = Math.atan2(st.aimY ?? 0, Math.abs(st.aimX ?? 1));
        aL.rotation.x = -Math.PI / 2 - ang * 0.9 + Math.sin(ph * 1.5) * 0.04;
        aL.rotation.z = -0.15;
        aR.rotation.x = 0.5; aR.rotation.z = 0.35;
        L.rotation.x = 0.55; Rr.rotation.x = -0.45;
        T.rotation.x = hunch - 0.12;
        lift = -0.08;
        tilt = 0;
        break;
      }
      case 'flail': {
        const f = ph * 2.2;
        L.rotation.x = Math.sin(f) * 0.9; Rr.rotation.x = Math.sin(f + 2) * 0.9;
        aL.rotation.x = Math.sin(f * 1.3) * 1.6 - 1.2; aR.rotation.x = Math.cos(f * 1.1) * 1.6 - 1.2;
        aL.rotation.z = -0.6; aR.rotation.z = 0.6;
        T.rotation.x = hunch + Math.sin(f * 0.7) * 0.3;
        break;
      }
      case 'stun': {
        T.rotation.x = hunch + 0.5 + Math.sin(ph * 0.6) * 0.1;
        aL.rotation.x = 0.3; aR.rotation.x = 0.3;
        L.rotation.x = 0.2; Rr.rotation.x = -0.1;
        tilt = Math.sin(ph * 0.5) * 0.12;
        break;
      }
      case 'down': case 'dead': {
        T.rotation.x = 0.1;
        aL.rotation.x = -2.8; aR.rotation.x = -2.2;
        L.rotation.x = 0.1; Rr.rotation.x = -0.2;
        break;
      }
      default: { // idle
        const b = Math.sin(ph * 0.25);
        L.rotation.x = 0.05; Rr.rotation.x = -0.05;
        aL.rotation.x = -0.1 + b * 0.04; aR.rotation.x = -0.25 + b * 0.04;
        aL.rotation.z = 0; aR.rotation.z = 0;
        T.rotation.x = hunch + b * 0.03;
      }
    }
    if (st.mode !== 'shoot' && st.mode !== 'cast' && st.mode !== 'flail' && st.mode !== 'grip') { aR.rotation.z = 0; aL.rotation.z = 0; }
    // off-hand reach (one-handed casting): layered over walk or attack, the weapon arm is untouched
    if (st.reach && st.mode !== 'grip') {
      const ang = Math.atan2(st.aimY ?? 0, Math.abs(st.aimX ?? 1));
      const shake = (st.strain || 0) * 0.09;
      aL.rotation.x = -Math.PI / 2 - ang * 0.9 + Math.sin(ph * 1.5) * 0.04 + (Math.random() - 0.5) * shake;
      aL.rotation.z = -0.15;
    } else if (st.reach && st.strain) aL.rotation.x += (Math.random() - 0.5) * st.strain * 0.09;
    // ease every joint toward its target pose: fast for blows, slower for settling and falling
    if (this._posed) {
      const rate = st.mode === 'attack' ? 30 : st.mode === 'flail' ? 22 : st.mode === 'down' || st.mode === 'dead' ? 9 : st.mode === 'grip' || st.reach ? 24 : 14;
      const kb = 1 - Math.exp(-dt * rate);
      for (let i = 0; i < 5; i++) {
        J[i].rotation.x = prev[i * 2] + (J[i].rotation.x - prev[i * 2]) * kb;
        J[i].rotation.z = prev[i * 2 + 1] + (J[i].rotation.z - prev[i * 2 + 1]) * kb;
      }
      lift = this._lift + (lift - this._lift) * kb;
      tilt = this._tilt + (tilt - this._tilt) * kb;
    }
    this._posed = true; this._lift = lift; this._tilt = tilt;
    this.inner.position.y = lift;
    this.inner.rotation.z = tilt;
    // cape: billows with movement, whips when flung
    if (this.cape) {
      const target = Math.min(1.4, (st.mode === 'walk' ? 0.45 : 0) + (st.mode === 'flail' ? 1.2 : 0) + (st.mode === 'attack' ? 0.6 : 0) + (st.mode === 'cast' ? 0.9 : 0) + (st.mode === 'down' || st.mode === 'dead' ? -0.2 : 0));
      this.capeSwing += (target - this.capeSwing) * Math.min(1, dt * 3);
      const pos = this.cape.geometry.attributes.position, b = this.capeBase, L = this.capeLen, sw = this.capeSwing;
      for (let i = 0; i < pos.count; i++) {
        const y = b[i * 3 + 1], x = b[i * 3];
        const k = -y / L;
        pos.array[i * 3 + 2] = b[i * 3 + 2] - k * k * (0.25 + 0.7 * Math.max(0, sw)) - Math.sin(ph * 0.7 + k * 4 + x * 3) * 0.06 * k * (0.6 + sw);
        pos.array[i * 3 + 1] = y + k * k * 0.25 * Math.max(0, sw);
        pos.array[i * 3] = x + Math.sin(ph * 0.5 + k * 3) * 0.04 * k;
      }
      pos.needsUpdate = true;
    }
    // swelling (Boil)
    if (this.swell > 0 || this._swelled) {
      this._swelled = this.swell > 0;
      const sw = 1 + this.swell * 0.6 + Math.sin(ph * 4) * 0.04 * this.swell;
      this.torso.scale.set(sw, 1 + this.swell * 0.3, sw);
      this.head.scale.setScalar((this.sp25?.head ?? 1) * (1 + this.swell * 0.4));
    }
    if (this.wormTail && this.parasiteKind === 'vermis') this.wormTail.rotation.z = Math.sin(ph * 0.6) * 0.3;
    this.wounds(dt);
  }
  // the flash of a blow fades, and stumps bleed
  wounds(dt) {
    if (this.flash > 0) this.setFlash(Math.max(0, this.flash - dt * 6));
    if (this.bleeding > 0) {
      this.bleeding -= dt;
      if (this.stumpRefs && Math.random() < 0.6 * TUNE.gore) {
        const s = this.stumpRefs[Math.floor(Math.random() * this.stumpRefs.length)];
        if (s.parent) { const p = new THREE.Vector3(); s.getWorldPosition(p); blood(p, 1, new THREE.Vector3(0, 1, 0), 4, 0.5); }
      }
    }
  }
}

// ---------- Factory: enemies, host, bosses ----------
export function makeEnemyBody(type, world, extra = {}) {
  const p = world.palette;
  const base = { skin: 0xb3a28c, cloth: p.cloth, cloth2: 0x2a2c2e, metal: 0x7d8589 };
  const v = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
  let o;
  switch (type) {
    case 'grunt': o = { ...base, head: Math.random() < 0.5 ? 'hood' : 'helm', weapon: Math.random() < 0.5 ? 'sword' : 'axe', cloth: 0x4a4a46, armor: Math.random() < 0.4, tabard: Math.random() < 0.6 ? '#5e1c1a' : null, emblem: world.id === 'oruth' ? 'bell' : 'cross' }; break;
    case 'archer': o = { ...base, head: 'hood', weapon: 'bow', cloth: v(p.stone, 0.9), bulk: 0.9, cape: '#3a3a34', capeLen: 0.6 }; break;
    case 'zealot': o = { ...base, head: 'bare', weapon: 'flail', cloth: 0x6b5a4a, cloth2: 0x3a2c22, bulk: 0.85, skin: 0xc7a090 }; break;
    case 'ghoul': o = { ...base, head: 'skull', weapon: 'claws', skin: 0x8a9a86, cloth: 0x3a4436, cloth2: 0x2a3026, hunch: true, bulk: 0.85 }; break;
    case 'knight': o = { ...base, head: 'helm', weapon: Math.random() < 0.5 ? 'sword' : 'spear', armor: true, shield: Math.random() < 0.5, cloth: 0x55585a, bulk: 1.15, tabard: '#6e1a1a', emblem: world.id === 'oruth' ? 'bell' : 'cross', cape: '#4a1414', capeLen: 0.7 }; break;
    case 'brute': o = { ...base, head: 'bare', weapon: 'maul', bulk: 1.45, skin: 0x9c8672, cloth: 0x3b3027, headSize: 0.85 }; break;
    // the bug-humans (late game): a borrowed body tinted like chitin, with insect parts from bugs.js
    case 'locust': o = { ...base, head: 'bare', weapon: 'claws', skin: 0x9a8a5a, cloth: 0x5a4a2a, bulk: 0.8, hunch: true }; break;
    case 'mantis': o = { ...base, head: 'skull', weapon: 'claws', skin: 0x8aa070, cloth: 0x3a4a2a, bulk: 0.95, hunch: true, tall: 1.15 }; break;
    case 'wasp': o = { ...base, head: 'skull', weapon: 'claws', skin: 0xb09a60, cloth: 0x3a2a14, bulk: 0.85 }; break;
    case 'beetle': o = { ...base, head: 'bare', weapon: 'maul', bulk: 1.5, skin: 0x5a6478, cloth: 0x22262e, headSize: 0.85 }; break;
    default: o = base;
  }
  if (BUG_TINT[type] && !PUPPET.has(type)) o.tint = BUG_TINT[type];
  const body = new Body({ ...o, ...extra });
  if (!dress25(body, type, { weapon: body.o.weapon, shield: body.o.shield })) dressBody(body, type); // the sculpted 3D body (the old puppet with ?look=classic)
  if (BUG_TINT[type] && !body.sculpted) dressBug(body, type, PUPPET.has(type)); // the sculpted bugs carry their own parts
  return body;
}

export function makeHostBody(host, world, parasite) {
  const might = host.stats.might, vigor = host.stats.vigor;
  const bulk = 0.95 + (might - 10) * 0.02 + (vigor - 10) * 0.012;
  const b = new Body({
    skin: [0xc4ad94, 0xa88b72, 0xd2bfa8, 0x8c705c][host.look % 4],
    cloth: 0x4a4f4c, cloth2: 0x343a37, metal: 0x87909a,
    head: host.gear?.head ? 'helm' : ['hood', 'hood', 'hood', 'helm'][(host.look >> 2) % 4], // a bought helmet shows
    weapon: host.weapon, armor: true, bulk: Math.max(0.85, Math.min(1.35, bulk)),
    cape: ['#7a1e1e', '#6b1c22', '#7a1e1e', '#3e2a22'][(host.look >> 4) % 4], capeLen: 1.2,
    parasite,
  });
  // frame-by-frame painting when the art exists (docs/host-art-spec.md), otherwise the cut-out puppet
  // every bought piece shows; a class body (js/sculpt/hosts.js) keeps the skin of its portrait
  if (has25('host')) { const k = hostKind(host); dress25(b, k, { weapon: host.weapon, gear: host.gear, skin: k === 'host' ? b.o.skin : undefined, bulk: b.o.bulk }); if (b.u25) b.u25.uAge.value = Math.max(0, Math.min(1, ((host.age || 0) / (host.lifespan || 60) - 0.4) / 0.55)); } // the years show on it
  else if (dressHostFrames(b, host)) { const an = b.animate.bind(b); b.animate = (dt, st) => { an(dt, st); animateFrames(b, dt, st); }; }
  else { dressBody(b, 'host'); dressPuppetGear(b, host); }
  return b;
}

export function makeBossBody(id, world) {
  let b;
  if (id === 'bellAbbot') {
    b = new Body({ skin: 0x9a8c80, cloth: 0x2b2c30, cloth2: 0x151618, metal: 0x6b5a3a, head: 'mitre', weapon: 'staff', bulk: 1.3, tall: 1.2 });
    // robe
    b.hips.add(mesh(G.cone, b.cloth, 1.0, 1.1, 0.8, 0, -0.35, 0));
    // the bell on a yoke on its back
    const bell = new THREE.Group();
    bell.position.set(0, b.dims.torsoH * 0.9, -0.45);
    const bm = toon(0x7a6a42, { rimStr: 0.9 }); b.mats.push(bm);
    const bellMesh = mesh(G.bell, bm, 1.2, 1.2, 1.2, 0, -0.9, 0, true, 0.04);
    bell.add(bellMesh);
    bell.add(mesh(G.box, b.dark, 1.4, 0.08, 0.08, 0, 0.35, 0, false));
    b.torso.add(bell);
    b.bell = bell;
    b.bellMat = bm;
  } else if (id === 'motherHooks') {
    b = new Body({ skin: 0x7f8f88, cloth: 0x233532, cloth2: 0x121c1a, metal: 0x5d6a6a, head: 'hood', weapon: 'hook', bulk: 0.9, tall: 1.4, headSize: 0.9 });
    // extra hooked arms
    for (let i = 0; i < 2; i++) {
      const arm = new THREE.Group();
      arm.position.set((i ? 1 : -1) * 0.32, b.dims.torsoH * 0.55, -0.05);
      arm.add(mesh(G.limb, b.skin, 0.08, 0.55, 0.08, 0, -0.35, 0));
      arm.add(mesh(G.torus, b.metal, 0.35, 0.35, 0.35, 0, -0.75, 0, false));
      arm.rotation.z = (i ? 1 : -1) * 0.7;
      b.torso.add(arm); (b.extraArms ||= []).push(arm);
    }
    b.hips.add(mesh(G.cone, b.cloth, 0.9, 1.2, 0.7, 0, -0.4, 0));
  } else if (id === 'choirColossus') {
    b = new Body({ skin: 0xb59a8a, cloth: 0x4a2a2a, cloth2: 0x2a1818, metal: 0x6a6a6a, head: 'bare', weapon: 'none', bulk: 1.9, headSize: 1.1 });
    // fused heads all over the torso
    const hm = toon(0xc9ac98, { rimStr: 0.4 }); b.mats.push(hm);
    for (let i = 0; i < 14; i++) {
      const hx = (Math.random() - 0.5) * b.dims.tw * 1.1, hy = 0.1 + Math.random() * b.dims.torsoH * 0.95, hz = b.dims.td / 2 + Math.random() * 0.08;
      const h = mesh(G.head, hm, 0.2, 0.22, 0.2, hx, hy, hz);
      b.torso.add(h);
      const mouth = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0x1a0505 }));
      mouth.scale.set(0.06, 0.05, 0.02); mouth.position.set(hx, hy - 0.04, hz + 0.1);
      b.torso.add(mouth);
    }
    b.hips.add(mesh(G.sph, b.cloth, 1.1, 0.8, 0.8, 0, 0, 0));
    b.mouth = mesh(G.box, b.dark, 0.3, 0.12, 0.05, 0, 0.2, 0.19, false);
    b.head.add(b.mouth);
  } else if (id === 'rivalParasite') {
    b = new Body({ skin: 0x9a8a7a, cloth: 0x5a1a1a, cloth2: 0x2a0d0d, metal: 0x8a7a6a, head: 'crown', weapon: 'axe', armor: true, bulk: 1.15 });
    const t = new THREE.Group();
    for (let i = 0; i < 6; i++) t.add(mesh(G.sph, G.wormRed, 0.1 - i * 0.012, 0.1 - i * 0.012, 0.1 - i * 0.012, -0.2 - i * 0.05, 0.32 - i * 0.06, -0.02 - i * 0.03, false));
    b.head.add(t); b.wormTail = t;
    b.setEyes('red');
  }
  b.boss = true;
  if (has25(id)) { // the sculpt carries its own props: hide everything the build added but the parasite
    const keep = new Set(); b.wormTail?.traverse(o => keep.add(o));
    const old = []; b.inner.traverse(o => { if (o.isMesh && !keep.has(o)) old.push(o); });
    for (const o of old) o.removeFromParent();
    dress25(b, id, { boss: true });
  } else dressBody(b, id);
  return b;
}
