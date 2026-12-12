import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { lockRide, unlockRide } from '../../shared/ride/rideControl';
import { projects, type Project } from '../../shared/content/projects';
import { ui } from '../../shared/assets/ui';
import { PaperTitle } from '../../shared/ui/PaperTitle';
import { SoftButton } from '../../shared/ui/SoftButton';
import { CloseButton } from '../../shared/ui/CloseButton';
import { Sticker } from '../../shared/ui/Sticker';
import { Burst } from '../../shared/ui/decor/Burst';
import { SlashBars } from '../../shared/ui/decor/SlashBars';
import { Header, driveTo } from '../Header/Header';
import { DeviceMock } from './DeviceMock';
import { schedulePreload } from './preload';
import css from './ProjectPresentation.module.scss';

// the project scenes' pictures load in the background once the ride's first screen is in (preload.ts)
if (typeof window !== 'undefined') schedulePreload();

/** Layout metrics: the scene is drawn at 1440×900 (mockup-kit2.html) and scaled; narrow screens get one column. */
const useLayout = (embedded: boolean) => {
  const read = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const narrow = vw < (embedded ? 1200 : 960);
    // the whole 1440×900 frame fits the window (1024×768 → 0.71, 1366×650 → 0.72, so the pager stays in view);
    // 0.66 is the floor at the 960px switch to one column
    const k = embedded ? Math.min(1, vw / 1440) : Math.min(1.15, Math.max(0.66, Math.min(vw / 1440, vh / 900)));
    // narrow: the media box (with Catch's coin reaching ~690px) fits inside the side margins
    const mk = Math.min(1, (vw - 48) / 700);
    return { narrow, k, mk };
  };
  const [m, setM] = useState(read);
  useEffect(() => {
    const on = () => setM(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [embedded]);
  return m;
};

const Body = ({ project, embedded }: { project: Project; embedded: boolean }) => {
  const { t } = useLocale();
  const firstLine = useRef<HTMLSpanElement>(null);
  const [caseOpen, setCaseOpen] = useState(false);
  const caseButton = useRef<HTMLSpanElement>(null);
  const caseCard = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!caseOpen) return;
    const card = caseCard.current;
    // the whole card in view, its head clear of Quick view's sticky header (scroll-margin-top)
    card?.scrollIntoView?.({ block: 'nearest' });
    card?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }, [caseOpen]);
  const closeCase = () => {
    setCaseOpen(false);
    caseButton.current?.querySelector<HTMLButtonElement>('button')?.focus();
  };
  const long = project.titleLines.length > 1;
  const text = t.projects[project.id];
  const hasCoin = project.extras.some((e) => e.coin);

  return (
    <>
      <div className={css.media}>
        {project.devices.map((d, i) => <DeviceMock key={i} device={d} />)}
        {project.extras.map((e, i) => (
          <Sticker
            key={i}
            src={e.src}
            width={e.w}
            className={e.edge ? css.edgeDecor : undefined}
            // the 1440 frame is centred and scaled by --k; the media box starts 70px into it: stay 12px inside the window
            style={{ left: e.edge ? `max(${e.l}px, calc((12px - 50vw) / var(--k) + 650px))` : e.l, top: e.t, zIndex: 4, ...(e.edge ? { '--l': `${e.l}px` } : {}) } as CSSProperties}
          />
        ))}
        {hasCoin && <i className={css.coinShadow} aria-hidden="true" />}
        {project.coinBars && (
          <svg className={css.coinBars} aria-hidden="true">
            {project.coinBars.map(([x, y, a], i) => (
              <rect key={i} x={-3.5} y={-9.5} width={7} height={19} rx={1.5} transform={`translate(${x} ${y}) rotate(${a})`} fill="#fff7eb" stroke="#251d36" strokeWidth={3} />
            ))}
          </svg>
        )}
      </div>

      <div className={css.copy}>
        <PaperTitle
          as="h2"
          className={`${css.title} ${long ? css.long : ''}`}
          lines={project.titleLines}
          accent
          id={embedded ? undefined : 'project-title'}
          lineRef={(i) => (i === 0 ? firstLine : undefined)}
        />
        {long ? (
          <SlashBars anchor={firstLine} from="tr" bars={[[14, -4, 32, 10, 24], [33, 8, 32, 10, 44]]} />
        ) : (
          <Burst anchor={firstLine} corner="tr" dx={24} dy={4} angle={-40} />
        )}
        {/* scaled-down frames bring the copy under the fixed close cross: the stars step left as --k drops */}
        <Sticker src={ui.sticker.starGoldLarge} width={46} className={css.titleStar} style={{ right: `calc(${long ? 60 : 90}px + max(0px, (1 - var(--k)) * 220px))`, top: -26 }} />
        <Sticker src={ui.sticker.starGoldSmall} width={24} className={css.titleStarSmall} style={{ right: `calc(${long ? 30 : 60}px + max(0px, (1 - var(--k)) * 220px))`, top: 26 }} />
        <p className={css.sub}>{text.sub}</p>
        <p className={css.desc}>{text.desc}</p>
        <ul className={css.tags}>
          {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
        </ul>
        <div className={css.actions}>
          <SoftButton variant="dark" href={project.primary.href} external>{t.projects.actions[project.primary.kind]}</SoftButton>
          {project.github && <SoftButton variant="light" href={project.github} external>{t.projects.actions.github}</SoftButton>}
          {project.about && (
            <span ref={caseButton} className={css.caseAnchor}>
              <SoftButton variant="light" onClick={() => setCaseOpen((o) => !o)} expanded={caseOpen}>{t.projects.actions.aboutProject}</SoftButton>
            </span>
          )}
        </div>
        {caseOpen && (
          // the full story opens over the copy column; it scrolls inside, Escape closes just this panel
          <div
            ref={caseCard}
            className={css.casePanel}
            role="dialog"
            // focusable: a click on its text keeps focus here, so Escape closes the panel and the arrow keys scroll it
            tabIndex={-1}
            aria-labelledby={`case-${project.id}`}
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return;
              e.preventDefault();
              e.stopPropagation();
              closeCase();
            }}
          >
            <div className={css.caseHead}>
              <h3 id={`case-${project.id}`}>{t.projects.actions.aboutProject}: {project.titleLines.join(' ')}</h3>
              <CloseButton label={t.projects.caseClose} onClick={closeCase} className={css.caseClose} />
            </div>
            {/* the head stays put; only the story scrolls (focusable, so the keyboard scrolls it too) */}
            <div className={css.caseBody} tabIndex={0} aria-label={t.projects.caseBody}>
              {text.about.map((section) => (
                <section key={section.title} className={css.caseSection}>
                  <h4>{section.title}</h4>
                  {section.paras.map((para) => <p key={para}>{para}</p>)}
                  {section.list.length > 0 && (
                    <ul>{section.list.map((item) => <li key={item}>{item}</li>)}</ul>
                  )}
                </section>
              ))}
            </div>
          </div>
        )}
      </div>
      {!embedded && <img className={css.decor} src={project.decor} alt="" aria-hidden="true" />}
    </>
  );
};

