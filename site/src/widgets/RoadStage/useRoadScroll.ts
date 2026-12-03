import { useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { layout } from '../../world/layout';
import { STOPS, buildRoute, progressAtTruckX, routeAt, scrollLengthPx, type StopId } from '../../world/route';
import { wheelRotationDeg } from '../../world/wheel';
import { headlightsAt, tunnelState } from '../../world/tunnel';
import { stageGeometry } from './geometry';
import { nightAmount, nightFilter, skyAt, skyGradient } from '../../world/sky';
import { GALLERY_SLOTS, POSTER, litPoster } from '../../world/gallery';
import { applyGeometry, type StageRefs } from './applyGeometry';
import { rideStore, setRideCameraPx } from '../../shared/ride/rideStore';
import { isRideHeld, notifyRideRefresh, registerRide, rideStatus } from '../../shared/ride/rideControl';
import { createArrowDrive } from '../../features/truck/arrowDrive';
import { createDirector } from '../../features/truck/director';
import { CITY_BANDS, cityBandLevel } from '../../world/city';
import { createCloudDrift } from '../../features/world/cloudDrift';
import { createTruckDrag, stickyStops } from '../../features/truck/truckDrag';
import { whenPageReady } from '../../shared/lib/pageReady';

gsap.registerPlugin(ScrollTrigger, useGSAP);
// every visit starts the ride at the beginning: ScrollTrigger must not restore a remembered scroll position
ScrollTrigger.clearScrollMemory('manual');

/** The truck drives in only on the first ride of a page load (not after switching back from Quick view). */
let introPlayed = false;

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

/** Daylight-painted props in front of the truck on the way into the night: they get the night tint. */
const NIGHT_PROPS = ['fir-golden', 'fir-tianshan', 'fir-painted', 'meadow-tall', 'meadow-golden'];

/** One pinned, scrubbed ScrollTrigger drives the whole ride; every frame writes straight to the DOM. */
export const useRoadScroll = (pinRef: RefObject<HTMLElement | null>, refs: StageRefs) => {
  const state = useRef<RideState>({ progress: 0, truckX: STOPS[0].truckX, cameraX: 0, s: 1, stop: 'hero', scrollStart: 0, scrollEnd: 0 });

  useGSAP(
    () => {
      const hill = refs.frontWorld.current?.querySelector<HTMLElement>('[data-id="tunnel-hill-cover"]') ?? null;
      const proxy = { p: 0 };
      let lastSky = '';
      let lastStars = '';
      let lastNight = '';
      let nightProps: HTMLElement[] | null = null;
      let lastLit = -2;
      const lastCity: string[] = [];
      const lastInert: boolean[] = [];
      const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const director = refs.truck.current ? createDirector(refs.truck.current, { reduced: reducedMotion }) : null;
      const clouds = refs.clouds.current ? createCloudDrift(refs.clouds.current, { reduced: reducedMotion }) : null;
      const stopArrows = createArrowDrive({ scrollBy: (px) => window.scrollBy({ top: px, behavior: 'instant' }), enabled: () => !rideStatus().locked });
      const sticky = stickyStops(STOPS.map((st) => st.truckX));
      const truckBody = refs.truck.current?.querySelector<HTMLElement>('[data-part="truck-body"]') ?? null;
      const drag = createTruckDrag({
        hit: () => truckBody?.getBoundingClientRect() ?? null,
        scale: () => state.current.s,
        truckX: () => state.current.truckX,
        moveTo: (x) => {
          const st = tween.scrollTrigger;
          if (!st || isRideHeld()) return;
          const clamped = Math.min(STOPS[STOPS.length - 1].truckX, Math.max(STOPS[0].truckX, sticky(x)));
          window.scrollTo({ top: st.start + progressAtTruckX(route, clamped) * (st.end - st.start), behavior: 'instant' });
        },
      });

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
        // night tint on the daylight-painted art: the truck (driver, cat) and the big firs in front of it
        if (stars !== lastNight) {
          const f = nightFilter(Number(stars));
          if (refs.truckLayer.current) refs.truckLayer.current.style.filter = f;
          nightProps ??= NIGHT_PROPS.flatMap((id) => [...(refs.frontWorld.current?.querySelectorAll<HTMLElement>(`[data-id="${id}"]`) ?? [])]);
          nightProps.forEach((el) => { el.style.filter = f; });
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
        const city = refs.city.current;
        if (city) {
          for (let b = 0; b < CITY_BANDS; b++) {
            const v = cityBandLevel(truckX, b).toFixed(2);
            if (lastCity[b] !== v) { city.style.setProperty(`--on-${b}`, v); lastCity[b] = v; }
          }
        }
        clouds?.update(g.cameraX, g.s, vw, nightAmount(truckX));
        rideStore.publish(truckX, stop);
        setRideCameraPx(g.cameraX * g.s);
        director?.tick(truckX, stop, performance.now());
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
            notifyRideRefresh();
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
        followNow: () => {
          // read the new scroll at once and finish the scrub's catch-up: the truck is exactly where the scroll is
          ScrollTrigger.update();
          tween.scrollTrigger?.getTween()?.progress(1);
        },
        route,
      });
      render();
      // first visit at the very start of the ride: the truck drives in from beyond the left edge (once the loader
      // leaves, so the visitor sees it)
      let introFrame = 0;
      const cancelReady = whenPageReady(() => { introFrame = requestAnimationFrame(() => {
        const st = tween.scrollTrigger;
        if (introPlayed || !director || !st) return;
        const vw = document.documentElement.clientWidth;
        const { truckX } = routeAt(route, proxy.p);
        const g = stageGeometry(truckX, vw, window.innerHeight);
        const distance = (truckX - g.cameraX) + TRUCK_LEN + 40 / g.s;
        introPlayed = director.intro(distance, { atStart: window.scrollY <= st.start + 2 }) || introPlayed;
      }); });
      // keep the frame correct while the window is being dragged (ScrollTrigger refresh is debounced)
      window.addEventListener('resize', render);
      return () => {
        window.removeEventListener('resize', render);
        cancelReady();
        cancelAnimationFrame(introFrame);
        director?.destroy();
        clouds?.destroy();
        drag.destroy();
        stopArrows();
        registerRide(null);
        tween.kill();
      };
    },
    { dependencies: [] },
  );

  return state;
};
