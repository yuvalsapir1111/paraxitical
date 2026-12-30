// PARAXITICAL — UI, the gallery of bodies at the end of a run: every host the worm wore, how each one ended, and the same
// thing as one picture to save or paste into a chat.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { DECREES } from '../game/data.js';
import { ART } from '../art/art.js';
import { SFX } from '../engine/audio.js';
import { eyeSVG } from './icons.js';
import { esc } from './common.js';
import { stagePicture } from './victory.js';

const FATE = {
  battle: ['☠', 'Fell in battle'], age: ['⌛', 'Died of old age'], wither: ['☠', 'Withered away'], plague: ['☣', 'Died of the plague'],
  heart: ['♥', 'Its heart burst'], left: ['↩', 'Abandoned'], stands: ['♛', 'Stood at the end'], lord: ['◉', 'Taken by the Lord'],
};
const SITE = 'yuvalsapir1111.github.io/paraxitical';
// runs saved before December 23 kept only the title, so the kind of body is read from it
const archOf = (b) => b.archetype || { 'the bell-ringer': 'ringer', 'the hedge-witch': 'witch' }[b.title?.toLowerCase()] || (b.title || '').toLowerCase().replace('the ', '');
const face = (b) => ART.get('portrait_' + archOf(b)) || '';
const rode = (b) => Math.max(0, Math.floor(b.to) - Math.floor(b.from));
// years on a body grey it, like everywhere else in the game
const greyed = (b) => { const k = Math.min(1, Math.max(0, (b.age / (b.lifespan || 80) - 0.45) / 0.55)); return `grayscale(${(k * 0.85).toFixed(2)}) sepia(${(k * 0.45).toFixed(2)}) brightness(${(1 - k * 0.15).toFixed(2)})`; };
const plural = (n, w) => `${n} ${n === 1 ? w[0] : w[1]}`;

export class UIGallery {
  // the two bodies worth remembering: most foes slain, longest ridden (only when there is something to compare)
  bodyTitles(bodies) {
    const out = new Map(); if (bodies.length < 2) return out;
    const top = (f) => bodies.reduce((a, b) => (f(b) > f(a) ? b : a));
    const long = top(rode); if (rode(long) > 0) out.set(long, 'Longest ridden');
    const blood = top(b => b.kills || 0); if (blood.kills > 0) out.set(blood, 'Bloodiest');
    return out;
  }
  galleryHTML(bodies, how = null) {
    if (!bodies.length) return '';
    const best = this.bodyTitles(bodies), size = how ? how : bodies.length <= 6 ? '' : bodies.length <= 12 ? 'mid' : 'small';
    return `<div class="gal-h">THE ${bodies.length === 1 ? 'BODY' : `${bodies.length} BODIES`} YOU WORE</div>
      <div class="gallery ${size}">${bodies.map((b, i) => {
        const [ic, txt] = FATE[b.cause] || ['☠', 'Died'];
        return `<div class="gbody f-${b.cause}" style="--i:${i}">
          <div class="gb-pic">${face(b) ? `<img src="${face(b)}" alt="" style="filter:${greyed(b)}">` : eyeSVG(1)}${best.has(b) ? `<span class="gb-best">${best.get(b)}</span>` : ''}<span class="gb-ic">${ic}</span></div>
          <div class="gb-n">${esc(b.name)}</div>
          <div class="gb-f">${txt}, ${b.age}</div>
          <div class="gb-k">${b.kills || 0} slain · ${plural(rode(b), ['year', 'years'])}</div>
        </div>`;
      }).join('')}</div>`;
  }
  // the bodies step out of the dark one by one, each with a low knock
  playGallery() {
    clearInterval(this.galT);
    const cards = [...this.root.querySelectorAll('.gbody')]; let i = 0;
    const gap = Math.min(420, 3600 / Math.max(1, cards.length));
    this.galT = setInterval(() => {
      const c = cards[i++];
      if (!c?.isConnected) return clearInterval(this.galT);
      c.classList.add('in'); SFX.thunk();
    }, gap);
  }

