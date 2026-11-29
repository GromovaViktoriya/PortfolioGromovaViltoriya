import { describe, expect, it } from 'vitest';
import { contrastRatio, nightAmount, nightFilter, SKY_KEYS, skyAt, starField } from './sky';

const range = (a: number, b: number, step = 100) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);

describe('skyAt', () => {
  it('gives the night a pinkish glow behind the mountains, not a grey one', () => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(skyAt(12000)[4].slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(b);
    expect(r - g).toBeGreaterThan(30);
  });
  it('holds each keyframe on its plateau', () => {
    expect(skyAt(0)).toEqual(SKY_KEYS[0].stops);
    expect(skyAt(6000)).toEqual(SKY_KEYS[2].stops);
    expect(skyAt(12000)).toEqual(SKY_KEYS[7].stops);
  });
  it('blends between keyframes', () => {
    // midpoint of sunset (#cbb8e8) and skills (#b5a0d9) at the top stop
    expect(skyAt((4565 + 5200) / 2)[0]).toBe('#c0ace1');
  });
});

describe('header contrast over the sky', () => {
  it('keeps ink text readable on the day plateaus', () => {
    for (const x of [...range(0, 4565), ...range(5200, 7000)]) expect(contrastRatio('#251d36', skyAt(x)[0])).toBeGreaterThanOrEqual(4.5);
  });
  it('keeps cream text readable from the twilight on', () => {
    for (const x of range(7400, 12552)) expect(contrastRatio('#f9ebd9', skyAt(x)[0])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('night', () => {
  it('fades the stars in from the forest', () => {
    expect(nightAmount(9000)).toBe(0);
    expect(nightAmount(9550)).toBeCloseTo(0.5, 6);
    expect(nightAmount(10000)).toBe(1);
  });
  it('scatters stars deterministically, never over the central text area', () => {
    const a = starField(16, 1);
    expect(a).toHaveLength(16);
    expect(starField(16, 1)).toEqual(a);
    for (const s of a) expect(s.x > 17 && s.x < 83 && s.y > 4).toBe(false);
  });
});

describe('nightFilter', () => {
  it('leaves daylight untouched and dims at night', () => {
    expect(nightFilter(0)).toBe('none');
    expect(nightFilter(1)).toBe('brightness(0.66) saturate(0.7) hue-rotate(-8deg)');
    expect(nightFilter(0.5)).toBe('brightness(0.83) saturate(0.85) hue-rotate(-4deg)');
  });
});
