import { useRef, type CSSProperties, type RefObject } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { scrollToGallery } from '../../shared/ride/rideControl';
import { PaperTitle } from '../../shared/ui/PaperTitle';
import { Bubble } from '../../shared/ui/Bubble';
import { PixelButton } from '../../shared/ui/PixelButton';
import { Sticker } from '../../shared/ui/Sticker';
import { Burst } from '../../shared/ui/decor/Burst';
import { SlashBars } from '../../shared/ui/decor/SlashBars';
import { ui } from '../../shared/assets/ui';
import { StopBlock } from './StopBlock';
import css from './HeroStop.module.scss';

const i = (n: number) => ({ '--i': n }) as CSSProperties;

interface ContentProps {
  onAbout: () => void;
  aboutButtonRef: RefObject<HTMLButtonElement | null>;
  /** Quick view: normal document flow, no code note */
  flow?: boolean;
  onViewProjects?: () => void;
}

/** Hero text block (mockup-1-hero.jpg); shared by the ride stop and Quick view. */
export const HeroContent = ({ onAbout, aboutButtonRef, flow = false, onViewProjects = scrollToGallery }: ContentProps) => {
  const { t } = useLocale();
  const accent = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  return (
    <>
      <div className={`${css.content} ${flow ? css.flow : ''}`} data-ui-block="">
        <div className={css.heading} data-appear="" style={i(0)}>
          <PaperTitle as="h1" className={css.title} lines={[t.hero.line1, t.hero.line2]} accent accentRef={accent} />
          <Sticker src={ui.sticker.starGoldLarge} width={48} className={css.star} />
          <Sticker src={ui.sticker.starGoldSmall} width={23} className={css.smallStar} />
          <SlashBars anchor={accent} from="center" halo bars={[[6, -59, 35, 11, 30], [27, -45, 37, 11, 40]]} />
          {/* the code note sits right beside the title, as in the mockup */}
          {!flow && (
          <div className={css.codeNote} data-appear="" style={i(3)} aria-hidden="true">
            <code>
              <span>{'const portfolio = {'}</span>
              <span>{'  frontend: '}<b>true</b>,</span>
              <span>{'  creativity: '}<em>100</em>,</span>
              <span>{'  journey: '}<em>{'"on"'}</em></span>
              <span>{'}'}</span>
            </code>
            <Sticker src={ui.sticker.heartPink} width={56} className={css.noteHeart} />
          </div>
          )}
        </div>
        <div className={css.roleRow} data-appear="" style={i(1)}>
          <Bubble shape="pixel" bubbleRef={bubble}>{t.hero.role}</Bubble>
          <Burst anchor={bubble} corner="tl" dx={-4} dy={24} angle={180} className={css.roleBurst} />
        </div>
        {!flow && (
        <div className={css.actions} data-appear="" style={i(2)}>
          <PixelButton variant="primary" onClick={onViewProjects}>{t.hero.viewProjects}</PixelButton>
          <PixelButton variant="secondary" onClick={onAbout} buttonRef={aboutButtonRef}>{t.hero.about}</PixelButton>
          <Sticker src={ui.sticker.cursorCream} width={30} className={css.cursor} />
        </div>
        )}
      </div>
    </>
  );
};

interface Props extends ContentProps { hidden: boolean }

export const HeroStop = ({ hidden, ...content }: Props) => (
  <StopBlock stop="hero" hidden={hidden}>
    <HeroContent {...content} />
  </StopBlock>
);
