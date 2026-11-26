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
});
