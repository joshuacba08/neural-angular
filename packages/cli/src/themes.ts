import type { UiTheme } from '../../schematics/src/index.ts';
import {
  designNeuralTheme,
  THEME_PRESETS,
  type ThemeDesignInput,
  type ThemeDesignResult,
} from '../../mcp/src/blueprint-theme.ts';
import type { PickerItem, Preview } from './theme-picker.ts';

export type ThemeChoice = UiTheme & PickerItem;

/** The color that Angular UI uses for a theme without a secondary color. */
const DEFAULT_SECONDARY = '#7b5cf6';
const BUILT_IN = ['dark', 'light', 'system'];

/** The themes of Angular UI, and then the presets that the MCP server offers. */
export const THEMES: readonly ThemeChoice[] = [
  builtIn('dark', 'Neural Dark', 'dark'),
  builtIn('light', 'Neural Light', 'light'),
  builtIn('system', 'System', undefined),
  ...THEME_PRESETS.map(({ name }) =>
    fromDesign(designNeuralTheme({ preset: name })),
  ),
];

export function findTheme(name: string): ThemeChoice {
  const theme = THEMES.find((item) => item.name === name);
  if (!theme) {
    throw new Error(
      `Unknown theme "${name}". Use one of: ${THEMES.map((item) => item.name).join(', ')}.`,
    );
  }
  return theme;
}

/** A theme with the colors of the person. */
export function customTheme(
  label: string,
  input: ThemeDesignInput,
): ThemeChoice {
  const problem = checkThemeName(label);
  if (problem) throw new Error(problem);
  return fromDesign(designNeuralTheme({ ...input, ...identity(label) }));
}

/** What is wrong with the name of a theme, if there is something. */
export function checkThemeName(label: string): string | undefined {
  const { name } = designNeuralTheme(identity(label));
  // The name is also the start of a constant.
  if (!/^[a-z]/i.test(identity(label).name)) {
    return 'The name of the theme starts with a letter.';
  }
  return BUILT_IN.includes(name)
    ? `Angular UI already has a theme with the name ${name}.`
    : undefined;
}

export function previewOf({ colors, tokens }: ThemeDesignResult): Preview {
  return {
    primary: colors['primary'],
    secondary: colors['secondary'] ?? DEFAULT_SECONDARY,
    base: colors['base'],
    surface: tokens['--n-surface-3'],
  };
}

function identity(label: string) {
  const clean = label.trim().replace(/\s+/g, ' ');
  // Without its accents, "Océano" is oceano and not oc-ano.
  return {
    label: clean,
    name: clean.normalize('NFD').replace(/\p{M}/gu, ''),
  };
}

function fromDesign(design: ThemeDesignResult): ThemeChoice {
  const { name, label, colorScheme, radiusMd, colors } = design;
  return {
    name,
    label,
    hint: colorScheme,
    colorScheme,
    custom: { label, radiusMd, colors },
    preview: previewOf(design),
  };
}

function builtIn(
  name: string,
  label: string,
  colorScheme: 'dark' | 'light' | undefined,
): ThemeChoice {
  return {
    name,
    label,
    hint: colorScheme ?? 'dark or light, like the device',
    colorScheme,
    preview: previewOf(designNeuralTheme({ colorScheme })),
  };
}
