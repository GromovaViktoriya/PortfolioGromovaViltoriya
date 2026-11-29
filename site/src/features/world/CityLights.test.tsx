import { createRef } from 'react';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CityLights } from './CityLights';
import raw from '../../../../assets-build/world/city-lights.json';

describe('CityLights', () => {
  afterEach(() => vi.restoreAllMocks());

  it('draws one glow per painted light, grouped in bands, twinkling', () => {
    const { container } = render(<CityLights innerRef={createRef()} />);
    expect(container.querySelectorAll('circle')).toHaveLength(raw.lights.length);
    expect(container.querySelectorAll('g[data-band]').length).toBeGreaterThan(1);
    expect(container.querySelectorAll('circle[class*="twinkle"]').length).toBe(raw.lights.length);
  });

  it('keeps the lights steady under reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
    const { container } = render(<CityLights innerRef={createRef()} />);
    expect(container.querySelectorAll('circle[class*="twinkle"]')).toHaveLength(0);
  });
});
