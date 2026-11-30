import type { CSSProperties } from 'react';

interface Props { src: string; width: number; className?: string; style?: CSSProperties }

/**
 * Decorative PNG/WebP sticker (stars, hearts, cursor): hidden from assistive tech. Stars float gently in the air
 * (global.scss), each on its own beat.
 */
export const Sticker = ({ src, width, className, style }: Props) => {
  const star = src.includes('star');
  return (
    <img src={src} width={width} alt="" aria-hidden="true" draggable={false} decoding="async" className={className}
      data-float={star ? '' : undefined}
      style={{ position: 'absolute', height: 'auto', pointerEvents: 'none', ...(star ? { animationDelay: `${-((width * 37) % 30) / 10}s` } : {}), ...style }} />
  );
};
