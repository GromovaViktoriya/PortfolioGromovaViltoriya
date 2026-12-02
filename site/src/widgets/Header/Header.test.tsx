import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../shared/i18n/LocaleProvider';
import { ViewModeProvider } from '../../app/ViewModeProvider';
import { rideStore } from '../../shared/ride/rideStore';
import { Header } from './Header';

vi.mock('../../shared/ride/rideControl', () => ({
  scrollToGallery: vi.fn(),
  scrollToStop: vi.fn(),
}));
import { scrollToGallery, scrollToStop } from '../../shared/ride/rideControl';

const renderHeader = () =>
  render(
    <LocaleProvider>
      <ViewModeProvider>
        <Header variant="ride" />
      </ViewModeProvider>
    </LocaleProvider>,
  );

describe('Header', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    act(() => rideStore.publish(420, 'hero'));
  });

  it('on phones the route opens from a burger: the current chapter gets focus, a choice drives there and closes it, Escape closes it', () => {
    renderHeader();
    const burger = screen.getByRole('button', { name: 'Меню' });
    expect(burger).toHaveAttribute('aria-expanded', 'false');
    act(() => burger.click());
    expect(burger).toHaveAttribute('aria-expanded', 'true');
    const menu = document.getElementById(burger.getAttribute('aria-controls')!)!;
    expect(menu).not.toHaveAttribute('hidden');
    expect(document.activeElement).toHaveTextContent('Начало');
    act(() => (menu.querySelectorAll('button')[2] as HTMLButtonElement).click());
    expect(scrollToStop).toHaveBeenCalledWith('skills');
    expect(menu).toHaveAttribute('hidden');
    act(() => burger.click());
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(menu).toHaveAttribute('hidden');
    expect(document.activeElement).toBe(burger);
  });

  it('marks the current chapter of the road', () => {
    renderHeader();
    act(() => rideStore.publish(6200, 'skills'));
    expect(screen.getByRole('button', { name: 'Навыки' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: 'Начало' })).not.toHaveAttribute('aria-current');
  });

  it('drives to the gallery and to the stops', () => {
    renderHeader();
    screen.getByRole('button', { name: 'Проекты' }).click();
    expect(scrollToGallery).toHaveBeenCalled();
    screen.getByRole('button', { name: 'Навыки' }).click();
    expect(scrollToStop).toHaveBeenCalledWith('skills');
  });

  it('has no CV link (it holds personal data)', () => {
    renderHeader();
    expect(screen.queryByRole('link', { name: /CV|резюме/i })).toBeNull();
  });

  it('switches the language', () => {
    renderHeader();
    act(() => screen.getByRole('button', { name: 'EN' }).click());
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByRole('button', { name: 'Projects' })).toBeInTheDocument();
  });

  it('turns to night colours in the twilight', () => {
    const { container } = renderHeader();
    act(() => rideStore.publish(11250, 'contact'));
    expect(container.querySelector('header')).toHaveAttribute('data-theme', 'night');
  });
});
