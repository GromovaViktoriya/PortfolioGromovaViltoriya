/**
 * The cab roof in truck-local world px, measured on the truck-body art: flat from `back` to `flatEnd` at height
 * `top`, then it slopes down to the windscreen; `front` is the last bit a paw can grip.
 */
export const ROOF = { top: 19.5, back: 334, flatEnd: 428, front: 440 } as const;

/**
 * Offsets that move the cat host from its seat on the boxes (where layout.json places the cat frames) onto the
 * roof, one per kind of pose, so the paws or the belly rest on the roof line (see roof.test.ts).
 */
/** sitting (and the head turns, yawns, the landing): paws on the flat, clear of the windscreen slope */
export const ROOF_SEAT = { dx: 185, dy: -86.3 } as const;

/** holding on while riding: front paws grip the front edge, the tail hangs over the back */
export const ROOF_HOLD = { dx: 167, dy: -87.3 } as const;

/** curling up and sleeping in the finale */
export const ROOF_LYING = { dx: 190, dy: -87.2 } as const;

/** Dust puff behind the rear wheel (truck-local world px): bottom on the road, right edge at the wheel. */
export const DUST_BOX = { x: -40, y: 196, w: 190, h: 74 } as const;
