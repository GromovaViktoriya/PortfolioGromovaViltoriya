import type { Ref } from 'react';
import { starField } from '../../world/sky';
import css from './NightStars.module.scss';

const STARS = starField(16, 7);

/**
 * The night sky's extras, behind the panorama: small cream stars and a soft glow along the mountain contour
 * (the ride writes the opacity = nightAmount, and --s = world scale to place the glow at the ridge).
 */
export const NightStars = ({ innerRef }: { innerRef: Ref<HTMLDivElement> }) => (
  <div ref={innerRef} className={css.night} aria-hidden style={{ opacity: 0 }}>
    <div className={css.glow} />
    <div className={css.stars}>
      {STARS.map((s, i) => (
        <span key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size }} />
      ))}
    </div>
  </div>
);
