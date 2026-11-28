import { ui } from '../assets/ui';

/**
 * The owner's skills list (confirmed 2026-11-28), in three groups. The «Практика» plaque shows
 * `t.skills.notes[tag.id]` when her projects back it up, otherwise the group line.
 */
export interface SkillTag { id: string; label: string }
export interface SkillGroup { id: 'foundation' | 'data' | 'design'; icon: string; tags: SkillTag[] }

const tag = (label: string): SkillTag => ({ id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), label });

export const skillGroups: SkillGroup[] = [
  {
    id: 'foundation',
    icon: ui.skills.laptop,
    tags: ['JavaScript', 'TypeScript', 'HTML', 'CSS / SASS', 'React', 'Next.js'].map(tag),
  },
  {
    id: 'data',
    icon: ui.skills.database,
    tags: ['Redux', 'RTK Query', 'REST API', 'Axios', 'React Hook Form', 'Zod'].map(tag),
  },
  {
    id: 'design',
    icon: ui.skills.palette,
    tags: ['FSD', 'Tailwind CSS', 'Material UI', 'Ant Design', 'Storybook', 'Unit tests / Jest', 'Git / Jira', 'Postman', 'AI agents: Claude Code'].map(tag),
  },
];

/** The tag the «Практика» plaque starts with. */
export const DEFAULT_SKILL = 'rtk-query';
