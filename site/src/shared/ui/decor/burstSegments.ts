/** Three "burst" rays in a 60×60 box around (30, 30): angles a−36, a, a+36; inner radius 8; lengths 16/20/16. */
export const burstSegments = (angleDeg: number): Array<[number, number, number, number]> =>
  [-36, 0, 36].map((d, i) => {
    const t = ((angleDeg + d) * Math.PI) / 180;
    const len = i === 1 ? 20 : 16;
    return [30 + Math.cos(t) * 8, 30 + Math.sin(t) * 8, 30 + Math.cos(t) * (8 + len), 30 + Math.sin(t) * (8 + len)];
  });
