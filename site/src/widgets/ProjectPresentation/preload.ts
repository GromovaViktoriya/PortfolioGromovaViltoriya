import { projects } from '../../shared/content/projects';
import { ui } from '../../shared/assets/ui';
import { whenPageReady } from '../../shared/lib/pageReady';
import { MOCKS } from './mockGeometry';

/**
 * Everything a project's scene shows, in the order it is needed: the shared landscape and sky, the device
 * frames, then each project's own pictures (screens, recording posters, decor). Recordings themselves are not
 * fetched ahead: they are large and start only once their device is on screen (DeviceMock).
 */
export const projectImages = (): string[] => {
  const shared = [...Object.values(ui.projects.scene), ...Object.values(MOCKS).map((m) => m.img), ui.sticker.starGoldLarge, ui.sticker.starGoldSmall];
  const own = projects.flatMap((p) => [
    ...p.devices.flatMap((d) => [...d.shots, ...(d.videos ?? []).map((v) => `${v}-poster.webp`)]),
    p.decor,
    ...p.extras.map((e) => e.src),
  ]);
  return [...new Set([...shared, ...own])];
};

/** a few at a time, at low priority: the ride itself always comes first */
const AT_ONCE = 3;

const fetchImage = (src: string): Promise<void> =>
  new Promise((done) => {
    const img = new Image();
    (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'low';
    img.decoding = 'async';
    img.onload = () => done();
    img.onerror = () => done();
    img.src = src;
  });

let started = false;

/** Fetch the project scenes' pictures in the background (once), so a project opens with everything cached. */
export const preloadProjectImages = (): Promise<void> => {
  if (started) return Promise.resolve();
  started = true;
  const queue = projectImages();
  const worker = async () => {
    for (let src = queue.shift(); src; src = queue.shift()) await fetchImage(src);
  };
  return Promise.all(Array.from({ length: AT_ONCE }, worker)).then(() => {});
};

/** Not on a data saver, and not in the quick view on a phone (there the projects are part of the page anyway). */
const worthIt = (): boolean => {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return !saveData && document.documentElement.dataset.view !== 'quick';
};

/** After the first screen is in and the browser is idle, warm the project scenes. */
export const schedulePreload = (): void => {
  whenPageReady(() => {
    const idle = (window as Window & { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const go = () => { if (worthIt()) void preloadProjectImages(); };
    if (idle) idle(go, { timeout: 4000 });
    else window.setTimeout(go, 1500);
  });
};

/** Tests start afresh. */
export const forgetPreload = (): void => { started = false; };
