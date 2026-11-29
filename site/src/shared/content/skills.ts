import { ui } from '../assets/ui';
import type { BoxId } from '../../world/characters';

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

/** The cargo box each chip flies out of in the ride's skills scene (frontend basics in the five boxes). */
export const BOX_OF_TAG: Record<string, BoxId> = {
  react: 'react', 'next-js': 'react', 'redux-toolkit': 'react', 'rtk-query': 'react', 'tanstack-query': 'react', 'react-hook-form': 'react', ssr: 'react',
  javascript: 'js', typescript: 'js', 'rest-api': 'js', axios: 'js', oauth: 'js', zod: 'js',
  'css-scss': 'css', 'tailwind-css': 'css', 'material-ui': 'css', 'ant-design': 'css', storybook: 'css', figma: 'css',
  html: 'css', // the HTML box lies under the JavaScript one and stays shut: HTML comes out with the styles
  git: 'git', jira: 'git', vite: 'git', jest: 'git', fsd: 'git', 'ai-agents': 'git',
};
