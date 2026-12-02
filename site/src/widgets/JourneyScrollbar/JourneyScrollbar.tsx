import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { useRide, type Theme } from '../../shared/ride/rideStore';
import { rideStatus, subscribeRideStatus, isRideHeld } from '../../shared/ride/rideControl';
import { ui } from '../../shared/assets/ui';
import css from './JourneyScrollbar.module.scss';

/**
 * While the scrollbar's truck is held, the cursor is the paw's fist everywhere (global.scss, data-scroll-drag): a
 * cursor set on the slider's thumb itself isn't kept by the browser during the drag.
 */
const grabTruck = (e: { pointerType: string }) => {
  if (e.pointerType !== 'mouse') return;
  const root = document.documentElement;
  root.dataset.scrollDrag = '';
  const release = () => {
    delete root.dataset.scrollDrag;
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
};

/** Slider resolution: 1000 steps over the whole range. */
const MAX = 1000;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The page scroll range the bar maps onto (document px). */
interface Range { start: () => number; end: () => number }

interface ViewProps {
  range: Range | null;
  /** bumped when the range may have moved (ride refresh) */
  version?: number;
  theme: Theme;
  /** hide while a dialog holds the page */
  hidden?: boolean;
  label: string;
  valueText: (pct: number) => string;
  /** the «scroll to start» note, while it applies */
  hint?: string | null;
}

/**
 * The truck scrollbar (design/journey-scrollbar-kit): a 2px road with the truck as the thumb. A native vertical
 * range input gives drag, track clicks and the keyboard; it moves the real page scroll, so whatever listens to
 * the scroll (the ride's scrub, Quick view's header) follows. Wide screens with a mouse only (see the CSS).
 */
const ScrollbarView = ({ range, version = 0, theme, hidden = false, label, valueText, hint }: ViewProps) => {
  const [value, setValue] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!range) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const span = range.end() - range.start();
      const p = span > 0 ? clamp((window.scrollY - range.start()) / span, 0, 1) : 0;
      setValue(Math.round(p * MAX));
      if (p > 0.002) setStarted(true);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(sync); };
    sync();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // the page grows as images load: keep the thumb where the scroll is
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    ro?.observe(document.body);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [range, version]);

  // hide the native scrollbar while this one stands in for it (the CSS keeps it on phones and touch screens);
  // under a dialog the page doesn't scroll anyway, so the class stays and the width never jumps
  useEffect(() => {
    document.documentElement.classList.toggle('journey-scroll-active', Boolean(range));
    return () => document.documentElement.classList.remove('journey-scroll-active');
  }, [range]);

  const moveTo = (next: number) => {
    if (!range || isRideHeld()) return; // the skills scene holds the ride still
    const span = range.end() - range.start();
    if (span <= 0) return;
    const v = clamp(next, 0, MAX);
    setValue(v);
    if (v > 2) setStarted(true);
    window.scrollTo({ top: range.start() + (v / MAX) * span, behavior: 'instant' });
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

  if (!range || hidden) return null;
  const style = { '--journey-progress': `${value / 10}%`, '--journey-truck': `url("${ui.scrollbar.truck}")` } as CSSProperties;
  return (
    <div className={css.bar} data-theme={theme} style={style}>
      <div className={css.rail} aria-hidden="true">
        <div className={css.fill} />
      </div>
      <input
        className={css.input}
        onPointerDown={grabTruck}
        type="range"
        min={0}
        max={MAX}
        step={1}
        value={value}
        onChange={(e) => moveTo(e.currentTarget.valueAsNumber)}
        onKeyDown={onKeyDown}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuetext={valueText(Math.round(value / 10))}
      />
      {hint && !started && (
        <div className={css.hint} aria-hidden="true">
          <span className={css.hintText}>{hint}</span>
          {/* hand-drawn looped arrow (after the approved sketch): from the end of the note, a loop, down to the truck */}
          <svg className={css.arrow} viewBox="0 0 90 50" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 8C24 1 46 6 51 21C55 33 43 39 38 31C33 23 47 18 59 24C69 29 77 35 84 40" />
            <path d="M75.5 39.5L84 40L80.5 32" />
          </svg>
        </div>
      )}
    </div>
  );
};

/** The ride: maps onto the pinned ScrollTrigger's range; the hint shows on the hero until the trip starts. */
export const JourneyScrollbar = () => {
  const { t } = useLocale();
  const ride = useRide();
  const { handle, locked, version } = useSyncExternalStore(subscribeRideStatus, rideStatus, rideStatus);
  const range = useMemo<Range | null>(
    () => (handle ? { start: () => handle.scrollStart(), end: () => handle.scrollEnd() } : null),
    [handle],
  );
  return (
    <ScrollbarView
      range={range}
      version={version}
      theme={ride.theme}
      hidden={locked}
      label={t.scrollbar.label}
      valueText={(n) => t.scrollbar.value.replace('{n}', String(n))}
      hint={ride.stop === 'hero' ? t.scrollbar.hint : null}
    />
  );
};

const PAGE_RANGE: Range = {
  start: () => 0,
  end: () => document.documentElement.scrollHeight - window.innerHeight,
};

/**
 * Touch screens: no truck to drag, just a thin violet bar at the right edge that shows where you are while the page
 * moves and fades out a moment after it stops (the system scrollbar there is grey and can't be styled everywhere).
 */
const TouchScrollbar = ({ theme }: { theme: Theme }) => {
  const [state, setState] = useState({ top: 0, size: 0, shown: false });
  useEffect(() => {
    let hide = 0;
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const span = doc.scrollHeight - window.innerHeight;
      const track = window.innerHeight - 16;
      const size = span > 0 ? Math.max(36, (window.innerHeight / doc.scrollHeight) * track) : 0;
      setState({ top: span > 0 ? (window.scrollY / span) * (track - size) : 0, size, shown: true });
      window.clearTimeout(hide);
      hide = window.setTimeout(() => setState((s) => ({ ...s, shown: false })), 900);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(hide);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  if (!state.size) return null;
  return (
    <div className={css.touch} data-theme={theme} data-shown={state.shown ? '' : undefined} aria-hidden="true">
      <span style={{ height: state.size, transform: `translateY(${state.top}px)` }} />
    </div>
  );
};

/** Quick view: the same truck over the whole page; night colours in the contacts chapter. */
export const PageScrollbar = ({ theme }: { theme: Theme }) => {
  const { t } = useLocale();
  // hidden under a dialog (a presentation opened from Quick view locks the page too)
  const { locked } = useSyncExternalStore(subscribeRideStatus, rideStatus, rideStatus);
  return (
    <>
      <ScrollbarView
        range={PAGE_RANGE}
        theme={theme}
        hidden={locked}
        label={t.scrollbar.pageLabel}
        valueText={(n) => t.scrollbar.pageValue.replace('{n}', String(n))}
      />
      <TouchScrollbar theme={theme} />
    </>
  );
};
