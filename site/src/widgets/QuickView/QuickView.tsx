import { useRef, type CSSProperties, type ReactNode } from 'react';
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
  return (
    <main data-quick="" className={css.page}>
      <section id="quick-start" className={`${css.chapter} ${css.sunset} ${css.heroChapter}`} aria-label={t.quick.start}>
        <div className={css.top}>
          <Header variant="quick" />
          {forced && <p className={css.note}>{t.quick.note}</p>}
        </div>
        <div className={css.text}>
          <HeroContent flow onAbout={() => goTo('quick-about')} onViewProjects={() => goTo('quick-projects')} aboutButtonRef={aboutButton} />
        </div>
        <Strip kind="hero" />
      </section>

      <div id="quick-about" className={css.about}>
        <AboutCard inline onViewProjects={() => goTo('quick-projects')} />
      </div>

      <section id="quick-projects" aria-label={t.quick.projects}>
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
