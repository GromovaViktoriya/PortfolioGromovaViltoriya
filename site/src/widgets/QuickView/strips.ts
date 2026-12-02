import raw from '../../../../assets-build/quick/strips.json';
import { layout } from '../../world/layout';
import { GALLERY_SLOTS, POSTER } from '../../world/gallery';

/**
 * Quick view strips (site/scripts/render-quick-strips.py): the lower band of a ride frame, 1920px wide at the
 * ride's scale, sky left transparent. strips.json holds each strip's camera; overlays are placed in fractions.
 */
interface StripMeta { cameraX: number; top: number; height: number; truckX: number }
const meta = raw as { s: number; width: number; version: number; strips: Record<'hero' | 'gallery' | 'skills' | 'contact', StripMeta> };

/** Cache-busting suffix for the strip images (changes with every render). */
export const STRIP_VERSION = `?v=${meta.version}`;

export const STRIP_SCALE = meta.s;
export const STRIP_WIDTH = meta.width;
export const stripHeight = (k: keyof typeof meta.strips): number => meta.strips[k].height;

export interface StripBox { x: number; y: number; w: number; h: number }

/** A world-px rect as fractions of a strip (for overlays). */
export const stripBox = (k: keyof typeof meta.strips, wx: number, wy: number, ww: number, wh: number): StripBox => {
  const m = meta.strips[k];
  const left = (wx - m.cameraX) * meta.s;
  const top = 900 - (layout.world.height - wy) * meta.s - m.top;
  return { x: left / meta.width, y: top / m.height, w: (ww * meta.s) / meta.width, h: (wh * meta.s) / m.height };
};

export const posterBoxes: StripBox[] = GALLERY_SLOTS.map((x) => stripBox('gallery', x - POSTER.w / 2, POSTER.top, POSTER.w, POSTER.h));

const SIGN = layout.layers.find((l) => l.id === 'thank-you-sign-blank')!;
/** Same lettering box as the ride's SignLabel. */
export const signBox: StripBox = stripBox('contact', SIGN.x + 0.04 * SIGN.w, SIGN.y + 0.14 * SIGN.h, 0.92 * SIGN.w, 0.47 * SIGN.h);

/**
 * CSS for an overlay at `b`. The strip sets --imgw (shown image width), --ax (image fraction at the anchor) and
 * --cx (where that anchor sits in the strip): centred on wide screens, cropped to the action on phones.
 */
export const overlayStyle = (b: StripBox) => ({
  left: `calc(var(--cx) + (${b.x} - var(--ax)) * var(--imgw))`,
  top: `${b.y * 100}%`,
  width: `calc(${b.w} * var(--imgw))`,
  height: `${b.h * 100}%`,
});

/** A font size over a strip: world px at the strip's scale, relative to the shown image width. */
export const stripFont = (px: number): string => `calc(${(px * meta.s) / meta.width} * var(--imgw))`;
