/* Self-hosted fonts (cyrillic + latin subsets ship in each @fontsource css, font-display: swap). */
import '@fontsource/unbounded/800.css';
import '@fontsource/unbounded/900.css';
import '@fontsource/onest/400.css';
import '@fontsource/onest/500.css';
import '@fontsource/onest/600.css';
import '@fontsource/onest/700.css';
import '@fontsource/onest/800.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/caveat/700.css';

/** Every face above: family and weight. */
export const FACES: Array<[family: string, weight: number]> = [
  ['Unbounded', 800], ['Unbounded', 900],
  ['Onest', 400], ['Onest', 500], ['Onest', 600], ['Onest', 700], ['Onest', 800],
  ['IBM Plex Mono', 400], ['IBM Plex Mono', 500],
  ['Caveat', 700],
];

/**
 * The browser fetches a face only once some text on screen uses it, so a face first used in a dialog (About's
 * role bubble is Onest 600) arrived while it opened: the text was drawn in the fallback, then swapped and grew.
 * Fetch every face right after the first screen is in; they are small. The text covers what the site writes:
 * latin, cyrillic, and the arrow (→, in About's bubble and the project notes), which Onest keeps in a subset of its own.
 */
const WARM_TEXT = 'Aa Яя →';

export const warmFonts = (): void => {
  if (!document.fonts?.load) return;
  for (const [family, weight] of FACES) void document.fonts.load(`${weight} 16px "${family}"`, WARM_TEXT).catch(() => {});
};
