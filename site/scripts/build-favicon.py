"""Browser tab icons from the brand cat: a lavender cat with a thin ink outline, readable on light and dark tabs.

usage: python site/scripts/build-favicon.py
in:  assets-build/ui/brand/cat-dark.webp (pixel art, transparent background)
out: assets-build/ui/brand/favicon-64.png (tab icon), assets-build/ui/brand/apple-touch-icon.png (180px, ink tile)
"""
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
BRAND = ROOT / 'assets-build/ui/brand'
LAVENDER = (197, 170, 235)  # --lavender
INK = (37, 29, 54)  # --ink

cat = Image.open(BRAND / 'cat-dark.webp').convert('RGBA')
cat = cat.crop(cat.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())


def icon(size: int, pad: float, tile: tuple[int, int, int] | None) -> Image.Image:
    inner = round(size * (1 - 2 * pad))
    k = inner / max(cat.size)
    small = cat.resize((max(1, round(cat.width * k)), max(1, round(cat.height * k))), Image.NEAREST)
    alpha = small.getchannel('A').point(lambda v: 255 if v > 100 else 0)
    fill = Image.new('RGBA', small.size, LAVENDER + (255,))
    fill.putalpha(alpha)
    out = Image.new('RGBA', (size, size), (tile + (255,)) if tile else (0, 0, 0, 0))
    x, y = (size - small.width) // 2, (size - small.height) // 2
    if tile is None:
        # outline: the cat's shape grown by ~1/32 of the icon, in ink, under the lavender fill
        grow = Image.new('L', (size, size), 0)
        grow.paste(alpha, (x, y))
        grow = grow.filter(ImageFilter.MaxFilter(max(3, (size // 32) * 2 + 1)))
        ink = Image.new('RGBA', (size, size), INK + (255,))
        ink.putalpha(grow)
        out.alpha_composite(ink)
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    layer.paste(fill, (x, y))
    out.alpha_composite(layer)
    return out


icon(64, 0.06, None).save(BRAND / 'favicon-64.png', optimize=True)
icon(180, 0.16, INK).save(BRAND / 'apple-touch-icon.png', optimize=True)
print('ok')
