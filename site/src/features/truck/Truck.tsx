import type { ReactNode, Ref } from 'react';
import { layout } from '../../world/layout';
import { PlacedImg } from '../../shared/ui/PlacedImg';
import { FrameStack } from './FrameStack';
import { DUST_BOX } from './roof';
import css from './Truck.module.scss';

interface Props {
  innerRef: Ref<HTMLDivElement>;
  wheelRefs: { front: Ref<HTMLImageElement>; rear: Ref<HTMLImageElement> };
}

const t = layout.truck;
const dust = layout.fx?.dust.frames ?? [];

/**
 * The kei truck as ONE group, parts positioned relative to layout.truck.anchor. The body is split around the
 * wheels (back: body + driver, front: cab, boxes, panel, cat) so both halves can sway while the wheels stay
 * on the road; every pose of the driver, the cat and each box is a frame stack the director switches.
 */
export const Truck = ({ innerRef, wheelRefs }: Props) => {
  const partFor = (name: string): ReactNode => {
    switch (name) {
      case 'driver':
        return <FrameStack key={name} actor="driver" frames={t.driver} initial="idle" />;
      case 'cat':
        return (
          <div key={name} data-part="cat-host" className={css.catHost}>
            <FrameStack actor="cat" frames={t.cat} initial="idle" />
          </div>
        );
      case 'cargo':
        return Object.entries(t.cargo)
          .sort(([, a], [, b]) => a.z - b.z)
          .map(([key, box]) => <FrameStack key={key} actor={`cargo-${key}`} frames={{ closed: box.closed, open: box.open }} initial="closed" />);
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

  const wheelAt = t.order.findIndex((n) => n.startsWith('truck-wheel'));
  const back = t.order.slice(0, wheelAt);
  const wheels = t.order.filter((n) => n.startsWith('truck-wheel'));
  const front = t.order.slice(wheelAt).filter((n) => !n.startsWith('truck-wheel'));

  return (
    <div ref={innerRef} className={css.truck}>
      <div data-part="dust" className={css.dust} style={{ left: DUST_BOX.x, top: DUST_BOX.y, width: DUST_BOX.w, height: DUST_BOX.h }}>
        {dust.map((f, i) => <img key={f} src={`/assets/${f}`} alt="" width={479} height={186} data-frame={i} style={{ opacity: 0 }} />)}
      </div>
      <div data-part="body-back" className={css.body}>{back.map(partFor)}</div>
      {wheels.map(partFor)}
      <div data-part="body-front" className={css.body}>{front.map(partFor)}</div>
    </div>
  );
};
