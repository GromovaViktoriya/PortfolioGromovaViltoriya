import { useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { BOX_OF_TAG, DEFAULT_SKILL, skillGroups } from '../../shared/content/skills';
import { ui } from '../../shared/assets/ui';
import { Sticker } from '../../shared/ui/Sticker';
import { Burst } from '../../shared/ui/decor/Burst';
import { StopBlock } from './StopBlock';
import { useFitAboveTruck } from './useFitAboveTruck';
import { useChipFlight } from './useChipFlight';
import { useRide } from '../../shared/ride/rideStore';
import css from './SkillsStop.module.scss';

/** A media query as state (the 900px switch matches SkillsStop.module.scss; ROOMY matches .roomy there). */
const useMedia = (query: string): boolean =>
  useSyncExternalStore(
    (fn) => {
      const m = window.matchMedia?.(query);
      m?.addEventListener('change', fn);
      return () => m?.removeEventListener('change', fn);
    },
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  );

/** windows tall and wide enough for «Практика» under the tag cards, at the right edge as in the mockup */
const ROOMY = '(min-width: 1400px) and (min-height: 860px)';

const i = (n: number) => ({ '--i': n }) as CSSProperties;

const SkillsContent = ({ embedded }: { embedded: boolean }) => {
  const { t } = useLocale();
  const host = useRef<HTMLDivElement>(null);
  const line2 = useRef<HTMLSpanElement>(null);
  const plaque = useRef<HTMLElement>(null);
  const k = useFitAboveTruck(host, 'skills');
  const atSkills = useRide().stop === 'skills';
  useChipFlight(host, atSkills, !embedded);
  const oneColumn = useMedia('(max-width: 900px)');
  const roomy = useMedia(ROOMY);
  // under the cards, at the right as in the mockup. In the ride the truck stops left at skills (geometry.ts),
  // so the panel no longer stands over it; Quick view keeps it under the intro on mid-size windows.
  const inPanel = !embedded || roomy || oneColumn;
  const [selected, setSelected] = useState(DEFAULT_SKILL);
  const group = skillGroups.find((g) => g.tags.some((tg) => tg.id === selected)) ?? skillGroups[1];
  const tag = group.tags.find((tg) => tg.id === selected);

  const practice = (
    <div className={css.practiceWrap}>
      <aside ref={plaque} className={css.practice} role="note" aria-live="polite" data-appear="" style={i(4)}>
        <div className={css.pLabel}>
          <img src={ui.skills.bulb} alt="" width={44} height={44} />
          <h3>{t.skills.practice}</h3>
        </div>
        <div className={css.note}>
          <span key={selected} className={css.noteIn}>
            {tag && <strong>{tag.label}: </strong>}
            {(tag && t.skills.notes[tag.id]) ?? t.skills.groups[group.id].desc}
          </span>
        </div>
      </aside>
      <Burst anchor={plaque} corner="tr" dx={6} dy={2} angle={-40} className={css.plaqueBurst} />
    </div>
  );

  return (
    <div ref={host} className={`${css.host} ${embedded ? css.embedded : ''}`} style={{ transform: !embedded && k < 1 ? `scale(${k})` : undefined }} data-ui-block="">
      <section className={css.sk}>
        <div className={css.intro} data-appear="" style={i(0)}>
          <div className={css.headWrap}>
            <h2 className={css.head}>
              <span className={css.line}>{t.skills.line1}</span>{' '}
              <span ref={line2} className={css.line}>{t.skills.line2}<span className={css.dot}>.</span></span>
            </h2>
            <Sticker src={ui.sticker.starGoldLarge} width={46} className={css.star} />
            <Burst anchor={line2} corner="tr" dx={6} dy={-4} angle={-55} className={css.titleBurst} />
          </div>
          <p className={css.text}>{t.skills.text}</p>
          {!inPanel && practice}
          <div className={css.stars}>
            <Sticker src={ui.sticker.starGoldSmall} width={22} style={{ right: '20%', top: 14 }} />
            <Sticker src={ui.sticker.starLavender} width={34} style={{ right: '13%', top: -8 }} />
          </div>
        </div>

        <div className={css.panel}>
          {skillGroups.map((g, n) => (
            <article key={g.id} className={css.card} data-appear="" style={i(n + 1)}>
              <div className={css.cat}>
                <img src={g.icon} alt="" width={64} height={64} />
                <div>
                  <h3>{t.skills.groups[g.id].title}</h3>
                  <p>{t.skills.groups[g.id].desc}</p>
                </div>
              </div>
              <ul className={css.tags}>
                {g.tags.map((tg) => (
                  <li key={tg.id}>
                    <button type="button" className={css.tag} data-box={BOX_OF_TAG[tg.id]} aria-pressed={tg.id === selected} onClick={() => setSelected(tg.id)}>
                      {tg.label}
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          ))}
          {inPanel && practice}
        </div>
      </section>
    </div>
  );
};

/** «Мой набор инструментов» (mockup-3-skills.jpg). `embedded` = Quick view: always visible. */
export const SkillsStop = ({ embedded = false }: { embedded?: boolean }) =>
  embedded ? (
    <SkillsContent embedded />
  ) : (
    <StopBlock stop="skills">
      <SkillsContent embedded={false} />
    </StopBlock>
  );
