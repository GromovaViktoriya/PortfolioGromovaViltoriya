/**
 * Truck-local offsets (world px) that move the cat from its seat on the boxes to the cab roof.
 * The cat frames are placed for the boxes in layout.json; the cat host is translated by these.
 */
export const ROOF_SEAT = { dx: 205, dy: -76 } as const;

/** Lying frames on the roof: same idea, tuned separately because their pivot differs from the sitting pose. */
export const ROOF_LYING = { dx: 205, dy: -76 } as const;

/** Dust puff behind the rear wheel (truck-local world px): bottom on the road, right edge at the wheel. */
export const DUST_BOX = { x: -40, y: 196, w: 190, h: 74 } as const;
