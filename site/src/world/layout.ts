import raw from '../../../assets-build/layout.json';
import extra from '../../../assets-build/character-frames.json';

export type Plane = 'behind-truck' | 'front-of-truck';

export interface Placed {
  file: string;
  file2x: string | null;
  density2x: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldLayerEntry extends Placed {
  id: string;
  z: number;
  plane: Plane;
  visible: boolean;
}

export interface Wheel { cx: number; cy: number; r: number }

export interface TruckLayout {
  scale: number;
  anchor: { x: number; y: number };
  order: string[];
  parts: Record<string, Placed>;
  wheels: Record<'front' | 'rear', Wheel>;
  groundY: number;
  driver: Record<string, Placed>;
  cat: Record<string, Placed>;
  cargo: Record<string, { closed: Placed; open: Placed; z: number }>;
}

export interface Layout {
  world: { width: number; height: number };
  panorama: Placed[];
  layers: WorldLayerEntry[];
  truck: TruckLayout;
  fx?: { dust: { frames: string[]; sheet: string; cell: [number, number]; anchor: string } };
}

/**
 * Placement changes made after the PSD export (world px). Kept here so a re-export of
 * assets-build/layout.json doesn't silently undo them.
 */
const OVERRIDES: Record<string, Partial<WorldLayerEntry>> = {
  // the truck parks just before the city lights; the sign stands 45px ahead of its nose
  'thank-you-sign-blank': { x: 11779 },
  // the hill over the tunnel covers the truck while it drives in and out (it fades away inside)
  'tunnel-hill-cover': { plane: 'front-of-truck' },
};

const data = raw as unknown as Layout;

/**
 * Cat frames whose export sits a little off the rest pose although the body is drawn in the same place: without
 * this the cat hops each time it blinks, yawns or turns its head. Offsets (world px, quarter-px steps) measured by
 * matching each frame's body — the lower half, without the tail — to cat-idle at 4x. The tail flick needs none: it
 * is cat-idle itself with only the tail redrawn (scripts/build-cat-tail.py).
 */
const CAT_FIX: Record<string, { dx: number; dy?: number }> = {
  blink: { dx: -1 },
  'ear-move': { dx: -1 },
  'yawn-start': { dx: -1.25 },
  'yawn-full': { dx: -1.25, dy: -1 },
  turn: { dx: -1.75, dy: -1 },
  'turn-more': { dx: -1, dy: -1 },
  'turn-front': { dx: -1.5, dy: -1 },
  'look-front-closed-eyes': { dx: -1.5, dy: -1 },
  'look-up': { dx: 0, dy: -0.5 },
  'look-back': { dx: 0, dy: -0.5 },
  'look-down': { dx: 0, dy: -0.5 },
};
const fixCat = (cat: Record<string, Placed>): Record<string, Placed> =>
  Object.fromEntries(Object.entries(cat).map(([k, p]) => [k, CAT_FIX[k] ? { ...p, x: p.x + CAT_FIX[k].dx, y: p.y + (CAT_FIX[k].dy ?? 0) } : p]));

/** Positions of every asset, generated from the layout PSD (assets-build/layout.json) + OVERRIDES. */
export const layout: Layout = {
  ...data,
  layers: data.layers.map((l) => (OVERRIDES[l.id] ? { ...l, ...OVERRIDES[l.id] } : l)),
  // the owner's later poses (scripts/build-character-frames.py): cat jump + head turns, Viktoriya looking around
  truck: {
    ...data.truck,
    cat: fixCat({ ...data.truck.cat, ...(extra as unknown as { cat: Record<string, Placed> }).cat }),
    driver: { ...data.truck.driver, ...(extra as unknown as { driver: Record<string, Placed> }).driver },
  },
};

export const assetUrl = (file: string): string => `/assets/${file}`;

export const srcSetOf = (p: Placed): string =>
  p.file2x ? `${assetUrl(p.file)} 1x, ${assetUrl(p.file2x)} 2x` : `${assetUrl(p.file)} 1x`;
