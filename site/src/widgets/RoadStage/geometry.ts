import { layout } from '../../world/layout';
import { cameraXFor } from '../../world/route';
import { snapPx, worldScale } from '../../world/scale';

const body = layout.truck.parts['truck-body'];

/** Where everything sits on screen for a given truck position and viewport. */
export const stageGeometry = (truckX: number, viewportW: number, viewportH: number) => {
  const s = worldScale(viewportH);
  const cameraX = cameraXFor(truckX, viewportW, s, layout.world.width);
  return {
    s,
    cameraX,
    /** truck box left (world px inside the scaled truck layer) so truck-body content sits at 25% */
    truckLeft: truckX - cameraX - body.x,
    truckTop: layout.truck.anchor.y,
  };
};

/** Headlight cone in truck-local world px: starts at the truck nose, ~260 world px long. */
export const HEADLIGHT = { x: body.x + body.w - 6, y: 112, w: 260, h: 120 };

type Geometry = ReturnType<typeof stageGeometry>;

/** Horizontal shift of the world tracks in screen px: device-pixel snapped, never past the world's right end. */
export const trackShiftPx = (cameraX: number, s: number, viewportW: number, dpr: number, worldW = layout.world.width): number => {
  const max = Math.floor((worldW * s - viewportW) * dpr) / dpr;
  return Math.max(0, Math.min(snapPx(cameraX * s, dpr), max));
};

/** Headlight cone in screen px (it lives directly in the stage so it can blend with the world). */
export const headlightBox = (g: Geometry, stageH: number) => ({
  left: (g.truckLeft + HEADLIGHT.x) * g.s,
  top: stageH - (layout.world.height - (g.truckTop + HEADLIGHT.y)) * g.s,
  width: HEADLIGHT.w * g.s,
  height: HEADLIGHT.h * g.s,
});
