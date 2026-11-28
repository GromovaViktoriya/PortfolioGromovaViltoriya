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
    for (const name of ['Next.js', 'React', 'Zod', 'Postman']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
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
    // a skill her projects don't show yet: the group line instead of a note
    act(() => screen.getByRole('button', { name: 'Axios' }).click());
    expect(screen.getByRole('note')).toHaveTextContent('Управление состоянием, запросы, формы и валидация');
  });
});
