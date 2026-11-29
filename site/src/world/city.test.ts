import { describe, expect, it } from 'vitest';
import { CITY_BANDS, cityBandLevel, cityBandOf } from './city';

describe('city lights', () => {
  it('are dark before the last 900 px of the road and all lit at the finale', () => {
    for (let b = 0; b < CITY_BANDS; b++) {
      expect(cityBandLevel(10000, b)).toBe(0);
      expect(cityBandLevel(11250, b)).toBe(1);
    }
  });
  it('switch on in waves from the left: band 0 lights before band 7', () => {
    const x = 10600;
    expect(cityBandLevel(x, 0)).toBeGreaterThan(cityBandLevel(x, 7));
    expect(cityBandLevel(x, 7)).toBe(0);
  });
  it('spreads the lights over the bands by their x, left to right', () => {
    const xs = [100, 200, 300, 400, 500, 600, 700, 800];
    expect(xs.map((_, i) => cityBandOf(i, xs.length))).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
});
