export type Locale = 'ru' | 'en';

const RU_FAMILY = ['ru', 'be', 'kk', 'uk'];

/** A stored valid choice wins; otherwise Russian for ru/be/kk/uk browsers, English for the rest. */
export const detectLocale = (stored: string | null, navigatorLanguage: string): Locale => {
  if (stored === 'ru' || stored === 'en') return stored;
  return RU_FAMILY.includes(navigatorLanguage.slice(0, 2).toLowerCase()) ? 'ru' : 'en';
};
