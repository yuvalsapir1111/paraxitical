// PARAXITICAL — the songs (assets/music, made by tools/music/build_music.py). A whole song decoded is about 80 MB of
// memory, so it is decoded a few seconds at a time, a little ahead of what is heard, and starts while the rest still
// downloads. The pieces are placed on the audio clock to the sample, so a loop has no gap.
const DIR = 'assets/music/';
const SR = 48000, FRAME = 1152, BYTES = 480; // constant bitrate mp3 with no bit reservoir: every frame stands alone
const DELAY = 0.0230;     // the encoder's delay: what belongs at t is heard this much later in the file
const PIECE = 6, AHEAD = 5; // seconds decoded at once, and kept ready
const SEAM = 0.012, CUT = 0.08; // the overlap between two pieces of the same music, and at a jump

let index = null;
const songs = new Map(); // name -> its mp3, as far as it has come in
const STALL = 10000;     // a download that brings nothing for this long (ms) is given up and asked for again
const KEEP = 2;          // songs kept in memory; older ones come from the browser's own store again

function getIndex() {
  return index ||= fetch(DIR + 'index.json').then(r => { if (!r.ok) throw new Error('music index: ' + r.status); return r.json(); })
    .catch(e => { index = null; throw e; });
}
function load(name, def) {
  let s = songs.get(name);
  if (s && !s.failed) { songs.delete(name); songs.set(name, s); return s; }
  s = { bytes: new Uint8Array(0), have: 0, done: false, failed: false, waiting: [] };
  songs.set(name, s);
  while (songs.size > KEEP) songs.delete(songs.keys().next().value);
  const wake = () => { const w = s.waiting; s.waiting = []; for (const f of w) f(); };
  (async () => {
    const stop = new AbortController(); let dog = 0;
    const alive = () => { clearTimeout(dog); dog = setTimeout(() => stop.abort(new Error(def.file + ': stalled')), STALL); };
    try {
      alive();
      const res = await fetch(`${DIR}${def.file}?v=${def.v}`, { signal: stop.signal });
      if (!res.ok) throw new Error(def.file + ': ' + res.status);
      const add = (chunk) => {
        if (s.have + chunk.length > s.bytes.length) { const b = new Uint8Array(Math.max(s.have + chunk.length, s.bytes.length * 2, 1 << 20)); b.set(s.bytes.subarray(0, s.have)); s.bytes = b; }
        s.bytes.set(chunk, s.have); s.have += chunk.length; wake();
      };
      const total = +res.headers.get('content-length') || 0;
      if (total) s.bytes = new Uint8Array(total);
      if (res.body?.getReader) { const r = res.body.getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; alive(); add(value); } }
      else add(new Uint8Array(await res.arrayBuffer()));
      if (s.have < total) throw new Error(def.file + ': cut off');
      s.done = true;
    } catch (e) { s.failed = true; console.warn('music:', e); }
    clearTimeout(dog); wake();
  })();
  return s;
}
export function preloadSong(name) { getIndex().then(ix => ix[name] && load(name, ix[name])).catch(() => {}); }

// one song, playing: from `at` (seconds) through its loop, over and over, until stop()
export class Song {
  constructor(ctx, dest, name, { at = null, cue = null, fade = 0.05 } = {}) {
    this.ctx = ctx; this.name = name;
    this.out = ctx.createGain(); this.out.connect(dest);
    this.epoch = 0; this.over = false; this.turned = false; this.marks = [];
    this.group = this.newGroup();
    this.first = fade; this.next = 0; this.pos = 0; this.cut = true; this.fails = 0;
    this.begin(at, cue);
  }
  begin(at, cue) {
    getIndex().then(ix => {
      const def = this.def = ix[this.name];
      if (!def || this.over) return;
      this.out.gain.value = Math.pow(10, (-18 - def.lufs) / 20); // every song as loud as the next
      this.data = load(this.name, def); this.loop = def.loop;
      this.pos = cue != null && def.cues ? def.cues[cue % def.cues.length] : def.start;
      // go on from where it was left, but never past its end, nor in a stretch so quiet it seems not to play at all
      if (at > def.start && at < def.loop[1] - 2) this.pos = def.hush && at > def.hush[0] && at < def.hush[1] ? def.hush[1] : at;
      this.timer = setInterval(() => this.pump(), 700);
      this.pump();
    }).catch(e => { console.warn('music:', e); if (!this.over) setTimeout(() => { if (!this.over) this.begin(at, cue); }, this.backoff()); });
  }
  backoff() { return Math.min(15000, 1000 * 2 ** this.fails++); }
  newGroup() { const g = this.ctx.createGain(); g.connect(this.out); return g; }

