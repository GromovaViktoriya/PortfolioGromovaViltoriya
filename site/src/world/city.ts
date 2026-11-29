import { STOPS } from './route';

/** The city lights switch on in this many waves, left to right. */
export const CITY_BANDS = 8;

const contactX = STOPS.find((s) => s.id === 'contact')!.truckX;
/** The waves run over the last 900 world px of the road; each band fades in over 120 px. */
const START = contactX - 900;
const RAMP = 120;
const STEP = (900 - RAMP) / (CITY_BANDS - 1);

/** How lit band `band` is (0..1) with the truck at `truckX`. */
export const cityBandLevel = (truckX: number, band: number): number =>
  Math.min(1, Math.max(0, (truckX - (START + band * STEP)) / RAMP));

/** The band of the i-th of n lights sorted by x. */
export const cityBandOf = (i: number, n: number): number => Math.min(CITY_BANDS - 1, Math.floor((i * CITY_BANDS) / n));
