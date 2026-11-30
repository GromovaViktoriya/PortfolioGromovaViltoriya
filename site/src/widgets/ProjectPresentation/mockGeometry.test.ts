import { describe, expect, it } from 'vitest';
import { MOCKS, mirrorQuad, quadMatrix, type Quad } from './mockGeometry';

const apply = (m: string, u: number, v: number) => {
  const n = m.slice('matrix3d('.length, -1).split(',').map(Number);
  const w = n[3] * u + n[7] * v + 1;
  return [(n[0] * u + n[4] * v + n[12]) / w, (n[1] * u + n[5] * v + n[13]) / w];
};

describe('quadMatrix', () => {
  it('is the identity for a box mapped onto itself', () => {
    const q: Quad = [[0, 0], [400, 0], [400, 300], [0, 300]];
    expect(quadMatrix(q, 400, 300, 0)).toBe('matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)');
  });

  it('lands the screenshot corners on the laptop screen corners', () => {
    const m = MOCKS.laptop;
    const w = 600;
    const H = w * m.ar;
    const q = m.windows[0].map(([x, y]) => [x * w, y * H]) as Quad;
    const mat = quadMatrix(q, m.sw, m.sh, 0);
    const [bx, by] = apply(mat, m.sw, m.sh);
    expect(bx).toBeCloseTo(q[2][0], 0);
    expect(by).toBeCloseTo(q[2][1], 0);
    const [tx, ty] = apply(mat, m.sw, 0);
    expect(tx).toBeCloseTo(q[1][0], 0);
    expect(ty).toBeCloseTo(q[1][1], 0);
  });
});

describe('mirrorQuad', () => {
  it('mirrors a screen window left-right and keeps the corners in TL, TR, BR, BL order (the screenshot stays readable)', () => {
    const q: Quad = [[0.2, 0.1], [0.9, 0.05], [0.8, 0.9], [0.1, 0.95]];
    expect(mirrorQuad(q)).toEqual([[0.1, 0.05], [0.8, 0.1], [0.9, 0.95], [0.2, 0.9]].map(([x, y]) => [+x.toFixed(6), y]));
  });
});
