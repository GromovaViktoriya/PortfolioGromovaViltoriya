import css from './StickerHeading.module.scss';

/** Rounded outline as rings of text-shadow (−webkit-text-stroke leaves miter spikes, e.g. at «ы»). */
export const ringShadow = (color: string, radii: number[]): string =>
  radii
    .flatMap((r) =>
      Array.from({ length: 32 }, (_, i) => {
        const t = (i / 32) * 2 * Math.PI;
        return `${(Math.cos(t) * r).toFixed(1)}px ${(Math.sin(t) * r).toFixed(1)}px 0 ${color}`;
      }),
    )
    .join(',');

const DEPTH = ringShadow('var(--lavender-depth)', [3, 6, 9]);
const OUTLINE = ringShadow('#fcebd5', [3, 6, 9]);

interface Props { text: string; accentLast?: boolean; faceRef?: React.Ref<HTMLSpanElement> }

/** Cut-out sticker title: lavender depth, cream outline, plum face (contact heading). One plain h2 for AT. */
export const StickerHeading = ({ text, accentLast = false, faceRef }: Props) => {
  const body = accentLast ? text.slice(0, -1) : text;
  const last = accentLast ? text.slice(-1) : '';
  return (
    <h2 className={css.head} aria-label={text}>
      <span className={css.depth} aria-hidden="true" style={{ textShadow: DEPTH }}>{text}</span>
      <span className={css.outline} aria-hidden="true" style={{ textShadow: OUTLINE }}>{text}</span>
      <span ref={faceRef} className={css.face} aria-hidden="true">
        {body}
        {last && <b>{last}</b>}
      </span>
    </h2>
  );
};
