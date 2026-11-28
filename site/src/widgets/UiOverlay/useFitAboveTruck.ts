import { useLayoutEffect, useState, type RefObject } from 'react';
import { STOPS, type StopId } from '../../world/route';
import { truckScreenBox, viewportW } from '../RoadStage/geometry';

/**
 * Scale for a stop block so its bottom stays 12px above the truck (truck rule, spec §4) on short windows.
 * Never below `floor`, so body text doesn't shrink far under 16px; 1 when it fits.
 */
export const useFitAboveTruck = (el: RefObject<HTMLElement | null>, stop: StopId, floor = 0.78): number => {
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const fit = () => {
      const node = el.current;
      if (!node) return;
      const top = node.offsetTop;
      const h = node.offsetHeight;
      const truckTop = truckScreenBox(STOPS.find((s) => s.id === stop)!.truckX, viewportW(), window.innerHeight, stop !== 'hero').top;
      setK(h > 0 ? Math.min(1, Math.max(floor, (truckTop - 12 - top) / h)) : 1);
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    // text length changes (language switch) resize the block; transform doesn't, so no loop
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    if (el.current) ro?.observe(el.current);
    return () => {
      window.removeEventListener('resize', fit);
      ro?.disconnect();
    };
  }, [el, stop, floor]);
  return k;
};
