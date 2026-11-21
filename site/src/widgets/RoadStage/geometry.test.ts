import { describe, expect, it } from 'vitest';
import { layout } from '../../world/layout';
import { HEADLIGHT, headlightBox, stageGeometry, trackShiftPx } from './geometry';

const body = layout.truck.parts['truck-body'];

describe('stageGeometry', () => {
  it('puts the truck-body at 25% of the viewport while the camera is free', () => {
    for (const [vw, vh] of [[1440, 900], [1366, 768], [1920, 1080]]) {
      const g = stageGeometry(3000, vw, vh);
      expect((g.truckLeft + body.x) * g.s).toBeCloseTo(0.25 * vw, 6);
    }
  });
});

describe('trackShiftPx', () => {
  it('never shifts past the right end of the world (no sky strip)', () => {
    const s = 900 / 950;
    const cameraX = 12552 - 1440 / s;
    expect(trackShiftPx(cameraX, s, 1440, 1)).toBeLessThanOrEqual(12552 * s - 1440);
    expect(trackShiftPx(cameraX, s, 1440, 2)).toBeLessThanOrEqual(12552 * s - 1440);
  });
  it('snaps to device pixels inside the world', () => {
    expect(trackShiftPx(1000.3, 1, 1440, 2)).toBe(1000.5);
  });
});

describe('headlightBox', () => {
  it('places the cone at the truck nose in screen px', () => {
    const g = stageGeometry(3000, 1440, 900);
    const b = headlightBox(g, 900);
    expect(b.width).toBeCloseTo(HEADLIGHT.w * g.s, 6);
    expect(b.left).toBeCloseTo((g.truckLeft + HEADLIGHT.x) * g.s, 6);
    expect(b.top).toBeCloseTo(900 - (900 - (layout.truck.anchor.y + HEADLIGHT.y)) * g.s, 6);
  });
});
