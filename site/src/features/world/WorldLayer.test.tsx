import { createRef } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WorldLayer } from './WorldLayer';

const ids = (c: HTMLElement) => [...c.querySelectorAll('img')].map((i) => i.dataset.id);

describe('WorldLayer', () => {
  it('draws the 8 panorama tiles first, then the props behind the truck', () => {
    const { container } = render(<WorldLayer plane="behind-truck" includePanorama innerRef={createRef()} />);
    const list = ids(container);
    expect(list.slice(0, 8)).toEqual(['panorama-01', 'panorama-02', 'panorama-03', 'panorama-04',
      'panorama-05', 'panorama-06', 'panorama-07', 'panorama-08']);
    expect(list).not.toContain('tunnel-hill-cover');
    expect(list).toContain('tunnel-entry-arch-left');
    expect(list).not.toContain('tunnel-entry-arch-right');
  });

  it('draws the hill over the tunnel in front of the truck, under the front arch halves', () => {
    const { container } = render(<WorldLayer plane="front-of-truck" innerRef={createRef()} />);
    const list = ids(container);
    expect(list).toContain('tunnel-entry-arch-right');
    expect(list.indexOf('tunnel-hill-cover')).toBeGreaterThanOrEqual(0);
    expect(list.indexOf('tunnel-hill-cover')).toBeLessThan(list.indexOf('tunnel-entry-arch-right'));
    expect(list).not.toContain('panorama-01');
  });

  it('keeps negative world positions (apple tree past the left edge)', () => {
    const { container } = render(<WorldLayer plane="behind-truck" innerRef={createRef()} />);
    const tree = container.querySelector<HTMLImageElement>('[data-id="apple-tree"]')!;
    expect(tree.style.left).toBe('-137px');
  });

  it('overlaps panorama tiles by 1px so no seam shows between them', () => {
    const { container } = render(<WorldLayer plane="behind-truck" includePanorama innerRef={createRef()} />);
    const tiles = [...container.querySelectorAll<HTMLImageElement>('[data-id^="panorama-"]')];
    expect(tiles[0].style.width).toBe('1570px');
    expect(tiles[6].style.width).toBe('1570px');
    expect(tiles[7].style.width).toBe(`${12552 - 7 * 1569}px`);
  });

  it('loads the first two tiles with high priority', () => {
    const { container } = render(<WorldLayer plane="behind-truck" includePanorama innerRef={createRef()} />);
    const tiles = container.querySelectorAll('img');
    expect(tiles[0].getAttribute('fetchpriority')).toBe('high');
    expect(tiles[1].getAttribute('fetchpriority')).toBe('high');
    expect(tiles[2].getAttribute('fetchpriority')).not.toBe('high');
  });

  it('loads every tile up front instead of lazily (the stage clips them off-screen)', () => {
    const { container } = render(<WorldLayer plane="behind-truck" includePanorama innerRef={createRef()} />);
    for (const tile of container.querySelectorAll('[data-id^="panorama-"]')) expect(tile.getAttribute('loading')).not.toBe('lazy');
  });
});
