import type { CatPlace } from './characters';

export type Actor = 'driver' | 'cat';

/** One idle beat: show `frame` for `holdMs`, then the rest pose, and plan the next beat after `waitMs`. */
export interface IdleBeat { frame: string; holdMs: number; waitMs: number }

interface Ctx { stopped: boolean; cat: CatPlace; hasRideBlink: boolean }

type Table = Array<[frame: string, weight: number, holdMs: number]>;

/**
 * Gestures only while stopped, and sparingly — the cursor-following already makes the characters lively. Every
 * pose the owner drew still shows up (the hand at her face and in her hair included): with a 5–9 s wait and a
 * 25 % gesture share, about one gesture every 25 s.
 */
const DRIVER_STOPPED: Table = [
  ['blink', 75, 150],
  ['smile', 8, 1500],
  ['turn', 4, 1200],
  ['turn-and-blink', 4, 1200],
  ['hair-touch', 4.5, 1600],
  ['hand-rise', 4.5, 1600],
];

/** The sitting cat keeps its tail busy: about half its beats are a tail flick (one every ~6 s with its 2–4 s wait). */
const CAT_SITTING: Table = [
  ['blink', 40, 150],
  ['tail-twist', 48, 700],
  ['ear-move', 7, 600],
  ['tongue-out', 2.5, 700],
  ['turn', 2.5, 1200],
];

const pick = (table: Table, rng: () => number): [string, number] => {
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [frame, w, hold] of table) {
    r -= w;
    if (r < 0) return [frame, hold];
  }
  const [frame, , hold] = table[table.length - 1];
  return [frame, hold];
};

const wait = (rng: () => number) => 5000 + Math.round(rng() * 4000);
const catWait = (rng: () => number) => 2000 + Math.round(rng() * 2000);

/** The next idle beat for an actor, or null when it should stay still (asleep, or riding with no blink frame). */
export const planIdle = (actor: Actor, ctx: Ctx, rng: () => number): IdleBeat | null => {
  if (actor === 'driver') {
    const [frame, holdMs] = ctx.stopped ? pick(DRIVER_STOPPED, rng) : ['blink', 150];
    return { frame, holdMs, waitMs: wait(rng) };
  }
  if (ctx.cat === 'sleep') return null;
  if (ctx.cat === 'roof-ride') return ctx.hasRideBlink ? { frame: 'holding-on-roof-eyes-closed', holdMs: 150, waitMs: wait(rng) } : null;
  const [frame, holdMs] = pick(CAT_SITTING, rng);
  return { frame, holdMs, waitMs: catWait(rng) };
};
