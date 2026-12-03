import { describe, expect, it } from 'vitest';
import { MIN_LEAN, flightAt, flightPlan, leanDeg, openDaySky } from './Swallow';
import { mulberry32 } from '../../shared/lib/random';
import { STOPS } from '../../world/route';
import { ENTRY_X, EXIT_FRONT_X } from '../../world/tunnel';

describe('flightPlan', () => {
  it('mixes bursts of different lengths and paces with glides of different lengths, never a fixed rhythm', () => {
    const plan = flightPlan(mulberry32(7), 60000);
    const flaps = plan.filter((s) => s.kind === 'flap');
    const glides = plan.filter((s) => s.kind === 'glide');
    expect(new Set(flaps.map((s) => s.beats)).size).toBeGreaterThanOrEqual(4);
    expect(Math.max(...flaps.map((s) => s.beats))).toBeGreaterThanOrEqual(5);
    expect(new Set(flaps.map((s) => Math.round(s.frameMs))).size).toBeGreaterThan(5);
    expect(Math.max(...glides.map((s) => s.ms)) - Math.min(...glides.map((s) => s.ms))).toBeGreaterThan(400);
    // now and then one burst follows another without a glide
    expect(plan.some((s, i) => s.kind === 'flap' && plan[i + 1]?.kind === 'flap')).toBe(true);
  });
});

describe('flightAt', () => {
  it('runs the beat poses through a burst, then holds the glide pose (with its short correction)', () => {
    const plan = [
      { kind: 'flap' as const, beats: 2, frameMs: 60 },
      { kind: 'glide' as const, ms: 800, correctAt: 0.5 },
    ];
    expect(Array.from({ length: 12 }, (_, i) => flightAt(plan, i * 60).frame)).toEqual([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
    expect(flightAt(plan, 30).flapping).toBe(true);
    expect(flightAt(plan, 720 + 100)).toEqual({ frame: 6, flapping: false });
    expect(flightAt(plan, 720 + 450).frame).toBe(7);
  });
});

describe('leanDeg', () => {
  it('always tips the beak down a little: more as the bird sinks, never level as it climbs', () => {
    expect(leanDeg(0, 260)).toBeGreaterThan(MIN_LEAN);
    expect(leanDeg(60, 260)).toBeGreaterThan(leanDeg(0, 260));
    expect(leanDeg(-120, 260)).toBe(MIN_LEAN);
  });
});

describe('openDaySky', () => {
  it('is open at the daytime stops and the gallery outside, not inside the tunnel or at night', () => {
    expect(openDaySky(STOPS.find((s) => s.id === 'hero')!.truckX)).toBe(true);
    expect(openDaySky(STOPS.find((s) => s.id === 'skills')!.truckX)).toBe(true);
    expect(openDaySky((ENTRY_X + EXIT_FRONT_X) / 2 - 242)).toBe(false);
    expect(openDaySky(STOPS.find((s) => s.id === 'contact')!.truckX)).toBe(false);
  });
});
