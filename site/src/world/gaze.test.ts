import { describe, expect, it } from 'vitest';
import { gazeFrame } from './gaze';

// dx, dy: cursor minus head in screen px (y grows downwards)
describe('gazeFrame', () => {
  for (const actor of ['driver', 'cat'] as const) {
    it(`${actor}: looks ahead, up, back or down — only those four`, () => {
      expect(gazeFrame(actor, 300, 20, null)).toBe('idle');
      expect(gazeFrame(actor, 0, -300, null)).toBe('look-up');
      expect(gazeFrame(actor, -300, 0, null)).toBe('look-back');
      expect(gazeFrame(actor, 0, 300, null)).toBe('look-down');
      expect(gazeFrame(actor, 200, 250, null)).toBe('look-down');
    });

    it(`${actor}: never turns to the viewer, even with the cursor right on it`, () => {
      const seen = new Set<string>();
      for (let deg = 0; deg < 360; deg += 5) {
        for (const r of [10, 50, 300]) {
          const a = (deg * Math.PI) / 180;
          seen.add(gazeFrame(actor, Math.cos(a) * r, -Math.sin(a) * r, null));
        }
      }
      expect([...seen].sort()).toEqual(actor === 'driver' ? ['idle', 'look-back', 'look-down', 'look-side-up', 'look-up'] : ['idle', 'look-back', 'look-down', 'look-up']);
    });
  }

  it('Viktoriya looks up over her shoulder (look-side-up) between up and back — up-left of her', () => {
    const at = (deg: number) => [Math.cos((deg * Math.PI) / 180) * 300, -Math.sin((deg * Math.PI) / 180) * 300] as const;
    for (const deg of [105, 118, 140]) expect(gazeFrame('driver', ...at(deg), null), `${deg}°`).toBe('look-side-up');
    for (const deg of [50, 70, 90]) expect(gazeFrame('driver', ...at(deg), null), `${deg}°`).toBe('look-up');
    expect(gazeFrame('driver', ...at(170), null)).toBe('look-back');
    expect(gazeFrame('driver', ...at(10), null)).toBe('idle');
    expect(gazeFrame('cat', ...at(118), null)).not.toBe('look-side-up');
  });

  it('keeps the current pose near a sector edge, so the head does not flicker', () => {
    const a = (deg: number) => [Math.cos((deg * Math.PI) / 180) * 300, -Math.sin((deg * Math.PI) / 180) * 300] as const;
    for (const actor of ['driver', 'cat'] as const) {
      expect(gazeFrame(actor, ...a(48), null)).toBe('look-up');
      expect(gazeFrame(actor, ...a(48), 'idle')).toBe('idle');
      expect(gazeFrame(actor, ...a(60), 'idle')).toBe('look-up');
    }
  });
});
