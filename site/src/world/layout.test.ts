import { describe, expect, it } from 'vitest';
import { layout, srcSetOf } from './layout';
import raw from '../../../assets-build/layout.json';
import extra from '../../../assets-build/character-frames.json';

describe('layout', () => {
  it('describes a 12552px world with 8 panorama tiles, all with 2x', () => {
    expect(layout.world.width).toBe(12552);
    expect(layout.panorama).toHaveLength(8);
    for (const tile of layout.panorama) expect(tile.file2x).toBeTruthy();
  });

  it('draws the truck as one group in a fixed order', () => {
    expect(layout.truck.order).toEqual([
      'truck-body', 'driver', 'truck-wheel-rear', 'truck-wheel-front',
      'truck-cab-overlay', 'cargo', 'truck-cargo-panel', 'cat',
    ]);
  });

  it('puts every world layer on one of two planes and has all tunnel pieces', () => {
    for (const l of layout.layers) expect(['behind-truck', 'front-of-truck']).toContain(l.plane);
    const ids = layout.layers.map((l) => l.id);
    for (const id of ['tunnel-hill-cover', 'tunnel-entry-arch-left', 'tunnel-entry-arch-right',
      'tunnel-exit-arch-left', 'tunnel-exit-arch-right']) expect(ids).toContain(id);
  });
});

describe('srcSetOf', () => {
  const base = { density2x: 2, x: 0, y: 0, w: 1, h: 1 };
  it('lists 1x and 2x files under /assets', () => {
    expect(srcSetOf({ ...base, file: 'a.webp', file2x: 'a@2x.webp' })).toBe('/assets/a.webp 1x, /assets/a@2x.webp 2x');
  });
  it('lists only 1x when there is no 2x file', () => {
    expect(srcSetOf({ ...base, file: 'a.webp', file2x: null })).toBe('/assets/a.webp 1x');
  });
});

describe('cat frames', () => {
  it('nudge the exports that sit off the rest pose back onto its body, so a tail flick or a head turn never makes the cat hop', () => {
    const cat = layout.truck.cat;
    const src = { ...raw.truck.cat, ...extra.cat } as Record<string, { x: number; y: number }>;
    // measured at 4x by matching each frame's body (without the tail) to cat-idle
    expect(cat.turn.x).toBeCloseTo(src.turn.x - 1.75, 2);
    expect(cat.turn.y).toBeCloseTo(src.turn.y - 1, 2);
    expect(cat['look-up'].y).toBeCloseTo(src['look-up'].y - 0.5, 2);
    expect(cat.idle).toEqual(src.idle);
    expect(cat['tongue-out']).toEqual(src['tongue-out']);
  });

  it('flick the tail on the rest pose itself (scripts/build-cat-tail.py): same box as idle, so only the tail moves', () => {
    const cat = layout.truck.cat;
    expect(cat['tail-twist'].file2x).toBe('cat/cat-tail-flick@2x.webp');
    expect({ x: cat['tail-twist'].x, y: cat['tail-twist'].y, w: cat['tail-twist'].w, h: cat['tail-twist'].h }).toEqual({ x: cat.idle.x, y: cat.idle.y, w: cat.idle.w, h: cat.idle.h });
  });
});

describe('new character poses', () => {
  it('include the cat jump, the head turns and Viktoriya looking around, each with a 2x file', () => {
    for (const k of ['pre-crouch', 'crouch', 'jump', 'land-start', 'pre-land', 'land', 'look-up', 'look-back', 'look-down']) {
      expect(layout.truck.cat[k]?.file2x, k).toMatch(/@2x\.webp$/);
    }
    for (const k of ['look-up', 'look-side-up', 'look-down', 'look-back']) expect(layout.truck.driver[k]?.file2x, k).toMatch(/@2x\.webp$/);
  });
  it('places the head turns on the rest pose (same paws line)', () => {
    const { idle } = layout.truck.cat;
    for (const k of ['look-up', 'look-back', 'look-down']) {
      const p = layout.truck.cat[k];
      expect(p.x, k).toBeCloseTo(idle.x, 0);
      // within a px: the export nudges each pose so its body matches the rest pose pixel for pixel
      expect(Math.abs(p.y + p.h - (idle.y + idle.h)), k).toBeLessThanOrEqual(1);
    }
  });
});
