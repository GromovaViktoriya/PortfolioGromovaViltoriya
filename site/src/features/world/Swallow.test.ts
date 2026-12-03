import { describe, expect, it } from 'vitest';
import { openDaySky, swallowFrame, swallowPath } from './Swallow';
import { STOPS } from '../../world/route';
import { ENTRY_X, EXIT_FRONT_X } from '../../world/tunnel';

describe('swallowFrame', () => {
  it('beats its wings twice through the six beat poses, then glides with a short correction', () => {
    const beats = Array.from({ length: 12 }, (_, i) => swallowFrame(i * 70));
    expect(beats).toEqual([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
    expect(swallowFrame(840)).toBe(6);
    expect(swallowFrame(840 + 300)).toBe(7);
    expect(swallowFrame(840 + 600)).toBe(6);
    // and again
    expect(swallowFrame(1540)).toBe(0);
  });
});

describe('swallowPath', () => {
  it('crosses the whole screen from either side, gliding down, beak tipped down the way it flies', () => {
    const left = swallowPath(1440, 900, 75, true, 0.5, 0.5);
    expect(left.from).toBeGreaterThan(1440);
    expect(left.to).toBeLessThan(0);
    expect(left.y1).toBeGreaterThan(left.y0);
    expect(left.tilt).toBeLessThan(-7);

    const right = swallowPath(1440, 900, 75, false, 0.5, 0.5);
    expect(right.from).toBeLessThan(0);
    expect(right.to).toBeGreaterThan(1440);
    expect(right.y1).toBeGreaterThan(right.y0);
    expect(right.tilt).toBeCloseTo(-left.tilt);
  });
});

describe('openDaySky', () => {
  it('is open at the daytime stops and the gallery outside, not inside the tunnel or at night', () => {
    expect(openDaySky(STOPS.find((s) => s.id === 'hero')!.truckX)).toBe(true);
    expect(openDaySky(STOPS.find((s) => s.id === 'skills')!.truckX)).toBe(true);
    expect(openDaySky((ENTRY_X + EXIT_FRONT_X) / 2 - 242)).toBe(false);
    expect(openDaySky(STOPS.find((s) => s.id === 'contact')!.truckX)).toBe(false);
  });
});
