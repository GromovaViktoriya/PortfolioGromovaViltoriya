import { describe, expect, it } from 'vitest';
import { dustFrame, dustOpacity, introOffset, swayStep, swayTransform } from './motion';

describe('body sway', () => {
  it('settles back to level with no acceleration', () => {
    let s = { angle: 0.6, v: 0 };
    for (let i = 0; i < 240; i++) s = swayStep(s, 0, 1 / 60);
    expect(Math.abs(s.angle)).toBeLessThan(0.01);
  });
  it('leans against acceleration but never past 0.8° and 2 px', () => {
    let s = { angle: 0, v: 0 };
    for (let i = 0; i < 120; i++) s = swayStep(s, 100000, 1 / 60);
    const t = swayTransform(s);
    expect(t.rotateDeg).toBeLessThan(0);
    expect(Math.abs(t.rotateDeg)).toBeLessThanOrEqual(0.8);
    expect(t.dyPx).toBeGreaterThanOrEqual(0);
    expect(t.dyPx).toBeLessThanOrEqual(2);
  });
});

describe('dust', () => {
  it('fades in with speed: none below 40, half at 320, full from 600 world px/s', () => {
    expect(dustOpacity(0)).toBe(0);
    expect(dustOpacity(40)).toBe(0);
    expect(dustOpacity(320)).toBeCloseTo(0.5, 5);
    expect(dustOpacity(600)).toBe(1);
    expect(dustOpacity(5000)).toBe(1);
  });
  it('cycles four frames at 12 fps', () => {
    expect([0, 84, 167, 250, 334].map(dustFrame)).toEqual([0, 1, 2, 3, 0]);
  });
});

describe('introOffset', () => {
  it('starts fully off-screen, ends in place and never goes back', () => {
    expect(introOffset(0)).toBe(1);
    expect(introOffset(1)).toBe(0);
    let prev = 1;
    for (let t = 0.05; t <= 1; t += 0.05) {
      const v = introOffset(t);
      expect(v).toBeLessThanOrEqual(prev);
      prev = v;
    }
  });
});
