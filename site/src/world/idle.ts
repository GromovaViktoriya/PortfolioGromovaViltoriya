import type { CatPlace } from './characters';

export type Actor = 'driver' | 'cat';

/** One idle beat: show `frame` for `holdMs`, then the rest pose, and plan the next beat after `waitMs`. */
export interface IdleBeat { frame: string; holdMs: number; waitMs: number }

interface Ctx { stopped: boolean; cat: CatPlace; hasRideBlink: boolean }

type Table = Array<[frame: string, weight: number, holdMs: number]>;

/**
 * Gestures only while stopped. Every pose the owner drew shows up regularly (the hand at her face and in her hair
 * included): with a 3–6 s wait, a 45 % gesture share comes out at roughly one gesture every 10 s.
 */
const DRIVER_STOPPED: Table = [
  ['blink', 55, 150],
  ['smile', 13, 1500],
  ['turn', 8, 1200],
  ['turn-and-blink', 8, 1200],
  ['hair-touch', 8, 1600],
  ['hand-rise', 8, 1600],
];

const CAT_SITTING: Table = [
  ['blink', 60, 150],
  ['ear-move', 15, 600],
  ['tail-twist', 15, 900],
  ['tongue-out', 5, 700],
  ['turn', 5, 1200],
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

const wait = (rng: () => number) => 3000 + Math.round(rng() * 3000);

/** The next idle beat for an actor, or null when it should stay still (asleep, or riding with no blink frame). */
export const planIdle = (actor: Actor, ctx: Ctx, rng: () => number): IdleBeat | null => {
  if (actor === 'driver') {
    const [frame, holdMs] = ctx.stopped ? pick(DRIVER_STOPPED, rng) : ['blink', 150];
    return { frame, holdMs, waitMs: wait(rng) };
  }
  if (ctx.cat === 'roof-sleep') return null;
  if (ctx.cat === 'roof-ride') return ctx.hasRideBlink ? { frame: 'holding-on-roof-eyes-closed', holdMs: 150, waitMs: wait(rng) } : null;
  const [frame, holdMs] = pick(CAT_SITTING, rng);
  return { frame, holdMs, waitMs: wait(rng) };
};
