export type StopId = 'hero' | 'ritmfit' | 'tmdb' | 'catch-google' | 'skills' | 'contact';

export interface Stop { id: StopId; truckX: number }

/** truckX = world x of the truck-body's left edge while parked at the stop. */
export const STOPS: Stop[] = [
  { id: 'hero', truckX: 420 },
  { id: 'ritmfit', truckX: 2480 },
  { id: 'tmdb', truckX: 2800 },
  { id: 'catch-google', truckX: 3120 },
  { id: 'skills', truckX: 6200 },
  { id: 'contact', truckX: 11050 },
];

/** Scroll budget in "units" (1 unit = one viewport height of scroll). */
export const ROUTE = { travelUnitsPer1000px: 1, dwellUnits: 0.7, tunnelTravelUnitsPer1000px: 1.4 };

const TUNNEL_STOPS: StopId[] = ['ritmfit', 'tmdb', 'catch-google'];

export interface Segment {
  kind: 'dwell' | 'travel';
  from: number;
  to: number;
  start: number;
  end: number;
  stop?: StopId;
}

export interface Route { segments: Segment[]; totalUnits: number }

export const buildRoute = (stops: Stop[]): Route => {
  const segments: Segment[] = [];
  let u = 0;
  stops.forEach((stop, i) => {
    if (i > 0) {
      const prev = stops[i - 1];
      const inTunnel = TUNNEL_STOPS.includes(prev.id) && TUNNEL_STOPS.includes(stop.id);
      const rate = inTunnel ? ROUTE.tunnelTravelUnitsPer1000px : ROUTE.travelUnitsPer1000px;
      const len = (Math.abs(stop.truckX - prev.truckX) / 1000) * rate;
      segments.push({ kind: 'travel', from: prev.truckX, to: stop.truckX, start: u, end: u + len });
      u += len;
    }
    segments.push({ kind: 'dwell', from: stop.truckX, to: stop.truckX, start: u, end: u + ROUTE.dwellUnits, stop: stop.id });
    u += ROUTE.dwellUnits;
  });
  return { segments, totalUnits: u };
};

const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export const routeAt = (route: Route, progress: number): { truckX: number; stop: StopId | null } => {
  const u = Math.min(1, Math.max(0, progress)) * route.totalUnits;
  const seg = route.segments.find((s) => u <= s.end) ?? route.segments[route.segments.length - 1];
  if (seg.kind === 'dwell') return { truckX: seg.from, stop: seg.stop ?? null };
  const t = (u - seg.start) / (seg.end - seg.start);
  return { truckX: seg.from + (seg.to - seg.from) * easeInOutQuad(t), stop: null };
};

/** Camera = world x at the viewport's left edge; the truck stays at 25% of the viewport. */
export const cameraXFor = (truckX: number, viewportW: number, s: number, worldW = 12552): number => {
  const max = worldW - viewportW / s;
  return Math.min(max, Math.max(0, truckX - (0.25 * viewportW) / s));
};

/** Scroll px per route unit — fixed, so resizing the window never moves the truck to another stop. */
export const SCROLL_PX_PER_UNIT = 900;

export const scrollLengthPx = (route: Route): number => route.totalUnits * SCROLL_PX_PER_UNIT;
