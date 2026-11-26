import { GALLERY_TRUCK_X, progressAtTruckX, type Route, type StopId } from '../../world/route';

/** What the ride (useRoadScroll) exposes to the UI. */
export interface RideHandle {
  scrollStart(): number;
  scrollEnd(): number;
  /** Stop the scrub and move the scroll to where the truck is now, so nothing keeps rolling. */
  finishScrub(): void;
  route: Route;
}

let ride: RideHandle | null = null;
export const registerRide = (h: RideHandle | null): void => {
  ride = h;
};

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export const scrollToProgress = (p: number): void => {
  if (!ride) return;
  const top = ride.scrollStart() + p * (ride.scrollEnd() - ride.scrollStart());
  window.scrollTo({ top, behavior: reduced() ? 'instant' : 'smooth' });
};

export const scrollToStop = (id: StopId): void => {
  if (!ride) return;
  const dwell = ride.route.segments.find((s) => s.kind === 'dwell' && s.stop === id);
  if (dwell) scrollToProgress((dwell.start + 0.05) / ride.route.totalUnits);
};

export const scrollToGallery = (): void => {
  if (ride) scrollToProgress(progressAtTruckX(ride.route, GALLERY_TRUCK_X));
};

let locks = 0;
let savedY = 0;

/** Freeze the ride under a dialog (nestable). */
export const lockRide = (): void => {
  if (locks++ > 0) return;
  // overflow:hidden doesn't cancel a smooth scroll in flight: stop it first
  window.scrollTo({ top: window.scrollY, behavior: 'instant' });
  ride?.finishScrub();
  savedY = window.scrollY;
  document.documentElement.style.overflow = 'hidden';
};

export const unlockRide = (): void => {
  if (locks === 0 || --locks > 0) return;
  document.documentElement.style.overflow = '';
  window.scrollTo({ top: savedY, behavior: 'instant' });
};
