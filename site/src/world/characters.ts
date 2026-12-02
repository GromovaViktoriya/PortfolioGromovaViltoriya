import { STOPS, type StopId } from './route';

/** Where the cat is: on the boxes in the cargo bed (awake, or asleep at the finale), or on the cab roof (sitting, riding). */
export type CatPlace = 'boxes' | 'roof-sit' | 'roof-ride' | 'sleep';

/** The five cargo boxes (keys of layout.truck.cargo). */
export type BoxId = 'html' | 'css' | 'js' | 'react' | 'git';

export interface CharacterState { cat: CatPlace; boxesOpen: boolean }

/** The boxes that open in the skills scene, all at once. The HTML box lies under the JavaScript box and stays shut. */
export const OPENING_BOXES: BoxId[] = ['git', 'css', 'react', 'js'];

/** What a change between two states plays; `animate: false` means apply the new state at once. */
export type Step = 'jump-up' | 'jump-down' | 'open-boxes' | 'close-boxes' | 'fall-asleep' | 'wake-up' | 'grip' | 'ungrip' | 'ride' | 'sit';

const skillsX = STOPS.find((s) => s.id === 'skills')!.truckX;

/**
 * The state the characters should be in. `settledStop` is the stop the truck stands at (not just passes);
 * before the skills stop the cat sits on the boxes, from there on it stays on the cab roof. The skills scene
 * plays once per visit: after it (`skillsDone`) the boxes stay shut. The cat still rides the roof only from the
 * skills stop on — before it, it has to be back on the boxes to fit under the tunnel arch.
 */
export const characterStateAt = (truckX: number, settledStop: StopId | null, moving: boolean, { skillsDone = false, onRoof = false } = {}): CharacterState => {
  if (settledStop === 'contact') return { cat: 'sleep', boxesOpen: false };
  if (settledStop === 'skills') return { cat: 'roof-sit', boxesOpen: !skillsDone };
  // at the skills stop itself the cat keeps its place until the truck has settled there (from the tunnel it waits
  // on the boxes, coming back from the finale it stays on the roof)
  if (truckX === skillsX && onRoof) return { cat: moving ? 'roof-ride' : 'roof-sit', boxesOpen: false };
  if (truckX <= skillsX) return { cat: 'boxes', boxesOpen: false };
  return { cat: moving ? 'roof-ride' : 'roof-sit', boxesOpen: false };
};

const same = (a: CharacterState, b: CharacterState) => a.cat === b.cat && a.boxesOpen === b.boxesOpen;
/** on the roof the cat crouches and grips it as the truck sets off (and sits up again once it stops) */
const settle = (to: CharacterState): Step => (to.cat === 'roof-ride' ? 'grip' : 'sit');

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
  // after the scene: down to the shut boxes when leaving skills backward, up onto the roof when back at skills
  if (fromSettled && from.cat === 'roof-sit' && to.cat === 'boxes') return { animate: true, steps: ['jump-down'] };
  if (toSettled && !to.boxesOpen && from.cat === 'boxes' && to.cat === 'roof-sit') return { animate: true, steps: ['jump-up'] };
  if (toSettled && to.boxesOpen) return { animate: true, steps: from.cat === 'boxes' ? ['jump-up', 'open-boxes'] : ['open-boxes'] };
  // the finale: the cat jumps down from the roof onto the boxes and falls asleep there
  if (toSettled && to.cat === 'sleep') return { animate: true, steps: from.cat === 'boxes' ? ['fall-asleep'] : ['jump-down', 'fall-asleep'] };
  // driving past skills without stopping (a menu drive, a long scroll): the cat still jumps between the roof and the
  // boxes on the way rather than popping from one to the other
  if (!toSettled && from.boxesOpen === to.boxesOpen && from.cat.startsWith('roof') && to.cat === 'boxes') return { animate: true, steps: ['jump-down'] };
  if (!toSettled && from.boxesOpen === to.boxesOpen && from.cat === 'boxes' && to.cat === 'roof-ride') return { animate: true, steps: ['jump-up', 'grip'] };
  // on the roof between stops too: the truck sets off — the cat crouches and grips; it stops — the cat sits up
  if (from.boxesOpen === to.boxesOpen && from.cat === 'roof-sit' && to.cat === 'roof-ride') return { animate: true, steps: ['grip'] };
  if (from.boxesOpen === to.boxesOpen && from.cat === 'roof-ride' && to.cat === 'roof-sit') return { animate: true, steps: ['ungrip'] };
  return { animate: false, steps: [] };
};
