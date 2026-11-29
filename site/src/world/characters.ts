import { STOPS, type StopId } from './route';

/** Where the cat is: on the boxes in the cargo bed (awake, or asleep at the finale), or on the cab roof (sitting, riding). */
export type CatPlace = 'boxes' | 'roof-sit' | 'roof-ride' | 'sleep';

/** The five cargo boxes (keys of layout.truck.cargo). */
export type BoxId = 'html' | 'css' | 'js' | 'react' | 'git';

export interface CharacterState { cat: CatPlace; boxesOpen: boolean }

/** The boxes that open in the skills scene, all at once. The HTML box lies under the JavaScript box and stays shut. */
export const OPENING_BOXES: BoxId[] = ['git', 'css', 'react', 'js'];

/** What a change between two states plays; `animate: false` means apply the new state at once. */
export type Step = 'jump-up' | 'jump-down' | 'open-boxes' | 'close-boxes' | 'fall-asleep' | 'wake-up' | 'ride' | 'sit';

const skillsX = STOPS.find((s) => s.id === 'skills')!.truckX;

/**
 * The state the characters should be in. `settledStop` is the stop the truck stands at (not just passes);
 * before the skills stop the cat sits on the boxes, from there on it stays on the cab roof. The skills scene
 * plays once per visit: after it (`skillsDone`) the cat stays on the roof all along the road and the boxes stay
 * shut — only at the finale does it jump down to sleep on them.
 */
export const characterStateAt = (truckX: number, settledStop: StopId | null, moving: boolean, { skillsDone = false } = {}): CharacterState => {
  if (settledStop === 'contact') return { cat: 'sleep', boxesOpen: false };
  if (skillsDone) return { cat: moving ? 'roof-ride' : 'roof-sit', boxesOpen: false };
  if (settledStop === 'skills') return { cat: 'roof-sit', boxesOpen: true };
  // at the skills stop itself the cat waits on the boxes until the truck has settled there
  if (truckX <= skillsX) return { cat: 'boxes', boxesOpen: false };
  return { cat: moving ? 'roof-ride' : 'roof-sit', boxesOpen: false };
};

const same = (a: CharacterState, b: CharacterState) => a.cat === b.cat && a.boxesOpen === b.boxesOpen;
const settle = (to: CharacterState): Step => (to.cat === 'roof-ride' ? 'ride' : 'sit');

/**
 * Scenes play only when leaving or arriving at a stop the truck stands at; anything else (fast scroll,
 * a menu jump passing stops) snaps straight to the new state.
 */
export const planChange = (from: CharacterState, to: CharacterState, fromSettled: boolean, toSettled: boolean): { animate: boolean; steps: Step[] } => {
  if (same(from, to)) return { animate: false, steps: [] };
  if (fromSettled && from.boxesOpen) {
    return { animate: true, steps: ['close-boxes', to.cat === 'boxes' ? 'jump-down' : settle(to)] };
  }
  if (fromSettled && from.cat === 'sleep') return { animate: true, steps: to.cat === 'boxes' ? ['wake-up'] : ['wake-up', 'jump-up', settle(to)] };
  if (toSettled && to.boxesOpen) return { animate: true, steps: from.cat === 'boxes' ? ['jump-up', 'open-boxes'] : ['open-boxes'] };
  // the finale: the cat jumps down from the roof onto the boxes and falls asleep there
  if (toSettled && to.cat === 'sleep') return { animate: true, steps: from.cat === 'boxes' ? ['fall-asleep'] : ['jump-down', 'fall-asleep'] };
  return { animate: false, steps: [] };
};
