import { describe, expect, it } from 'vitest';
import { snapPx, worldScale } from './scale';
import { STOPS, buildRoute, cameraXFor, routeAt, scrollLengthPx } from './route';
import { wheelRotationDeg } from './wheel';
import { tunnelState } from './tunnel';

describe('worldScale', () => {
  it('follows stageHeight / 950 inside the clamp', () => {
    expect(worldScale(900)).toBeCloseTo(0.947, 3);
    expect(worldScale(768)).toBeCloseTo(0.808, 3);
  });
  it('clamps very short and very tall stages', () => {
    expect(worldScale(600)).toBe(0.68);
    expect(worldScale(1200)).toBe(1.05);
  });
});

describe('snapPx', () => {
  it('rounds to whole device pixels', () => {
    expect(snapPx(10.3, 2)).toBe(10.5);
    expect(snapPx(10.3, 1)).toBe(10);
  });
});

describe('buildRoute / routeAt', () => {
  const route = buildRoute(STOPS);

  it('alternates dwell and travel, starting at hero and ending at contact', () => {
    const { segments } = route;
    expect(segments[0]).toMatchObject({ kind: 'dwell', stop: 'hero' });
    expect(segments.at(-1)).toMatchObject({ kind: 'dwell', stop: 'contact' });
    expect(segments.filter((s) => s.kind === 'dwell')).toHaveLength(6);
    expect(segments.filter((s) => s.kind === 'travel')).toHaveLength(5);
    expect(route.totalUnits).toBeCloseTo(segments.reduce((a, s) => a + (s.end - s.start), 0), 6);
  });

  it('stands at hero at the start and at contact at the end', () => {
    expect(routeAt(route, 0)).toEqual({ truckX: 420, stop: 'hero' });
    expect(routeAt(route, 1)).toEqual({ truckX: 11050, stop: 'contact' });
  });

  it('is between stops and not at a stop in the middle of a travel', () => {
    const travel = route.segments.find((s) => s.kind === 'travel')!;
    const mid = (travel.start + travel.end) / 2 / route.totalUnits;
    const { truckX, stop } = routeAt(route, mid);
    expect(truckX).toBeGreaterThan(travel.from);
    expect(truckX).toBeLessThan(travel.to);
    expect(stop).toBeNull();
  });

  it('never moves backwards as progress grows', () => {
    let prev = -Infinity;
    for (let p = 0; p <= 1.0001; p += 0.001) {
      const { truckX } = routeAt(route, Math.min(p, 1));
      expect(truckX).toBeGreaterThanOrEqual(prev);
      prev = truckX;
    }
  });
});

describe('scrollLengthPx', () => {
  it('does not depend on the viewport, so a resize keeps the truck at the same stop', () => {
    const route = buildRoute(STOPS);
    expect(scrollLengthPx(route)).toBeCloseTo(route.totalUnits * 900, 6);
  });
});

describe('cameraXFor', () => {
  it('keeps the truck at 25% of the viewport', () => {
    expect(cameraXFor(1405, 1440, 0.947)).toBeCloseTo(1405 - (0.25 * 1440) / 0.947, 6);
  });
  it('keeps the truck at 25% after a resize', () => {
    for (const [vw, s] of [[1440, 0.947], [1366, 0.808]]) {
      expect((1405 - cameraXFor(1405, vw, s)) * s).toBeCloseTo(0.25 * vw, 6);
    }
  });
  it('never shows space left of the world start or right of its end', () => {
    expect(cameraXFor(100, 1440, 1)).toBe(0);
    expect(cameraXFor(12500, 1440, 1)).toBe(12552 - 1440);
  });
});

describe('wheelRotationDeg', () => {
  it('turns one full circle per circumference travelled, backwards for negative distance', () => {
    expect(wheelRotationDeg(0, 37.6)).toBe(0);
    expect(wheelRotationDeg(2 * Math.PI * 37.6, 37.6)).toBeCloseTo(360, 6);
    expect(wheelRotationDeg(-10, 37.6)).toBeLessThan(0);
  });
});

describe('tunnelState', () => {
  const len = 483;
  it('shows the hill and no headlights outside the tunnel', () => {
    expect(tunnelState(1000, len)).toEqual({ hillOpacity: 1, headlights: 0 });
  });
  it('fades the hill while the truck front passes the entry arch', () => {
    expect(tunnelState(2188 + 125 - len, len).hillOpacity).toBeCloseTo(0.5, 6);
  });
  it('hides the hill and lights the headlights inside', () => {
    expect(tunnelState(3200, len)).toEqual({ hillOpacity: 0, headlights: 1 });
  });
  it('closes the hill by the time the truck rear leaves the exit arch', () => {
    expect(tunnelState(4565, len)).toEqual({ hillOpacity: 1, headlights: 0 });
    expect(tunnelState(4565 - 125, len).hillOpacity).toBeCloseTo(0.5, 6);
    expect(tunnelState(4565 + 2000, len)).toEqual({ hillOpacity: 1, headlights: 0 });
  });
});
