import { describe, expect, it } from 'vitest';
import { placeAboutCard } from './placeAboutCard';

describe('placeAboutCard', () => {
  it('centres the card under the route in the header', () => {
    expect(placeAboutCard({ vw: 1440, vh: 900, h: 488, truckTop: 628 }).left).toBe(720);
  });

  it('on a tall screen grows a little and sits centred between the header and the truck', () => {
    const p = placeAboutCard({ vw: 1920, vh: 1080, h: 488, truckTop: 779 });
    expect(p.scale).toBeCloseTo(1.12, 6);
    const above = p.top - 104;
    const below = 779 - 12 - (p.top + 488 * p.scale);
    expect(above).toBeCloseTo(below, 6);
    expect(above).toBeGreaterThan(0);
  });

  it('on a short window shrinks (not below 82%) and stays under the header', () => {
    const p = placeAboutCard({ vw: 1366, vh: 650, h: 400, truckTop: 454 });
    expect(p.top).toBe(86);
    expect(p.top + 400 * p.scale).toBeLessThanOrEqual(454 - 12 + 0.001);
    expect(placeAboutCard({ vw: 1366, vh: 650, h: 900, truckTop: 454 }).scale).toBe(0.82);
  });

  it('on a narrow window shrinks with the width (1024×768 → vw/1200)', () => {
    expect(placeAboutCard({ vw: 1024, vh: 768, h: 430, truckTop: 536 }).scale).toBeCloseTo(1024 / 1200, 6);
  });
});
