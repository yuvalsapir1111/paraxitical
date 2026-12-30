# packs the frames of dying.mjs into one strip (5 x 4 pictures), and prints its numbers for the table FALL in js/ui/story.js: python dying.py <folder> <id> <assets/story>
import sys, json, numpy as np
from PIL import Image
src, id, out = sys.argv[1:4]; N, C = 20, 5; U = 560  # U: how many pixels high the window of the camera is in the strip (--u of the page)
L = []
for i in range(N):
    A = np.array(Image.open(f'{src}/{id}-{i:02d}.png').convert('RGBA')); f = np.clip(A[..., 3:] / 255, .25, 1); A[..., :3] = np.clip(A[..., :3] / f, 0, 255); L.append(A)  # (its edges were mixed with the black behind them)
H, W = L[0].shape[:2]; a = np.max([x[..., 3] for x in L], axis=0) > 24; xs = np.where(a.any(axis=0))[0]; ys = np.where(a.any(axis=1))[0]; x0, x1, y0 = max(0, xs[0] - 6), min(W, xs[-1] + 7), max(0, ys[0] - 6)
k = U / H; w, h = round((x1 - x0) * k), round((H - y0) * k); S = Image.new('RGBA', (w * C, h * ((N + C - 1) // C)))
for i, A in enumerate(L): S.paste(Image.fromarray(A).crop((x0, y0, x1, H)).resize((w, h), Image.LANCZOS), (i % C * w, i // C * h))
S.save(f'{out}/{id}-dies.webp', quality=72, method=6)
cx, cy = json.load(open(f'{src}/{id}.json')); print(f"{id}: {{ w: {w / U:.3f}, h: {h / U:.3f}, x: {(cx / 100 * W - x0) / (x1 - x0) * 100:.1f}, y: {(cy / 100 * H - y0) / (H - y0) * 100:.1f}, c: {(W / 2 - x0) / (x1 - x0) * 100:.1f} }}")
