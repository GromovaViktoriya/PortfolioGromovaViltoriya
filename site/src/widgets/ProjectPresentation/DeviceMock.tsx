import type { Device } from '../../shared/content/projects';
import { MOCKS, mirrorQuad, quadMatrix, type Quad } from './mockGeometry';
import css from './DeviceMock.module.scss';

/**
 * One of her device mocks with real screenshots warped into its transparent screen(s). Phones and the laptop are
 * flipped to face right (into the page); the screenshots on them stay readable.
 */
export const DeviceMock = ({ device }: { device: Device }) => {
  const m = MOCKS[device.kind];
  const H = device.w * m.ar;
  const flip = device.kind !== 'film';
  const windows = flip ? m.windows.map(mirrorQuad) : m.windows;
  return (
    <div
      className={css.dev}
      style={{ left: device.l, top: device.t, width: device.w, zIndex: device.z ?? 1, transform: device.r ? `rotate(${device.r}deg)` : undefined }}
    >
      {windows.map((win, i) => (
        <div
          key={i}
          className={css.scr}
          style={{
            width: m.sw,
            height: m.sh,
            backgroundImage: `url(${device.shots[i]})`,
            transform: quadMatrix(win.map(([x, y]) => [x * device.w, y * H]) as Quad, m.sw, m.sh),
          }}
        />
      ))}
      <img src={m.img} alt="" draggable={false} style={flip ? { transform: 'scaleX(-1)' } : undefined} />
    </div>
  );
};
