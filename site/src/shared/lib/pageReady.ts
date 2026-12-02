/**
 * The page is "ready" once the loader (index.html, app/bootLoader.ts) starts to leave: the first screen's art is
 * in. Things the visitor should see from their start — the truck driving in — wait for it. Without a loader in
 * the document (tests, a page that lost it) the page counts as ready.
 */
let ready = false;
const waiting = new Set<() => void>();

export const isPageReady = (): boolean => ready || !document.getElementById('boot-loader');

/** Run `fn` once the page is ready (at once if it is); returns a cancel. */
export const whenPageReady = (fn: () => void): (() => void) => {
  if (isPageReady()) {
    fn();
    return () => {};
  }
  waiting.add(fn);
  return () => { waiting.delete(fn); };
};

export const markPageReady = (): void => {
  if (ready) return;
  ready = true;
  const fns = [...waiting];
  waiting.clear();
  fns.forEach((fn) => fn());
};
