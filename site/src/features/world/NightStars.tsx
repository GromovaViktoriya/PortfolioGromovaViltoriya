import type { Ref } from 'react';
import { starField } from '../../world/sky';
import css from './NightStars.module.scss';

const STARS = starField(16, 7);

/** Small cream stars in the night sky; the ride writes their opacity (nightAmount). */
export const NightStars = ({ innerRef }: { innerRef: Ref<HTMLDivElement> }) => (
  <div ref={innerRef} className={css.stars} aria-hidden style={{ opacity: 0 }}>
    {STARS.map((s, i) => (
      <span key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size }} />
    ))}
  </div>
);
