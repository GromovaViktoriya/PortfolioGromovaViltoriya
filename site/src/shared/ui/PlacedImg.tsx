import type { ImgHTMLAttributes, Ref } from 'react';
import { assetUrl, srcSetOf, type Placed } from '../../world/layout';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'width' | 'height'> & {
  p: Placed;
  imgRef?: Ref<HTMLImageElement>;
};

/** An asset placed in world px (absolute left/top/width/height from layout.json). */
export const PlacedImg = ({ p, imgRef, style, alt = '', ...rest }: Props) => (
  <img
    ref={imgRef}
    src={assetUrl(p.file)}
    srcSet={srcSetOf(p)}
    width={Math.round(p.w)}
    height={Math.round(p.h)}
    alt={alt}
    decoding="async"
    draggable={false}
    style={{ position: 'absolute', left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px`, ...style }}
    {...rest}
  />
);
