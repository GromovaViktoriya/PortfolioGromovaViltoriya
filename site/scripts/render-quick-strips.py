"""Render the Quick view illustration strips from the world layout (same math as the ride).

usage: python site/scripts/render-quick-strips.py assets-build assets-build/quick

Each strip is the lower band of a ride frame at the ride's own scale (s for a 900px-tall window), 1920px wide:
the 1440px frame of that stop plus 240px of world on each side, so wide screens show more world instead of
upscaling. The sky is left transparent: the page paints it as a CSS gradient behind the strip (no seams).
Rendered at 2x (3840px) for sharp screens. strips.json records each strip's camera for the page overlays.
Each strip also gets 1920px and 2560px copies (<name>-1x.webp, <name>-2560.webp) for phones. The tunnel also gets gallery-bare.webp: the same crop without the truck, for phones (only its edge fits there).
"""
import json
import time
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

A = Path(sys.argv[1])
OUT = Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
VW, VH = 1440, 900  # the ride frame the stops are composed for
FW = 1920  # strip width: the frame plus 240px each side
R = 2  # render scale
L = json.loads((A / 'layout.json').read_text(encoding='utf-8'))
WW, WH = L['world']['width'], L['world']['height']
OVERRIDES = {'thank-you-sign-blank': {'x': 11779}, 'tunnel-hill-cover': {'plane': 'front-of-truck'}}  # same as site/src/world/layout.ts
s = min(1.05, max(0.68, VH / 950))
t = L['truck']
# the later poses (scripts/build-character-frames.py) and the cat's measured nudges, as site/src/world/layout.ts
EXTRA = json.loads((A / 'character-frames.json').read_text(encoding='utf-8'))
for who in ('cat', 'driver'):
    t[who] = {**t[who], **EXTRA[who]}
CAT_FIX = {'blink': (-1, 0), 'ear-move': (-1, 0), 'tail-twist': (-0.75, 0), 'yawn-start': (-1.25, 0), 'yawn-full': (-1.25, -1),
           'turn': (-1.75, -1), 'turn-more': (-1, -1), 'turn-front': (-1.5, -1), 'look-front-closed-eyes': (-1.5, -1),
           'look-up': (0, -0.5), 'look-back': (0, -0.5), 'look-down': (0, -0.5)}
t['cat'] = {k: ({**v, 'x': v['x'] + CAT_FIX[k][0], 'y': v['y'] + CAT_FIX[k][1]} if k in CAT_FIX else v) for k, v in t['cat'].items()}
# who looks where in each strip: at the start both turn to the viewer; at skills the cat looks up at the cards above
# the strip; at the finale Viktoriya waves to the viewer, smiling (the cat sleeps)
POSES = {'hero': {'driver': 'turn', 'cat': 'turn-front'}, 'skills': {'cat': 'look-up'}, 'contact': {'driver': 'wave-right', 'cat': 'sleeping'}}
body = t['parts']['truck-body']
TOP = {'hero': 220}  # frame y where the hero strip starts (keeps the whole tree)
SKY = 24  # other strips start this far above their highest painted pixel: nothing is cut, little empty sky
GALLERY_CENTRE = (3190.7 + 3737.5) / 2  # posters centred; the truck comes in from the left

# (name, truckX, night); truckX None = no truck (same camera and crop as the strip it copies)
SHOTS = [('hero', 420, False), ('gallery', 2560, False), ('gallery-bare', None, False), ('skills', 6200, False), ('contact', 11250, True)]
cache = {}


def img(p):
    f = p.get('file2x') or p['file']
    if f not in cache:
        cache[f] = Image.open(A / f).convert('RGBA')
    return cache[f]


def frame_camera(name, tx):
    """World x at the 1440 frame's left edge, as in the ride (geometry.ts)."""
    if name == 'gallery':
        return GALLERY_CENTRE - VW / 2 / s
    base = min(max(tx - 0.25 * VW / s, 0), WW - VW / s)
    if name == 'contact':
        need = min(WW - VW / s, 12210 + 40 - VW / s)
        base += max(0, need - base)
    return base


def night(im):
    """Same tint as nightFilter(1) in site/src/world/sky.ts: brightness .66, saturation .7."""
    a = im.getchannel('A')
    out = ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(0.66)).enhance(0.7)
    out.putalpha(a)
    return out


