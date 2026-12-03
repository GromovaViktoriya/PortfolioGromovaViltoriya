import { markPageReady } from '../shared/lib/pageReady';

/** Never keep the visitor waiting longer than this, whatever is still loading. */
const MAX_WAIT_MS = 10000;
/**
 * Nor shorter than this from the page's start: long enough to see the truck's wheel roll a couple of turns, and for
 * the rest of the page (everything that isn't loaded lazily) to come in behind it.
 */
export const MIN_SHOW_MS = 2200;
const FADE_MS = 400;

const onScreen = (img: HTMLImageElement): boolean => {
  const r = img.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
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

/** The whole page is in: the window's load event (every image, script and style that isn't lazy). */
const pageLoaded = (): Promise<void> =>
  document.readyState === 'complete' ? Promise.resolve() : new Promise((done) => window.addEventListener('load', () => done(), { once: true }));

const sleep = (ms: number): Promise<void> => new Promise((done) => window.setTimeout(done, Math.max(0, ms)));

/**
 * Hide the loader (index.html) once the art on the first screen — the sky, the landscape, the truck — the fonts and
 * the rest of the page are in, and it has been shown a while (MIN_SHOW_MS; not with reduced motion: its wheel stands
 * still there). Call after the first render, so the images are in the document.
 */
export const hideBootLoaderWhenLoaded = (): void => {
  const loader = document.getElementById('boot-loader');
  if (!loader) return;
  const images = [...document.images].filter((img) => !loader.contains(img) && onScreen(img));
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const art = Promise.all([...images.map(settled), document.fonts?.ready.then(() => {}), pageLoaded()]);
  const timeout = sleep(MAX_WAIT_MS);
  const shown = reduced ? Promise.resolve() : sleep(MIN_SHOW_MS - performance.now());
  void Promise.all([Promise.race([art, timeout]), shown]).then(() => {
    loader.dataset.leaving = '';
    loader.setAttribute('aria-hidden', 'true');
    markPageReady();
    window.setTimeout(() => loader.remove(), reduced ? 0 : FADE_MS);
  });
};
