# packs the png layers of traitors.mjs into assets/story, and prints the numbers of the table TRAITOR in js/ui/story.js: python traitors.py <folder of the layers> <assets/story>
import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = lambda n: Image.open(f'{src}/ly-{n}.png')
def black(a, lo):  # what is almost black becomes black: it is laid over the picture as light
    return np.clip((a.astype(np.float32) - lo) * 255 / (255 - lo), 0, 255)
for n, name in (('calm', 'eye-calm'), ('rage', 'eye-rage'), ('rage2', 'eye-storm'), ('hurt', 'eye-hurt')):
    im(n).convert('RGB').resize((1440, 810) if n != 'hurt' else (960, 540), Image.LANCZOS).save(f'{out}/{name}.webp', quality=74 if n != 'hurt' else 66, method=6)
CH = {'m': (50.6, 54.2), 'a': (50.1, 51.7), 'c': (49.4, 45.4)}
for n, name in (('m', 'motherHooks'), ('a', 'bellAbbot'), ('c', 'choirColossus')):
    p = im(n).convert('RGBA'); A = np.array(p); a = A[..., 3]
    ys, xs = np.where(a > 20); pad = 14; x0, x1, y0 = max(0, xs.min() - pad), min(p.width, xs.max() + pad), max(0, ys.min() - pad)
    f = np.clip(a[..., None] / 255, 0.25, 1); A[..., :3] = np.clip(A[..., :3] / f, 0, 255)  # (its edges were mixed with the black behind them)
    g = black(np.array(im(n + 'g').convert('RGB')), 30); wide = np.array(Image.fromarray(a).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(7))).astype(np.float32)[..., None] / 255
    glow = np.maximum(g * wide, 0)
    box = (x0, y0, x1, p.height); k = 0.84; size = (round((x1 - x0) * k), round((p.height - y0) * k))
    Image.fromarray(A).crop(box).resize(size, Image.LANCZOS).save(f'{out}/{name}.webp', quality=80, method=6)
    al = glow.max(axis=2, keepdims=True); glow = np.dstack([np.clip(glow * 255 / np.maximum(al, 1), 0, 255), al])  # light as a see-through picture: no blending needed in the page
    Image.fromarray(glow.astype(np.uint8)).crop(box).resize((size[0] // 2, size[1] // 2), Image.LANCZOS).save(f'{out}/{name}-soul.webp', quality=70, method=6)
    cx, cy = CH[n][0] / 100 * p.width, CH[n][1] / 100 * p.height
    print(f"{name}: w {(x1 - x0) / p.height:.3f}, h {(p.height - y0) / p.height:.3f}, x {(cx - x0) / (x1 - x0) * 100:.1f}, y {(cy - y0) / (p.height - y0) * 100:.1f}")
