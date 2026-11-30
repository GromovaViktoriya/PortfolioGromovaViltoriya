import { afterEach, describe, expect, it, vi } from 'vitest';
import { createArrowDrive } from './arrowDrive';

const press = (key: string, target: EventTarget = document.body, extra: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra });
  target.dispatchEvent(e);
  return e;
};

describe('driving with the arrow keys', () => {
  let off: (() => void) | null = null;
  afterEach(() => off?.());

  it('→ drives forward and ← back', () => {
    const scrollBy = vi.fn();
    off = createArrowDrive({ scrollBy, enabled: () => true });
    expect(press('ArrowRight').defaultPrevented).toBe(true);
    press('ArrowLeft');
    expect(scrollBy.mock.calls.map(([d]) => Math.sign(d))).toEqual([1, -1]);
  });

  it('leaves the keys alone in text fields, on range sliders, with modifiers or when the ride is locked', () => {
    const scrollBy = vi.fn();
    let enabled = true;
    off = createArrowDrive({ scrollBy, enabled: () => enabled });
    const input = document.createElement('input');
    document.body.append(input);
    press('ArrowRight', input);
    const range = document.createElement('input');
    range.type = 'range';
    document.body.append(range);
    press('ArrowRight', range);
    press('ArrowRight', document.body, { altKey: true });
    enabled = false;
    press('ArrowRight');
    expect(scrollBy).not.toHaveBeenCalled();
    input.remove();
    range.remove();
  });
});
