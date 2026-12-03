import gsap from 'gsap';
import type { StopId } from '../../world/route';
import { OPENING_BOXES, characterStateAt, planChange, type BoxId, type CharacterState, type Step } from '../../world/characters';
import { planIdle, type Actor } from '../../world/idle';
import { gazeFrame } from '../../world/gaze';
import { dustFrame, dustOpacity, introOffset, swayStep, swayTransform, type Sway } from '../../world/motion';
import { wheelRotationDeg } from '../../world/wheel';
import { layout } from '../../world/layout';
import { showFrame } from './FrameStack';
import { HOLD_PAWS, ROOF_HOLD, ROOF_SEAT } from './roof';
import { ROOF_CLEAR_X } from '../../world/tunnel';
import { emitScene, onScene } from '../../shared/ride/sceneBus';
import { markSkillsPlayed, skillsPlayed } from '../../shared/ride/skillsMemory';
import { holdRide, isGliding, releaseRide } from '../../shared/ride/rideControl';
import { STOPS } from '../../world/route';

export interface Director {
  /** Called on every ride frame (and by the director itself once the truck stops). */
  tick(truckX: number, stop: StopId | null, nowMs: number): void;
  /** Jump the running scene (and any queued one) to its end. */
  finishScene(): void;
  /**
   * First visit at the ride start: the truck drives in from `distance` world px to the left (~1.2 s). Any wheel,
   * touch, key or scroll ends it at once. Returns whether it plays.
   */
  intro(distance: number, at: { atStart: boolean }): boolean;
  destroy(): void;
}

interface Opts { reduced: () => boolean; rng?: () => number; now?: () => number }

const SETTLE_MS = 200;
const MOVING_MS = 150;
/** driver and cat never change pose within this of each other */
const POSE_GAP_MS = 600;
/** the boxes open left to right over the cargo bed */
const BOX_ORDER: BoxId[] = ['git', 'css', 'react', 'html', 'js'];
const hasFrame = (name: string) => name in layout.truck.cat;
const WHEEL_R = layout.truck.wheels.front.r;
const SKILLS_X = STOPS.find((s) => s.id === 'skills')!.truckX;

/**
 * The owner's jump, [frame, seconds it holds]: pre-crouch and crouch on the boxes, the leap (drawn while the cat
 * flies along the arc), then touching down, landing and settling on the roof.
 */
export const JUMP: Array<[frame: string, hold: number]> = [
  ['pre-crouch', 0.28],
  ['crouch', 0.38],
  ['jump', 0.55],
  ['land-start', 0.16],
  ['pre-land', 0.26],
  ['land', 0.34],
];

const mid = (k: string) => layout.truck.cat[k].x + layout.truck.cat[k].w / 2;
/**
 * Where the cat host flies during the leap frame (truck-local world px). The owner drew the leap ahead of the crouch
 * and the touch-down behind it: the flight starts with the leap's middle over the crouch's and ends over the
 * touch-down's on the roof, so no frame change makes the cat jerk. Jumping down, the frames are mirrored.
 */
export const leapPath = (up: boolean): { from: number; to: number } => {
  const take = mid('crouch') - mid('jump');
  const land = mid('land-start') - mid('jump');
  return up ? { from: take, to: ROOF_SEAT.dx + land } : { from: ROOF_SEAT.dx - take, to: -land };
};
/** horizontal mirror axis for jumping back down (the centre of the sitting cat), truck-local world px */
const CAT_AXIS = `${layout.truck.cat.idle.x + layout.truck.cat.idle.w / 2}px ${layout.truck.cat.idle.y + layout.truck.cat.idle.h}px`;
/** sway pivot: where the rear wheel meets the road (truck-local world px) */
const PIVOT = `${layout.truck.wheels.rear.cx}px ${layout.truck.wheels.rear.cy + layout.truck.wheels.rear.r}px`;

/**
 * Falling asleep on the roof, [frame, seconds it holds]: a yawn (start → full → start → sit), then the cat
 * lies down, curls up and sleeps. ~2.5 s in all.
 */
export const FALL_ASLEEP: Array<[frame: string, hold: number]> = [
  ['yawn-start', 0.3],
  ['yawn-full', 0.45],
  ['yawn-start', 0.25],
  ['idle', 0.3],
  ['lying-down', 0.55],
  ['curling-up', 0.6],
  ['sleeping', 0],
];

/**
 * On the roof, between sitting and holding on: the cat crouches low (the jump's crouch frames) and slides into its
 * grip as the truck sets off; stopping, it goes the other way. [frame, seconds it holds]
 */
