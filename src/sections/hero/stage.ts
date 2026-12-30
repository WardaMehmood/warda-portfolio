/** Where things are, in pixels of the section, so that the page and the 3D scene line up. */
export type Layout = {
  w: number;
  h: number;
  narrow: boolean;
  /** Avatar: size of one picture pixel, middle of the neck, and the hill edge in front. */
  scale: number;
  ax: number;
  crest: number;
  foot: number; // the picture row at that edge
};

/** Shared by the page and the 3D scene, changed without re-rendering. */
export type Stage = {
  sun: number; // 0 sunrise, 0.5 midday, 1 sunset
  goal: number;
  look: { x: number; y: number; at: number };
  tapAt: number;
};

export const START = 0.265;
export const FOV = 28;
export const HEIGHT = 10; // world units over the height of the section, at depth 0
export const DISTANCE = HEIGHT / 2 / Math.tan((FOV * Math.PI) / 360);
export const PICTURE = 1568; // height of the avatar picture; the figure starts at row 35
export const now = () => performance.now() / 1000;

const bump = (x: number, at: number, wide: number, tall: number) => tall * Math.exp(-(((x - at) / wide) ** 2));

// Hill outlines from front to back: x runs 0..1, the result is a share of the section height.
export const ridges = [
  (x: number, m: boolean) => (m ? 0.075 : 0.08) + bump(x, m ? 0.45 : 0.3, m ? 0.45 : 0.17, 0.055) + bump(x, 1.02, 0.13, 0.05),
  (x: number, m: boolean) => (m ? 0.17 + bump(x, -0.02, 0.24, 0.13) + bump(x, 1, 0.24, 0.11) : 0.16 + bump(x, 0.02, 0.13, 0.12) + bump(x, 0.6, 0.1, 0.07) + bump(x, 0.93, 0.12, 0.11)),
  (x: number, m: boolean) => (m ? 0.24 + bump(x, 0.16, 0.22, 0.1) + bump(x, 0.8, 0.2, 0.12) : 0.2 + bump(x, 0.13, 0.1, 0.12) + bump(x, 0.47, 0.09, 0.11) + bump(x, 0.77, 0.1, 0.1)),
  (x: number, m: boolean) => (m ? 0.3 + bump(x, 0, 0.25, 0.12) + bump(x, 0.98, 0.25, 0.13) : 0.23 + bump(x, 0.03, 0.1, 0.14) + bump(x, 0.62, 0.11, 0.14) + bump(x, 1, 0.1, 0.13)),
];

/** Text above the figure instead of beside it. The same query is in Hero.module.css. */
const TALL = '(max-width: 759px), (max-aspect-ratio: 9/10)';

export function getLayout(w: number, h: number, textBottom: number): Layout {
  const narrow = window.matchMedia(TALL).matches;
  const rows = narrow ? 690 : h < 520 ? 800 : 1365; // how much of the figure shows, in picture rows
  const ax = w * (narrow ? 0.47 : 0.29);
  const crest = h * (1 - ridges[0](ax / w, narrow)) + 4;
  const top = narrow ? textBottom + 26 : h < 520 ? 88 : 104;
  const scale = Math.min((crest - top) / rows, (w * (narrow ? 1.04 : 0.44)) / 994);
  return { w, h, narrow, scale, ax, crest, foot: Math.min(1400, 35 + (crest - top) / scale) };
}

/** A hill as an SVG path, for the picture without 3D. */
export function outline(row: number, l: Layout) {
  const points = Array.from({ length: 61 }, (_, i) => `${(i / 60) * l.w} ${l.h * (1 - ridges[row](i / 60, l.narrow))}`);
  return `M0 ${l.h} L${points.join(' L')} L${l.w} ${l.h}Z`;
}

export function sunAt(t: number, l: Layout) {
  const high = Math.sin(Math.PI * t);
  const base = l.narrow ? Math.min(l.w * 0.46, l.h * 0.24) : Math.min(l.h * 0.36, l.w * 0.24);
  const r = base * (1.08 - 0.16 * high);
  const headY = l.crest - (l.foot - 330) * l.scale;
  const top = l.narrow ? headY - l.h * 0.03 : l.h * 0.36;
  const low = l.h * 0.72;
  const y = low + (top - low) * high ** 0.8;
  return { x: l.w * (0.05 + 0.9 * t), y, r };
}

/** A colour in linear light, as in three.js, whose Color fits too. The page must not need three.js itself. */
type Tone = { r: number; g: number; b: number };
const linear = (v: number) => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const encoded = (v: number) => Math.round(255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
export const toCss = (c: Tone) => `rgb(${encoded(c.r)},${encoded(c.g)},${encoded(c.b)})`;

type Stop = [number, string];
const ramp = (stops: Stop[]) => {
  const list = stops.map(([at, c]) => [at, [1, 3, 5].map((k) => linear(parseInt(c.slice(k, k + 2), 16) / 255))] as const);
  return <T extends Tone>(t: number, out: T) => {
    let i = 1;
    while (i < list.length - 1 && t > list[i][0]) i++;
    const [a, from] = list[i - 1];
    const [b, to] = list[i];
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    [out.r, out.g, out.b] = from.map((v, n) => v + (to[n] - v) * k);
    return out;
  };
};

// Every sky is dark enough for cream text, and the sun is light enough for ink text.
export const tones = {
  sky: ramp([[0, '#b3480c'], [0.28, '#d2351a'], [0.55, '#cc3414'], [0.78, '#ab2712'], [1, '#8a200f']]),
  horizon: ramp([[0, '#f59a35'], [0.28, '#e8542a'], [0.55, '#dc4720'], [0.78, '#e0561c'], [1, '#ee6a18']]),
  disc: ramp([[0, '#ffc64f'], [0.28, '#ffb52e'], [0.55, '#ffd155'], [0.78, '#ffab2a'], [1, '#ff9524']]),
  far: ramp([[0, '#c9601c'], [0.28, '#b92c14'], [0.55, '#c93a18'], [0.78, '#96230f'], [1, '#8f2510']]),
  light: ramp([[0, '#ffd49a'], [0.28, '#fff0d6'], [0.55, '#ffffff'], [0.78, '#ffd3a0'], [1, '#ff9a55']]),
  fill: ramp([[0, '#ffdcb0'], [0.28, '#fff1dc'], [0.55, '#fffaf0'], [0.78, '#ffd9b8'], [1, '#ffc9a0']]),
  avatar: ramp([[0, '#fff7ea'], [0.28, '#ffffff'], [0.55, '#ffffff'], [0.78, '#fff8ee'], [1, '#fdeedd']]),
};
