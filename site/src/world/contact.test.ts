import { describe, expect, it } from 'vitest';
import { layout } from './layout';
import { STOPS } from './route';
import { CITY_LIGHTS } from './landmarks';
import { stageGeometry } from '../widgets/RoadStage/geometry';

const contact = STOPS.find((s) => s.id === 'contact')!;
const truckLen = layout.truck.parts['truck-body'].w;
const sign = layout.layers.find((l) => l.id === 'thank-you-sign-blank')!;

describe('contact stop', () => {
  it('parks the truck before the city lights so it never covers them', () => {
    expect(contact.truckX + truckLen).toBeLessThan(CITY_LIGHTS.x0);
  });

  const screens = [[1024, 768], [1118, 832], [1280, 800], [1366, 768], [1440, 900], [1920, 1080]];

  it('keeps all the city lights in the final frame, also on narrow windows', () => {
    for (const [vw, vh] of screens) {
      const g = stageGeometry(contact.truckX, vw, vh);
      expect(g.cameraX + vw / g.s).toBeGreaterThanOrEqual(CITY_LIGHTS.x1 + 20);
    }
  });

  it('keeps the whole parked truck on screen in the final frame', () => {
    for (const [vw, vh] of screens) {
      const g = stageGeometry(contact.truckX, vw, vh);
      expect(contact.truckX - g.cameraX).toBeGreaterThanOrEqual(0);
    }
  });

  it('parks a bit further than before (closer to the lights, still not covering them)', () => {
    expect(contact.truckX).toBeGreaterThan(11180);
  });

  it('stands the thank-you sign just ahead of the parked truck, below the lights', () => {
    const nose = contact.truckX + truckLen;
    expect(sign.x).toBeGreaterThanOrEqual(nose + 10);
    expect(sign.x).toBeLessThanOrEqual(nose + 80);
    expect(sign.y).toBeGreaterThan(CITY_LIGHTS.y1);
  });
});