/** What a project's media box really covers (world px): its devices, its stickers, the coin's motion lines. */
const mediaSpan = (p: (typeof projects)[number]): [left: number, right: number] => {
  const xs = [
    // a tilted device reaches further out: about its height × sin(tilt) / 2 each side (devices are about twice as tall as wide)
    ...p.devices.flatMap((d) => {
      const out = d.r ? d.w * Math.sin((Math.abs(d.r) * Math.PI) / 180) : 0;
      return [d.l - out, d.l + d.w + out];
    }),
    ...p.extras.flatMap((e) => [e.l, e.l + e.w]),
    ...(p.coinBars ?? []).flatMap(([x]) => [x, x + 14]),
  ];
  return [Math.min(...xs), Math.max(...xs)];
};

/** One column: the media scaled to its own width (not the box's) and centred in the column, 16px clear of each edge. */
const NARROW_PAD = 16;
const narrowFit = (p: (typeof projects)[number]) => {
  const [l, r] = mediaSpan(p);
  const room = window.innerWidth - 2 * NARROW_PAD;
  const mk = Math.min(1, room / (r - l));
  // stickers drawn above the box (Catch's runners and flag) would touch the buttons over it: clear them, plus a gap
  const top = Math.min(0, ...p.devices.map((d) => d.t), ...p.extras.map((e) => e.t));
  // the box's own x = 0 is the world origin: move it so that `l` lands where the centred content starts
  return { mk, mx: (room - (r - l) * mk) / (2 * mk) - l, my: top < 0 ? -top + 20 / mk : 0 };
};

