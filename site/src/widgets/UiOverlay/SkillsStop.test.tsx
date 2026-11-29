import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../shared/i18n/LocaleProvider';
import { rideStore } from '../../shared/ride/rideStore';
import { SkillsStop } from './SkillsStop';
import { forgetChipFlight } from './useChipFlight';
import { emitScene, onScene } from '../../shared/ride/sceneBus';
import gsap from 'gsap';

const renderSkills = () => render(<LocaleProvider><SkillsStop /></LocaleProvider>);

describe('SkillsStop', () => {
  beforeEach(() => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    act(() => rideStore.publish(6200, 'skills'));
  });

  it('shows the three skill groups', () => {
    renderSkills();
    for (const h of ['Основа и фреймворки', 'Состояние и данные', 'Архитектура, UI и инструменты']) {
      expect(screen.getByRole('heading', { name: h })).toBeInTheDocument();
    }
  });

  it('has no chapter number (other screens are not numbered)', () => {
    renderSkills();
    expect(screen.queryByText(/02 —/)).toBeNull();
  });

  it('shows every skill from the owner\'s list', () => {
    renderSkills();
    for (const name of ['Next.js', 'React', 'Zod', 'Figma']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });

  it('selects a tag and explains it on the «Практика» plaque', () => {
    renderSkills();
    const first = screen.getByRole('button', { name: 'RTK Query' });
    expect(first).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('note')).toHaveTextContent('RTK Query');
    act(() => screen.getByRole('button', { name: 'Zod' }).click());
    expect(screen.getByRole('button', { name: 'Zod' })).toHaveAttribute('aria-pressed', 'true');
    expect(first).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('note')).toHaveTextContent('Zod проверяет ответы сервера');
    // a skill from the internship, not from a portfolio project
    act(() => screen.getByRole('button', { name: 'Axios' }).click());
    expect(screen.getByRole('note')).toHaveTextContent('refresh token');
  });

  describe('the chips fly out of the boxes (ride)', () => {
    beforeEach(() => forgetChipFlight());
    const boxes = { html: new DOMRect(300, 700, 70, 60), css: new DOMRect(200, 700, 90, 50), js: new DOMRect(380, 660, 60, 55), react: new DOMRect(330, 660, 45, 85), git: new DOMRect(120, 700, 75, 45) };
    const host = () => document.querySelector<HTMLElement>('[data-stop="skills"] [data-ui-block]')!;
    const chip = (name: string) => screen.getByRole('button', { name });

    it('hides the chips until the boxes open', () => {
      renderSkills();
      expect(host().dataset.chips).toBe('waiting');
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      expect(host().dataset.chips).toBe('flying');
    });

    it('chip transforms are cleared after the flight', () => {
      renderSkills();
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      act(() => { gsap.globalTimeline.progress(1); gsap.ticker.tick(); });
      expect(host().dataset.chips).toBe('done');
      expect(chip('Zod').style.transform).toBe('');
    });

    it('pointerdown in the panel finishes the flight', () => {
      const seen: string[] = [];
      const off = onScene((e) => seen.push(e.type));
      renderSkills();
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      act(() => { chip('Zod').dispatchEvent(new Event('pointerdown', { bubbles: true })); chip('Zod').click(); });
      expect(host().dataset.chips).toBe('done');
      expect(seen).toContain('finish');
      expect(chip('Zod')).toHaveAttribute('aria-pressed', 'true');
      off();
    });

    it('leaving mid-flight lands the chips instead of freezing them', () => {
      renderSkills();
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      act(() => rideStore.publish(6600, null));
      expect(chip('Zod').style.transform).toBe('');
      expect(chip('Zod').style.opacity).toBe('');
    });

    it('a press before the boxes open does not restart the flight later', () => {
      renderSkills();
      act(() => { host().dispatchEvent(new Event('pointerdown', { bubbles: true })); });
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      expect(host().dataset.chips).toBe('done');
    });

    it('starts each chip at its box even when the panel is scaled down', () => {
      renderSkills();
      host().style.transform = 'scale(0.8)';
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      const react = boxes.react;
      expect(Number(gsap.getProperty(chip('React'), 'x'))).toBeCloseTo((react.left + react.width / 2) / 0.8, 0);
    });

    it('keyboard focus in the panel finishes the flight too', () => {
      const seen: string[] = [];
      const off = onScene((e) => seen.push(e.type));
      renderSkills();
      act(() => { chip('Zod').dispatchEvent(new FocusEvent('focusin', { bubbles: true })); });
      expect(host().dataset.chips).toBe('done');
      expect(seen).toContain('finish');
      off();
    });

    it('ignores the scene while the truck is not at skills', () => {
      act(() => rideStore.publish(420, 'hero'));
      renderSkills();
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      expect(host().dataset.chips).toBeUndefined();
    });

    it('all open boxes spurt at once, and the fountain runs for about two seconds', () => {
      renderSkills();
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      const startOf = (name: string) => gsap.getTweensOf(chip(name))[0].startTime();
      // the first chip of each open box: Git (FSD), CSS (HTML), React, JavaScript (TypeScript) — together
      const firsts = ['FSD', 'HTML', 'React', 'TypeScript'].map(startOf);
      expect(new Set(firsts).size).toBe(1);
      const ends = ['AI agents', 'SSR', 'Zod', 'Figma'].map((n) => gsap.getTweensOf(chip(n)).at(-1)!.endTime());
      expect(Math.max(...ends)).toBeGreaterThan(1.5);
    });

    it('once the chips have landed they stay in the cards: coming back to skills hides nothing', () => {
      renderSkills();
      act(() => emitScene({ type: 'skills-open', boxes, delayMs: 0 }));
      act(() => { gsap.globalTimeline.progress(1); gsap.ticker.tick(); });
      act(() => rideStore.publish(6600, null));
      act(() => rideStore.publish(6200, 'skills'));
      expect(host().dataset.chips).toBe('done');
    });

    it('never hides the chips in Quick view', () => {
      render(<LocaleProvider><SkillsStop embedded /></LocaleProvider>);
      expect(document.querySelector('[data-chips="waiting"]')).toBeNull();
    });
  });
});
