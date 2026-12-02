import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  document.getElementById('boot-loader')?.remove();
  vi.resetModules();
});

describe('pageReady', () => {
  it('without a loader in the page runs at once', async () => {
    const { whenPageReady } = await import('./pageReady');
    const fn = vi.fn();
    whenPageReady(fn);
    expect(fn).toHaveBeenCalledOnce();
  });

  it('while the loader shows, waits for it to leave; a cancelled wait never runs', async () => {
    const loader = document.createElement('div');
    loader.id = 'boot-loader';
    document.body.appendChild(loader);
    const { markPageReady, whenPageReady } = await import('./pageReady');
    const fn = vi.fn();
    const dropped = vi.fn();
    whenPageReady(fn);
    whenPageReady(dropped)();
    expect(fn).not.toHaveBeenCalled();
    markPageReady();
    expect(fn).toHaveBeenCalledOnce();
    expect(dropped).not.toHaveBeenCalled();
  });
});
