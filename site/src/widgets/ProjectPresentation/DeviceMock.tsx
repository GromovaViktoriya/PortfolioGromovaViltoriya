import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Device } from '../../shared/content/projects';
import { MOCKS, mirrorQuad, quadMatrix, type Quad } from './mockGeometry';
import css from './DeviceMock.module.scss';

const REDUCED = '(prefers-reduced-motion: reduce)';
const useReduced = () =>
  useSyncExternalStore(
    (fn) => {
      const m = window.matchMedia?.(REDUCED);
      m?.addEventListener('change', fn);
      return () => m?.removeEventListener('change', fn);
    },
    () => window.matchMedia?.(REDUCED).matches ?? false,
    () => false,
  );

/** A looping screen recording that plays only while it is on screen (several mocks may be mounted at once). */
const ScreenVideo = ({ base }: { base: string }) => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.play().catch(() => {});
      else el.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <video ref={ref} className={css.vid} poster={`${base}-poster.webp`} muted loop playsInline preload="none" aria-hidden="true">
      <source src={`${base}.webm`} type="video/webm" />
      <source src={`${base}.mp4`} type="video/mp4" />
    </video>
  );
};

/**
 * One of her device mocks with real screens warped into its transparent screen(s): a screen recording where there
 * is one (just its poster with reduced motion), otherwise a screenshot. Phones and the laptop are flipped to face
 * right (into the page); what shows on their screens stays readable.
 */
export const DeviceMock = ({ device }: { device: Device }) => {
  const reduced = useReduced();
  // the frame first: the device (frame and screens together) shows once its frame image is in, and only then does
  // a screen recording start loading — never a bare screen floating before its phone or laptop
  // «in» means decoded, not just downloaded: a big frame paints a beat after its load event, while the small screen
  // under it is already drawn — so the device waits for decode() before it fades in
  const frame = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  const show = () => {
    const img = frame.current;
    const decoded = img && typeof img.decode === 'function' ? img.decode() : Promise.resolve();
    void decoded.catch(() => {}).then(() => setReady(true));
  };
  useEffect(() => {
    if (frame.current?.complete) show();
  }, []);
  const m = MOCKS[device.kind];
  const H = device.w * m.ar;
  const flip = (device.kind === 'phone' || device.kind === 'laptop') && device.faceRight !== false;
  const windows = flip ? m.windows.map(mirrorQuad) : m.windows;
  return (
    <div
      className={css.dev}
      data-ready={ready ? '' : undefined}
      style={{ left: device.l, top: device.t, width: device.w, zIndex: device.z ?? 1, transform: device.r ? `rotate(${device.r}deg)` : undefined }}
    >
      {windows.map((win, i) => {
        const video = device.videos?.[i];
        const still = video && reduced ? `${video}-poster.webp` : device.shots[i];
        return (
          <div
            key={i}
            className={css.scr}
            style={{
              width: m.sw,
              height: m.sh,
              backgroundImage: `url(${still})`,
              transform: quadMatrix(win.map(([x, y]) => [x * device.w, y * H]) as Quad, m.sw, m.sh),
            }}
          >
            {video && !reduced && ready && <ScreenVideo base={video} />}
          </div>
        );
      })}
      <img ref={frame} src={m.img} alt="" draggable={false} onLoad={show} onError={() => setReady(true)} style={flip ? { transform: 'scaleX(-1)' } : undefined} />
    </div>
  );
};
