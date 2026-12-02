import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';

const setViewport = (w: number, h: number) => {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: h, configurable: true });
};

describe('Quick view', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
  });
  afterEach(() => setViewport(1024, 768));

  it('lays the whole site out as one page on a phone', () => {
    setViewport(390, 844);
    const { container } = render(<App />);
    const ids = [...container.querySelectorAll('main > section[id^="quick-"]')].map((s) => s.id);
    expect(ids).toEqual(['quick-start', 'quick-projects', 'quick-skills', 'quick-contacts']);
    for (const name of ['Ritm.', 'TMDB.', 'Catch the Google.']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    }
    expect(container.querySelector('[inert]')).toBeNull();
    const contacts = container.querySelector('#quick-contacts')!;
    expect(contacts).toHaveTextContent('Продолжение');
    expect(contacts).toHaveTextContent('следует…');
    expect(screen.queryByRole('button', { name: 'Быстрый просмотр' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Поездка' })).toBeNull();
  });

  it('on a phone: no hero buttons (About follows right away), posters on the tunnel strip, a hello about the ride', async () => {
    setViewport(390, 844);
    const { container } = render(<App />);
    expect(screen.queryByRole('button', { name: 'Обо мне' })).toBeNull();
    const posters = [...container.querySelectorAll<HTMLAnchorElement>('#quick-projects a[href^="#quick-"]')];
    expect(posters.map((a) => a.getAttribute('href'))).toEqual(['#quick-ritm', '#quick-tmdb', '#quick-catch']);
    for (const id of ['quick-ritm', 'quick-tmdb', 'quick-catch']) expect(container.querySelector(`#${id}`)).not.toBeNull();
    const teaser = await screen.findByRole('dialog', { name: 'Псс, тут можно прокатиться!' });
    expect(teaser).toHaveTextContent('поездка на грузовичке');
    act(() => screen.getByRole('button', { name: 'Понятно, смотрю тут' }).click());
    expect(screen.queryByRole('dialog', { name: 'Псс, тут можно прокатиться!' })).toBeNull();
  });

  it('lets a desktop visitor switch back to the ride', () => {
    setViewport(1440, 900);
    localStorage.setItem('vg.view', 'quick');
    const { container } = render(<App />);
    expect(container.querySelector('main[data-quick]')).not.toBeNull();
    act(() => screen.getByRole('button', { name: 'Поездка' }).click());
    expect(container.querySelector('[aria-label="Viktoriya\'s road"]')).not.toBeNull();
  });

  it('scrolls smoothly from a tunnel poster to its project', () => {
    setViewport(390, 844);
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { container } = render(<App />);
    const poster = container.querySelector<HTMLAnchorElement>('a[href="#quick-tmdb"]')!;
    poster.click();
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(scroll.mock.contexts[0]).toBe(container.querySelector('#quick-tmdb'));
  });
});
