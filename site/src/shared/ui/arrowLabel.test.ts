import { describe, expect, it } from 'vitest';
import { endsWithArrow } from './arrowLabel';

describe('endsWithArrow', () => {
  it('spots a label ending in the ↗ glyph', () => {
    expect(endsWithArrow('Telegram ↗')).toBe(true);
    expect(endsWithArrow('Смотреть проекты ↗ ')).toBe(true);
  });

  it('leaves other labels alone', () => {
    expect(endsWithArrow('О проекте')).toBe(false);
    expect(endsWithArrow('↗ назад')).toBe(false);
    expect(endsWithArrow(null)).toBe(false);
  });
});
