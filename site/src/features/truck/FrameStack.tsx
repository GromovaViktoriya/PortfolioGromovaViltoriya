import type { Placed } from '../../world/layout';
import { PlacedImg } from '../../shared/ui/PlacedImg';

interface Props { actor: string; frames: Record<string, Placed>; initial: string }

/**
 * Every pose of one actor, stacked in place and preloaded; only one is visible. Poses switch by opacity
 * (showFrame), never by changing src, so a swap can't flash an empty frame while an image decodes.
 */
export const FrameStack = ({ actor, frames, initial }: Props) => (
  <div data-actor={actor} style={{ position: 'absolute', left: 0, top: 0 }}>
    {Object.entries(frames).map(([name, p]) => (
      <PlacedImg key={name} p={p} data-frame={name} loading="eager" style={{ opacity: name === initial ? 1 : 0 }} />
    ))}
  </div>
);

/** Show one frame of an actor inside `root`, hiding its other frames. */
export const showFrame = (root: ParentNode, actor: string, frame: string): void => {
  root.querySelectorAll<HTMLElement>(`[data-actor="${actor}"] > [data-frame]`).forEach((img) => {
    img.style.opacity = img.dataset.frame === frame ? '1' : '0';
  });
};
