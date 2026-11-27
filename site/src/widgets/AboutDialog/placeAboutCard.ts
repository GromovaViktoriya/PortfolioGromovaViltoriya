interface Input { vw: number; vh: number; h: number; truckTop: number }

/**
 * Where the About card goes: centred under the header route (its centre is the middle of the window),
 * vertically centred between the header and the truck, and up to 12% larger on tall screens. On short windows it
 * shrinks to stay 12px above the truck, never below 82% (body text would drop well under 16px). On narrow windows
 * it also shrinks with the width (≤ vw/1200: 1024px → 0.85), so it doesn't fill the whole screen edge to edge.
 */
export const placeAboutCard = ({ vw, vh, h, truckTop }: Input): { left: number; top: number; scale: number } => {
  const minTop = vh <= 760 ? 86 : 104;
  const fit = h > 0 ? (truckTop - 12 - minTop) / h : 1;
  const scale = Math.min(1.12, vw / 1200, Math.max(0.82, fit));
  // centred in the free sky between the header and the truck
  const top = minTop + Math.max(0, (truckTop - 12 - minTop - h * scale) / 2);
  return { left: vw / 2, top, scale };
};
