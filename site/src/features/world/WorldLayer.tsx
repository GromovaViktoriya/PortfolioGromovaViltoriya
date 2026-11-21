import type { Ref } from 'react';
import { layout, type Plane } from '../../world/layout';
import { PlacedImg } from '../../shared/ui/PlacedImg';
import css from './WorldLayer.module.scss';

interface Props {
  plane: Plane;
  includePanorama?: boolean;
  innerRef: Ref<HTMLDivElement>;
}

/** One plane of the world (12552×900 world px): optional panorama tiles + the props on that plane. */
export const WorldLayer = ({ plane, includePanorama = false, innerRef }: Props) => (
  <div ref={innerRef} className={css.world} style={{ width: layout.world.width, height: layout.world.height }}>
    {includePanorama &&
      layout.panorama.map((tile, i) => (
        <PlacedImg
          key={tile.file}
          p={tile}
          data-id={`panorama-${String(i + 1).padStart(2, '0')}`}
          fetchPriority={i < 2 ? 'high' : 'auto'}
          loading={i < 2 ? 'eager' : 'lazy'}
        />
      ))}
    {layout.layers
      .filter((l) => l.plane === plane && l.visible)
      .sort((a, b) => a.z - b.z)
      .map((l) => (
        <PlacedImg key={`${l.id}-${l.z}`} p={l} data-id={l.id} />
      ))}
  </div>
);
