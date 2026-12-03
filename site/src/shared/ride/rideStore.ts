import { useSyncExternalStore } from 'react';
import type { StopId } from '../../world/route';

export type Region = 'start' | 'projects' | 'skills' | 'contacts';
export type Theme = 'day' | 'night';

/** The header switches to its night colours here, at the start of the twilight sky (spec §6.5). */
export const THEME_NIGHT_X = 7200;

/** Header chapters by truck position: entry arch, exit arch, night headlights (world/tunnel.ts). */
export const regionAt = (truckX: number): Region =>
  truckX < 2048 ? 'start' : truckX < 4565 ? 'projects' : truckX < 9200 ? 'skills' : 'contacts';

export const themeAt = (truckX: number): Theme => (truckX >= THEME_NIGHT_X ? 'night' : 'day');

/** `truckX` is refreshed only together with a stop/region/theme change — never read it per frame. */
export interface RideSnapshot { stop: StopId | null; region: Region; theme: Theme; truckX: number }

let snap: RideSnapshot = { stop: 'hero', region: 'start', theme: 'day', truckX: 420 };
const listeners = new Set<() => void>();
let lastX = NaN;

/** Where the truck stands now (world x), for checks made between the ride's frames. */
export const rideTruckX = (): number => (Number.isNaN(lastX) ? snap.truckX : lastX);
let cameraPx = 0;
/** How far the camera has panned, in screen px (world x × scale): what moves with the world moves by it. */
export const rideCameraPx = (): number => cameraPx;
export const setRideCameraPx = (px: number): void => { cameraPx = px; };

export const rideStore = {
  get: (): RideSnapshot => snap,
  /** Called at the end of every ride frame; React hears about it only when something visible changed. */
  publish(truckX: number, stop: StopId | null): void {
    lastX = truckX;
    const region = regionAt(truckX);
    const theme = themeAt(truckX);
    if (stop === snap.stop && region === snap.region && theme === snap.theme) return;
    snap = { stop, region, theme, truckX };
    listeners.forEach((fn) => fn());
  },
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

export const useRide = (): RideSnapshot => useSyncExternalStore(rideStore.subscribe, rideStore.get, rideStore.get);
