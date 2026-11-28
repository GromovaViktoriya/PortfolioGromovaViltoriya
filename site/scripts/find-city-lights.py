"""Find the painted city lights of Almaty on the night panorama and save their positions for the twinkle layer.

usage: python -I site/scripts/find-city-lights.py assets-build
in:  assets-build/layout.json, the 2x panorama tile that holds the city (CITY_LIGHTS in site/src/world/landmarks.ts)
out: assets-build/world/city-lights.json — {"lights": [{"x", "y", "r"}]} in world px

A light is a warm local brightness peak clearly above its surroundings.
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageFilter

A = Path(sys.argv[1])
CITY = {'x0': 11750, 'x1': 12210, 'y0': 650, 'y1': 690}  # same as landmarks.ts
PAD = 20

L = json.loads((A / 'layout.json').read_text(encoding='utf-8'))
tile = next(t for t in L['panorama'] if t['x'] <= CITY['x0'] and t['x'] + t['w'] >= CITY['x1'])
im = Image.open(A / tile['file2x']).convert('RGB')
k = im.width / tile['w']
box = (
    round((CITY['x0'] - PAD - tile['x']) * k), round((CITY['y0'] - PAD) * k),
    round((CITY['x1'] + PAD - tile['x']) * k), round((CITY['y1'] + PAD) * k),
)
crop = im.crop(box)
lum = crop.convert('L')
around = lum.filter(ImageFilter.BoxBlur(6))
W, H = crop.size
px, lp, ap = crop.load(), lum.load(), around.load()

peak = lum.filter(ImageFilter.MaxFilter(5)).load()

# a light = a warm pixel that is the brightest in its 5x5 neighbourhood and clearly above its surroundings
# (the lights touch each other in the dense middle of the city, so blobs would merge into bands)
lights = []
taken: list[tuple[int, int]] = []
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]
        if lp[x, y] != peak[x, y] or not (r > 140 and r >= g and r - b > 20 and lp[x, y] > ap[x, y] + 20):
            continue
        if any(abs(x - tx) < 4 and abs(y - ty) < 4 for tx, ty in taken):
            continue
        taken.append((x, y))
        lights.append({
            'x': round(tile['x'] + (box[0] + x) / k, 1),
            'y': round((box[1] + y) / k, 1),
            'r': round(min(2.5, 1 + (lp[x, y] - ap[x, y]) / 60), 1),
        })

lights.sort(key=lambda l: l['x'])
out = A / 'world' / 'city-lights.json'
out.write_text(json.dumps({'lights': lights}, indent=1), encoding='utf-8')
print(len(lights), 'lights ->', out)