  // ---------- the picture to share ----------
  async runPicture({ result, bodies, run }) {
    const stage = result.win ? stagePicture() : null; // (the herald before the Eye, as it stands there now)
    const W = 1200, H = 630, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), win = result.win, col = win ? '#9dffb0' : '#ff6a5a';
    const load = (src) => new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    const last = stage && bodies[bodies.length - 1], shown = (stage ? bodies.slice(0, -1) : bodies).slice(-8), more = bodies.length - shown.length - (stage ? 1 : 0); // (the one that stands there needs no portrait)
    const [logo, eye, ...pics] = await Promise.all([load('assets/ui/logo-small.webp'), load('data:image/svg+xml,' + encodeURIComponent(eyeSVG(1, win ? '#7fbf8a' : '#c43a3a').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="180" '))), ...shown.map(b => load(face(b)))]);
    const text = (s, x, y, font, fill, max) => { g.font = font; g.fillStyle = fill; g.fillText(s, x, y, max); };
    const HEAD = "Cinzel, Georgia, serif", DECO = "'Cinzel Decorative', Cinzel, Georgia, serif", BODY = "'IM Fell English', Georgia, serif";
    const bg = g.createRadialGradient(W / 2, 200, 40, W / 2, 300, 760);
    bg.addColorStop(0, win ? '#17382a' : '#3a1013'); bg.addColorStop(1, '#050706');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (stage) { g.drawImage(stage, 0, 0); const d = g.createLinearGradient(0, 0, 0, H); for (const [k, a] of [[0, 0.72], [0.34, 0.1], [0.55, 0.12], [0.75, 0.8], [1, 0.94]]) d.addColorStop(k, `rgba(2,8,5,${a})`); g.fillStyle = d; g.fillRect(0, 0, W, H); }
    g.strokeStyle = '#b89a52'; g.lineWidth = 2; g.strokeRect(18, 18, W - 36, H - 36);
    g.textAlign = 'center';
    if (eye && !stage) g.drawImage(eye, W / 2 - 100, 30, 200, 100);
    const up = stage ? 88 : 0; // (the Eye itself is behind the words)
    text(!win ? 'ETERNAL TORMENT' : run.decreeId === 'bells' ? 'THE LORD IS WHOLE' : 'THE LORD IS PLEASED', W / 2, 186 - up, `700 54px ${DECO}`, '#f0e2cc', W - 120);
    const decree = DECREES.find(d => d.id === run.decreeId)?.name;
    text(`${decree ? decree + '  ·  ' : ''}Year ${Math.floor(run.year)}  ·  ${plural(bodies.length, ['body', 'bodies'])}  ·  ${run.stats.kills} slain`, W / 2, 228 - up, `600 22px ${HEAD}`, col, W - 120);
    const n = Math.max(1, shown.length), gap = 16, w = Math.min(stage ? 84 : 170, (W - 100 - gap * (n - 1)) / n), h = w * 1.25, x0 = (W - (w * n + gap * (n - 1))) / 2, y0 = stage ? 426 : 262 + (212 - h) / 2;
    if (last) { g.shadowColor = '#000'; g.shadowBlur = 14; text(last.name, W / 2, 388, `700 36px ${HEAD}`, '#ffffff', 700); text(run.decreeId === 'bells' ? 'the first of his heralds' : 'who stood at the end', W / 2, 414, `italic 20px ${BODY}`, '#b8f5c6'); g.shadowBlur = 0; }
    shown.forEach((b, i) => {
      const x = x0 + i * (w + gap), im = pics[i], [ic, txt] = FATE[b.cause] || ['☠', 'Died'];
      g.fillStyle = '#0a0d0b'; g.fillRect(x, y0, w, h);
      if (im) { // fill the frame, keeping the face
        const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k;
        g.filter = greyed(b); g.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.15, sw, sh, x, y0, w, h); g.filter = 'none';
      }
      g.lineWidth = 2; g.strokeStyle = b.cause === 'stands' ? '#9dffb0' : '#6b6550'; g.strokeRect(x, y0, w, h);
      text(b.name.split(' ')[0], x + w / 2, y0 + h + (stage ? 19 : 27), `600 ${stage ? 16 : 19}px ${HEAD}`, '#e8dcc4', w);
      if (!stage) text(`${ic} ${txt}, ${b.age}`, x + w / 2, y0 + h + 50, `italic 17px ${BODY}`, '#b4aa92', w + gap - 4);
    });
    if (more > 0) text(`and ${more} more before them`, W / 2, stage ? 574 : 556, `italic 18px ${BODY}`, '#b4aa92');
    if (logo) { g.filter = 'brightness(1.55)'; g.drawImage(logo, W / 2 - 280, 556, 143, 54); g.filter = 'none'; } else text('PARAXITICAL', W / 2 - 190, 594, `700 24px ${DECO}`, '#e8dcc4');
    text(SITE, W / 2 + 150, 593, `600 18px ${HEAD}`, col);
    return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('no picture'))), 'image/png'));
  }
  bindPicture(summary) {
    const pic = () => (summary.pic = summary.pic || this.runPicture(summary)); // drawn once, used by both buttons
    const failed = (e) => { console.warn(e); this.toast('The picture could not be made in this browser.', 3000); };
    this.act('picSave', async () => {
      try {
        const a = document.createElement('a'), url = URL.createObjectURL(await pic());
        a.href = url; a.download = 'paraxitical-run.png'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        this.toast('Picture saved');
      } catch (e) { failed(e); }
    });
    this.act('picCopy', async () => {
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': pic() })]); this.toast('Picture copied: paste it in a chat', 2600); }
      catch (e) { failed(e); }
    });
  }
  pictureButtons() {
    return `<button class="btn" data-act="picSave">⤓ Save picture</button>${window.ClipboardItem && navigator.clipboard?.write ? '<button class="btn" data-act="picCopy">⧉ Copy picture</button>' : ''}`;
  }
}
