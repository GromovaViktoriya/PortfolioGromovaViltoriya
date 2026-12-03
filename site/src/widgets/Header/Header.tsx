import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { useViewMode } from '../../app/ViewModeProvider';
import { useRide, type Region } from '../../shared/ride/rideStore';
import { scrollToGallery, scrollToStop } from '../../shared/ride/rideControl';
import { ui } from '../../shared/assets/ui';
import css from './Header.module.scss';

const REGIONS: Region[] = ['start', 'projects', 'skills', 'contacts'];

/**
 * A point of the header's route: the ride's four chapters, and in the quick view's burger menu (phones and tablets)
 * About too: there the card is a block of its own above the tunnel. On wide screens About and the tunnel share one
 * screen, so the route keeps four points and «Проекты» leads to that screen.
 */
export type NavPoint = Region | 'about';
export const QUICK_POINTS: NavPoint[] = ['start', 'about', 'projects', 'skills', 'contacts'];

/** Drive the ride to a header chapter. */
export const driveTo = (r: Region) => {
  if (r === 'projects') scrollToGallery();
  else scrollToStop(r === 'start' ? 'hero' : r === 'skills' ? 'skills' : 'contact');
};

interface Props {
  variant: 'ride' | 'dialog' | 'quick';
  /** dialog variant: the dialog closes itself first, then navigates */
  onNavigate?: (region: Region) => void;
  /** quick variant: the chapter in view and its sky (Quick view tracks them itself) */
  region?: NavPoint | null;
  theme?: 'day' | 'night';
}

/** One calm header for the whole route: name, 4-point route, quick view, RU/EN (spec §6.6). */
export const Header = ({ variant, onNavigate, region: quickRegion = null, theme: quickTheme = 'day' }: Props) => {
  const { t, locale, setLocale } = useLocale();
  const { mode, forced, setMode } = useViewMode();
  const ride = useRide();
  const region: NavPoint | null = variant === 'dialog' ? 'projects' : variant === 'quick' ? quickRegion : ride.region;
  const menuPoints = variant === 'quick' ? QUICK_POINTS : REGIONS;
  // the wide route has no About point: the card is part of the projects' screen there
  const routeRegion = region === 'about' ? 'projects' : region;
  const theme = variant === 'ride' ? ride.theme : variant === 'quick' ? quickTheme : 'day';

  // phones and tablets: the route lives in a burger menu (a card under the header)
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const burger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    menu.current?.querySelector<HTMLButtonElement>('[aria-current]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      burger.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !burger.current?.contains(t)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [menuOpen]);

  const go = (r: NavPoint, from: 'route' | 'menu' = 'menu') => {
    setMenuOpen(false);
    if (variant === 'quick') document.getElementById(from === 'route' && r === 'projects' ? 'quick-about' : `quick-${r}`)?.scrollIntoView({ behavior: 'smooth' });
    else if (r === 'about') return; // only the quick view has About on its route
    else if (onNavigate) onNavigate(r);
    else driveTo(r);
  };

  return (
    <header className={`${css.header} ${variant === "ride" ? "" : css.inFlow}`} data-theme={theme}>
      <button type="button" className={css.brand} onClick={() => go('start')}>
        <img className={css.logo} src={theme === 'night' ? ui.brand.catLight : ui.brand.catDark} alt="" width={38} height={38} />
        <span>
          <strong>{t.header.name}</strong>
          <small>{t.header.role}</small>
        </span>
      </button>

      <nav className={css.route} aria-label={t.header.navLabel}>
        <ol>
          {REGIONS.map((r) => (
            <li key={r}>
              <button type="button" aria-current={r === routeRegion ? 'step' : undefined} onClick={() => go(r, 'route')}>
                <span className={`${css.dot} ${r === routeRegion ? css.current : ''}`} aria-hidden="true" />
                <span>{t.header.nav[r]}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className={css.actions}>
        {!forced && variant !== 'dialog' && (
          <button type="button" className={css.quick} onClick={() => setMode(mode === 'ride' ? 'quick' : 'ride')}>
            {mode === 'ride' ? t.header.quickView : t.header.rideView}
          </button>
        )}
        <div className={css.locale} role="group" aria-label={t.header.langLabel}>
          <button type="button" aria-pressed={locale === 'ru'} onClick={() => setLocale('ru')}>RU</button>
          <span aria-hidden="true">/</span>
          <button type="button" aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>EN</button>
        </div>
        {variant !== 'dialog' && (
          <button
            ref={burger}
            type="button"
            className={css.burger}
            aria-label={t.header.menu}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span aria-hidden="true" />
          </button>
        )}
      </div>

      {variant !== 'dialog' && menuOpen && <div className={css.scrim} aria-hidden="true" />}
      {variant !== 'dialog' && (
        <div ref={menu} id={menuId} className={css.menu} hidden={!menuOpen}>
          <nav aria-label={t.header.navLabel}>
            <ol>
              {menuPoints.map((r, i) => (
                <li key={r} style={{ '--i': i } as CSSProperties}>
                  <button type="button" aria-current={r === region ? 'step' : undefined} onClick={() => go(r)}>
                    <span className={`${css.dot} ${r === region ? css.current : ''}`} aria-hidden="true" />
                    <span>{t.header.nav[r]}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      )}
    </header>
  );
};
