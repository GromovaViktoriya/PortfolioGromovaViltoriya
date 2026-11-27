import { useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { layout } from '../../world/layout';
import { STOPS, buildRoute, routeAt, scrollLengthPx, type StopId } from '../../world/route';
import { wheelRotationDeg } from '../../world/wheel';
import { headlightsAt, tunnelState } from '../../world/tunnel';
import { stageGeometry } from './geometry';
import { nightAmount, nightFilter, skyAt, skyGradient } from '../../world/sky';
import { GALLERY_SLOTS, POSTER, litPoster } from '../../world/gallery';
import { applyGeometry, type StageRefs } from './applyGeometry';
import { rideStore } from '../../shared/ride/rideStore';
import { registerRide } from '../../shared/ride/rideControl';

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

/**
 * A night-tinted copy over the dusk forest tile (the firs left of the contact stop). Only its lower part is
 * kept (mask): the painted sky stays as it is, and the tint fades out toward the tile's right edge, so no
 * seam shows against the night tile next to it. The ride sets its opacity = nightAmount.
 */
const makeDuskTint = (world: HTMLElement | null): HTMLElement | null => {
  const tile = world?.querySelector<HTMLImageElement>('[data-id="panorama-07"]');
  if (!tile) return null;
  const copy = tile.cloneNode() as HTMLImageElement;
  copy.dataset.id = 'panorama-07-night';
  Object.assign(copy.style, {
    filter: nightFilter(1),
    opacity: '0',
    maskImage: 'linear-gradient(to bottom, transparent 50%, #000 64%), linear-gradient(to left, transparent 0, #000 220px)',
    maskComposite: 'intersect',
    pointerEvents: 'none',
  });
  tile.after(copy);
  return copy;
};

/** One pinned, scrubbed ScrollTrigger drives the whole ride; every frame writes straight to the DOM. */
export const useRoadScroll = (pinRef: RefObject<HTMLElement | null>, refs: StageRefs) => {
  const state = useRef<RideState>({ progress: 0, truckX: STOPS[0].truckX, cameraX: 0, s: 1, stop: 'hero', scrollStart: 0, scrollEnd: 0 });

  useGSAP(
    () => {
      const hill = refs.backWorld.current?.querySelector<HTMLElement>('[data-id="tunnel-hill-cover"]') ?? null;
      const proxy = { p: 0 };
      let lastSky = '';
      let lastStars = '';
      let lastNight = '';
      let duskTint: HTMLElement | null = null;
      let lastLit = -2;
      const lastInert: boolean[] = [];

      const render = () => {
        const vw = document.documentElement.clientWidth;
        const vh = window.innerHeight;
        const { truckX, stop } = routeAt(route, proxy.p);
        const g = stageGeometry(truckX, vw, vh);
        applyGeometry(refs, g, vw, vh);
        const deg = `rotate(${wheelRotationDeg(truckX, WHEEL_R)}deg)`;
        if (refs.wheelFront.current) refs.wheelFront.current.style.transform = deg;
        if (refs.wheelRear.current) refs.wheelRear.current.style.transform = deg;
        if (hill) hill.style.opacity = String(tunnelState(truckX, TRUCK_LEN).hillOpacity);
        if (refs.headlight.current) refs.headlight.current.style.opacity = String(headlightsAt(truckX, TRUCK_LEN));
        Object.assign(state.current, { progress: proxy.p, truckX, cameraX: g.cameraX, s: g.s, stop });
        const sky = skyGradient(skyAt(truckX));
        if (sky !== lastSky && refs.sky.current) { refs.sky.current.style.background = sky; lastSky = sky; }
        const stars = nightAmount(truckX).toFixed(3);
        if (stars !== lastStars && refs.stars.current) { refs.stars.current.style.opacity = stars; lastStars = stars; }
        // night tint on the daylight-painted art: truck (driver, cat) and the dusk forest tile (the firs on the left)
        if (stars !== lastNight) {
          const f = nightFilter(Number(stars));
          if (refs.truckLayer.current) refs.truckLayer.current.style.filter = f;
          duskTint ??= makeDuskTint(refs.backWorld.current);
          if (duskTint) duskTint.style.opacity = stars;
          lastNight = stars;
        }
        if (refs.stars.current && refs.stars.current.style.getPropertyValue('--s') !== String(g.s)) refs.stars.current.style.setProperty('--s', String(g.s));
        const gallery = refs.gallery.current;
        if (gallery) {
          const lit = litPoster(truckX);
          const slots = gallery.querySelectorAll<HTMLElement>('[data-slot]');
          if (lit !== lastLit) {
            slots.forEach((el, i) => el.toggleAttribute('data-lit', i === lit));
            lastLit = lit;
          }
          slots.forEach((el, i) => {
            const x = (GALLERY_SLOTS[i] - POSTER.w / 2 - g.cameraX) * g.s;
            const off = x > vw || x + POSTER.w * g.s < 0 || tunnelState(truckX, TRUCK_LEN).hillOpacity > 0.5;
            if (lastInert[i] !== off) { el.inert = off; lastInert[i] = off; }
          });
        }
        rideStore.publish(truckX, stop);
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
      registerRide({
        scrollStart: () => state.current.scrollStart,
        scrollEnd: () => state.current.scrollEnd,
        finishScrub: () => {
          // freeze where the visitor sees the truck: drop the catch-up and bring the scroll to it
          // (don't kill the scrub tween: ScrollTrigger never recreates it and the ride stops responding)
          const st = tween.scrollTrigger;
          if (!st) return;
          window.scrollTo({ top: st.start + proxy.p * (st.end - st.start), behavior: 'instant' });
        },
        route,
      });
      render();
      // keep the frame correct while the window is being dragged (ScrollTrigger refresh is debounced)
      window.addEventListener('resize', render);
      return () => {
        window.removeEventListener('resize', render);
        registerRide(null);
        tween.kill();
      };
    },
    { dependencies: [] },
  );

  return state;
};
