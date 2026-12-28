import {
  generateNeuralSpringLinear,
  type NeuralSpringConfig,
  type NeuralSpringCurve,
} from './spring-physics.js';

/** Six canonical Material 3 Expressive motion specification slots (3 spatial + 3 effects). */
export type NeuralMotionSpecKey =
  | 'fastSpatial'
  | 'defaultSpatial'
  | 'slowSpatial'
  | 'fastEffects'
  | 'defaultEffects'
  | 'slowEffects';

/** Base preset name used when deriving a custom motion scheme. */
export type NeuralMotionSchemePresetName = 'expressive' | 'standard';

/** Authoring input for `defineNeuralMotionScheme()`. */
export interface NeuralMotionSchemeInput {
  /** Unique slug identifying this motion scheme (for example `'brand-snappy'`). */
  readonly name?: string;
  /** Built-in preset whose unspecified slots are inherited. Defaults to `'expressive'`. */
  readonly base?: NeuralMotionSchemePresetName;
  /** High-energy spring for small spatial transitions (switches, buttons, chips). */
  readonly fastSpatial?: NeuralSpringConfig;
  /** Balanced spring for medium spatial transitions (cards, menus, sheets). */
  readonly defaultSpatial?: NeuralSpringConfig;
  /** Deliberate spring for full-screen or large-container spatial transitions. */
  readonly slowSpatial?: NeuralSpringConfig;
  /** Zero-overshoot spring for fast color/opacity transitions. */
  readonly fastEffects?: NeuralSpringConfig;
  /** Zero-overshoot spring for default color/opacity transitions. */
  readonly defaultEffects?: NeuralSpringConfig;
  /** Zero-overshoot spring for slow background/scrim opacity transitions. */
  readonly slowEffects?: NeuralSpringConfig;
}

/** Resolved map of all six spring physics curves belonging to a motion scheme. */
export type NeuralMotionSchemeSpecs = Readonly<
  Record<NeuralMotionSpecKey, NeuralSpringCurve>
>;

/** Resolved immutable motion scheme ready for `provideNeuralTheme`, `NeuralThemeService`, or `[nMotionScope]`. */
export interface NeuralMotionSchemeDefinition {
  readonly name: string;
  readonly base: NeuralMotionSchemePresetName;
  readonly specs: NeuralMotionSchemeSpecs;
  readonly tokens: Readonly<Record<`--n-${string}`, string>>;
}

const BASE_SPEC_CONFIGS: Record<
  NeuralMotionSchemePresetName,
  Record<NeuralMotionSpecKey, Required<Pick<NeuralSpringConfig, 'stiffness' | 'dampingRatio'>>>
> = {
  expressive: {
    fastSpatial: { stiffness: 800, dampingRatio: 0.56 },
    defaultSpatial: { stiffness: 380, dampingRatio: 0.6 },
    slowSpatial: { stiffness: 200, dampingRatio: 0.64 },
    fastEffects: { stiffness: 1400, dampingRatio: 1.0 },
    defaultEffects: { stiffness: 700, dampingRatio: 1.0 },
    slowEffects: { stiffness: 320, dampingRatio: 1.0 },
  },
  standard: {
    fastSpatial: { stiffness: 900, dampingRatio: 0.92 },
    defaultSpatial: { stiffness: 450, dampingRatio: 0.94 },
    slowSpatial: { stiffness: 240, dampingRatio: 0.96 },
    fastEffects: { stiffness: 1400, dampingRatio: 1.0 },
    defaultEffects: { stiffness: 700, dampingRatio: 1.0 },
    slowEffects: { stiffness: 320, dampingRatio: 1.0 },
  },
};

const SPEC_KEYS: readonly NeuralMotionSpecKey[] = [
  'fastSpatial',
  'defaultSpatial',
  'slowSpatial',
  'fastEffects',
  'defaultEffects',
  'slowEffects',
];

/**
 * Defines a complete 6-slot Material 3 Expressive motion scheme (3 Spatial + 3 Effects)
 * and compiles deterministic CSS `linear(...)` custom properties. 100% SSR-safe.
 */
