/**
 * Figma background color grid — 12 columns × 10 rows.
 * Row 0: grayscale white → black
 * Rows 1–9: hue columns, dark (top) → light pastel (bottom)
 *
 * Hue order L→R: Cyan, Blue, Indigo, Purple, Magenta, Red,
 * Orange-Red, Orange, Yellow-Orange, Yellow, Lime, Green
 */

export const PALETTE_COLUMNS = 12;

const HUES = [
  190, // cyan / light blue
  220, // royal blue
  250, // indigo / violet
  280, // purple
  320, // magenta
  0, // red
  15, // orange-red
  30, // orange
  42, // yellow-orange
  52, // yellow
  85, // lime
  130, // forest green
] as const;

/** Lightness from dark (top) → light (bottom) for 9 color rows (= 10 total with grayscale) */
const LIGHTNESS = [18, 28, 38, 48, 58, 68, 78, 86, 93] as const;

function hslToHex(h: number, s: number, l: number): string {
  const sat = s / 100;
  const light = l / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

const GRAYSCALE = Array.from({ length: PALETTE_COLUMNS }, (_, i) => {
  const value = Math.round(255 - (i / (PALETTE_COLUMNS - 1)) * 255);
  const hex = value.toString(16).padStart(2, '0');
  return `#${hex}${hex}${hex}`.toUpperCase();
});

const HUE_ROWS = LIGHTNESS.map(lightness =>
  HUES.map(hue => {
    // Keep mid rows vivid; darken/lighten with slight sat tweak
    const saturation =
      lightness <= 30 ? 72 : lightness >= 85 ? 48 : 78;
    return hslToHex(hue, saturation, lightness);
  }),
);

export const EDIT_COLOR_PALETTE: string[] = [
  ...GRAYSCALE,
  ...HUE_ROWS.flat(),
];

export type GradientPreset = {
  id: string;
  colors: [string, string, ...string[]];
  start: { x: number; y: number };
  end: { x: number; y: number };
};

export const EDIT_GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'sunset',
    colors: ['#FF512F', '#DD2476'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  {
    id: 'ocean',
    colors: ['#2193B0', '#6DD5ED'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  {
    id: 'purple',
    colors: ['#7F00FF', '#E100FF'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  {
    id: 'forest',
    colors: ['#134E5E', '#71B280'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  {
    id: 'fire',
    colors: ['#F12711', '#F5AF19'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  {
    id: 'night',
    colors: ['#0F2027', '#203A43', '#2C5364'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  {
    id: 'rose',
    colors: ['#EE9CA7', '#FFDDE1'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  {
    id: 'sky',
    colors: ['#2980B9', '#6DD5FA', '#FFFFFF'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  {
    id: 'mango',
    colors: ['#FFE259', '#FFA751'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  {
    id: 'berry',
    colors: ['#8E2DE2', '#4A00E0'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  {
    id: 'mint',
    colors: ['#11998E', '#38EF7D'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  {
    id: 'crimson',
    colors: ['#CC2E49', '#9B1B30'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
];

export type ImagePreset = {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  source: any;
};

export const EDIT_IMAGE_PRESETS: ImagePreset[] = [
  { id: 'coral', source: require('../../assets/quoteBackgrounds/quote-bg-coral.png') },
  { id: 'indigo', source: require('../../assets/quoteBackgrounds/quote-bg-indigo.png') },
  { id: 'ocean', source: require('../../assets/quoteBackgrounds/quote-bg-ocean.png') },
  { id: 'sunrise', source: require('../../assets/quoteBackgrounds/quote-bg-sunrise.png') },
  { id: 'forest', source: require('../../assets/quoteBackgrounds/quote-bg-forest.png') },
  { id: 'night', source: require('../../assets/quoteBackgrounds/quote-bg-night.png') },
  { id: 'rose', source: require('../../assets/quoteBackgrounds/quote-bg-rose.png') },
  { id: 'lavender', source: require('../../assets/quoteBackgrounds/quote-bg-lavender.png') },
];
