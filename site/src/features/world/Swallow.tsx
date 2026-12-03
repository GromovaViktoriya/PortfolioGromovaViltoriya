import { useEffect, useRef } from 'react';
import { rideCameraPx, rideTruckX, themeAt } from '../../shared/ride/rideStore';
import { emitScene } from '../../shared/ride/sceneBus';
import { tunnelState } from '../../world/tunnel';
import css from './Swallow.module.scss';

/** swallow.webp (scripts/build-sky-events.py): 8 poses of one size side by side — 6 wing beats, then 2 glides */
const CELL = { w: 160, h: 171 };
/** where its head is in a cell (fractions, the bird facing left), the point Viktoriya and the cat look at */
const HEAD = { x: 0.16, y: 0.46 };
const TRUCK_LEN = 484;
/**
 * The bird flies in the world, over the landscape (which pans with the road, 1) and well nearer than the clouds
 * (0.25): as the camera pans, it shifts by this share, so driving doesn't make it seem to stall or race.
 */
const PARALLAX = 0.85;
const BEAT_FRAMES = 6;
const GLIDE = 6;
const CORRECTION = 7;

/** A stretch of the flight: a burst of wing beats at some pace, or a glide (with a little correction or not). */
export type Stretch =
  | { kind: 'flap'; beats: number; frameMs: number }
  | { kind: 'glide'; ms: number; correctAt: number | null };

const stretchMs = (s: Stretch) => (s.kind === 'flap' ? s.beats * BEAT_FRAMES * s.frameMs : s.ms);

/** how many beats a burst has: mostly two or three, now and then one, or a long run of quick beats */
const BEATS: Array<[beats: number, weight: number]> = [[1, 14], [2, 26], [3, 24], [4, 14], [5, 10], [7, 12]];

/**
 * A swallow's flight, never the same twice: bursts of 1–7 wing beats at their own pace (long runs quicker), each
 * followed by a glide of its own length — or, now and then, straight by the next burst. `rng` gives 0 ≤ x < 1.
 */
export const flightPlan = (rng: () => number, totalMs: number): Stretch[] => {
  const plan: Stretch[] = [];
  let t = 0;
  while (t < totalMs) {
    let r = rng() * BEATS.reduce((s, [, w]) => s + w, 0);
    const beats = BEATS.find(([, w]) => (r -= w) < 0)?.[0] ?? 2;
    const flap: Stretch = { kind: 'flap', beats, frameMs: (beats >= 5 ? 48 : 58) + rng() * 22 };
    plan.push(flap);
    t += stretchMs(flap);
    if (rng() < 0.18) continue; // no glide: the next burst follows straight away
    const ms = 260 + rng() * 900;
    const glide: Stretch = { kind: 'glide', ms, correctAt: ms > 520 && rng() < 0.6 ? 0.25 + rng() * 0.4 : null };
    plan.push(glide);
    t += ms;
  }
  return plan;
};

/** The pose `t` ms into the flight, and whether the bird is beating its wings then. */
export const flightAt = (plan: Stretch[], t: number): { frame: number; flapping: boolean } => {
  let at = t;
  for (const s of plan) {
    const ms = stretchMs(s);
    if (at < ms) {
      if (s.kind === 'flap') return { frame: Math.floor(at / s.frameMs) % BEAT_FRAMES, flapping: true };
      const correcting = s.correctAt !== null && at >= s.correctAt * ms && at < s.correctAt * ms + 160;
      return { frame: correcting ? CORRECTION : GLIDE, flapping: false };
    }
    at -= ms;
  }
  return { frame: GLIDE, flapping: false };
};

/** The body is never level: always tipped a little beak down, more as it sinks, less (never past level) as it climbs. */
export const MIN_LEAN = 3;
export const leanDeg = (vy: number, speed: number): number =>
  Math.max(MIN_LEAN, 5 + (0.8 * Math.atan2(vy, speed) * 180) / Math.PI);

/** The sky is open over the truck here: daytime, and not inside the tunnel (its hill has faded away there). */
export const openDaySky = (truckX: number): boolean => themeAt(truckX) === 'day' && tunnelState(truckX, TRUCK_LEN).hillOpacity >= 0.5;

/** The first one soon after the ride starts, then one every so often, standing or driving, while the sky is open. */
const FIRST_MS = 3000;
/** how quickly it melts away when the open day sky is driven out of mid-flight */
const LEAVE_MS = 350;
const AGAIN_MS: [number, number] = [11000, 18000];

/**
 * The sunset's passer-by: every so often a swallow crosses the open daytime sky from either side, whether the truck
 * stands or drives (so every visitor sees one); it tells the ride where it is, and when the truck stands Viktoriya and
 * the cat follow it with their eyes (director.ts). It flies in front of the sky and the clouds and behind the
 * panorama's trees. Its way is a wavy one: it rises a little on its wing beats and sinks as it glides, overall
 * drifting down, its body tipped along.
 *
 * `still`: the quick view's hero sky. There is no ride there (no camera, no night, no one to follow it with their
 * eyes): it crosses its own chapter, sized to it, below the pinned header, while the chapter is in view.
 */
