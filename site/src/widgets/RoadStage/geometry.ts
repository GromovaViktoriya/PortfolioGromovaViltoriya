import { layout } from '../../world/layout';
import { cameraXFor } from '../../world/route';
import { worldScale } from '../../world/scale';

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
