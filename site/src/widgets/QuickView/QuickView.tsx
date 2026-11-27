import { useRef, type CSSProperties } from 'react';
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
import { STRIP_SCALE, overlayStyle, posterBoxes, signBox } from './strips';
import css from './QuickView.module.scss';

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
const noop = () => {};
/** font size over a strip: world px × strip scale, as a share of the strip width (and the narrow-screen zoom) */
const stripFont = (px: number) => `calc(${((px * STRIP_SCALE) / 1440) * 100}cqw * var(--z, 1))`;

type StripKind = 'hero' | 'gallery' | 'skills' | 'contact';

const Strip = ({ kind, children }: { kind: StripKind; children?: React.ReactNode }) => (
  <div className={`${css.strip} ${css[kind]}`}>
    <img src={ui.quick[kind]} alt="" width={2880} height={kind === 'hero' ? 1360 : 940} loading="lazy" decoding="async" />
    {children}
  </div>
);

/** The tunnel strip with her posters on the wall; each one jumps to its project below. */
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
            <span className={css.plate} style={{ backgroundImage: `url(${p.plate})`, width: `${(p.plateWidth / 121) * 100}%`, fontSize: stripFont(11) } as CSSProperties}>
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

/** Quick view: the whole site as one vertical page, no pinned ride (spec §6.9). Same components and data. */
export const QuickView = () => {
  const { t } = useLocale();
  const { forced } = useViewMode();
  const aboutButton = useRef<HTMLButtonElement>(null);
  return (
    <>
      <div className={css.top}>
        <Header variant="quick" />
        {forced && <p className={css.note}>{t.quick.note}</p>}
      </div>
      <main data-quick="" className={css.page}>
        <section id="quick-start" aria-label={t.quick.start}>
          <div className={css.heroSky}>
            <HeroContent flow onAbout={() => goTo('quick-about')} onViewProjects={() => goTo('quick-projects')} aboutButtonRef={aboutButton} />
          </div>
          <Strip kind="hero" />
          <div id="quick-about" className={css.about}>
            <AboutCard inline onViewProjects={() => goTo('quick-projects')} />
          </div>
        </section>

        <section id="quick-projects" aria-label={t.quick.projects}>
          <GalleryStrip />
          {projects.map((p, i) => (
            <ProjectPresentation key={p.id} embedded index={i} onChange={noop} onClose={noop} />
          ))}
        </section>

        <section id="quick-skills" aria-label={t.quick.skills}>
          <div className={css.skillsSky}>
            <SkillsStop embedded />
          </div>
          <Strip kind="skills" />
        </section>

        <section id="quick-contacts" aria-label={t.quick.contacts} data-theme="night">
          <div className={css.nightSky}>
            <ContactStop embedded />
          </div>
          <ContactStrip />
        </section>
      </main>
    </>
  );
};
