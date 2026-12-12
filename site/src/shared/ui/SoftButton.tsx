import type { ReactNode } from 'react';
import css from './SoftButton.module.scss';
import { endsWithArrow } from './arrowLabel';

interface Props {
  variant: 'dark' | 'light';
  /** `null` = the link is known to be missing: render nothing. `undefined` = a plain button. */
  href?: string | null;
  onClick?: () => void;
  external?: boolean;
  /** a file link: the browser saves it under this name */
  download?: string;
  className?: string;
  /** a button that opens a panel: its open state for assistive tech */
  expanded?: boolean;
  children: ReactNode;
}

/** Rounded kit button with an offset flat shadow (About / presentations / contacts). */
export const SoftButton = ({ variant, href, onClick, external = false, download, className = '', expanded, children }: Props) => {
  if (href === null) return null;
  const cls = `${css.soft} ${css[variant]} ${endsWithArrow(children) ? css.arrow : ''} ${className}`;
  if (href !== undefined) {
    return (
      <a className={cls} href={href} onClick={onClick} download={download} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick} aria-expanded={expanded}>
      {children}
    </button>
  );
};
