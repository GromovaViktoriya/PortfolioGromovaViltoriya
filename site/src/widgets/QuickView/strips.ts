import { layout } from '../../world/layout';
import { GALLERY_SLOTS, POSTER } from '../../world/gallery';
import { stageGeometry } from '../RoadStage/geometry';

/**
 * Quick view strips are 1440×470 crops (from y 430) of a 1440×900 ride frame
 * (site/scripts/render-quick-strips.py). These helpers place HTML over them in fractions of the strip.
 */
const VW = 1440;
const VH = 900;
const TOP = 430;
const H = VH - TOP;

export interface StripBox { x: number; y: number; w: number; h: number }

const S = stageGeometry(420, VW, VH).s;

const box = (cameraX: number, wx: number, wy: number, ww: number, wh: number): StripBox => {
  const left = (wx - cameraX) * S;
  const top = VH - (layout.world.height - wy) * S - TOP;
  return { x: left / VW, y: top / H, w: (ww * S) / VW, h: (wh * S) / H };
};

/** World scale of the strip frames (font sizes over the strips follow it). */
export const STRIP_SCALE = S;

/** The gallery strip's camera centres the three posters (render-quick-strips.py: GALLERY_CAM_CENTRE). */
const GALLERY_CAM = (GALLERY_SLOTS[0] + GALLERY_SLOTS[2]) / 2 - VW / 2 / S;
export const posterBoxes: StripBox[] = GALLERY_SLOTS.map((x) => box(GALLERY_CAM, x - POSTER.w / 2, POSTER.top, POSTER.w, POSTER.h));

const SIGN = layout.layers.find((l) => l.id === 'thank-you-sign-blank')!;
/** Same lettering box as the ride's SignLabel, in the contact strip (truck at 11250). */
export const signBox: StripBox = box(stageGeometry(11250, VW, VH).cameraX, SIGN.x + 0.04 * SIGN.w, SIGN.y + 0.14 * SIGN.h, 0.92 * SIGN.w, 0.47 * SIGN.h);

/** CSS for an overlay at `b`; --x0 / --z let a narrow screen crop and zoom the strip (QuickView.module.scss). */
export const overlayStyle = (b: StripBox) => ({
  left: `calc((${b.x} - var(--x0, 0)) * var(--z, 1) * 100%)`,
  top: `${b.y * 100}%`,
  width: `calc(${b.w} * var(--z, 1) * 100%)`,
  height: `${b.h * 100}%`,
});
