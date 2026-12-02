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
/** the lights' box in world px (the quick view lays it over its landscape strip) */
export const CITY_BOX = { x: x0, y: y0, w, h } as const;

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
export const CityLights = ({ innerRef, fill = false }: { innerRef?: Ref<SVGSVGElement>; fill?: boolean }) => {
  const reduced = useReduced();
  const bands = Array.from({ length: CITY_BANDS }, (_, b) => lights.map((l, i) => ({ l, i })).filter(({ i }) => cityBandOf(i, lights.length) === b));
  return (
    <svg ref={innerRef} className={css.city} aria-hidden="true" viewBox={`${x0} ${y0} ${w} ${h}`} style={fill ? { left: 0, top: 0, width: '100%', height: '100%' } : { left: x0, top: y0, width: w, height: h }}>
      <defs>
        <radialGradient id="city-glow">
          <stop offset="0" stopColor="#ffe9b0" stopOpacity="0.9" />
          <stop offset="0.45" stopColor="#ffc461" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      {bands.map((band, b) => (
        <g key={b} data-band={b} style={{ opacity: `var(--on-${b}, 0)` }}>
          {band.map(({ l, i }) => (
            <g key={i} className={reduced ? undefined : `${css.twinkle} ${css[`t${look[i].group}`]} ${look[i].sparkle ? css.sparkle : ''}`} style={reduced ? undefined : { animationDelay: `${look[i].delay}s` }}>
              {/* a soft warm halo and a crisp bright point in the middle */}
              <circle cx={l.x} cy={l.y} r={Math.max(1.6, l.r * 1.15)} fill="url(#city-glow)" />
              <circle cx={l.x} cy={l.y} r={0.55} fill="#fffbea" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
};
