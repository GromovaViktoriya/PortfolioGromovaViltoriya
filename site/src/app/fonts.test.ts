import { afterEach, describe, expect, it, vi } from 'vitest';
import { FACES, warmFonts } from './fonts';

describe('warmFonts', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches every face, cyrillic and latin, before any text uses it (About’s role bubble is Onest 600)', () => {
    const load = vi.fn(() => Promise.resolve([]));
    Object.defineProperty(document, 'fonts', { value: { load }, configurable: true });
    warmFonts();
    expect(load).toHaveBeenCalledTimes(FACES.length);
    expect(load).toHaveBeenCalledWith('600 16px "Onest"', expect.stringMatching(/[a-z].*[а-я]/i));
    // the arrow sits in a subset of its own: without it the bubble's arrow still swapped fonts as About opened
    expect(load).toHaveBeenCalledWith('600 16px "Onest"', expect.stringContaining('→'));
    expect(FACES).toContainEqual(['Onest', 600]);
  });

  it('does nothing where the font loading API is missing', () => {
    Object.defineProperty(document, 'fonts', { value: undefined, configurable: true });
    expect(() => warmFonts()).not.toThrow();
  });
});
