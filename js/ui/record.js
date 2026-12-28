// PARAXITICAL — playtest recording: on every visit the player is asked if the game's own picture may be recorded
// (December 28, Ofek). Nothing is recorded without two yeses: this box, and the browser's own question after it. In between
// the player writes a name, and the team sees it next to the film.
// Only this tab's picture: no camera, no microphone, no sound, no other window. A REC sign with a Stop button stays on
// screen. The film goes up in pieces of five seconds to a private store (tools/playtest), so a closed tab loses little.
// Phones, Firefox and Safari cannot film a single tab: nobody is asked there. The team's ?dev link never asks.
// On this computer: ?rec asks, and the film goes to tools/playtest/local.mjs.
import { wantsBench } from '../dev/speed.js';

const HERE = ['localhost', '127.0.0.1'].includes(location.hostname), Q = new URLSearchParams(location.search);
// For now a preview of the same Netlify site, with the same films: December's free deploys are used up. After January 3, 2027
// deploy it for real (tools/playtest/README.md) and go back to https://paraxitical-playtest.netlify.app/api/rec
const API = HERE ? 'http://127.0.0.1:8766/api/rec' : 'https://6b3252092da009ec97dbd9a3--paraxitical-playtest.netlify.app/api/rec';
const PIECE = 5000, LONGEST = 3600, BEHIND = 24, TRIES = 5; // ms a piece; seconds a film; pieces that may wait for a slow line
const KIND = 'video/webm;codecs=vp8'; // it goes on when the window changes its size or goes full screen
const NAME = 'paraxitical.filmName'; // the name from last time, offered again
const nap = (ms) => new Promise(r => setTimeout(r, ms));

// one tab alone can be filmed only where a page can point at its own tab: Chrome and Edge on a computer
const able = () => !!(window.CropTarget && window.MediaRecorder?.isTypeSupported(KIND) && navigator.mediaDevices?.getDisplayMedia);

export function askToRecord() {
  if (!able() || wantsBench || (HERE ? !Q.has('rec') : Q.has('dev'))) return;
  const el = document.createElement('div'); el.id = 'rec-ask';
  el.innerHTML = `<div class="ra frame"><div class="ra-t">Help us improve the game</div>
    <div class="ra-q"><i></i>May we record the game while you play?</div>
    <ul><li>Only this game. <b>No camera, no microphone.</b></li><li>Only we watch it.</li><li>You can stop at any moment.</li></ul>
    <div class="ra-b"><button class="btn green" data-k="y">Yes, record</button><button class="btn" data-k="n">No, just play</button></div></div>`;
  for (const type of ['pointerdown', 'pointerup', 'keydown']) el.addEventListener(type, e => e.stopPropagation()); // the game behind does not hear it
  el.addEventListener('click', (e) => {
    const k = e.target.closest('button')?.dataset.k; if (!k || el.classList.contains('wait')) return;
    if (k === 'n') el.remove(); else if (k === 'y') askName(el);
  });
  document.body.appendChild(el);
}

function askName(el) {
  el.firstElementChild.innerHTML = `<div class="ra-t">What is your name?</div>
    <form><input type="text" dir="auto" maxlength="24" autocomplete="off" spellcheck="false" aria-label="Your name" placeholder="Your name">
    <div class="ra-b"><button class="btn green" type="submit">Start</button><button class="btn" type="button" data-k="n">No, just play</button></div></form>
    <div class="ra-s">Only our team sees it, next to your film.<br>After Start, your browser asks too: press <b>Allow</b></div>`;
  const box = el.querySelector('input'); try { box.value = localStorage.getItem(NAME) || ''; } catch { /* no memory in this browser */ }
  box.focus(); box.select(); box.addEventListener('input', () => box.classList.remove('miss'));
  el.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault(); if (el.classList.contains('wait')) return;
    const name = box.value.trim(); if (!name) { box.classList.add('miss'); return box.focus(); }
    try { localStorage.setItem(NAME, name); } catch { /* it will ask again */ }
    el.classList.add('wait'); // the browser's own question stands in front now
    const film = new Film();
    try { await film.start(name); } catch (err) { film.off(); if (err.name !== 'NotAllowedError') note('Could not record. Play on!'); }
    el.remove();
  });
}

