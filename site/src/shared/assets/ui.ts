/** URL of a Stage B UI asset synced from assets-build/ui (see site/scripts/build-ui-assets.py). */
export const uiUrl = (path: string): string => `/assets/ui/${path}`;

const each = <K extends string>(keys: readonly K[], path: (k: K) => string) =>
  Object.fromEntries(keys.map((k) => [k, uiUrl(path(k))])) as Record<K, string>;

export const ui = {
  sticker: {
    starGoldLarge: uiUrl('stickers/star-gold-large.webp'),
    starGoldSmall: uiUrl('stickers/star-gold-small.webp'),
    starLavender: uiUrl('stickers/star-lavender.webp'),
    starCream: uiUrl('stickers/star-cream.webp'),
    heartPink: uiUrl('stickers/heart-pink.webp'),
    cursorCream: uiUrl('stickers/cursor-cream.webp'),
  },
  scrollbar: { truck: uiUrl('scrollbar/truck.webp') },
  brand: { catDark: uiUrl('brand/cat-dark-logo.webp'), catLight: uiUrl('brand/cat-light-logo.webp') },
  about: { tape: uiUrl('about/tape.webp'), paper: uiUrl('about/paper.webp'), portrait: uiUrl('about/portrait.webp') },
  skills: each(['laptop', 'database', 'palette', 'bulb'] as const, (k) => `skills/${k}.webp`),
  gallery: {
    poster: each(['ritm', 'tmdb', 'catch'] as const, (k) => `gallery/poster-${k}.webp`),
    plate: each(['ritm', 'tmdb', 'catch'] as const, (k) => `gallery/plate-${k}.webp`),
    frame: uiUrl('gallery/frame.webp'),
  },
  projects: {
    mock: each(['laptop', 'phone', 'phone-front', 'film'] as const, (k) => `projects/mock-${k}.webp`),
    shot: each(
      ['ritm1', 'ritm2', 'ritm3', 'tmdb1', 'tmdb2', 'tmdb3', 'tmdb4', 'tmdb5', 'catch1'] as const,
      (k) => `projects/shot-${k}.webp`,
    ),
    decor: each(['ritm', 'tmdb', 'catch'] as const, (k) => `projects/decor-${k}.webp`),
    scene: each(['sun', 'mountains', 'foreground', 'cloud1', 'cloud2', 'cloud3'] as const, (k) => `projects/${k}.webp`),
    catch: each(['boy', 'girl', 'dust', 'lines', 'flag', 'google'] as const, (k) => `projects/catch-${k}.webp`),
  },
  /** Quick view illustration strips (site/scripts/render-quick-strips.py → assets-build/quick). */
  quick: {
    hero: '/assets/quick/hero.webp',
    gallery: '/assets/quick/gallery.webp',
    /** the tunnel without the truck: phones show only the posters, where just the truck's edge would fit */
    galleryBare: '/assets/quick/gallery-bare.webp',
    skills: '/assets/quick/skills.webp',
    contact: '/assets/quick/contact.webp',
  },
} as const;
