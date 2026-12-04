import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { useViewMode } from '../../app/ViewModeProvider';
import { projects } from '../../shared/content/projects';
import { ui } from '../../shared/assets/ui';
import { Header, QUICK_POINTS, type NavPoint } from '../Header/Header';
import { HeroContent } from '../UiOverlay/HeroStop';
import { AboutCard } from '../AboutDialog/AboutDialog';
import { ProjectPresentation } from '../ProjectPresentation/ProjectPresentation';
import { SkillsStop } from '../UiOverlay/SkillsStop';
import { ContactStop } from '../UiOverlay/ContactStop';
import { STRIP_VERSION, STRIP_WIDTH, overlayStyle, posterBoxes, signBox, stripBox, stripFont, stripHeight } from './strips';
import { QuickClouds } from './QuickSky';
import { NightStars } from '../../features/world/NightStars';
import { Swallow } from '../../features/world/Swallow';
import { CITY_BOX, CityLights } from '../../features/world/CityLights';
import { CITY_BANDS } from '../../world/city';
import { PageScrollbar } from '../JourneyScrollbar/JourneyScrollbar';
import { RideTeaser } from './RideTeaser';
import css from './QuickView.module.scss';

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
const noop = () => {};

/**
 * The chapter under the header's bottom edge drives its route dots; the header turns to night the moment its
 * bottom edge meets the night sky of the contacts chapter.
 */
const useQuickRegion = (): NavPoint => {
  const [region, setRegion] = useState<NavPoint>('start');
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const bar = document.querySelector('[data-quick] header');
      const line = Math.max(1, bar?.getBoundingClientRect().bottom ?? 0);
      let current: NavPoint = 'start';
      for (const r of QUICK_POINTS) {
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

/** The tunnel's stone roof in the gallery strip, as a fraction of the strip's height from its top. */
const TUNNEL_ROOF = 0.46;

/**
 * Wide screens: About and the tunnel share one screen. The card is centred between the pinned header's bottom
 * edge and the tunnel's stone roof (it may overlap the hill above the roof) and zoomed to fit that room
 * (never above its natural size, never below 0.75; a short window scrolls instead).
 */
const useAboutFit = () => {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ zoom: 1, top: 0 });
  useEffect(() => {
    const place = () => {
      const el = box.current;
      const about = el?.parentElement?.parentElement;
      const strip = about?.nextElementSibling as HTMLElement | null | undefined;
      const header = document.querySelector('[data-quick] header');
      if (!el || !about || !strip || !header || window.innerWidth < 1024) return setFit({ zoom: 1, top: 0 });
      const h = header.getBoundingClientRect().height;
      const roof = about.offsetHeight + strip.offsetHeight * TUNNEL_ROOF;
      const natural = el.offsetHeight / (Number(el.style.zoom) || 1);
      const zoom = Math.round(Math.min(1, Math.max(0.75, (roof - h - 32) / natural)) * 1000) / 1000;
      setFit({ zoom, top: Math.round((h + roof) / 2 - (natural * zoom) / 2) });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, []);
  return { box, ...fit };
};

type StripKind = 'hero' | 'gallery' | 'skills' | 'contact';

/** Below this width the strips are cropped to the action (QuickView.module.scss). */
const NARROW = '(max-width: 1023px)';

/** Share of the strip's width a phone shows (--vis in QuickView.module.scss): the image is 100vw / vis wide. */
const PHONE_VIS: Record<StripKind, number> = { hero: 0.52, gallery: 0.42, skills: 0.375, contact: 0.4 };

/**
 * Phone sources (render-quick-strips.py): 1920px, 2560px and the full 3840px strip. The browser picks by screen
 * density: 1920 on 2x phones, 2560 on 3x ones, so faces and box labels stay crisp at a third of the weight.
 */
const phoneSrcSet = (kind: StripKind) => {
  const full = kind === 'gallery' ? ui.quick.galleryBare : ui.quick[kind];
  const copy = (suffix: string) => `${full.replace(/\.webp$/, `-${suffix}.webp`)}${STRIP_VERSION}`;
  return `${copy('1x')} 1920w, ${copy('2560')} 2560w, ${full}${STRIP_VERSION} 3840w`;
};

/**
 * The landscape at the bottom of a chapter, at the ride's scale; its sky is the chapter's CSS gradient.
 * Phones get lighter copies, and the tunnel without the truck: only its edge would fit next to the posters.
 */
const Strip = ({ kind, children }: { kind: StripKind; children?: ReactNode }) => (
  <div className={`${css.strip} ${css[kind]}`} style={{ '--sh': stripHeight(kind), '--sw': STRIP_WIDTH } as CSSProperties}>
    <picture>
      <source media={NARROW} srcSet={phoneSrcSet(kind)} sizes={`${Math.round(100 / PHONE_VIS[kind])}vw`} />
      <img src={`${ui.quick[kind]}${STRIP_VERSION}`} alt="" width={STRIP_WIDTH * 2} height={stripHeight(kind) * 2} loading="lazy" decoding="async" />
    </picture>
    {children}
  </div>
);

/**
 * The poster plates' lettering is tiny on a phone (under 5px). Android's in-app browsers (Instagram, Telegram: a
 * WebView) never draw text under 8px, so it grew out of its plate. It is set this many times larger and scaled down:
 * a transform isn't held to that minimum.
 */
const PLATE_UP = 4;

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
            <span className={css.plate} style={{ backgroundImage: `url(${p.plate})`, width: `${(p.plateWidth / 121) * 100}%` }}>
              <span style={{ fontSize: stripFont(11 * PLATE_UP), '--down': 1 / PLATE_UP } as CSSProperties}>{name}</span>
            </span>
          </a>
        );
      })}
    </Strip>
  );
};

