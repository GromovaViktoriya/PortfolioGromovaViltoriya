import { CLOUDS, cloudX } from '../../world/clouds';

interface Opts { reduced: () => boolean; now?: () => number }

/**
 * Moves the sunset clouds: the ride calls update() with the camera on every frame; between frames a light
 * animation loop keeps them drifting left. The loop runs only while the clouds are visible (not at night,
 * tab visible, motion allowed).
 */
export const createCloudDrift = (el: HTMLElement, { reduced, now = () => performance.now() }: Opts) => {
  const imgs = [...el.querySelectorAll<HTMLElement>('img')];
  let cam = { x: 0, s: 1, vw: 1440 };
  let visible = true;
  let raf = 0;
  /** drift time in s, counted only while the tab is visible (no jump after a long hidden spell) */
  let drift = 0;
  let last = now();
  const advance = () => {
    const t = now();
    if (!document.hidden) drift += (t - last) / 1000;
    last = t;
  };

  const paint = () => {
    advance();
    const t = reduced() ? 0 : drift;
    imgs.forEach((img, i) => { img.style.transform = `translate3d(${cloudX(CLOUDS[i], cam.x, cam.s, t, cam.vw).toFixed(1)}px,0,0)`; });
  };
  const loop = () => {
    raf = 0;
    paint();
    if (visible && !reduced() && !document.hidden) raf = window.requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf && visible && !reduced() && !document.hidden) raf = window.requestAnimationFrame(loop); };
  const onVisibility = () => { if (document.hidden) advance(); else last = now(); wake(); };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    /** camera (world px), scale, viewport width, night amount (0 day … 1 night) */
    update(cameraX: number, s: number, vw: number, night: number) {
      cam = { x: cameraX, s, vw };
      el.style.setProperty('--s', String(s));
      const o = Math.max(0, 1 - night * 1.4);
      el.style.opacity = o.toFixed(2);
      visible = o > 0;
      paint();
      wake();
    },
    destroy() {
      if (raf) window.cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
};
