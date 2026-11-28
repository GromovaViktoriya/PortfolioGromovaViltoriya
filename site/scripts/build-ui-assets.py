"""Convert the approved Stage B UI assets into assets-build/ui/ as WebP.

usage: python site/scripts/build-ui-assets.py
PNG -> lossless WebP (pixel art and stickers stay crisp), JPG -> WebP q86.
Sources: the mockup folder (trimmed/cropped versions approved in mockup v2) and the sticker pack.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
M = ROOT / '.superpowers/brainstorm/854-1795684924/content'
S = ROOT / 'design/references/assets/stickers'
OUT = ROOT / 'assets-build/ui'

MAP = {
    # stickers
    'stickers/star-gold-large.webp': S / 'star-gold-large.png',
    'stickers/star-gold-small.webp': S / 'star-gold-small.png',
    'stickers/star-lavender.webp': S / 'star-lavender.png',
    'stickers/star-cream.webp': S / 'star-cream.png',
    'stickers/heart-pink.webp': S / 'heart-pink.png',
    'stickers/cursor-cream.webp': S / 'cursor-cream.png',
    # brand
    'brand/cat-dark.webp': M / 'kit-cat-dark.png',
    'brand/cat-light.webp': M / 'kit-cat-light.png',
    # about
    'about/tape.webp': M / 'kit-tape2.png',
    'about/paper.webp': M / 'kit-paper.png',
    # skills
    **{f'skills/{n}.webp': M / f'kit-skills-{n}.png' for n in ('laptop', 'database', 'palette', 'bulb')},
    # gallery
    **{f'gallery/poster-{i}.webp': M / f'poster-{i}.jpg' for i in ('ritm', 'tmdb', 'catch')},
    **{f'gallery/plate-{i}.webp': M / f'plate-{i}.png' for i in ('ritm', 'tmdb', 'catch')},
    'gallery/frame.webp': M / 'frame-poster.png',
    # project presentations
    'projects/mock-laptop.webp': M / 'mock-laptop.png',
    'projects/mock-phone.webp': M / 'mock-phone.png',
    'projects/mock-film.webp': M / 'film.png',
    **{f'projects/shot-ritm{n}.webp': M / f'shot-ritm-{n}.jpg' for n in (1, 2, 3)},
    **{f'projects/shot-tmdb{n}.webp': M / f'shot-tmdb-{n}.jpg' for n in (1, 2, 3, 4, 5)},
    'projects/shot-catch1.webp': M / 'shot-catch-1.jpg',
    'projects/decor-ritm.webp': M / 'sport.png',
    'projects/decor-tmdb.webp': M / 'popcorn.png',
    'projects/decor-catch.webp': M / 'console.png',
    'projects/sun.webp': M / 'kit-pr-sun.png',
    'projects/mountains.webp': M / 'kit-pr-mountains.png',
    'projects/foreground.webp': M / 'kit-pr-foreground.png',
    'projects/cloud1.webp': M / 'kit-pr-cloud1.png',
    'projects/cloud2.webp': M / 'kit-pr-cloud2.png',
    'projects/cloud3.webp': M / 'kit-pr-cloud4.png',
    **{f'projects/catch-{n}.webp': M / f'kit-ct-{n}.png' for n in ('boy', 'girl', 'dust', 'lines', 'flag', 'google')},
}

for dest, src in MAP.items():
    out = OUT / dest
    out.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(src)
    if src.suffix.lower() == '.png':
        im.convert('RGBA').save(out, 'WEBP', lossless=True, method=6)
        # painted (non pixel-art) images compress badly losslessly: fall back to q88 with alpha
        if out.stat().st_size > 150 * 1024:
            im.convert('RGBA').save(out, 'WEBP', quality=88, alpha_quality=95, method=6)
    else:
        im.convert('RGB').save(out, 'WEBP', quality=86, method=6)
    print(f'{src.name} -> {dest} ({out.stat().st_size // 1024} KB)')

# the About portrait (design/портрет Виктории.png, 1122×1402): cropped to the polaroid's 1:1.02 window with the
# face in the upper third, 2x of its largest size on screen
# design/ stays local: on a fresh clone the committed portrait.webp is kept as is
PH_SRC = ROOT / 'design/портрет Виктории.png'
if PH_SRC.exists():
    PH = Image.open(PH_SRC).convert('RGB')
    ph_h = round(PH.width * 1.02)
    PH = PH.crop((0, 30, PH.width, 30 + ph_h)).resize((520, round(520 * 1.02)), Image.LANCZOS)
    (OUT / 'about').mkdir(parents=True, exist_ok=True)
    PH.save(OUT / 'about/portrait.webp', 'WEBP', quality=86, method=6)

# the journey scrollbar's truck (design/journey-scrollbar-kit): 96px wide, 2x of its 40px hover size
SB = ROOT / 'design/journey-scrollbar-kit/assets/scrollbar-truck.png'
sb = Image.open(SB).convert('RGBA')
sb = sb.resize((96, round(sb.height * 96 / sb.width)), Image.LANCZOS)
(OUT / 'scrollbar').mkdir(parents=True, exist_ok=True)
sb.save(OUT / 'scrollbar/truck.webp', 'WEBP', quality=90, alpha_quality=95, method=6)
