import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider, useLocale } from '../../shared/i18n/LocaleProvider';
import { ViewModeProvider } from '../../app/ViewModeProvider';
import { ProjectPresentation } from './ProjectPresentation';

vi.mock('../../shared/ride/rideControl', () => ({
  lockRide: vi.fn(),
  unlockRide: vi.fn(),
  scrollToGallery: vi.fn(),
  scrollToStop: vi.fn(),
}));
import { lockRide, unlockRide } from '../../shared/ride/rideControl';

const LangSwitch = () => {
  const { setLocale } = useLocale();
  return <button type="button" onClick={() => setLocale('en')}>to-en</button>;
};

const Harness = ({ start, onChange, onClose }: { start: number; onChange?: (i: number) => void; onClose?: () => void }) => {
  const [index, setIndex] = useState<number | null>(start);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <LocaleProvider>
      <ViewModeProvider>
        <button ref={opener} type="button">poster</button>
        <LangSwitch />
        <ProjectPresentation
          index={index}
          onChange={(i) => { onChange?.(i); setIndex(i); }}
          onClose={() => { onClose?.(); setIndex(null); }}
          returnFocusTo={opener}
        />
      </ViewModeProvider>
    </LocaleProvider>
  );
};

describe('ProjectPresentation', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    vi.mocked(lockRide).mockClear();
    vi.mocked(unlockRide).mockClear();
  });

  it('shows Ritm with its app link and no GitHub', () => {
    render(<Harness start={0} />);
    expect(lockRide).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { level: 2, name: 'Ritm.' })).toBeInTheDocument();
    const app = screen.getByRole('link', { name: 'Открыть приложение ↗' });
    expect(app).toHaveAttribute('href', 'https://ritmfit.app/welcome');
    expect(app).toHaveAttribute('target', '_blank');
    expect(screen.queryByRole('link', { name: 'GitHub ↗' })).toBeNull();
  });

  it('opens the full story from «О проекте»', () => {
    render(<Harness start={0} />);
    act(() => screen.getByRole('button', { name: 'О проекте' }).click());
    expect(screen.getByRole('dialog', { name: 'О проекте: Ritm' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Возможности' })).toBeInTheDocument();
  });

  it('pages between projects and disables the ends', () => {
    const onChange = vi.fn();
    render(<Harness start={0} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Предыдущий проект' })).toBeDisabled();
    act(() => screen.getByRole('button', { name: 'Следующий проект' }).click());
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('links Catch the Google to the live game', () => {
    render(<Harness start={2} />);
    expect(screen.getByRole('link', { name: 'Играть ↗' })).toHaveAttribute('href', 'https://gromovaviktoriya.github.io/CatchTheGoogle/');
    expect(screen.getByRole('button', { name: 'Следующий проект' })).toBeDisabled();
  });

  it('closes on Escape, unlocks the ride and returns focus to the poster', async () => {
    const onClose = vi.fn();
    const { container } = render(<Harness start={1} onClose={onClose} />);
    act(() => { fireEvent(container.querySelector('dialog')!, new Event('cancel', { cancelable: true })); });
    await act(async () => { await new Promise((r) => setTimeout(r, 320)); });
    expect(onClose).toHaveBeenCalled();
    expect(unlockRide).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'poster' })).toHaveFocus();
  });

  it('keeps the dialog open across a locale switch', () => {
    const { container } = render(<Harness start={1} />);
    act(() => screen.getByRole('button', { name: 'to-en' }).click());
    expect(container.querySelector('dialog')).toHaveAttribute('open');
    expect(screen.getByRole('heading', { level: 2, name: 'TMDB.' })).toBeInTheDocument();
    expect(screen.getByText('Find and pick movies')).toBeInTheDocument();
  });

  it('keeps keyboard focus on the pager when switching project', () => {
    render(<Harness start={0} />);
    const next = screen.getByRole('button', { name: 'Следующий проект' });
    next.focus();
    act(() => next.click());
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Следующий проект' }));
    expect(screen.getByRole('button', { name: 'Следующий проект' }).isConnected).toBe(true);
  });

  it('names the dialog after the project', () => {
    const { container } = render(<Harness start={1} />);
    const d = container.querySelector('dialog')!;
    const id = d.getAttribute('aria-labelledby');
    expect(id).toBeTruthy();
    expect(document.getElementById(id!)).toHaveTextContent('TMDB.');
  });

  it('fades out before it closes', async () => {
    const onClose = vi.fn();
    const { container } = render(<Harness start={0} onClose={onClose} />);
    act(() => screen.getByRole('button', { name: 'Закрыть презентацию' }).click());
    expect(onClose).not.toHaveBeenCalled();
    expect(container.querySelector('dialog')).toHaveAttribute('data-closing');
    await act(async () => { await new Promise((r) => setTimeout(r, 320)); });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes only the «О проекте» card on Escape inside it', () => {
    const onClose = vi.fn();
    render(<Harness start={0} onClose={onClose} />);
    act(() => screen.getByRole('button', { name: 'О проекте' }).click());
    const card = screen.getByRole('dialog', { name: 'О проекте: Ritm' });
    expect(card.contains(document.activeElement)).toBe(true);
    act(() => { fireEvent.keyDown(card, { key: 'Escape' }); });
    expect(screen.queryByRole('dialog', { name: 'О проекте: Ritm' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'О проекте' })).toHaveFocus();
  });

  it('does not pull focus back to the poster when the header drives elsewhere', async () => {
    render(<Harness start={0} />);
    const nav = screen.getAllByRole('button', { name: 'Навыки' })[0];
    act(() => nav.click());
    await act(async () => { await new Promise((r) => setTimeout(r, 320)); });
    expect(screen.getByRole('button', { name: 'poster' })).not.toHaveFocus();
  });
});
