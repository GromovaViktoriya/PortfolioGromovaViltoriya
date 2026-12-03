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
    // the header's route, in page order: About has its own point, «Проекты» leads to the tunnel with the posters
    const points = ['quick-start', 'quick-about', 'quick-projects', 'quick-skills', 'quick-contacts'].map((id) => container.querySelector(`#${id}`));
    points.forEach((p, i) => i && expect(points[i - 1]!.compareDocumentPosition(p!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy());
    expect(container.querySelector('#quick-projects a[href="#quick-ritm"]')).not.toBeNull();
    const menu = [...container.querySelectorAll('header nav')].at(-1)!;
    expect([...menu.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Начало', 'Обо мне', 'Проекты', 'Навыки', 'Контакты']);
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
    // the hero has no About button there (the route's «Обо мне» point is in the header's menu)
    expect([...container.querySelectorAll('#quick-start button')].some((b) => b.textContent === 'Обо мне')).toBe(false);
    const posters = [...container.querySelectorAll<HTMLAnchorElement>('#quick-projects a[href^="#quick-"]')];
    expect(posters.map((a) => a.getAttribute('href'))).toEqual(['#quick-ritm', '#quick-tmdb', '#quick-catch']);
    for (const id of ['quick-ritm', 'quick-tmdb', 'quick-catch']) expect(container.querySelector(`#${id}`)).not.toBeNull();
    const teaser = await screen.findByRole('dialog', { name: 'Псс, тут можно прокатиться!' });
    expect(teaser).toHaveTextContent('поездка на грузовичке');
    act(() => screen.getByRole('button', { name: 'Понятно, смотрю тут' }).click());
    expect(screen.queryByRole('dialog', { name: 'Псс, тут можно прокатиться!' })).toBeNull();
  });

  it('on a wide screen the route keeps four points: «Проекты» leads to About and the tunnel, sharing one screen', () => {
    setViewport(1440, 900);
    localStorage.setItem('vg.view', 'quick');
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { container } = render(<App />);
    const route = container.querySelector('header nav')!;
    const buttons = [...route.querySelectorAll('button')];
    expect(buttons.map((b) => b.textContent)).toEqual(['Начало', 'Проекты', 'Навыки', 'Контакты']);
    act(() => buttons[1].click());
    expect(scroll.mock.contexts.at(-1)).toBe(container.querySelector('#quick-about'));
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
