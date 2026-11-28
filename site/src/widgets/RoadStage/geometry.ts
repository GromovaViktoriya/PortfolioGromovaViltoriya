import { layout } from '../../world/layout';
import { STOPS, cameraXFor } from '../../world/route';
import { CITY_LIGHTS } from '../../world/landmarks';
import { snapPx, worldScale } from '../../world/scale';
import { ROOF_LYING, ROOF_SEAT } from '../../features/truck/roof';

const body = layout.truck.parts['truck-body'];
const contactX = STOPS.find((st) => st.id === 'contact')!.truckX;
const skillsX = STOPS.find((st) => st.id === 'skills')!.truckX;
/** At the skills stop the truck stands at 10% of the screen instead of 25%: the cat on the cab roof then sits
 *  under the free title column, not under the skills panel. The camera eases into it over ±900 world px. */
const SKILLS_TRUCK_AT = 0.1;
const SKILLS_RAMP = 900;
const skillsLead = (truckX: number): number => {
  const t = Math.max(0, 1 - Math.abs(truckX - skillsX) / SKILLS_RAMP);
  return (0.25 - SKILLS_TRUCK_AT) * t * t * (3 - 2 * t);
};
/** Final frame must reach past the city lights; the camera eases toward it over the last stretch. */
const FINAL_RIGHT = CITY_LIGHTS.x1 + 40;
const LOOK_AHEAD_RAMP = 800;

const finalCameraX = (truckX: number, viewportW: number, s: number): number => {
  const worldW = layout.world.width;
  const base = Math.min(worldW - viewportW / s, cameraXFor(truckX, viewportW, s, worldW) + (skillsLead(truckX) * viewportW) / s);
  const k = Math.min(1, Math.max(0, (truckX - (contactX - LOOK_AHEAD_RAMP)) / LOOK_AHEAD_RAMP));
  const need = Math.min(worldW - viewportW / s, FINAL_RIGHT - viewportW / s);
  return base + Math.max(0, need - base) * k;
};

/** Where everything sits on screen for a given truck position and viewport. */
export const stageGeometry = (truckX: number, viewportW: number, viewportH: number) => {
  const s = worldScale(viewportH);
  const cameraX = finalCameraX(truckX, viewportW, s);
  return {
    s,
    cameraX,
    /** truck box left (world px inside the scaled truck layer) so truck-body content sits at 25% */
    truckLeft: truckX - cameraX - body.x,
    truckTop: layout.truck.anchor.y,
  };
};

/** Headlight cone in truck-local world px: starts at the truck nose, ~260 world px long. */
export const HEADLIGHT = { x: body.x + body.w - 6, y: 112, w: 260, h: 120 };

type Geometry = ReturnType<typeof stageGeometry>;

/** Horizontal shift of the world tracks in screen px: device-pixel snapped, never past the world's right end. */
export const trackShiftPx = (cameraX: number, s: number, viewportW: number, dpr: number, worldW = layout.world.width): number => {
  const max = Math.floor((worldW * s - viewportW) * dpr) / dpr;
  return Math.max(0, Math.min(snapPx(cameraX * s, dpr), max));
};

/** Headlight cone in screen px (it lives directly in the stage so it can blend with the world). */
export const headlightBox = (g: Geometry, stageH: number) => ({
  left: (g.truckLeft + HEADLIGHT.x) * g.s,
  top: stageH - (layout.world.height - (g.truckTop + HEADLIGHT.y)) * g.s,
  width: HEADLIGHT.w * g.s,
  height: HEADLIGHT.h * g.s,
});

/** Layout viewport width (no scrollbar gutter) — the same width the ride positions the camera with. */
export const viewportW = (): number => document.documentElement.clientWidth || window.innerWidth;

/** Top of the cat on the cab roof, truck-local world px: sitting, or curled up asleep (finale). */
const ROOF_CAT_TOP = { none: Infinity, sitting: layout.truck.cat.idle.y + ROOF_SEAT.dy, lying: layout.truck.cat.sleeping.y + ROOF_LYING.dy } as const;

/**
 * Truck body box in screen px for a viewport (used to keep UI blocks above the truck). From the skills stop on
 * the cat rides on the cab roof: `roofCat` raises the top to the cat (sitting, or asleep in the finale).
 */
export const truckScreenBox = (truckX: number, vw: number, vh: number, roofCat: keyof typeof ROOF_CAT_TOP = 'none'): { left: number; right: number; top: number } => {
  const g = stageGeometry(truckX, vw, vh);
  const left = (truckX - g.cameraX) * g.s;
  const y = Math.min(body.y, ROOF_CAT_TOP[roofCat]);
  return { left, right: left + body.w * g.s, top: vh - (layout.world.height - (layout.truck.anchor.y + y)) * g.s };
};

/** The cat on the cab roof in screen px (sitting after skills, or asleep in the finale). */
export const roofCatScreenBox = (truckX: number, vw: number, vh: number, pose: 'sitting' | 'lying'): { left: number; right: number; top: number } => {
  const g = stageGeometry(truckX, vw, vh);
  const cat = pose === 'sitting' ? layout.truck.cat.idle : layout.truck.cat.sleeping;
  const dx = pose === 'sitting' ? ROOF_SEAT.dx : ROOF_LYING.dx;
  const left = (truckX - g.cameraX + cat.x + dx - body.x) * g.s;
  return { left, right: left + cat.w * g.s, top: truckScreenBox(truckX, vw, vh, pose).top };
};

/** A world-px rect (e.g. a layout layer) in screen px; the world's bottom sits on the stage bottom. */
export const worldRectToScreen = (r: { x: number; y: number; w: number; h: number }, cameraX: number, s: number, vh: number) => ({
  left: (r.x - cameraX) * s,
  top: vh - (layout.world.height - r.y) * s,
  width: r.w * s,
  height: r.h * s,
});
