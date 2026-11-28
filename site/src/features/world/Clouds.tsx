import type { Ref } from 'react';
import { CLOUDS } from '../../world/clouds';
import css from './Clouds.module.scss';

/** The sunset clouds layer (in front of the sky gradient, behind the panorama); cloudDrift.ts moves them. */
export const Clouds = ({ innerRef }: { innerRef: Ref<HTMLDivElement> }) => (
  <div ref={innerRef} className={css.clouds} aria-hidden="true">
    {CLOUDS.map((c) => (
      <img key={c.file} src={`/assets/${c.file}`} alt="" decoding="async" style={{ top: `${c.top * 100}%`, width: `calc(${c.w}px * var(--s, 1))` }} />
    ))}
  </div>
);