export const GRIP: Array<[frame: string, hold: number]> = [
  ['pre-crouch', 0.14],
  ['crouch', 0.2],
];

/** The finale: Viktoriya turns to the viewer and waves (the headlights blink twice with it), then stays turned. */
export const WAVE: Array<[frame: string, hold: number]> = [
  ['turn', 0.3],
  ...[1, 2, 3].flatMap((): Array<[string, number]> => [['wave-right', 0.32], ['wave-left', 0.32]]),
];
/**
 * While the truck stays at the finale she waves again after this pause, and again: a visitor watching the falling
 * star or reading the sign shouldn't miss the goodbye (the headlights blink only the first time).
 */
export const WAVE_AGAIN_MS = 6000;

/**
 * The ride's character director: from where the truck is, it decides the characters' state (world/characters),
 * plays time-based scenes on arrivals at and departures from stops, and keeps the driver and the cat alive
 * between them (world/idle). Everything is written straight to the truck's DOM (frame stacks, transforms).
 */
export const createDirector = (root: HTMLElement, { reduced, rng = Math.random, now = () => performance.now() }: Opts): Director => {
  const catHost = root.querySelector<HTMLElement>('[data-part="cat-host"]')!;
  const halves = [...root.querySelectorAll<HTMLElement>('[data-part="body-back"], [data-part="body-front"]')];
  halves.forEach((h) => { h.style.transformOrigin = PIVOT; });
  const dust = [...root.querySelectorAll<HTMLElement>('[data-part="dust"] img')];
  const wheels = [...root.querySelectorAll<HTMLElement>('[data-part^="truck-wheel"]')];
  const box = (id: BoxId) => root.querySelector<HTMLElement>(`[data-actor="cargo-${id}"]`)!;

  let state: CharacterState = { cat: 'boxes', boxesOpen: false };
  let stateSettled = false;
  let lastX = NaN;
  let lastStop: StopId | null = null;
  let lastMoveAt = -Infinity;
  let settledStop: StopId | null = null;
  /** the skills scene has played (the boxes opened): it doesn't play again this visit */
  let skillsDone = false;
  let scene: gsap.core.Timeline | null = null;
  const queue: Array<() => void> = [];
  let settleTimer = 0;
  const idleTimers: Record<Actor, number> = { driver: 0, cat: 0 };
  const lastPoseAt: Record<Actor, number> = { driver: -Infinity, cat: -Infinity };
  /** every one-off timer, so destroy() leaves nothing behind */
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
  };

  const restFrame = (actor: Actor): string => {
    if (actor === 'driver' && reversing) return 'look-back';
    if (gazeOf(actor)) return gazeOf(actor)!;
    // at the finale Viktoriya looks at the viewer
    if (actor === 'driver') return settledStop === 'contact' ? 'turn' : 'idle';
    if (state.cat === 'sleep') return 'sleeping';
    if (state.cat === 'roof-ride' && hasFrame('holding-on-roof')) return 'holding-on-roof';
    // on the boxes while the truck reverses the cat looks back over its shoulder (the body keeps facing ahead)
    if (state.cat === 'boxes' && reversing && hasFrame('look-back')) return 'look-back';
    // at skills, the chips in the cards: the cat on the roof faces the viewer
    if (state.cat === 'roof-sit' && settledStop === 'skills' && hasFrame('turn-front')) return 'turn-front';
    return 'idle';
  };

  // set once the cursor-following block below is created: the pose a head is turned to, while it follows
  let gazeOf: (actor: Actor) => string | null = () => null;
  /** the truck drives backwards: Viktoriya looks back over her shoulder */
  let reversing = false;
  /**
   * On the roof the cat faces the way the truck last drove: once it reverses the cat holds on facing left, and when
   * the truck stops it sits down facing left too, until the truck drives forward again. Mirrored about the middle of
   * the paws while holding on and about the middle of the sitting cat — both fall on the same spot of the roof, so
   * the cat stays put as it crouches in and out of its grip. On the boxes it only turns its head (restFrame).
   */
  const catStack = root.querySelector<HTMLElement>('[data-actor="cat"]')!;
  const MIRROR_X = (HOLD_PAWS.hind.x + HOLD_PAWS.front.x) / 2;
  const SIT_AXIS_X = layout.truck.cat.idle.x + layout.truck.cat.idle.w / 2;
  let catLeft = false;
  /** the cat host's current kind of placement (placeCat) */
  let catKind: 'sit' | 'hold' = 'sit';
  /** the scene playing is only crouching into or out of the grip: it plays facing the cat's way */
  let gripScene = false;
  /** the scene plays at a stop the truck stands at (not on the move) */
  let sceneAtStop = false;
  /** the scene is the cat jumping down while the truck drives (backward past skills) */
  let travelJumpDown = false;
  /** the running scene's own pace (departures play faster); a scene hurried by a change of course returns to it */
  let sceneSpeed = 1;
  const catMirrored = () => catLeft && (state.cat === 'roof-ride' || state.cat === 'roof-sit') && (!scene || gripScene);
  const syncCatFacing = () => {
    gsap.set(catStack, { scaleX: catMirrored() ? -1 : 1, transformOrigin: `${catKind === 'hold' ? MIRROR_X : SIT_AXIS_X}px 0px` });
  };
  const setCatLeft = (on: boolean) => {
    if (on === catLeft) return;
    catLeft = on;
    syncCatFacing();
  };
  const setReversing = (on: boolean) => {
    if (on === reversing) return;
    reversing = on;
    if (!(on && reduced())) pose('driver', restFrame('driver'));
    if (state.cat === 'boxes' && !scene) pose('cat', restFrame('cat'));
    syncCatFacing();
  };

  const pose = (actor: Actor, frame: string) => {
    showFrame(root, actor, frame);
    lastPoseAt[actor] = now();
  };

  /** the cat host on the boxes, or on the roof with the offset of the kind of pose shown (roof.ts) */
  const placeCat = (where: 'boxes' | 'roof', kind: 'sit' | 'hold' = 'sit') => {
    catHost.dataset.place = where;
    const o = kind === 'hold' ? ROOF_HOLD : ROOF_SEAT;
    const turn = kind === 'hold' && where === 'roof' ? ROOF_HOLD : null;
    gsap.set(catHost, where === 'roof' ? { x: o.dx, y: o.dy, rotation: turn ? turn.rotate : 0, transformOrigin: turn ? `${turn.pivot.x}px ${turn.pivot.y}px` : CAT_AXIS } : { x: 0, y: 0, rotation: 0 });
    catKind = turn ? 'hold' : 'sit';
    syncCatFacing();
  };

  /** the visible frame of each box (the actor wrapper itself is a 0×0 anchor at the truck origin) */
  const boxRects = () => Object.fromEntries(BOX_ORDER.map((id) => {
    const img = [...box(id).querySelectorAll<HTMLElement>('[data-frame]')].find((f) => f.style.opacity !== '0') ?? box(id);
    return [id, img.getBoundingClientRect()];
  })) as Record<BoxId, DOMRect>;
  BOX_ORDER.forEach((id) => {
    const p = layout.truck.cargo[id].closed;
    box(id).style.transformOrigin = `${p.x + p.w / 2}px ${p.y + p.h}px`;
  });
  let boxesShown = false;

  /** Show a state at once (snaps, reduced motion, scene ends). */
  const apply = (s: CharacterState) => {
    // the boxes close as the truck leaves skills: from now on the scene doesn't play again
    if (state.boxesOpen && !s.boxesOpen) skillsDone = true;
    if (s.boxesOpen) markSkillsPlayed();
    state = s;
    if (s.boxesOpen !== boxesShown) {
      boxesShown = s.boxesOpen;
      emitScene(s.boxesOpen ? { type: 'skills-open', boxes: boxRects(), delayMs: 0 } : { type: 'skills-close', boxes: boxRects(), back: false });
    }
    placeCat(s.cat === 'boxes' || s.cat === 'sleep' ? 'boxes' : 'roof', s.cat === 'roof-ride' && hasFrame('holding-on-roof') ? 'hold' : 'sit');
    pose('cat', restFrame('cat'));
    syncCatFacing();
    BOX_ORDER.forEach((id) => showFrame(root, `cargo-${id}`, s.boxesOpen && OPENING_BOXES.includes(id) ? 'open' : 'closed'));
  };

  // ---- scenes: one GSAP timeline per change, built from the planned steps ----
  const addStep = (tl: gsap.core.Timeline, step: Step) => {
    const frame = (f: string) => () => pose('cat', f);
    switch (step) {
      case 'jump-up':
      case 'jump-down': {
        const up = step === 'jump-up';
        const [x0, y0, x1, y1] = up ? [0, 0, ROOF_SEAT.dx, ROOF_SEAT.dy] : [ROOF_SEAT.dx, ROOF_SEAT.dy, 0, 0];
        const leap = leapPath(up);
        const apex = Math.min(y0, y1) - 40;
        const hold = (i: number) => `+=${JUMP[i - 1][1]}`;
        // Viktoriya glances at the jump only at a stop; on the move she watches the road
        const driver = (f: string) => () => { if (sceneAtStop) pose('driver', f); };
        if (up) {
          // the cat eyes the roof; Viktoriya hears it and glances back
          tl.call(frame('look-up')).call(driver('look-back')).call(frame(JUMP[0][0]), [], '+=0.45');
        } else {
          // mirrored, so the same frames leap down to the left
          tl.call(() => { gsap.set(catHost, { scaleX: -1, transformOrigin: CAT_AXIS }); frame(JUMP[0][0])(); });
        }
        tl.call(frame(JUMP[1][0]), [], hold(1))
          .call(() => { gsap.set(catHost, { x: leap.from }); frame(JUMP[2][0])(); if (up) driver('look-up')(); }, [], hold(2))
          .to(catHost, { x: leap.to, duration: JUMP[2][1], ease: 'power1.inOut' }, '>')
          .to(catHost, { y: apex, duration: JUMP[2][1] * 0.45, ease: 'power1.out' }, '<')
          .to(catHost, { y: y1, duration: JUMP[2][1] * 0.55, ease: 'power1.in' }, '>')
          .call(() => { gsap.set(catHost, { x: x1, y: y1 }); frame(JUMP[3][0])(); })
          .call(frame(JUMP[4][0]), [], hold(4))
          .call(frame(JUMP[5][0]), [], hold(5))
          .call(() => { catHost.dataset.place = up ? 'roof' : 'boxes'; gsap.set(catHost, { scaleX: 1 }); frame('idle')(); }, [], hold(6));
        // landed: Viktoriya turns to the viewer for a moment («did you see that?»), then back to the road
        if (up) tl.call(() => { if (!sceneAtStop) return; pose('driver', 'turn'); later(() => pose('driver', restFrame('driver')), 1200); });
        gsap.set(catHost, { x: x0, y: y0, scaleX: 1 });
        break;
      }
      case 'open-boxes':
        // the chips leave the boxes while the last lids are still opening
        tl.call(() => { boxesShown = true; markSkillsPlayed(); emitScene({ type: 'skills-open', boxes: boxRects(), delayMs: 0 }); }, [], '>+=0.2');
        tl.addLabel('lids', '<-=0.2');
        // all the lids pop open together (the HTML box stays shut under the JavaScript one)
        OPENING_BOXES.forEach((id, i) => {
          tl.call(() => showFrame(root, `cargo-${id}`, 'open'), [], i === 0 ? 'lids' : '<')
            .fromTo(box(id), { scale: 1 }, { scale: 1.06, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.out' }, '<');
        });
        // the cat watches the chips: back at the boxes as they spurt out, then up as they fly over into the cards;
        // once they have landed it turns to the viewer (restFrame)
        tl.call(frame('look-back'), [], 'lids').call(frame('look-up'), [], 'lids+=0.55').set({}, {}, 'lids+=2.2');
        break;
      case 'grip':
      case 'ungrip': {
        if (!GRIP.every(([f]) => hasFrame(f)) || !hasFrame('holding-on-roof')) break;
        // the crouch frames are drawn with the front paws where the sitting cat's are: they stay on the seat, nothing
        // slides; only the grip itself stretches out along the roof
        const [pre, low] = GRIP;
        if (step === 'grip') {
          tl.call(() => { placeCat('roof'); frame(pre[0])(); })
            .call(frame(low[0]), [], `+=${pre[1]}`)
            .call(() => { placeCat('roof', 'hold'); frame('holding-on-roof')(); }, [], `+=${low[1]}`);
        } else {
          tl.call(() => { placeCat('roof'); frame(low[0])(); })
            .call(frame(pre[0]), [], `+=${low[1]}`)
            .call(frame('idle'), [], `+=${pre[1]}`);
        }
        break;
      }
      case 'close-boxes':
        // the lids shut at once; the chips stay in the cards (the scene played once this visit)
        tl.call(() => {
          boxesShown = false;
          emitScene({ type: 'skills-close', boxes: boxRects(), back: false });
          OPENING_BOXES.forEach((id) => showFrame(root, `cargo-${id}`, 'closed'));
        });
        break;
      case 'fall-asleep':
        // on the boxes, where the cat rode at the start (the jump-down step brings it there)
        tl.call(() => placeCat('boxes'));
        FALL_ASLEEP.forEach(([f], i) => {
          tl.call(frame(f), [], i === 0 ? '>' : `>+=${FALL_ASLEEP[i - 1][1]}`);
        });
        break;
      case 'wake-up':
        tl.call(frame('curling-up')).call(frame('lying-down'), [], '+=0.15').call(frame('idle'), [], '+=0.15');
        break;
      case 'ride':
      case 'sit':
        break;
    }
  };

  const play = (to: CharacterState, steps: Step[]) => {
    releaseGaze();
    const tl = gsap.timeline({ paused: true });
    // a scene often starts from inside a GSAP tick (the ride's own update), where its first callbacks can be
    // skipped: the opening actions sit at 0.02 s and run right away, synchronously, before the scene plays on
    tl.set({}, {}, 0.02);
    gripScene = steps.every((s) => s === 'grip' || s === 'ungrip');
    steps.forEach((s) => addStep(tl, s));
    tl.eventCallback('onComplete', () => {
      releaseRide(); // the skills scene held the ride still (change)
      apply(to);
      scene = null;
      syncCatFacing();
      queue.shift()?.();
      updateGaze(); // the scene is over: look at the cursor again if it is still moving
    });
    scene = tl;
    syncCatFacing(); // scenes (the jumps) play facing right
    tl.time(0.025);
    tl.play();
  };

  const change = (to: CharacterState, toSettled: boolean) => {
    const from = state;
    if (from.boxesOpen && !to.boxesOpen) skillsDone = true; // leaving skills: the scene has played
    const plan = planChange(from, to, stateSettled, toSettled);
    stateSettled = toSettled;
    if (!plan.animate || reduced()) {
      apply(to);
      return;
    }
    const departing = !toSettled;
    sceneAtStop = toSettled;
    travelJumpDown = !toSettled && plan.steps.includes('jump-down');
    state = to; // the target is known now; the scene catches the DOM up
    play(to, plan.steps);
    // the truck is already driving away: departures with a jump play at double speed so the cat isn't left mid-air
    // and a jump down on the move (backward past skills) is quicker still, so the cat is on the boxes well before the tunnel
    // arriving at skills the first time: the ride holds still until the chips have landed, so no scroll, key or
    // drag can skip the scene (the chips would sit in their cards without ever having flown)
    if (toSettled && plan.steps.includes('open-boxes')) holdRide();
    sceneSpeed = departing && plan.steps.some((s) => s === 'jump-up' || s === 'jump-down' || s === 'wake-up') ? (travelJumpDown ? 2.4 : 2) : 1;
    scene?.timeScale(sceneSpeed);
  };

  const evaluate = () => {
    const t = now();
    const moving = t - lastMoveAt < MOVING_MS;
    if (!moving) setReversing(false);
    const prevSettled = settledStop;
    settledStop = !moving && lastStop && t - lastMoveAt >= SETTLE_MS ? lastStop : null;
    if (settledStop === 'contact' && prevSettled !== 'contact' && !reduced()) waveHello();
    else if (settledStop !== prevSettled && (settledStop === 'contact' || prevSettled === 'contact') && !reversing) pose('driver', restFrame('driver'));
    if (settledStop === null && !(sight && !moving)) releaseGaze();
    // open boxes mean the scene has played; while the truck still stands at skills they stay open
    const target = state.boxesOpen && settledStop === 'skills' ? state : characterStateAt(lastX, settledStop, moving, { skillsDone: skillsDone || state.boxesOpen || skillsPlayed(), onRoof: state.cat === 'roof-ride' || state.cat === 'roof-sit' });
    const toSettled = settledStop !== null;
    if (target.cat === state.cat && target.boxesOpen === state.boxesOpen) {
      queue.length = 0;
      scene?.timeScale(sceneSpeed);
      stateSettled = toSettled || stateSettled && !moving;
      return;
    }
    if (scene) {
      // leaving mid-scene: hurry it and follow with the new change
      scene.timeScale(3);
      queue.length = 0;
      queue.push(() => change(target, toSettled));
      return;
    }
    change(target, toSettled);
  };

  /**
   * A fast reverse toward the tunnel: the cat's jump down speeds up so it lands on the boxes before the roof meets
   * the arch (and is finished at once if the truck is already there).
   */
  /** jump the running scene (and the queued ones it hands over to) to the end */
  const finishScenes = () => {
    for (let g = 0; scene && g < 8; g++) scene.progress(1);
  };
  const hurryTowardTunnel = () => {
    if (!scene || !travelJumpDown || speed > -40) return;
    const left = lastX - ROOF_CLEAR_X;
    if (left <= 0) return finishScenes();
    const need = (scene.duration() - scene.time()) / (left / -speed);
    // a little quicker if needed, never a frantic blur (the menu drive slows down before the tunnel anyway)
    scene.timeScale(Math.min(3.5, Math.max(sceneSpeed, need * 1.2)));
  };

  // ---- idle life ----
  const driverBeat = (frame: string, holdMs: number) => {
    pose('driver', frame);
    later(() => pose('driver', restFrame('driver')), holdMs);
  };

  /**
   * Arriving at the finale: Viktoriya waves to the viewer (WAVE) and the headlights blink twice; then she waves again
   * every WAVE_AGAIN_MS while the truck stays (a new arrival starts a new run, so an old one never doubles it).
   */
  let waveRun = 0;
  const waveHello = (first = true) => {
    if (!WAVE.every(([f]) => f in layout.truck.driver)) return driverBeat('smile', 1500);
    const run = first ? ++waveRun : waveRun;
    const total = WAVE.reduce((s, [, h]) => s + h, 0) * 1000;
    greetUntil = now() + total;
    const atFinale = () => settledStop === 'contact' && run === waveRun;
    let at = 0;
    WAVE.forEach(([f, hold], i) => {
      later(() => { if (atFinale()) pose('driver', f); }, at * 1000);
      if (first && i === 1) later(() => { if (atFinale()) flash(); }, at * 1000);
      at += hold;
    });
    later(() => { if (atFinale()) pose('driver', restFrame('driver')); }, total);
    later(() => { if (atFinale() && !reduced()) waveHello(false); }, total + WAVE_AGAIN_MS);
  };

  /** Both look at the viewer for a moment (after the truck drives in); idle beats wait meanwhile. */
  const GREET_MS = 1800;
  let greetUntil = -Infinity;
  const greet = () => {
    greetUntil = now() + GREET_MS;
    pose('driver', 'turn');
    pose('cat', 'turn-front');
    later(() => { pose('driver', restFrame('driver')); if (!scene) pose('cat', restFrame('cat')); }, GREET_MS);
  };

  // ---- following the cursor: at a stop, once the scene is over, both turn their heads toward it ----
  const FOLLOW_MS = 4000;
  let cursor: { x: number; y: number } | null = null;
  let cursorAt = -Infinity;
  let gazeTimer = 0;
  let releaseTimer = 0;
  const gaze: Record<Actor, string | null> = { driver: null, cat: null };
  // something in the sky they watch (the sunset swallow, SkyEvents.tsx): while it flies it wins over the cursor
  let sight: { x: number; y: number } | null = null;
  // the cursor is followed at a stop; the swallow wherever the truck stands (it only comes then)
  const standing = () => now() - lastMoveAt >= SETTLE_MS;
  const following = () => !reduced() && !scene && (sight !== null ? standing() : settledStop !== null && now() - cursorAt < FOLLOW_MS);
  gazeOf = (a) => (following() && canLook(a) ? gaze[a] : null);
  const headOf = (actor: Actor) => {
    const r = root.querySelector<HTMLElement>(`[data-actor="${actor}"] > [data-frame="idle"]`)!.getBoundingClientRect();
    // the cat's head is at the right of its frame, at the left when it sits facing left
    return actor === 'driver' ? { x: r.left + r.width * 0.62, y: r.top + r.height * 0.2 } : { x: r.left + r.width * (catMirrored() ? 0.28 : 0.72), y: r.top + r.height * 0.18 };
  };
  const visibleFrame = (actor: Actor) => [...root.querySelectorAll<HTMLElement>(`[data-actor="${actor}"] > [data-frame]`)].find((i) => i.style.opacity !== '0')?.dataset.frame;
  const canLook = (actor: Actor) => actor === 'driver' || state.cat === 'boxes' || state.cat === 'roof-sit';
  const releaseGaze = () => {
    (['driver', 'cat'] as Actor[]).forEach((a) => {
      if (gaze[a] === null) return;
      gaze[a] = null;
      if (!(a === 'cat' && scene)) pose(a, restFrame(a));
    });
  };
  const updateGaze = () => {
    const target = sight ?? cursor;
    if (!target || !following()) return releaseGaze();
    (['driver', 'cat'] as Actor[]).forEach((a) => {
      if (!canLook(a)) return;
      const h = headOf(a);
      // the cat facing left sees the world mirrored: the poses turn its head the other way
      const f = gazeFrame(a, (target.x - h.x) * (a === 'cat' && catMirrored() ? -1 : 1), target.y - h.y, gaze[a]);
      if (now() < greetUntil) { gaze[a] = f; return; } // the greeting finishes first, then the head follows
      if (f !== gaze[a] || visibleFrame(a) !== f) {
        gaze[a] = f;
        pose(a, f);
      }
    });
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    cursor = { x: e.clientX, y: e.clientY };
    cursorAt = now();
    if (!gazeTimer) gazeTimer = window.setTimeout(() => { gazeTimer = 0; updateGaze(); }, 120);
    window.clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(() => { if (!sight) releaseGaze(); }, FOLLOW_MS);
  };
  /** the swallow's flight: heads follow it; once it has gone they look a moment longer, then back to the cursor or rest */
  const onSight = (at: { x: number; y: number } | null) => {
    sight = at;
    window.clearTimeout(releaseTimer);
    if (at) {
      if (!gazeTimer) gazeTimer = window.setTimeout(() => { gazeTimer = 0; updateGaze(); }, 120);
      return;
    }
    releaseTimer = window.setTimeout(updateGaze, 700);
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  const schedule = (actor: Actor, waitMs: number) => {
    window.clearTimeout(idleTimers[actor]);
    if (reduced() || document.hidden) return;
    idleTimers[actor] = window.setTimeout(() => beat(actor), waitMs);
  };

  const beat = (actor: Actor) => {
    const other: Actor = actor === 'driver' ? 'cat' : 'driver';
    if (now() < greetUntil) return schedule(actor, greetUntil - now() + POSE_GAP_MS);
    if (following() || (reversing && (actor === 'driver' || state.cat === 'boxes'))) return schedule(actor, 1000);
    if (now() - lastPoseAt[other] < POSE_GAP_MS || scene) return schedule(actor, POSE_GAP_MS);
    const stopped = now() - lastMoveAt >= MOVING_MS;
    const b = planIdle(actor, { stopped, cat: state.cat, hasRideBlink: hasFrame('holding-on-roof-eyes-closed') }, rng);
    if (!b) return schedule(actor, 1000);
    // facing the viewer at the finale, she blinks facing the viewer too
    let frame = actor === 'driver' && b.frame === 'blink' && restFrame('driver') === 'turn' ? 'turn-and-blink' : b.frame;
    // the cat facing the viewer at skills only blinks (the other gestures are drawn with the head in profile)
    let holdMs = b.holdMs;
    if (actor === 'cat' && restFrame('cat') === 'turn-front') {
      frame = hasFrame('look-front-closed-eyes') ? 'look-front-closed-eyes' : 'turn-front';
      holdMs = 150;
    }
    pose(actor, frame);
    later(() => { if (!(actor === 'cat' && scene)) pose(actor, restFrame(actor)); }, holdMs);
    schedule(actor, b.holdMs + b.waitMs);
  };

  const onVisibility = () => {
    if (document.hidden) {
      window.clearTimeout(idleTimers.driver);
      window.clearTimeout(idleTimers.cat);
    } else {
      schedule('driver', 1500);
      schedule('cat', 2500);
    }
  };
  // ---- motion: body sway against acceleration, dust while driving (only while something moves) ----
  let sway: Sway = { angle: 0, v: 0 };
  let speed = 0;
  let accel = 0;
  let lastTickAt = -Infinity;
  let raf = 0;
  let frameAt = 0;
  let dip = 0;
  let introTween: gsap.core.Tween | null = null;
  let dipTween: gsap.core.Tween | null = null;

  const paintMotion = (t: number) => {
    const { rotateDeg, dyPx } = swayTransform(sway);
    const tf = `translateY(${(dyPx + dip).toFixed(2)}px) rotate(${rotateDeg.toFixed(3)}deg)`;
    halves.forEach((h) => { h.style.transform = tf; });
    const o = dustOpacity(Math.abs(speed));
    const f = dustFrame(t);
    dust.forEach((img, i) => { img.style.opacity = i === f ? o.toFixed(2) : '0'; });
  };

  const loop = () => {
    raf = 0;
    const t = now();
    const dt = Math.min(0.05, Math.max(0.001, (t - frameAt) / 1000));
    frameAt = t;
    if (t - lastTickAt > 120 && !introTween) { speed = 0; accel = 0; }
    sway = swayStep(sway, accel, dt);
    accel *= 0.9;
    paintMotion(t);
    const busy = Math.abs(sway.angle) > 0.005 || Math.abs(sway.v) > 0.01 || Math.abs(speed) > 1 || introTween;
    if (busy) raf = window.requestAnimationFrame(loop);
  };
  const wake = () => {
    if (raf || reduced()) return;
    frameAt = now();
    raf = window.requestAnimationFrame(loop);
  };

  let introCut = false;
  const endIntro = () => { introCut = true; introTween?.progress(1); };
  const onUserMove = () => endIntro();

  apply(state);
  document.addEventListener('visibilitychange', onVisibility);
  // a press in the skills panel ends the scene at once (useChipFlight)
  const flash = () => {
    const el = root.ownerDocument.querySelector<HTMLElement>('[data-part="flash"]');
    if (!el) return;
    gsap.killTweensOf(el);
    // high beam: two 120 ms flashes (one soft flash with reduced motion)
    const tl = gsap.timeline();
    const peak = reduced() ? 0.5 : 1;
    tl.fromTo(el, { opacity: 0 }, { opacity: peak, duration: 0.06 }).to(el, { opacity: 0, duration: 0.12, delay: 0.06 });
    if (!reduced()) tl.to(el, { opacity: 1, duration: 0.06, delay: 0.06 }).to(el, { opacity: 0, duration: 0.2, delay: 0.06 });
  };
  const offScene = onScene((e) => {
    if (e.type === 'finish') for (let g = 0; scene && g < 8; g++) scene.progress(1);
    if (e.type === 'flash') flash();
    if (e.type === 'look') onSight({ x: e.x, y: e.y });
    if (e.type === 'look-end') onSight(null);
  });
  schedule('driver', 1500);
  schedule('cat', 2500);

  return {
    tick(truckX, stop, nowMs) {
      if (!Number.isNaN(lastX) && nowMs > lastTickAt) {
        const dt = (nowMs - lastTickAt) / 1000;
        const v = (truckX - lastX) / dt;
        accel = (v - speed) / dt;
        speed = v;
        if (!reduced() && !scene) setReversing(v < -40 ? true : v > 40 ? false : reversing);
        if (!reduced()) setCatLeft(v < -40 ? true : v > 40 ? false : catLeft);
        wake();
      }
      lastTickAt = nowMs;
      // the first arrival at skills: the ride holds at the stop right away, so no held key, wheel or drag carries the
      // truck past it before the scene starts (a menu drive passes by, as it does every stop)
      if (truckX === SKILLS_X && !skillsPlayed() && !reduced() && !isGliding()) holdRide();
      if (Math.abs(truckX - lastX) > 0.5 || Number.isNaN(lastX)) lastMoveAt = nowMs;
      lastX = truckX;
      lastStop = stop;
      evaluate();
      hurryTowardTunnel();
      // the ride renders only while scrolling: re-check once the truck has had time to settle
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(evaluate, SETTLE_MS + 20);
    },
    intro(distance, { atStart }) {
      if (!atStart || reduced() || introTween) return false;
      const p = { t: 0 };
      let prevOff = distance;
      const baseDeg = wheelRotationDeg(Number.isNaN(lastX) ? 0 : lastX, WHEEL_R);
      ['wheel', 'touchstart', 'keydown', 'scroll'].forEach((e) => window.addEventListener(e, onUserMove, { passive: true, once: true }));
      introTween = gsap.to(p, {
        t: 1,
        duration: 1.2,
        ease: 'none',
        onUpdate: () => {
          const off = introOffset(p.t) * distance;
          root.style.transform = `translateX(${(-off).toFixed(1)}px)`;
          const deg = baseDeg - (off / WHEEL_R) * (180 / Math.PI);
          wheels.forEach((w) => { w.style.transform = `rotate(${deg}deg)`; });
          speed = (prevOff - off) * 60;
          prevOff = off;
          wake();
        },
        onComplete: () => {
          root.style.transform = '';
          speed = 0;
          introTween = null;
          ['wheel', 'touchstart', 'keydown', 'scroll'].forEach((e) => window.removeEventListener(e, onUserMove));
          // arrived: Viktoriya and the cat turn to the viewer (not when the visitor already scrolled on)
          if (!introCut) greet();
          // the body settles on its springs as the truck stops
          dipTween = gsap.fromTo({ d: 0 }, { d: 0 }, { d: 2, duration: 0.125, yoyo: true, repeat: 1, ease: 'power1.out', onUpdate() { dip = (this.targets()[0] as { d: number }).d; wake(); } });
        },
      });
      return true;
    },
    finishScene() {
      for (let guard = 0; scene && guard < 8; guard++) scene.progress(1);
    },
    destroy() {
      releaseRide();
      scene?.kill();
      introTween?.kill();
      dipTween?.kill();
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      offScene();
      window.removeEventListener('pointermove', onPointer);
      window.clearTimeout(gazeTimer);
      window.clearTimeout(releaseTimer);
      if (raf) window.cancelAnimationFrame(raf);
      ['wheel', 'touchstart', 'keydown', 'scroll'].forEach((e) => window.removeEventListener(e, onUserMove));
      window.clearTimeout(settleTimer);
      window.clearTimeout(idleTimers.driver);
      window.clearTimeout(idleTimers.cat);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
};
