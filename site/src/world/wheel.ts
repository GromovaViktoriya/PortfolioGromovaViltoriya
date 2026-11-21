/** Wheel angle from distance travelled: still when parked, backwards when reversing. */
export const wheelRotationDeg = (truckX: number, radiusWorld: number): number =>
  (truckX / (2 * Math.PI * radiusWorld)) * 360;
