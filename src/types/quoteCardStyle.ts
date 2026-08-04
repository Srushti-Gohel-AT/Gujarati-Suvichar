import {
  EDIT_GRADIENT_PRESETS,
  EDIT_IMAGE_PRESETS,
  type GradientPreset,
  type ImagePreset,
} from '../data/editColorPalette';

export type QuoteBackgroundStyle =
  | { kind: 'color'; color: string }
  | { kind: 'gradient'; gradientId: string }
  | { kind: 'image'; imageId: string };

export type QuoteTextAlign = 'left' | 'center' | 'right';

export type QuoteCardStyle = {
  background: QuoteBackgroundStyle;
  textColor: string;
  fontSizePx: number;
  isBold: boolean;
  textAlign: QuoteTextAlign;
  lineHeightPx: number;
  /** Solid fill under the quote box; null = transparent. Gradients/images are card-only. */
  quoteBoxBackground: QuoteBackgroundStyle | null;
  quoteBoxBorderColor: string;
  quoteBoxBorderWidthPx: number;
  quoteBoxCornerRadiusPercent: number;
  /** False until the user edits quote-box border color or thickness. */
  quoteBoxBorderSolid?: boolean;
  borderColor: string;
  borderWidthPx: number;
  cornerRadiusPercent: number;
};

export type AppliedBackground =
  | { kind: 'color'; color: string }
  | { kind: 'gradient'; preset: GradientPreset }
  | { kind: 'image'; preset: ImagePreset };

export function toSerializableBackground(
  applied: AppliedBackground,
): QuoteBackgroundStyle {
  if (applied.kind === 'color') {
    return { kind: 'color', color: applied.color };
  }
  if (applied.kind === 'gradient') {
    return { kind: 'gradient', gradientId: applied.preset.id };
  }
  return { kind: 'image', imageId: applied.preset.id };
}

export function resolveAppliedBackground(
  background: QuoteBackgroundStyle,
  fallbackColor: string,
): AppliedBackground {
  if (background.kind === 'color') {
    return { kind: 'color', color: background.color };
  }
  if (background.kind === 'gradient') {
    const preset = EDIT_GRADIENT_PRESETS.find(
      item => item.id === background.gradientId,
    );
    if (preset) {
      return { kind: 'gradient', preset };
    }
  }
  if (background.kind === 'image') {
    const preset = EDIT_IMAGE_PRESETS.find(
      item => item.id === background.imageId,
    );
    if (preset) {
      return { kind: 'image', preset };
    }
  }
  return { kind: 'color', color: fallbackColor };
}

export function solidColorFromStyle(
  background: QuoteBackgroundStyle | undefined,
  fallbackColor: string,
): string {
  if (!background) {
    return fallbackColor;
  }
  if (background.kind === 'color') {
    return background.color;
  }
  if (background.kind === 'gradient') {
    const preset = EDIT_GRADIENT_PRESETS.find(
      item => item.id === background.gradientId,
    );
    if (preset) {
      return preset.colors[preset.colors.length - 1] ?? fallbackColor;
    }
  }
  return fallbackColor;
}

/**
 * Maps 0–100% to a pixel corner radius, capped so 100% never becomes a circle.
 */
export function cornerRadiusFromPercent(
  percent: number,
  maxCornerRadiusPx: number,
): number {
  const clamped = Math.min(100, Math.max(0, percent));
  return (clamped / 100) * maxCornerRadiusPx;
}

/** Representative solid for loaders / action-bar fallback under image/gradient. */
export function dominantColorFromApplied(
  applied: AppliedBackground,
  fallbackColor: string,
): string {
  if (applied.kind === 'color') {
    return applied.color;
  }
  if (applied.kind === 'gradient') {
    return (
      applied.preset.colors[applied.preset.colors.length - 1] ?? fallbackColor
    );
  }
  return IMAGE_DOMINANT_COLORS[applied.preset.id] ?? fallbackColor;
}

const IMAGE_DOMINANT_COLORS: Record<string, string> = {
  coral: '#CC2E49',
  indigo: '#5B4B8A',
  ocean: '#2271A5',
  sunrise: '#C25128',
  forest: '#247D6C',
  night: '#1A2740',
  rose: '#C45C7A',
  lavender: '#7A6BB0',
};