export function defineNeuralMotionScheme(
  input: NeuralMotionSchemeInput = {},
): NeuralMotionSchemeDefinition {
  const base: NeuralMotionSchemePresetName = input.base ?? 'expressive';
  const name = input.name?.trim() || `custom-${base}`;
  const defaults = BASE_SPEC_CONFIGS[base];

  const mutableSpecs = {} as Record<NeuralMotionSpecKey, NeuralSpringCurve>;
  for (const key of SPEC_KEYS) {
    const override = input[key];
    mutableSpecs[key] = generateNeuralSpringLinear({
      stiffness: override?.stiffness ?? defaults[key].stiffness,
      dampingRatio: override?.dampingRatio ?? defaults[key].dampingRatio,
      samples: override?.samples ?? 24,
    });
  }

  const specs: NeuralMotionSchemeSpecs = mutableSpecs;
  const tokens: Record<`--n-${string}`, string> = {
    '--n-spring-spatial-fast': specs.fastSpatial.easing,
    '--n-spring-spatial-default': specs.defaultSpatial.easing,
    '--n-spring-spatial-slow': specs.slowSpatial.easing,
    '--n-spring-effects-fast': specs.fastEffects.easing,
    '--n-spring-effects-default': specs.defaultEffects.easing,
    '--n-spring-effects-slow': specs.slowEffects.easing,
    '--n-duration-spring-fast': `${specs.fastSpatial.durationMs}ms`,
    '--n-duration-spring-default': `${specs.defaultSpatial.durationMs}ms`,
    '--n-duration-spring-slow': `${specs.slowSpatial.durationMs}ms`,
    '--n-duration-spring-effects-fast': `${specs.fastEffects.durationMs}ms`,
    '--n-duration-spring-effects-default': `${specs.defaultEffects.durationMs}ms`,
    '--n-duration-spring-effects-slow': `${specs.slowEffects.durationMs}ms`,
    '--n-ease-standard': specs.defaultSpatial.easing,
    '--n-ease-spring': specs.fastSpatial.easing,
    '--n-transition-spatial-fast': specs.fastSpatial.transition,
    '--n-transition-spatial-default': specs.defaultSpatial.transition,
    '--n-transition-spatial-slow': specs.slowSpatial.transition,
    '--n-transition-effects-fast': specs.fastEffects.transition,
    '--n-transition-effects-default': specs.defaultEffects.transition,
    '--n-transition-effects-slow': specs.slowEffects.transition,
    '--n-transition-base': specs.fastSpatial.transition,
    '--n-transition-spring': specs.defaultSpatial.transition,
    '--n-transition-expressive': specs.fastSpatial.transition,
  };

  return { name, base, specs, tokens };
}

/** Built-in motion schemes ready to pass to `provideNeuralTheme`, `NeuralThemeService`, or `[nMotionScope]`. */
export const NEURAL_MOTION_SCHEMES = {
  expressive: defineNeuralMotionScheme({ name: 'expressive', base: 'expressive' }),
  standard: defineNeuralMotionScheme({ name: 'standard', base: 'standard' }),
  extraStiff: defineNeuralMotionScheme({
    name: 'extra-stiff',
    base: 'expressive',
    fastSpatial: { stiffness: 1650, dampingRatio: 0.72 },
    defaultSpatial: { stiffness: 1100, dampingRatio: 0.74 },
    slowSpatial: { stiffness: 680, dampingRatio: 0.76 },
    fastEffects: { stiffness: 1800, dampingRatio: 1.0 },
  }),
  lowStiffness: defineNeuralMotionScheme({
    name: 'low-stiffness',
    base: 'expressive',
    fastSpatial: { stiffness: 145, dampingRatio: 0.44 },
    defaultSpatial: { stiffness: 110, dampingRatio: 0.46 },
    slowSpatial: { stiffness: 75, dampingRatio: 0.5 },
    defaultEffects: { stiffness: 260, dampingRatio: 1.0 },
  }),
} as const satisfies Record<string, NeuralMotionSchemeDefinition>;

/** Serializes a `NeuralMotionSchemeDefinition` into a standalone CSS variable block. */
export function serializeNeuralMotionSchemeToCss(
  scheme: NeuralMotionSchemeDefinition,
  selector = ':root',
): string {
  const lines = Object.entries(scheme.tokens).map(
    ([key, value]) => `  ${key}: ${value};`,
  );
  return `${selector} {\n${lines.join('\n')}\n}`;
}
