import type { Ref } from 'react';
import { skyAt, skyGradient } from '../../world/sky';

/** Full-stage sky behind the transparent panorama; the ride rewrites its gradient by truck x. */
export const Sky = ({ innerRef }: { innerRef: Ref<HTMLDivElement> }) => (
  <div ref={innerRef} aria-hidden style={{ position: 'absolute', inset: 0, background: skyGradient(skyAt(420)) }} />
);
