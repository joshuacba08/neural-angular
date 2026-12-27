import type {
  NeuralResolvedThemeName,
  NeuralThemeColors,
  NeuralThemeDefinition,
  NeuralThemeDefinitionInput,
} from './theme.types.js';

type Rgb = readonly [number, number, number];

function parseHexColor(hex: string): Rgb | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(cleaned)) {
    return [
      parseInt(cleaned[0] + cleaned[0], 16),
      parseInt(cleaned[1] + cleaned[1], 16),
      parseInt(cleaned[2] + cleaned[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(cleaned)) {
    return [
      parseInt(cleaned.slice(0, 2), 16),
      parseInt(cleaned.slice(2, 4), 16),
      parseInt(cleaned.slice(4, 6), 16),
    ];
  }
  return null;
}

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function rgbToHex([r, g, b]: Rgb): string {
  return (
    '#' +
    [r, g, b]
      .map((channel) => clampChannel(channel).toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgb(a: Rgb, b: Rgb, weightB: number): Rgb {
  const w = Math.max(0, Math.min(1, weightB));
  return [
    clampChannel(a[0] * (1 - w) + b[0] * w),
    clampChannel(a[1] * (1 - w) + b[1] * w),
    clampChannel(a[2] * (1 - w) + b[2] * w),
  ];
}

function toAlpha(hex: string, alpha: number): string {
  const rgb = parseHexColor(hex);
  if (!rgb) {
    return hex;
  }
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function adjustHex(
  hex: string,
  target: Rgb,
  amount: number,
): string {
  const rgb = parseHexColor(hex);
  if (!rgb) {
    return hex;
  }
  return rgbToHex(mixRgb(rgb, target, amount));
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

function deriveAccentTokens(
  prefix: 'primary' | 'secondary' | 'tertiary',
  hex: string,
  scheme: NeuralResolvedThemeName,
  tokens: Record<`--n-${string}`, string>,
): void {
  const isDark = scheme === 'dark';
  tokens[`--n-color-${prefix}`] = hex;
  tokens[`--n-color-${prefix}-bright`] = isDark
    ? adjustHex(hex, WHITE, 0.22)
    : adjustHex(hex, BLACK, 0.12);
  tokens[`--n-color-${prefix}-deep`] = isDark
    ? adjustHex(hex, BLACK, 0.28)
    : adjustHex(hex, BLACK, 0.28);
  if (prefix === 'primary') {
    tokens['--n-color-primary-light'] = isDark
      ? adjustHex(hex, WHITE, 0.42)
      : adjustHex(hex, BLACK, 0.2);
  }
  tokens[`--n-color-${prefix}-alpha-10`] = toAlpha(hex, 0.1);
}

/** Accents of the default theme, for the ones that a custom theme leaves out. */
const DEFAULT_PRIMARY = '#4285f4';
const DEFAULT_SECONDARY = '#7b5cf6';

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Darkens a color until white text on it has a contrast of 4.5:1. */
function underWhiteText(color: string): string {
  const rgb = parseHexColor(color);
  if (!rgb) {
    return color;
  }
  let result = rgb;
  for (let step = 1; 1.05 / (luminance(result) + 0.05) < 4.5; step++) {
    result = mixRgb(rgb, BLACK, step / 50);
  }
  return rgbToHex(result);
}

/** Also accepts the colors that are not hexadecimal, such as `oklch()`. */
function translucent(color: string, alpha: number): string {
  return parseHexColor(color)
    ? toAlpha(color, alpha)
    : `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
}

function gradient(angle: number, ...stops: string[]): string {
  return `linear-gradient(${angle}deg, ${stops.join(', ')})`;
}

/**
 * Derives the gradients that use the accents. A theme with only a primary
 * color stays in that color. The Gemini gradients keep the colors of the brand.
 */
function deriveGradientTokens(
  colors: NeuralThemeColors,
  scheme: NeuralThemeDefinitionInput['colorScheme'],
  tokens: Record<`--n-${string}`, string>,
): void {
  const { primary, secondary, tertiary } = colors;
  if (!primary && !secondary && !tertiary) {
    return;
  }
  const start = primary ?? DEFAULT_PRIMARY;
  const middle = secondary ?? primary ?? DEFAULT_SECONDARY;
  const end = tertiary ?? middle;
  const fade = (...alphas: number[]) =>
    gradient(
      135,
      ...[start, middle, end]
        .slice(0, alphas.length)
        .map((color, index) => translucent(color, alphas[index])),
    );
  tokens['--n-gradient-surface'] = fade(0.06, 0.06, 0.04);
  tokens['--n-gradient-surface-strong'] = fade(0.12, 0.1, 0.08);
  tokens['--n-gradient-border'] = fade(0.45, 0.4, 0.3);
  tokens['--n-glow-gradient-sm'] =
    scheme === 'dark'
      ? `0 0 24px ${translucent(start, 0.28)}, 0 0 48px ${translucent(end, 0.16)}`
      : `0 4px 20px ${translucent(start, 0.18)}, 0 2px 32px ${translucent(end, 0.12)}`;

  if (primary || secondary) {
    tokens['--n-gradient-primary-secondary'] = gradient(
      135,
      underWhiteText(start),
      underWhiteText(middle),
    );
    tokens['--n-gradient-primary-cyan'] = gradient(135, start, '#06b6d4');
    tokens['--n-gradient-border-primary'] = fade(0.35, 0.3);
    tokens['--n-chat-border-user'] = fade(0.48, 0.34);
    tokens['--n-progress-fill-primary'] = gradient(90, start, middle);
  }

  if (secondary || tertiary) {
    const from = secondary ?? DEFAULT_SECONDARY;
    const to = tertiary ?? from;
    const accent = (first: number, second: number) =>
      gradient(135, translucent(from, first), translucent(to, second));
    tokens['--n-gradient-secondary-tertiary'] = gradient(
      135,
      underWhiteText(from),
      underWhiteText(to),
    );
    tokens['--n-gradient-border-secondary'] = accent(0.4, 0.35);
    tokens['--n-chat-border-assistant'] = accent(0.48, 0.38);
    tokens['--n-progress-fill-secondary'] = gradient(90, from, to);
  }
}

/**
 * Defines a typed, SSR-safe custom Neural Angular theme with automatic
 * derivation of accent shades, alpha tints, gradients, surface ladder, and
 * radius scale.
 */
export function defineNeuralTheme(
  input: NeuralThemeDefinitionInput,
): NeuralThemeDefinition {
  const tokens: Record<`--n-${string}`, string> = {};
  const colors = input.colors;
  const isDark = input.colorScheme === 'dark';

  if (colors?.primary) {
    deriveAccentTokens('primary', colors.primary, input.colorScheme, tokens);
    tokens['--n-focus-ring'] = `0 0 0 3px ${toAlpha(colors.primary, 0.24)}`;
  }
  if (colors?.secondary) {
    deriveAccentTokens('secondary', colors.secondary, input.colorScheme, tokens);
  }
  // Without a tertiary color, the default pink would not match the theme.
  const tertiary = colors?.tertiary ?? colors?.secondary;
  if (tertiary) {
    deriveAccentTokens('tertiary', tertiary, input.colorScheme, tokens);
  }

  if (colors) {
    deriveGradientTokens(colors, input.colorScheme, tokens);
  }

  const semanticKeys = ['success', 'warning', 'danger', 'info'] as const;
  for (const key of semanticKeys) {
    const value = colors?.[key];
    if (value) {
      tokens[`--n-color-${key}`] = value;
      tokens[`--n-color-${key}-alpha-10`] = toAlpha(value, 0.1);
    }
  }

  if (colors?.base) {
    tokens['--n-bg-base'] = colors.base;
    tokens['--n-bg-canvas'] =
      colors.canvas ??
      (isDark
        ? adjustHex(colors.base, BLACK, 0.35)
        : adjustHex(colors.base, BLACK, 0.03));
    tokens['--n-surface-1'] =
      colors.surface1 ??
      (isDark
        ? adjustHex(colors.base, WHITE, 0.035)
        : adjustHex(colors.base, WHITE, 0.65));
    tokens['--n-surface-2'] =
      colors.surface2 ??
      (isDark
        ? adjustHex(colors.base, WHITE, 0.07)
        : adjustHex(colors.base, BLACK, 0.02));
    tokens['--n-surface-3'] =
      colors.surface3 ??
      (isDark
        ? adjustHex(colors.base, WHITE, 0.11)
        : adjustHex(colors.base, BLACK, 0.05));
    tokens['--n-surface-4'] =
      colors.surface4 ??
      (isDark
        ? adjustHex(colors.base, WHITE, 0.16)
        : adjustHex(colors.base, BLACK, 0.09));
  } else {
    if (colors?.canvas) tokens['--n-bg-canvas'] = colors.canvas;
    if (colors?.surface1) tokens['--n-surface-1'] = colors.surface1;
    if (colors?.surface2) tokens['--n-surface-2'] = colors.surface2;
    if (colors?.surface3) tokens['--n-surface-3'] = colors.surface3;
    if (colors?.surface4) tokens['--n-surface-4'] = colors.surface4;
  }

  if (input.radiusMd !== undefined) {
    const md = Math.max(0, Math.min(24, input.radiusMd));
    tokens['--n-radius-xs'] = `${Math.max(0, Math.round(md * 0.4))}px`;
    tokens['--n-radius-sm'] = `${Math.max(0, Math.round(md * 0.7))}px`;
    tokens['--n-radius-md'] = `${Math.round(md)}px`;
    tokens['--n-radius-lg'] = `${Math.round(md * 1.4)}px`;
    tokens['--n-radius-xl'] = `${Math.round(md * 1.8)}px`;
    tokens['--n-radius-2xl'] = `${Math.round(md * 2.4)}px`;
  }

  if (input.tokens) {
    for (const [key, value] of Object.entries(input.tokens)) {
      tokens[key as `--n-${string}`] = value;
    }
  }

  return {
    name: input.name.trim(),
    label: (input.label ?? input.name).trim(),
    colorScheme: input.colorScheme,
    tokens,
  };
}

/** Serializes a `NeuralThemeDefinition` into a standalone CSS custom property rule. */
export function serializeNeuralThemeToCss(
  theme: NeuralThemeDefinition,
  selector = `[data-n-theme-preset="${theme.name}"]`,
): string {
  const lines = [
    `${selector} {`,
    `  color-scheme: ${theme.colorScheme};`,
    ...Object.entries(theme.tokens).map(([key, value]) => `  ${key}: ${value};`),
    '}',
  ];
  return lines.join('\n');
}
