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

const Strip = ({ src }: { src: string }) => (
  <div className={css.strip}>
    <img src={src} alt="" width={1440} height={360} loading="lazy" decoding="async" />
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
          <Strip src={ui.quick.contact} />
        </section>
      </main>
    </>
  );
};
