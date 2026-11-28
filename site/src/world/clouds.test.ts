import { describe, expect, it } from 'vitest';
import { CLOUDS, cloudX, cloudLoop } from './clouds';

describe('sunset clouds', () => {
  const vw = 1440;
  const c = CLOUDS[4]; // mid-loop: these checks stay clear of the wrap

  it('drift slowly to the left over time', () => {
    const a = cloudX(c, 0, 1, 0, vw);
    const b = cloudX(c, 0, 1, 10, vw);
    expect(b).toBeLessThan(a);
    expect(a - b).toBeLessThan(200); // a few px per second
  });

  it('move slower than the world when the camera moves (they are far away)', () => {
    const a = cloudX(c, 0, 1, 0, vw);
    const b = cloudX(c, 100, 1, 0, vw);
    expect(a - b).toBeGreaterThan(0);
    expect(a - b).toBeLessThan(100);
  });

  it('wrap around off-screen, so the sky never runs out of clouds', () => {
    const L = cloudLoop(vw);
    expect(L).toBeGreaterThanOrEqual(vw + 900);
    for (let t = 0; t < 2000; t += 37) {
      const x = cloudX(c, 0, 1, t, vw);
      expect(x).toBeGreaterThanOrEqual(-450);
      expect(x).toBeLessThan(L - 450);
    }
  });
});
