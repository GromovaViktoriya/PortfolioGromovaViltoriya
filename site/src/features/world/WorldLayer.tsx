import { Fragment, type CSSProperties, type ReactNode, type Ref } from 'react';
import { assetUrl, layout, type Placed, type Plane } from '../../world/layout';
import branches from '../../../../assets-build/prop-branches.json';

interface PropBranches {
  base: { file: string; file2x: string };
  branches: Record<string, { file: string; file2x: string; left: number; top: number; width: number; height: number; pivotX: number; pivotY: number; swing: number; period: number }>;
}
const BRANCHES = branches as Record<string, PropBranches>;
import { PlacedImg } from '../../shared/ui/PlacedImg';
import css from './WorldLayer.module.scss';

interface Props {
  plane: Plane;
  includePanorama?: boolean;
  innerRef: Ref<HTMLDivElement>;
  /** Extra world-space nodes (gallery, sign label) drawn among the props by z. */
  slots?: Array<{ z: number; node: ReactNode }>;
}

/**
 * The apple tree, the bushes and the meadow grass stir in the breeze (WorldLayer.module.scss): each from its own
 * point in the cycle, picked by its place on the road, so neighbours never move in step. The rocks stay still.
 */
const SWAY_KIND = (id: string): string | null =>
  id === 'apple-tree' ? 'tree' : id.startsWith('bush-') ? 'bush' : id.startsWith('meadow-') || id === 'flowers-patch' ? 'grass' : null;
const swayOf = (l: { id: string; x: number }) => {
  const kind = SWAY_KIND(l.id);
  return kind ? { 'data-sway': kind, style: { '--sway-delay': `${(-(Math.abs(l.x) % 3700) / 1000).toFixed(2)}s` } as CSSProperties } : {};
};

/**
 * The apple tree and the bushes: the whole plant sways (data-sway) and a few branch tips, cut out of it by
 * scripts/build-prop-branches.py, bob up and down on their own about where they join the crown.
 */
const Branchy = ({ p, id, parts }: { p: Placed; id: string; parts: PropBranches }) => {
  const sway = swayOf({ id, x: p.x });
  return (
    <div
      data-id={id}
      data-sway={sway['data-sway']}
      style={{ ...sway.style, position: 'absolute', left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px` }}
    >
      <img src={assetUrl(parts.base.file)} srcSet={`${assetUrl(parts.base.file)} 1x, ${assetUrl(parts.base.file2x)} 2x`} width={Math.round(p.w)} height={Math.round(p.h)} alt="" decoding="async" draggable={false} className={css.fill} />
      {Object.entries(parts.branches).map(([bid, b]) => (
        <img
          key={bid}
          data-branch={bid}
          src={assetUrl(b.file)}
          srcSet={`${assetUrl(b.file)} 1x, ${assetUrl(b.file2x)} 2x`}
          alt=""
          decoding="async"
          draggable={false}
          className={css.branch}
          style={{
            left: `${b.left * 100}%`,
            top: `${b.top * 100}%`,
            width: `${b.width * 100}%`,
            height: `${b.height * 100}%`,
            transformOrigin: `${b.pivotX * 100}% ${b.pivotY * 100}%`,
            '--swing': `${b.swing}deg`,
            '--period': `${b.period}s`,
            // each plant and each tip from its own point in the cycle
            '--phase': `${-((p.x / 997 + b.left) % 1) * b.period}s`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
};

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
        .map((l) => ({ z: l.z, key: `${l.id}-${l.z}`, node: BRANCHES[l.id] ? <Branchy p={l} id={l.id} parts={BRANCHES[l.id]} /> : <PlacedImg p={l} data-id={l.id} {...swayOf(l)} /> })),
      ...slots.map((sl, i) => ({ z: sl.z, key: `slot-${i}`, node: sl.node })),
    ]
      .sort((a, b) => a.z - b.z)
      .map((it) => (
        <Fragment key={it.key}>{it.node}</Fragment>
      ))}
  </div>
);
