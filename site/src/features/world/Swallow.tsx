import { useEffect, useRef } from 'react';
import { rideTruckX, themeAt } from '../../shared/ride/rideStore';
import { emitScene } from '../../shared/ride/sceneBus';
import { tunnelState } from '../../world/tunnel';
import css from './Swallow.module.scss';

/** swallow.webp (scripts/build-sky-events.py): 8 poses of one size side by side — 6 wing beats, then 2 glides */
const CELL = { w: 160, h: 171 };
/** where its head is in a cell (fractions, the bird facing left), the point Viktoriya and the cat look at */
const HEAD = { x: 0.16, y: 0.46 };
const FLAP_MS = 70;
const FLAPS = 2;
const GLIDE_MS = 700;
const TRUCK_LEN = 484;

/** The pose at `t` ms into the flight: two quick wing beats, a glide (with a little correction halfway), again. */
export const swallowFrame = (t: number): number => {
  const beats = 6 * FLAP_MS * FLAPS;
  const c = t % (beats + GLIDE_MS);
  if (c < beats) return Math.floor(c / FLAP_MS) % 6;
  const g = c - beats;
  return g >= 260 && g < 420 ? 7 : 6;
};

/** The sky is open over the truck here: daytime, and not inside the tunnel (its hill has faded away there). */
export const openDaySky = (truckX: number): boolean => themeAt(truckX) === 'day' && tunnelState(truckX, TRUCK_LEN).hillOpacity >= 0.5;

/**
 * Its path across a `vw` × `vh` screen: in high on one side, gliding a little down to the other, the body leaning
 * along the descent and a little more, beak down (a glider's dive, not a level flight). `leftward`: from the right.
 */
export const swallowPath = (vw: number, vh: number, w: number, leftward: boolean, r1: number, r2: number) => {
  const y0 = vh * (0.04 + r1 * 0.06);
  const y1 = y0 + vh * (0.1 + r2 * 0.06);
  const [from, to] = leftward ? [vw + w, -w * 1.3] : [-w * 1.3, vw + w];
  const lean = (Math.atan2(y1 - y0, Math.abs(to - from)) * 180) / Math.PI + 7;
  // the art faces left: a leftward bird tips its beak down counter-clockwise, a mirrored one clockwise
  return { from, to, y0, y1, tilt: leftward ? -lean : lean };
};

/** The first one soon after the ride starts, then one every so often, standing or driving, while the sky is open. */
const FIRST_MS = 3000;
const AGAIN_MS: [number, number] = [11000, 18000];

/**
 * The sunset's passer-by: every so often a swallow crosses the open daytime sky from either side, whether the truck
 * stands or drives (so every visitor sees one); it tells the ride where it is, and when the truck stands Viktoriya and
 * the cat follow it with their eyes (director.ts). It flies in front of the sky and the clouds and behind the
 * panorama's trees.
 */
export const Swallow = () => {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let flying = false;
    let raf = 0;
    let nextAt = performance.now() + FIRST_MS;
    const fly = () => {
      const bird = el.current;
      if (!bird) return;
      flying = true;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.min(84, Math.max(58, vw * 0.052));
      const h = (w * CELL.h) / CELL.w;
      const top = bird.parentElement!.getBoundingClientRect().top;
      const leftward = Math.random() < 0.5;
      const { from, to, y0, y1, tilt } = swallowPath(vw, vh, w, leftward, Math.random(), Math.random());
      const ms = (Math.abs(to - from) / (230 + Math.random() * 60)) * 1000;
      const flip = leftward ? '' : ' scaleX(-1)';
      const headX = (leftward ? HEAD.x : 1 - HEAD.x) * w;
      bird.style.width = `${w}px`;
      bird.style.height = `${h}px`;
      bird.style.backgroundSize = `${w * 8}px ${h}px`;
      bird.style.visibility = 'visible';
      const start = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / ms);
        const x = from + (to - from) * p;
        // a gentle rise and fall on the way
        const y = y0 + (y1 - y0) * p + Math.sin((t - start) / 520) * vh * 0.006;
        bird.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)${flip}`;
        bird.style.backgroundPositionX = `${-swallowFrame(t - start) * w}px`;
        if (p < 1) {
          emitScene({ type: 'look', x: x + headX, y: top + y + h * HEAD.y });
          raf = requestAnimationFrame(step);
          return;
        }
        bird.style.visibility = 'hidden';
        flying = false;
        emitScene({ type: 'look-end' });
        nextAt = performance.now() + AGAIN_MS[0] + Math.random() * (AGAIN_MS[1] - AGAIN_MS[0]);
      };
      raf = requestAnimationFrame(step);
    };
    const check = window.setInterval(() => {
      if (flying || document.hidden || performance.now() < nextAt || !openDaySky(rideTruckX())) return;
      fly();
    }, 500);
    return () => {
      window.clearInterval(check);
      cancelAnimationFrame(raf);
      if (flying) emitScene({ type: 'look-end' });
    };
  }, []);

  return <div ref={el} className={css.swallow} aria-hidden="true" />;
};
