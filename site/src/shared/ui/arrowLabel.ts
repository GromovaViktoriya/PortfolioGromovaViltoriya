import type { ReactNode } from 'react';

/**
 * Labels like «Telegram ↗» end in a light arrow glyph; equal padding makes the label look pushed away from that
 * side, so the kit's buttons give it 2px less room there.
 */
export const endsWithArrow = (children: ReactNode): boolean => typeof children === 'string' && children.trimEnd().endsWith('↗');
