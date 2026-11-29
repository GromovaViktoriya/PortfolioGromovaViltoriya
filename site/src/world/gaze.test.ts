import { describe, expect, it } from 'vitest';
import { gazeFrame } from './gaze';

// dx, dy: cursor minus head in screen px (y grows downwards)
describe('gazeFrame', () => {
  it('looks ahead when the cursor is ahead of the truck', () => {
    expect(gazeFrame('driver', 300, 20, null)).toBe('idle');
    expect(gazeFrame('cat', 300, 20, null)).toBe('idle');
  });
  it('looks up-ahead, straight up, back, down — each with its own pose', () => {
    expect(gazeFrame('driver', 200, -200, null)).toBe('look-side-up');
    expect(gazeFrame('driver', 0, -300, null)).toBe('look-up');
    expect(gazeFrame('cat', 0, -300, null)).toBe('look-up');
    expect(gazeFrame('driver', -300, 0, null)).toBe('look-back');
    expect(gazeFrame('cat', -300, 0, null)).toBe('look-back');
    expect(gazeFrame('driver', 0, 300, null)).toBe('look-down');
    expect(gazeFrame('cat', 0, 300, null)).toBe('look-down');
  });
  it('turns to the viewer when the cursor is on the character or low and ahead', () => {
    expect(gazeFrame('driver', 10, 10, null)).toBe('turn');
    expect(gazeFrame('cat', 10, 10, null)).toBe('turn-front');
    expect(gazeFrame('driver', 200, 200, null)).toBe('turn');
  });
  it('keeps the current pose near a sector edge, so the head does not flicker', () => {
    // 25° is the edge between ahead and up-ahead for the driver: 28° would switch, but not from 'idle' with the margin
    const a = (deg: number) => [Math.cos((deg * Math.PI) / 180) * 300, -Math.sin((deg * Math.PI) / 180) * 300] as const;
    expect(gazeFrame('driver', ...a(28), null)).toBe('look-side-up');
    expect(gazeFrame('driver', ...a(28), 'idle')).toBe('idle');
    expect(gazeFrame('driver', ...a(40), 'idle')).toBe('look-side-up');
  });
});
