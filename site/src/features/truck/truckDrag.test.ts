import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTruckDrag, stickyStops } from './truckDrag';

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

  it('offers no grab hand and no drag where something lies over the truck (a dialog, a text block); the headlight button is fine', () => {
    const moveTo = vi.fn();
    drag = createTruckDrag({ hit: box, scale: () => 1, truckX: () => 420, moveTo });
    const block = document.createElement('div');
    block.dataset.uiBlock = '';
    const flash = document.createElement('button');
    flash.dataset.truck = '';
    document.body.append(block, flash);
    // jsdom lays nothing out: say what is on top at the pointer
    const at = (el: Element) => Object.defineProperty(document, 'elementFromPoint', { value: () => el, configurable: true });
    const hover = (x: number, y: number) => {
      const e = new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true });
      Object.defineProperty(e, 'pointerType', { value: 'mouse' });
      document.dispatchEvent(e);
      return 'truckHover' in document.documentElement.dataset;
    };
    at(block);
    expect(hover(200, 600)).toBe(false);
    down(200, 600);
    move(260, 600);
    expect(moveTo).not.toHaveBeenCalled();
    up(260, 600);
    at(flash);
    expect(hover(200, 600)).toBe(true);
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    expect(hover(200, 600)).toBe(false);
    block.remove();
    flash.remove();
    dialog.remove();
    delete (document as { elementFromPoint?: unknown }).elementFromPoint;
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

  it('a stop holds a dragged truck for a while, then lets it go smoothly', () => {
    const at = stickyStops([6200]);
    expect(at(6200)).toBe(6200);
    expect(at(6290)).toBe(6200); // still held
    expect(at(6100)).toBe(6200);
    expect(at(6600)).toBeCloseTo(6600, 5); // far away: follows the pointer
    expect(at(5800)).toBeCloseTo(5800, 5);
    let prev = at(5800);
    for (let x = 5801; x <= 6600; x++) { const v = at(x); expect(v).toBeGreaterThanOrEqual(prev); expect(v - prev).toBeLessThan(2); prev = v; }
  });
});
