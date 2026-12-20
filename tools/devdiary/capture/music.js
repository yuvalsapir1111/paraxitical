const { chromium } = require('playwright'); const fs = require('fs');
const OUT = (process.env.AUDIO_DIR || require('path').join(__dirname, '../remotion/public/audio')) + '/';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('err', e.message));
  await p.goto('http://localhost:8765/README.md');
  await p.evaluate(async () => {
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (t, ...a) {
      if (t instanceof AudioDestinationNode) { const c = this.context; if (!c.__tap) c.__tap = c.createMediaStreamDestination(); window.__tap = c.__tap; orig.call(this, c.__tap); }
      return orig.call(this, t, ...a);
    };
    window.A = await import('/js/engine/audio.js'); A.AUDIO.music = 1; A.initAudio(); A.setVolumes();
  });
  for (const [mode, sec] of [['menu', 40], ['battle', 75], ['boss', 40]]) {
    const b64 = await p.evaluate(([mode, sec]) => new Promise((res) => {
      A.playMusic(mode);
      const rec = new MediaRecorder(window.__tap.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 }); const parts = [];
      rec.ondataavailable = e => parts.push(e.data);
      rec.onstop = async () => { const buf = new Uint8Array(await new Blob(parts).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); res(btoa(s)); };
      rec.start(1000); setTimeout(() => { rec.stop(); A.stopMusic(); }, sec * 1000);
    }), [mode, sec]);
    fs.writeFileSync(OUT + mode + '.webm', Buffer.from(b64, 'base64')); console.log(mode, 'saved');
    await p.waitForTimeout(1500);
  }
  await b.close();
})();
