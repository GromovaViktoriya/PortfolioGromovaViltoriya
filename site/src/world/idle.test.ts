import { describe, expect, it } from 'vitest';
import { planIdle } from './idle';
import { mulberry32 } from '../shared/lib/random';

const draws = (n: number, f: () => string | null) => Array.from({ length: n }, f);

describe('planIdle', () => {
  it('lets the stopped driver blink, smile, look and touch her hair, waiting 5–9 s', () => {
    const rng = mulberry32(1);
    const allowed = ['blink', 'smile', 'turn', 'turn-and-blink', 'hair-touch', 'hand-rise'];
    for (let i = 0; i < 500; i++) {
      const b = planIdle('driver', { stopped: true, cat: 'boxes', hasRideBlink: false }, rng)!;
      expect(allowed).toContain(b.frame);
      expect(b.waitMs).toBeGreaterThanOrEqual(5000);
      expect(b.waitMs).toBeLessThanOrEqual(9000);
    }
  });
  it('makes the moving driver only blink', () => {
    const rng = mulberry32(2);
    const frames = new Set(draws(500, () => planIdle('driver', { stopped: false, cat: 'boxes', hasRideBlink: false }, rng)!.frame));
    expect([...frames]).toEqual(['blink']);
  });
  it('smiles in about 8 % of the stopped driver beats', () => {
    const rng = mulberry32(3);
    const smiles = draws(10000, () => planIdle('driver', { stopped: true, cat: 'boxes', hasRideBlink: false }, rng)!.frame).filter((f) => f === 'smile').length;
    expect(smiles / 10000).toBeGreaterThan(0.06);
    expect(smiles / 10000).toBeLessThan(0.1);
  });
  it('lets a sitting cat blink, move an ear, twist its tail, stick out its tongue or turn', () => {
    const rng = mulberry32(4);
    const frames = new Set(draws(2000, () => planIdle('cat', { stopped: true, cat: 'roof-sit', hasRideBlink: false }, rng)!.frame));
    expect([...frames].sort()).toEqual(['blink', 'ear-move', 'tail-twist', 'tongue-out', 'turn']);
  });
  it('flicks the sitting cat’s tail in about half its beats, every 2–4 s', () => {
    const rng = mulberry32(13);
    const beats = draws(10000, () => JSON.stringify(planIdle('cat', { stopped: true, cat: 'boxes', hasRideBlink: false }, rng))).map((b) => JSON.parse(b ?? 'null') as { frame: string; waitMs: number });
    const share = beats.filter((b) => b.frame === 'tail-twist').length / 10000;
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.56);
    expect(Math.min(...beats.map((b) => b.waitMs))).toBeGreaterThanOrEqual(2000);
    expect(Math.max(...beats.map((b) => b.waitMs))).toBeLessThanOrEqual(4000);
  });
  it('keeps a sleeping cat still', () => {
    expect(planIdle('cat', { stopped: true, cat: 'sleep', hasRideBlink: true }, mulberry32(5))).toBeNull();
  });
  it('lets the riding cat blink only when its eyes-closed frame exists', () => {
    expect(planIdle('cat', { stopped: false, cat: 'roof-ride', hasRideBlink: false }, mulberry32(6))).toBeNull();
    expect(planIdle('cat', { stopped: false, cat: 'roof-ride', hasRideBlink: true }, mulberry32(6))!.frame).toBe('holding-on-roof-eyes-closed');
  });
  it('holds a blink for 150 ms and a smile for 1.5 s', () => {
    const rng = mulberry32(7);
    const beats = draws(300, () => JSON.stringify(planIdle('driver', { stopped: true, cat: 'boxes', hasRideBlink: false }, rng)));
    const parsed = beats.map((b) => JSON.parse(b ?? 'null') as { frame: string; holdMs: number });
    expect(parsed.find((b) => b.frame === 'blink')!.holdMs).toBe(150);
    expect(parsed.find((b) => b.frame === 'smile')!.holdMs).toBe(1500);
  });
  it('shows every driver gesture regularly, the hand at her face and in her hair included', () => {
    const rng = mulberry32(11);
    const frames = draws(10000, () => planIdle('driver', { stopped: true, cat: 'boxes', hasRideBlink: false }, rng)!.frame);
    for (const f of ['hand-rise', 'hair-touch', 'smile', 'turn', 'turn-and-blink']) {
      expect(frames.filter((x) => x === f).length / 10000, f).toBeGreaterThan(0.03);
    }
  });
  it('keeps the background calm: most beats are just a blink', () => {
    const rng = mulberry32(12);
    const d = draws(10000, () => planIdle('driver', { stopped: true, cat: 'boxes', hasRideBlink: false }, rng)!.frame);
    const c = draws(10000, () => planIdle('cat', { stopped: true, cat: 'boxes', hasRideBlink: false }, rng)!.frame);
    expect(d.filter((f) => f === 'blink').length / 10000).toBeGreaterThan(0.7);
    expect(c.filter((f) => f === 'blink').length / 10000).toBeGreaterThan(0.3);
  });
});
