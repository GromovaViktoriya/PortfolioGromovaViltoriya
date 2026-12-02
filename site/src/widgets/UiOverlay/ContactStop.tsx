import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { scrollToStop } from '../../shared/ride/rideControl';
import { contacts } from '../../shared/content/contacts';
import { ui } from '../../shared/assets/ui';
import { SoftButton } from '../../shared/ui/SoftButton';
import { Sticker } from '../../shared/ui/Sticker';
import { StickerHeading } from '../../shared/ui/StickerHeading';
import { Burst } from '../../shared/ui/decor/Burst';
import { StopBlock } from './StopBlock';
import { useFitAboveTruck } from './useFitAboveTruck';
import { emitScene } from '../../shared/ride/sceneBus';
import css from './ContactStop.module.scss';

const i = (n: number) => ({ '--i': n }) as CSSProperties;

const EmailPill = ({ email }: { email: string }) => {
  const { t } = useLocale();
  const address = useRef<HTMLAnchorElement>(null);
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');

  useEffect(() => {
    if (state !== 'copied') return;
    const id = window.setTimeout(() => setState('idle'), 2000);
    return () => window.clearTimeout(id);
  }, [state]);

  const selectAddress = () => {
    const sel = window.getSelection();
    if (!sel || !address.current) return;
    const range = document.createRange();
    range.selectNodeContents(address.current);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error('no clipboard');
      await navigator.clipboard.writeText(email);
      setState('copied');
    } catch {
      selectAddress();
      setState('manual');
    }
  };

  return (
    <>
      <div className={css.email}>
        <a ref={address} href={`mailto:${email}`}>{email}</a>
        <i aria-hidden="true" />
        <button type="button" onClick={copy}>{state === 'copied' ? t.contact.copied : t.contact.copy}</button>
      </div>
      <p className={css.status} aria-live="polite">
        {state === 'copied' ? t.contact.copied : state === 'manual' ? t.contact.copyManual : ''}
      </p>
    </>
  );
};

const ContactContent = ({ embedded }: { embedded: boolean }) => {
  const { t } = useLocale();
  const host = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLSpanElement>(null);
  const k = useFitAboveTruck(host, 'contact');
  const socials = [
    { label: 'Telegram ↗', href: contacts.telegram },
    { label: 'LinkedIn ↗', href: contacts.linkedin },
    { label: 'GitHub ↗', href: contacts.github },
  ];
  return (
    <div
      ref={host}
      className={`${css.ct} ${embedded ? css.embedded : ''}`}
      style={{ transform: !embedded && k < 1 ? `scale(${k})` : undefined }}
      data-ui-block=""
      data-theme="night"
    >
      <div className={css.titleWrap} data-appear="" style={i(0)}>
        <StickerHeading text={t.contact.title} accentLast faceRef={face} />
        <Sticker src={ui.sticker.starCream} width={40} className={css.starCream} style={{ right: -46, top: -14 }} />
        <Sticker src={ui.sticker.starLavender} width={24} className={css.starLavender} style={{ left: -24, bottom: 4 }} />
        {/* twinkling stars in the night sky (the owner's rayed star): a big one to the right of the title, a smaller one above it */}
        <img src="/assets/ui/stars/glint-gold.webp" alt="" aria-hidden="true" draggable={false} className={`${css.twinkleStar} ${css.starBig}`} style={{ width: 96, right: -190, top: 4 }} />
        <img src="/assets/ui/stars/glint-gold.webp" alt="" aria-hidden="true" draggable={false} className={`${css.twinkleStar} ${css.starTop}`} style={{ width: 56, left: '40%', top: -84, animationDuration: '2.6s', animationDelay: '-1.1s' }} />
        <Burst anchor={face} corner="tl" dx={-4} dy={33} angle={-155} color="#f9ebd9" className={css.titleBurst} />
      </div>
      <p className={css.intro} data-appear="" style={i(1)}>{t.contact.intro}</p>
      {contacts.email && (
        <div data-appear="" style={i(2)}>
          <EmailPill email={contacts.email} />
        </div>
      )}
      <div className={css.social} data-appear="" style={i(3)}>
        {socials.map((s) => (
          <SoftButton key={s.label} variant="light" href={s.href} external className={css.socialButton}>{s.label}</SoftButton>
        ))}
      </div>
      <button type="button" className={css.home} data-appear="" style={i(4)} onClick={() => (embedded ? window.scrollTo({ top: 0, behavior: 'smooth' }) : scrollToStop('hero'))}>
        {t.contact.backToStart}
      </button>
    </div>
  );
};

/** The parked truck in the finale is a button: a double flash of the headlights over the night city (easter egg). */
const FlashButton = () => {
  const { t } = useLocale();
  // data-truck: lies right over the truck, so a drag may start here too (truckDrag.ts)
  return <button type="button" className={css.flash} data-truck="" aria-label={t.contact.flashLights} onClick={() => emitScene({ type: 'flash' })} />;
};

/** Night contact stop (mockup-7-contact.jpg). `embedded` = Quick view. */
export const ContactStop = ({ embedded = false }: { embedded?: boolean }) =>
  embedded ? (
    <ContactContent embedded />
  ) : (
    <StopBlock stop="contact">
      <ContactContent embedded={false} />
      <FlashButton />
    </StopBlock>
  );
