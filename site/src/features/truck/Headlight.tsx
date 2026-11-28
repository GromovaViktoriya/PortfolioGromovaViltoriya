import type { Ref } from 'react';
import css from './Truck.module.scss';

/** Headlight cone. Lives directly in the stage (not in the scaled truck layer) so it can blend with the world. */
export const Headlight = ({ innerRef }: { innerRef: Ref<HTMLDivElement> }) => (
  <div ref={innerRef} data-part="headlight" className={css.headlight} style={{ opacity: 0 }}>
    {/* the finale's flash (high beam) on top of the cone */}
    <div data-part="flash" className={css.flash} style={{ opacity: 0 }} />
  </div>
);
