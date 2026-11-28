import gsap from 'gsap';
import type { StopId } from '../../world/route';
import { characterStateAt, planChange, type BoxId, type CharacterState, type Step } from '../../world/characters';
import { planIdle, type Actor } from '../../world/idle';
import { layout } from '../../world/layout';
import { showFrame } from './FrameStack';
import { ROOF_LYING, ROOF_SEAT } from './roof';

export interface Director {
  /** Called on every ride frame (and by the director itself once the truck stops). */
  tick(truckX: number, stop: StopId | null, nowMs: number): void;
  /** Jump the running scene (and any queued one) to its end. */
  finishScene(): void;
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

/**
 * Falling asleep on the roof, [frame, seconds it holds]: a yawn (start → full → start → sit), then the cat
 * curls up and lies down to sleep. ~2.5 s in all.
 */
export const FALL_ASLEEP: Array<[frame: string, hold: number]> = [
  ['yawn-start', 0.3],
  ['yawn-full', 0.45],
  ['yawn-start', 0.25],
  ['idle', 0.3],
  ['curling-up', 0.55],
  ['lying-down', 0.6],
  ['sleeping', 0],
];

/**
 * The ride's character director: from where the truck is, it decides the characters' state (world/characters),
 * plays time-based scenes on arrivals at and departures from stops, and keeps the driver and the cat alive
 * between them (world/idle). Everything is written straight to the truck's DOM (frame stacks, transforms).
 */
export const createDirector = (root: HTMLElement, { reduced, rng = Math.random, now = () => performance.now() }: Opts): Director => {
  const catHost = root.querySelector<HTMLElement>('[data-part="cat-host"]')!;
  const box = (id: BoxId) => root.querySelector<HTMLElement>(`[data-actor="cargo-${id}"]`)!;

  let state: CharacterState = { cat: 'boxes', boxesOpen: false };
  let stateSettled = false;
  let lastX = NaN;
  let lastStop: StopId | null = null;
  let lastMoveAt = -Infinity;
  let settledStop: StopId | null = null;
  let scene: gsap.core.Timeline | null = null;
  const queue: Array<() => void> = [];
  let settleTimer = 0;
  const idleTimers: Record<Actor, number> = { driver: 0, cat: 0 };
  const lastPoseAt: Record<Actor, number> = { driver: -Infinity, cat: -Infinity };

  const restFrame = (actor: Actor): string => {
    if (actor === 'driver') return 'idle';
    if (state.cat === 'roof-sleep') return 'sleeping';
    if (state.cat === 'roof-ride' && hasFrame('ride')) return 'ride';
    return 'idle';
  };

  const pose = (actor: Actor, frame: string) => {
    showFrame(root, actor, frame);
    lastPoseAt[actor] = now();
  };

  const placeCat = (where: 'boxes' | 'roof', lying = false) => {
    catHost.dataset.place = where;
    const o = lying ? ROOF_LYING : ROOF_SEAT;
    gsap.set(catHost, where === 'roof' ? { x: o.dx, y: o.dy } : { x: 0, y: 0 });
  };

  /** Show a state at once (snaps, reduced motion, scene ends). */
  const apply = (s: CharacterState) => {
    state = s;
    placeCat(s.cat === 'boxes' ? 'boxes' : 'roof', s.cat === 'roof-sleep');
    pose('cat', restFrame('cat'));
    BOX_ORDER.forEach((id) => showFrame(root, `cargo-${id}`, s.boxesOpen ? 'open' : 'closed'));
  };

  // ---- scenes: one GSAP timeline per change, built from the planned steps ----
  const addStep = (tl: gsap.core.Timeline, step: Step, from: CharacterState) => {
    const frame = (f: string) => () => pose('cat', f);
    switch (step) {
      case 'jump-up':
      case 'jump-down': {
        const up = step === 'jump-up';
        const [x0, y0, x1, y1] = up ? [0, 0, ROOF_SEAT.dx, ROOF_SEAT.dy] : [ROOF_SEAT.dx, ROOF_SEAT.dy, 0, 0];
        const apex = Math.min(y0, y1) - 40;
        tl.call(frame('turn'))
          .call(frame(hasFrame('crouch') ? 'crouch' : 'idle'), [], '+=0.3')
          .call(frame(hasFrame('flight') ? 'flight' : 'idle'), [], '+=0.15')
          .to(catHost, { x: x1, duration: 0.45, ease: 'none' }, '>')
          .to(catHost, { y: apex, duration: 0.2, ease: 'power1.out' }, '<')
          .to(catHost, { y: y1, duration: 0.25, ease: 'power1.in' }, '>')
          .call(frame(hasFrame('land') ? 'land' : 'idle'))
          .call(() => { catHost.dataset.place = up ? 'roof' : 'boxes'; frame('idle')(); }, [], '+=0.15');
        gsap.set(catHost, { x: x0, y: y0 });
        break;
      }
      case 'open-boxes':
        BOX_ORDER.forEach((id, i) => {
          const at = i * 0.12;
          tl.call(() => showFrame(root, `cargo-${id}`, 'open'), [], at === 0 ? '>' : `<+=0.12`)
            .fromTo(box(id), { scale: 1 }, { scale: 1.06, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.out', transformOrigin: '50% 100%' }, '<');
        });
        break;
      case 'close-boxes':
        [...BOX_ORDER].reverse().forEach((id) => tl.call(() => showFrame(root, `cargo-${id}`, 'closed'), [], '+=0.06'));
        break;
      case 'fall-asleep':
        if (from.cat === 'boxes') tl.call(() => placeCat('roof'));
        FALL_ASLEEP.forEach(([f], i) => {
          const lying = f === 'curling-up' || f === 'lying-down' || f === 'sleeping';
          tl.call(() => { if (lying) placeCat('roof', true); frame(f)(); }, [], i === 0 ? '>' : `>+=${FALL_ASLEEP[i - 1][1]}`);
        });
        break;
      case 'wake-up':
        tl.call(frame('lying-down')).call(frame('curling-up'), [], '+=0.15').call(() => { placeCat('roof'); frame('idle')(); }, [], '+=0.15');
        break;
      case 'ride':
      case 'sit':
        break;
    }
  };

  const play = (from: CharacterState, to: CharacterState, steps: Step[]) => {
    const tl = gsap.timeline({ paused: true });
    steps.forEach((s) => addStep(tl, s, from));
    tl.eventCallback('onComplete', () => {
      apply(to);
      scene = null;
      queue.shift()?.();
    });
    scene = tl;
    tl.play();
  };

  const change = (to: CharacterState, toSettled: boolean) => {
    const from = state;
    const plan = planChange(from, to, stateSettled, toSettled);
    stateSettled = toSettled;
    if (!plan.animate || reduced()) {
      apply(to);
      return;
    }
    state = to; // the target is known now; the scene catches the DOM up
    play(from, to, plan.steps);
  };

  const evaluate = () => {
    const t = now();
    const moving = t - lastMoveAt < MOVING_MS;
    const prevSettled = settledStop;
    settledStop = !moving && lastStop && t - lastMoveAt >= SETTLE_MS ? lastStop : null;
    if (settledStop === 'contact' && prevSettled !== 'contact' && !reduced()) driverBeat('smile', 1500);
    const target = characterStateAt(lastX, settledStop, moving);
    const toSettled = settledStop !== null;
    if (target.cat === state.cat && target.boxesOpen === state.boxesOpen) {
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

  // ---- idle life ----
  const driverBeat = (frame: string, holdMs: number) => {
    pose('driver', frame);
    window.setTimeout(() => pose('driver', 'idle'), holdMs);
  };

  const schedule = (actor: Actor, waitMs: number) => {
    window.clearTimeout(idleTimers[actor]);
    if (reduced() || document.hidden) return;
    idleTimers[actor] = window.setTimeout(() => beat(actor), waitMs);
  };

  const beat = (actor: Actor) => {
    const other: Actor = actor === 'driver' ? 'cat' : 'driver';
    if (now() - lastPoseAt[other] < POSE_GAP_MS || (actor === 'cat' && scene)) return schedule(actor, POSE_GAP_MS);
    const stopped = now() - lastMoveAt >= MOVING_MS;
    const b = planIdle(actor, { stopped, cat: state.cat, hasRideBlink: hasFrame('ride-blink') }, rng);
    if (!b) return schedule(actor, 1000);
    pose(actor, b.frame);
    window.setTimeout(() => { if (!(actor === 'cat' && scene)) pose(actor, restFrame(actor)); }, b.holdMs);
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
  apply(state);
  document.addEventListener('visibilitychange', onVisibility);
  schedule('driver', 1500);
  schedule('cat', 2500);

  return {
    tick(truckX, stop, nowMs) {
      if (Math.abs(truckX - lastX) > 0.5 || Number.isNaN(lastX)) lastMoveAt = nowMs;
      lastX = truckX;
      lastStop = stop;
      evaluate();
      // the ride renders only while scrolling: re-check once the truck has had time to settle
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(evaluate, SETTLE_MS + 20);
    },
    finishScene() {
      for (let guard = 0; scene && guard < 8; guard++) scene.progress(1);
    },
    destroy() {
      scene?.kill();
      window.clearTimeout(settleTimer);
      window.clearTimeout(idleTimers.driver);
      window.clearTimeout(idleTimers.cat);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
};
