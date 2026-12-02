import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { useViewMode } from '../../app/ViewModeProvider';
import { useRide, type Region } from '../../shared/ride/rideStore';
import { scrollToGallery, scrollToStop } from '../../shared/ride/rideControl';
import { ui } from '../../shared/assets/ui';
import css from './Header.module.scss';

const REGIONS: Region[] = ['start', 'projects', 'skills', 'contacts'];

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
  region?: Region | null;
  theme?: 'day' | 'night';
}

/** One calm header for the whole route: name, 4-point route, quick view, RU/EN (spec §6.6). */
export const Header = ({ variant, onNavigate, region: quickRegion = null, theme: quickTheme = 'day' }: Props) => {
  const { t, locale, setLocale } = useLocale();
  const { mode, forced, setMode } = useViewMode();
  const ride = useRide();
  const region = variant === 'dialog' ? 'projects' : variant === 'quick' ? quickRegion : ride.region;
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

  const go = (r: Region) => {
    setMenuOpen(false);
    if (onNavigate) onNavigate(r);
    else if (variant === 'quick') document.getElementById(`quick-${r}`)?.scrollIntoView({ behavior: 'smooth' });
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
              <button type="button" aria-current={r === region ? 'step' : undefined} onClick={() => go(r)}>
                <span className={`${css.dot} ${r === region ? css.current : ''}`} aria-hidden="true" />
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
              {REGIONS.map((r, i) => (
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
