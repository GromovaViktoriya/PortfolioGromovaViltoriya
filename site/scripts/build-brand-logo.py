"""The header's cat logo at the size it shows: the brand cats are 1254 px art, the logo is drawn 38 px wide.

usage: python -I site/scripts/build-brand-logo.py
in:  assets-build/ui/brand/cat-dark.webp, cat-light.webp
out: assets-build/ui/brand/cat-dark-logo.webp, cat-light-logo.webp (114 px: sharp up to 3x screens)

Decoding the full-size art for a 38 px logo cost the page ~1.5 Mpx per cat while it loads (the boot spinner felt it).
"""
from pathlib import Path
from PIL import Image

BRAND = Path(__file__).resolve().parents[2] / 'assets-build/ui/brand'
SIZE = 114

for name in ('cat-dark', 'cat-light'):
    im = Image.open(BRAND / f'{name}.webp').convert('RGBA')
    im.resize((SIZE, round(im.height * SIZE / im.width)), Image.LANCZOS).save(BRAND / f'{name}-logo.webp', 'WEBP', quality=92, alpha_quality=100, method=6)
    print(name, im.size, '->', SIZE)
