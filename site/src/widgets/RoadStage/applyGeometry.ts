import type { RefObject } from 'react';
import { snapPx } from '../../world/scale';
import type { stageGeometry } from './geometry';

export interface StageRefs {
  backTrack: RefObject<HTMLDivElement | null>;
  frontTrack: RefObject<HTMLDivElement | null>;
  backWorld: RefObject<HTMLDivElement | null>;
  frontWorld: RefObject<HTMLDivElement | null>;
  truckLayer: RefObject<HTMLDivElement | null>;
  truck: RefObject<HTMLDivElement | null>;
  wheelFront: RefObject<HTMLImageElement | null>;
  wheelRear: RefObject<HTMLImageElement | null>;
  headlight: RefObject<HTMLDivElement | null>;
}

/** Writes camera/scale/truck placement straight to the DOM (no React render). */
export const applyGeometry = (refs: StageRefs, g: ReturnType<typeof stageGeometry>, viewportW: number) => {
  const dpr = window.devicePixelRatio || 1;
  const shift = `translate3d(${-snapPx(g.cameraX * g.s, dpr)}px,0,0)`;
  const scale = `scale(${g.s})`;
  if (refs.backTrack.current) refs.backTrack.current.style.transform = shift;
  if (refs.frontTrack.current) refs.frontTrack.current.style.transform = shift;
  if (refs.backWorld.current) refs.backWorld.current.style.transform = scale;
  if (refs.frontWorld.current) refs.frontWorld.current.style.transform = scale;
  if (refs.truckLayer.current) {
    refs.truckLayer.current.style.transform = scale;
    refs.truckLayer.current.style.width = `${viewportW / g.s}px`;
  }
  if (refs.truck.current) {
    refs.truck.current.style.left = `${snapPx(g.truckLeft * g.s, dpr) / g.s}px`;
    refs.truck.current.style.top = `${g.truckTop}px`;
  }
};
