import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveViewMode } from './viewMode';
import App from '../App';

describe('resolveViewMode', () => {
  it('rides on a large screen by default', () => {
    expect(resolveViewMode({ stored: null, reducedMotion: false, vw: 1440, vh: 900 })).toEqual({ mode: 'ride', forced: false });
  });
  it('starts in quick view with reduced motion, but the visitor can switch back', () => {
    expect(resolveViewMode({ stored: null, reducedMotion: true, vw: 1440, vh: 900 })).toEqual({ mode: 'quick', forced: false });
    expect(resolveViewMode({ stored: 'ride', reducedMotion: true, vw: 1440, vh: 900 })).toEqual({ mode: 'ride', forced: false });
  });
  it('forces quick view on narrow or short windows', () => {
    expect(resolveViewMode({ stored: null, reducedMotion: false, vw: 1023, vh: 900 })).toEqual({ mode: 'quick', forced: true });
    expect(resolveViewMode({ stored: 'ride', reducedMotion: false, vw: 1366, vh: 599 })).toEqual({ mode: 'quick', forced: true });
  });
});

describe('App shell', () => {
  const w = window.innerWidth;
  afterEach(() => { window.innerWidth = w; });

  it('does not mount the ride on a phone', () => {
    window.innerWidth = 390;
    const { container } = render(<App />);
    expect(container.querySelector('[aria-label="Viktoriya\'s road"]')).toBeNull();
    expect(container.querySelector('[data-quick]')).not.toBeNull();
  });
});
