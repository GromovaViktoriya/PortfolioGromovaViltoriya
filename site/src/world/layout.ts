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
}

/** Positions of every asset, generated from the layout PSD (assets-build/layout.json). */
export const layout = raw as unknown as Layout;

export const assetUrl = (file: string): string => `/assets/${file}`;

export const srcSetOf = (p: Placed): string =>
  p.file2x ? `${assetUrl(p.file)} 1x, ${assetUrl(p.file2x)} 2x` : `${assetUrl(p.file)} 1x`;
