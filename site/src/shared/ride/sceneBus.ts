import type { BoxId } from '../../world/characters';

/** Moments of the ride's scenes that UI outside the truck reacts to (the skills chips, the headlight button). */
export type SceneEvent =
  | { type: 'skills-open'; boxes: Partial<Record<BoxId, DOMRect>>; delayMs: number }
  | { type: 'skills-close'; boxes: Partial<Record<BoxId, DOMRect>>; back: boolean }
  | { type: 'finish' }
  | { type: 'flash' };

const listeners = new Set<(e: SceneEvent) => void>();

export const emitScene = (e: SceneEvent): void => listeners.forEach((fn) => fn(e));

export const onScene = (fn: (e: SceneEvent) => void): (() => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
