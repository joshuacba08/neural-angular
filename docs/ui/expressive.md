# Neural Expressive — Spring Motion Physics & Shape Morphing

**Neural Expressive** brings Material 3 Expressive's tactile physics, organic silhouettes, and connected controls to Angular 22 with **zero extra runtime dependencies** and **full SSR safety**.

## Architecture

```mermaid
flowchart LR
  subgraph Config["App Configuration & Theme Service"]
    ThemeCfg["provideNeuralTheme({ motionScheme: 'expressive' })"]
    ThemeSvc["NeuralThemeService.setMotionScheme()"]
    SpringGen["generateNeuralSpringLinear({ stiffness, dampingRatio })"]
  end

  subgraph Tokens["CSS Token Layer (neural-tokens.css + neural-motion.css)"]
    Attr["html[data-n-motion='expressive']"]
    Spatial["--n-spring-spatial-fast / default / slow (CSS linear())"]
    Effects["--n-spring-effects-fast / default (Zero Overshoot)"]
    Utils[".n-expressive-morph · .n-expressive-group · .n-floating-toolbar"]
  end

  subgraph Components["Standalone Expressive Primitives"]
    Shape["<n-shape> (8 SVG Silhouettes)"]
    Morph["<n-morph-loader> (Pure CSS/SVG)"]
    Wavy["<n-wavy-progress> (Determinate + Indeterminate)"]
    Group["<n-button-group> + <n-button [expressive]>"]
    Toolbar["<n-floating-toolbar>"]
    Dir["[nExpressiveMorph] Directive"]
  end

  ThemeCfg --> ThemeSvc --> Attr
  SpringGen --> Spatial
  Attr --> Spatial --> Components
  Attr --> Effects --> Components
  Utils --> Dir
```

## 1. Motion Schemes (`standard` vs. `expressive`)

Enable expressive spring physics globally or toggle at runtime:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideNeuralTheme } from '@neuralangular/angular-ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark',
      motionScheme: 'expressive',
    }),
  ],
};
```

At runtime via `NeuralThemeService`:

```ts
themeService.setMotionScheme('expressive');
themeService.setMotionScheme('standard');
```

## 2. Generating Custom Spring Curves in TypeScript

Use `generateNeuralSpringLinear()` to compute custom damped-oscillator CSS `linear(...)` curves deterministically (100% SSR-safe):

```ts
import {
  defineNeuralTheme,
  generateNeuralSpringLinear,
  NEURAL_SPRING_PRESETS,
} from '@neuralangular/angular-ui';

const snappySpring = generateNeuralSpringLinear(NEURAL_SPRING_PRESETS.expressiveFast);

export const brandTheme = defineNeuralTheme({
  name: 'expressive-brand',
  colorScheme: 'dark',
  colors: { primary: '#7b5cf6' },
  tokens: {
    '--n-spring-spatial-fast': snappySpring.easing,
    '--n-duration-spring-fast': `${snappySpring.durationMs}ms`,
  },
});
```

## 3. Standalone Components & Directives

| Symbol | Selector | Purpose |
|---|---|---|
| `NShape` | `n-shape` | 8 organic/geometric SVG silhouettes (`squircle`, `pill`, `clover`, `flower`, `starburst`, `cookie`, `diamond`, `arch`) with interactive spring hover/press and `<ng-content />`. |
| `NMorphLoader` | `n-morph-loader` | Pure CSS/SVG shape-morphing loading indicator (zero JS timers). |
| `NWavyProgress` | `n-wavy-progress` | Sinusoidal wavy progress bar supporting determinate (`0–100`) and indeterminate modes with WAI-ARIA `progressbar`. |
| `NButtonGroup` | `n-button-group` | Connected expressive button group with 3px coupling and spring corner morphing. |
| `NFloatingToolbar` | `n-floating-toolbar` | Contextual pill action dock with frosted backdrop blur and `surface` / `vibrant` tones. |
| `NExpressiveMorphDirective` | `[nExpressiveMorph]` | Adds pill → squircle spring morphing and `aria-pressed` to any interactive host element. |
| `NButton` (`[expressive]`) | `n-button` | Native `[expressive]="true"` and `[selected]` inputs directly on `NButton`. |

## 4. Accessibility & SSR Guarantees

- **WCAG 2.3.3 Reduced Motion:** Every spring transition, morph cycle, and wave flow clamps or pauses cleanly under `@media (prefers-reduced-motion: reduce)`.
- **Zero Browser Globals:** All expressive components, directives, and spring math utilities run cleanly during Angular SSR and prerendering with 0 static audit findings.
