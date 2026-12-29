// in the page: one foe's little scene. Walks in, strikes (or shoots), turns once round
(() => {
  let T3 = null, G = null, bits = [], kind = '', fired = 0, tex = null; import('three').then(m => { T3 = m; });
  const q = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), s = (k) => k * k * (3 - 2 * k), R0 = 158 * Math.PI / 180;
  const dot = (inner) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(inner, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); };
  const sprite = (color, size, add, op = 1) => { const m = new T3.Sprite(new T3.SpriteMaterial({ map: tex, color, transparent: true, opacity: op, depthWrite: false, blending: add ? T3.AdditiveBlending : T3.NormalBlending })); m.scale.setScalar(size); G.add(m); return m; };
  const at = (joint, x, y, z) => { E.body.root.updateMatrixWorld(true); return new T3.Vector3(-z, y, x).applyMatrix4(joint.matrixWorld); }; // sculpt axes -> the joint's own
  const add = (o, life, step) => { bits.push({ o, life, t: 0, step }); };
  const mesh = (geo, color, rough = .6, metal = 0) => { const m = new T3.Mesh(geo, new T3.MeshStandardMaterial({ color, roughness: rough, metalness: metal })); m.castShadow = true; G.add(m); return m; };
  const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  const AIM = { hy: -.12, hw: .15, tx: .06, ty: -.05, ny: -.1, rx: -1.5, er: -.03, rz: .04, lx: -1.15, el: -.75, lz: .28, fL: .32, fR: -.3 }, KICK = { ...AIM, hf: -.13, tx: -.13, ty: -.12, nx: -.05, rx: -1.62, er: -.1, fL: .28, fR: -.36 };
  const SING0 = { hy: -.14, tx: .3, nx: .2, lx: -.6, el: -1.2, lz: -.1, rx: -.7, er: -1.2, fL: .2, fR: -.2 }, SING1 = { hy: -.02, tx: -.2, nx: -.38, lx: -.8, el: -.9, lz: -.1, rx: -1.2, er: -.5, rz: .5, fL: .26, fR: -.24 };
  const SW0 = { hy: -.1, hw: .5, tx: -.12, ty: .7, ny: -.7, lx: -1.1, el: -.5, rx: 1.0, er: -.15, rz: .25, fL: .22, fR: -.26 }, SW1 = { hy: -.1, hf: .06, hw: -.25, tx: .2, ty: -.4, ny: .3, lx: .3, el: -.9, lz: -.3, rx: -1.75, er: -.1, rz: .02, fL: .24, fR: -.22 };
  const RANGED = {
    sea_cannon: { a: AIM, b: KICK, fire: 2.45, end: 3.3, go(f) {
      const m = at(E.body.elR, .015, -.66, 0), d = f.clone(); const fl = sprite(0xffd28a, .75, true), fl2 = sprite(0xff7a2a, 1.3, true, .45), l = new T3.PointLight(0xffa050, 14, 9, 1.8); l.position.copy(m); G.add(l); fl.position.copy(m).addScaledVector(d, .2); fl2.position.copy(fl.position);
      add(fl, .1, (o, k) => { o.material.opacity = 1 - k; }); add(fl2, .16, (o, k) => { o.material.opacity = .45 * (1 - k); }); add(l, .14, (o, k) => { o.intensity = 14 * (1 - k); });
      const ball = mesh(new T3.SphereGeometry(.075, 16, 12), 0x2a2725, .5, .6); ball.position.copy(m); add(ball, 1, (o, k, dt) => { o.position.addScaledVector(d, 15 * dt); });
      for (let i = 0; i < 34; i++) { const g0 = 90 + 60 * rnd() | 0, p = sprite((g0 << 16) | ((g0 * .96 | 0) << 8) | (g0 * .9 | 0), .1, false, .4), v = d.clone().multiplyScalar(4.4 * rnd() ** 1.5 + .2).add(new T3.Vector3((rnd() - .5) * .9, .7 * (rnd() - .35), (rnd() - .5) * .9)); p.position.copy(m); add(p, 1 + rnd(), (o, k, dt) => { o.position.addScaledVector(v, dt); v.multiplyScalar(1 - 2.2 * dt); o.position.y += .3 * dt; o.scale.setScalar(.12 + .62 * k ** .6); o.material.opacity = .34 * (1 - k) ** 1.4; }); } } },
    sea_harpooner: { a: AIM, b: { ...KICK, rx: -1.54, tx: -.03, hf: -.05 }, fire: 2.45, end: 3.5, go(f) {
      const m = at(E.body.elR, .1, -1.0, 0), h = new T3.Group(), sh = new T3.Mesh(new T3.CylinderGeometry(.013, .013, .95, 8), new T3.MeshStandardMaterial({ color: 0x5f4833, roughness: .8 })), tip = new T3.Mesh(new T3.ConeGeometry(.04, .2, 6), new T3.MeshStandardMaterial({ color: 0x6a665e, roughness: .4, metalness: .7 })); tip.position.y = .56; h.add(sh, tip); h.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), f); h.position.copy(m); G.add(h);
      const n = 24, g = new T3.BufferGeometry().setAttribute('position', new T3.BufferAttribute(new Float32Array(n * 3), 3)), line = new T3.Line(g, new T3.LineBasicMaterial({ color: 0x8a7a5a })); line.frustumCulled = false; G.add(line); let v = 14;
      add(h, 1.6, (o, k, dt) => { o.position.addScaledVector(f, v * dt); }); add(line, 1.6, (o, k) => { const a = at(E.body.elR, .05, -.55, 0), p = g.attributes.position; for (let i = 0; i < n; i++) { const u = i / (n - 1), sag = Math.sin(u * Math.PI) * .25 * Math.min(1, k * 4); p.setXYZ(i, a.x + (h.position.x - a.x) * u, a.y + (h.position.y - a.y) * u - sag + .03 * Math.sin(u * 30 + k * 20) * (1 - k), a.z + (h.position.z - a.z) * u); } p.needsUpdate = true; }); } },
    church_censer: { a: SW0, b: SW1, fire: 2.5, end: 3.4, go(f) {
      for (let i = 0; i < 9; i++) { const m = at(E.body.elR, -.35, -.55, 0), c = mesh(new T3.IcosahedronGeometry(.032 + .02 * rnd(), 0), 0x1a0a04, 1), g = sprite(0xff7a2a, .34, true, .95), v = f.clone().multiplyScalar(4.5 + 3 * rnd()).add(new T3.Vector3(0, 2.2 + 1.6 * rnd(), (rnd() - .5) * 1.6)); c.material.emissive.setHex(0xff5a14); c.material.emissiveIntensity = 2.2; c.position.copy(m); add(c, 1.6, (o, k, dt) => { v.y -= 9 * dt; o.position.addScaledVector(v, dt); if (o.position.y < .05) { o.position.y = .05; v.set(v.x * .4, Math.abs(v.y) * .25, v.z * .4); } g.position.copy(o.position); }); add(g, 1.6, (o, k) => { o.material.opacity = .95 * (1 - k); }); }
      for (let i = 0; i < 26; i++) { const p = sprite(0xffb060, .05 + .05 * rnd(), true), v = f.clone().multiplyScalar(4 * rnd()).add(new T3.Vector3((rnd() - .5) * 1.5, 1 + 2 * rnd(), (rnd() - .5) * 1.5)); p.position.copy(at(E.body.elR, -.35, -.55, 0)); add(p, .5 + .7 * rnd(), (o, k, dt) => { v.y -= 3 * dt; o.position.addScaledVector(v, dt); o.material.opacity = 1 - k; }); } } },
    flesh_fly: { a: SING0, b: SING1, fire: 2.45, end: 3.6, go: (f) => swarm(f, [[.14, .045, 0]], 60) },
    flesh_throats: { a: SING0, b: SING1, fire: 2.45, end: 3.6, go: (f) => swarm(f, [[.17, .15, 0], [.13, .09, .24], [.13, .08, -.24]], 84) },
    church_bowman: { bow: true, fire: 2.75, end: 3.4, go(f) { const h = new T3.Group(), sh = new T3.Mesh(new T3.CylinderGeometry(.008, .008, .75, 6), new T3.MeshStandardMaterial({ color: 0x6a5038 })), pg = new T3.Mesh(new T3.PlaneGeometry(.05, .2), new T3.MeshStandardMaterial({ color: 0xb7a67f, side: T3.DoubleSide })); pg.position.set(0, -.15, .02); h.add(sh, pg); h.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), f); h.position.copy(at(E.body.torso, .5, .38, 0)); G.add(h); add(h, 1, (o, k, dt) => { o.position.addScaledVector(f, 16 * dt); }); } },
  };
  // flies out of a mouth
  function swarm(f, mouths, n) {
    const g = new T3.SphereGeometry(1, 7, 5); for (let i = 0; i < n; i++) { const mo = mouths[i % mouths.length], b = mesh(g, i % 5 ? 0x140c09 : 0x3a0f0c, .4), w = sprite(0xb8a890, .09, false, .3), wait = .75 * rnd(), v = f.clone().multiplyScalar(2.2 + 2.2 * rnd()), a = rnd() * 6.28, r = .06 + .3 * rnd(), sp = 9 + 9 * rnd(); b.scale.set(.026, .015, .015).multiplyScalar(.8 + .7 * rnd()); b.visible = w.visible = false; let p0 = null; const dy = (rnd() - .4) * .5, dz = (rnd() - .5) * .9;
      add(b, 2.6, (o, k, dt) => { const t = k * 2.6 - wait; if (t < 0) return; if (!p0) { p0 = at(E.body.head, ...mo); o.visible = w.visible = true; } const sw = Math.min(1, t * 1.6); p0.addScaledVector(v, dt); o.position.set(p0.x, p0.y + dy * t + Math.sin(a + t * sp) * r * sw, p0.z + dz * t + Math.cos(a * 2 + t * sp * .8) * r * sw); w.position.copy(o.position); w.material.opacity = .15 + .25 * rnd(); }); add(w, 2.6, () => {}); }
  }
  window.clearFilm = () => { for (const b of bits) { b.o.removeFromParent(); b.o.material?.dispose?.(); } bits = []; };
  window.stepBits = (dt) => { for (const b of [...bits]) { b.t += dt; const k = b.t / b.life; if (k >= 1) { b.o.removeFromParent(); bits.splice(bits.indexOf(b), 1); } else b.step(b.o, k, dt); } };
  window.film3 = () => ({ T3, G: (G ||= (() => { const g = new T3.Group(); RR.scene.add(g); tex = dot(.35); return g; })()), sprite, mesh, add, rnd, at });
  window.startFilm = (k) => { kind = k; film3(); clearFilm(); fired = 0; const b = E.body; b.motion = null; CAM.x = -.12 * CAM.tall; CAM.d = (/templar|seraph|bearer|figurehead|saint/.test(k) ? 7.3 : 6.6) * CAM.tall; CAM.y = (E.def.flying ? 1.42 : /templar|seraph|bearer|figurehead|saint|hands/.test(k) ? 1.32 : 1.16) * CAM.tall; pose(.01, { mode: 'idle' }, 2.6 * CAM.tall, R0); };
  window.filmStep = (t, dt) => {
    const h = CAM.tall, w = Math.min(1, t / 1.55), x = (1.95 * (1 - w) + .12) * h, r = RANGED[kind]; let st = { mode: 'idle' }, yaw = R0;
    if (t < 1.55) st = { mode: 'walk' };
    else if (r) {
      if (t > 1.75 && t < r.end) st = r.bow ? { mode: 'shoot', t: q(t, 1.75, r.fire + .35) } : { mode: 'act', pose: t < r.fire ? r.a : r.b, rate: t < r.fire ? 9 : t < r.fire + .2 ? 30 : 5 };
      if (t >= r.fire && !fired) { fired = 1; const f = new T3.Vector3(Math.cos(yaw), 0, Math.sin(yaw)).normalize(); r.go(f); }
    } else if (t > 1.75 && t < 2.75) st = { mode: 'attack', t: q(t, 1.75, 2.75) }; else if (t >= 2.85 && t < 3.75) st = { mode: 'attack', t: q(t, 2.85, 3.75) };
    if (t > 4) yaw = R0 + s(q(t, 4, 6.9)) * Math.PI * 2;
    for (let j = 0; j < 2; j++) pose(dt / 2, st, x, yaw); E.pos.y = E.def.flying ? .32 + .07 * Math.sin(t * 4) : 0; E.sync(); stepBits(dt); step(dt);
  };
})();
