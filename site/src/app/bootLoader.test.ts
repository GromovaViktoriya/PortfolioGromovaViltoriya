import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIN_SHOW_MS, hideBootLoaderWhenLoaded } from './bootLoader';

describe('hideBootLoaderWhenLoaded', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="boot-loader"></div>';
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('keeps the spinner up a while even when everything is in at once, then fades it out', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(300);
    hideBootLoaderWhenLoaded();
    const loader = document.getElementById('boot-loader')!;
    await vi.advanceTimersByTimeAsync(MIN_SHOW_MS - 300 - 50);
    expect(loader.dataset.leaving).toBeUndefined();
    await vi.advanceTimersByTimeAsync(100);
    expect(loader.dataset.leaving).toBe('');
    await vi.advanceTimersByTimeAsync(500);
    expect(document.getElementById('boot-loader')).toBeNull();
  });
});
