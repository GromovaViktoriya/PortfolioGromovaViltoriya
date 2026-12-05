import gsap from 'gsap';
import { GALLERY_TRUCK_X, STOPS, progressAtTruckX, routeAt, type Route, type StopId } from '../../world/route';
import { ROOF_CLEAR_X } from '../../world/tunnel';

/** What the ride (useRoadScroll) exposes to the UI. */
export interface RideHandle {
  scrollStart(): number;
  scrollEnd(): number;
  /** Stop the scrub and move the scroll to where the truck is now, so nothing keeps rolling. */
  finishScrub(): void;
  /** Show the truck where the scroll is right now, skipping the scrub's catch-up (the menu drive is smooth itself). */
  followNow?(): void;
  route: Route;
}

let ride: RideHandle | null = null;

/** Ride status for UI outside the scene (the journey scrollbar): registered, locked under a dialog, refreshed. */
export interface RideStatus { handle: RideHandle | null; locked: boolean; version: number }
let status: RideStatus = { handle: null, locked: false, version: 0 };
const statusListeners = new Set<() => void>();
const setStatus = (next: Partial<RideStatus>) => {
  status = { ...status, ...next, version: status.version + 1 };
  statusListeners.forEach((fn) => fn());
};
export const rideStatus = (): RideStatus => status;
export const subscribeRideStatus = (fn: () => void): (() => void) => {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
};
/** The ride's ScrollTrigger was refreshed (resize, fonts): its scroll range may have moved. */
export const notifyRideRefresh = (): void => setStatus({});

export const registerRide = (h: RideHandle | null): void => {
  ride = h;
  setStatus({ handle: h });
};

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * A jump from the menu is a real drive: the truck itself moves along the road (power2.inOut — it pulls away and
 * brakes) at an unhurried pace, 2.5 s for a short hop up to 11 s for the whole ride, and the scroll follows it. The
 * stops on the way are driven past without standing at them, and the visitor can follow the road while the cat
 * jumps between the boxes and the roof. Any wheel, touch, key or press hands control back at once.
 */
const GLIDE_INPUTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
let glide: gsap.core.Tween | null = null;
const stopGlide = () => {
  glide?.kill();
  glide = null;
  GLIDE_INPUTS.forEach((e) => window.removeEventListener(e, stopGlide));
};
export const glideSeconds = (share: number): number => 2.5 + 8.5 * Math.min(1, Math.abs(share));

const SKILLS_X = STOPS.find((s) => s.id === 'skills')!.truckX;
/**
 * Driving back from skills toward the tunnel the cat jumps down from the roof onto the boxes: the menu drive takes
 * that stretch at under half its speed so the jump plays in full, well before the arch.
 */
export const BACK_SLOW = { from: ROOF_CLEAR_X - 150, to: SKILLS_X + 250, k: 2.2 } as const;

/**
 * The truck's x at a share `u` (0..1) of the way from `a` to `b`, with a stretch of road that costs `k` times
 * its length (the drive crosses it k times slower); `cost` is the whole way's length in those terms.
 */
export const warpedDrive = (a: number, b: number, slow: { from: number; to: number; k: number } | null) => {
  const dir = Math.sign(b - a) || 1;
  const s0 = slow ? Math.max(Math.min(a, b), slow.from) : 0;
  const s1 = slow ? Math.min(Math.max(a, b), slow.to) : 0;
  const len = Math.max(0, s1 - s0);
  const k = slow?.k ?? 1;
  const before = dir > 0 ? Math.max(0, s0 - a) : Math.max(0, a - s1);
  const cost = Math.abs(b - a) + len * (k - 1);
  const xAt = (u: number): number => {
    const c = Math.min(1, Math.max(0, u)) * cost;
    if (len === 0 || c <= before) return a + dir * c;
    if (c <= before + len * k) return a + dir * (before + (c - before) / k);
    return a + dir * (before + len + (c - before - len * k));
  };
  return { cost, xAt };
};

/**
 * Holding the ride still for a scene the visitor should see whole (the skills chips flying out of the boxes):
 * the wheel, touch, the scrolling keys, dragging the truck and the journey scrollbar do nothing meanwhile, and a
 * menu drive asked for waits until the scene is over. Released by the scene, or after HOLD_MAX_MS whatever happens.
 */
