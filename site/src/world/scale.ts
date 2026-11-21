/** World render scale: s = clamp(0.68, stageHeight / 950, 1.05). */
export const worldScale = (stageHeight: number): number =>
  Math.min(1.05, Math.max(0.68, stageHeight / 950));

/** Round to the nearest device pixel so tiles never land between pixels. */
export const snapPx = (value: number, dpr: number): number => Math.round(value * dpr) / dpr;
