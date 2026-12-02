import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import type { BoxId } from '../../world/characters';
import { emitScene, onScene } from '../../shared/ride/sceneBus';
import { mulberry32 } from '../../shared/lib/random';
import { forgetSkillsPlayed, markSkillsPlayed, skillsPlayed } from '../../shared/ride/skillsMemory';

/** Tests start every visit afresh (the chips flew out once a visit: from then on they simply stay in the cards). */
export const forgetChipFlight = (): void => forgetSkillsPlayed();

/** If the boxes never open (the truck left, a scene was skipped), the chips show anyway after this. */
const FALLBACK_MS = 4000;

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * The ride's skills scene, panel side: while the truck stands at skills and its boxes are still closed the
 * chips wait hidden (`data-chips="waiting"`); on `skills-open` each flies out of its box (BOX_OF_TAG) to its
 * place, the «Практика» plaque last; on `skills-close` going back they fly into the boxes. A pointer press or keyboard
 * focus in the panel ends the flight at once (reading never waits for the animation).
 */
export const useChipFlight = (host: RefObject<HTMLElement | null>, active: boolean, enabled: boolean): void => {
  useEffect(() => {
    const el = host.current;
    if (!el || !enabled || reduced()) return;
    if (skillsPlayed()) {
      el.dataset.chips = 'done';
      return;
    }
    if (!active) {
      delete el.dataset.chips;
      return;
    }
    let tl: gsap.core.Timeline | null = null;
    const set = (v: 'waiting' | 'flying' | 'done') => {
      el.dataset.chips = v;
      if (v === 'flying' || v === 'done') markSkillsPlayed();
    };
    const chips = () => [...el.querySelectorAll<HTMLElement>('[data-box]')];
    const plaque = () => el.querySelector<HTMLElement>('[role="note"]');

    const finish = () => {
      if (tl) tl.progress(1);
      set('done');
    };

    const fly = (boxes: Partial<Record<BoxId, DOMRect>>, into: boolean) => {
      tl?.kill();
      tl = gsap.timeline({
        onComplete: () => {
          gsap.set([...chips(), plaque()].filter(Boolean), { clearProps: 'transform,opacity,rotate' });
          set(into ? 'waiting' : 'done');
          tl = null;
        },
      });
      // the panel may be scaled to fit above the truck (useFitAboveTruck): screen offsets → panel px
      const k = Number(/scale\(([\d.]+)\)/.exec(el.style.transform)?.[1] ?? 1) || 1;
      const list = chips();
      const order = list;
      const nth: Record<string, number> = {};
      order.forEach((chip, i) => {
        const id = chip.dataset.box as BoxId;
        const b = boxes[id];
        if (!b) return;
        const r = chip.getBoundingClientRect();
        const at = { x: (b.left + b.width / 2 - (r.left + r.width / 2)) / k, y: (b.top - (r.top + r.height / 2)) / k };
        const rnd = mulberry32(i + 1);
        const spin = (rnd() - 0.5) * 40;
        if (into) {
          // back into the boxes: straight and quick
          tl!.to(chip, { x: at.x, y: at.y, scale: 0.3, opacity: 0, rotation: spin, duration: 0.4, ease: 'power2.in' }, i * 0.015);
          return;
        }
        // a fountain: the open boxes spurt their chips straight up all at once, they fan out above the panel and
        // fall into their places along an arc, like drops
        const j = (nth[id] = (nth[id] ?? -1) + 1);
        const start = j * 0.1;
        const apexX = at.x * 0.45 + (rnd() - 0.5) * 140 / k;
        const apexY = -(70 + rnd() * 90) / k; // above its slot: it falls into place
        const rise = 0.5 + rnd() * 0.1;
        const fall = 0.55;
        tl!.fromTo(chip, { x: at.x, y: at.y, scale: 0.3, opacity: 0, rotation: spin }, { opacity: 1, duration: 0.12, ease: 'none' }, start)
          .to(chip, { x: apexX, duration: rise, ease: 'sine.out' }, start)
          .to(chip, { y: apexY, scale: 0.85, rotation: spin / 2, duration: rise, ease: 'power2.out' }, start)
          .to(chip, { x: 0, duration: fall, ease: 'sine.in' }, start + rise)
          .to(chip, { y: 0, scale: 1, rotation: 0, duration: fall, ease: 'power2.in' }, start + rise);
      });
      const p = plaque();
      if (p) tl.fromTo(p, { opacity: into ? 1 : 0 }, { opacity: into ? 0 : 1, duration: 0.3 }, into ? 0 : '>');
      set('flying');
    };

    const off = onScene((e) => {
      if (e.type === 'skills-open') { if (el.dataset.chips !== 'done') fly(e.boxes, false); }
      else if (e.type === 'skills-close' && e.back) fly(e.boxes, true);
    });
    const onPress = () => {
      if (el.dataset.chips === 'done') return;
      finish();
      emitScene({ type: 'finish' });
    };
    el.addEventListener('pointerdown', onPress);
    el.addEventListener('focusin', onPress);

    let fallback = 0;
    if (el.dataset.chips !== 'done') {
      set('waiting');
      fallback = window.setTimeout(() => { if (el.dataset.chips === 'waiting') set('done'); }, FALLBACK_MS);
    }
    return () => {
      off();
      el.removeEventListener('pointerdown', onPress);
      el.removeEventListener('focusin', onPress);
      window.clearTimeout(fallback);
      tl?.progress(1);
      tl?.kill();
    };
  }, [host, active, enabled]);
};
