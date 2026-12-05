import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildRoute, STOPS } from '../../world/route';
import { regionAt, rideStore, themeAt, THEME_NIGHT_X } from './rideStore';
import gsap from 'gsap';
import { BACK_SLOW, glideSeconds, holdRide, isRideHeld, lockRide, releaseRide, registerRide, scrollToProgress, scrollToStop, unlockRide, warpedDrive } from './rideControl';

describe('regionAt', () => {
  it('splits the road into the four header chapters', () => {
    expect(regionAt(2047)).toBe('start');
    expect(regionAt(2048)).toBe('projects');
    expect(regionAt(4564)).toBe('projects');
    expect(regionAt(4565)).toBe('skills');
    expect(regionAt(9199)).toBe('skills');
    expect(regionAt(9200)).toBe('contacts');
  });
});

describe('themeAt', () => {
  it('turns the header to night from the twilight', () => {
    expect(themeAt(THEME_NIGHT_X - 1)).toBe('day');
    expect(themeAt(THEME_NIGHT_X)).toBe('night');
  });
});

describe('rideStore', () => {
  it('notifies only when stop, region or theme change', () => {
    rideStore.publish(420, 'hero');
    const fn = vi.fn();
    const off = rideStore.subscribe(fn);
    rideStore.publish(430, null);
    rideStore.publish(500, null);
    rideStore.publish(2100, null);
    off();
    expect(fn).toHaveBeenCalledTimes(2);
    expect(rideStore.get()).toMatchObject({ stop: null, region: 'projects', theme: 'day' });
  });
});

describe('rideControl', () => {
  const route = buildRoute(STOPS);
  const finishScrub = vi.fn();
  let scrollTo: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    finishScrub.mockReset();
    registerRide({ scrollStart: () => 0, scrollEnd: () => 9000, finishScrub, route });
    scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'scrollY', { value: 1234, configurable: true });
  });
  afterEach(() => { registerRide(null); vi.restoreAllMocks(); document.documentElement.style.overflow = ''; });

  it('lockRide finishes the scrub tween so the truck cannot roll under a dialog', () => {
    lockRide();
    expect(finishScrub).toHaveBeenCalledOnce();
    expect(document.documentElement.style.overflow).toBe('hidden');
    unlockRide();
  });

  it('restores the scroll position once, at the last nested unlock', () => {
    lockRide();
    lockRide();
    scrollTo.mockClear();
    unlockRide();
    expect(scrollTo).not.toHaveBeenCalled();
    expect(document.documentElement.style.overflow).toBe('hidden');
    unlockRide();
    expect(document.documentElement.style.overflow).toBe('');
    expect(scrollTo).toHaveBeenCalledWith({ top: 1234, behavior: 'instant' });
  });

  it('drives to a stop just inside its dwell, gliding at a followable pace', () => {
    const dwell = route.segments.find((s) => s.stop === 'skills')!;
    scrollToStop('skills');
    const p = (dwell.start + 0.05) / route.totalUnits;
    gsap.globalTimeline.getChildren().forEach((t) => t.progress(1)); // jsdom has no frames: run the glide to its end
    expect(scrollTo).toHaveBeenLastCalledWith({ top: p * 9000, behavior: 'instant' });
  });

  it('arrives at a stop from its near side, never driving past it and back', () => {
    const dwell = route.segments.find((s) => s.stop === 'skills')!;
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true }); // from the hero
    scrollTo.mockClear();
    scrollToStop('skills');
    const glide = gsap.globalTimeline.getChildren().at(-1)!;
    for (let i = 0; i <= 20; i++) glide.progress(i / 20);
    const tops = (scrollTo.mock.calls as [ScrollToOptions][]).map(([o]) => o.top!);
    expect(Math.max(...tops)).toBeLessThanOrEqual(((dwell.start + 0.05) / route.totalUnits) * 9000);
  });

  it('leaves a stop forward from where it stands, never stepping back out of its standing range', () => {
    const dwell = route.segments.find((s) => s.stop === 'skills')!;
    const y = ((dwell.start + 0.05) / route.totalUnits) * 9000; // where the menu left the truck at skills
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
    scrollTo.mockClear();
    scrollToProgress(1); // on to the contacts
    const glide = gsap.globalTimeline.getChildren().at(-1)!;
    for (let i = 0; i <= 20; i++) glide.progress(i / 20);
    const tops = (scrollTo.mock.calls as [ScrollToOptions][]).map(([o]) => o.top!);
    expect(tops.length).toBeGreaterThan(5);
    // a forward drive never scrolls back behind where it stood: back at the stop's very edge, a rounded scroll
    // put the truck just before skills, and the cat jumped down to its boxes before the drive
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(y);
  });

  it('drives back through the stretch before the tunnel at under half speed, the rest as usual', () => {
    const d = warpedDrive(11250, 420, BACK_SLOW);
    const slowLen = BACK_SLOW.to - BACK_SLOW.from;
    expect(d.cost).toBeCloseTo(11250 - 420 + slowLen * (BACK_SLOW.k - 1), 5);
    expect(d.xAt(0)).toBe(11250);
    expect(d.xAt(1)).toBeCloseTo(420, 5);
    // equal shares of the way cover k times less road inside the slow stretch
    const per = 0.01;
    const outside = d.xAt(0.1) - d.xAt(0.1 + per);
    const mid = (11250 - BACK_SLOW.to + (slowLen * BACK_SLOW.k) / 2) / d.cost;
    const inside = d.xAt(mid) - d.xAt(mid + per);
    expect(outside / inside).toBeCloseTo(BACK_SLOW.k, 3);
    // forward, or with no slow stretch, it is a plain straight line
    const f = warpedDrive(420, 11250, null);
    expect(f.xAt(0.5)).toBeCloseTo(5835, 5);
  });

  it('held for the skills scene: wheel and scrolling keys do nothing, a menu drive waits until the release', () => {
    holdRide();
    expect(isRideHeld()).toBe(true);
    const wheel = new WheelEvent('wheel', { cancelable: true, deltaY: 100 });
    window.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    const key = new KeyboardEvent('keydown', { key: 'PageDown', cancelable: true });
    window.dispatchEvent(key);
    expect(key.defaultPrevented).toBe(true);
    scrollTo.mockClear();
    scrollToStop('contact');
    gsap.globalTimeline.getChildren().forEach((t) => t.progress(1));
    expect(scrollTo).not.toHaveBeenCalled();
    releaseRide();
    expect(isRideHeld()).toBe(false);
    gsap.globalTimeline.getChildren().forEach((t) => t.progress(1));
    expect(scrollTo).toHaveBeenCalled(); // the drive asked for during the scene
    const after = new WheelEvent('wheel', { cancelable: true, deltaY: 100 });
    window.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });

  it('takes 2.5 s for a short hop and 11 s for the whole ride', () => {
    expect(glideSeconds(0)).toBeCloseTo(2.5);
    expect(glideSeconds(-1)).toBeCloseTo(11);
    expect(glideSeconds(0.5)).toBeCloseTo(6.75);
  });

  it('stops an in-flight smooth scroll before freezing the ride', () => {
    lockRide();
    expect(scrollTo.mock.calls[0][0]).toEqual({ top: 1234, behavior: 'instant' });
    unlockRide();
  });
});
