import { useRef, useState } from 'react';
import { AboutDialog } from '../AboutDialog/AboutDialog';
import { HeroStop } from './HeroStop';
import { SkillsStop } from './SkillsStop';
import { ContactStop } from './ContactStop';
import css from './UiOverlay.module.scss';

/** Screen-fixed UI above the pinned ride: stop texts and the About dialog. */
export const UiOverlay = () => {
  const [aboutOpen, setAboutOpen] = useState(false);
  const aboutButton = useRef<HTMLButtonElement>(null);
  return (
    <div className={css.overlay}>
      <HeroStop hidden={aboutOpen} onAbout={() => setAboutOpen(true)} aboutButtonRef={aboutButton} />
      <SkillsStop />
      <ContactStop />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} returnFocusTo={aboutButton} />
    </div>
  );
};
