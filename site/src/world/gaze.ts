import type { Actor } from './idle';

/** A pose and the directions it covers: angles in degrees, 0 = ahead (right), 90 = up, ±180 = back (left). */
type Sector = [frame: string, from: number, to: number];

const DRIVER: Sector[] = [
  ['idle', -30, 25],
  ['look-side-up', 25, 65],
  ['look-up', 65, 135],
  ['look-back', 135, 235],
  ['look-down', 235, 300],
  ['turn', 300, 330],
];

/** The cat's rest pose already looks up-ahead, so it covers a wider sector. */
const CAT: Sector[] = [
  ['idle', -30, 65],
  ['look-up', 65, 135],
  ['look-back', 135, 235],
  ['look-down', 235, 300],
  ['turn', 300, 330],
];

/** Cursor this close to the head (screen px): they look at the viewer. */
const NEAR = 70;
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
export const gazeFrame = (actor: Actor, dx: number, dy: number, current: string | null): string => {
  if (Math.hypot(dx, dy) < NEAR) return actor === 'cat' ? 'turn-front' : 'turn';
  const deg = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const sectors = actor === 'cat' ? CAT : DRIVER;
  const held = sectors.find((s) => s[0] === current);
  if (held && inSector(deg, held, MARGIN)) return held[0];
  return (sectors.find((s) => inSector(deg, s)) ?? sectors[0])[0];
};
