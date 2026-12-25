# Turns the finished songs into the files the game plays (assets/music/*.mp3 and index.json).
#
#   python3 tools/music/build_music.py <folder with the songs> [name ...]      (needs ffmpeg and numpy)
#
# The folder holds one song per name below (menu.m4a, town.wav, ...). Each one is levelled (a song that grows louder
# from start to end would jump in loudness where it loops), cut where the game stops needing it, and written as constant
# bitrate mp3 without a bit reservoir: every 24 ms is then 480 bytes that can be decoded on their own, which is how
# js/engine/music.js plays a song in short pieces while the rest is still downloading.
import hashlib, json, os, re, subprocess, sys
import numpy as np

SR, RATE = 48000, 160
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'music')
# All times are seconds in the original song, and every one of them sits on a hard hit, where a cut cannot be heard.
#   start   skips the silence before the first note      loop    [back to, from here]
#   cues    other places a fight may start from, so short fights do not always play the same first minute
#   turn    a great one at half health: jump to `from` (the song falls quiet, then slams), and at `end` go on from `to`
#   hush    a stretch so quiet that a song resumed inside it seems not to play: it goes on from the end of it
#   loop2   the loop after the turn, if it is another one
SONGS = {
    'menu':     dict(start=1.30, loop=[39.811, 163.262]),
    'town':     dict(start=1.90, loop=[2.769, 186.509], hush=[167.5, 177.751]),
    'battle':   dict(start=0, loop=[48.343, 212.558], cues=[0, 16.437, 100.446, 155.472]),
    'mother':   dict(start=1.20, loop=[17.189, 161.670], turn=dict({'from': 199.9}, slam=203.970, end=207.9, to=5.245)),
    'colossus': dict(start=0.35, loop=[11.534, 147.970], turn=dict({'from': 152.8}, slam=161.219), loop2=[161.219, 215.998]),
    'abbot':    dict(start=1.00, loop=[23.033, 168.829], turn=dict({'from': 208.9}, slam=213.248, end=217.6, to=16.799)),
}

def read(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

def level(x, loop):
    # the straight line through the loudness between the loop's two ends, taken out again
    a, b = (int(t * SR) for t in loop); n = SR // 2
    db = np.array([10 * np.log10((x[i:i + n] ** 2).mean() + 1e-9) for i in range(a, b - n, n)])
    slope = np.polyfit(np.arange(len(db)), db, 1)[0] / n # dB per sample
    g = -slope * (np.clip(np.arange(len(x)), a, b) - a)
    return x * (10 ** (g / 20))[:, None], slope * (b - a)

def loudness(x): # how loud it sounds (LUFS), not only how much power it has: the game's volumes start from this
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])

def main():
    src, only = sys.argv[1], sys.argv[2:]
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'index.json')
    index = json.load(open(path)) if os.path.exists(path) else {}
    for name, S in SONGS.items():
        if only and name not in only: continue
        f = next(os.path.join(src, q) for q in sorted(os.listdir(src)) if os.path.splitext(q)[0] == name)
        x, rise = level(read(f), S['loop'])
        ends = [S['loop'][1], S.get('loop2', [0, 0])[1], S.get('turn', {}).get('end', 0)]
        x = x[:int((max(ends) + 0.5) * SR)]
        a, b = (int(t * SR) for t in S['loop'])
        x *= min(1, 0.89 / np.abs(x).max()); lufs = loudness(x[a:b])
        out = os.path.join(OUT, name + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{RATE}k', '-reservoir', '0',
                        '-write_xing', '0', '-id3v2_version', '0', '-write_id3v1', '0', '-map_metadata', '-1', '-f', 'mp3', out], input=x.astype(np.float32).tobytes(), check=True)
        data = open(out, 'rb').read()
        assert len(data) % (RATE * 3) == 0 and all(data[i] == 0xFF for i in range(0, len(data), RATE * 3)), 'frames are not all the same size'
        index[name] = dict(S, file=name + '.mp3', v=hashlib.sha1(data).hexdigest()[:10], lufs=round(lufs, 1))
        print(f'{name}: {len(x) / SR:.0f} s, {len(data) / 1e6:.1f} MB, rose {rise:+.1f} dB over its loop (taken out), {lufs:.1f} LUFS')
    json.dump({k: index[k] for k in SONGS if k in index}, open(path, 'w'), indent=1)

if __name__ == '__main__':
    main()
