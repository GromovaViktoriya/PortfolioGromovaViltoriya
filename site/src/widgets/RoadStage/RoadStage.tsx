import { useRef } from 'react';
import { Sky } from '../../features/world/Sky';
import { NightStars } from '../../features/world/NightStars';
import { Swallow } from '../../features/world/Swallow';
import { GalleryPosters } from '../../features/world/GalleryPosters';
import { SignLabel } from '../../features/world/SignLabel';
import { WorldLayer } from '../../features/world/WorldLayer';
import { CityLights } from '../../features/world/CityLights';
import { Clouds } from '../../features/world/Clouds';
import { Truck } from '../../features/truck/Truck';
import { Headlight } from '../../features/truck/Headlight';
import type { StageRefs } from './applyGeometry';
import { useRoadScroll } from './useRoadScroll';
import { DebugHud } from './DebugHud';
import css from './RoadStage.module.scss';

/** Pinned 100svh stage: sky → world behind the truck → truck → world in front of the truck. */
interface Props { onOpenPoster: (index: number, el: HTMLButtonElement) => void }

export const RoadStage = ({ onOpenPoster }: Props) => {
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
    sky: useRef<HTMLDivElement>(null),
    stars: useRef<HTMLDivElement>(null),
    gallery: useRef<HTMLDivElement>(null),
    city: useRef<SVGSVGElement>(null),
    clouds: useRef<HTMLDivElement>(null),
  };

  const pinRef = useRef<HTMLElement>(null);
  const state = useRoadScroll(pinRef, refs);

  return (
    <>
    <section ref={pinRef} className={css.stage} aria-label="Viktoriya's road">
      <Sky innerRef={refs.sky} />
      <Clouds innerRef={refs.clouds} />
      <NightStars innerRef={refs.stars} />
      <Swallow />
      <div ref={refs.backTrack} className={css.track}>
        <WorldLayer
          plane="behind-truck"
          includePanorama
          innerRef={refs.backWorld}
          slots={[
            { z: 0.5, node: <CityLights innerRef={refs.city} /> },
            { z: 2.5, node: <GalleryPosters innerRef={refs.gallery} onOpen={onOpenPoster} /> },
          ]}
        />
      </div>
      <Headlight innerRef={refs.headlight} />
      <div ref={refs.truckLayer} className={css.truckLayer}>
        <Truck
          innerRef={refs.truck}
          wheelRefs={{ front: refs.wheelFront, rear: refs.wheelRear }}
        />
      </div>
      <div ref={refs.frontTrack} className={css.track}>
        <WorldLayer plane="front-of-truck" innerRef={refs.frontWorld} slots={[{ z: 47.5, node: <SignLabel /> }]} />
      </div>
    </section>
    <DebugHud state={state} />
    </>
  );
};
