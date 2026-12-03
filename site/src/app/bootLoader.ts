import { markPageReady } from '../shared/lib/pageReady';

/** Never keep the visitor waiting longer than this, whatever is still loading. */
const MAX_WAIT_MS = 10000;
const FADE_MS = 400;

const onScreen = (img: HTMLImageElement): boolean => {
  const r = img.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
};

/** Run `fn` after `n` frames have been drawn (at once where frames aren't drawn, as in tests). */
const afterFrames = (n: number, fn: () => void): void => {
  if (n <= 0 || typeof window.requestAnimationFrame !== 'function') return fn();
  window.requestAnimationFrame(() => afterFrames(n - 1, fn));
};

/** Loaded and decoded, so it paints the moment the loader leaves (a broken image counts as done). */
const settled = (img: HTMLImageElement): Promise<void> => {
  const loaded = img.complete
    ? Promise.resolve()
    : new Promise<void>((done) => {
      img.addEventListener('load', () => done(), { once: true });
      img.addEventListener('error', () => done(), { once: true });
    });
  return loaded.then(() => img.decode?.()).catch(() => {});
};

/**
 * Hide the loader (index.html) once the art on the first screen — the sky, the landscape, the truck — and the fonts
 * are in. Call after the first render, so the images are in the document.
 */
export const hideBootLoaderWhenLoaded = (): void => {
  const loader = document.getElementById('boot-loader');
  if (!loader) return;
  const images = [...document.images].filter((img) => !loader.contains(img) && onScreen(img));
  const art = Promise.all([...images.map(settled), document.fonts?.ready.then(() => {})]);
  const timeout = new Promise<void>((done) => window.setTimeout(done, MAX_WAIT_MS));
  void Promise.race([art, timeout]).then(() => {
    // the site is drawn first, still under the loader, so the fade shows it whole and runs without a hitch
    loader.dataset.reveal = '';
    afterFrames(2, () => {
      loader.dataset.leaving = '';
      loader.setAttribute('aria-hidden', 'true');
      markPageReady();
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      window.setTimeout(() => loader.remove(), reduced ? 0 : FADE_MS);
    });
  });
};
