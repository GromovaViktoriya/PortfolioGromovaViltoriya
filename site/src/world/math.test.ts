import { describe, expect, it } from 'vitest';
import { snapPx, worldScale } from './scale';
import { GALLERY_STOPS, GALLERY_TRUCK_X, ROUTE, STOPS, buildRoute, cameraXFor, progressAtTruckX, routeAt, scrollLengthPx } from './route';
import { litPoster } from './gallery';
import { wheelRotationDeg } from './wheel';
import { ENTRY_X, EXIT_FRONT_X, EXIT_X, FADE, NIGHT_FADE, NIGHT_ON_X, headlightsAt, tunnelState } from './tunnel';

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

  const dwells = route.segments.filter((s) => s.kind === 'dwell');

  it('stops at hero, briefly before each poster, then at skills and contact', () => {
    expect(dwells.map((d) => d.stop ?? null)).toEqual(['hero', null, null, null, 'skills', 'contact']);
    expect(dwells.slice(1, 4).map((d) => d.from)).toEqual(GALLERY_STOPS);
    expect(route.totalUnits).toBeCloseTo(route.segments.reduce((a, s) => a + (s.end - s.start), 0), 6);
  });

  it('keeps the poster stops light and the skills stop long', () => {
    for (const d of dwells.slice(1, 4)) expect(d.end - d.start).toBeCloseTo(ROUTE.posterDwellUnits, 6);
    const skills = dwells[4];
    expect(skills.end - skills.start).toBeGreaterThanOrEqual(2 * (dwells[0].end - dwells[0].start));
  });

  it('parks each poster stop with that poster lit', () => {
    GALLERY_STOPS.forEach((x, i) => expect(litPoster(x)).toBe(i));
  });

  it('finds the progress where the truck stands before the first poster', () => {
    expect(routeAt(route, progressAtTruckX(route, GALLERY_TRUCK_X)).truckX).toBeCloseTo(GALLERY_TRUCK_X, 0);
  });

  it('stands at hero at the start and at contact at the end', () => {
    expect(routeAt(route, 0)).toEqual({ truckX: 420, stop: 'hero' });
    expect(routeAt(route, 1)).toEqual({ truckX: 11250, stop: 'contact' });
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
  it('keeps the hill until the truck is half inside, then fades it', () => {
    expect(tunnelState(ENTRY_X - len / 2, len).hillOpacity).toBe(1);
    expect(tunnelState(ENTRY_X + FADE / 2 - len / 2, len).hillOpacity).toBeCloseTo(0.5, 6);
    expect(tunnelState(ENTRY_X + FADE - len / 2, len).hillOpacity).toBe(0);
  });
  it('hides the hill and lights the headlights inside', () => {
    expect(tunnelState(3000, len)).toEqual({ hillOpacity: 0, headlights: 1 });
  });
  it('starts closing the hill as soon as the truck front reaches the exit arch, lights still on', () => {
    const st = tunnelState(EXIT_FRONT_X + FADE / 2 - len, len);
    expect(st.hillOpacity).toBeCloseTo(0.5, 6);
    expect(st.headlights).toBe(1);
    expect(tunnelState(EXIT_FRONT_X + FADE - len, len).hillOpacity).toBe(1);
  });
  it('switches the tunnel headlights off once the truck rear has left the exit arch', () => {
    expect(tunnelState(EXIT_X, len).headlights).toBe(0);
    expect(tunnelState(EXIT_X + 2000, len)).toEqual({ hillOpacity: 1, headlights: 0 });
  });
});

describe('headlightsAt', () => {
  const len = 483;
  it('is off in the daylight valley', () => {
    expect(headlightsAt(6200, len)).toBe(0);
  });
  it('turns on through the forest into the night', () => {
    expect(headlightsAt(NIGHT_ON_X + NIGHT_FADE / 2, len)).toBeCloseTo(0.5, 6);
    expect(headlightsAt(11050, len)).toBe(1);
  });
  it('is on inside the tunnel', () => {
    expect(headlightsAt(3000, len)).toBe(1);
  });
});
