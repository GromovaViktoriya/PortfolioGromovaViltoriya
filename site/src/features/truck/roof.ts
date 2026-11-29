/**
 * The cab roof in truck-local world px, measured on the truck-body art: its top edge (the outline) from the back
 * of the cab (`back`) slopes gently down toward the windscreen; `front` is the last bit a paw can grip.
 */
const PROFILE: Array<[x: number, top: number]> = [[334, 18.3], [360, 18.3], [380, 18.8], [400, 19.8], [420, 21.8], [428, 22.8], [440, 27.3]];
export const ROOF = { back: 334, front: 440 } as const;

/** Top of the roof outline at truck-local x. */
export const roofTopAt = (x: number): number => {
  for (let i = 1; i < PROFILE.length; i++) {
    const [x1, y1] = PROFILE[i];
    const [x0, y0] = PROFILE[i - 1];
    if (x <= x1) return y0 + ((Math.max(x, x0) - x0) / (x1 - x0)) * (y1 - y0);
  }
  return PROFILE[PROFILE.length - 1][1];
};

/**
 * Offsets that move the cat host from its seat on the boxes (where layout.json places the cat frames) onto the
 * roof, one per kind of pose. Fitted on the art so the paws (or the belly) press into the roof outline — never
 * hovering above it (see roof.test.ts).
 */
/** sitting (and the head turns, yawns, the landing) */
export const ROOF_SEAT = { dx: 185, dy: -82.46 } as const;

/**
 * Holding on while riding: the front paws near the front of the roof, turned clockwise a little (about the hind
 * paws, `pivot` in the frame's own truck-local px) so the hind and the front paws both rest on the sloping roof.
 */
export const ROOF_HOLD = { dx: 169, dy: -83.1, rotate: 2.9, pivot: { x: 185, y: 105.9 } } as const;
/** where the holding pose's paws touch down (frame-local truck px): hind and front */
export const HOLD_PAWS = { hind: { x: 185, y: 105.9 }, front: { x: 248, y: 105.9 } } as const;

/** curling up and sleeping in the finale */
export const ROOF_LYING = { dx: 185, dy: -82.12 } as const;

/** Dust puff behind the rear wheel (truck-local world px): bottom on the road, right edge at the wheel. */
export const DUST_BOX = { x: -40, y: 196, w: 190, h: 74 } as const;
