import { useLayoutEffect, useState, type RefObject } from 'react';
import { STOPS, type StopId } from '../../world/route';
import { roofCatScreenBox, truckScreenBox, viewportW } from '../RoadStage/geometry';

const GAP = 12;

/** What a stop block must stay above: the truck body, and from the skills stop on the cat on its cab roof. */
const obstacles = (stop: StopId) => {
  const x = STOPS.find((s) => s.id === stop)!.truckX;
  const vw = viewportW();
  const vh = window.innerHeight;
  const list = [truckScreenBox(x, vw, vh)];
  // the cat rides the cab roof only at the skills stop; at the finale it is back asleep on the boxes
  if (stop === 'skills') list.push(roofCatScreenBox(x, vw, vh, 'sitting'));
  return list;
};

/**
 * Scale for a stop block so it stays 12px above the truck (truck rule, spec §4) on short windows. Only the parts
 * of the block (its `[data-appear]` children) that stand over the truck or the cat on its roof have to clear
 * them; a deep panel beside the truck is fine. Never below `floor`, so body text doesn't shrink far under 16px.
 */
export const useFitAboveTruck = (el: RefObject<HTMLElement | null>, stop: StopId, floor = 0.78): number => {
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const fit = () => {
      const node = el.current;
      if (!node) return;
      const parts = [...node.querySelectorAll<HTMLElement>('[data-appear]')];
      let next = 1;
      if (parts.length === 0) {
        const top = node.offsetTop;
        const h = node.offsetHeight;
        const truckTop = truckScreenBox(STOPS.find((s) => s.id === stop)!.truckX, viewportW(), window.innerHeight).top;
        next = h > 0 ? (truckTop - GAP - top) / h : 1;
      } else {
        // measure at natural size (the scale is ours), then restore it before the browser paints
        const prev = node.style.transform;
        node.style.transform = 'none';
        const host = node.getBoundingClientRect();
        const rects = parts.map((p) => p.getBoundingClientRect());
        node.style.transform = prev;
        for (const o of obstacles(stop)) {
          for (const r of rects) {
            if (r.right <= o.left - GAP || r.left >= o.right + GAP || r.bottom <= host.top) continue;
            next = Math.min(next, (o.top - GAP - host.top) / (r.bottom - host.top));
          }
        }
      }
      setK(Math.min(1, Math.max(floor, next)));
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