const HOLD_MAX_MS = 8000;
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar']);
let held = false;
let holdTimer = 0;
let pendingDrive: number | null = null;
const block = (e: Event) => { if (e.cancelable) e.preventDefault(); };
const blockKeys = (e: KeyboardEvent) => {
  const t = e.target instanceof Element ? e.target : null;
  if (!SCROLL_KEYS.has(e.key) || t?.closest('input, textarea, select, [contenteditable="true"]')) return;
  e.preventDefault();
  e.stopImmediatePropagation(); // the ride's own ← → drive listens on window too
};
export const isRideHeld = (): boolean => held;
/** A menu drive is under way (it passes the stops on its way without standing at them). */
export const isGliding = (): boolean => glide !== null;
export const holdRide = (): void => {
  if (held) return;
  held = true;
  stopGlide();
  ride?.finishScrub();
  window.addEventListener('wheel', block, { passive: false, capture: true });
  window.addEventListener('touchmove', block, { passive: false, capture: true });
  window.addEventListener('keydown', blockKeys, { capture: true });
  holdTimer = window.setTimeout(releaseRide, HOLD_MAX_MS);
};
export function releaseRide(): void {
  if (!held) return;
  held = false;
  window.clearTimeout(holdTimer);
  window.removeEventListener('wheel', block, { capture: true });
  window.removeEventListener('touchmove', block, { capture: true });
  window.removeEventListener('keydown', blockKeys, { capture: true });
  if (pendingDrive !== null) {
    const p = pendingDrive;
    pendingDrive = null;
    scrollToProgress(p);
  }
}

export const scrollToProgress = (p: number): void => {
  if (!ride) return;
  if (held) {
    pendingDrive = p; // after the scene
    return;
  }
  const span = ride.scrollEnd() - ride.scrollStart();
  const top = ride.scrollStart() + p * span;
  stopGlide();
  if (reduced() || span <= 0) {
    window.scrollTo({ top, behavior: 'instant' });
    return;
  }
  const h = ride;
  const route = h.route;
  const startP = (window.scrollY - h.scrollStart()) / span;
  const fromX = routeAt(route, startP).truckX;
  const toX = routeAt(route, p).truckX;
  const length = STOPS[STOPS.length - 1].truckX - STOPS[0].truckX;
  const drive = warpedDrive(fromX, toX, toX < fromX ? BACK_SLOW : null);
  const pos = { u: 0 };
  const at = (y: number) => {
    window.scrollTo({ top: y, behavior: 'instant' });
    h.followNow?.();
  };
  glide = gsap.to(pos, {
    u: 1,
    duration: glideSeconds(drive.cost / length),
    ease: 'power2.inOut',
    // between stops the scroll follows the truck, a stop's standing range crossed in one step; it never goes back
    // behind where the drive started: from the middle of a stop the first frames would jump back to the stop's
    // start, and a rounded scroll put the truck just before the stop it was leaving, playing that side's scene first
    onUpdate: () => {
      const q = progressAtTruckX(route, drive.xAt(pos.u));
      at(h.scrollStart() + (toX >= fromX ? Math.max(startP, q) : Math.min(startP, q)) * span);
    },
    onComplete: () => {
      at(top); // exactly on the stop
      stopGlide();
    },
  });
  // the menu click itself is a pointerdown that has already happened: listen from the next input on
  GLIDE_INPUTS.forEach((e) => window.addEventListener(e, stopGlide, { passive: true }));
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
  // overflow:hidden doesn't cancel a glide in flight: stop it first
  stopGlide();
  window.scrollTo({ top: window.scrollY, behavior: 'instant' });
  ride?.finishScrub();
  savedY = window.scrollY;
  document.documentElement.style.overflow = 'hidden';
  setStatus({ locked: true });
};

export const unlockRide = (): void => {
  if (locks === 0 || --locks > 0) return;
  document.documentElement.style.overflow = '';
  window.scrollTo({ top: savedY, behavior: 'instant' });
  setStatus({ locked: false });
};
