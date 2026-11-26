import { act, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../shared/i18n/LocaleProvider';
import { rideStore } from '../../shared/ride/rideStore';
import { HeroStop } from './HeroStop';

const renderHero = (props: { hidden?: boolean; onAbout?: () => void } = {}) =>
  render(
    <LocaleProvider>
      <HeroStop onAbout={props.onAbout ?? (() => {})} hidden={props.hidden ?? false} aboutButtonRef={createRef()} />
    </LocaleProvider>,
  );

describe('HeroStop', () => {
  beforeEach(() => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU');
    act(() => rideStore.publish(420, 'hero'));
  });

  it('shows the greeting while the truck stands at the hero stop', () => {
    const { container } = renderHero();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Привет, я Виктория.');
    expect(container.querySelector('[data-stop="hero"]')).toHaveAttribute('data-active');
  });

  it('is inert once the truck drives away', () => {
    const { container } = renderHero();
    act(() => rideStore.publish(900, null));
    const block = container.querySelector('[data-stop="hero"]')!;
    expect(block).toHaveAttribute('inert');
    expect(block).not.toHaveAttribute('data-active');
  });

  it('opens About from its button', () => {
    const onAbout = vi.fn();
    renderHero({ onAbout });
    screen.getByRole('button', { name: 'Обо мне' }).click();
    expect(onAbout).toHaveBeenCalledOnce();
  });

  it('steps aside (inert) while About is open', () => {
    const { container } = renderHero({ hidden: true });
    expect(container.querySelector('[data-stop="hero"]')).toHaveAttribute('inert');
  });
});
