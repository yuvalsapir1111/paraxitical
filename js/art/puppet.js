// PARAXITICAL — painted cut-out puppets (Darkest Dungeon style).
// Each sheet in assets/puppets is one character's parts painted apart on flat magenta, left to right:
//   head, torso, arm, arm, leg, leg, extra   (weapons.png: sword, axe, spear, maul, flail, bow, staff, hook)
// At load the magenta is keyed out and the sheet is cut into parts by the empty columns between them.
// The parts are hung as flat planes on the body's existing joints, so every animation, swing and
// dismemberment keeps working; the 3D meshes are hidden.
import * as THREE from 'three';

const SHEETS = ['grunt', 'grunt_b', 'archer', 'zealot', 'ghoul', 'knight', 'brute', 'host_hood', 'host_helm', 'weapons', 'bellAbbot', 'motherHooks', 'choirColossus', 'rivalParasite'];
const LONG_ROBE = { bellAbbot: 0.85, motherHooks: 0.7 }; // torso art that hangs down over the legs (share of leg length)
const COUNT = { weapons: 8 };
const WEAPONS = ['sword', 'axe', 'spear', 'maul', 'flail', 'bow', 'staff', 'hook'];
const MAXW = 1800;

export const PUPPET = {
  ready: false,
  sheets: {},
  enabled: true,
  async load() {
    if (this._loading) return this._loading;
    this._loading = Promise.all(SHEETS.map(n => loadSheet(n).then(s => { if (s) this.sheets[n] = s; }).catch(e => { console.warn('puppet sheet', n, e); })))
      .then(() => { this.ready = Object.keys(this.sheets).length > 0; });
    return this._loading;
  },
  has(n) { return this.enabled && this.ready && !!this.sheets[n]; },
};

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

async function loadSheet(name) {
  // a small .webp is used when there is one (27 MB of PNG made the first fights start with the 3D bodies), else the .png
  const img = await loadImage(`assets/puppets/${name}.webp`).catch(() => loadImage(`assets/puppets/${name}.png`));
  const k = Math.min(1, MAXW / img.width);
  const W = Math.round(img.width * k), H = Math.round(img.height * k);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, W, H);
  const id = cx.getImageData(0, 0, W, H), d = id.data;
  // key out magenta and despill the fringe
  const on = new Uint8Array(W * H);
  for (let p = 0, i = 0; p < W * H; p++, i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const m = Math.min(r, b) - g;
    if (m > 70 && r > 120 && b > 120) { d[i + 3] = 0; continue; }
    if (m > 25) { const c = g + 10; d[i] = Math.min(r, c + Math.max(0, r - b)); d[i + 2] = Math.min(b, c); if (m > 50) d[i + 3] = 120; }
    if (d[i + 3] > 128) on[p] = 1;
  }
  // connected regions (8-neighbour flood fill)
  const lab = new Int32Array(W * H);
  const comps = [];
  const stack = new Int32Array(W * H);
  for (let p0 = 0; p0 < W * H; p0++) {
    if (!on[p0] || lab[p0]) continue;
    const id = comps.length + 1;
    let sp = 0, x0 = W, x1 = 0, y0 = H, y1 = 0, area = 0;
    stack[sp++] = p0; lab[p0] = id;
    while (sp) {
      const p = stack[--sp], x = p % W, y = (p / W) | 0;
      area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (on[q] && !lab[q]) { lab[q] = id; stack[sp++] = q; }
      }
    }
    comps.push({ ids: [id], x0, x1: x1 + 1, y0, y1: y1 + 1, area });
  }
  const want = COUNT[name] || 7;
  comps.sort((a, b) => b.area - a.area);
  const keep = comps.slice(0, want);
  // tatters, chain links and specks join the nearest kept part
  for (const c of comps.slice(want)) {
    if (c.area < 12) continue;
    let best = null, bd = 30;
    for (const k of keep) {
      const dx = Math.max(0, k.x0 - c.x1, c.x0 - k.x1), dy = Math.max(0, k.y0 - c.y1, c.y0 - k.y1);
      const dd = Math.hypot(dx, dy);
      if (dd < bd) { bd = dd; best = k; }
    }
    if (best) { best.ids.push(...c.ids); best.x0 = Math.min(best.x0, c.x0); best.x1 = Math.max(best.x1, c.x1); best.y0 = Math.min(best.y0, c.y0); best.y1 = Math.max(best.y1, c.y1); }
  }
  keep.sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1));
  if (keep.length < want - 1) { console.warn('puppet sheet', name, 'found', keep.length, 'parts'); return null; }
  // copy each part's own pixels into a clean strip atlas
  const pad = 4;
  const AW = keep.reduce((s, k) => s + (k.x1 - k.x0) + pad * 2, 0), AH = Math.max(...keep.map(k => k.y1 - k.y0)) + pad * 2;
  const out = document.createElement('canvas'); out.width = AW; out.height = AH;
  const ox = out.getContext('2d');
  const od = ox.createImageData(AW, AH), o = od.data;
  let ax = 0;
  const P = [];
  for (const k of keep) {
    const w = k.x1 - k.x0, h = k.y1 - k.y0, ids = new Set(k.ids);
    const bx = ax + pad, by = pad;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sp = (k.y0 + y) * W + (k.x0 + x);
      const l = lab[sp];
      // own pixels, plus soft fringe pixels that belong to nobody
      if (l ? !ids.has(l) : d[sp * 4 + 3] === 0) continue;
      const di = ((by + y) * AW + (bx + x)) * 4, si = sp * 4;
      o[di] = d[si]; o[di + 1] = d[si + 1]; o[di + 2] = d[si + 2]; o[di + 3] = d[si + 3];
    }
    P.push({ w, h, area: k.area, u0: bx / AW, u1: (bx + w) / AW, v0: 1 - (by + h) / AH, v1: 1 - by / AH });
    ax += w + pad * 2;
  }
  ox.putImageData(od, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { name, tex, W: AW, H: AH, parts: P, canvas: out };
}

