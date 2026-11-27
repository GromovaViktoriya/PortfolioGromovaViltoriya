import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../shared/i18n/LocaleProvider';
import { layout } from '../../world/layout';
import { stageGeometry, worldRectToScreen } from '../RoadStage/geometry';
import { AboutDialog } from './AboutDialog';

vi.mock('../../shared/ride/rideControl', () => ({ lockRide: vi.fn(), unlockRide: vi.fn(), scrollToGallery: vi.fn() }));
import { lockRide, scrollToGallery, unlockRide } from '../../shared/ride/rideControl';

const tree = layout.layers.find((l) => l.id === 'apple-tree')!;
const setViewport = (w: number, h: number) => {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: h, configurable: true });
};

const Harness = ({ onClose }: { onClose?: () => void }) => {
  const [open, setOpen] = useState(true);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <LocaleProvider>
      <button ref={opener} type="button">opener</button>
      <AboutDialog open={open} onClose={() => { onClose?.(); setOpen(false); }} returnFocusTo={opener} />
    </LocaleProvider>
  );
};

describe('AboutDialog', () => {
  beforeEach(() => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    setViewport(1440, 900);
    vi.mocked(lockRide).mockClear();
    vi.mocked(unlockRide).mockClear();
  });
  afterEach(() => setViewport(1024, 768));

  it('locks the ride and shows the card', () => {
    render(<Harness />);
    expect(lockRide).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: 'Обо мне.' })).toBeInTheDocument();
  });

  it('closes on Escape after its fade-out, unlocks the ride and returns focus', async () => {
    const onClose = vi.fn();
    const { container } = render(<Harness onClose={onClose} />);
    act(() => { fireEvent(container.querySelector('dialog')!, new Event('cancel', { cancelable: true })); });
    expect(container.querySelector('dialog')).toHaveAttribute('data-closing');
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
    expect(onClose).toHaveBeenCalled();
    expect(unlockRide).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'opener' })).toHaveFocus();
  });

  it('closes and drives to the gallery from «Смотреть проекты»', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    act(() => screen.getByRole('button', { name: 'Смотреть проекты ↗' }).click());
    await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
    expect(onClose).toHaveBeenCalled();
    expect(scrollToGallery).toHaveBeenCalled();
  });

  it('re-aligns the tree on resize', () => {
    const { container } = render(<Harness />);
    const img = container.querySelector<HTMLImageElement>('[data-about-tree]')!;
    const at = (w: number, h: number) => {
      const g = stageGeometry(420, w, h);
      return worldRectToScreen(tree, g.cameraX, g.s, h);
    };
    expect(parseFloat(img.style.left)).toBeCloseTo(at(1440, 900).left, 1);
    setViewport(1366, 650);
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(parseFloat(img.style.left)).toBeCloseTo(at(1366, 650).left, 1);
    expect(parseFloat(img.style.top)).toBeCloseTo(at(1366, 650).top, 1);
  });

  it('shrinks the card on a short window once the dialog is open', async () => {
    setViewport(1366, 650);
    // like a browser: a closed <dialog> has no layout, so the card measures 0 until showModal()
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.closest('dialog')?.hasAttribute('open') ? 480 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(104);
    const { container } = render(<Harness />);
    await act(async () => { await new Promise((r) => requestAnimationFrame(() => r(null))); });
    const card = container.querySelector<HTMLElement>('[data-ui-block]')!;
    expect(card.style.transform).toBe('translateX(-50%) scale(0.82)');
  });

  it('aligns the tree with the ride, which uses the width without the scrollbar', () => {
    setViewport(1440, 900);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1423);
    const { container } = render(<Harness />);
    const img = container.querySelector<HTMLImageElement>('[data-about-tree]')!;
    const g = stageGeometry(420, 1423, 900);
    expect(parseFloat(img.style.left)).toBeCloseTo(worldRectToScreen(tree, g.cameraX, g.s, 900).left, 1);
  });
});
