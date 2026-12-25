import type {
  NeuralResolvedThemeName,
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

/**
 * Defines a typed, SSR-safe custom Neural Angular theme with automatic
 * derivation of accent shades, alpha tints, surface ladder, and radius scale.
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
  if (colors?.tertiary) {
    deriveAccentTokens('tertiary', colors.tertiary, input.colorScheme, tokens);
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
