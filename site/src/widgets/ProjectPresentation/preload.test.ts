import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetPreload, preloadProjectImages, projectImages } from './preload';
import { ui } from '../../shared/assets/ui';

describe('project scene preloading', () => {
  afterEach(() => {
    forgetPreload();
    vi.unstubAllGlobals();
  });

  it('lists the landscape, the device frames, screens, recording posters and decor — never the recordings', () => {
    const list = projectImages();
    expect(list.slice(0, 6)).toEqual(Object.values(ui.projects.scene)); // the shared scene first
    for (const src of [ui.projects.scene.mountains, ui.projects.mock.phone, ui.projects.mock.laptop, '/assets/videos/ritm/ritm-home-poster.webp']) {
      expect(list).toContain(src);
    }
    expect(list.some((s) => /\.(webm|mp4)$/.test(s))).toBe(false);
    expect(new Set(list).size).toBe(list.length);
  });

  it('fetches each picture once, at most three at a time', async () => {
    const asked: string[] = [];
    let open = 0;
    let most = 0;
    class FakeImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      decoding = '';
      set src(v: string) {
        asked.push(v);
        open++;
        most = Math.max(most, open);
        setTimeout(() => { open--; this.onload?.(); }, 1);
      }
    }
    vi.stubGlobal('Image', FakeImage);
    await preloadProjectImages();
    await preloadProjectImages(); // a second call does nothing
    expect(asked).toEqual(projectImages());
    expect(most).toBeLessThanOrEqual(3);
  });
});
