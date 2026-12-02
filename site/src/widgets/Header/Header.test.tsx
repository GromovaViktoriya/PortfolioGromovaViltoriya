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
