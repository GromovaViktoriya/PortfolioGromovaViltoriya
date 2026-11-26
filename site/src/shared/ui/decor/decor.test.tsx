import { render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { burstSegments } from './burstSegments';
import { Burst } from './Burst';
import { SlashBars } from './SlashBars';

describe('burstSegments', () => {
  it('draws three rays around the centre, the middle one longest', () => {
    const segs = burstSegments(0);
    expect(segs).toHaveLength(3);
    segs[1].forEach((v, i) => expect(v).toBeCloseTo([38, 30, 58, 30][i], 6));
    for (const [x1, y1] of segs) expect(Math.hypot(x1 - 30, y1 - 30)).toBeCloseTo(8, 6);
    const len = ([x1, y1, x2, y2]: number[]) => Math.hypot(x2 - x1, y2 - y1);
    expect(len(segs[0])).toBeCloseTo(16, 6);
    expect(len(segs[2])).toBeCloseTo(16, 6);
  });
});

describe('decor components', () => {
  it('hides the burst from assistive tech', () => {
    const anchor = createRef<HTMLSpanElement>();
    const { container } = render(<div><span ref={anchor}>x</span><Burst anchor={anchor} corner="tr" dx={0} dy={0} angle={-40} /></div>);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws a cream halo under each bar only when asked', () => {
    const anchor = createRef<HTMLSpanElement>();
    const bars: Array<[number, number, number, number, number]> = [[6, -59, 35, 11, 30], [27, -45, 37, 11, 40]];
    const plain = render(<div><span ref={anchor}>x</span><SlashBars anchor={anchor} from="center" bars={bars} /></div>);
    expect(plain.container.querySelectorAll('rect')).toHaveLength(2);
    plain.unmount();
    const halo = render(<div><span ref={anchor}>x</span><SlashBars anchor={anchor} from="center" bars={bars} halo /></div>);
    expect(halo.container.querySelectorAll('rect')).toHaveLength(4);
  });

  it('inherits visibility so hidden stop blocks hide their decor too', () => {
    const anchor = createRef<HTMLSpanElement>();
    const { container } = render(
      <div>
        <span ref={anchor}>x</span>
        <Burst anchor={anchor} corner="tr" dx={0} dy={0} angle={-40} />
        <SlashBars anchor={anchor} from="center" bars={[[0, 0, 10, 4, 0]]} />
      </div>,
    );
    for (const el of container.querySelectorAll<HTMLElement>('span[aria-hidden="true"]')) {
      expect(el.style.visibility).not.toBe('visible');
    }
  });

  it('stays on its anchor inside a scaled-down card', () => {
    // card drawn at 82%: on screen everything is 0.82× its layout size
    const rect = (l: number, t: number, w: number, h: number) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h, x: l, y: t, toJSON: () => ({}) }) as DOMRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.dataset.card !== undefined) return rect(0, 0, 820, 410);
      if (this.dataset.anchor !== undefined) return rect(82, 41, 82, 41);
      return rect(0, 0, 0, 0);
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.dataset.card !== undefined ? 1000 : 0;
    });
    const anchor = createRef<HTMLSpanElement>();
    const { container } = render(
      <div data-card="">
        <span data-anchor="" ref={anchor}>x</span>
        <Burst anchor={anchor} corner="tr" dx={0} dy={0} angle={-40} />
      </div>,
    );
    const burst = container.querySelector<HTMLElement>('span[aria-hidden="true"]')!;
    // anchor's right edge in layout px is 164 / 0.82 = 200; the 60px burst box is centred on it
    expect(parseFloat(burst.style.left)).toBeCloseTo(170, 0);
    expect(parseFloat(burst.style.top)).toBeCloseTo(20, 0);
    vi.restoreAllMocks();
  });
});
