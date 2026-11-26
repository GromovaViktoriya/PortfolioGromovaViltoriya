/// <reference types="node" />
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ui, uiUrl } from './ui';

// vitest runs from site/
const assetsBuild = resolve(process.cwd(), '../assets-build') + '/';

const leaves = (node: unknown): string[] =>
  typeof node === 'string' ? [node] : Object.values(node as Record<string, unknown>).flatMap(leaves);

describe('ui asset manifest', () => {
  it('builds urls under /assets/ui/', () => {
    expect(uiUrl('a/b.webp')).toBe('/assets/ui/a/b.webp');
  });

  it('points only at files that exist in assets-build', () => {
    const all = leaves(ui);
    expect(all.length).toBeGreaterThan(40);
    for (const url of all) {
      expect(existsSync(assetsBuild + url.replace('/assets/', '')), url).toBe(true);
    }
  });
});
