import { describe, expect, it } from 'vitest';
import { layout } from '../../world/layout';
import { ROOF, ROOF_HOLD, ROOF_LYING, ROOF_SEAT } from './roof';

const c = layout.truck.cat;
const onRoof = (k: string, o: { dx: number; dy: number }) => ({ left: c[k].x + o.dx, right: c[k].x + c[k].w + o.dx, bottom: c[k].y + c[k].h + o.dy });

describe('the cat on the cab roof', () => {
  it('sits on the flat of the roof, not sunk into the door', () => {
    const p = onRoof('idle', ROOF_SEAT);
    expect(Math.abs(p.bottom - ROOF.top)).toBeLessThanOrEqual(1.5);
    expect(p.left).toBeGreaterThanOrEqual(ROOF.back - 2);
    expect(p.right).toBeLessThanOrEqual(ROOF.flatEnd + 2);
  });
  it('holds on with the front paws at the roof\'s front edge, not past it', () => {
    const p = onRoof('holding-on-roof', ROOF_HOLD);
    expect(Math.abs(p.bottom - ROOF.top)).toBeLessThanOrEqual(1.5);
    expect(p.right).toBeLessThanOrEqual(ROOF.front);
    expect(p.right).toBeGreaterThan(ROOF.front - 8);
  });
  it('sleeps on the flat of the roof', () => {
    const p = onRoof('sleeping', ROOF_LYING);
    expect(Math.abs(p.bottom - ROOF.top)).toBeLessThanOrEqual(1.5);
    expect(p.right).toBeLessThanOrEqual(ROOF.flatEnd + 6);
  });
});
