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

describe('switching modes', () => {
  it('starts the other mode at the top of the page', async () => {
    const { act, render: r, screen: sc } = await import('@testing-library/react');
    const { vi } = await import('vitest');
    const { ViewModeProvider, useViewMode } = await import('./ViewModeProvider');
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true });
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const Toggle = () => {
      const { mode, setMode } = useViewMode();
      return <button type="button" onClick={() => setMode(mode === 'ride' ? 'quick' : 'ride')}>{mode}</button>;
    };
    r(<ViewModeProvider><Toggle /></ViewModeProvider>);
    scrollTo.mockClear();
    act(() => sc.getByRole('button').click());
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockRestore();
  });
});
