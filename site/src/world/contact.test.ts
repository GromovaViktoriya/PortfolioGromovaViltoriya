import { describe, expect, it } from 'vitest';
import { layout } from './layout';
import { STOPS, cameraXFor } from './route';
import { worldScale } from './scale';
import { CITY_LIGHTS } from './landmarks';

const contact = STOPS.find((s) => s.id === 'contact')!;
const truckLen = layout.truck.parts['truck-body'].w;
const sign = layout.layers.find((l) => l.id === 'thank-you-sign-blank')!;

describe('contact stop', () => {
  it('parks the truck before the city lights so it never covers them', () => {
    expect(contact.truckX + truckLen).toBeLessThan(CITY_LIGHTS.x0);
  });

  it('keeps all the city lights in the final frame on common laptop and desktop screens', () => {
    for (const [vw, vh] of [[1366, 768], [1440, 900], [1920, 1080]]) {
      const s = worldScale(vh);
      expect(cameraXFor(contact.truckX, vw, s) + vw / s).toBeGreaterThanOrEqual(CITY_LIGHTS.x1);
    }
  });

  it('stands the thank-you sign just ahead of the parked truck, below the lights', () => {
    const nose = contact.truckX + truckLen;
    expect(sign.x).toBeGreaterThanOrEqual(nose + 10);
    expect(sign.x).toBeLessThanOrEqual(nose + 80);
    expect(sign.y).toBeGreaterThan(CITY_LIGHTS.y1);
  });
});
