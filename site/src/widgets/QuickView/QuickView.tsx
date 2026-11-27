import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Region } from '../../shared/ride/rideStore';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { useViewMode } from '../../app/ViewModeProvider';
import { projects } from '../../shared/content/projects';
import { ui } from '../../shared/assets/ui';
import { Header } from '../Header/Header';
import { HeroContent } from '../UiOverlay/HeroStop';
import { AboutCard } from '../AboutDialog/AboutDialog';
import { ProjectPresentation } from '../ProjectPresentation/ProjectPresentation';
import { SkillsStop } from '../UiOverlay/SkillsStop';
import { ContactStop } from '../UiOverlay/ContactStop';
import { STRIP_VERSION, STRIP_WIDTH, overlayStyle, posterBoxes, signBox, stripFont, stripHeight } from './strips';
import css from './QuickView.module.scss';

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
const noop = () => {};

const REGIONS: Region[] = ['start', 'projects', 'skills', 'contacts'];

/**
 * The chapter under the header's bottom edge drives its route dots; the header turns to night the moment its
 * bottom edge meets the night sky of the contacts chapter.
 */
const useQuickRegion = (): Region => {
  const [region, setRegion] = useState<Region>('start');
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const bar = document.querySelector('[data-quick] header');
      const line = Math.max(1, bar?.getBoundingClientRect().bottom ?? 0);
      let current: Region = 'start';
      for (const r of REGIONS) {
        const el = document.getElementById(`quick-${r}`);
        if (el && el.getBoundingClientRect().top <= line) current = r;
      }
      setRegion(current);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return region;
};

/**
 * Wide screens: About and the tunnel share one screen, so the card is zoomed to the room between the pinned
 * header and the hill over the tunnel (never above its natural size, never below 0.75; a short window scrolls instead).
 */
const useAboutFit = () => {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const fit = () => {
      const el = box.current;
      const strip = el?.parentElement?.nextElementSibling as HTMLElement | null;
      const header = document.querySelector('[data-quick] header');
      if (!el || !strip || !header || window.innerWidth < 1024) return setZoom(1);
      const natural = el.offsetHeight / (Number(el.style.zoom) || 1);
      const room = window.innerHeight - header.getBoundingClientRect().height - strip.offsetHeight - 48;
      setZoom(Math.round(Math.min(1, Math.max(0.75, room / natural)) * 1000) / 1000);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return { box, zoom };
};

type StripKind = 'hero' | 'gallery' | 'skills' | 'contact';

/** The landscape at the bottom of a chapter, at the ride's scale; its sky is the chapter's CSS gradient. */
const Strip = ({ kind, children }: { kind: StripKind; children?: ReactNode }) => (
  <div className={`${css.strip} ${css[kind]}`} style={{ '--sh': stripHeight(kind), '--sw': STRIP_WIDTH } as CSSProperties}>
    <img src={`${ui.quick[kind]}${STRIP_VERSION}`} alt="" width={STRIP_WIDTH * 2} height={stripHeight(kind) * 2} loading="lazy" decoding="async" />
    {children}
  </div>
);

/** The tunnel with her posters on the wall; each one scrolls to its project. */
const GalleryStrip = () => {
  const { t } = useLocale();
  return (
    <Strip kind="gallery">
      {projects.map((p, i) => {
        const name = p.titleLines.join(' ');
        return (
          <a
            key={p.id}
            href={`#quick-${p.id}`}
            className={css.poster}
            style={overlayStyle(posterBoxes[i])}
            aria-label={t.projects.posterLabel.replace('{name}', name)}
            onClick={(e) => {
              e.preventDefault();
              goTo(`quick-${p.id}`);
            }}
          >
            <img className={css.art} src={p.poster} alt="" />
            <img className={css.frame} src={ui.gallery.frame} alt="" />
            <span className={css.plate} style={{ backgroundImage: `url(${p.plate})`, width: `${(p.plateWidth / 121) * 100}%`, fontSize: stripFont(11) }}>
              {name}
            </span>
          </a>
        );
      })}
    </Strip>
  );
};

/** The contact strip's wooden sign with its lettering, as in the ride. */
const ContactStrip = () => {
  const { t } = useLocale();
  return (
    <Strip kind="contact">
      <span className={css.sign} style={{ ...overlayStyle(signBox), fontSize: stripFont(24) }}>
        <span>{t.contact.sign[0]}</span>
        <span>{t.contact.sign[1]}</span>
      </span>
    </Strip>
  );
};

/**
 * Quick view: the whole site as one vertical page, no pinned ride (spec §6.9). On wide screens every chapter is
 * one screen like a ride frame — sky gradient, text, the landscape with the truck at the bottom. Same components.
 */
export const QuickView = () => {
  const { t } = useLocale();
  const { forced } = useViewMode();
  const aboutButton = useRef<HTMLButtonElement>(null);
  const region = useQuickRegion();
  const about = useAboutFit();
  return (
    <main data-quick="" className={css.page}>
      {/* pinned to the top on wide screens; its dots follow the chapter in view */}
      <div className={css.bar}>
        <Header variant="quick" region={region} theme={region === 'contacts' ? 'night' : 'day'} />
      </div>
      <section id="quick-start" className={`${css.chapter} ${css.sunset} ${css.heroChapter}`} aria-label={t.quick.start}>
        {forced && (
          <div className={css.top}>
            <p className={css.note}>{t.quick.note}</p>
          </div>
        )}
        <div className={css.text}>
          <HeroContent flow onAbout={() => goTo('quick-about')} onViewProjects={() => goTo('quick-projects')} aboutButtonRef={aboutButton} />
        </div>
        <Strip kind="hero" />
      </section>

      {/* «Проекты» opens one screen: About in the sky, the tunnel with the posters below it */}
      <section id="quick-projects" aria-label={t.quick.projects} style={{ '--gal-ratio': stripHeight('gallery') / STRIP_WIDTH } as CSSProperties}>
        <div id="quick-about" className={css.about}>
          <div ref={about.box} style={{ zoom: about.zoom }}>
            <AboutCard inline onViewProjects={() => goTo(`quick-${projects[0].id}`)} />
          </div>
        </div>
        <div className={`${css.chapter} ${css.galleryChapter}`}>
          <GalleryStrip />
        </div>
        {projects.map((p, i) => (
          <ProjectPresentation key={p.id} embedded index={i} onChange={noop} onClose={noop} />
        ))}
      </section>

      <section id="quick-skills" className={`${css.chapter} ${css.skillsSky}`} aria-label={t.quick.skills}>
        <div className={css.text}>
          <SkillsStop embedded />
        </div>
        <Strip kind="skills" />
      </section>

      <section id="quick-contacts" className={`${css.chapter} ${css.nightSky}`} aria-label={t.quick.contacts} data-theme="night">
        <div className={css.text}>
          <ContactStop embedded />
        </div>
        <ContactStrip />
      </section>
    </main>
  );
};
