import { describe, expect, it } from 'vitest';
import { characterStateAt, planChange } from './characters';

describe('characterStateAt', () => {
  it('keeps the cat on the boxes before the skills stop', () => {
    expect(characterStateAt(420, 'hero', false)).toEqual({ cat: 'boxes', boxesOpen: false });
    expect(characterStateAt(6100, null, true)).toEqual({ cat: 'boxes', boxesOpen: false });
    // standing at the skills stop but not settled yet: the cat still waits on the boxes
    expect(characterStateAt(6200, null, true)).toEqual({ cat: 'boxes', boxesOpen: false });
    expect(characterStateAt(6200, null, false)).toEqual({ cat: 'boxes', boxesOpen: false });
  });
  it('puts the cat on the roof with the boxes open at the settled skills stop', () => {
    expect(characterStateAt(6200, 'skills', false)).toEqual({ cat: 'roof-sit', boxesOpen: true });
  });
  it('keeps the cat on the roof after skills: riding while moving, sitting while stopped', () => {
    expect(characterStateAt(6300, null, true)).toEqual({ cat: 'roof-ride', boxesOpen: false });
    expect(characterStateAt(9000, null, false)).toEqual({ cat: 'roof-sit', boxesOpen: false });
  });
  it('puts the cat to sleep on the boxes at the settled finale', () => {
    expect(characterStateAt(11250, 'contact', false)).toEqual({ cat: 'sleep', boxesOpen: false });
  });
});

describe('characterStateAt after the skills scene has played', () => {
  const done = { skillsDone: true };
  it('keeps the boxes shut; the cat rides the roof after skills and back on the boxes before it (the tunnel arch)', () => {
    expect(characterStateAt(6200, 'skills', false, done)).toEqual({ cat: 'roof-sit', boxesOpen: false });
    expect(characterStateAt(6300, null, true, done)).toEqual({ cat: 'roof-ride', boxesOpen: false });
    expect(characterStateAt(5000, null, true, done)).toEqual({ cat: 'boxes', boxesOpen: false });
    expect(characterStateAt(420, 'hero', false, done)).toEqual({ cat: 'boxes', boxesOpen: false });
  });

  it('jumps down when leaving skills backward and up again at skills, without opening the boxes', () => {
    const sit = { cat: 'roof-sit', boxesOpen: false } as const;
    const boxes = { cat: 'boxes', boxesOpen: false } as const;
    expect(planChange(sit, boxes, true, false)).toEqual({ animate: true, steps: ['jump-down'] });
    expect(planChange(boxes, sit, false, true)).toEqual({ animate: true, steps: ['jump-up'] });
  });
  it('still lets it jump down to sleep on the boxes at the finale', () => {
    expect(characterStateAt(11250, 'contact', false, done)).toEqual({ cat: 'sleep', boxesOpen: false });
  });
});

describe('arriving at skills from the finale side', () => {
  it('keeps the cat on the roof at the stop until the truck settles (no teleport to the boxes)', () => {
    expect(characterStateAt(6200, null, false, { skillsDone: true, onRoof: true })).toEqual({ cat: 'roof-sit', boxesOpen: false });
    expect(characterStateAt(6200, null, false, { onRoof: false })).toEqual({ cat: 'boxes', boxesOpen: false });
    expect(characterStateAt(6100, null, true, { onRoof: true })).toEqual({ cat: 'boxes', boxesOpen: false });
  });
});

describe('planChange', () => {
  const boxes = { cat: 'boxes', boxesOpen: false } as const;
  const skills = { cat: 'roof-sit', boxesOpen: true } as const;
  const ride = { cat: 'roof-ride', boxesOpen: false } as const;
  const sleep = { cat: 'sleep', boxesOpen: false } as const;

  it('jumps up and opens the boxes on arriving at skills', () => {
    expect(planChange(boxes, skills, false, true)).toEqual({ animate: true, steps: ['jump-up', 'open-boxes'] });
  });
  it('closes the boxes, then the cat crouches and grips the roof on leaving skills forward', () => {
    expect(planChange(skills, ride, true, false)).toEqual({ animate: true, steps: ['close-boxes', 'grip'] });
  });
  it('crouches to grip the roof as the truck sets off and sits up when it stops, between stops too', () => {
    const sit = { cat: 'roof-sit', boxesOpen: false } as const;
    expect(planChange(sit, ride, false, false)).toEqual({ animate: true, steps: ['grip'] });
    expect(planChange(ride, sit, false, false)).toEqual({ animate: true, steps: ['ungrip'] });
    expect(planChange(ride, sit, false, true)).toEqual({ animate: true, steps: ['ungrip'] });
  });
  it('closes the boxes and jumps down on leaving skills backward', () => {
    expect(planChange(skills, boxes, true, false)).toEqual({ animate: true, steps: ['close-boxes', 'jump-down'] });
  });
  it('jumps down to the boxes and falls asleep at the finale; wakes and jumps back up on leaving it', () => {
    expect(planChange(ride, sleep, false, true)).toEqual({ animate: true, steps: ['jump-down', 'fall-asleep'] });
    expect(planChange(boxes, sleep, false, true)).toEqual({ animate: true, steps: ['fall-asleep'] });
    expect(planChange(sleep, ride, true, false)).toEqual({ animate: true, steps: ['wake-up', 'jump-up', 'grip'] });
  });
  it('jumps between the roof and the boxes when the truck drives past skills without stopping', () => {
    const sit = { cat: 'roof-sit', boxesOpen: false } as const;
    expect(planChange(ride, boxes, false, false)).toEqual({ animate: true, steps: ['jump-down'] });
    expect(planChange(sit, boxes, false, false)).toEqual({ animate: true, steps: ['jump-down'] });
    expect(planChange(boxes, ride, false, false)).toEqual({ animate: true, steps: ['jump-up', 'grip'] });
  });
  it('snaps when the origin stop was not settled', () => {
    expect(planChange(boxes, sleep, false, false).animate).toBe(false);
  });
  it('has nothing to do when the state is unchanged', () => {
    expect(planChange(ride, ride, false, false)).toEqual({ animate: false, steps: [] });
  });
});
