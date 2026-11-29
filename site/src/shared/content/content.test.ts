import { describe, expect, it } from 'vitest';
import { contacts } from './contacts';
import { projects } from './projects';
import { BOX_OF_TAG, DEFAULT_SKILL, skillGroups } from './skills';

const strings = (node: unknown): string[] =>
  typeof node === 'string' ? [node] : node && typeof node === 'object' ? Object.values(node).flatMap(strings) : [];

describe('content data', () => {
  it('lists the projects in gallery order', () => {
    expect(projects.map((p) => p.id)).toEqual(['ritm', 'tmdb', 'catch']);
  });

  it('holds only real links (no placeholders)', () => {
    for (const s of [...strings(contacts), ...strings(projects)]) {
      expect(s).not.toBe('#');
      expect(s).not.toContain('example.com');
    }
  });

  it('keeps Ritm private: no GitHub; every project has «О проекте»', () => {
    const ritm = projects[0];
    expect(ritm.github).toBeNull();
    expect(projects.every((p) => p.about)).toBe(true);
    expect(ritm.primary).toEqual({ kind: 'openApp', href: 'https://ritmfit.app/welcome' });
  });

  it('uses the links the owner gave', () => {
    expect(contacts.telegram).toBe('https://t.me/nyawcatmeow');
    expect(contacts.github).toBe('https://github.com/GromovaViktoriya');
    expect(contacts.email).toBe('rockingirl@mail.ru');
    expect(projects[1].github).toBe('https://github.com/GromovaViktoriya/tmdb-app');
    expect(projects[2].primary.href).toBe('https://gromovaviktoriya.github.io/CatchTheGoogle/');
  });

  it('every tag has a box to fly out of in the skills scene', () => {
    // the HTML box sits under the JavaScript box and stays shut: no chip comes out of it
    for (const tg of skillGroups.flatMap((g) => g.tags)) expect(['css', 'js', 'react', 'git']).toContain(BOX_OF_TAG[tg.id]);
  });

  it('gives a film three shots and every other device one', () => {
    for (const d of projects.flatMap((p) => p.devices)) expect(d.shots).toHaveLength(d.kind === 'film' ? 3 : 1);
  });

  it('lists the owner\'s skills once each, with unique ids, starting on RTK Query', () => {
    const tags = skillGroups.flatMap((g) => g.tags);
    expect(tags).toHaveLength(26);
    expect(new Set(tags.map((t) => t.id)).size).toBe(tags.length);
    expect(tags.map((t) => t.label)).toEqual(expect.arrayContaining(['Next.js', 'TanStack Query', 'Zod', 'FSD', 'SSR', 'Figma', 'Jest', 'Git', 'Jira', 'AI agents']));
    expect(tags.some((t) => t.id === DEFAULT_SKILL)).toBe(true);
  });
});
