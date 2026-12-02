import { CAB_ROOF_BACK } from '../../world/tunnel';
import { describe, expect, it } from 'vitest';
import { layout } from '../../world/layout';
import { HOLD_PAWS, ROOF, ROOF_HOLD, ROOF_SEAT, roofTopAt } from './roof';

const c = layout.truck.cat;
const onRoof = (k: string, o: { dx: number; dy: number }) => ({ left: c[k].x + o.dx, right: c[k].x + c[k].w + o.dx, bottom: c[k].y + c[k].h + o.dy });
/** how deep the bottom of the pose sits into the roof outline under its middle: > 0 = pressing on it, < 0 = in the air */
const depth = (p: { left: number; right: number; bottom: number }) => p.bottom - roofTopAt((p.left + p.right) / 2);

describe('the cat on the cab roof', () => {
  for (const [name, kind, o] of [['idle', 'sits', ROOF_SEAT]] as const) {
    it(`${kind} with the paws on the roof, not in the air and not sunk into the door`, () => {
      const p = onRoof(name, o);
      expect(depth(p)).toBeGreaterThan(2.5);
      expect(depth(p)).toBeLessThan(7);
      expect(p.left).toBeGreaterThanOrEqual(ROOF.back - 40); // the tail may hang over the back
      expect(p.right).toBeLessThanOrEqual(ROOF.front);
    });
  }

  it('holds on with both the hind and the front paws pressing on the roof, turned along its slope', () => {
    const { dx, dy, rotate, pivot } = ROOF_HOLD;
    const a = (rotate * Math.PI) / 180;
    const place = ({ x, y }: { x: number; y: number }) => ({
      x: pivot.x + (x - pivot.x) * Math.cos(a) - (y - pivot.y) * Math.sin(a) + dx,
      y: pivot.y + (x - pivot.x) * Math.sin(a) + (y - pivot.y) * Math.cos(a) + dy,
    });
    for (const paw of [HOLD_PAWS.hind, HOLD_PAWS.front]) {
      const p = place(paw);
      const depth = p.y - roofTopAt(p.x);
      expect(depth).toBeGreaterThan(2.5);
      expect(depth).toBeLessThan(7);
      expect(p.x).toBeGreaterThan(ROOF.back);
      expect(p.x).toBeLessThan(ROOF.front - 10);
    }
    // the rump no longer hangs far over the back of the cab
    expect(c['holding-on-roof'].x + dx).toBeGreaterThan(ROOF.back - 40);
  });
});

describe('the cab roof for the tunnel', () => {
  it('is the same back edge the tunnel rules use', () => {
    expect(CAB_ROOF_BACK).toBe(ROOF.back);
  });
});
