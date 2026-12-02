/** How far around a stop (world px) a dragged truck stays put, and where it catches up with the pointer again. */
const HOLD = 110;
const RELEASE = 330;

/**
 * Maps where the pointer drags the truck to where it goes: within HOLD of a stop it stays at the stop (easy to
 * land on, hard to overshoot), then it catches up gradually and from RELEASE on follows the pointer exactly.
 */
export const stickyStops = (stops: number[]) => (x: number): number => {
  for (const s of stops) {
    const d = x - s;
    const a = Math.abs(d);
    if (a < RELEASE) return s + Math.sign(d) * Math.max(0, a - HOLD) * (RELEASE / (RELEASE - HOLD));
  }
  return x;
};

/** A press that moves less than this is a click (the finale's headlight button), not a drag. */
const DRAG_PX = 6;

interface Opts {
  /** the truck's box on screen (null when it isn't shown) */
  hit: () => DOMRect | null;
  scale: () => number;
  /** where the truck is now (world x of its body) */
  truckX: () => number;
  /** drive the ride to put the truck at world x */
  moveTo: (x: number) => void;
}

/**
 * Press on the truck and drag it along the road: dragging right drives forward, left drives back; the truck follows
 * the pointer on the road and stops don't hold a drag (the ride's own scroll does the moving). Listens on the document so a drag can start on the finale's headlight button too;
 * the click that ends a real drag is swallowed so it doesn't flash the lights.
 */
export const createTruckDrag = ({ hit, scale, truckX, moveTo }: Opts) => {
  let start: { x: number; truckX: number; dragging: boolean } | null = null;

  /**
   * The pointer is on the truck — and the truck is really there to grab: not under an open dialog, the header or a
   * block of text and buttons that lies over it (the truck layer takes no pointer events, so whatever is on top at
   * that point is what the visitor sees). The finale's headlight button lies on the truck itself (`data-truck`).
   */
  const inside = (x: number, y: number) => {
    const r = hit();
    if (!r || x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    if (document.querySelector('dialog[open]')) return false;
    const top = document.elementFromPoint?.(x, y);
    return !top?.closest('header, [data-ui-block], a, button:not([data-truck]), input, select, textarea, [role="dialog"]');
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !inside(e.clientX, e.clientY)) return;
    start = { x: e.clientX, truckX: truckX(), dragging: false };
  };
  const onMove = (e: PointerEvent) => {
    if (!start) {
      // a grab hand over the truck (the truck layer itself takes no pointer events)
      const over = e.pointerType === 'mouse' && inside(e.clientX, e.clientY);
      if (over !== ('truckHover' in document.documentElement.dataset)) {
        if (over) document.documentElement.dataset.truckHover = '';
        else delete document.documentElement.dataset.truckHover;
      }
      return;
    }
    if (!start.dragging) {
      if (Math.abs(e.clientX - start.x) < DRAG_PX) return;
      start.dragging = true;
      document.documentElement.dataset.truckDrag = '';
    }
    e.preventDefault();
    moveTo(start.truckX + (e.clientX - start.x) / scale());
  };
  const swallowClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const onUp = () => {
    if (start?.dragging) {
      delete document.documentElement.dataset.truckDrag;
      document.addEventListener('click', swallowClick, { capture: true, once: true });
      // a drag that ends off the page fires no click: don't keep swallowing
      window.setTimeout(() => document.removeEventListener('click', swallowClick, { capture: true }), 0);
    }
    start = null;
  };

  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointermove', onMove, { passive: false });
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', onUp);

  return {
    destroy() {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      document.removeEventListener('click', swallowClick, { capture: true });
      delete document.documentElement.dataset.truckDrag;
      delete document.documentElement.dataset.truckHover;
    },
  };
};
