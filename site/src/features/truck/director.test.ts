import { createElement, createRef } from 'react';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import gsap from 'gsap';
import { Truck } from './Truck';
import { createDirector, FALL_ASLEEP, GRIP, JUMP, WAVE, WAVE_AGAIN_MS, leapPath, type Director } from './director';
import { layout } from '../../world/layout';
import { ROOF_SEAT } from './roof';
import { mulberry32 } from '../../shared/lib/random';
import { Headlight } from './Headlight';
import { emitScene, onScene } from '../../shared/ride/sceneBus';
import { forgetSkillsPlayed, markSkillsPlayed } from '../../shared/ride/skillsMemory';
import { isRideHeld, releaseRide } from '../../shared/ride/rideControl';

const visible = (root: Element, actor: string) =>
  [...root.querySelectorAll<HTMLElement>(`[data-actor="${actor}"] > [data-frame]`)].filter((i) => i.style.opacity !== '0').map((i) => i.dataset.frame);

let root: HTMLElement;
let director: Director;
let now = 0;

const setup = (reduced = false) => {
  const { container } = render(createElement(Truck, { innerRef: createRef<HTMLDivElement>(), wheelRefs: { front: createRef<HTMLImageElement>(), rear: createRef<HTMLImageElement>() } }));
  root = container.firstElementChild as HTMLElement;
  director = createDirector(root, { reduced: () => reduced, rng: mulberry32(9), now: () => now });
};

/** Drive to x and stand there long enough to settle. */
const park = (x: number, stop: 'hero' | 'skills' | 'contact' | null) => {
  director.tick(x, stop, now);
  now += 300;
  vi.advanceTimersByTime(300);
};

beforeEach(() => {
  vi.useFakeTimers();
  now = 0;
  forgetSkillsPlayed();
});
afterEach(() => {
  director?.destroy();
  vi.useRealTimers();
});

