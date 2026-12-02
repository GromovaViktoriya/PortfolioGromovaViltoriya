"""Cut a few branch tips out of the apple tree and the bushes so they can bob up and down on their own in the breeze.

usage: python -I site/scripts/build-prop-branches.py
in:  assets-build/props/<prop>(@2x).webp                 the layout's props, untouched
out: assets-build/props/<prop>-base(@2x).webp            each prop with its branch tips taken out
     assets-build/props/<prop>-branch-<id>(@2x).webp     each tip on its own
     assets-build/prop-branches.json                     per prop: the base, boxes and pivots as fractions

Each branch is a polygon whose outline runs through the sky except for the cut where the tip joins the crown. The
tip keeps a few px more than the base gives up along that cut (feathered), so at rest the two overlap and no seam
shows; the pivot sits on the cut, where the motion is smallest. Tips that reach sideways bob up and down.
"""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
PROPS = ROOT / 'assets-build' / 'props'


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


# polygons and pivots in each @2x image's px; `swing` = degrees each way, `period` = seconds per swing
PROP_BRANCHES = {
    'apple-tree': {
        'a': {'poly': rect(705, 138, 838, 240), 'pivot': (705, 195), 'swing': 3.2, 'period': 3.1},
        'b': {'poly': rect(900, 272, 1022, 374), 'pivot': (900, 322), 'swing': 3.6, 'period': 3.7},
        'c': {'poly': rect(935, 386, 1067, 552), 'pivot': (935, 468), 'swing': 3.0, 'period': 4.3},
        'd': {'poly': rect(845, 555, 1032, 692), 'pivot': (850, 566), 'swing': 3.4, 'period': 3.5},
    },
    'bush-wild': {
        'a': {'poly': rect(30, 56, 122, 114), 'pivot': (122, 100), 'swing': 4.5, 'period': 2.7},
        'b': {'poly': rect(4, 124, 92, 162), 'pivot': (92, 148), 'swing': 5.0, 'period': 3.2},
        'c': {'poly': rect(452, 60, 527, 106), 'pivot': (452, 96), 'swing': 4.5, 'period': 2.9},
        'd': {'poly': rect(505, 106, 557, 154), 'pivot': (505, 140), 'swing': 5.0, 'period': 3.4},
    },
    'bush-golden': {
        'a': {'poly': rect(0, 116, 86, 154), 'pivot': (86, 140), 'swing': 5.0, 'period': 3.0},
        'b': {'poly': rect(52, 70, 122, 102), 'pivot': (122, 95), 'swing': 4.5, 'period': 2.6},
        'c': {'poly': rect(440, 116, 503, 158), 'pivot': (440, 145), 'swing': 5.0, 'period': 3.3},
        'd': {'poly': rect(414, 82, 462, 108), 'pivot': (414, 100), 'swing': 4.5, 'period': 2.8},
    },
    'bush-lush': {
        'a': {'poly': rect(16, 86, 82, 120), 'pivot': (82, 110), 'swing': 5.0, 'period': 2.9},
        'b': {'poly': rect(68, 60, 116, 90), 'pivot': (112, 85), 'swing': 4.5, 'period': 3.3},
        'c': {'poly': rect(404, 116, 465, 150), 'pivot': (404, 140), 'swing': 5.0, 'period': 2.7},
        'd': {'poly': rect(378, 80, 447, 107), 'pivot': (378, 100), 'swing': 4.5, 'period': 3.1},
    },
}
OVERLAP = 3  # px (@2x) the tip reaches past its cut into the base, and the base keeps under the tip
FEATHER = 1.5


def save(im: Image.Image, stem: str, small: tuple[int, int]) -> None:
    im.save(PROPS / f'{stem}@2x.webp', 'WEBP', quality=92, alpha_quality=100, method=6)
    im.resize(small, Image.LANCZOS).save(PROPS / f'{stem}.webp', 'WEBP', quality=92, alpha_quality=100, method=6)


out = {}
for prop, branches in PROP_BRANCHES.items():
    big = Image.open(PROPS / f'{prop}@2x.webp').convert('RGBA')
    W, H = big.size
    one = Image.open(PROPS / f'{prop}.webp').size
    k = one[0] / W  # @2x -> 1x
    alpha = big.getchannel('A')
    base_cut = Image.new('L', big.size, 0)
    tips = {}
    for bid, b in branches.items():
        hard = Image.new('L', big.size, 0)
        ImageDraw.Draw(hard).polygon(b['poly'], fill=255)
        # the tip: a little past its outline, soft-edged; the base: gives up a little less than the outline
        tip_mask = hard.filter(ImageFilter.MaxFilter(OVERLAP * 2 + 1)).filter(ImageFilter.GaussianBlur(FEATHER))
        base_cut = ImageChops.lighter(base_cut, hard.filter(ImageFilter.MinFilter(OVERLAP * 2 + 1)))
        tip = big.copy()
        tip.putalpha(ImageChops.multiply(alpha, tip_mask))
        box = tip.getchannel('A').getbbox()
        tip = tip.crop(box)
        save(tip, f'{prop}-branch-{bid}', (max(1, round(tip.width * k)), max(1, round(tip.height * k))))
        px, py = b['pivot']
        tips[bid] = {
            'file': f'props/{prop}-branch-{bid}.webp', 'file2x': f'props/{prop}-branch-{bid}@2x.webp',
            # box in fractions of the prop image, pivot in fractions of the branch image
            'left': box[0] / W, 'top': box[1] / H, 'width': (box[2] - box[0]) / W, 'height': (box[3] - box[1]) / H,
            'pivotX': (px - box[0]) / (box[2] - box[0]), 'pivotY': (py - box[1]) / (box[3] - box[1]),
            'swing': b['swing'], 'period': b['period'],
        }
    base = big.copy()
    base.putalpha(ImageChops.multiply(alpha, ImageChops.invert(base_cut)))
    save(base, f'{prop}-base', one)
    out[prop] = {'base': {'file': f'props/{prop}-base.webp', 'file2x': f'props/{prop}-base@2x.webp'}, 'branches': tips}
    print(prop, len(tips), 'branches')

(ROOT / 'assets-build' / 'prop-branches.json').write_text(json.dumps(out, indent=1), encoding='utf-8')
print('ok')
