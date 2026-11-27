import { useEffect, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { useRide } from '../../shared/ride/rideStore';
import { rideStatus, subscribeRideStatus } from '../../shared/ride/rideControl';
import { ui } from '../../shared/assets/ui';
import css from './JourneyScrollbar.module.scss';

/** Slider resolution: 1000 steps over the whole ride. */
const MAX = 1000;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * The ride's own scrollbar (design/journey-scrollbar-kit): a 2px road with the truck as the thumb. A native
 * vertical range input gives drag, track clicks and the keyboard; it moves the real page scroll inside the
 * ride's ScrollTrigger range, so the scene follows through the existing scrub. Wide screens with a mouse only.
 */
export const JourneyScrollbar = () => {
  const { t } = useLocale();
  const ride = useRide();
  const { handle, locked, version } = useSyncExternalStore(subscribeRideStatus, rideStatus, rideStatus);
  const [value, setValue] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!handle) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const span = handle.scrollEnd() - handle.scrollStart();
      const p = span > 0 ? clamp((window.scrollY - handle.scrollStart()) / span, 0, 1) : 0;
      setValue(Math.round(p * MAX));
      if (p > 0.002) setStarted(true);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(sync); };
    sync();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [handle, version]);

  // hide the native scrollbar while the ride runs (the CSS keeps it on phones and touch screens); under a dialog
  // the page doesn't scroll anyway, so the class stays and the width never jumps
  useEffect(() => {
    document.documentElement.classList.toggle('journey-scroll-active', Boolean(handle));
    return () => document.documentElement.classList.remove('journey-scroll-active');
  }, [handle]);
  const active = Boolean(handle) && !locked;

  const moveTo = (next: number) => {
    if (!handle) return;
    const span = handle.scrollEnd() - handle.scrollStart();
    if (span <= 0) return;
    const v = clamp(next, 0, MAX);
    setValue(v);
    if (v > 2) setStarted(true);
    // drive the real scroll; the ride's scrub moves the truck
    window.scrollTo({ top: handle.scrollStart() + (v / MAX) * span, behavior: 'instant' });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const now = e.currentTarget.valueAsNumber;
    const step = e.shiftKey ? 50 : 10;
    const next = ({
      ArrowDown: now + step, ArrowRight: now + step, ArrowUp: now - step, ArrowLeft: now - step,
      PageDown: now + 100, PageUp: now - 100, Home: 0, End: MAX,
    } as Record<string, number>)[e.key];
    if (next === undefined) return;
    e.preventDefault();
    moveTo(next);
  };

  if (!active) return null;
  const pct = Math.round(value / 10);
  const style = { '--journey-progress': `${value / 10}%`, '--journey-truck': `url("${ui.scrollbar.truck}")` } as CSSProperties;
  return (
    <div className={css.bar} data-theme={ride.theme} style={style}>
      <div className={css.rail} aria-hidden="true">
        <div className={css.fill} />
      </div>
      <input
        className={css.input}
        type="range"
        min={0}
        max={MAX}
        step={1}
        value={value}
        onChange={(e) => moveTo(e.currentTarget.valueAsNumber)}
        onKeyDown={onKeyDown}
        aria-label={t.scrollbar.label}
        aria-orientation="vertical"
        aria-valuetext={t.scrollbar.value.replace('{n}', String(pct))}
      />
      {ride.stop === 'hero' && !started && (
        <div className={css.hint} aria-hidden="true">
          {t.scrollbar.hint}
          <span>↓</span>
        </div>
      )}
    </div>
  );
};
