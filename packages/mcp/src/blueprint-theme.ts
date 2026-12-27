type Rgb = readonly [number, number, number];

export type ThemeColorScheme = 'dark' | 'light';
export type ThemeMotionScheme = 'standard' | 'expressive';

export interface ThemeDesignInput {
  name?: string;
  label?: string;
  preset?: string;
  colorScheme?: ThemeColorScheme;
  primary?: string;
  secondary?: string;
  tertiary?: string;
  base?: string;
  success?: string;
  warning?: string;
  danger?: string;
  info?: string;
  radiusMd?: number;
  motionScheme?: ThemeMotionScheme;
}

export interface ThemePreset {
  name: string;
  label: string;
  description: string;
  colorScheme: ThemeColorScheme;
  primary: string;
  secondary: string;
  tertiary?: string;
  base: string;
  radiusMd: number;
  motionScheme: ThemeMotionScheme;
}

export interface ContrastCheck {
  pair: string;
  foreground: string;
  background: string;
  ratio: number;
  target: number;
  passed: boolean;
  suggestion?: string;
}

export interface ThemeDesignResult {
  name: string;
  label: string;
  colorScheme: ThemeColorScheme;
  motionScheme: ThemeMotionScheme;
  radiusMd: number;
  colors: Record<string, string>;
  tokens: Record<string, string>;
  checks: ContrastCheck[];
  typescript: string;
  css: string;
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
const DARK_INK: Rgb = [255, 255, 255];
const LIGHT_INK: Rgb = [15, 18, 36];

const DEFAULT_DARK_BASE = '#0a0a15';
const DEFAULT_LIGHT_BASE = '#f8f9fc';
const DEFAULT_DARK_PRIMARY = '#4285f4';
const DEFAULT_LIGHT_PRIMARY = '#1a5fd0';
const DEFAULT_SECONDARY = '#7b5cf6';

export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    name: 'obsidian-emerald',
    label: 'Obsidian Emerald',
    description:
      'Deep charcoal-obsidian dark theme with crisp emerald primary for devtools and financial consoles.',
    colorScheme: 'dark',
    primary: '#34d399',
    secondary: '#38bdf8',
    base: '#090d0c',
    radiusMd: 10,
    motionScheme: 'standard',
  },
  {
    name: 'midnight-amber',
    label: 'Midnight Amber',
    description:
      'Warm ink dark studio palette with high-contrast amber accent and refined technical feel.',
    colorScheme: 'dark',
    primary: '#f59e0b',
    secondary: '#fb7185',
    base: '#0e0c0a',
    radiusMd: 10,
    motionScheme: 'standard',
  },
  {
    name: 'crimson-studio',
    label: 'Crimson Studio',
    description:
      'Editorial graphite dark theme with confident coral-crimson primary for creative tools.',
    colorScheme: 'dark',
    primary: '#f87171',
    secondary: '#a78bfa',
    base: '#0d0a0c',
    radiusMd: 14,
    motionScheme: 'expressive',
  },
  {
    name: 'nordic-slate',
    label: 'Nordic Slate',
    description:
      'Cool slate-blue dark workspace tuned for data dashboards and engineering apps.',
    colorScheme: 'dark',
    primary: '#60a5fa',
    secondary: '#22d3ee',
    base: '#0b1018',
    radiusMd: 12,
    motionScheme: 'standard',
  },
  {
    name: 'paper-indigo',
    label: 'Paper Indigo',
    description:
      'Crisp editorial light theme with accessible deep indigo primary and quiet cool-paper surfaces.',
    colorScheme: 'light',
    primary: '#3b49df',
    secondary: '#0f766e',
    base: '#f7f8fb',
    radiusMd: 10,
    motionScheme: 'standard',
  },
  {
    name: 'warm-sand',
    label: 'Warm Sand',
    description:
      'Soft sunlit paper light theme with terracotta-copper accent for knowledge studios and SaaS.',
    colorScheme: 'light',
    primary: '#b45309',
    secondary: '#0369a1',
    base: '#faf8f5',
    radiusMd: 12,
    motionScheme: 'expressive',
  },
];

