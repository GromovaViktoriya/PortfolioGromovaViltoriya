export type ViewMode = 'ride' | 'quick';

/** The ride needs a window at least this big (spec §4); below it Quick view is the only mode. */
export const RIDE_MIN = { width: 1024, height: 600 } as const;

interface Input { stored: ViewMode | null; reducedMotion: boolean; vw: number; vh: number }

export const resolveViewMode = ({ stored, reducedMotion, vw, vh }: Input): { mode: ViewMode; forced: boolean } => {
  if (vw < RIDE_MIN.width || vh < RIDE_MIN.height) return { mode: 'quick', forced: true };
  return { mode: stored ?? (reducedMotion ? 'quick' : 'ride'), forced: false };
};
