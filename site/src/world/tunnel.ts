/** Where the front (boulder) half of the entry arch starts (world x). */
export const ENTRY_X = 2188;
/** Where the front half of the exit arch starts — the truck nose reaches it as it begins to leave. */
export const EXIT_FRONT_X = 4140;
/** Right edge of the exit arch (world x): the truck rear passes it when fully outside. */
export const EXIT_X = 4565;
/** The cab roof's back edge, truck-local world px (features/truck/roof.ts ROOF.back). */
export const CAB_ROOF_BACK = 334;
/**
 * Reversing toward the tunnel, the cat has to be down on the boxes before the cab roof reaches the exit arch:
 * the truck's left x by which it must have landed (a little margin past where the roof meets the arch).
 */
export const ROOF_CLEAR_X = EXIT_X - CAB_ROOF_BACK + 120;
/** World px over which the hill fades out / back in. */
export const FADE = 200;
/** Night: headlights come on through the forest. */
export const NIGHT_ON_X = 9200;
export const NIGHT_FADE = 300;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * The hill over the tunnel fades out once the truck is half inside the entry arch and
 * starts closing as soon as the truck nose reaches the exit arch. Tunnel headlights stay on
 * until the truck rear has left the exit arch.
 */
export const tunnelState = (truckX: number, truckLen: number): { hillOpacity: number; headlights: number } => {
  const middle = truckX + truckLen / 2;
  const front = truckX + truckLen;
  const entered = clamp01((middle - ENTRY_X) / FADE);
  const closing = clamp01((front - EXIT_FRONT_X) / FADE);
  const hillOpacity = 1 - entered + closing;
  const lightsOff = clamp01((truckX - (EXIT_X - FADE)) / FADE);
  return { hillOpacity, headlights: entered - lightsOff };
};

/** Headlights: on in the tunnel and from the forest into the night. */
export const headlightsAt = (truckX: number, truckLen: number): number =>
  Math.max(tunnelState(truckX, truckLen).headlights, clamp01((truckX - NIGHT_ON_X) / NIGHT_FADE));