const Scene = ({ index, embedded, children }: { index: number; embedded: boolean; children?: ReactNode }) => {
  const { narrow, k, mk } = useLayout(embedded);
  const fit = narrow ? narrowFit(projects[index]) : null;
  const vars = { '--k': k, '--mk': fit ? fit.mk : mk, ...(fit ? { '--mx': `${fit.mx.toFixed(1)}px`, '--my': `${fit.my.toFixed(1)}px` } : {}) } as CSSProperties;
  return (
    <div className={`${css.scene} ${narrow ? css.narrow : ''} ${embedded ? css.embedded : ''}`} style={vars}>
      <div className={css.backdrop} aria-hidden="true">
        <img className={css.sun} src={ui.projects.scene.sun} alt="" />
        <img className={css.cloud1} src={ui.projects.scene.cloud1} alt="" />
        <img className={css.cloud2} src={ui.projects.scene.cloud2} alt="" />
        <img className={css.cloud3} src={ui.projects.scene.cloud3} alt="" />
        <img className={css.mountains} src={ui.projects.scene.mountains} alt="" />
        <img className={css.foreground} src={ui.projects.scene.foreground} alt="" />
      </div>
      <div className={css.stageWrap}>
        <div className={css.stage}>
          <div className={css.body} key={index}>
            <Body project={projects[index]} embedded={embedded} />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
};

interface Props {
  index: number | null;
  onChange: (i: number) => void;
  onClose: () => void;
  /** the poster that opened it; not needed when embedded */
  returnFocusTo?: RefObject<HTMLElement | null>;
  embedded?: boolean;
}

/** A project's fullscreen presentation, opened from its poster (spec §6.8); `embedded` for Quick view. */
/** The pager's arrow: a bold ink arrow with round ends, pointing the way it pages. */
const Arrow = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M4.5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ProjectPresentation = ({ index, onChange, onClose, returnFocusTo, embedded = false }: Props) => {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const afterClose = useRef<(() => void) | null>(null);
  const open = index !== null;
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  /** Fade the presentation out (240 ms, instant with reduced motion), then close. */
  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    closeTimer.current = window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, reduced ? 0 : 240);
  };

  useEffect(() => {
    const d = dialog.current;
    if (embedded || !open || !d) return;
    if (!d.open) d.showModal();
    lockRide();
    return () => {
      d.close();
      unlockRide();
      // header navigation drives the ride elsewhere: the poster may go inert, so don't focus it then
      if (!afterClose.current) returnFocusTo?.current?.focus();
      afterClose.current?.();
      afterClose.current = null;
    };
  }, [open, embedded, returnFocusTo]);

  if (embedded) {
    return index === null ? null : (
      <section id={`quick-${projects[index].id}`} className={css.embeddedSection}>
        <Scene index={index} embedded />
      </section>
    );
  }

  return (
    <dialog
      ref={dialog}
      className={css.dialog}
      aria-labelledby="project-title"
      data-closing={closing ? '' : undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
    >
      {index !== null && (
        <Scene index={index} embedded={false}>
          <nav className={css.pager} aria-label={t.projects.pager}>
            <button type="button" className={css.back} aria-label={t.projects.prev} disabled={index === 0} onClick={() => onChange(index - 1)}><Arrow back /></button>
            <span className={css.dots} aria-hidden="true">
              {projects.map((p, i) => <i key={p.id} className={i === index ? css.on : ''} />)}
            </span>
            <span className={css.srOnly}>{t.projects.dot.replace('{n}', String(index + 1))}</span>
            <button type="button" aria-label={t.projects.next} disabled={index === projects.length - 1} onClick={() => onChange(index + 1)}><Arrow /></button>
          </nav>
        </Scene>
      )}
      {index !== null && (
        <>
          <div className={css.header}>
            <Header
              variant="dialog"
              onNavigate={(r) => {
                afterClose.current = () => driveTo(r);
                requestClose();
              }}
            />
          </div>
          <CloseButton label={t.projects.close} onClick={requestClose} className={css.close} />
        </>
      )}
    </dialog>
  );
};