// a flat painted plane in the body's profile plane (local YZ), image-right = facing forward (+Z)
function plane(sheet, part, height, opts = {}) {
  const p = sheet.parts[part];
  if (!p) return null;
  const h = height, w = h * p.w / p.h * (opts.wMul ?? 1);
  const geo = new THREE.PlaneGeometry(w, h);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) ? p.u1 : p.u0, uv.getY(i) ? p.v1 : p.v0);
  }
  if (opts.flipX) for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) === p.u1 ? p.u0 : p.u1);
  // anchor: ay = 1 puts the top edge on the joint, 0 the bottom edge, 0.5 the middle
  const ay = opts.ay ?? 1, ax = opts.ax ?? 0.5;
  geo.translate((0.5 - ax) * w, (0.5 - ay) * h, 0);
  geo.rotateY(-Math.PI / 2);
  const m = new THREE.Mesh(geo, opts.mat);
  m.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
  m.renderOrder = 1;
  return m;
}

export function spriteMat(tex, tint = 0xe2d9cf) {
  const u = { uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(0xffffff) } };
  const m = new THREE.MeshBasicMaterial({ map: tex, color: tint, alphaTest: 0.5, side: THREE.DoubleSide, fog: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFlash = u.uFlash; sh.uniforms.uFlashColor = u.uFlashColor;
    sh.fragmentShader = 'uniform float uFlash;\nuniform vec3 uFlashColor;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlashColor, clamp(uFlash, 0.0, 1.0) * 0.75);');
  };
  m.customProgramCacheKey = () => 'puppetSprite';
  m.userData.u = u;
  return m;
}

// Which sheet a body wears. Returns null to keep the 3D body.
export function sheetFor(kind, opts) {
  if (kind === 'grunt') return opts.head === 'helm' ? 'grunt_b' : 'grunt';
  if (kind === 'host') return opts.head === 'helm' ? 'host_helm' : 'host_hood';
  return kind;
}

