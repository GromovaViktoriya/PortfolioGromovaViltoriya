import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildRoute, STOPS } from '../../world/route';
import { regionAt, rideStore, themeAt, THEME_NIGHT_X } from './rideStore';
import { lockRide, registerRide, scrollToStop, unlockRide } from './rideControl';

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

  it('scrolls to a stop just inside its dwell', () => {
    const dwell = route.segments.find((s) => s.stop === 'skills')!;
    scrollToStop('skills');
    const p = (dwell.start + 0.05) / route.totalUnits;
    expect(scrollTo).toHaveBeenCalledWith({ top: p * 9000, behavior: expect.any(String) });
  });

  it('stops an in-flight smooth scroll before freezing the ride', () => {
    lockRide();
    expect(scrollTo.mock.calls[0][0]).toEqual({ top: 1234, behavior: 'instant' });
    unlockRide();
  });
});
