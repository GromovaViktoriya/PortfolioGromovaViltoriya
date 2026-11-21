import type { ReactNode, Ref } from 'react';
import { layout } from '../../world/layout';
import { PlacedImg } from '../../shared/ui/PlacedImg';
import css from './Truck.module.scss';

interface Props {
  innerRef: Ref<HTMLDivElement>;
  wheelRefs: { front: Ref<HTMLImageElement>; rear: Ref<HTMLImageElement> };
  headlightRef: Ref<HTMLDivElement>;
}

const t = layout.truck;
const body = t.parts['truck-body'];
/** Headlight cone: starts at the truck nose, ~260 world px long. */
const LIGHT = { x: body.x + body.w - 6, y: 112, w: 260, h: 120 };

/** The kei truck as ONE group: parts are positioned relative to layout.truck.anchor. */
export const Truck = ({ innerRef, wheelRefs, headlightRef }: Props) => {
  const partFor = (name: string): ReactNode => {
    switch (name) {
      case 'driver':
        return <PlacedImg key={name} p={t.driver.idle} data-part="driver" />;
      case 'cat':
        return <PlacedImg key={name} p={t.cat.idle} data-part="cat" />;
      case 'cargo':
        return Object.entries(t.cargo)
          .sort(([, a], [, b]) => a.z - b.z)
          .map(([key, box]) => <PlacedImg key={key} p={box.closed} data-part={`cargo-${key}`} />);
      case 'truck-wheel-front':
      case 'truck-wheel-rear':
        return (
          <PlacedImg
            key={name}
            p={t.parts[name]}
            data-part={name}
            className={css.wheel}
            imgRef={name === 'truck-wheel-front' ? wheelRefs.front : wheelRefs.rear}
          />
        );
      default:
        return <PlacedImg key={name} p={t.parts[name]} data-part={name} />;
    }
  };

  return (
    <div ref={innerRef} className={css.truck}>
      {t.order.map(partFor)}
      <div
        ref={headlightRef}
        data-part="headlight"
        className={css.headlight}
        style={{ left: LIGHT.x, top: LIGHT.y, width: LIGHT.w, height: LIGHT.h, opacity: 0 }}
      />
    </div>
  );
};
