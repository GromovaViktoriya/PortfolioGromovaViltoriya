export type StopId = 'hero' | 'skills' | 'contact';

export interface Stop { id: StopId; truckX: number }

/** truckX = world x of the truck-body's left edge while parked at the stop. */
export const STOPS: Stop[] = [
  { id: 'hero', truckX: 420 },
  { id: 'skills', truckX: 6200 },
  { id: 'contact', truckX: 11250 },
];

/** Scroll budget in "units" (1 unit = one viewport height of scroll). */
export const ROUTE = { travelUnitsPer1000px: 1, dwellUnits: 0.7, tunnelTravelUnitsPer1000px: 1.4 };

/** The poster gallery: the truck drives this stretch at one even speed, with no stops (spec §6.4). */
export const TUNNEL_CRUISE = { from: 2150, to: 3800 } as const;

/** Where the truck stands just before the first poster (poster centre − 84 − truck length). */
export const GALLERY_TRUCK_X = 3190.7 - 84 - 484;

export type Ease = 'inOut' | 'in' | 'out' | 'linear';

export interface Segment {
  kind: 'dwell' | 'travel';
  from: number;
  to: number;
  start: number;
  end: number;
  stop?: StopId;
  ease?: Ease;
}

export interface Route { segments: Segment[]; totalUnits: number }

/**
 * Units for a travel. A sine ease-in/out reaches its peak speed (π/2)·len/duration at the joint, so giving
 * it duration (π/2)·len·cruiseRate makes that peak equal the linear cruise speed: no jump in speed.
 */
const unitsFor = (len: number, ease: Ease): number => {
  const cruise = (len / 1000) * ROUTE.tunnelTravelUnitsPer1000px;
  if (ease === 'linear') return cruise;
  if (ease === 'in' || ease === 'out') return (Math.PI / 2) * cruise;
  return (len / 1000) * ROUTE.travelUnitsPer1000px;
};

export const buildRoute = (stops: Stop[], cruise: { from: number; to: number } = TUNNEL_CRUISE): Route => {
  const segments: Segment[] = [];
  let u = 0;
  const travel = (from: number, to: number, ease: Ease) => {
    const len = unitsFor(Math.abs(to - from), ease);
    segments.push({ kind: 'travel', from, to, start: u, end: u + len, ease });
    u += len;
  };
  stops.forEach((stop, i) => {
    if (i > 0) {
      const from = stops[i - 1].truckX;
      if (from < cruise.from && stop.truckX > cruise.to) {
        travel(from, cruise.from, 'in');
        travel(cruise.from, cruise.to, 'linear');
        travel(cruise.to, stop.truckX, 'out');
      } else {
        travel(from, stop.truckX, 'inOut');
      }
    }
    segments.push({ kind: 'dwell', from: stop.truckX, to: stop.truckX, start: u, end: u + ROUTE.dwellUnits, stop: stop.id });
    u += ROUTE.dwellUnits;
  });
  return { segments, totalUnits: u };
};

const EASE: Record<Ease, (t: number) => number> = {
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  in: (t) => 1 - Math.cos((t * Math.PI) / 2),
  out: (t) => Math.sin((t * Math.PI) / 2),
  linear: (t) => t,
};

export const routeAt = (route: Route, progress: number): { truckX: number; stop: StopId | null } => {
  const u = Math.min(1, Math.max(0, progress)) * route.totalUnits;
  const seg = route.segments.find((s) => u <= s.end) ?? route.segments[route.segments.length - 1];
  if (seg.kind === 'dwell') return { truckX: seg.from, stop: seg.stop ?? null };
  const t = (u - seg.start) / (seg.end - seg.start);
  return { truckX: seg.from + (seg.to - seg.from) * EASE[seg.ease ?? 'inOut'](t), stop: null };
};

/** Smallest progress at which the truck has reached world x (bisection; truckX never decreases). */
export const progressAtTruckX = (route: Route, x: number): number => {
  let lo = 0;
  let hi = 1;
  while (hi - lo > 1e-7) {
    const mid = (lo + hi) / 2;
    if (routeAt(route, mid).truckX >= x) hi = mid;
    else lo = mid;
  }
  return hi;
};

/** Camera = world x at the viewport's left edge; the truck stays at 25% of the viewport. */
export const cameraXFor = (truckX: number, viewportW: number, s: number, worldW = 12552): number => {
  const max = worldW - viewportW / s;
  return Math.min(max, Math.max(0, truckX - (0.25 * viewportW) / s));
};

/** Scroll px per route unit — fixed, so resizing the window never moves the truck to another stop. */
export const SCROLL_PX_PER_UNIT = 900;

export const scrollLengthPx = (route: Route): number => route.totalUnits * SCROLL_PX_PER_UNIT;
