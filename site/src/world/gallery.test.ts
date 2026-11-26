import { describe, expect, it } from 'vitest';
import { GALLERY_SLOTS, litPoster } from './gallery';

describe('litPoster', () => {
  it('lights nothing before the gallery', () => {
    expect(litPoster(2150)).toBe(-1);
  });
  it('lights the poster just ahead of the truck nose', () => {
    expect(litPoster(GALLERY_SLOTS[0] - 484 - 300)).toBe(0);
    expect(litPoster(GALLERY_SLOTS[1] - 484)).toBe(1);
  });
  it('switches the last one off once the truck has passed it', () => {
    expect(litPoster(GALLERY_SLOTS[2] - 484 + 50)).toBe(-1);
  });
});
