import { ui } from '../assets/ui';

export type ProjectId = 'ritm' | 'tmdb' | 'catch';
/** `phoneFront`: the phone turned straight to the viewer (scripts/build-phone-front.py). */
export type DeviceKind = 'laptop' | 'phone' | 'phoneFront' | 'film';

/** A device mock in the presentation media box (640×560 at 1440×900), px. */
/**
 * `videos`: a screen recording per window (path without extension: .webm, .mp4 and -poster.webp next to it), played
 * in place of the screenshot.
 */
export interface Device { kind: DeviceKind; shots: string[]; videos?: string[]; l: number; t: number; w: number; r?: number; z?: number; /** false: keep the mock's own left-facing view (phones and laptops face right by default) */ faceRight?: boolean }
/** A decorative sticker in the same media box. */
/** `edge`: on wide frames it may sit left of the media box, but never closer than 12px to the window's edge. */
export interface Decor { src: string; l: number; t: number; w: number; coin?: boolean; edge?: boolean }

export interface Project {
  id: ProjectId;
  titleLines: string[];
  poster: string;
  plate: string;
  plateWidth: number;
  devices: Device[];
  extras: Decor[];
  coinBars?: Array<[x: number, y: number, angle: number]>;
  decor: string;
  tags: string[];
  primary: { kind: 'openApp' | 'openDemo' | 'play'; href: string | null };
  github: string | null;
  /** «О проекте»: the full story (t.projects[id].about) opens over the copy */
  about: boolean;
}

const s = ui.projects.shot;
const c = ui.projects.catch;

/** Values from `P` in docs/superpowers/specs/2026-11-26-stage-b/mockup-kit2.html. */
/** A screen recording in assets-build/videos (synced to /assets/videos). */
const v = (name: string): string => `/assets/videos/${name}`;

export const projects: Project[] = [
  {
    id: 'ritm',
    titleLines: ['Ritm'],
    poster: ui.gallery.poster.ritm,
    plate: ui.gallery.plate.ritm,
    plateWidth: 84,
    devices: [
      { kind: 'phone', shots: [s.ritm1], videos: [v('ritm/ritm-workout')], l: 10, t: 110, w: 225, r: -6 },
      { kind: 'phone', shots: [s.ritm3], videos: [v('ritm/ritm-progress')], l: 400, t: 110, w: 225, r: 6 },
      { kind: 'phone', shots: [s.ritm2], videos: [v('ritm/ritm-home')], l: 182, t: 8, w: 272, z: 2 },
    ],
    extras: [],
    decor: ui.projects.decor.ritm,
    tags: ['React 19', 'TypeScript', 'RTK Query', 'FSD', 'Fastify', 'PostgreSQL', 'PWA'],
    primary: { kind: 'openApp', href: 'https://ritmfit.app/welcome' },
    github: null,
    about: true,
  },
  {
    id: 'tmdb',
    titleLines: ['TMDB'],
    poster: ui.gallery.poster.tmdb,
    plate: ui.gallery.plate.tmdb,
    plateWidth: 84,
    devices: [
      { kind: 'laptop', shots: [s.tmdb1], videos: [v('tmdb/tmdb-laptop')], l: 0, t: 30, w: 480 },
      // straight to the viewer, tucked behind the laptop
      { kind: 'phoneFront', shots: [s.tmdb2], videos: [v('tmdb/tmdb-phone')], l: 442, t: 30, w: 160, z: 0 },
      { kind: 'film', shots: [s.tmdb3, s.tmdb4, s.tmdb5], l: 0, t: 392, w: 630, z: 3 },
    ],
    extras: [],
    decor: ui.projects.decor.tmdb,
    tags: ['React', 'TypeScript', 'RTK Query', 'React Router', 'Zod'],
    primary: { kind: 'openDemo', href: 'https://gromova-tmdb.vercel.app/' },
    github: 'https://github.com/GromovaViktoriya/tmdb-app',
    about: true,
  },
  {
    id: 'catch',
    titleLines: ['Catch the', 'Google'],
    poster: ui.gallery.poster.catch,
    plate: ui.gallery.plate.catch,
    plateWidth: 121,
    // the laptop faces right (DeviceMock flips it): the runners race along the top of its lid to the flag at the
    // lid's far corner; it sits a little left, so the Google coin keeps a small gap from its base
    devices: [{ kind: 'laptop', shots: [s.catch1], videos: [v('catch/catch-laptop')], l: -30, t: 50, w: 600 }],
    extras: [
      { src: c.dust, l: 38, t: 30, w: 70 },
      { src: c.boy, l: 102, t: -26, w: 72 },
      { src: c.lines, l: 192, t: 18, w: 50 },
      { src: c.girl, l: 253, t: -26, w: 74 },
      { src: c.flag, l: 401, t: -38, w: 97 },
      { src: c.google, l: 586, t: 372, w: 83, coin: true },
      { src: ui.sticker.starGoldLarge, l: -80, t: 92, w: 46, edge: true },
      { src: ui.sticker.starGoldLarge, l: 486, t: 128, w: 44 },
      { src: ui.sticker.starGoldSmall, l: 524, t: 178, w: 26 },
    ],
    coinBars: [[625, 353, -10], [646, 352, 20], [662, 366, 50]],
    decor: ui.projects.decor.catch,
    tags: ['JavaScript ES6+', 'Node.js', 'WebSocket', 'Jest'],
    primary: { kind: 'play', href: 'https://gromovaviktoriya.github.io/CatchTheGoogle/' },
    github: 'https://github.com/GromovaViktoriya/CatchTheGoogle',
    about: true,
  },
];
