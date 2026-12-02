/**
 * The skills scene plays once per visit. Once the chips are in the cards — they flew out of the boxes, or showed
 * on their own because the truck only passed by — the boxes stay shut on every later visit to the stop.
 */
let played = false;

export const skillsPlayed = (): boolean => played;
export const markSkillsPlayed = (): void => { played = true; };
/** Tests start every visit afresh. */
export const forgetSkillsPlayed = (): void => { played = false; };
