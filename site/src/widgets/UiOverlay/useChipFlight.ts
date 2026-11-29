import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import type { BoxId } from '../../world/characters';
import { emitScene, onScene } from '../../shared/ride/sceneBus';
import { BOX_OPEN_ORDER } from '../../world/characters';
import { mulberry32 } from '../../shared/lib/random';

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
          gsap.set([...chips(), plaque()].filter(Boolean), { clearProps: 'transform,opacity,rotate' });
          set(into ? 'waiting' : 'done');
          tl = null;
        },
      });
      // the panel may be scaled to fit above the truck (useFitAboveTruck): screen offsets → panel px
      const k = Number(/scale\(([\d.]+)\)/.exec(el.style.transform)?.[1] ?? 1) || 1;
      const list = chips();
      const byBox = (c: HTMLElement) => BOX_OPEN_ORDER.indexOf(c.dataset.box as BoxId);
      const order = into ? list : [...list].sort((a, b) => byBox(a) - byBox(b));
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
        // out of the boxes: each box releases its chips as its lid opens, one after another; a chip pops up out
        // of the box with a little spin, then glides to its place in the panel
        const j = (nth[id] = (nth[id] ?? -1) + 1);
        const start = byBox(chip) * 0.12 + j * 0.09;
        const lift = (70 + rnd() * 50) / k;
        tl!.fromTo(chip, { x: at.x, y: at.y, scale: 0.25, opacity: 0, rotation: spin }, { x: at.x * 0.85, y: at.y - lift, scale: 0.75, opacity: 1, rotation: spin / 2, duration: 0.38, ease: 'power2.out' }, start)
          .to(chip, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.65, ease: 'power3.inOut' }, '>');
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
