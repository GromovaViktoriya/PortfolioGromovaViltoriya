import type { CSSProperties } from 'react';

interface Props { src: string; width: number; className?: string; style?: CSSProperties }

/** Decorative PNG/WebP sticker (stars, hearts, cursor): hidden from assistive tech. */
export const Sticker = ({ src, width, className, style }: Props) => (
  <img src={src} width={width} alt="" aria-hidden="true" draggable={false} decoding="async" className={className}
    style={{ position: 'absolute', height: 'auto', pointerEvents: 'none', ...style }} />
);
