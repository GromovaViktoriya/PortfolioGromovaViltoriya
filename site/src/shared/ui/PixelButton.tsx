import type { ReactNode, Ref } from 'react';
import css from './PixelButton.module.scss';

interface Props {
  variant: 'primary' | 'secondary';
  onClick: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
  children: ReactNode;
}

/** Chamfered pixel button — only on the hero, as in the approved reference. */
export const PixelButton = ({ variant, onClick, buttonRef, children }: Props) => (
  <button ref={buttonRef} type="button" className={`${css.button} ${css[variant]}`} onClick={onClick}>
    {children}
  </button>
);
