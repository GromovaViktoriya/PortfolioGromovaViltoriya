export type StopId = 'hero' | 'skills' | 'contact';

export interface Stop { id: StopId; truckX: number }

/** truckX = world x of the truck-body's left edge while parked at the stop. */
export const STOPS: Stop[] = [
  { id: 'hero', truckX: 420 },
  { id: 'skills', truckX: 6200 },
  { id: 'contact', truckX: 11250 },
];

/** Scroll budget in "units" (1 unit = one viewport height of scroll). */
export const ROUTE = {
  travelUnitsPer1000px: 1,
  dwellUnits: 0.7,
  /** the skills screen has the most to read: a longer stop */
  skillsDwellUnits: 1.6,
  /** a light pause in front of each poster in the tunnel gallery */
  posterDwellUnits: 0.35,
  tunnelTravelUnitsPer1000px: 1.4,
};

/** Poster centres in the tunnel (world x) — same as world/gallery.ts GALLERY_SLOTS. */
const POSTER_CENTRES = [3190.7, 3461.3, 3737.5];
const TRUCK_LEN = 484;

/** Where the truck pauses before each poster: its nose 84px short of the poster centre (that poster lit). */
export const GALLERY_STOPS = POSTER_CENTRES.map((x) => x - 84 - TRUCK_LEN);

/** Where the truck stands just before the first poster. */
export const GALLERY_TRUCK_X = GALLERY_STOPS[0];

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

interface Waypoint { x: number; stop?: StopId; dwell: number }

/** The road: hero → three light poster pauses (slower travel inside the tunnel) → skills → contact. */
export const buildRoute = (stops: Stop[], gallery: number[] = GALLERY_STOPS): Route => {
  const points: Waypoint[] = [
    ...stops.map((s) => ({ x: s.truckX, stop: s.id, dwell: s.id === 'skills' ? ROUTE.skillsDwellUnits : ROUTE.dwellUnits })),
    ...gallery.map((x) => ({ x, dwell: ROUTE.posterDwellUnits })),
  ].sort((a, b) => a.x - b.x);
  const inTunnel = (x: number) => x >= gallery[0] && x <= gallery[gallery.length - 1];

  const segments: Segment[] = [];
  let u = 0;
  points.forEach((p, i) => {
    if (i > 0) {
      const from = points[i - 1].x;
      const rate = inTunnel(from) && inTunnel(p.x) ? ROUTE.tunnelTravelUnitsPer1000px : ROUTE.travelUnitsPer1000px;
      const len = (Math.abs(p.x - from) / 1000) * rate;
      segments.push({ kind: 'travel', from, to: p.x, start: u, end: u + len, ease: 'inOut' });
      u += len;
    }
    segments.push({ kind: 'dwell', from: p.x, to: p.x, start: u, end: u + p.dwell, ...(p.stop ? { stop: p.stop } : {}) });
    u += p.dwell;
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
