import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../shared/i18n/LocaleProvider';
import { rideStore } from '../../shared/ride/rideStore';
import { SkillsStop } from './SkillsStop';

const renderSkills = () => render(<LocaleProvider><SkillsStop /></LocaleProvider>);

describe('SkillsStop', () => {
  beforeEach(() => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    act(() => rideStore.publish(6200, 'skills'));
  });

  it('shows the three skill groups', () => {
    renderSkills();
    for (const h of ['Основа и фреймворки', 'Состояние и данные', 'Архитектура и стили']) {
      expect(screen.getByRole('heading', { name: h })).toBeInTheDocument();
    }
  });

  it('has no chapter number (other screens are not numbered)', () => {
    renderSkills();
    expect(screen.queryByText(/02 —/)).toBeNull();
  });

  it('shows only confirmed skills', () => {
    renderSkills();
    expect(screen.queryByRole('button', { name: 'Next.js' })).toBeNull();
    expect(screen.getByRole('button', { name: 'React' })).toBeInTheDocument();
  });

  it('selects a tag and explains it on the «Практика» plaque', () => {
    renderSkills();
    const first = screen.getByRole('button', { name: 'RTK Query' });
    expect(first).toHaveAttribute('aria-pressed', 'true');
    act(() => screen.getByRole('button', { name: 'TanStack Query' }).click());
    expect(screen.getByRole('button', { name: 'TanStack Query' })).toHaveAttribute('aria-pressed', 'true');
    expect(first).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('note')).toHaveTextContent('Управление состоянием, запросы и работа с API');
  });
});
