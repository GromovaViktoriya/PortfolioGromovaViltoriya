import { useLayoutEffect, useRef } from 'react';
import { Sky } from '../../features/world/Sky';
import { WorldLayer } from '../../features/world/WorldLayer';
import { Truck } from '../../features/truck/Truck';
import { STOPS } from '../../world/route';
import { stageGeometry } from './geometry';
import { applyGeometry, type StageRefs } from './applyGeometry';
import css from './RoadStage.module.scss';

/** Pinned 100svh stage: sky → world behind the truck → truck → world in front of the truck. */
export const RoadStage = () => {
  const refs: StageRefs = {
    backTrack: useRef<HTMLDivElement>(null),
    frontTrack: useRef<HTMLDivElement>(null),
    backWorld: useRef<HTMLDivElement>(null),
    frontWorld: useRef<HTMLDivElement>(null),
    truckLayer: useRef<HTMLDivElement>(null),
    truck: useRef<HTMLDivElement>(null),
    wheelFront: useRef<HTMLImageElement>(null),
    wheelRear: useRef<HTMLImageElement>(null),
    headlight: useRef<HTMLDivElement>(null),
  };

  useLayoutEffect(() => {
    const place = () =>
      applyGeometry(refs, stageGeometry(STOPS[0].truckX, window.innerWidth, window.innerHeight), window.innerWidth);
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className={css.stage} aria-label="Viktoriya's road">
      <Sky />
      <div ref={refs.backTrack} className={css.track}>
        <WorldLayer plane="behind-truck" includePanorama innerRef={refs.backWorld} />
      </div>
      <div ref={refs.truckLayer} className={css.truckLayer}>
        <Truck
          innerRef={refs.truck}
          wheelRefs={{ front: refs.wheelFront, rear: refs.wheelRear }}
          headlightRef={refs.headlight}
        />
      </div>
      <div ref={refs.frontTrack} className={css.track}>
        <WorldLayer plane="front-of-truck" innerRef={refs.frontWorld} />
      </div>
    </section>
  );
};
