import { useRef } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { projects } from '../../shared/content/projects';
import { ui } from '../../shared/assets/ui';
import { Header } from '../Header/Header';
import { HeroContent } from '../UiOverlay/HeroStop';
import { AboutCard } from '../AboutDialog/AboutDialog';
import { ProjectPresentation } from '../ProjectPresentation/ProjectPresentation';
import { SkillsStop } from '../UiOverlay/SkillsStop';
import { ContactStop } from '../UiOverlay/ContactStop';
import css from './QuickView.module.scss';

const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
const noop = () => {};

/** The contact strip shows the wooden sign; its lettering is HTML, placed where the ride puts it. */
const SignText = () => {
  const { t } = useLocale();
  return (
    <span className={css.sign}>
      <span>{t.contact.sign[0]}</span>
      <span>{t.contact.sign[1]}</span>
    </span>
  );
};

const Strip = ({ src, sign = false }: { src: string; sign?: boolean }) => (
  <div className={`${css.strip} ${sign ? css.signStrip : ''}`}>
    <img src={src} alt="" width={1440} height={360} loading="lazy" decoding="async" />
    {sign && <SignText />}
  </div>
);

/** Quick view: the whole site as one vertical page, no pinned ride (spec §6.9). Same components and data. */
export const QuickView = () => {
  const { t } = useLocale();
  const aboutButton = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Header variant="quick" />
      <main data-quick="" className={css.page}>
        <section id="quick-start" className={css.day} aria-label={t.quick.start}>
          <HeroContent flow onAbout={() => goTo('quick-about')} onViewProjects={() => goTo('quick-projects')} aboutButtonRef={aboutButton} />
          <Strip src={ui.quick.hero} />
          <div id="quick-about" className={css.about}>
            <AboutCard inline onViewProjects={() => goTo('quick-projects')} />
          </div>
        </section>

        <section id="quick-projects" aria-label={t.quick.projects}>
          <Strip src={ui.quick.gallery} />
          {projects.map((p, i) => (
            <ProjectPresentation key={p.id} embedded index={i} onChange={noop} onClose={noop} />
          ))}
        </section>

        <section id="quick-skills" className={css.skills} aria-label={t.quick.skills}>
          <SkillsStop embedded />
          <Strip src={ui.quick.skills} />
        </section>

        <section id="quick-contacts" className={css.night} aria-label={t.quick.contacts} data-theme="night">
          <ContactStop embedded />
          <Strip src={ui.quick.contact} sign />
        </section>
      </main>
    </>
  );
};
