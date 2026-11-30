import type { CSSProperties, Ref } from 'react';
import { starField } from '../../world/sky';
import { mulberry32 } from '../../shared/lib/random';
import css from './NightStars.module.scss';

const STARS = starField(16, 7);

/** A dust of tiny and tinier stars over the whole sky, each twinkling at its own pace. */
const rnd = mulberry32(42);
const DUST = Array.from({ length: 150 }, () => ({
  x: rnd() * 100,
  y: rnd() * 62,
  size: rnd() < 0.55 ? 1 : rnd() < 0.7 ? 1.5 : 2,
  dur: 2.2 + rnd() * 3.8,
  delay: -rnd() * 6,
  dim: 0.25 + rnd() * 0.35,
}));

/**
 * The night sky's extras, behind the panorama: cream stars (a few larger ones and a dust of tiny ones, all
 * twinkling) and a soft glow along the mountain contour (the ride writes the opacity = nightAmount, and --s =
 * world scale to place the glow at the ridge).
 */
export const NightStars = ({ innerRef }: { innerRef: Ref<HTMLDivElement> }) => (
  <div ref={innerRef} className={css.night} aria-hidden style={{ opacity: 0 }}>
    <div className={css.glow} />
    <div className={css.dust}>
      {DUST.map((s, i) => (
        <span
          key={i}
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s`, '--dim': s.dim } as CSSProperties}
        />
      ))}
    </div>
    <div className={css.stars}>
      {STARS.map((s, i) => (
        <span key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, animationDelay: `${-(i * 0.73) % 5}s` }} />
      ))}
    </div>
  </div>
);
