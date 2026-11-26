"""Render ride frames at each stop (same math as site/src/world + RoadStage/geometry) for mockups.
usage: python frames.py <assets-build dir> <out dir> <vw> <vh>
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw

A = Path(sys.argv[1]); OUT = Path(sys.argv[2]); VW = int(sys.argv[3]); VH = int(sys.argv[4])
OUT.mkdir(parents=True, exist_ok=True)
L = json.loads((A / 'layout.json').read_text(encoding='utf-8'))
WW, WH = L['world']['width'], L['world']['height']
STOPS = {'01-hero': 420, '02-tunnel-entry': 1700, '03-tunnel-inside': 3300, '04-tunnel-exit': 4350, '05-skills': 6200, '06-valley': 7400, '07-forest': 8700, '08-dusk': 9900, '09-contact': 11250}
NIGHT = {'08-dusk', '09-contact'}
TUNNEL = {'03-tunnel-inside'}
OVERRIDES = {'thank-you-sign-blank': {'x': 11779}}
s = min(1.05, max(0.68, VH / 950))
t = L['truck']; body = t['parts']['truck-body']
cache = {}

def img(p):
    f = p.get('file2x') or p['file']
    if f not in cache:
        cache[f] = Image.open(A / f).convert('RGBA')
    return cache[f]

def camera(stop, tx):
    base = min(max(tx - 0.25 * VW / s, 0), WW - VW / s)
    if stop == '09-contact':
        need = min(WW - VW / s, 12210 + 40 - VW / s)
        base += max(0, need - base)
    return base

KIT = {'sunset': ['cbb8e8','dec0e7','efbbd2','f7c5ba','ffe3bc'],
       'twilight': ['7773ae','9c8bc8','c4a1d2','e3acc1','f4c5b1'],
       'night': ['202039','2d2d50','403c64','57506f','766481'],
       'skills': [('b5a0d9',0),('d2afe8',.33),('edbed7',.68),('ffd3ae',1)]}
SKYOF = {'01-hero':'sunset','02-tunnel-entry':'sunset','03-tunnel-inside':'sunset','04-tunnel-exit':'sunset','05-skills':'skills','06-valley':'twilight','07-forest':'twilight','08-dusk':'night','09-contact':'night'}
def sky(stop):
    raw = KIT[SKYOF[stop]]
    if isinstance(raw[0], str): raw = [(h, i / (len(raw) - 1)) for i, h in enumerate(raw)]
    stops = [(tuple(int(h[i:i+2],16) for i in (0,2,4)), q) for h, q in raw]
    g = Image.new('RGBA', (1, VH))
    for y in range(VH):
        t = y / (VH - 1); j = max(i for i in range(len(stops) - 1) if stops[i][1] <= t) if t < 1 else len(stops) - 2
        (a, qa), (b, qb) = stops[j], stops[j+1]; f = (t - qa) / (qb - qa)
        g.putpixel((0, y), tuple(int(a[i] + (b[i] - a[i]) * f) for i in range(3)) + (255,))
    return g.resize((VW, VH))

def paste(frame, p, wx, wy, cam, alpha=1.0):
    x = (wx - cam) * s; y = VH - (WH - wy) * s
    w = max(1, round(p['w'] * s)); h = max(1, round(p['h'] * s))
    if x > VW or x + w < 0 or alpha <= 0:
        return
    im = img(p).resize((w, h), Image.LANCZOS)
    if alpha < 1:
        a = im.getchannel('A').point(lambda v: int(v * alpha)); im.putalpha(a)
    frame.alpha_composite(im, (round(x), round(y))) if x >= 0 and y >= 0 else frame.paste(im, (round(x), round(y)), im)

for stop, tx in STOPS.items():
    cam = camera(stop, tx)
    frame = sky(stop)
    for i, tile in enumerate(L['panorama']):
        paste(frame, {**tile, 'w': tile['w'] + (1 if i < 7 else 0)}, tile['x'], tile['y'], cam)
    layers = [{**l, **OVERRIDES.get(l['id'], {})} for l in L['layers'] if l['visible']]
    for l in sorted([l for l in layers if l['plane'] == 'behind-truck'], key=lambda l: l['z']):
        a = 0.0 if (l['id'] == 'tunnel-hill-cover' and stop in TUNNEL) else 1.0
        paste(frame, l, l['x'], l['y'], cam, a)
    ox = tx - body['x']; oy = t['anchor']['y']
    for part in t['order']:
        if part == 'driver': ps = [t['driver']['idle']]
        elif part == 'cat': ps = [t['cat']['sleeping' if stop == '09-contact' else 'idle']]
        elif part == 'cargo': ps = [b['closed'] for _, b in sorted(t['cargo'].items(), key=lambda kv: kv[1]['z'])]
        else: ps = [t['parts'][part]]
        for p in ps:
            paste(frame, p, ox + p['x'], oy + p['y'], cam)
    for l in sorted([l for l in layers if l['plane'] == 'front-of-truck'], key=lambda l: l['z']):
        paste(frame, l, l['x'], l['y'], cam)
    frame.convert('RGB').save(OUT / f'{stop}-{VW}x{VH}.jpg', quality=88)
    print(stop, 'cam', round(cam), 'truck screen x', round((tx - cam) * s), '..', round((tx + body['w'] - cam) * s),
          'truck top y', round(VH - (WH - (oy + body['y'])) * s), 'world top y', round(VH - WH * s))
