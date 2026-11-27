"""Render the Quick view illustration strips from the world layout (same math as the ride).

usage: python site/scripts/render-quick-strips.py assets-build assets-build/quick
Writes 2x WebP crops of a 1440x900 ride frame (rendered at 2880x1800 for sharp wide screens) at four points of the
route, each under its own sky: from y 430 (keeps the mountain peaks), the hero from y 220 (the whole apple tree).
Ported from docs/superpowers/specs/2026-11-26-stage-b/mockup-frames-renderer.py.
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance

A = Path(sys.argv[1])
OUT = Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
VW, VH = 1440, 900
L = json.loads((A / 'layout.json').read_text(encoding='utf-8'))
WW, WH = L['world']['width'], L['world']['height']
STRIP_TOP = {'hero': 220}  # default 430; site/src/widgets/QuickView/strips.ts uses the same frames
R = 2  # render scale: output is 2x the 1440x900 frame
OVERRIDES = {'thank-you-sign-blank': {'x': 11779}}  # same as site/src/world/layout.ts
s = min(1.05, max(0.68, VH / 950))
t = L['truck']
body = t['parts']['truck-body']

# (name, truckX, sky, hide hill cover, night cat); in the gallery shot the posters are centred and the truck
# drives in from the left without covering them (strips.ts uses the same camera)
GALLERY_CAM_CENTRE = (3190.7 + 3737.5) / 2
SHOTS = [('hero', 420, 'sunset', False, False), ('gallery', 2560, 'sunset', True, False),
         ('skills', 6200, 'skills', False, False), ('contact', 11250, 'night', False, True)]
SKIES = {  # site/src/world/sky.ts
    'sunset': ['#cbb8e8', '#dec0e7', '#efbbd2', '#f7c5ba', '#ffe3bc'],
    'skills': ['#b5a0d9', '#cbabe4', '#dfb6e0', '#f1c3ce', '#ffd3ae'],
    'night': ['#202039', '#2d2d50', '#403c64', '#57506f', '#766481'],
}
cache = {}


def img(p):
    f = p.get('file2x') or p['file']
    if f not in cache:
        cache[f] = Image.open(A / f).convert('RGBA')
    return cache[f]


def camera(name, tx):
    if name == 'gallery':
        return GALLERY_CAM_CENTRE - VW / 2 / s
    base = min(max(tx - 0.25 * VW / s, 0), WW - VW / s)
    if name == 'contact':
        need = min(WW - VW / s, 12210 + 40 - VW / s)
        base += max(0, need - base)
    return base


def sky(key):
    stops = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in SKIES[key]]
    g = Image.new('RGBA', (1, VH * R))
    for y in range(VH * R):
        f = y / (VH * R - 1) * 4
        j = min(3, int(f))
        a, b = stops[j], stops[j + 1]
        k = f - j
        g.putpixel((0, y), tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3)) + (255,))
    return g.resize((VW * R, VH * R))


def night(im):
    """Same tint as nightFilter(1) in site/src/world/sky.ts: brightness .66, saturation .7."""
    a = im.getchannel('A')
    out = ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(0.66)).enhance(0.7)
    out.putalpha(a)
    return out


def dusk_mask(w, h):
    v = Image.linear_gradient('L').resize((1, h))  # 0 at top → 255 at bottom
    v = v.point(lambda y: max(0, min(255, int((y / 255 - 0.5) / 0.14 * 255)))).resize((w, h))
    fade = max(1, round(220 * s))
    hz = Image.linear_gradient('L').rotate(-90, expand=True).resize((fade, 1)).resize((fade, h))  # 255 at left → 0 at the tile's right edge
    full = Image.new('L', (w, h), 255)
    full.paste(hz, (w - fade, 0))
    return ImageChops.multiply(v, full)


def paste(frame, p, wx, wy, cam, alpha=1.0, tint=False, soft_tint=False):
    x = (wx - cam) * s * R
    y = (VH - (WH - wy) * s) * R
    w, h = max(1, round(p['w'] * s * R)), max(1, round(p['h'] * s * R))
    if x > VW * R or x + w < 0 or alpha <= 0:
        return
    im = img(p).resize((w, h), Image.LANCZOS)
    if tint:
        im = night(im)
    if soft_tint:
        im = Image.composite(night(im), im, dusk_mask(*im.size))
    if alpha < 1:
        im.putalpha(im.getchannel('A').point(lambda v: int(v * alpha)))
    frame.paste(im, (round(x), round(y)), im)


for name, tx, sky_key, no_hill, night_cat in SHOTS:
    cam = camera(name, tx)
    frame = sky(sky_key)
    for i, tile in enumerate(L['panorama']):
        paste(frame, {**tile, 'w': tile['w'] + (1 if i < 7 else 0)}, tile['x'], tile['y'], cam)
    layers = [{**l, **OVERRIDES.get(l['id'], {})} for l in L['layers'] if l['visible']]
    for l in sorted([l for l in layers if l['plane'] == 'behind-truck'], key=lambda l: l['z']):
        paste(frame, l, l['x'], l['y'], cam, 0.0 if (no_hill and l['id'] == 'tunnel-hill-cover') else 1.0)
    ox, oy = tx - body['x'], t['anchor']['y']
    for part in t['order']:
        if part == 'driver':
            ps = [t['driver']['idle']]
        elif part == 'cat':
            ps = [t['cat']['sleeping' if night_cat else 'idle']]
        elif part == 'cargo':
            ps = [b['closed'] for _, b in sorted(t['cargo'].items(), key=lambda kv: kv[1]['z'])]
        else:
            ps = [t['parts'][part]]
        for p in ps:
            paste(frame, p, ox + p['x'], oy + p['y'], cam, tint=night_cat)
    for l in sorted([l for l in layers if l['plane'] == 'front-of-truck'], key=lambda l: l['z']):
        paste(frame, l, l['x'], l['y'], cam)
    top = STRIP_TOP.get(name, 430)
    frame.crop((0, top * R, VW * R, VH * R)).convert('RGB').save(OUT / f'{name}.webp', 'WEBP', quality=80, method=6)
    print(name, 'ok')
