import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ru } from './ru';
import { en } from './en';
import { detectLocale } from './detectLocale';
import { LocaleProvider, useLocale } from './LocaleProvider';

const paths = (node: unknown, prefix = ''): string[] =>
  typeof node === 'string'
    ? [prefix]
    : Object.entries(node as Record<string, unknown>).flatMap(([k, v]) => paths(v, `${prefix}.${k}`));

const strings = (node: unknown): string[] =>
  typeof node === 'string' ? [node] : Object.values(node as Record<string, unknown>).flatMap(strings);

describe('dictionaries', () => {
  it('ru and en have the same keys', () => {
    expect(paths(en).sort()).toEqual(paths(ru).sort());
  });
  it('have no empty strings', () => {
    for (const s of [...strings(ru), ...strings(en)]) expect(s.trim()).not.toBe('');
  });
});

describe('detectLocale', () => {
  it('prefers a stored choice, then the browser language', () => {
    expect(detectLocale(null, 'ru-RU')).toBe('ru');
    expect(detectLocale(null, 'kk-KZ')).toBe('ru');
    expect(detectLocale(null, 'de-DE')).toBe('en');
    expect(detectLocale('en', 'ru-RU')).toBe('en');
    expect(detectLocale('xx', 'ru-RU')).toBe('ru');
  });
});

const Probe = () => {
  const { locale, setLocale, t } = useLocale();
  return (
    <div>
      <span data-testid="role">{t.hero.role}</span>
      <button type="button" onClick={() => setLocale(locale === 'ru' ? 'en' : 'ru')}>switch</button>
    </div>
  );
};

describe('LocaleProvider', () => {
  afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

  it('sets <html lang> and persists the choice', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    render(<LocaleProvider><Probe /></LocaleProvider>);
    expect(document.documentElement.lang).toBe('ru');
    expect(screen.getByTestId('role')).toHaveTextContent(ru.hero.role);
    act(() => screen.getByRole('button', { name: 'switch' }).click());
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByTestId('role')).toHaveTextContent(en.hero.role);
    expect(localStorage.getItem('vg.locale')).toBe('en');
  });

  it('survives storage that throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    render(<LocaleProvider><Probe /></LocaleProvider>);
    act(() => screen.getByRole('button', { name: 'switch' }).click());
    expect(['ru', 'en']).toContain(document.documentElement.lang);
    expect(screen.getByTestId('role')).toBeInTheDocument();
  });
});
