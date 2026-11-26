import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../shared/i18n/LocaleProvider';
import { GalleryPosters } from './GalleryPosters';

describe('GalleryPosters', () => {
  it('renders the three posters as buttons and opens the clicked one', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    const onOpen = vi.fn();
    render(<LocaleProvider><GalleryPosters onOpen={onOpen} innerRef={createRef()} /></LocaleProvider>);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Ritm: открыть презентацию проекта',
      'TMDB: открыть презентацию проекта',
      'Catch the Google: открыть презентацию проекта',
    ]);
    buttons[1].click();
    expect(onOpen).toHaveBeenCalledWith(1, buttons[1]);
  });
});
