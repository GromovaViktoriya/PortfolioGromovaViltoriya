import { useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { layout } from '../../world/layout';
import { STOPS, buildRoute, routeAt, scrollLengthPx, type StopId } from '../../world/route';
import { wheelRotationDeg } from '../../world/wheel';
import { tunnelState } from '../../world/tunnel';
import { stageGeometry } from './geometry';
import { applyGeometry, type StageRefs } from './applyGeometry';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface RideState {
  progress: number;
  truckX: number;
  cameraX: number;
  s: number;
  stop: StopId | null;
  scrollStart: number;
  scrollEnd: number;
}

export const route = buildRoute(STOPS);
const TRUCK_LEN = layout.truck.parts['truck-body'].w;
const WHEEL_R = layout.truck.wheels.front.r;

/** One pinned, scrubbed ScrollTrigger drives the whole ride; every frame writes straight to the DOM. */
export const useRoadScroll = (pinRef: RefObject<HTMLElement | null>, refs: StageRefs) => {
  const state = useRef<RideState>({ progress: 0, truckX: STOPS[0].truckX, cameraX: 0, s: 1, stop: 'hero', scrollStart: 0, scrollEnd: 0 });

  useGSAP(
    () => {
      const hill = refs.backWorld.current?.querySelector<HTMLElement>('[data-id="tunnel-hill-cover"]') ?? null;
      const proxy = { p: 0 };

      const render = () => {
        const vw = window.innerWidth;
        const { truckX, stop } = routeAt(route, proxy.p);
        const g = stageGeometry(truckX, vw, window.innerHeight);
        applyGeometry(refs, g, vw);
        const deg = `rotate(${wheelRotationDeg(truckX, WHEEL_R)}deg)`;
        if (refs.wheelFront.current) refs.wheelFront.current.style.transform = deg;
        if (refs.wheelRear.current) refs.wheelRear.current.style.transform = deg;
        const tunnel = tunnelState(truckX, TRUCK_LEN);
        if (hill) hill.style.opacity = String(tunnel.hillOpacity);
        if (refs.headlight.current) refs.headlight.current.style.opacity = String(tunnel.headlights);
        Object.assign(state.current, { progress: proxy.p, truckX, cameraX: g.cameraX, s: g.s, stop });
      };

      const tween = gsap.to(proxy, {
        p: 1,
        ease: 'none',
        onUpdate: render,
        scrollTrigger: {
          trigger: pinRef.current,
          pin: true,
          scrub: 1,
          start: 'top top',
          end: () => `+=${scrollLengthPx(route)}`,
          invalidateOnRefresh: true,
          onRefresh: (self) => {
            state.current.scrollStart = self.start;
            state.current.scrollEnd = self.end;
            render();
          },
        },
      });
      render();
      return () => tween.kill();
    },
    { dependencies: [] },
  );

  return state;
};
