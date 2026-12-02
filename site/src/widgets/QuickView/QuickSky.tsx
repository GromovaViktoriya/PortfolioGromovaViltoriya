import type { CSSProperties } from 'react';
import css from './QuickSky.module.scss';

type Scene = 'hero' | 'about' | 'skills';

/**
 * file, left and top (% of the chapter), width at a 1440px window, drift (px each way) and its seconds, and where it
 * floats on a phone (left, top), when that differs: there the text fills the top of the sky
 */
type Cloud = [file: string, left: number, top: number, w: number, drift: number, dur: number, phone?: [left: number, top: number]];

/**
 * The ride's watercolour clouds (assets-build/sky) on the quick view's sunset skies: a few per chapter, high up
 * where the text leaves room, each drifting slowly to and fro.
 */
const CLOUDS: Record<Scene, Cloud[]> = {
  hero: [
    ['cloud-05', -6, 30, 380, 40, 52, [-14, 47]],
    ['cloud-01', 58, 27, 440, -50, 60, [42, 53]],
    ['cloud-09', 72, 4, 170, 30, 44, [62, 8]],
    ['cloud-07', 6, 3, 90, -24, 36, [8, 12]],
  ],
  about: [
    ['cloud-04', -6, 6, 320, 36, 52],
    ['cloud-02', 74, 4, 200, -30, 44],
    ['cloud-10', 80, 30, 120, 22, 38],
  ],
  skills: [
    ['cloud-06', -4, 3, 300, 34, 50],
    ['cloud-03', 70, 8, 280, -40, 56],
    ['cloud-08', 40, 1, 150, 26, 42],
  ],
};

/** a cloud keeps its size at 1440px, from 70 % of it on phones up to 120 % on wide screens */
const width = (w: number) => `clamp(${(w * 0.7).toFixed(0)}px, ${((w / 1440) * 100).toFixed(2)}vw, ${(w * 1.2).toFixed(0)}px)`;

export const QuickClouds = ({ scene }: { scene: Scene }) => (
  <div className={css.clouds} aria-hidden="true">
    {CLOUDS[scene].map(([file, left, top, w, drift, dur, phone]) => (
      <img
        key={file}
        src={`/assets/sky/${file}.webp`}
        alt=""
        loading="lazy"
        decoding="async"
        style={{
          '--l': `${left}%`,
          '--t': `${top}%`,
          ...(phone ? { '--pl': `${phone[0]}%`, '--pt': `${phone[1]}%` } : {}),
          width: width(w),
          '--drift': `${drift}px`,
          animationDuration: `${dur}s`,
        } as CSSProperties}
      />
    ))}
  </div>
);
