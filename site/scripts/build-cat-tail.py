"""The cat's tail flick, rebuilt on the rest pose: cat-idle's own pixels with only the tail taken from cat-tail-twist.

usage: python -I site/scripts/build-cat-tail.py        (after build-character-frames.py, which rewrites the json)
in:  assets-build/layout.json            cat idle and tail-twist placements (world px)
     assets-build/cat/cat-idle(@2x).webp, cat-tail-twist(@2x).webp
out: assets-build/cat/cat-tail-flick(@2x).webp   the size and place of cat-idle, pixel for pixel the same outside the tail
     assets-build/character-frames.json         its 'tail-twist' entry (layout.ts takes it over layout.json's)

Why: cat-tail-twist was drawn separately. Its body sits in the right place, but its fur and the anti-aliasing of its
outline differ a little everywhere, so each tail flick made the whole cat shimmer left and right. Now only the tail
changes. The tail is wherever the two poses' silhouettes differ, on the cat's back (left) side, with a soft seam.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets-build'
cat = json.loads((OUT / 'layout.json').read_text(encoding='utf-8'))['truck']['cat']
idle, twist = cat['idle'], cat['tail-twist']

K = 8  # canvas px per world px
X0, Y0 = idle['x'] - 10, idle['y'] - 10
W, H = 110, 110


def canvas(p: dict, dx: float = 0.0) -> np.ndarray:
    """A pose drawn in world space at K px per world px (premultiplied RGBA, 0..1)."""
    im = Image.open(OUT / p['file2x']).convert('RGBA').resize((round(p['w'] * K), round(p['h'] * K)), Image.LANCZOS)
    c = Image.new('RGBA', (W * K, H * K))
    c.alpha_composite(im, (round((p['x'] + dx - X0) * K), round((p['y'] - Y0) * K)))
    a = np.asarray(c, np.float32) / 255
    a[..., :3] *= a[..., 3:]
    return a


ref = canvas(idle)
# where the tail-twist body matches the rest pose: the lower body right of the tail, searched in 1/K steps
bx = slice(round((idle['x'] + 30 - X0) * K), round((idle['x'] + idle['w'] - X0) * K))
by = slice(round((idle['y'] + 50 - Y0) * K), round((idle['y'] + idle['h'] - Y0) * K))
dx = min((s / K for s in range(-16, 9)), key=lambda d: np.abs(ref[by, bx] - canvas(twist, d)[by, bx]).mean())
tw = canvas(twist, dx)
print('tail-twist body offset', dx)

# the tail: where either silhouette has a tail the other lacks, on the back side; grown and feathered into a seam
diff = np.abs(ref[..., 3] - tw[..., 3]) > 0.5
diff[:, round((idle['x'] + 40 - X0) * K):] = False
m = Image.fromarray((diff * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * round(2.5 * K) + 1))
m = m.filter(ImageFilter.GaussianBlur(K * 0.8))
mask = np.asarray(m, np.float32)[..., None] / 255
blend = ref * (1 - mask) + tw * mask

# back to straight alpha, cut to cat-idle's box
box = (round((idle['x'] - X0) * K), round((idle['y'] - Y0) * K), round((idle['x'] + idle['w'] - X0) * K), round((idle['y'] + idle['h'] - Y0) * K))
rgb = np.where(blend[..., 3:] > 0, blend[..., :3] / np.maximum(blend[..., 3:], 1e-6), 0)
big = Image.fromarray((np.concatenate([rgb, blend[..., 3:]], -1) * 255).round().clip(0, 255).astype(np.uint8), 'RGBA').crop(box)
mbig = m.crop(box)

entry = {'x': idle['x'], 'y': idle['y'], 'w': idle['w'], 'h': idle['h']}
for key, name in (('file', 'cat/cat-tail-flick.webp'), ('file2x', 'cat/cat-tail-flick@2x.webp')):
    base = Image.open(OUT / idle[key]).convert('RGBA')
    tail = big.resize(base.size, Image.LANCZOS)
    # outside the tail the rest pose's own pixels, untouched
    mm = mbig.resize(base.size, Image.LANCZOS)
    keep = np.asarray(mm) == 0
    out = np.asarray(Image.composite(tail, base, mm)).copy()
    out[keep] = np.asarray(base)[keep]
    Image.fromarray(out, 'RGBA').save(OUT / name, 'WEBP', lossless=True, method=6)
    entry[key] = name
    print(name, base.size, 'tail px', int((~keep).sum()))
entry['density2x'] = idle.get('density2x', 2.0)

frames_path = OUT / 'character-frames.json'
frames = json.loads(frames_path.read_text(encoding='utf-8'))
frames['cat']['tail-twist'] = entry
frames_path.write_text(json.dumps(frames, indent=1, ensure_ascii=False), encoding='utf-8')
print('ok', entry)
