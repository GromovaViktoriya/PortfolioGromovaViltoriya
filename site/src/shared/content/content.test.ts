import { describe, expect, it } from 'vitest';
import { contacts } from './contacts';
import { projects } from './projects';
import { skillGroups, visibleTags } from './skills';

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

  it('keeps Ritm private: no GitHub, a stub for "О проекте"', () => {
    const ritm = projects[0];
    expect(ritm.github).toBeNull();
    expect(ritm.caseStub).toBe(true);
    expect(ritm.primary).toEqual({ kind: 'openApp', href: 'https://ritmfit.app/welcome' });
  });

  it('uses the links the owner gave', () => {
    expect(contacts.telegram).toBe('https://t.me/nyawcatmeow');
    expect(contacts.github).toBe('https://github.com/GromovaViktoriya');
    expect(contacts.email).toBeNull();
    expect(projects[1].github).toBe('https://github.com/GromovaViktoriya/tmdb-app');
    expect(projects[2].primary.href).toBe('https://gromovaviktoriya.github.io/CatchTheGoogle/');
  });

  it('gives a film three shots and every other device one', () => {
    for (const d of projects.flatMap((p) => p.devices)) expect(d.shots).toHaveLength(d.kind === 'film' ? 3 : 1);
  });

  it('shows only confirmed skills', () => {
    const foundation = skillGroups.find((g) => g.id === 'foundation')!;
    expect(visibleTags(foundation).map((t) => t.label)).not.toContain('Next.js');
    expect(visibleTags(foundation).map((t) => t.label)).toContain('React');
  });
});
