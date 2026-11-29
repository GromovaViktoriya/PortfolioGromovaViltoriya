import type { Actor } from './idle';

/** A pose and the directions it covers: angles in degrees, 0 = ahead (right), 90 = up, ±180 = back (left). */
type Sector = [frame: string, from: number, to: number];

/**
 * Following the cursor uses only the rest pose (looking ahead) and the three look poses — the same for
 * Viktoriya and the cat; no turning to the viewer.
 */
const SECTORS: Sector[] = [
  ['idle', -45, 45],
  ['look-up', 45, 135],
  ['look-back', 135, 225],
  ['look-down', 225, 315],
];

/** A pose holds this many degrees past its sector, so the head doesn't flicker on a border. */
const MARGIN = 8;

const inSector = (deg: number, [, from, to]: Sector, pad = 0): boolean => {
  const a = (((deg - (from - pad)) % 360) + 360) % 360;
  return a < to - from + 2 * pad;
};

/**
 * The pose that looks toward the cursor: `dx`, `dy` = cursor minus head in screen px (y down). `current` is the
 * pose shown now; it is kept while the cursor stays within a few degrees of its sector.
 */
export const gazeFrame = (_actor: Actor, dx: number, dy: number, current: string | null): string => {
  const deg = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const held = SECTORS.find((s) => s[0] === current);
  if (held && inSector(deg, held, MARGIN)) return held[0];
  return (SECTORS.find((s) => inSector(deg, s)) ?? SECTORS[0])[0];
};
