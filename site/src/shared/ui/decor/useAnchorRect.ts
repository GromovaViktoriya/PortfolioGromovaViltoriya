import { useLayoutEffect, useState, type RefObject } from 'react';

export interface Box { left: number; top: number; right: number; bottom: number; width: number; height: number }

/**
 * The anchor's bounding box relative to the decor element's own offsetParent, so the decor can be
 * absolutely positioned next to it. Re-measured after fonts load, on resize and after transitions
 * (stop blocks slide in).
 */
export const useAnchorRect = (anchor: RefObject<HTMLElement | null>, self: RefObject<Element | null>): Box | null => {
  const [box, setBox] = useState<Box | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const a = anchor.current;
      const host = (self.current as HTMLElement | SVGElement | null)?.parentElement;
      if (!a || !host) return;
      const parent = (self.current instanceof HTMLElement ? self.current.offsetParent : null) ?? host;
      const r = a.getBoundingClientRect();
      const p = parent.getBoundingClientRect();
      // screen px → layout px: an ancestor may be scaled (About card, stop blocks on short windows)
      const lw = parent instanceof HTMLElement ? parent.offsetWidth : 0;
      const k = lw > 0 && p.width > 0 ? p.width / lw : 1;
      const next = {
        left: (r.left - p.left) / k,
        top: (r.top - p.top) / k,
        right: (r.right - p.left) / k,
        bottom: (r.bottom - p.top) / k,
        width: r.width / k,
        height: r.height / k,
      };
      setBox((prev) => (prev && Object.keys(next).every((k) => Math.abs(prev[k as keyof Box] - next[k as keyof Box]) < 0.5) ? prev : next));
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    document.addEventListener('transitionend', measure, true);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (anchor.current) ro?.observe(anchor.current);
    return () => {
      window.removeEventListener('resize', measure);
      document.removeEventListener('transitionend', measure, true);
      ro?.disconnect();
    };
  }, [anchor, self]);

  return box;
};
