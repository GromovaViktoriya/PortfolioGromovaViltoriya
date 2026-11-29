import { describe, expect, it } from 'vitest';
import { layout } from '../../world/layout';
import { ROOF_SEAT } from '../../features/truck/roof';
import { HEADLIGHT, headlightBox, stageGeometry, trackShiftPx, truckScreenBox, worldRectToScreen } from './geometry';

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

describe('screen helpers', () => {
  it('stops the truck further left at skills, so the cat on the cab roof sits under the free title column', () => {
    expect(truckScreenBox(6200, 1440, 900).left / 1440).toBeCloseTo(0.1, 2);
    expect(truckScreenBox(4800, 1440, 900).left / 1440).toBeCloseTo(0.25, 2);
    expect(truckScreenBox(7600, 1440, 900).left / 1440).toBeCloseTo(0.25, 2);
    const mid = truckScreenBox(5850, 1440, 900).left / 1440;
    expect(mid).toBeGreaterThan(0.1);
    expect(mid).toBeLessThan(0.25);
  });
  it('raises the truck top by the cat sitting on the cab roof (stops after skills)', () => {
    const plain = truckScreenBox(6200, 1440, 900);
    const roof = truckScreenBox(6200, 1440, 900, 'sitting');
    const s = stageGeometry(6200, 1440, 900).s;
    expect(plain.top - roof.top).toBeCloseTo((layout.truck.parts['truck-body'].y - (layout.truck.cat.idle.y + ROOF_SEAT.dy)) * s, 3);
  });
  it('finds the truck box on screen at the hero stop', () => {
    const b = truckScreenBox(420, 1440, 900);
    expect(b.left).toBeCloseTo(360, 0);
    expect(b.top).toBeCloseTo(628, 0);
    expect(b.right - b.left).toBeCloseTo(484 * 0.9474, 0);
    expect(truckScreenBox(420, 1366, 650).top).toBeCloseTo(454, 0);
  });
  it('maps a world rect (the apple tree) to screen px', () => {
    const g = stageGeometry(420, 1440, 900);
    const r = worldRectToScreen({ x: -137, y: 200, w: 663, h: 714 }, g.cameraX, g.s, 900);
    expect(r.left).toBeCloseTo(-167.6, 0);
    expect(r.top).toBeCloseTo(236.8, 0);
    expect(r.width).toBeCloseTo(628, 0);
  });
});
