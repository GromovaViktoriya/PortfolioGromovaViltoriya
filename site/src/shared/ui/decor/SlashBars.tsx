import { useRef, type RefObject } from 'react';
import { useAnchorRect } from './useAnchorRect';

/** [dx, dy, length, width, angle° clockwise from vertical], offsets from the anchor point. */
export type Bar = [dx: number, dy: number, length: number, width: number, angleDeg: number];

interface Props {
  anchor: RefObject<HTMLElement | null>;
  from: 'center' | 'tr';
  bars: Bar[];
  halo?: boolean;
}

/** Cream sticker "slash" plaques (hero title, Catch the Google, the Google coin). */
export const SlashBars = ({ anchor, from, bars, halo = false }: Props) => {
  const self = useRef<HTMLSpanElement>(null);
  const box = useAnchorRect(anchor, self);
  const ox = box ? (from === 'tr' ? box.right : box.left + box.width / 2) : 0;
  const oy = box ? (from === 'tr' ? box.top : box.top + box.height / 2) : 0;
  return (
    <span ref={self} aria-hidden="true" style={{ position: 'absolute', left: ox, top: oy, width: 1, height: 1, pointerEvents: 'none', zIndex: 6, visibility: box ? 'visible' : 'hidden' }}>
      <svg aria-hidden="true" width="1" height="1" style={{ overflow: 'visible', position: 'absolute' }} strokeLinejoin="round">
        {bars.map(([x, y, l, w, a], i) => {
          const common = { x: -w / 2, y: -l / 2, width: w, height: l, rx: 1.5, transform: `translate(${x} ${y}) rotate(${a})` };
          return (
            <g key={i}>
              {halo && <rect {...common} fill="#fff0da" stroke="#fff0da" strokeWidth={10} />}
              <rect {...common} fill="#fff7eb" stroke="#251d36" strokeWidth={3} />
            </g>
          );
        })}
      </svg>
    </span>
  );
};
