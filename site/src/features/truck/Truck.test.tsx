import { createRef } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Truck } from './Truck';
import { Headlight } from './Headlight';
import { showFrame } from './FrameStack';
import { layout } from '../../world/layout';

const renderTruck = () =>
  render(<Truck innerRef={createRef()} wheelRefs={{ front: createRef(), rear: createRef() }} />);

const visible = (root: Element, actor: string) =>
  [...root.querySelectorAll<HTMLElement>(`[data-actor="${actor}"] > [data-frame]`)].filter((i) => i.style.opacity !== '0').map((i) => i.dataset.frame);

describe('Truck', () => {
  it('keeps the layout order: dust, body back, wheels, body front with the boxes and the cat on top', () => {
    const { container } = renderTruck();
    const truck = container.firstElementChild!;
    expect([...truck.children].map((c) => (c as HTMLElement).dataset.part)).toEqual(['dust', 'body-back', 'truck-wheel-rear', 'truck-wheel-front', 'body-front']);
    const front = truck.querySelector('[data-part="body-front"]')!;
    expect([...front.children].map((c) => (c as HTMLElement).dataset.part ?? (c as HTMLElement).dataset.actor)).toEqual([
      'truck-cab-overlay', 'cargo-html', 'cargo-css', 'cargo-js', 'cargo-git', 'cargo-react', 'truck-cargo-panel', 'cat-host',
    ]);
  });

  it('stacks every driver and cat frame with one visible each', () => {
    const { container } = renderTruck();
    expect(container.querySelectorAll('[data-actor="driver"] > [data-frame]')).toHaveLength(Object.keys(layout.truck.driver).length);
    expect(container.querySelectorAll('[data-actor="cat"] > [data-frame]')).toHaveLength(Object.keys(layout.truck.cat).length);
    expect(visible(container, 'driver')).toEqual(['idle']);
    expect(visible(container, 'cat')).toEqual(['idle']);
  });

  it('shows every box closed, with its open frame waiting', () => {
    const { container } = renderTruck();
    for (const box of ['html', 'css', 'js', 'git', 'react']) expect(visible(container, `cargo-${box}`)).toEqual(['closed']);
  });

  it('switches a frame by visibility, leaving exactly one shown', () => {
    const { container } = renderTruck();
    showFrame(container, 'cat', 'blink');
    expect(visible(container, 'cat')).toEqual(['blink']);
  });

  it('gives every image explicit width and height', () => {
    const { container } = renderTruck();
    for (const img of container.querySelectorAll('img')) {
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
    }
  });

  it('keeps the boxes where the PSD put them', () => {
    const { container } = renderTruck();
    const react = container.querySelector<HTMLImageElement>('[data-actor="cargo-react"] > [data-frame="closed"]')!;
    expect(react.style.left).toBe('223.8px');
  });
});

describe('Headlight', () => {
  it('starts switched off', () => {
    const { container } = render(<Headlight innerRef={createRef()} />);
    expect(container.querySelector<HTMLElement>('[data-part="headlight"]')!.style.opacity).toBe('0');
  });
});
