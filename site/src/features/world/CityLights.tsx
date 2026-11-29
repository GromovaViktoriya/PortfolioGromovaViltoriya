import { useSyncExternalStore, type Ref } from 'react';
import raw from '../../../../assets-build/world/city-lights.json';
import { CITY_BANDS, cityBandOf } from '../../world/city';
import { mulberry32 } from '../../shared/lib/random';
import css from './CityLights.module.scss';

interface Light { x: number; y: number; r: number }
const lights = [...(raw as { lights: Light[] }).lights].sort((a, b) => a.x - b.x);

const PAD = 12;
const x0 = Math.min(...lights.map((l) => l.x)) - PAD;
const y0 = Math.min(...lights.map((l) => l.y)) - PAD;
const w = Math.max(...lights.map((l) => l.x)) + PAD - x0;
const h = Math.max(...lights.map((l) => l.y)) + PAD - y0;

const rng = mulberry32(7);
/** stable per light: twinkle group, phase, and ~4 % that now and then flare up */
const look = lights.map((_, i) => ({ group: i % 6, delay: -(rng() * 5).toFixed(2), sparkle: rng() < 0.04 }));

const REDUCED = '(prefers-reduced-motion: reduce)';
const useReduced = () =>
  useSyncExternalStore(
    (fn) => {
      const m = window.matchMedia?.(REDUCED);
      m?.addEventListener('change', fn);
      return () => m?.removeEventListener('change', fn);
    },
    () => window.matchMedia?.(REDUCED).matches ?? false,
    () => false,
  );

/**
 * A warm glow on each painted light of the night city (positions found by scripts/find-city-lights.py). The ride
 * sets `--on-<band>` (world/city.ts) so the city switches on in waves; each light then twinkles on its own.
 */
export const CityLights = ({ innerRef }: { innerRef: Ref<SVGSVGElement> }) => {
  const reduced = useReduced();
  const bands = Array.from({ length: CITY_BANDS }, (_, b) => lights.map((l, i) => ({ l, i })).filter(({ i }) => cityBandOf(i, lights.length) === b));
  return (
    <svg ref={innerRef} className={css.city} aria-hidden="true" viewBox={`${x0} ${y0} ${w} ${h}`} style={{ left: x0, top: y0, width: w, height: h }}>
      <defs>
        <radialGradient id="city-glow">
          <stop offset="0" stopColor="#fff1cc" stopOpacity="1" />
          <stop offset="0.3" stopColor="#ffd27a" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffa24a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {bands.map((band, b) => (
        <g key={b} data-band={b} style={{ opacity: `var(--on-${b}, 0)` }}>
          {band.map(({ l, i }) => (
            <circle
              key={i}
              cx={l.x}
              cy={l.y}
              r={Math.max(2.6, l.r * 2.2)}
              fill="url(#city-glow)"
              className={reduced ? undefined : `${css.twinkle} ${css[`t${look[i].group}`]} ${look[i].sparkle ? css.sparkle : ''}`}
              style={reduced ? undefined : { animationDelay: `${look[i].delay}s` }}
            />
          ))}
        </g>
      ))}
    </svg>
  );
};
