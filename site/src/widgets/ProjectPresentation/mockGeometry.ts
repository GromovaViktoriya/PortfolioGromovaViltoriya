import { ui } from '../../shared/assets/ui';
import type { DeviceKind } from '../../shared/content/projects';

/** Screen corners TL, TR, BR, BL (fractions of the mock image, or px once scaled). */
export type Quad = [[number, number], [number, number], [number, number], [number, number]];

/**
 * Her device mocks: image aspect (h / w), the screenshot box size, and each transparent screen window
 * measured from the PNG alpha (values from MOCK in mockup-kit2.html).
 */
export const MOCKS: Record<DeviceKind, { img: string; ar: number; sw: number; sh: number; windows: Quad[] }> = {
  laptop: { img: ui.projects.mock.laptop, ar: 0.7, sw: 1000, sh: 625, windows: [[[0.2047, 0.0728], [0.9622, 0.065], [0.9239, 0.7601], [0.1665, 0.7494]]] },
  phone: { img: ui.projects.mock.phone, ar: 1024 / 520, sw: 400, sh: 867, windows: [[[0.1999, 0.04], [0.9031, 0.0337], [0.7414, 0.9559], [0.0482, 0.9345]]] },
  phoneFront: { img: ui.projects.mock['phone-front'], ar: 884 / 465, sw: 400, sh: 867, windows: [[[0.0705, 0.0353], [0.8757, 0.0353], [0.8757, 0.9533], [0.0705, 0.9533]]] },
  film: {
    img: ui.projects.mock.film,
    ar: 0.284,
    sw: 520,
    sh: 325,
    windows: [
      [[0.024, 0.1796], [0.323, 0.1796], [0.323, 0.8204], [0.024, 0.8204]],
      [[0.349, 0.1796], [0.649, 0.1796], [0.649, 0.8204], [0.349, 0.8204]],
      [[0.675, 0.1796], [0.9742, 0.1796], [0.974, 0.8204], [0.675, 0.8204]],
    ],
  },
};

const num = (v: number) => String(+v.toFixed(6));

/**
 * CSS matrix3d mapping an sw×sh box onto quad q (px): the projective square-to-quad transform, slightly
 * grown (`grow`) so the screenshot tucks under the bezel. Ported from `warp` in mockup-kit2.html.
 */
export const quadMatrix = (q: Quad, sw: number, sh: number, grow = 0.012): string => {
  const cx = q.reduce((s, p) => s + p[0], 0) / 4;
  const cy = q.reduce((s, p) => s + p[1], 0) / 4;
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q.map(([x, y]) => [cx + (x - cx) * (1 + grow), cy + (y - cy) * (1 + grow)]);
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;
  let g = 0;
  let h = 0;
  if (dx3 || dy3) {
    const den = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / den;
    h = (dx1 * dy3 - dx3 * dy1) / den;
  }
  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + h * x3;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + h * y3;
  return `matrix3d(${[a / sw, d / sw, 0, g / sw, b / sh, e / sh, 0, h / sh, 0, 0, 1, 0, x0, y0, 0, 1].map(num).join(',')})`;
};

/**
 * The same screen window on the mock flipped left-right: its corners mirror and swap sides, so they stay in
 * TL, TR, BR, BL order and the screenshot warped onto them is not mirrored.
 */
export const mirrorQuad = ([tl, tr, br, bl]: Quad): Quad => {
  const m = ([x, y]: [number, number]): [number, number] => [+(1 - x).toFixed(6), y];
  return [m(tr), m(tl), m(bl), m(br)];
};
