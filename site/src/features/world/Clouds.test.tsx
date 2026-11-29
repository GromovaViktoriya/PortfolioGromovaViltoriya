import { createRef } from 'react';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Clouds } from './Clouds';
import { createCloudDrift } from './cloudDrift';
import { CLOUDS } from '../../world/clouds';

const xOf = (img: HTMLElement) => Number(/translate3d\((-?[\d.]+)px/.exec(img.style.transform)?.[1]);

describe('Clouds', () => {
  afterEach(() => vi.useRealTimers());

  it('draws every sunset cloud, decorative only', () => {
    const { container } = render(<Clouds innerRef={createRef()} />);
    expect(container.querySelectorAll('img')).toHaveLength(CLOUDS.length);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('drifts the clouds left over time and fades them out at night', () => {
    vi.useFakeTimers();
    let t = 0;
    const { container } = render(<Clouds innerRef={createRef()} />);
    const el = container.firstElementChild as HTMLElement;
    const drift = createCloudDrift(el, { reduced: () => false, now: () => t });
    drift.update(0, 1, 1440, 0);
    const img = el.querySelectorAll<HTMLElement>('img')[4];
    const x0 = xOf(img);
    t += 5000;
    vi.advanceTimersByTime(5000);
    expect(xOf(img)).toBeLessThan(x0);
    drift.update(0, 1, 1440, 1);
    expect(el.style.opacity).toBe('0');
    drift.destroy();
  });

  it('stands still under reduced motion (only the camera moves them)', () => {
    vi.useFakeTimers();
    let t = 0;
    const { container } = render(<Clouds innerRef={createRef()} />);
    const el = container.firstElementChild as HTMLElement;
    const drift = createCloudDrift(el, { reduced: () => true, now: () => t });
    drift.update(0, 1, 1440, 0);
    const img = el.querySelectorAll<HTMLElement>('img')[4];
    const x0 = xOf(img);
    t += 5000;
    vi.advanceTimersByTime(5000);
    expect(xOf(img)).toBe(x0);
    drift.destroy();
  });

  it('does not jump after the tab was hidden for a while', () => {
    vi.useFakeTimers();
    let t = 0;
    const { container } = render(<Clouds innerRef={createRef()} />);
    const el = container.firstElementChild as HTMLElement;
    const drift = createCloudDrift(el, { reduced: () => false, now: () => t });
    drift.update(0, 1, 1440, 0);
    const img = el.querySelectorAll<HTMLElement>('img')[4];
    const x0 = xOf(img);
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    t += 60000;
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    drift.update(0, 1, 1440, 0);
    expect(Math.abs(xOf(img) - x0)).toBeLessThan(20);
    drift.destroy();
  });
});
