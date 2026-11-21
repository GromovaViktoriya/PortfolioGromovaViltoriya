/** Front half of the entry arch (world x). */
export const ENTRY_X = 2188;
/** Right edge of the exit arch (world x). */
export const EXIT_X = 4565;
/** World px over which the hill fades out / back in. */
export const FADE = 250;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Hill over the tunnel fades out as the truck FRONT passes the entry arch and
 * is fully back by the time the truck REAR clears the exit arch. Headlights are the inverse.
 */
export const tunnelState = (truckX: number, truckLen: number): { hillOpacity: number; headlights: number } => {
  const front = truckX + truckLen;
  const entering = clamp01((front - ENTRY_X) / FADE);
  const leaving = clamp01((truckX - (EXIT_X - FADE)) / FADE);
  const hillOpacity = 1 - entering + leaving;
  return { hillOpacity, headlights: 1 - hillOpacity };
};