export const Swallow = ({ still = false }: { still?: boolean }) => {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let flying = false;
    // the quick view: fly only while its chapter is on screen
    let inView = !still;
    const seen = still && el.current?.parentElement && 'IntersectionObserver' in window
      ? new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.3 })
      : null;
    if (seen) seen.observe(el.current!.parentElement!);
    else inView = true;
    let raf = 0;
    let nextAt = performance.now() + FIRST_MS;
    const fly = () => {
      const bird = el.current;
      if (!bird) return;
      flying = true;
      const box = bird.parentElement!;
      const vw = still ? box.clientWidth : window.innerWidth;
      const vh = still ? box.clientHeight : window.innerHeight;
      const w = Math.min(84, Math.max(58, vw * 0.052));
      const h = (w * CELL.h) / CELL.w;
      const top = box.getBoundingClientRect().top;
      const leftward = Math.random() < 0.5;
      const from = leftward ? vw + w : -w * 1.3;
      const to = leftward ? -w * 1.3 : vw + w;
      const speed = 230 + Math.random() * 60; // px/s across
      const ms = (Math.abs(to - from) / speed) * 1000;
      // the camera can hold it on screen a while longer: plan the flight long enough
      const plan = flightPlan(Math.random, ms * 3);
      // overall it drifts down across the sky; beats lift it, glides let it sink
      const drift = (vh * (0.06 + Math.random() * 0.08)) / (ms / 1000);
      const lift = vh * (0.025 + Math.random() * 0.015);
      const sink = vh * (0.03 + Math.random() * 0.015);
      // the quick view's header is pinned over the top of its chapter
      const [yMin, yMax] = still ? [vh * 0.12, vh * 0.3] : [vh * 0.03, vh * 0.32];
      let y = vh * ((still ? 0.13 : 0.05) + Math.random() * 0.07);
      let vy = drift;
      let lean = leanDeg(drift, speed);
      const flip = leftward ? '' : ' scaleX(-1)';
      const headX = (leftward ? HEAD.x : 1 - HEAD.x) * w;
      bird.style.width = `${w}px`;
      bird.style.height = `${h}px`;
      bird.style.backgroundSize = `${w * 8}px ${h}px`;
      bird.style.visibility = 'visible';
      const start = performance.now();
      let last = start;
      const cam0 = rideCameraPx();
      // driven off fast into the night mid-flight: the bird melts away there instead of flying on in the dark
      let leaving = 0;
      bird.style.opacity = '1';
      const step = (t: number) => {
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        const p = (t - start) / ms;
        const x = from + (to - from) * p - (still ? 0 : (rideCameraPx() - cam0) * PARALLAX);
        // done once it is off screen: past the far edge, or pushed back out behind the near one by the camera
        const gone = (leftward ? x < to || x > from + 1 : x > to || x < from - 1) || p > 3;
        const { frame, flapping } = flightAt(plan, t - start);
        // the climb and sink ease in and out (no sudden kinks), and stay within the upper sky
        const want = drift + (flapping ? -lift : sink);
        vy += (want - vy) * Math.min(1, dt / 0.35);
        y = Math.min(yMax, Math.max(yMin, y + vy * dt));
        lean += (leanDeg(vy, speed) - lean) * Math.min(1, dt / 0.25);
        // the art faces left: a leftward bird tips its beak down counter-clockwise, a mirrored one clockwise
        const tilt = leftward ? -lean : lean;
        bird.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)${flip}`;
        bird.style.backgroundPositionX = `${-frame * w}px`;
        if (!still && !leaving && themeAt(rideTruckX()) === 'night') {
          leaving = t;
          emitScene({ type: 'look-end' });
        }
        const fade = leaving ? 1 - (t - leaving) / LEAVE_MS : 1;
        if (leaving) bird.style.opacity = String(Math.max(0, fade));
        if (!gone && fade > 0) {
          if (!still && !leaving) emitScene({ type: 'look', x: x + headX, y: top + y + h * HEAD.y });
          raf = requestAnimationFrame(step);
          return;
        }
        bird.style.visibility = 'hidden';
        flying = false;
        if (!still && !leaving) emitScene({ type: 'look-end' });
        nextAt = performance.now() + AGAIN_MS[0] + Math.random() * (AGAIN_MS[1] - AGAIN_MS[0]);
      };
      raf = requestAnimationFrame(step);
    };
    const check = window.setInterval(() => {
      if (flying || document.hidden || performance.now() < nextAt || !inView || (!still && !openDaySky(rideTruckX()))) return;
      fly();
    }, 500);
    return () => {
      window.clearInterval(check);
      seen?.disconnect();
      cancelAnimationFrame(raf);
      if (flying && !still) emitScene({ type: 'look-end' });
    };
  }, [still]);

  return <div ref={el} className={css.swallow} aria-hidden="true" />;
};