/** the night city's lights over the contact strip, every band switched on */
const cityStyle = {
  ...overlayStyle(stripBox('contact', CITY_BOX.x, CITY_BOX.y, CITY_BOX.w, CITY_BOX.h)),
  ...Object.fromEntries(Array.from({ length: CITY_BANDS }, (_, b) => [`--on-${b}`, 1])),
} as CSSProperties;

/** The contact strip's wooden sign with its lettering and the city's lights twinkling, as in the ride. */
const ContactStrip = () => {
  const { t } = useLocale();
  return (
    <Strip kind="contact">
      <div className={css.city} style={cityStyle}>
        <CityLights fill />
      </div>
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
      <PageScrollbar theme={region === 'contacts' ? 'night' : 'day'} />
      {/* phones and small windows: a hello about the ride they get on a computer */}
      {forced && <RideTeaser />}
      <section id="quick-start" className={`${css.chapter} ${css.sunset} ${css.heroChapter}`} aria-label={t.quick.start}>
        <QuickClouds scene="hero" />
        {/* the ride's swallow crosses this sky too, as a star falls over the contacts chapter */}
        <Swallow still />
        <div className={css.text}>
          <HeroContent flow onAbout={() => goTo('quick-about')} onViewProjects={() => goTo('quick-projects')} aboutButtonRef={aboutButton} />
        </div>
        <Strip kind="hero" />
      </section>

      {/* About in the sky, the tunnel with the posters below it (one screen on wide screens), then the projects;
          the burger menu's «Обо мне» leads to the card, its «Проекты» to the tunnel; the wide route's «Проекты» to
          the card's screen, which shows the tunnel too */}
      <section aria-label={t.quick.projects} style={{ '--gal-ratio': stripHeight('gallery') / STRIP_WIDTH } as CSSProperties}>
        <div id="quick-about" className={css.about}>
          <QuickClouds scene="about" />
          <div className={css.aboutPlace} style={{ top: about.top }}>
            <div ref={about.box} style={{ zoom: about.zoom }}>
              <AboutCard inline onViewProjects={() => goTo(`quick-${projects[0].id}`)} />
            </div>
          </div>
        </div>
        <div id="quick-projects" className={`${css.chapter} ${css.galleryChapter}`}>
          <GalleryStrip />
        </div>
        {projects.map((p, i) => (
          <ProjectPresentation key={p.id} embedded index={i} onChange={noop} onClose={noop} />
        ))}
      </section>

      <section id="quick-skills" className={`${css.chapter} ${css.skillsSky}`} aria-label={t.quick.skills}>
        <QuickClouds scene="skills" />
        <div className={css.text}>
          <SkillsStop embedded />
        </div>
        <Strip kind="skills" />
      </section>

      <section id="quick-contacts" className={`${css.chapter} ${css.nightSky}`} aria-label={t.quick.contacts} data-theme="night">
        <NightStars still />
        <div className={css.text}>
          <ContactStop embedded />
        </div>
        <ContactStrip />
      </section>
    </main>
  );
};
