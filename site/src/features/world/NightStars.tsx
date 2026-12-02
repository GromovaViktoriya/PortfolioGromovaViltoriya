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
 * Some stars now and then glint into the owner's rayed star (scripts/build-cursors-stars.py), each on its own long
 * cycle: a couple of large golden ones among the bigger stars and small ones scattered through the dust.
 */
const GLINTS = [
  ...STARS.filter((_, i) => i % 5 === 2).map((s) => ({ x: s.x, y: s.y, gold: true })),
  ...Array.from({ length: 6 }, () => ({ x: 4 + rnd() * 92, y: 3 + rnd() * 52, gold: false })),
].map((s, i) => ({ ...s, dur: 7 + ((i * 2.3) % 6), delay: -((i * 3.7) % 11) }));

/**
 * The night sky's extras, behind the panorama: cream stars (a few larger ones and a dust of tiny ones, all
 * twinkling) and a soft glow along the mountain contour (the ride writes the opacity = nightAmount, and --s =
 * world scale to place the glow at the ridge).
 */
export const NightStars = ({ innerRef, still = false }: { innerRef?: Ref<HTMLDivElement>; still?: boolean }) => (
  // `still`: the quick view's night sky, always shown, without the ride's glow along the mountains
  <div ref={innerRef} className={css.night} aria-hidden style={{ opacity: still ? 1 : 0 }}>
    {!still && <div className={css.glow} />}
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
      {GLINTS.map((s, i) => (
        <img
          key={`g${i}`}
          className={css.glint}
          src={s.gold ? '/assets/ui/stars/glint-gold.webp' : '/assets/ui/stars/glint-small.webp'}
          alt=""
          width={s.gold ? 56 : 20}
          height={s.gold ? 56 : 20}
          style={{ left: `${s.x}%`, top: `${s.y}%`, animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s` } as CSSProperties}
        />
      ))}
    </div>
  </div>
);
