import { Fragment, type ReactNode, type Ref } from 'react';
import { layout, type Plane } from '../../world/layout';
import { PlacedImg } from '../../shared/ui/PlacedImg';
import css from './WorldLayer.module.scss';

interface Props {
  plane: Plane;
  includePanorama?: boolean;
  innerRef: Ref<HTMLDivElement>;
  /** Extra world-space nodes (gallery, sign label) drawn among the props by z. */
  slots?: Array<{ z: number; node: ReactNode }>;
}

/** One plane of the world (12552×900 world px): optional panorama tiles + the props on that plane.
 *  Tiles 1–7 are drawn 1px wider so fractional scale never opens a seam between neighbours. */
export const WorldLayer = ({ plane, includePanorama = false, innerRef, slots = [] }: Props) => (
  <div ref={innerRef} className={css.world} style={{ width: layout.world.width, height: layout.world.height }}>
    {includePanorama &&
      layout.panorama.map((tile, i) => (
        <PlacedImg
          key={tile.file}
          p={i < layout.panorama.length - 1 ? { ...tile, w: tile.w + 1 } : tile}
          data-id={`panorama-${String(i + 1).padStart(2, '0')}`}
          fetchPriority={i < 2 ? 'high' : 'low'}
          loading="eager"
        />
      ))}
    {[
      ...layout.layers
        .filter((l) => l.plane === plane && l.visible)
        .map((l) => ({ z: l.z, key: `${l.id}-${l.z}`, node: <PlacedImg p={l} data-id={l.id} /> })),
      ...slots.map((sl, i) => ({ z: sl.z, key: `slot-${i}`, node: sl.node })),
    ]
      .sort((a, b) => a.z - b.z)
      .map((it) => (
        <Fragment key={it.key}>{it.node}</Fragment>
      ))}
  </div>
);
