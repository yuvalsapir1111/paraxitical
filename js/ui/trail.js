// PARAXITICAL — UI, the gesture trail drawn under the mouse, and the worm cursor.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { SFX } from '../engine/audio.js';

export class UITrail {
  // ---------- gesture trail ----------
  resizeTrail() { this.trailCanvas.width = innerWidth * devicePixelRatio; this.trailCanvas.height = innerHeight * devicePixelRatio; }
  trail(stroke) { this.liveStroke = stroke; this.liveIn = [this.app.state, this.app.battle]; }
  trailEnd(stroke) { this.liveStroke = null; this.trails.push({ pts: stroke.slice(), t: 0 }); }
  // the last stroke cast nothing: it fizzles grey, with a dry hiss
  trailFizzle() { const t = this.trails[this.trails.length - 1]; if (t) { t.grey = true; t.t = 0; } SFX.fizzle(); }
  drawTrails(dt) {
    const c = this.tctx, d = devicePixelRatio;
    // a canvas nobody draws on is left alone: clearing it made the browser upload a whole screen of nothing each frame
    if (this.trailDirty) { c.clearRect(0, 0, this.trailCanvas.width, this.trailCanvas.height); this.trailDirty = false; }
    const drawPts = (pts, alpha, grey = false) => {
      if (pts.length < 2) return;
      c.lineCap = 'round'; c.lineJoin = 'round';
      const cols = grey // a stroke that did nothing: grey, thin, and breaking up as it fades
        ? [[8, `rgba(120,120,120,${0.12 * alpha})`], [3, `rgba(150,150,150,${0.45 * alpha})`], [1.5, `rgba(190,190,190,${0.7 * alpha})`]]
        : [[14, `rgba(80,255,130,${0.12 * alpha})`], [6, `rgba(150,255,170,${0.5 * alpha})`], [2, `rgba(230,255,235,${0.9 * alpha})`]];
      c.setLineDash(grey ? [10 * d * alpha + 2 * d, (1 - alpha) * 14 * d + 4 * d] : []);
      for (const [w, col] of cols) {
        c.strokeStyle = col; c.lineWidth = w * d;
        c.beginPath(); c.moveTo(pts[0].x * d, pts[0].y * d);
        for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x * d, pts[i].y * d);
        c.stroke();
      }
      c.setLineDash([]);
    };
    // its fight closed with the button still down: nobody will hear the release, so the line fades by itself
    if (this.liveStroke && (this.liveIn[0] !== this.app.state || this.liveIn[1] !== this.app.battle)) this.trailEnd(this.liveStroke);
    if (this.liveStroke || this.trails.length) this.trailDirty = true;
    if (this.liveStroke) drawPts(this.liveStroke, 1);
    this.drawWorm(dt);
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i]; t.t += dt;
      const life = t.grey ? 0.7 : 0.4;
      drawPts(t.pts, Math.max(0, 1 - t.t / life), t.grey);
      if (t.t > life) this.trails.splice(i, 1);
    }
  }

  // the cursor in a fight is the worm: a small glowing green thing that wriggles after the pointer
  drawWorm(dt) {
    const app = this.app, demo = app.state === 'title' && app.menuFight?.battle, b = demo || app.battle;
    if ((app.state !== 'battle' && !demo) || !b || app.intro) { this.worm = null; return; }
    const P = b.pointer; if (P.x == null) return;
    const W = this.worm = this.worm || { segs: Array.from({ length: 9 }, () => ({ x: P.x, y: P.y })), t: 0 };
    W.t += dt;
    W.segs[0].x = P.x; W.segs[0].y = P.y;
    for (let i = 1; i < W.segs.length; i++) { // each segment trails the one before at a fixed gap
      const a = W.segs[i - 1], s = W.segs[i], dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy) || 1, gap = 5;
      if (d > gap) { s.x = a.x + dx / d * gap; s.y = a.y + dy / d * gap; }
      s.x += Math.sin(W.t * 9 + i * 0.9) * 0.35; s.y += Math.cos(W.t * 7 + i * 0.7) * 0.25; // wriggle
    }
    this.trailDirty = true;
    const c = this.tctx, k = devicePixelRatio, down = P.down;
    c.save(); c.globalCompositeOperation = 'lighter';
    // drawing a gift: the worm gathers light as the stroke grows
    const n = down && P.mode === 'stroke' && P.stroke ? P.stroke.length : 0;
    W.charge = n ? Math.min(1, (W.charge || 0) + dt * 0.8 + 0.004 * n * dt * 30) : Math.max(0, (W.charge || 0) - dt * 4);
    if (W.charge > 0.02) {
      const h = W.segs[0], q = W.charge, R0 = (14 + 26 * q) * k;
      const gr = c.createRadialGradient(h.x * k, h.y * k, 0, h.x * k, h.y * k, R0);
      gr.addColorStop(0, `rgba(200,255,215,${0.35 * q})`); gr.addColorStop(0.45, `rgba(90,255,140,${0.22 * q})`); gr.addColorStop(1, 'rgba(60,255,120,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(h.x * k, h.y * k, R0, 0, 7); c.fill();
      for (let j = 0; j < 3; j++) { // motes circling the head, faster as it charges
        const a = W.t * (4 + 6 * q) + j * 2.094, rr = (10 + 10 * q) * k;
        c.fillStyle = `rgba(220,255,230,${0.5 + 0.5 * q})`; c.beginPath(); c.arc(h.x * k + Math.cos(a) * rr, h.y * k + Math.sin(a) * rr, (1.5 + 1.5 * q) * k, 0, 7); c.fill();
      }
    }
    for (let i = W.segs.length - 1; i >= 0; i--) {
      const s = W.segs[i], r = (6.5 - i * 0.55) * (down ? 1.25 : 1);
      c.fillStyle = `rgba(80,255,130,${0.10 + (1 - i / W.segs.length) * 0.12})`; c.beginPath(); c.arc(s.x * k, s.y * k, r * 2.4 * k, 0, 7); c.fill();
      c.fillStyle = i === 0 ? '#eaffef' : `rgba(150,255,175,${0.9 - i * 0.08})`; c.beginPath(); c.arc(s.x * k, s.y * k, r * k, 0, 7); c.fill();
    }
    c.restore();
  }
}
