/**
 * Watercolour pixel clouds on the sunset sky (assets-build/sky). Each sits at a share `f` of a loop wider than
 * the screen, at height `top` (share of the stage), drawn `w` px wide at scale 1. They drift left on their own
 * and move with the camera at a fraction of the world's speed (far away); off-screen they wrap around.
 */
export interface Cloud { file: string; f: number; top: number; w: number; speed: number }

export const CLOUDS: Cloud[] = [
  { file: 'sky/cloud-01.webp', f: 0.02, top: 0.2, w: 420, speed: 1 },
  { file: 'sky/cloud-07.webp', f: 0.16, top: 0.13, w: 70, speed: 0.6 },
  { file: 'sky/cloud-03.webp', f: 0.24, top: 0.3, w: 230, speed: 1.15 },
  { file: 'sky/cloud-05.webp', f: 0.37, top: 0.12, w: 360, speed: 0.7 },
  { file: 'sky/cloud-06.webp', f: 0.5, top: 0.24, w: 260, speed: 1 },
  { file: 'sky/cloud-10.webp', f: 0.6, top: 0.33, w: 110, speed: 0.8 },
  { file: 'sky/cloud-04.webp', f: 0.67, top: 0.16, w: 330, speed: 0.9 },
  { file: 'sky/cloud-09.webp', f: 0.8, top: 0.28, w: 190, speed: 1.1 },
  { file: 'sky/cloud-02.webp', f: 0.88, top: 0.1, w: 170, speed: 0.65 },
  { file: 'sky/cloud-08.webp', f: 0.94, top: 0.36, w: 300, speed: 1.2 },
];

/** screen px per second of drift at scale 1 */
const DRIFT = 6;
/** share of the world's motion the clouds follow */
const PARALLAX = 0.25;
/** a cloud may stick out this far past the edges before it wraps */
const MARGIN = 450;

export const cloudLoop = (vw: number): number => Math.max(vw + 2 * MARGIN, 2400);

/** Left edge of a cloud in screen px for the camera (world px), scale, time (s) and viewport width. */
export const cloudX = (c: Cloud, cameraX: number, s: number, tSec: number, vw: number): number => {
  const L = cloudLoop(vw);
  const x = c.f * L - cameraX * s * PARALLAX - tSec * DRIFT * c.speed * s;
  return (((x % L) + L) % L) - MARGIN;
};
