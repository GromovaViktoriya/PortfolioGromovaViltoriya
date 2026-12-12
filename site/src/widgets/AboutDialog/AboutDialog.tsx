import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { lockRide, scrollToGallery, unlockRide } from '../../shared/ride/rideControl';
import { Bubble } from '../../shared/ui/Bubble';
import { SoftButton } from '../../shared/ui/SoftButton';
import { CloseButton } from '../../shared/ui/CloseButton';
import { Sticker } from '../../shared/ui/Sticker';
import { Burst } from '../../shared/ui/decor/Burst';
import { ui } from '../../shared/assets/ui';
import { assetUrl, layout } from '../../world/layout';
import { stageGeometry, truckScreenBox, viewportW, worldRectToScreen } from '../RoadStage/geometry';
import { placeAboutCard } from './placeAboutCard';
import css from './AboutDialog.module.scss';

const TREE = layout.layers.find((l) => l.id === 'apple-tree')!;
const HERO_X = 420;
/** The canopy's right edge as a fraction of the tree image width (apple-tree.webp, at the photo's height). */
const CANOPY_RIGHT = 0.96;
/** About opens in 200 ms and closes in 160 ms (AboutDialog.module.scss). */
const CLOSE_MS = 160;

const CHIP_ICONS = [
  <svg key="arch" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 1.5l6.5 3.7v7.6L9 16.5l-6.5-3.7V5.2z" fill="#c5aaeb" stroke="#251d36" strokeWidth="1.5" strokeLinejoin="round" /><path d="M2.5 5.2L9 9l6.5-3.8M9 9v7.5" fill="none" stroke="#251d36" strokeWidth="1.5" /></svg>,
  <svg key="ui" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 2C4.6 2 1.5 5 1.5 8.8 1.5 12.5 4.4 16 8 16c1.5 0 1.6-1.3.9-2.2-.7-1 .1-2.1 1.3-2.1h2.5c2.3 0 3.8-1.6 3.8-3.6C16.5 4.7 13.3 2 9 2z" fill="#fff0da" stroke="#251d36" strokeWidth="1.5" /><circle cx="5.5" cy="8" r="1.4" fill="#c5aaeb" /><circle cx="8.5" cy="5" r="1.4" fill="#f47461" /><circle cx="12.3" cy="6.4" r="1.4" fill="#f9d77b" /></svg>,
  <svg key="code" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="#251d36" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4.5L1.8 9 6 13.5M12 4.5L16.2 9 12 13.5M10.3 3L7.7 15" /></svg>,
];

const treeBox = () => {
  const vw = viewportW();
  const vh = window.innerHeight;
  const g = stageGeometry(HERO_X, vw, vh);
  return worldRectToScreen(TREE, g.cameraX, g.s, vh);
};

interface CardProps {
  onViewProjects: () => void;
  /** dialog only: the close cross */
  onClose?: () => void;
  cardRef?: RefObject<HTMLDivElement | null>;
  /** dialog only: centre x, top and scale from placeAboutCard */
  place?: { left: number; top: number; scale: number } | null;
  /** Quick view: in document flow */
  inline?: boolean;
}

/** The About card itself (mockup-2-about.jpg), used by the dialog and inline in Quick view. */
export const AboutCard = ({ onViewProjects, onClose, cardRef, place, inline = false }: CardProps) => {
  const { t } = useLocale();
  const polaroid = useRef<HTMLElement>(null);
  const accent = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <div ref={cardRef} className={`${css.card} ${inline ? css.inline : ''}`} style={place ? { left: place.left, top: place.top, transform: `translateX(-50%) scale(${place.scale})` } : undefined} data-ui-block="">
      <div className={css.backing}>
        <div className={css.paper}>
          {onClose && <CloseButton label={t.about.close} onClick={onClose} className={css.close} />}
          <figure ref={polaroid} className={css.polaroid}>
            <img className={css.tape} src={ui.about.tape} alt="" aria-hidden="true" />
            <img className={css.photo} src={ui.about.portrait} alt={t.about.photoAlt} width={520} height={530} decoding="async" />
            <figcaption>{t.about.caption}</figcaption>
            <Sticker src={ui.sticker.heartPink} width={58} className={css.heart} />
          </figure>
          <Burst anchor={polaroid} corner="tl" dx={1} dy={19} angle={-140} />
          <div className={css.copy}>
            <h2 id={inline ? undefined : 'about-title'} className={css.title}>
              {t.about.title}
              <span ref={accent} className={css.accent}>.</span>
            </h2>
            <Burst anchor={accent} corner="tr" dx={4} dy={42} angle={-40} />
            <Bubble shape="round">{t.about.role}</Bubble>
            <p>{t.about.text}</p>
            <ul className={css.chips}>
              {t.about.chips.map((c, i) => (
                <li key={c}>{CHIP_ICONS[i]}{c}</li>
              ))}
            </ul>
            <div className={css.actions}>
              <span ref={button} className={css.buttonAnchor}>
                <SoftButton variant="dark" onClick={onViewProjects}>{t.about.viewProjects}</SoftButton>
              </span>
              <Burst anchor={button} corner="tr" dx={6} dy={7} angle={-36} />
            </div>
          </div>
          <Sticker src={ui.sticker.starGoldLarge} width={46} className={css.starLarge} />
          <Sticker src={ui.sticker.starGoldSmall} width={24} className={css.starSmall} />
        </div>
      </div>
    </div>
  );
};

