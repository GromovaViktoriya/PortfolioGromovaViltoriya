import { ui } from '../assets/ui';

/**
 * `confirmed` = the owner's own project cards already state it; the rest waits for her confirmation
 * (spec §8) and is not shown. `noteKey` points at a confirmed «Практика» note — none yet.
 */
export interface SkillTag { id: string; label: string; confirmed: boolean; noteKey?: string }
export interface SkillGroup { id: 'foundation' | 'data' | 'design'; icon: string; tags: SkillTag[] }

const tag = (label: string, confirmed: boolean): SkillTag => ({
  id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  label,
  confirmed,
});

export const skillGroups: SkillGroup[] = [
  {
    id: 'foundation',
    icon: ui.skills.laptop,
    tags: [tag('React', true), tag('React 19', false), tag('TypeScript', true), tag('JavaScript ES6+', true), tag('HTML5', false), tag('Next.js', false)],
  },
  {
    id: 'data',
    icon: ui.skills.database,
    tags: [tag('Redux Toolkit', false), tag('RTK Query', true), tag('TanStack Query', true), tag('REST API', true)],
  },
  {
    id: 'design',
    icon: ui.skills.palette,
    tags: [tag('Feature-Sliced Design', false), tag('SCSS Modules', true), tag('Ant Design', true)],
  },
];

export const visibleTags = (g: SkillGroup): SkillTag[] => g.tags.filter((t) => t.confirmed);
