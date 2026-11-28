import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import type { BoxId } from '../../world/characters';
import { emitScene, onScene } from '../../shared/ride/sceneBus';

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
    if (!active) {
      delete el.dataset.chips;
      return;
    }
    let tl: gsap.core.Timeline | null = null;
    const set = (v: 'waiting' | 'flying' | 'done') => { el.dataset.chips = v; };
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
          gsap.set([...chips(), plaque()].filter(Boolean), { clearProps: 'transform,opacity' });
          set(into ? 'waiting' : 'done');
          tl = null;
        },
      });
      // the panel may be scaled to fit above the truck (useFitAboveTruck): screen offsets → panel px
      const k = Number(/scale\(([\d.]+)\)/.exec(el.style.transform)?.[1] ?? 1) || 1;
      const list = chips();
      list.forEach((chip, i) => {
        const b = boxes[chip.dataset.box as BoxId];
        if (!b) return;
        const r = chip.getBoundingClientRect();
        const at = { x: (b.left + b.width / 2 - (r.left + r.width / 2)) / k, y: (b.top - (r.top + r.height / 2)) / k, scale: 0.4, opacity: 0 };
        const home = { x: 0, y: 0, scale: 1, opacity: 1 };
        tl!.fromTo(chip, into ? home : at, { ...(into ? at : home), duration: into ? 0.35 : 0.5, ease: into ? 'power2.in' : 'power2.out' }, i * (into ? 0.012 : 0.025));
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
