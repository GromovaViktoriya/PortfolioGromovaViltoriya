import raw from '../../../assets-build/layout.json';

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

/** Positions of every asset, generated from the layout PSD (assets-build/layout.json) + OVERRIDES. */
export const layout: Layout = {
  ...data,
  layers: data.layers.map((l) => (OVERRIDES[l.id] ? { ...l, ...OVERRIDES[l.id] } : l)),
};

export const assetUrl = (file: string): string => `/assets/${file}`;

export const srcSetOf = (p: Placed): string =>
  p.file2x ? `${assetUrl(p.file)} 1x, ${assetUrl(p.file2x)} 2x` : `${assetUrl(p.file)} 1x`;
