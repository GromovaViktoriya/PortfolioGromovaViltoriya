import { cleanup, act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../shared/i18n/LocaleProvider';
import { rideStore } from '../../shared/ride/rideStore';
import { contacts } from '../../shared/content/contacts';
import { ContactStop } from './ContactStop';
import { SignLabel } from '../../features/world/SignLabel';
import { onScene } from '../../shared/ride/sceneBus';

const renderContact = () => render(<LocaleProvider><ContactStop /></LocaleProvider>);

describe('ContactStop', () => {
  const email = contacts.email;
  beforeEach(() => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    act(() => rideStore.publish(11250, 'contact'));
  });
  afterEach(() => {
    contacts.email = email;
    vi.restoreAllMocks();
  });

  it('reads the sticker heading as one plain title', () => {
    renderContact();
    expect(screen.getByRole('heading', { level: 2, name: 'Открыта к новому!' })).toBeInTheDocument();
  });

  it('shows her email, and hides the pill when there is none', () => {
    renderContact();
    expect(screen.getByRole('link', { name: 'rockingirl@mail.ru' })).toHaveAttribute('href', 'mailto:rockingirl@mail.ru');
    const saved = contacts.email;
    contacts.email = null;
    cleanup();
    renderContact();
    expect(screen.queryByRole('button', { name: 'Копировать' })).toBeNull();
    contacts.email = saved;
  });

  it('copies the email and confirms it', async () => {
    contacts.email = 'a@b.c';
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderContact();
    await act(async () => screen.getByRole('button', { name: 'Копировать' }).click());
    expect(writeText).toHaveBeenCalledWith('a@b.c');
    expect(screen.getByRole('button', { name: 'Скопировано!' })).toBeInTheDocument();
  });

  it('falls back when clipboard is unavailable', async () => {
    contacts.email = 'a@b.c';
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    renderContact();
    await act(async () => screen.getByRole('button', { name: 'Копировать' }).click());
    expect(window.getSelection()?.toString()).toBe('a@b.c');
    expect(screen.getByText('Адрес выделен — скопируйте его вручную (Ctrl+C).')).toBeInTheDocument();
  });

  it('links only the contacts that exist', () => {
    renderContact();
    expect(screen.getByRole('link', { name: 'Telegram ↗' })).toHaveAttribute('href', 'https://t.me/nyawcatmeow');
    expect(screen.getByRole('link', { name: 'GitHub ↗' })).toHaveAttribute('href', 'https://github.com/GromovaViktoriya');
    expect(screen.queryByRole('link', { name: 'LinkedIn ↗' })).toBeNull();
    const cv = screen.getByRole('link', { name: 'Скачать резюме ↓' });
    expect(cv).toHaveAttribute('href', '/cv/Viktoriya-Gromova-CV.pdf');
    expect(cv).toHaveAttribute('download', 'Viktoriya-Gromova-CV.pdf');
  });
});

describe('headlight flash', () => {
  beforeEach(() => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    act(() => rideStore.publish(11250, 'contact'));
  });
  afterEach(() => vi.restoreAllMocks());

  it('lets the visitor flash the headlights from the parked truck in the ride', () => {
    const seen: string[] = [];
    const off = onScene((e) => seen.push(e.type));
    renderContact();
    act(() => screen.getByRole('button', { name: 'Мигнуть фарами' }).click());
    expect(seen).toEqual(['flash']);
    off();
  });

  it('has no such button in Quick view', () => {
    render(<LocaleProvider><ContactStop embedded /></LocaleProvider>);
    expect(screen.queryByRole('button', { name: 'Мигнуть фарами' })).toBeNull();
  });
});

describe('SignLabel', () => {
  it('writes «Продолжение следует…» on the board', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    render(<LocaleProvider><SignLabel /></LocaleProvider>);
    expect(screen.getByText('Продолжение')).toBeInTheDocument();
    expect(screen.getByText('следует…')).toBeInTheDocument();
  });
});