  // the sound between two moments of the song, decoded; null when it cannot be had
  async piece(a, b) {
    const f0 = Math.max(0, Math.floor((a + DELAY) * SR / FRAME) - 3), f1 = Math.ceil((b + DELAY) * SR / FRAME) + 3;
    const s = this.data;
    while (!s.done && !s.failed && s.have < f1 * BYTES) await new Promise(r => s.waiting.push(r));
    if (s.have < (s.done ? f0 + 8 : f1) * BYTES) return null;
    const buf = await this.ctx.decodeAudioData(s.bytes.slice(f0 * BYTES, Math.min(s.have, f1 * BYTES)).buffer);
    return { buf, t0: f0 * FRAME / SR - DELAY };
  }

  async pump() {
    if (this.busy || this.over || !this.def || performance.now() < (this.waitUntil || 0)) return;
    this.busy = true;
    try {
      while (!this.over && this.next < this.ctx.currentTime + AHEAD) {
        const epoch = this.epoch, T = this.turning, end = T ? T.end : this.loop[1];
        const len = this.marks.length || this.turned ? PIECE : PIECE / 2; // the very first comes sooner
        const jump = this.pos + len > end - 1, to = jump ? end : this.pos + len;
        const x = this.cut ? CUT : SEAM, a = Math.max(0, this.pos - x);
        const got = this.ready && this.ready.from === a && this.ready.to === to ? await this.ready.p : await this.piece(a, to);
        if (this.over) return;
        if (epoch !== this.epoch) continue; // the music turned while this was being decoded
        if (!got) throw new Error(this.name + ': not there yet');
        this.fails = 0;
        this.place(got, a, to, x, jump);
        this.pos = jump ? (T ? T.to : this.loop[0]) : to;
        this.cut = jump;
        if (jump && T) this.turning = null;
      }
    } catch (e) { // lost on the way: the game goes on, and the song is asked for again until it comes
      console.warn('music:', e);
      this.waitUntil = performance.now() + this.backoff(); this.ready = null;
      if (!this.over && this.data.failed) this.data = load(this.name, this.def);
    } finally { this.busy = false; }
  }
  place({ buf, t0 }, a, to, x, jump) {
    const now = this.ctx.currentTime;
    let start = this.next - (this.pos - a);
    if (start < now + 0.02) start = now + 0.05; // the first piece, or the network was slower than the music
    const g = this.ctx.createGain(), src = this.ctx.createBufferSource(), stop = start + (to - a), tail = jump ? CUT : SEAM;
    const rise = this.first ?? (this.pos - a); this.first = null;
    // at a jump the old music is gone, and the new one full, just before the hit both of them have there
    const lead = this.cut ? 0.004 : 0;
    g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(1, start + Math.max(0.004, rise - lead));
    g.gain.setValueAtTime(1, stop - tail); g.gain.linearRampToValueAtTime(0, stop);
    src.buffer = buf; src.connect(g); g.connect(this.group);
    src.start(start, Math.max(0, a - t0), to - a + 0.02);
    src.onended = () => g.disconnect();
    this.next = stop;
    this.marks.push({ when: start, pos: a, len: to - a }); if (this.marks.length > 6) this.marks.shift();
    // a great one's turn has to come at once: its first piece waits, decoded
    const T = this.def.turn;
    if (T && !this.turned && !this.ready) { const from = T.from - CUT, end = T.end ?? this.def.loop2[1], to2 = T.from + PIECE > end - 1 ? end : T.from + PIECE; this.ready = { from, to: to2, p: this.piece(from, to2).catch(() => null) }; }
  }
  // where the song is now, to go on from there another time
  where() {
    const now = this.ctx.currentTime; let m = null;
    for (const k of this.marks) if (k.when <= now) m = k;
    return m && now - m.when < m.len ? m.pos + (now - m.when) : null;
  }
  // the great one is half dead: the song breaks off, falls quiet, and slams back in heavier
  turn() {
    if (this.turned || !this.def?.turn || this.over) return false;
    this.turned = true; this.epoch++;
    const now = this.ctx.currentTime, old = this.group;
    old.gain.setValueAtTime(1, now); old.gain.linearRampToValueAtTime(0, now + 0.25);
    setTimeout(() => old.disconnect(), 400);
    this.group = this.newGroup();
    const T = this.def.turn;
    if (this.def.loop2) this.loop = this.def.loop2; else this.turning = T;
    this.pos = T.from; this.cut = true; this.next = now + 0.2;
    this.pump();
    return true;
  }
  stop(fade = 1.2) {
    if (this.over) return;
    this.over = true; clearInterval(this.timer);
    const g = this.out.gain, t = this.ctx.currentTime;
    g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => this.out.disconnect(), fade * 1000 + 200);
  }
}
