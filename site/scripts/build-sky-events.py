"""The sky's passers-by, from the owner's art: the swallow that crosses the sunset and the night's shooting star.

usage: python -I site/scripts/build-sky-events.py
in:  "герои и сцены/bird-flying/bird-flying.psd"   8 layers, one per pose, already registered on one 500 px canvas:
                                                    6 wing beats (wings-up … end-of-up) and 2 glides
     "герои и сцены/shooting-star/*.png"            the star and its trail on black, falling toward the lower left
out: assets-build/sky/swallow.webp      a sprite sheet: the 8 poses side by side in the PSD's order, every cell the
                                        same size and registration (the union of the layers' boxes)
     assets-build/sky/shooting-star.webp  trimmed, black keyed out to alpha (the light kept, unpremultiplied)

The numbers the site needs (cell size, where the head sits in a cell, where the star's head is) are printed; they are
copied into features/world/SkyEvents.tsx.
"""
from pathlib import Path
from PIL import Image
from psd_tools import PSDImage

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'герои и сцены'
OUT = ROOT / 'assets-build' / 'sky'
OUT.mkdir(parents=True, exist_ok=True)

# ---- the swallow ----
psd = PSDImage.open(SRC / 'bird-flying' / 'bird-flying.psd')
layers = [l for l in psd.descendants() if l.kind == 'pixel']
canvas = []
for l in layers:
    c = Image.new('RGBA', psd.size, (0, 0, 0, 0))
    c.alpha_composite(l.composite().convert('RGBA'), (l.left, l.top))
    canvas.append(c)
box = [min(c.getbbox()[i] for c in canvas) if i < 2 else max(c.getbbox()[i] for c in canvas) for i in range(4)]
box = (box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2)
CELL_W = 160  # 2x of the largest size the bird is drawn at
k = CELL_W / (box[2] - box[0])
cell = (CELL_W, round((box[3] - box[1]) * k))
sheet = Image.new('RGBA', (cell[0] * len(canvas), cell[1]), (0, 0, 0, 0))
for i, c in enumerate(canvas):
    sheet.alpha_composite(c.crop(box).resize(cell, Image.LANCZOS), (i * cell[0], 0))
sheet.save(OUT / 'swallow.webp', 'WEBP', quality=90, alpha_quality=100, method=6)
# the eye: the darkest small spot near the beak in the first pose (the beak is the leftmost opaque pixel)
a = canvas[0].getchannel('A')
beak_x = next(x for x in range(psd.width) if any(a.getpixel((x, y)) > 128 for y in range(psd.height)))
beak_y = next(y for y in range(psd.height) if a.getpixel((beak_x, y)) > 128)
print('swallow', [l.name for l in layers])
print('  cell', cell, 'frames', len(canvas), 'box', box)
print('  beak in cell', round((beak_x - box[0]) / (box[2] - box[0]), 3), round((beak_y - box[1]) / (box[3] - box[1]), 3))

# ---- the shooting star ----
src = next((SRC / 'shooting-star').glob('*.png'))
im = Image.open(src).convert('RGB')
px = im.load()
w, h = im.size
out = Image.new('RGBA', im.size)
po = out.load()
for y in range(h):
    for x in range(w):
        cr, cg, cb = px[x, y]
        m = max(cr, cg, cb)
        if m <= 3:
            continue
        # light on black: the brightest channel is the coverage, the colour is what it would be at full strength
        po[x, y] = (round(cr * 255 / m), round(cg * 255 / m), round(cb * 255 / m), m)
bb = out.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
pad = 24
bb = (max(0, bb[0] - pad), max(0, bb[1] - pad), min(w, bb[2] + pad), min(h, bb[3] + pad))
star = out.crop(bb)
# the head: the brightest pixel
lum = im.convert('L')
head = max(((x, y) for x in range(bb[0], bb[2], 1) for y in range(bb[1], bb[3], 2)), key=lambda p: lum.getpixel(p))
STAR_W = 900
ks = STAR_W / star.width
star = star.resize((STAR_W, round(star.height * ks)), Image.LANCZOS)
star.save(OUT / 'shooting-star.webp', 'WEBP', quality=88, alpha_quality=100, method=6)
print('shooting-star', star.size, 'head in image', round((head[0] - bb[0]) / (bb[2] - bb[0]), 3), round((head[1] - bb[1]) / (bb[3] - bb[1]), 3))
print('ok')
