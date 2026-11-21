import { createRef } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Truck } from './Truck';

const renderTruck = () =>
  render(<Truck innerRef={createRef()} wheelRefs={{ front: createRef(), rear: createRef() }} headlightRef={createRef()} />);

describe('Truck', () => {
  it('draws its parts in one group, in layout order, boxes sorted by z', () => {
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

  it('starts with the headlights off', () => {
    const { container } = renderTruck();
    const light = container.querySelector<HTMLElement>('[data-part="headlight"]')!;
    expect(light.style.opacity).toBe('0');
  });
});
