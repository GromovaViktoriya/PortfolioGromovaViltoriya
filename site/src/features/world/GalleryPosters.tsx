import type { RefObject } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { projects } from '../../shared/content/projects';
import { ui } from '../../shared/assets/ui';
import { GALLERY_SLOTS, POSTER } from '../../world/gallery';
import css from './GalleryPosters.module.scss';

const SPARK = ['...g...', '...g...', '..ggg..', 'ggg.ggg', '..ggg..', '...g...', '...g...'];
const HAND = ['....##.....', '...#ww#....', '...#ww#....', '...#ww###..', '...#ww#ww##', '##.#ww#ww#w#', '#w##wwwwww#w#', '#ww#wwwwwwww#', '.#wwwwwwwwww#', '..#wwwwwwwww#', '..#wwwwwwww#.', '...#wwwwwww#.', '....#######..'];
const COL: Record<string, string> = { '#': '#2A1A1C', w: '#FBEFDC', g: '#FFE6A6' };

const Pixels = ({ map, className }: { map: string[]; className: string }) => (
  <svg className={className} viewBox={`0 0 ${Math.max(...map.map((r) => r.length))} ${map.length}`} shapeRendering="crispEdges" aria-hidden="true">
    {map.flatMap((row, y) => [...row].map((ch, x) => (ch === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={COL[ch]} />)))}
  </svg>
);

interface Props {
  onOpen: (index: number, el: HTMLButtonElement) => void;
  innerRef: RefObject<HTMLDivElement | null>;
}

/**
 * The tunnel gallery (world px, inside the behind-truck layer): posters in her walnut frames with plates.
 * The ride sets `data-lit` on the slot ahead of the truck and `inert` on posters off screen.
 */
export const GalleryPosters = ({ onOpen, innerRef }: Props) => {
  const { t } = useLocale();
  return (
    <div ref={innerRef} className={css.gallery}>
      {projects.map((p, i) => {
        const name = p.titleLines.join(' ');
        return (
          <div key={p.id} className={css.slot} data-slot={i} style={{ left: GALLERY_SLOTS[i] - POSTER.w / 2, top: POSTER.top, width: POSTER.w }}>
            <div className={css.halo} />
            <button
              type="button"
              className={css.poster}
              aria-label={t.projects.posterLabel.replace('{name}', name)}
              onClick={(e) => onOpen(i, e.currentTarget)}
            >
              <img className={css.art} src={p.poster} alt="" draggable={false} />
              <img className={css.frame} src={ui.gallery.frame} alt="" draggable={false} />
            </button>
            <div className={css.plate} style={{ width: p.plateWidth, backgroundImage: `url(${p.plate})` }} aria-hidden="true">{name}</div>
            <Pixels map={SPARK} className={`${css.spark} ${css.a}`} />
            <Pixels map={SPARK} className={`${css.spark} ${css.b}`} />
            <Pixels map={HAND} className={css.hand} />
          </div>
        );
      })}
    </div>
  );
};
