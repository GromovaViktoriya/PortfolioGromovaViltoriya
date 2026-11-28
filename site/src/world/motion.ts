/** Body sway: a damped spring (degrees) that leans against the truck's acceleration. */
export interface Sway { angle: number; v: number }

const MAX_DEG = 0.8;
const MAX_DIP_PX = 2;
/** world px/s² at which the lean reaches its maximum */
const FULL_LEAN_ACCEL = 3000;
const STIFFNESS = 60;
const DAMPING = 2 * Math.sqrt(STIFFNESS) * 0.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const swayStep = (s: Sway, accel: number, dt: number): Sway => {
  const target = clamp((-accel / FULL_LEAN_ACCEL) * MAX_DEG, -MAX_DEG, MAX_DEG);
  const v = s.v + (STIFFNESS * (target - s.angle) - DAMPING * s.v) * dt;
  return { angle: s.angle + v * dt, v };
};

export const swayTransform = (s: Sway): { rotateDeg: number; dyPx: number } => {
  const rotateDeg = clamp(s.angle, -MAX_DEG, MAX_DEG);
  return { rotateDeg, dyPx: (Math.abs(rotateDeg) / MAX_DEG) * MAX_DIP_PX };
};

/** Dust behind the rear wheel: none below 40 world px/s, full from 600. */
export const dustOpacity = (speed: number): number => clamp((speed - 40) / 560, 0, 1);

/** The dust sprite frame at time t (ms): four frames at 12 fps. */
export const dustFrame = (tMs: number): 0 | 1 | 2 | 3 => (Math.floor(tMs / (1000 / 12)) % 4) as 0 | 1 | 2 | 3;

/** Intro: share of the drive still ahead at progress t (0..1), power2.out. */
export const introOffset = (t: number): number => (1 - clamp(t, 0, 1)) ** 2;
