/** Poster centres (world x), strictly between the painted tunnel lamps. */
export const GALLERY_SLOTS = [3190.7, 3461.3, 3737.5] as const;

/** Poster geometry in world px (mockup-gallery.html). */
export const POSTER = { top: 604, w: 121, h: 166, plateGap: 5, plateH: 26.35 } as const;

const TRUCK_LEN = 484;

/** The poster the truck is approaching: lit from 330 px ahead of the nose until the nose is 40 px past it. */
export const litPoster = (truckX: number): -1 | 0 | 1 | 2 => {
  const nose = truckX + TRUCK_LEN;
  const next = GALLERY_SLOTS.findIndex((x) => x - nose >= -40);
  return next >= 0 && GALLERY_SLOTS[next] - nose < 330 ? (next as 0 | 1 | 2) : -1;
};
