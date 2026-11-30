/** Scroll px per key press (held keys repeat ~30 times a second: a steady drive). */
const STEP = 70;

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.tagName === 'INPUT');

/**
 * → drives the truck forward and ← back (hold to keep driving): the arrows scroll the ride, like the wheel. Not in
 * text fields or on sliders (the journey scrollbar has its own arrows), not with modifier keys, not while a dialog
 * locks the ride.
 */
export const createArrowDrive = ({ scrollBy, enabled }: { scrollBy: (px: number) => void; enabled: () => boolean }): (() => void) => {
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || typing(e.target) || !enabled()) return;
    e.preventDefault();
    scrollBy(e.key === 'ArrowRight' ? STEP : -STEP);
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
};