function sign() {
  let el = document.getElementById('rec-sign');
  if (!el) { el = document.createElement('div'); el.id = 'rec-sign'; document.body.appendChild(el); for (const t of ['pointerdown', 'pointerup']) el.addEventListener(t, e => e.stopPropagation()); }
  return el;
}
const note = (text) => { const el = sign(); el.className = 'said'; el.textContent = text; setTimeout(() => el.className === 'said' && el.remove(), 4000); };

// The body has no type on purpose. With a type of its own the browser would first ask the store's permission for every piece,
// and as text/plain Netlify reads it as text, which ruins a film.
const send = (op, id = '', n = 0, body = '', keepalive = false) => fetch(`${API}?op=${op}&id=${id}&n=${n}`, { method: 'POST', body: new Blob([body]), keepalive });

class Film {
  async start(name) {
    const me = crypto.randomUUID(); // so it can tell this tab from any other one the player might pick
    navigator.mediaDevices.setCaptureHandleConfig?.({ handle: me, permittedOrigins: [location.origin] });
    this.stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: 'browser', width: { max: 1280 }, height: { max: 1280 }, frameRate: { max: 20 }, cursor: 'always' },
      audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', monitorTypeSurfaces: 'exclude',
    });
    const [track] = this.stream.getVideoTracks();
    if (track.getSettings().displaySurface !== 'browser' || (track.getCaptureHandle && track.getCaptureHandle()?.handle !== me)) throw new Error('not this tab');
    const res = await send('start', '', 0, JSON.stringify({ name })); // in the body: a name does not belong in an address
    if (!res.ok) throw new Error('the store said ' + res.status);
    this.id = (await res.json()).id; this.n = 0; this.waiting = 0; this.secs = 0; this.line = Promise.resolve();
    track.contentHint = 'motion';
    track.addEventListener('ended', () => this.stop()); // the browser's own "Stop sharing"
    this.rec = new MediaRecorder(this.stream, { mimeType: KIND, videoBitsPerSecond: 900_000 });
    this.rec.ondataavailable = (e) => { if (e.data.size) this.piece(e.data); };
    this.rec.onstop = () => this.end();
    this.rec.start(PIECE);
    this.clock = setInterval(() => { if (this.rec.state === 'recording' && ++this.secs >= LONGEST) this.stop(); }, 1000);
    this.hide = () => { // another tab is in front: nothing to film
      if (document.hidden && this.rec.state === 'recording') { this.rec.requestData(); this.rec.pause(); } else if (!document.hidden && this.rec.state === 'paused') this.rec.resume();
    };
    this.leave = () => { if (!this.over) send('end', this.id, this.secs, '', true).catch(() => {}); };
    document.addEventListener('visibilitychange', this.hide); window.addEventListener('pagehide', this.leave);
    const el = sign(); el.className = ''; el.innerHTML = '<i></i>REC<button>Stop</button>';
    el.querySelector('button').addEventListener('click', () => this.stop());
  }
  // one piece after another, in order. A film with a hole in it cannot be watched, so if a piece will not go, the film ends there.
  piece(data) {
    if (this.lost) return;
    const n = this.n++; if (++this.waiting > BEHIND) { this.lost = true; return this.stop(); }
    this.line = this.line.then(async () => {
      for (let i = 1; !this.lost; i++) {
        const res = await send('part', this.id, n, data).catch(() => null);
        if (res?.ok) break;
        if (i >= TRIES || (res && res.status < 500 && res.status !== 429)) { this.lost = true; this.stop(); } else await nap(1000 * i * i);
      }
      this.waiting--;
    });
  }
  stop() { if (this.rec && this.rec.state !== 'inactive') this.rec.stop(); }
  off() { this.stream?.getTracks().forEach(t => t.stop()); clearInterval(this.clock); document.removeEventListener('visibilitychange', this.hide); }
  async end() {
    this.off(); sign().className = 'said'; sign().textContent = 'Sending…';
    await this.line;
    await send('end', this.id, this.secs).catch(() => {});
    this.over = true; window.removeEventListener('pagehide', this.leave);
    note('Recording ended. Thank you!');
  }
}
