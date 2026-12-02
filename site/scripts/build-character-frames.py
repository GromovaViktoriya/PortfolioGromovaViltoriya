"""Export the owner's new character poses at the ride's scale, placed exactly as she composed them.

usage: python -I site/scripts/build-character-frames.py
in:  "герои и сцены/кот анимации прыжка итд.psd"  (jump layers drawn next to cat-idle)
     "герои и сцены/кот повороты головы.psd"      (head turns on the cat-idle canvas)
     "герои и сцены/Victoria/victoria-look-*.png"  (same canvas as victoria-idle)
     "герои и сцены/Виктория за рулём в оранжевом худи.psd"  (the wave: layers on the victoria-idle canvas)
out: assets-build/cat/cat-<pose>(@2x).webp, assets-build/driver/driver-<pose>(@2x).webp,
     assets-build/character-frames.json — placements (truck-local world px) merged into the layout by layout.ts

Placement: every pose is trimmed to its visible pixels like the layout's frames, and placed by its offset from the
rest pose's trimmed box on the same canvas (cat-idle in the PSDs, victoria-idle for the driver's PNGs), at the scale
that turned that box into the rest pose's world size.
"""
import json
from pathlib import Path
from PIL import Image
from psd_tools import PSDImage

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'герои и сцены'
OUT = ROOT / 'assets-build'
LAYOUT = json.loads((OUT / 'layout.json').read_text(encoding='utf-8'))
CAT_IDLE = LAYOUT['truck']['cat']['idle']
DRIVER_IDLE = LAYOUT['truck']['driver']['idle']

CAT_PSDS = {
    'кот анимации прыжка итд.psd': ['cat-pre-crouch', 'cat-crouch', 'cat-jump', 'cat-land-start', 'cat-pre-land', 'cat-land',
                                   'cat-holding-on-roof', 'cat-holding-on-roof-eyes-closed'],
    'кот повороты головы.psd': ['cat-look-up', 'cat-look-back', 'cat-look-down'],
}
DRIVER_PNGS = ['look-up', 'look-side-up', 'look-down', 'look-back']
DRIVER_PSD = ('Виктория за рулём в оранжевом худи.psd', ['wave-right', 'wave-left'])


def save(im: Image.Image, w: float, h: float, stem: str) -> dict:
    """1x and 2x WebP at w×h world px (2x for sharp screens), like the other character frames."""
    folder, name = stem.split('/')
    for scale, suffix in ((1, ''), (2, '@2x')):
        size = (max(1, round(w * scale)), max(1, round(h * scale)))
        im.resize(size, Image.LANCZOS).save(OUT / folder / f'{name}{suffix}.webp', 'WEBP', quality=92, alpha_quality=100, method=6)
    return {'file': f'{stem}.webp', 'file2x': f'{stem}@2x.webp', 'density2x': 2.0}


out = {'cat': {}, 'driver': {}}

# The layout's frames are trimmed to their visible pixels (alpha > 10); the scale comes from the rest pose's trimmed
# box, so new poses get the same size and the same paws line.
ALPHA = 10


def trimmed(im: Image.Image) -> tuple[Image.Image, tuple[int, int, int, int]]:
    box = im.getchannel('A').point(lambda v: 255 if v > ALPHA else 0).getbbox()
    return im.crop(box), box


def place(im, ox, oy, ref_box, ref_origin, ref: dict, stem: str) -> dict:
    """`im` at canvas offset (ox, oy); the reference pose's trimmed box sits at ref_origin + ref_box on the canvas."""
    crop, box = trimmed(im)
    kx = ref['w'] / (ref_box[2] - ref_box[0])
    ky = ref['h'] / (ref_box[3] - ref_box[1])
    x = ref['x'] + ((ox + box[0]) - (ref_origin[0] + ref_box[0])) * kx
    y = ref['y'] + ((oy + box[1]) - (ref_origin[1] + ref_box[1])) * ky
    w, h = crop.width * kx, crop.height * ky
    return {'x': round(x, 2), 'y': round(y, 2), 'w': round(w, 2), 'h': round(h, 2), **save(crop, w, h, stem)}


for psd_name, names in CAT_PSDS.items():
    psd = PSDImage.open(SRC / psd_name)
    layers = {l.name: l for l in psd.descendants() if l.kind != 'group'}
    idle = layers['cat-idle']
    _, idle_box = trimmed(idle.topil().convert('RGBA'))
    for name in names:
        layer = layers[name]
        key = name.removeprefix('cat-')
        out['cat'][key] = place(layer.topil().convert('RGBA'), layer.bbox[0], layer.bbox[1], idle_box, idle.bbox[:2], CAT_IDLE, f'cat/{name}')
        print('cat', key, {k: out['cat'][key][k] for k in 'xywh'})

idle_png = Image.open(SRC / 'Victoria' / 'victoria-idle.png').convert('RGBA')
_, idle_box = trimmed(idle_png)
for name in DRIVER_PNGS:
    im = Image.open(SRC / 'Victoria' / f'victoria-{name}.png').convert('RGBA')
    assert im.size == idle_png.size, (name, im.size)
    out['driver'][name] = place(im, 0, 0, idle_box, (0, 0), DRIVER_IDLE, f'driver/driver-{name}')
    print('driver', name, {k: out['driver'][name][k] for k in 'xywh'})

# the wave: each layer of the driver's PSD is a full victoria-idle canvas (topil() crops nothing but the shared bbox)
psd = PSDImage.open(SRC / DRIVER_PSD[0])
layers = {l.name: l for l in psd.descendants() if l.kind != 'group'}
for name in DRIVER_PSD[1]:
    im = layers[f'victoria-{name}'].topil().convert('RGBA')
    assert im.size == idle_png.size, (name, im.size)
    out['driver'][name] = place(im, 0, 0, idle_box, (0, 0), DRIVER_IDLE, f'driver/driver-{name}')
    print('driver', name, {k: out['driver'][name][k] for k in 'xywh'})


def align_body(ref: dict, frame: dict) -> None:
    """Nudge a head-turn pose so its lower body matches the rest pose pixel for pixel at 2x (resampling can leave
    it half a px off, which shows as a twitch when the head turns)."""
    import numpy as np

    def mask(p, W=420, H=320):
        c = Image.new('L', (W, H), 0)
        im = Image.open(OUT / p['file2x']).convert('RGBA').getchannel('A')
        c.paste(im, (round((p['x'] - ref['x'] + 40) * 2), round((p['y'] - ref['y'] + 30) * 2)))
        return np.asarray(c, float) / 255

    a = mask(ref)
    ys = np.where(a.sum(1) > 0)[0]
    lo = slice(int(ys.min() + (ys.max() - ys.min()) * 0.6), ys.max() + 1)
    b = mask(frame)
    err = lambda dx, dy: np.abs(a[lo] - np.roll(np.roll(b, dx, 1), dy, 0)[lo]).mean()
    dx, dy = min(((x, y) for x in range(-4, 5) for y in range(-4, 5)), key=lambda d: err(*d))
    frame['x'] = round(frame['x'] + dx / 2, 2)
    frame['y'] = round(frame['y'] + dy / 2, 2)


for key in ('look-up', 'look-back', 'look-down'):
    align_body(CAT_IDLE, out['cat'][key])
for key in DRIVER_PNGS + DRIVER_PSD[1]:
    align_body(DRIVER_IDLE, out['driver'][key])

(OUT / 'character-frames.json').write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding='utf-8')
print('ok')