/** Validates and parses `#rgb` or `#rrggbb` into RGB channels. */
export function parseHexColor(hex: string): Rgb | null {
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

/** WCAG 2.1 contrast ratio between two RGB colors (1..21). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return Math.round(((bright + 0.05) / (dark + 0.05)) * 100) / 100;
}

/** Builds a Neural Angular theme definition, WCAG contrast audit, TS and CSS output. */
export function designNeuralTheme(input: ThemeDesignInput): ThemeDesignResult {
  const preset = input.preset
    ? THEME_PRESETS.find((item) => item.name === input.preset)
    : undefined;
  const colorScheme: ThemeColorScheme =
    input.colorScheme ?? preset?.colorScheme ?? 'dark';
  const isDark = colorScheme === 'dark';
  const motionScheme: ThemeMotionScheme =
    input.motionScheme ?? preset?.motionScheme ?? 'standard';
  const radiusMd = clamp(input.radiusMd ?? preset?.radiusMd ?? 12, 0, 24);
  const name = slugify(input.name ?? preset?.name ?? `custom-${colorScheme}`);
  const label = (input.label ?? preset?.label ?? titleCase(name)).trim();

  const colors: Record<string, string> = {};
  const primary = normalizeHex(
    input.primary ??
      preset?.primary ??
      (isDark ? DEFAULT_DARK_PRIMARY : DEFAULT_LIGHT_PRIMARY),
    'primary',
  );
  const base = normalizeHex(
    input.base ??
      preset?.base ??
      (isDark ? DEFAULT_DARK_BASE : DEFAULT_LIGHT_BASE),
    'base',
  );
  colors['primary'] = primary;
  colors['base'] = base;

  const optionalColors: [string, string | undefined][] = [
    ['secondary', input.secondary ?? preset?.secondary],
    ['tertiary', input.tertiary ?? preset?.tertiary],
    ['success', input.success],
    ['warning', input.warning],
    ['danger', input.danger],
    ['info', input.info],
  ];
  for (const [key, value] of optionalColors) {
    if (value) colors[key] = normalizeHex(value, key);
  }

  // Mirror `packages/ui/src/theme/define-theme.ts` token derivation exactly.
  const tokens: Record<string, string> = {};
  deriveAccentTokens('primary', primary, colorScheme, tokens);
  tokens['--n-focus-ring'] = `0 0 0 3px ${toAlpha(primary, 0.24)}`;
  if (colors['secondary']) {
    deriveAccentTokens('secondary', colors['secondary'], colorScheme, tokens);
  }
  const tertiary = colors['tertiary'] ?? colors['secondary'];
  if (tertiary) {
    deriveAccentTokens('tertiary', tertiary, colorScheme, tokens);
  }
  deriveGradientTokens(primary, colors, colorScheme, tokens);
  for (const key of ['success', 'warning', 'danger', 'info'] as const) {
    const value = colors[key];
    if (value) {
      tokens[`--n-color-${key}`] = value;
      tokens[`--n-color-${key}-alpha-10`] = toAlpha(value, 0.1);
    }
  }

  const canvas = isDark
    ? adjustHex(base, BLACK, 0.35)
    : adjustHex(base, BLACK, 0.03);
  const surface1 = isDark
    ? adjustHex(base, WHITE, 0.035)
    : adjustHex(base, WHITE, 0.65);
  const surface2 = isDark
    ? adjustHex(base, WHITE, 0.07)
    : adjustHex(base, BLACK, 0.02);
  const surface3 = isDark
    ? adjustHex(base, WHITE, 0.11)
    : adjustHex(base, BLACK, 0.05);
  const surface4 = isDark
    ? adjustHex(base, WHITE, 0.16)
    : adjustHex(base, BLACK, 0.09);

  tokens['--n-bg-base'] = base;
  tokens['--n-bg-canvas'] = canvas;
  tokens['--n-surface-1'] = surface1;
  tokens['--n-surface-2'] = surface2;
  tokens['--n-surface-3'] = surface3;
  tokens['--n-surface-4'] = surface4;

  tokens['--n-radius-xs'] = `${Math.max(0, Math.round(radiusMd * 0.4))}px`;
  tokens['--n-radius-sm'] = `${Math.max(0, Math.round(radiusMd * 0.7))}px`;
  tokens['--n-radius-md'] = `${Math.round(radiusMd)}px`;
  tokens['--n-radius-lg'] = `${Math.round(radiusMd * 1.4)}px`;
  tokens['--n-radius-xl'] = `${Math.round(radiusMd * 1.8)}px`;
  tokens['--n-radius-2xl'] = `${Math.round(radiusMd * 2.4)}px`;

  // WCAG 2.1 contrast checks.
  const checks: ContrastCheck[] = [];
  const baseRgb = mustParse(base);
  const surface1Rgb = mustParse(surface1);
  const primaryRgb = mustParse(primary);
  const inkRgb = isDark ? DARK_INK : LIGHT_INK;
  const text1Rgb = mixRgb(surface1Rgb, inkRgb, 0.92);
  const text2Rgb = mixRgb(surface1Rgb, inkRgb, isDark ? 0.66 : 0.74);

  checks.push(
    makeCheck(
      'Primary on --n-bg-base',
      primary,
      base,
      4.5,
      isDark ? WHITE : BLACK,
    ),
    makeCheck(
      'Primary on --n-surface-1',
      primary,
      surface1,
      4.5,
      isDark ? WHITE : BLACK,
    ),
  );
  const whiteOnPrimary = contrastRatio(WHITE, primaryRgb);
  const darkOnPrimary = contrastRatio(LIGHT_INK, primaryRgb);
  const bestLabel =
    whiteOnPrimary >= darkOnPrimary
      ? { hex: '#ffffff', ratio: whiteOnPrimary }
      : { hex: '#0f1224', ratio: darkOnPrimary };
  checks.push({
    pair: `Button text (${bestLabel.hex}) on Primary`,
    foreground: bestLabel.hex,
    background: primary,
    ratio: bestLabel.ratio,
    target: 4.5,
    passed: bestLabel.ratio >= 4.5,
    suggestion:
      bestLabel.ratio >= 4.5
        ? undefined
        : `Adjust primary ${isDark ? 'lighter or darker' : 'darker'} so button label contrast reaches 4.5:1.`,
  });
  checks.push({
    pair: '--n-text-1 on --n-surface-1',
    foreground: rgbToHex(text1Rgb),
    background: surface1,
    ratio: contrastRatio(text1Rgb, surface1Rgb),
    target: 7.0,
    passed: contrastRatio(text1Rgb, surface1Rgb) >= 4.5,
  });
  checks.push({
    pair: '--n-text-2 on --n-surface-1',
    foreground: rgbToHex(text2Rgb),
    background: surface1,
    ratio: contrastRatio(text2Rgb, surface1Rgb),
    target: 4.5,
    passed: contrastRatio(text2Rgb, surface1Rgb) >= 4.5,
  });
  for (const key of [
    'secondary',
    'tertiary',
    'success',
    'warning',
    'danger',
    'info',
  ] as const) {
    if (colors[key]) {
      checks.push(
        makeCheck(
          `${titleCase(key)} on --n-surface-1`,
          colors[key],
          surface1,
          3.0,
          isDark ? WHITE : BLACK,
        ),
      );
    }
  }
  // Verify base color fits declared colorScheme so ink never becomes unreadable.
  const baseLuminance = relativeLuminance(baseRgb);
  if ((isDark && baseLuminance > 0.25) || (!isDark && baseLuminance < 0.5)) {
    checks.push({
      pair: `Base surface matches colorScheme="${colorScheme}"`,
      foreground: base,
      background: isDark ? '#0a0a15' : '#f8f9fc',
      ratio: contrastRatio(baseRgb, inkRgb),
      target: 7.0,
      passed: false,
      suggestion: isDark
        ? 'Base color is too bright for a dark theme; use a dark base (e.g. #0a0a15) or set colorScheme: "light".'
        : 'Base color is too dark for a light theme; use a light base (e.g. #f8f9fc) or set colorScheme: "dark".',
    });
  }

  const colorEntries = Object.entries(colors)
    .map(([key, value]) => `    ${key}: '${value}',`)
    .join('\n');
  const varName = `${camelCase(name)}Theme`;
  const typescript = [
    `import { defineNeuralTheme, provideNeuralTheme } from '@neuralangular/angular-ui';`,
    '',
    `export const ${varName} = defineNeuralTheme({`,
    `  name: '${name}',`,
    `  label: '${label}',`,
    `  colorScheme: '${colorScheme}',`,
    `  radiusMd: ${Math.round(radiusMd)},`,
    '  colors: {',
    colorEntries,
    '  },',
    '});',
    '',
    '// Register in app.config.ts:',
    'provideNeuralTheme({',
    `  defaultTheme: '${name}',`,
    `  motionScheme: '${motionScheme}',`,
    `  themes: [${varName}],`,
    '});',
  ].join('\n');

  const css = [
    `[data-n-theme-preset="${name}"] {`,
    `  color-scheme: ${colorScheme};`,
    ...Object.entries(tokens).map(([key, value]) => `  ${key}: ${value};`),
    '}',
  ].join('\n');

  return {
    name,
    label,
    colorScheme,
    motionScheme,
    radiusMd: Math.round(radiusMd),
    colors,
    tokens,
    checks,
    typescript,
    css,
  };
}

/** Lists starter presets with palette summary. */
export function formatThemePresets(): string {
  return [
    '# Curated Neural Angular Theme Presets',
    'Pass `preset` (or custom `primary`, `secondary`, `base`, `colorScheme`) to `design_theme` to generate a WCAG-verified `defineNeuralTheme()` setup.',
    '',
    ...THEME_PRESETS.map(
      (preset) =>
        `- \`${preset.name}\` (${preset.colorScheme}, ${preset.motionScheme}): ${preset.label} — primary \`${preset.primary}\`, base \`${preset.base}\`. ${preset.description}`,
    ),
  ].join('\n');
}

/** Formats a `ThemeDesignResult` for MCP text output. */
export function formatThemeDesign(result: ThemeDesignResult): string {
  const failures = result.checks.filter((check) => !check.passed);
  const lines = [
    `# Theme: ${result.label} (\`${result.name}\`)`,
    `Color scheme: \`${result.colorScheme}\` | Motion: \`${result.motionScheme}\` | Base radius: \`${result.radiusMd}px\``,
    '',
    '## WCAG 2.1 Contrast Audit',
    ...result.checks.map((check) => {
      const badge = check.passed ? 'PASS' : 'WARN';
      const detail = `[${badge}] ${check.pair}: ${check.ratio}:1 (target >= ${check.target}:1)`;
      return check.suggestion
        ? `- ${detail} — ${check.suggestion}`
        : `- ${detail}`;
    }),
    '',
    failures.length === 0
      ? 'All contrast checks passed.'
      : `${failures.length} contrast check(s) need attention before shipping.`,
    '',
    '## TypeScript (`defineNeuralTheme`)',
    '```ts',
    result.typescript,
    '```',
    '',
    '## Derived CSS Custom Properties',
    '```css',
    result.css,
    '```',
  ];
  return lines.join('\n');
}

function makeCheck(
  pair: string,
  foreground: string,
  background: string,
  target: number,
  adjustToward: Rgb,
): ContrastCheck {
  const fgRgb = mustParse(foreground);
  const bgRgb = mustParse(background);
  const ratio = contrastRatio(fgRgb, bgRgb);
  if (ratio >= target) {
    return { pair, foreground, background, ratio, target, passed: true };
  }
  const adjusted = findAccessibleHex(fgRgb, bgRgb, target, adjustToward);
  return {
    pair,
    foreground,
    background,
    ratio,
    target,
    passed: false,
    suggestion: adjusted
      ? `Try \`${adjusted}\` (${contrastRatio(mustParse(adjusted), bgRgb)}:1).`
      : 'Increase lightness separation from the background.',
  };
}

function findAccessibleHex(
  fg: Rgb,
  bg: Rgb,
  target: number,
  toward: Rgb,
): string | undefined {
  for (let step = 1; step <= 20; step += 1) {
    const candidate = mixRgb(fg, toward, step / 20);
    if (contrastRatio(candidate, bg) >= target) {
      return rgbToHex(candidate);
    }
  }
  return undefined;
}

function deriveAccentTokens(
  prefix: 'primary' | 'secondary' | 'tertiary',
  hex: string,
  scheme: ThemeColorScheme,
  tokens: Record<string, string>,
): void {
  const isDark = scheme === 'dark';
  tokens[`--n-color-${prefix}`] = hex;
  tokens[`--n-color-${prefix}-bright`] = isDark
    ? adjustHex(hex, WHITE, 0.22)
    : adjustHex(hex, BLACK, 0.12);
  tokens[`--n-color-${prefix}-deep`] = adjustHex(hex, BLACK, 0.28);
  if (prefix === 'primary') {
    tokens['--n-color-primary-light'] = isDark
      ? adjustHex(hex, WHITE, 0.42)
      : adjustHex(hex, BLACK, 0.2);
  }
  tokens[`--n-color-${prefix}-alpha-10`] = toAlpha(hex, 0.1);
}

/** Darkens a color until white text on it has a contrast of 4.5:1. */
function underWhiteText(hex: string): string {
  const rgb = mustParse(hex);
  let result = rgb;
  // `contrastRatio()` rounds, so it accepts colors just below the limit.
  for (let step = 1; 1.05 / (relativeLuminance(result) + 0.05) < 4.5; step++) {
    result = mixRgb(rgb, BLACK, step / 50);
  }
  return rgbToHex(result);
}

function gradient(angle: number, ...stops: string[]): string {
  return `linear-gradient(${angle}deg, ${stops.join(', ')})`;
}

function deriveGradientTokens(
  primary: string,
  { secondary, tertiary }: Record<string, string>,
  scheme: ThemeColorScheme,
  tokens: Record<string, string>,
): void {
  const middle = secondary ?? primary;
  const end = tertiary ?? middle;
  const fade = (...alphas: number[]) =>
    gradient(
      135,
      ...[primary, middle, end]
        .slice(0, alphas.length)
        .map((color, index) => toAlpha(color, alphas[index])),
    );
  tokens['--n-gradient-surface'] = fade(0.06, 0.06, 0.04);
  tokens['--n-gradient-surface-strong'] = fade(0.12, 0.1, 0.08);
  tokens['--n-gradient-border'] = fade(0.45, 0.4, 0.3);
  tokens['--n-glow-gradient-sm'] =
    scheme === 'dark'
      ? `0 0 24px ${toAlpha(primary, 0.28)}, 0 0 48px ${toAlpha(end, 0.16)}`
      : `0 4px 20px ${toAlpha(primary, 0.18)}, 0 2px 32px ${toAlpha(end, 0.12)}`;
  tokens['--n-gradient-primary-secondary'] = gradient(
    135,
    underWhiteText(primary),
    underWhiteText(middle),
  );
  tokens['--n-gradient-primary-cyan'] = gradient(135, primary, '#06b6d4');
  tokens['--n-gradient-border-primary'] = fade(0.35, 0.3);
  tokens['--n-chat-border-user'] = fade(0.48, 0.34);
  tokens['--n-progress-fill-primary'] = gradient(90, primary, middle);

  if (secondary || tertiary) {
    const from = secondary ?? DEFAULT_SECONDARY;
    const to = tertiary ?? from;
    const accent = (first: number, second: number) =>
      gradient(135, toAlpha(from, first), toAlpha(to, second));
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

function normalizeHex(value: string, field: string): string {
  const rgb = parseHexColor(value);
  if (!rgb) {
    throw new Error(
      `Invalid hex color "${value}" for "${field}". Expected #rgb or #rrggbb (for example "#4285f4").`,
    );
  }
  return rgbToHex(rgb);
}

function mustParse(hex: string): Rgb {
  const rgb = parseHexColor(hex);
  if (!rgb) throw new Error(`Invalid hex color "${hex}".`);
  return rgb;
}

function relativeLuminance([r, g, b]: Rgb): number {
  const linear = [r, g, b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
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
  const w = clamp(weightB, 0, 1);
  return [
    clampChannel(a[0] * (1 - w) + b[0] * w),
    clampChannel(a[1] * (1 - w) + b[1] * w),
    clampChannel(a[2] * (1 - w) + b[2] * w),
  ];
}

function adjustHex(hex: string, target: Rgb, amount: number): string {
  return rgbToHex(mixRgb(mustParse(hex), target, amount));
}

function toAlpha(hex: string, alpha: number): string {
  const [r, g, b] = mustParse(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function slugify(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'custom-theme'
  );
}

function camelCase(slug: string): string {
  return slug.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

function titleCase(slug: string): string {
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}