// Dress a Body in painted parts. kind: enemy type or 'host'.
export function dressBody(body, kind) {
  if (body.dressed) return true;
  const name = sheetFor(kind, body.o);
  if (!PUPPET.has(name)) return false;
  const S = PUPPET.sheets[name], o = body.o, dims = body.dims;
  const bulk = o.bulk ?? 1, hs = o.headSize ?? 1;
  const mat = spriteMat(S.tex, o.tint ?? 0xe2d9cf);
  body.mats.push(mat);
  // hide the 3D build (parasites, added later, stay)
  if (body.boss) { // bosses carry props added after the build: hide every mesh but the parasite
    const keep = new Set(); body.wormTail?.traverse(o => keep.add(o));
    body.inner.traverse(o => { if (o.isMesh && !keep.has(o)) o.visible = false; });
  } else for (const m of body._baseMeshes || []) m.visible = false;
  body.sprite = true; body.dressed = true;
  const sep = 0.06; // depth gap between layers so the near arm/leg draws over the torso
  // legs: index 4 and 5
  const legH = dims.legLen + 0.2;
  const legL = plane(S, 4, legH, { mat, y: 0.16, x: -sep * 0.5 });
  const legR = plane(S, 5, legH, { mat, y: 0.16, x: sep * 0.5 });
  if (legL) body.legL.add(legL);
  if (legR) body.legR.add(legR);
  // torso (includes the hips and any cape): bottom edge below the belt, top at the shoulders
  const robe = LONG_ROBE[name] || 0;
  const tH = dims.torsoH + 0.42 + robe * dims.legLen;
  const torso = plane(S, 1, tH, { mat, ay: 0, y: -0.32 - robe * dims.legLen, x: robe ? -0.09 : 0, wMul: Math.min(1.25, Math.max(0.85, bulk)) });
  if (torso && kind === 'host') { torso.scale.z = 0.84; torso.position.z = -0.07 * Math.min(1.25, Math.max(0.85, bulk)); } // the host's chest art bulges forward: slim it and pull it back over the hips
  if (torso) body.torso.add(torso);
  // robes and back-props: a robe plane on each side, so from either side the near one covers the legs and the bell
  if (torso && (robe || name === 'bellAbbot')) { torso.position.x = -0.09; const t2 = torso.clone(); t2.position.x = 0.09; body.torso.add(t2); }
  // head with neck: bottom edge at the collar
  const head = plane(S, 0, 0.62 * hs, { mat, ay: 0, y: -0.1, x: -0.005 });
  if (head) body.head.add(head);
  // arms: index 2 and 3, hanging from the shoulder
  const aH = 0.86 * Math.min(1.15, Math.max(0.9, bulk));
  const armL = plane(S, 2, aH, { mat, y: 0.12 });
  const armR = plane(S, 3, aH, { mat, y: 0.12 });
  if (armL) body.armL.add(armL);
  if (armR) body.armR.add(armR);
  body.armSprites = [armL, armR];
  // extras
  const extra = S.parts[6];
  if (extra) {
    if (body.shield && (name === 'knight' || name === 'grunt_b')) {
      const sh = plane(S, 6, name === 'knight' ? 0.78 : 0.6, { mat, ay: 0.5, x: -0.13, y: -0.45 });
      body.armL.add(sh);
    } else if (name === 'grunt_b' && !body.shield) {
      const sh = plane(S, 6, 0.52, { mat, ay: 0.5, x: -0.09, y: -0.5 });
      body.armL.add(sh);
    } else if (name === 'bellAbbot' && body.bell) {
      body.bell.add(plane(S, 6, 1.55, { mat, ay: 0.82 }));
    } else if (name === 'motherHooks' && body.extraArms) {
      body.extraArms.forEach((a, i) => { a.rotation.set(i ? -0.55 : 0.75, 0, 0); a.add(plane(S, 6, 1.05, { mat, y: 0.1, x: i ? 0.12 : -0.12 })); });
    } else if (name === 'choirColossus') {
      body.armL.add(plane(S, 6, 0.95, { mat, y: -0.55, x: -0.05 }));
    } else if (name === 'archer') {
      const q = plane(S, 6, 0.75, { mat, ay: 0.5, x: 0.05, y: dims.torsoH * 0.55, z: -0.18 });
      q.rotation.x = 0.35;
      body.torso.add(q);
    }
  }
  // weapon
  const W = PUPPET.sheets.weapons;
  const wt = o.weapon;
  const wi = WEAPONS.indexOf(wt);
  if (W && wi >= 0) {
    const wmat = spriteMat(W.tex);
    body.mats.push(wmat);
    const len = { sword: 1.15, axe: 1.05, spear: 2.3, maul: 1.45, flail: 0.95, bow: 1.4, staff: 2.3, hook: 1.25 }[wt];
    if (wt === 'bow' && body.bow) {
      const bw = plane(W, wi, len, { mat: wmat, ay: 0.5, x: -0.02 });
      body.bow.add(bw);
    } else if (body.weapon) {
      const top = wt === 'staff' ? 0.9 : wt === 'spear' ? 0.5 : 0.16;
      const ws = plane(W, wi, len, { mat: wmat, ay: 1 - top / len, x: 0.03 });
      body.weapon.add(ws);
    }
  }
  return true;
}
