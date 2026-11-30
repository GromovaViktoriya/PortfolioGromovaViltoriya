"""A front-facing phone mock, straightened from her 3/4 phone mock (the screen window warped onto an upright
rectangle with the screen's aspect). Prints the screen window for mockGeometry.ts.

usage: python -I site/scripts/build-phone-front.py
in:  assets-build/ui/projects/mock-phone.webp   out: assets-build/ui/projects/mock-phone-front.webp
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'assets-build/ui/projects/mock-phone.webp'
OUT = ROOT / 'assets-build/ui/projects/mock-phone-front.webp'
WINDOW = [(0.1999, 0.04), (0.9031, 0.0337), (0.7414, 0.9559), (0.0482, 0.9345)]  # MOCKS.phone in mockGeometry.ts
SW, SH = 400, 867

im = Image.open(SRC).convert('RGBA')
W, H = im.size
src = [(x * W, y * H) for x, y in WINDOW]
sw = 0.72 * W
sh = sw * SH / SW
x0, y0 = (W - sw) / 2, (H - sh) / 2
dst = [(x0, y0), (x0 + sw, y0), (x0 + sw, y0 + sh), (x0, y0 + sh)]

A, B = [], []
for (x, y), (X, Y) in zip(dst, src):  # PIL maps output -> input
    A += [[x, y, 1, 0, 0, 0, -X * x, -X * y], [0, 0, 0, x, y, 1, -Y * x, -Y * y]]
    B += [X, Y]
c = np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()
out = im.transform((W, H), Image.PERSPECTIVE, c, Image.BICUBIC)
box = out.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
out = out.crop(box)
out.save(OUT, 'WEBP', quality=92, alpha_quality=100, method=6)
cw, ch = out.size
f = lambda x, y: (round((x - box[0]) / cw, 4), round((y - box[1]) / ch, 4))
print('size', cw, ch, 'ar', round(ch / cw, 4))
print('window', [f(*p) for p in dst])
