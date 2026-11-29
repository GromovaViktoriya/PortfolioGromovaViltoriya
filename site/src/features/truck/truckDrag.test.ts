import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTruckDrag } from './truckDrag';

const down = (x: number, y: number) => document.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true, button: 0 }));
const move = (x: number, y: number) => document.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
const up = (x: number, y: number) => document.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, bubbles: true }));

describe('dragging the truck', () => {
  let drag: ReturnType<typeof createTruckDrag> | null = null;
  afterEach(() => drag?.destroy());
  const box = () => new DOMRect(100, 500, 400, 200);

  it('moves the truck along the road with the pointer, in world px (stops never hold a drag)', () => {
    const moveTo = vi.fn();
    drag = createTruckDrag({ hit: box, scale: () => 0.5, truckX: () => 420, moveTo });
    down(200, 600);
    move(210, 600);
    move(260, 600);
    expect(moveTo).toHaveBeenLastCalledWith(420 + 60 / 0.5);
    move(150, 600);
    expect(moveTo).toHaveBeenLastCalledWith(420 - 50 / 0.5);
    up(150, 600);
  });

  it('swallows the click that ends a drag', () => {
    drag = createTruckDrag({ hit: box, scale: () => 1, truckX: () => 420, moveTo: () => {} });
    down(200, 600);
    move(260, 600);
    up(260, 600);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
  });

  it('leaves a plain click alone (the finale flash button still works)', () => {
    const moveTo = vi.fn();
    drag = createTruckDrag({ hit: box, scale: () => 1, truckX: () => 420, moveTo });
    down(200, 600);
    move(203, 601);
    up(203, 601);
    expect(moveTo).not.toHaveBeenCalled();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
  });

  it('ignores presses away from the truck', () => {
    const moveTo = vi.fn();
    drag = createTruckDrag({ hit: box, scale: () => 1, truckX: () => 420, moveTo });
    down(800, 100);
    move(900, 100);
    expect(moveTo).not.toHaveBeenCalled();
  });
});
