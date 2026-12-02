import { useEffect, useId, useState } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { whenPageReady } from '../../shared/lib/pageReady';
import { layout } from '../../world/layout';
import css from './RideTeaser.module.scss';

const KEY = 'vg.rideTeaser';
/** a beat after the page shows, so it reads as a hello rather than a blocker */
const DELAY_MS = 700;

const dismissed = () => {
  try {
    return window.sessionStorage.getItem(KEY) === 'seen';
  } catch {
    return false;
  }
};
const remember = () => {
  try {
    window.sessionStorage.setItem(KEY, 'seen');
  } catch {
    /* shows again next time */
  }
};

const cat = layout.truck.cat['turn-front'] ?? layout.truck.cat.idle;

/**
 * Quick view whenever the ride is out of reach (a phone, a tablet, a narrow or low window): a sticker-like card
 * slides up from the bottom with the cat peeking over its edge — on a wide monitor the site is a ride across Almaty.
 * Non-modal (the page stays usable), once per session; Escape or the button puts it away.
 */
export const RideTeaser = () => {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (dismissed()) return;
    let timer = 0;
    const cancel = whenPageReady(() => { timer = window.setTimeout(() => setOpen(true), DELAY_MS); });
    return () => { cancel(); window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => {
    remember();
    setOpen(false);
  };

  if (!open) return null;
  return (
    <div className={css.teaser} role="dialog" aria-modal="false" aria-labelledby={titleId}>
      <img className={css.cat} src={`/assets/${cat.file2x ?? cat.file}`} alt="" width={Math.round(cat.w)} height={Math.round(cat.h)} />
      <div className={css.card}>
        <p id={titleId} className={css.title}>{t.quick.teaser.title}</p>
        <p className={css.text}>{t.quick.teaser.text}</p>
        <button type="button" className={css.ok} onClick={close}>{t.quick.teaser.ok}</button>
      </div>
    </div>
  );
};
