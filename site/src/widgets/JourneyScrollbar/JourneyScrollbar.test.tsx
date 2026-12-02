import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LocaleProvider } from '../../shared/i18n/LocaleProvider';
import { PageScrollbar } from './JourneyScrollbar';

describe('PageScrollbar', () => {
  it('shows the fist cursor for as long as its truck is held with the mouse (not for a finger)', () => {
    const { container } = render(
      <LocaleProvider>
        <PageScrollbar theme="day" />
      </LocaleProvider>,
    );
    const input = container.querySelector('input[type="range"]')!;
    const root = document.documentElement;
    fireEvent.pointerDown(input, { pointerType: 'mouse' });
    expect(root).toHaveAttribute('data-scroll-drag');
    fireEvent.pointerUp(window);
    expect(root).not.toHaveAttribute('data-scroll-drag');
    fireEvent.pointerDown(input, { pointerType: 'touch' });
    expect(root).not.toHaveAttribute('data-scroll-drag');
  });
});
