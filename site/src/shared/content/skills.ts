import { ui } from '../assets/ui';

/**
 * The owner's skills, the same list as the «Технологии» of her CV, in three groups. The «Практика» plaque shows
 * `t.skills.notes[tag.id]` (portfolio projects, the internship or study projects), otherwise the group line.
 */
export interface SkillTag { id: string; label: string }
export interface SkillGroup { id: 'foundation' | 'data' | 'design'; icon: string; tags: SkillTag[] }

const tag = (label: string): SkillTag => ({ id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), label });

export const skillGroups: SkillGroup[] = [
  {
    id: 'foundation',
    icon: ui.skills.laptop,
    tags: ['React', 'TypeScript', 'JavaScript', 'Next.js', 'HTML', 'CSS / SCSS'].map(tag),
  },
  {
    id: 'data',
    icon: ui.skills.database,
    tags: ['Redux Toolkit', 'RTK Query', 'TanStack Query', 'REST API', 'Axios', 'OAuth', 'React Hook Form', 'Zod'].map(tag),
  },
  {
    id: 'design',
    icon: ui.skills.palette,
    tags: ['FSD', 'SSR', 'Material UI', 'Ant Design', 'Tailwind CSS', 'Storybook', 'Figma', 'Jest', 'Git', 'Jira', 'Vite', 'AI agents'].map(tag),
  },
];

/** The tag the «Практика» plaque starts with. */
export const DEFAULT_SKILL = 'rtk-query';
