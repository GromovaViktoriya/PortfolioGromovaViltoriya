import type { Dict } from './ru';

/** English — a faithful translation of ru.ts, no new claims (spec §4). Draft until the owner reviews it. */
export const en: Dict = {
  header: {
    name: 'Viktoriya Gromova',
    role: 'FRONTEND DEVELOPER',
    nav: { start: 'Start', projects: 'Projects', skills: 'Skills', contacts: 'Contacts' },
    navLabel: 'Site route',
    quickView: 'Quick view',
    rideView: 'The ride',
    cv: 'CV ↗',
    langLabel: 'Language',
  },
  scrollbar: {
    label: 'Journey progress',
    value: '{n}% of the journey',
    hint: 'Scroll to start your journey',
  },
  hero: {
    line1: 'Hi,',
    line2: "I'm Viktoriya",
    role: 'Frontend developer',
    viewProjects: 'View projects ↗',
    about: 'About me',
  },
  about: {
    title: 'About me',
    role: 'Master planner → Frontend',
    text: 'Before frontend, I designed master plans and urban environments. Now I bring the same systems approach to digital products: clear structure, scalable architecture and convenient user flows.',
    chips: ['Architectural thinking', 'A feel for interfaces', 'Engineering discipline'],
    viewProjects: 'View projects ↗',
    close: 'Close',
    photoPlaceholder: 'Photo goes here',
    caption: 'Viktoriya · Almaty',
  },
  projects: {
    ritm: {
      sub: 'Your training. Your rhythm.',
      desc: 'A web app for the gym: workout templates, a history of working weights, rest timers and progress measurements. Installs on your phone like an app.',
    },
    tmdb: {
      sub: 'Find and pick movies',
      desc: 'A movie catalogue on TMDB data: collections, filters by genre and rating, search, favourites and a detailed movie page with the cast.',
    },
    catch: {
      sub: 'A pixel mini-game for two',
      desc: 'A game in plain JavaScript: two players chase the Google logo as it jumps between cells. Its own game loop, timers, pause and scoring.',
    },
    actions: {
      openApp: 'Open the app ↗',
      openDemo: 'Open the demo ↗',
      play: 'Play ↗',
      github: 'GitHub ↗',
      aboutProject: 'About the project',
    },
    caseStub: 'A detailed story about the project is coming soon.',
    caseClose: 'Close',
    prev: '← Previous',
    next: 'Next →',
    pager: 'Other projects',
    dot: 'Project {n} of 3',
    close: 'Close the presentation',
    posterLabel: '{name}: open the project presentation',
  },
  skills: {
    line1: 'My toolkit',
    line2: 'of choice',
    text: 'The technologies, libraries and approaches I use to build convenient, fast and visually pleasing web apps.',
    practice: 'In practice',
    groups: {
      foundation: { title: 'Core & frameworks', desc: 'Building interfaces and application logic' },
      data: { title: 'State & data', desc: 'State management, requests and APIs' },
      design: { title: 'Architecture & styling', desc: 'Structure, design systems and styling' },
    },
  },
  contact: {
    title: 'Open to new things!',
    intro: 'Looking for a frontend developer for your team or project? Have an interesting task or offer? I would be glad to talk.',
    copy: 'Copy',
    copied: 'Copied!',
    copyManual: 'The address is selected — copy it manually (Ctrl+C).',
    backToStart: '← Back to the start',
    sign: ['To be', 'continued…'],
  },
  quick: {
    note: 'On a large screen this is an animated ride across Almaty. This is the quick view: everything important on one page.',
    start: 'Hello',
    projects: 'Projects',
    skills: 'Skills',
    contacts: 'Contacts',
  },
};
