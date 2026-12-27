import type { NeuralMotionSchemeDefinition } from '../expressive/motion-scheme.js';

/** Built-in theme modes supported out of the box by Neural Angular. */
export type NeuralBuiltInThemeName = 'dark' | 'light' | 'system';

/** Active theme identifier: a built-in mode or a registered custom theme name. */
export type NeuralThemeName = NeuralBuiltInThemeName | (string & {});

/** Resolved color scheme applied to the document root. */
export type NeuralResolvedThemeName = 'dark' | 'light';

/** Motion physics scheme: `'standard'` (crisp productivity) or `'expressive'` (spring physics). */
export type NeuralMotionScheme = 'standard' | 'expressive';

/** Motion scheme configuration: a built-in preset name or a custom `defineNeuralMotionScheme()` object. */
export type NeuralMotionSchemeInputValue =
  | NeuralMotionScheme
  | NeuralMotionSchemeDefinition;

/** Map of Neural CSS custom properties (`--n-*`) to CSS values. */
export type NeuralThemeTokens = Readonly<Record<`--n-${string}`, string>>;

/** Semantic color inputs used by `defineNeuralTheme` to derive a full token set. */
export interface NeuralThemeColors {
  readonly primary?: string;
  readonly secondary?: string;
  /** Uses `secondary` when it is missing. */
  readonly tertiary?: string;
  readonly success?: string;
  readonly warning?: string;
  readonly danger?: string;
  readonly info?: string;
  readonly canvas?: string;
  readonly base?: string;
  readonly surface1?: string;
  readonly surface2?: string;
  readonly surface3?: string;
  readonly surface4?: string;
}

/** Authoring input accepted by `defineNeuralTheme`. */
export interface NeuralThemeDefinitionInput {
  /** Unique slug for the theme (for example `'obsidian-emerald'`). */
  readonly name: string;
  /** Human-readable display label. Defaults to `name`. */
  readonly label?: string;
  /** Base color scheme (`'dark'` or `'light'`) that this theme extends. */
  readonly colorScheme: NeuralResolvedThemeName;
  /** Optional high-level semantic colors from which derived tokens are generated. */
  readonly colors?: NeuralThemeColors;
  /** Optional base medium border radius in pixels (derives xs..2xl scale). */
  readonly radiusMd?: number;
  /** Optional explicit `--n-*` CSS custom property overrides. */
  readonly tokens?: NeuralThemeTokens;
}

/** Resolved custom theme definition consumable by `provideNeuralTheme` and `NeuralThemeService`. */
export interface NeuralThemeDefinition {
  readonly name: string;
  readonly label: string;
  readonly colorScheme: NeuralResolvedThemeName;
  readonly tokens: NeuralThemeTokens;
}

/** Configuration options for `provideNeuralTheme`. */
export interface NeuralThemeConfig {
  defaultTheme?: NeuralThemeName;
  storage?: boolean;
  storageKey?: string;
  themes?: readonly NeuralThemeDefinition[];
  motionScheme?: NeuralMotionSchemeInputValue;
}
