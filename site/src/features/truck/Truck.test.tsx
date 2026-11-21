import { createRef } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Truck } from './Truck';
import { Headlight } from './Headlight';

const renderTruck = () =>
  render(<Truck innerRef={createRef()} wheelRefs={{ front: createRef(), rear: createRef() }} />);

describe('Truck', () => {
  it('draws its parts in one group, in layout order, boxes sorted by z as in the PSD', () => {
    const { container } = renderTruck();
    const parts = [...container.querySelectorAll('img')].map((i) => i.dataset.part);
    expect(parts).toEqual([
      'truck-body', 'driver', 'truck-wheel-rear', 'truck-wheel-front', 'truck-cab-overlay',
      'cargo-html', 'cargo-css', 'cargo-js', 'cargo-git', 'cargo-react', 'truck-cargo-panel', 'cat',
    ]);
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
    const react = container.querySelector<HTMLImageElement>('[data-part="cargo-react"]')!;
    expect(react.style.left).toBe('223.8px');
  });

});

describe('Headlight', () => {
  it('starts switched off', () => {
    const { container } = render(<Headlight innerRef={createRef()} />);
    expect(container.querySelector<HTMLElement>('[data-part="headlight"]')!.style.opacity).toBe('0');
  });
});
