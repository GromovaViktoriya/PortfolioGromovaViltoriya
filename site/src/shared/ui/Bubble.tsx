import type { ReactNode, Ref } from 'react';
import css from './Bubble.module.scss';

const PATHS = {
  pixel: 'M14 2H386V8H393V14H398V44H391V51H54L28 65V51H14V45H7V38H2V15H8V8H14Z',
  round: 'M14 2H386Q398 2 398 14V40Q398 52 386 52H54L30 66V52H14Q2 52 2 40V14Q2 2 14 2Z',
};

interface Props { shape: 'pixel' | 'round'; children: ReactNode; className?: string; bubbleRef?: Ref<HTMLSpanElement> }

/** Lavender speech bubble: pixel outline on the hero, rounded in About. */
export const Bubble = ({ shape, children, className = '', bubbleRef }: Props) => (
  <span ref={bubbleRef} className={`${css.bubble} ${css[shape]} ${className}`}>
    <svg className={css.shape} viewBox="0 0 400 68" preserveAspectRatio="none" aria-hidden="true">
      <path d={PATHS[shape]} fill="var(--lavender)" stroke="var(--ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
    <span>{children}</span>
  </span>
);
