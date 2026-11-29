/** Time-of-day sky: gradient keyframes by truck world x (spec §6.5). Five stops at 0/25/50/75/100 %. */
type Stops = [string, string, string, string, string];

const SUNSET: Stops = ['#cbb8e8', '#dec0e7', '#efbbd2', '#f7c5ba', '#ffe3bc'];
/** The skills handoff sky (#b5a0d9 0, #d2afe8 .33, #edbed7 .68, #ffd3ae 1) resampled to five even stops. */
const SKILLS: Stops = ['#b5a0d9', '#cbabe4', '#dfb6e0', '#f1c3ce', '#ffd3ae'];
/** Twilight top darkened from #7773ae so cream header text passes 4.5:1. */
const TWILIGHT: Stops = ['#5f5a97', '#9c8bc8', '#c4a1d2', '#e3acc1', '#f4c5b1'];
/** The glow behind the mountains is a dusky rose, in tune with the sunset palette. */
const NIGHT: Stops = ['#202039', '#2d2d50', '#433a63', '#664d74', '#98698c'];

export const SKY_KEYS: Array<{ x: number; stops: Stops }> = [
  { x: 0, stops: SUNSET },
  { x: 4565, stops: SUNSET },
  { x: 5200, stops: SKILLS },
  { x: 7000, stops: SKILLS },
  { x: 7400, stops: TWILIGHT },
  { x: 8700, stops: TWILIGHT },
  { x: 9900, stops: NIGHT },
  { x: 12552, stops: NIGHT },
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a: string, b: string, f: number) => {
  const [ca, cb] = [rgb(a), rgb(b)];
  return hex(ca.map((v, i) => v + (cb[i] - v) * f));
};

export const skyAt = (x: number): string[] => {
  const keys = SKY_KEYS;
  if (x <= keys[0].x) return [...keys[0].stops];
  for (let i = 1; i < keys.length; i++) {
    if (x <= keys[i].x) {
      const a = keys[i - 1];
      const b = keys[i];
      const f = (x - a.x) / (b.x - a.x);
      return a.stops.map((s, j) => mix(s, b.stops[j], f));
    }
  }
  return [...keys[keys.length - 1].stops];
};

export const skyGradient = (s: string[]): string =>
  `linear-gradient(180deg, ${s[0]} 0%, ${s[1]} 25%, ${s[2]} 50%, ${s[3]} 75%, ${s[4]} 100%)`;

/** Stars appear through the forest (headlights come on at 9200). */
export const nightAmount = (x: number): number => Math.min(1, Math.max(0, (x - 9200) / 700));

const r2 = (v: number) => String(Math.round(v * 100) / 100);

/** Night tint for daylight-painted art (truck, driver, cat, the dusk forest tile) at night amount n (0..1). */
export const nightFilter = (n: number): string =>
  n <= 0 ? 'none' : `brightness(${r2(1 - 0.34 * n)}) saturate(${r2(1 - 0.3 * n)}) hue-rotate(${r2(-8 * n)}deg)`;

const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio of two #rrggbb colours. */
export const contrastRatio = (a: string, b: string): number => {
  const [l1, l2] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (l1 + 0.05) / (l2 + 0.05);
};

/** Deterministic star positions in % of the star box; skips the central box under the contact text. */
export const starField = (n: number, seed: number): Array<{ x: number; y: number; size: number }> => {
  let t = seed >>> 0;
  const rand = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const out: Array<{ x: number; y: number; size: number }> = [];
  while (out.length < n) {
    const x = rand() * 97;
    const y = rand() * 90;
    if (x > 17 && x < 83 && y > 4) continue;
    out.push({ x, y, size: 2 + Math.floor(rand() * 3) });
  }
  return out;
};
