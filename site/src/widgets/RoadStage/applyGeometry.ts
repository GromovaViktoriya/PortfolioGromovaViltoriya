import type { RefObject } from 'react';
import { snapPx } from '../../world/scale';
import { headlightBox, trackShiftPx, type stageGeometry } from './geometry';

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
  sky: RefObject<HTMLDivElement | null>;
  stars: RefObject<HTMLDivElement | null>;
  gallery: RefObject<HTMLDivElement | null>;
  city: RefObject<SVGSVGElement | null>;
  clouds: RefObject<HTMLDivElement | null>;
}

/** Writes camera/scale/truck placement straight to the DOM (no React render). */
export const applyGeometry = (refs: StageRefs, g: ReturnType<typeof stageGeometry>, viewportW: number, stageH: number) => {
  const dpr = window.devicePixelRatio || 1;
  const shift = `translate3d(${-trackShiftPx(g.cameraX, g.s, viewportW, dpr)}px,0,0)`;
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
  if (refs.headlight.current) {
    const b = headlightBox(g, stageH);
    const st = refs.headlight.current.style;
    st.left = `${b.left}px`;
    st.top = `${b.top}px`;
    st.width = `${b.width}px`;
    st.height = `${b.height}px`;
  }
};
