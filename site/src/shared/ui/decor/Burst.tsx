import { useRef, type RefObject } from 'react';
import { burstSegments } from './burstSegments';
import { useAnchorRect } from './useAnchorRect';

interface Props {
  anchor: RefObject<HTMLElement | null>;
  corner: 'tl' | 'tr';
  dx: number;
  dy: number;
  angle: number;
  color?: string;
  className?: string;
}

/** Hand-drawn 3-ray doodle placed from the anchor's corner (offsets from spec §6.10). */
export const Burst = ({ anchor, corner, dx, dy, angle, color = 'var(--ink)', className }: Props) => {
  const self = useRef<HTMLSpanElement>(null);
  const box = useAnchorRect(anchor, self);
  const x = box ? (corner === 'tr' ? box.right : box.left) + dx : 0;
  const y = box ? box.top + dy : 0;
  return (
    <span ref={self} className={className} aria-hidden="true" style={{ position: 'absolute', left: x - 30, top: y - 30, width: 60, height: 60, pointerEvents: 'none', zIndex: 6, visibility: box ? undefined : 'hidden' }}>
      <svg aria-hidden="true" viewBox="0 0 60 60" width="60" height="60" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" style={{ overflow: 'visible' }}>
        {burstSegments(angle).map(([x1, y1, x2, y2], i) => (
          <path key={i} d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`} />
        ))}
      </svg>
    </span>
  );
};
