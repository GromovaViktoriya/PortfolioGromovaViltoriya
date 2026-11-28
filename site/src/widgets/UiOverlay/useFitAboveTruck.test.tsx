import { act, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFitAboveTruck } from './useFitAboveTruck';

const Box = () => {
  const ref = useRef<HTMLDivElement>(null);
  const k = useFitAboveTruck(ref, 'skills');
  return <div ref={ref} data-k={k} />;
};

describe('useFitAboveTruck', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('refits when the block size changes (e.g. after a language switch)', () => {
    let notify: () => void = () => {};
    vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { notify = cb; } observe() {} disconnect() {} });
    Object.defineProperty(window, 'innerWidth', { value: 1366, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 650, configurable: true });
    let h = 300;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => h);
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(92);
    const { container } = render(<Box />);
    expect(container.firstElementChild).toHaveAttribute('data-k', '1');
    h = 400;
    act(() => notify());
    expect(Number(container.firstElementChild!.getAttribute('data-k'))).toBeLessThan(1);
    vi.restoreAllMocks();
  });

  it('only blocks standing over the truck (or the cat on its roof) have to clear it', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true });
    document.documentElement.style.width = '1440px';
    const rects: Record<string, [number, number, number, number]> = {
      host: [0, 100, 1440, 1000],
      left: [150, 100, 500, 300], // the title column above the truck: ends high
      right: [700, 100, 1300, 1000], // the panel: deep, but to the right of the truck
    };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const [l, t, r, b] = rects[this.dataset.box ?? 'host'];
      return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t, x: l, y: t, toJSON: () => ({}) } as DOMRect;
    });
    const Fit = () => {
      const ref = useRef<HTMLDivElement>(null);
      const k = useFitAboveTruck(ref, 'skills');
      return (
        <div ref={ref} data-k={k} data-box="host">
          <div data-appear="" data-box="left" />
          <div data-appear="" data-box="right" />
        </div>
      );
    };
    const { container } = render(<Fit />);
    expect(container.firstElementChild).toHaveAttribute('data-k', '1');
    rects.left = [150, 100, 500, 1000]; // now the column over the truck reaches down into it
    act(() => window.dispatchEvent(new Event('resize')));
    expect(Number(container.firstElementChild!.getAttribute('data-k'))).toBeLessThan(1);
    vi.restoreAllMocks();
  });
});