interface Props { open: boolean; onClose: () => void; returnFocusTo: RefObject<HTMLElement | null> }

/** «Обо мне»: the card takes the hero block's place over the scene, no dimming (spec §6.7). */
export const AboutDialog = ({ open, onClose, returnFocusTo }: Props) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const afterClose = useRef<(() => void) | null>(null);
  const [tree, setTree] = useState(treeBox);
  const [place, setPlace] = useState<{ left: number; top: number; scale: number } | null>(null);
  /** narrow screens: how far the tree in front of the card moves left so it never covers the photo */
  const [treeShift, setTreeShift] = useState(0);
  /** the tree reaches over the card: only then is it drawn in front (a wide screen leaves it clear) */
  const [treeCovers, setTreeCovers] = useState(true);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  /** Fade the card out, then close (instant with reduced motion). */
  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    closeTimer.current = window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, reduced ? 0 : CLOSE_MS);
  };

  useLayoutEffect(() => {
    if (!open) return;
    const photo = card.current?.querySelector('figure')?.getBoundingClientRect();
    if (!photo || photo.width === 0) return; // not laid out yet
    const canopyRight = tree.left + CANOPY_RIGHT * tree.width;
    setTreeCovers(canopyRight > (card.current?.getBoundingClientRect().left ?? -Infinity));
    setTreeShift(Math.max(0, Math.round(canopyRight - photo.left + 12)));
  }, [open, place, tree]);

  // the same tree is painted in the world behind the card: hide it while the front one is drawn. The front one is a
  // single still image, the world's sways branch by branch: both at once show the branches twice
  useEffect(() => {
    if (!open || !treeCovers) return;
    const world = document.querySelector<HTMLElement>('[data-id="apple-tree"]');
    if (world) world.style.visibility = 'hidden';
    return () => {
      if (world) world.style.visibility = '';
    };
  }, [open, treeCovers]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open) {
      if (!d.open) d.showModal();
      lockRide();
      return () => {
        d.close();
        unlockRide();
        returnFocusTo.current?.focus();
        afterClose.current?.();
        afterClose.current = null;
      };
    }
  }, [open, returnFocusTo]);

  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      setTree(treeBox());
      const h = card.current?.offsetHeight ?? 0;
      const vw = viewportW();
      const vh = window.innerHeight;
      setPlace(placeAboutCard({ vw, vh, h, truckTop: truckScreenBox(HERO_X, vw, vh).top }));
    };
    fit();
    // the dialog is shown by an effect that runs after this one: measure again once it is open
    const raf = requestAnimationFrame(fit);
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    if (card.current) ro?.observe(card.current);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
      ro?.disconnect();
    };
  }, [open]);

  const viewProjects = () => {
    afterClose.current = scrollToGallery;
    requestClose();
  };

  return (
    <dialog
      ref={dialog}
      className={css.dialog}
      aria-labelledby="about-title"
      data-closing={closing ? '' : undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
    >
      {open && (
        <>
          <AboutCard cardRef={card} place={place} onClose={requestClose} onViewProjects={viewProjects} />
          <img
            data-about-tree=""
            className={css.tree}
            src={assetUrl(TREE.file2x ?? TREE.file)}
            alt=""
            aria-hidden="true"
            style={{ left: `${tree.left - treeShift}px`, top: `${tree.top}px`, width: `${tree.width}px`, height: `${tree.height}px`, display: treeCovers ? undefined : 'none' }}
          />
        </>
      )}
    </dialog>
  );
};
