import { useLocale } from '../../shared/i18n/LocaleProvider';
import { layout } from '../../world/layout';
import css from './SignLabel.module.scss';

const SIGN = layout.layers.find((l) => l.id === 'thank-you-sign-blank')!;

/** «Продолжение следует…» lettered over her blank wooden sign, in world px so it rides with the board. */
export const SignLabel = () => {
  const { t } = useLocale();
  return (
    <span
      className={css.label}
      style={{ left: SIGN.x + 0.04 * SIGN.w, top: SIGN.y + 0.135 * SIGN.h, width: 0.936 * SIGN.w, height: 0.49 * SIGN.h }}
    >
      <span>{t.contact.sign[0]}</span>
      <span>{t.contact.sign[1]}</span>
    </span>
  );
};