describe('director', () => {
  it('lets the driver blink and go back to the rest pose', () => {
    setup();
    park(420, 'hero');
    let blinked = false;
    for (let t = 0; t < 20000; t += 50) {
      now += 50;
      vi.advanceTimersByTime(50);
      if (visible(root, 'driver')[0] !== 'idle') blinked = true;
    }
    expect(blinked).toBe(true);
    now += 1600;
    vi.advanceTimersByTime(1600);
    expect(visible(root, 'driver')).toHaveLength(1);
  });

  it('pauses idle while document.hidden', () => {
    setup();
    park(420, 'hero');
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    const seen = new Set<string>();
    for (let t = 0; t < 20000; t += 50) {
      now += 50;
      vi.advanceTimersByTime(50);
      seen.add(visible(root, 'driver')[0]!);
      seen.add(visible(root, 'cat')[0]!);
    }
    expect([...seen]).toEqual(['idle']);
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  });

  it('plays the skills arrival: cat on the roof, boxes open', () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.finishScene();
    expect(root.querySelector<HTMLElement>('[data-part="cat-host"]')!.dataset.place).toBe('roof');
    expect(visible(root, 'cargo-react')).toEqual(['open']);
    // the HTML box sits under the JavaScript box: it stays shut
    expect(visible(root, 'cargo-html')).toEqual(['closed']);
  });

  it('starts the skills arrival from the boxes: the cat jumps, it does not appear on the roof', () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    expect(root.querySelector<HTMLElement>('[data-part="cat-host"]')!.dataset.place).toBe('boxes');
    director.finishScene();
    expect(root.querySelector<HTMLElement>('[data-part="cat-host"]')!.dataset.place).toBe('roof');
  });

  it('menu jump to contact puts the cat asleep on the boxes', () => {
    setup();
    park(420, 'hero');
    park(11250, 'contact');
    director.finishScene();
    expect(root.querySelector<HTMLElement>('[data-part="cat-host"]')!.dataset.place).toBe('boxes');
    expect(visible(root, 'cat')).toEqual(['sleeping']);
    for (const box of ['html', 'css', 'js', 'git', 'react']) expect(visible(root, `cargo-${box}`)).toEqual(['closed']);
  });

  it('a scene interrupted by departure ends in the departure state', () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.tick(6300, null, now); // leaves before the scene is over
    now += 100;
    director.finishScene();
    director.tick(6400, null, now);
    director.finishScene();
    expect(root.querySelector<HTMLElement>('[data-part="cat-host"]')!.dataset.place).toBe('roof');
    expect(visible(root, 'cargo-js')).toEqual(['closed']);
  });

  it('with reduced motion applies the end state at once and never swaps poses', () => {
    setup(true);
    park(420, 'hero');
    park(6200, 'skills');
    expect(root.querySelector<HTMLElement>('[data-part="cat-host"]')!.dataset.place).toBe('roof');
    expect(visible(root, 'cargo-git')).toEqual(['open']);
    vi.advanceTimersByTime(20000);
    expect(visible(root, 'driver')).toEqual(['idle']);
  });

  it('yawns start → full → start → idle, then lies down, curls up and falls asleep', () => {
    expect(FALL_ASLEEP.map(([frame]) => frame)).toEqual(['yawn-start', 'yawn-full', 'yawn-start', 'idle', 'lying-down', 'curling-up', 'sleeping']);
  });

  it('intro is skipped when the page is not at the ride start', () => {
    setup();
    expect(director.intro(600, { atStart: false })).toBe(false);
    expect(root.style.transform).toBe('');
  });

  it('drives the truck in from the left on the first visit, and a wheel event ends the intro at once', () => {
    setup();
    expect(director.intro(600, { atStart: true })).toBe(true);
    vi.advanceTimersByTime(200);
    gsap.ticker.tick(); // GSAP's ticker runs on the real animation frame: step it by hand
    expect(root.style.transform).toMatch(/translateX\(-\d/);
    window.dispatchEvent(new Event('wheel'));
    expect(root.style.transform === '' || root.style.transform === 'translateX(0px)').toBe(true);
  });

  it('with reduced motion there is no intro', () => {
    setup(true);
    expect(director.intro(600, { atStart: true })).toBe(false);
  });

  it('leans the body against hard acceleration, never past 0.8°', () => {
    setup();
    for (let i = 0; i < 30; i++) {
      now += 16;
      director.tick(420 + i * i * 4, null, now);
      vi.advanceTimersByTime(16);
    }
    const tf = root.querySelector<HTMLElement>('[data-part="body-front"]')!.style.transform;
    const deg = Number(/rotate\((-?[\d.]+)deg\)/.exec(tf)?.[1] ?? 0);
    expect(deg).not.toBe(0);
    expect(Math.abs(deg)).toBeLessThanOrEqual(0.8);
  });

  it('shows no dust while the truck stands', () => {
    setup();
    park(420, 'hero');
    vi.advanceTimersByTime(1000);
    const frames = [...root.querySelectorAll<HTMLElement>('[data-part="dust"] img')];
    expect(frames.every((f) => f.style.opacity === '0' || f.style.opacity === '')).toBe(true);
  });

  it('flashes the headlights twice when asked', () => {
    setup();
    const { container } = render(createElement(Headlight, { innerRef: createRef<HTMLDivElement>() }));
    const flash = container.querySelector<HTMLElement>('[data-part="flash"]')!;
    emitScene({ type: 'flash' });
    expect(gsap.getTweensOf(flash).length).toBeGreaterThan(0);
    gsap.globalTimeline.progress(1);
    gsap.ticker.tick();
    expect(Number(flash.style.opacity || 0)).toBe(0);
  });

  it('chips leave from each visible box, not from one point', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const n = (v: string) => parseFloat(v) || 0;
      return new DOMRect(n(this.style.left), n(this.style.top), n(this.style.width), n(this.style.height));
    });
    const got: Array<Record<string, DOMRect>> = [];
    const off = onScene((e) => { if (e.type === 'skills-open') got.push(e.boxes as Record<string, DOMRect>); });
    setup(true);
    park(420, 'hero');
    park(6200, 'skills');
    off();
    vi.restoreAllMocks();
    expect(got[0].react.left).toBeCloseTo(223.8, 1);
    expect(got[0].git.left).not.toBe(got[0].react.left);
  });

  it('a quick wiggle out of the finale and back still ends asleep', () => {
    setup();
    park(420, 'hero');
    park(11250, 'contact'); // falling asleep starts
    director.tick(11200, null, now); // out of the dwell: a departure gets queued
    now += 50;
    park(11250, 'contact'); // back and settled again
    director.finishScene();
    expect(visible(root, 'cat')).toEqual(['sleeping']);
  });

  it('leaves no timers behind after destroy', () => {
    setup();
    park(420, 'hero');
    park(11250, 'contact'); // the driver waves for ~2 s
    director.finishScene();
    vi.advanceTimersByTime(500);
    const mid = visible(root, 'driver');
    expect(mid[0]).toMatch(/^wave-/);
    director.destroy();
    now += 3000;
    vi.advanceTimersByTime(3000);
    expect(visible(root, 'driver')).toEqual(mid);
  });

  it('after driving in, Viktoriya and the cat look at the viewer, then go back to their rest pose', () => {
    setup();
    director.intro(600, { atStart: true });
    gsap.globalTimeline.progress(1); // the drive-in and the dip finish
    gsap.ticker.tick();
    expect(visible(root, 'driver')).toEqual(['turn']);
    expect(visible(root, 'cat')).toEqual(['turn-front']);
    now += 2500;
    vi.advanceTimersByTime(2500);
    expect(visible(root, 'driver')).toEqual(['idle']);
    expect(visible(root, 'cat')).toEqual(['idle']);
  });

  it('jumps with all the owner frames at a readable pace (about 2 s)', () => {
    expect(JUMP.map(([f]) => f)).toEqual(['pre-crouch', 'crouch', 'jump', 'land-start', 'pre-land', 'land']);
    expect(JUMP.reduce((t, [, hold]) => t + hold, 0)).toBeGreaterThan(1.7);
  });

  it('leaps without a jerk: the flying frame starts over the crouch and ends over the touch-down', () => {
    const c = layout.truck.cat;
    const mid = (k: string) => c[k].x + c[k].w / 2;
    const up = leapPath(true);
    expect(up.from + mid('jump')).toBeCloseTo(mid('crouch'), 3);
    expect(up.to + mid('jump')).toBeCloseTo(ROOF_SEAT.dx + mid('land-start'), 3);
    const down = leapPath(false); // mirrored: the offsets turn around
    expect(down.from).toBeCloseTo(ROOF_SEAT.dx - (mid('crouch') - mid('jump')), 3);
    expect(down.to).toBeCloseTo(-(mid('land-start') - mid('jump')), 3);
  });

  it('jumps down at the finale mirrored, facing left, and faces right again on the boxes', async () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.finishScene();
    const host = root.querySelector<HTMLElement>('[data-part="cat-host"]')!;
    const seen: string[] = [];
    // every style the cat host passed through (the callback runs after the scene, so read the old values)
    const mo = new MutationObserver((records) => records.forEach((r) => seen.push(r.oldValue ?? '')));
    mo.observe(host, { attributes: true, attributeFilter: ['style'], attributeOldValue: true });
    park(11250, 'contact'); // the finale: down from the roof onto the boxes
    director.finishScene();
    await Promise.resolve();
    mo.disconnect();
    expect(seen.some((t) => /scale\(-1|matrix\(-1/.test(t))).toBe(true);
    expect(gsap.getProperty(root.querySelector('[data-part="cat-host"]'), 'scaleX')).toBe(1);
    expect(visible(root, 'cat')).toEqual(['sleeping']);
  });

  describe('following the cursor', () => {
    // jsdom lays nothing out: both heads sit at (0, 0), so a cursor at (0, -300) is straight above them
    const pointer = (x: number, y: number) => {
      const e = new MouseEvent('pointermove', { clientX: x, clientY: y });
      Object.defineProperty(e, 'pointerType', { value: 'mouse' });
      window.dispatchEvent(e);
      now += 200;
      vi.advanceTimersByTime(200);
    };

    it('at a stop, Viktoriya and the cat look where the cursor is', () => {
      setup();
      park(420, 'hero');
      pointer(0, -300);
      expect(visible(root, 'driver')).toEqual(['look-up']);
      expect(visible(root, 'cat')).toEqual(['look-up']);
      pointer(-300, 0);
      expect(visible(root, 'driver')).toEqual(['look-back']);
      expect(visible(root, 'cat')).toEqual(['look-back']);
    });

    it('keep looking while the cursor keeps moving: no idle gesture takes the head away', () => {
      setup();
      park(420, 'hero');
      for (let i = 0; i < 60; i++) {
        pointer(-300, i % 2);
        expect(visible(root, 'driver'), `step ${i}`).toEqual(['look-back']);
      }
    });

    it('a gesture that ends while the cursor moves hands the head back to the gaze, not to the rest pose', () => {
      setup();
      park(420, 'hero');
      director.intro(600, { atStart: true });
      gsap.globalTimeline.progress(1); // drive-in done: they greet the viewer for 1.8 s
      gsap.ticker.tick();
      for (let i = 0; i < 12; i++) pointer(-300, i % 2); // 2.4 s of cursor movement behind them
      expect(visible(root, 'driver')).toEqual(['look-back']);
      expect(visible(root, 'cat')).toEqual(['look-back']);
    });

    it('go back to their rest pose 4 s after the cursor stops', () => {
      setup();
      park(420, 'hero');
      pointer(0, -300);
      now += 4500;
      vi.advanceTimersByTime(4500);
      expect(visible(root, 'driver')).not.toContain('look-up');
      expect(visible(root, 'cat')).not.toContain('look-up');
    });

    it('do not follow while a scene plays or the truck drives', () => {
      setup();
      park(420, 'hero');
      park(6200, 'skills'); // the cat is jumping (the scene itself has them look up and back)
      pointer(0, 300);
      expect(visible(root, 'cat')).not.toEqual(['look-down']);
      expect(visible(root, 'driver')).not.toEqual(['look-down']);
      director.tick(6400, null, now);
      pointer(0, 300);
      expect(visible(root, 'driver')).not.toEqual(['look-down']);
    });

    it('the sleeping cat keeps sleeping; Viktoriya still follows', () => {
      setup();
      park(420, 'hero');
      park(11250, 'contact');
      director.finishScene();
      now += 2000;
      vi.advanceTimersByTime(2000);
      pointer(0, -300);
      expect(visible(root, 'cat')).toEqual(['sleeping']);
      expect(visible(root, 'driver')).toEqual(['look-up']);
    });

    it('nobody follows with reduced motion', () => {
      setup(true);
      park(420, 'hero');
      pointer(0, -300);
      expect(visible(root, 'driver')).toEqual(['idle']);
    });
  });

  it('Viktoriya looks back while the truck drives backwards, and ahead again when it stops or drives on', () => {
    setup();
    park(2000, null);
    for (let i = 1; i <= 5; i++) { now += 16; director.tick(2000 - i * 20, null, now); }
    expect(visible(root, 'driver')).toEqual(['look-back']);
    for (let i = 1; i <= 5; i++) { now += 16; director.tick(1900 + i * 20, null, now); }
    expect(visible(root, 'driver')).toEqual(['idle']);
    for (let i = 1; i <= 5; i++) { now += 16; director.tick(2000 - i * 20, null, now); }
    expect(visible(root, 'driver')).toEqual(['look-back']);
    now += 400;
    vi.advanceTimersByTime(400); // stopped
    expect(visible(root, 'driver')).toEqual(['idle']);
  });

  it('the cat holding on to the roof turns to face left while the truck reverses, and back when it drives on', () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.finishScene();
    const cat = root.querySelector<HTMLElement>('[data-actor="cat"]')!;
    for (let i = 1; i <= 6; i++) { now += 16; director.tick(6200 + i * 20, null, now); }
    director.finishScene();
    expect(visible(root, 'cat')).toEqual(['holding-on-roof']);
    expect(gsap.getProperty(cat, 'scaleX')).toBe(1);
    for (let i = 1; i <= 6; i++) { now += 16; director.tick(6320 - i * 15, null, now); }
    expect(gsap.getProperty(cat, 'scaleX')).toBe(-1);
    for (let i = 1; i <= 6; i++) { now += 16; director.tick(6230 + i * 15, null, now); }
    expect(gsap.getProperty(cat, 'scaleX')).toBe(1);
  });

  it('at the finale Viktoriya rests looking at the viewer (and blinks that way)', () => {
    setup();
    park(420, 'hero');
    park(11250, 'contact');
    director.finishScene();
    now += 3000;
    vi.advanceTimersByTime(3000);
    expect(visible(root, 'driver')).toEqual(['turn']);
    const seen = new Set<string>();
    for (let t = 0; t < 40000; t += 50) {
      now += 50;
      vi.advanceTimersByTime(50);
      seen.add(visible(root, 'driver')[0]!);
    }
    expect(seen.has('idle')).toBe(false);
    expect(seen.has('blink')).toBe(false);
  });

  it('the boxes stay open while the truck stands at skills after the scene, and close when it leaves', () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.finishScene();
    now += 3000;
    vi.advanceTimersByTime(3000);
    director.tick(6200, 'skills', now);
    expect(visible(root, 'cargo-react')).toEqual(['open']);
    park(6600, null);
    director.finishScene();
    expect(visible(root, 'cargo-react')).toEqual(['closed']);
  });

  it('plays the skills scene once: back toward the tunnel the cat jumps down to the shut boxes, back at skills up again — the boxes never reopen', () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.finishScene();
    const host = root.querySelector<HTMLElement>('[data-part="cat-host"]')!;
    park(6000, null); // back toward the tunnel: it has to fit under the arch
    director.finishScene();
    expect(host.dataset.place).toBe('boxes');
    expect(visible(root, 'cargo-react')).toEqual(['closed']);
    const boxFrames = new Set<string>();
    const watch = new MutationObserver(() => boxFrames.add(visible(root, 'cargo-react')[0]!));
    watch.observe(root.querySelector('[data-actor="cargo-react"]')!, { attributes: true, subtree: true });
    park(6200, 'skills'); // back at the stop
    director.finishScene();
    watch.disconnect();
    expect(host.dataset.place).toBe('roof');
    expect(visible(root, 'cargo-react')).toEqual(['closed']);
    expect(boxFrames.has('open')).toBe(false);
  });


  it('driving back from the finale to skills, the cat stays on the roof — no teleport to the boxes and back up', () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.finishScene();
    park(11250, 'contact');
    director.finishScene();
    park(9000, null);
    director.finishScene();
    const seen = new Set<string>();
    const host = root.querySelector<HTMLElement>('[data-part="cat-host"]')!;
    const mo = new MutationObserver(() => seen.add(host.dataset.place!));
    mo.observe(host, { attributes: true });
    director.tick(6200, 'skills', now); // arrives, not settled yet
    park(6200, 'skills');
    director.finishScene();
    mo.disconnect();
    expect(host.dataset.place).toBe('roof');
    expect(seen.has('boxes')).toBe(false);
  });

  it('the cat on the boxes turns only its head back while the truck reverses (the body keeps facing ahead)', () => {
    setup();
    park(2000, null);
    const cat = root.querySelector<HTMLElement>('[data-actor="cat"]')!;
    for (let i = 1; i <= 5; i++) { now += 16; director.tick(2000 - i * 20, null, now); }
    expect(gsap.getProperty(cat, 'scaleX')).toBe(1);
    expect(visible(root, 'cat')).toEqual(['look-back']);
    now += 400;
    vi.advanceTimersByTime(400);
    expect(visible(root, 'cat')).toEqual(['idle']);
  });

  /** Let time pass: the director's timers and the GSAP scenes (driven by hand: jsdom has no frames), sampling poses. */
  let gt = 0;
  const pass = (ms: number, sample?: () => void) => {
    gt = Math.max(gt, gsap.ticker.time);
    for (let t = 0; t < ms; t += 20) {
      now += 20;
      vi.advanceTimersByTime(20);
      gt += 0.02;
      gsap.updateRoot(gt);
      sample?.();
    }
  };
  /** The run of distinct frames an actor shows. */
  const track = (actor: string) => {
    const seen: string[] = [];
    return { seen, sample: () => { const f = visible(root, actor)[0]!; if (seen[seen.length - 1] !== f) seen.push(f); } };
  };

  it('at the finale Viktoriya turns and waves three times while the headlights blink twice, then stays turned', () => {
    expect(WAVE.map(([f]) => f)).toEqual(['turn', 'wave-right', 'wave-left', 'wave-right', 'wave-left', 'wave-right', 'wave-left']);
    const flash = document.createElement('div');
    flash.dataset.part = 'flash';
    document.body.appendChild(flash);
    setup();
    park(420, 'hero');
    const driver = track('driver');
    let flashed = false;
    park(11250, 'contact');
    pass(2600, () => { driver.sample(); if (Number(gsap.getProperty(flash, 'opacity')) > 0) flashed = true; });
    flash.remove();
    expect(driver.seen.join(' ')).toContain('wave-right wave-left wave-right wave-left wave-right wave-left turn');
    expect(flashed).toBe(true);
  });

  it('while the truck stays at the finale she waves again every so often, and stops once it leaves', () => {
    setup();
    park(420, 'hero');
    park(11250, 'contact');
    const waves = () => driver.seen.filter((f) => f === 'wave-right').length;
    const driver = track('driver');
    pass(2600 + WAVE_AGAIN_MS * 2, driver.sample);
    expect(waves()).toBeGreaterThanOrEqual(6); // three beats a wave, at least twice more after the first
    expect(driver.seen.at(-1)).toBe('turn');
    // driving off: no more waves
    director.tick(9000, null, now);
    const before = waves();
    pass(WAVE_AGAIN_MS * 2, driver.sample);
    expect(waves()).toBe(before);
  });

  it('on the roof the cat crouches into its grip as the truck sets off, and sits up through the crouch when it stops', () => {
    expect(GRIP.map(([f]) => f)).toEqual(['pre-crouch', 'crouch']);
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.finishScene();
    park(9000, null);
    director.finishScene();
    pass(400);
    const cat = track('cat');
    for (let i = 1; i <= 40; i++) { director.tick(9000 + i * 10, null, now); pass(20, cat.sample); }
    expect(cat.seen.filter((f) => f !== 'holding-on-roof-eyes-closed').slice(0, 3)).toEqual(['pre-crouch', 'crouch', 'holding-on-roof']);
    cat.seen.length = 0;
    pass(1500, cat.sample);
    expect(cat.seen.slice(0, 4)).toEqual(['holding-on-roof', 'crouch', 'pre-crouch', 'idle']);
  });

  it('opening the boxes the cat watches the chips (back, then up), and afterwards faces the viewer at skills', () => {
    setup();
    park(420, 'hero');
    const cat = track('cat');
    park(6200, 'skills');
    pass(6000, cat.sample);
    const at = cat.seen.lastIndexOf('look-back');
    expect(at).toBeGreaterThan(-1);
    expect(cat.seen.indexOf('look-up', at)).toBeGreaterThan(at);
    expect(visible(root, 'cat')[0]).toMatch(/^(turn-front|look-front-closed-eyes)$/);
  });

  it('reversing fast toward the tunnel, the cat is down on the boxes before the roof reaches the arch', () => {
    setup();
    park(420, 'hero');
    park(6200, 'skills');
    director.finishScene();
    park(8000, null);
    director.finishScene();
    pass(1500);
    const host = root.querySelector<HTMLElement>('[data-part="cat-host"]')!;
    const clearX = 4565 - 334 + 120; // tunnel exit arch − the roof's back edge + margin (director.ts)
    let placeAtArch = '';
    for (let x = 8000; x > 3800; x -= 80) { // ~4000 world px/s
      director.tick(x, null, now);
      pass(20);
      if (!placeAtArch && x < clearX) placeAtArch = host.dataset.place!;
    }
    expect(placeAtArch).toBe('boxes');
  });

  it('holds the ride still while the skills scene plays the first time, and lets go when it ends', () => {
    setup();
    park(420, 'hero');
    expect(isRideHeld()).toBe(false);
    park(6200, 'skills');
    expect(isRideHeld()).toBe(true);
    pass(6000);
    expect(isRideHeld()).toBe(false);
    releaseRide();
  });

  it('holds the ride the moment the truck reaches skills the first time, before it has even stopped (a held key cannot carry it past)', () => {
    setup();
    park(420, 'hero');
    director.tick(6100, null, now);
    expect(isRideHeld()).toBe(false);
    now += 16;
    director.tick(6200, 'skills', now); // arriving, still moving
    expect(isRideHeld()).toBe(true);
    releaseRide();
    markSkillsPlayed();
    now += 16;
    director.tick(6200, 'skills', now); // played once: never held again
    expect(isRideHeld()).toBe(false);
  });

  it('when the chips are already in the cards (the truck only passed by), the boxes stay shut at skills', () => {
    setup();
    park(420, 'hero');
    markSkillsPlayed();
    const box = track('cargo-react');
    park(6200, 'skills');
    pass(5000, box.sample);
    expect(box.seen).not.toContain('open');
    expect(root.querySelector<HTMLElement>('[data-part="cat-host"]')!.dataset.place).toBe('roof');
  });
});
