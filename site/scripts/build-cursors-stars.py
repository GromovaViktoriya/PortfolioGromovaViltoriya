"""The paw cursors and the glint stars, from the owner's art.

usage: python -I site/scripts/build-cursors-stars.py
in:  "герои и сцены/paw-cursors/paw-<kind>-cursor.png"   default, click (links, buttons), grab (over the truck), drop (dragging it)
     "герои и сцены/stars/*.png"                         a golden rayed star and a small plain one
out: assets-build/ui/cursor/paw-<kind>.png (one scale, the resting paw 32 px tall) and @2x, + cursors.json (hotspots, 1x px)
     assets-build/ui/stars/glint-gold.webp, glint-small.webp (trimmed, square, centred on the star's core)

Browsers draw a cursor image as is, so it is exported at the size it shows; the hotspot is the tip of the pointing
claw for default and click, the middle of the paw for grab and drop.
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'герои и сцены'
OUT = ROOT / 'assets-build' / 'ui'
SIZE = 32  # css px, the usual cursor size

(OUT / 'cursor').mkdir(parents=True, exist_ok=True)
(OUT / 'stars').mkdir(parents=True, exist_ok=True)


def trimmed(im: Image.Image) -> Image.Image:
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())


hotspots = {}
paws = {kind: trimmed(Image.open(SRC / 'paw-cursors' / f'paw-{kind}-cursor.png').convert('RGBA')) for kind in ('default', 'click', 'grab', 'drop')}
# one scale for all four (they are drawn at one scale in paw-cursors.psd): the resting paw is SIZE px tall, the others
# keep their size relative to it — the fist is smaller, the open paw with its claws spread is larger
k = SIZE / paws['default'].height
for kind, im in paws.items():
    w, h = round(im.width * k), round(im.height * k)
    for scale, suffix in ((1, ''), (2, '@2x')):
        im.resize((w * scale, h * scale), Image.LANCZOS).save(OUT / 'cursor' / f'paw-{kind}{suffix}.png', optimize=True)
    if kind in ('default', 'click'):
        # the claw tip: the topmost opaque pixel (its middle, if a few share the row)
        a = im.getchannel('A')
        top = next(y for y in range(im.height) if any(a.getpixel((x, y)) > 128 for x in range(im.width)))
        xs = [x for x in range(im.width) if a.getpixel((x, top)) > 128]
        hx, hy = (xs[0] + xs[-1]) / 2 * k, top * k
    else:
        hx, hy = w / 2, h / 2
    hotspots[kind] = {'w': w, 'h': h, 'x': round(hx), 'y': round(hy)}
    print('cursor', kind, hotspots[kind])
(OUT / 'cursor' / 'cursors.json').write_text(json.dumps(hotspots, indent=1), encoding='utf-8')

# the stars: square, the bright core in the middle (rays are symmetric about it)
stars = sorted((SRC / 'stars').glob('*.png'))
for f in stars:
    im = Image.open(f).convert('RGBA')
    name = 'glint-gold' if 'Золотист' in f.name else 'glint-small'
    box = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox()
    # centre on the brightest point (the core), keep the rays' full reach on every side
    lum = im.convert('L')
    core = max(((x, y) for x in range(box[0], box[2], 2) for y in range(box[1], box[3], 2)), key=lambda p: lum.getpixel(p) * (im.getpixel(p)[3] / 255))
    r = max(core[0] - box[0], box[2] - core[0], core[1] - box[1], box[3] - core[1])
    sq = im.crop((core[0] - r, core[1] - r, core[0] + r, core[1] + r))
    side = 160 if name == 'glint-gold' else 64
    sq.resize((side, side), Image.LANCZOS).save(OUT / 'stars' / f'{name}.webp', 'WEBP', quality=90, alpha_quality=100, method=6)
    print('star', name, 'core', core, 'reach', r, '->', side)
print('ok')
