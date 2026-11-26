import { Fragment, type ReactNode, type Ref } from 'react';
import css from './PaperTitle.module.scss';

interface Props {
  as: 'h1' | 'h2';
  lines: ReactNode[];
  accent?: boolean;
  className?: string;
  id?: string;
  accentRef?: Ref<HTMLSpanElement>;
  lineRef?: (index: number) => Ref<HTMLSpanElement> | undefined;
}

/** Cut-paper title: each line on its own cream strip with a lavender shadow; optional coral dot. */
export const PaperTitle = ({ as: Tag, lines, accent = false, className = '', id, accentRef, lineRef }: Props) => (
  <Tag id={id} className={`${css.title} ${className}`}>
    {lines.map((line, i) => (
      <Fragment key={i}>
        {i > 0 && ' '}
        <span data-paper-line="" className={css.line} ref={lineRef?.(i)}>
          {line}
          {accent && i === lines.length - 1 && <span data-accent="" ref={accentRef} className={css.accent}>.</span>}
        </span>
      </Fragment>
    ))}
  </Tag>
);
