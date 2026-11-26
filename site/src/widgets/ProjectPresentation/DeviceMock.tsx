import type { Device } from '../../shared/content/projects';
import { MOCKS, quadMatrix, type Quad } from './mockGeometry';
import css from './DeviceMock.module.scss';

/** One of her device mocks with real screenshots warped into its transparent screen(s). */
export const DeviceMock = ({ device }: { device: Device }) => {
  const m = MOCKS[device.kind];
  const H = device.w * m.ar;
  return (
    <div
      className={css.dev}
      style={{ left: device.l, top: device.t, width: device.w, zIndex: device.z ?? 1, transform: device.r ? `rotate(${device.r}deg)` : undefined }}
    >
      {m.windows.map((win, i) => (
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
      <img src={m.img} alt="" draggable={false} />
    </div>
  );
};