def paste(frame, p, wx, wy, cam, alpha=1.0, tint=False):
    x = (wx - cam) * s * R
    y = (VH - (WH - wy) * s) * R
    w, h = max(1, round(p['w'] * s * R)), max(1, round(p['h'] * s * R))
    if x > FW * R or x + w < 0 or alpha <= 0:
        return
    im = img(p).resize((w, h), Image.LANCZOS)
    if tint:
        im = night(im)
    if alpha < 1:
        im.putalpha(im.getchannel('A').point(lambda v: int(v * alpha)))
    layer = Image.new('RGBA', frame.size, (0, 0, 0, 0))
    layer.paste(im, (round(x), round(y)))
    frame.alpha_composite(layer)


# version: the page adds ?v= to the image URLs, so a re-render is never hidden by the browser cache
meta = {'s': s, 'width': FW, 'version': int(time.time()), 'strips': {}}
for shot, tx, is_night in SHOTS:
    name = shot.removesuffix('-bare')
    cam = frame_camera(name, tx if tx is not None else meta['strips'][name]['truckX']) - (FW - VW) / 2 / s
    cam = max(0, min(cam, WW - FW / s))  # never past the world's ends
    frame = Image.new('RGBA', (FW * R, VH * R), (0, 0, 0, 0))
    for i, tile in enumerate(L['panorama']):
        paste(frame, {**tile, 'w': tile['w'] + (1 if i < 7 else 0)}, tile['x'], tile['y'], cam)
    layers = [{**l, **OVERRIDES.get(l['id'], {})} for l in L['layers'] if l['visible']]
    for l in sorted([l for l in layers if l['plane'] == 'behind-truck'], key=lambda l: l['z']):
        paste(frame, l, l['x'], l['y'], cam)
    ox, oy = (tx or 0) - body['x'], t['anchor']['y']
    for part in (t['order'] if tx is not None else []):
        if part in ('driver', 'cat'):
            ps = [t[part][POSES.get(name, {}).get(part, 'idle')]]
        elif part == 'cargo':
            ps = [b['closed'] for _, b in sorted(t['cargo'].items(), key=lambda kv: kv[1]['z'])]
        else:
            ps = [t['parts'][part]]
        for p in ps:
            paste(frame, p, ox + p['x'], oy + p['y'], cam, tint=is_night)
    for l in sorted([l for l in layers if l['plane'] == 'front-of-truck'], key=lambda l: l['z']):
        # the hill over the tunnel is open in the gallery strip, as in the ride once the truck is inside
        paste(frame, l, l['x'], l['y'], cam, 0.0 if (name == 'gallery' and l['id'] == 'tunnel-hill-cover') else 1.0)
    if shot != name:
        top = meta['strips'][name]['top']
    elif name in TOP:
        top = TOP[name]
    else:
        rows = [y for y in range(0, VH * R, 2) if frame.crop((0, y, FW * R, y + 1)).getchannel('A').getextrema()[1] > 20]
        top = max(0, rows[0] // R - SKY)
    strip = frame.crop((0, top * R, FW * R, VH * R))
    strip.save(OUT / f'{shot}.webp', 'WEBP', quality=82, alpha_quality=90, method=6)
    # phones show about half the strip's width: a 1920px copy is sharp there at a third of the weight
    # (the tunnel's phone copy is the truck-free one)
    if shot != 'gallery':
        strip.resize((FW, VH - top), Image.LANCZOS).save(OUT / f'{shot}-1x.webp', 'WEBP', quality=80, alpha_quality=85, method=6)
        # 3x phone screens need ~2200px: a 2560px copy keeps the faces and box labels crisp there
        strip.resize((2560, round((VH - top) * 2560 / FW)), Image.LANCZOS).save(OUT / f'{shot}-2560.webp', 'WEBP', quality=80, alpha_quality=85, method=6)
    if shot == name:
        meta['strips'][name] = {'cameraX': cam, 'top': top, 'height': VH - top, 'truckX': tx}
    print(shot, 'ok', round(cam, 1))

(OUT / 'strips.json').write_text(json.dumps(meta, indent=2), encoding='utf-8')
