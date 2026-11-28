/** Real contacts only (spec §8). `null` = not given yet: the matching button is not rendered. */
export interface Contacts {
  email: string | null;
  telegram: string | null;
  linkedin: string | null;
  github: string | null;
  cv: string | null;
}

export const contacts: Contacts = {
  email: 'rockingirl@mail.ru',
  telegram: 'https://t.me/nyawcatmeow',
  linkedin: null,
  github: 'https://github.com/GromovaViktoriya',
  /** the owner's CV, served from public/cv */
  cv: '/cv/Viktoriya-Gromova-CV.pdf',
};
