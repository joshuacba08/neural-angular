# Neural Expressive — Motion Physics, Custom Schemes & Shape Morphing

**Neural Expressive** brings Material 3 Expressive's complete 6-slot MotionScheme architecture, real interruptible velocity-preserving spring physics, organic silhouettes, and connected controls to Angular 22 with **zero extra runtime dependencies** and **full SSR safety**.

## Architecture

```mermaid
flowchart LR
  subgraph Config["MotionScheme & Runtime Physics"]
    Scheme["defineNeuralMotionScheme() (6 Specs: 3 Spatial + 3 Effects)"]
    ThemeSvc["NeuralThemeService.setMotionScheme()"]
    Scope["[nMotionScope] Subtree Directive"]
    Engine["createNeuralSpring() / createNeuralSpring2D() (Velocity-Preserving)"]
  end

  subgraph Tokens["CSS Token Layer (neural-tokens.css + neural-motion.css)"]
    Attr["html[data-n-motion='expressive']"]
    Spatial["--n-spring-spatial-fast / default / slow (CSS linear())"]
    Effects["--n-spring-effects-fast / default / slow (Zero Overshoot)"]
    Utils[".n-expressive-morph · .n-expressive-group · .n-floating-toolbar"]
  end

  subgraph Components["Standalone Expressive Primitives & Upgraded Core Controls"]
    Fab["<n-fab-menu> (Staggered Spring Stack)"]
    Shape["<n-shape> (8 SVG shapes)"]
    Morph["<n-morph-loader> (CSS clip-path)"]
    Wavy["<n-wavy-progress> (Determinate + Indeterminate)"]
    Group["<n-button-group> + <n-button [expressive]>"]
    Toolbar["<n-floating-toolbar>"]
    Dir["[nExpressiveMorph] Directive"]
    Switch["<n-switch> (Spatial thumb + Effects track)"]
  end

  Scheme --> ThemeSvc --> Attr
  Scheme --> Scope --> Spatial
  Attr --> Spatial --> Components
  Attr --> Effects --> Components
  Engine --> Components
  Utils --> Dir
```

## 1. Six-Slot `MotionScheme` (`defineNeuralMotionScheme`)

Just like Material 3 Expressive's `MotionScheme`, every scheme defines **3 Spatial specs** (movement, rotation, size, shape — overshoot allowed) and **3 Effects specs** (color, opacity — critically damped, zero overshoot):

```ts
import { ApplicationConfig } from '@angular/core';
import {
  defineNeuralMotionScheme,
  NEURAL_MOTION_SCHEMES,
  provideNeuralTheme,
} from '@neuralangular/angular-ui';

const brandMotion = defineNeuralMotionScheme({
  name: 'brand-snappy',
  base: 'expressive',
  fastSpatial: { stiffness: 1200, dampingRatio: 0.58 },
  defaultSpatial: { stiffness: 420, dampingRatio: 0.62 },
  slowSpatial: { stiffness: 200, dampingRatio: 0.65 },
  fastEffects: { stiffness: 1400, dampingRatio: 1.0 },
  defaultEffects: { stiffness: 700, dampingRatio: 1.0 },
  slowEffects: { stiffness: 320, dampingRatio: 1.0 },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark',
      motionScheme: brandMotion, // or 'expressive' | 'standard' | NEURAL_MOTION_SCHEMES.extraStiff
    }),
  ],
};
```

Scope a different motion scheme to a single component or section with `[nMotionScope]`:

```html
<section [nMotionScope]="NEURAL_MOTION_SCHEMES.extraStiff">
  <n-fab-menu [items]="items" ariaLabel="Quick actions" />
</section>
```

## 2. Interruptible, Velocity-Preserving Spring Engine (`createNeuralSpring` / `createNeuralSpring2D`)

When a user interrupts an animation mid-flight, duration-based tweens cut abruptly to the new target. `createNeuralSpring()` and `createNeuralSpring2D()` integrate the exact closed-form analytical damped harmonic oscillator with initial velocity `v0`, preserving real `(vx, vy)` momentum into smooth curved transitions.

```ts
import { Component } from '@angular/core';
import { createNeuralSpring2D } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-spring-orb',
  standalone: true,
  template: `
    <div
      class="orb"
      [style.transform]="'translate(' + pos.x() + 'px, ' + pos.y() + 'px)'"
    ></div>
  `,
})
export class SpringOrbComponent {
  readonly pos = createNeuralSpring2D(
    { x: 0, y: 0 },
    { stiffness: 280, dampingRatio: 0.56 },
  );

  moveTo(x: number, y: number): void {
    this.pos.setTarget(x, y); // preserves current (vx, vy) if already in motion
  }
}
```

## 3. Generating Custom Spring Curves in TypeScript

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

## 3. Components

### NButtonGroup (`n-button-group`)

Joins related buttons. With `[selected]` in each `NButton`, the group shows which one is on. Use the same variant in all of them, because the selected one gets its own color and shape. To choose the value of a form, use `NSelectButton`.

```html
<n-button-group ariaLabel="Calendar view">
  @for (item of views; track item) {
    <n-button variant="secondary" [selected]="view() === item" (click)="view.set(item)">
      {{ item }}
    </n-button>
  }
</n-button-group>
```

| Input         | Type                         | Default        | Description                                                             |
| ------------- | ---------------------------- | -------------- | ----------------------------------------------------------------------- |
| `variant`     | `'connected' \| 'standard'`  | `'connected'`  | Buttons joined with a small gap, or separate buttons.                   |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction of the buttons.                                               |
| `fullWidth`   | `boolean`                    | `false`        | Fills the width of the container and gives every button the same width. |
| `ariaLabel`   | `string \| null`             | `null`         | Accessible name of the group.                                           |

### NFloatingToolbar (`n-floating-toolbar`)

Has the actions for the content next to it. It is one tab stop: the arrow keys move between its actions, and Home and End go to the first and the last. If it has a text field, a list or a slider, Tab goes through every control instead. If the actions do not fit, the bar scrolls.

```html
<n-floating-toolbar tone="vibrant" sticky ariaLabel="Image actions">
  <n-button variant="ghost" iconOnly expressive ariaLabel="Enhance">
    <n-icon name="sparkles" size="sm" />
  </n-button>
  <n-button expressive>Publish</n-button>
</n-floating-toolbar>
```

| Input         | Type                         | Default        | Description                                                               |
| ------------- | ---------------------------- | -------------- | ------------------------------------------------------------------------- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction of the actions, and arrow keys that move between them.          |
| `tone`        | `'surface' \| 'vibrant'`     | `'surface'`    | Neutral surface, or a surface with the primary color.                     |
| `sticky`      | `boolean`                    | `false`        | Keeps the bar at the bottom of the screen while its container is in view. |
| `ariaLabel`   | `string \| null`             | `null`         | Accessible name of the bar.                                               |

### NExpressiveMorphDirective (`[nExpressiveMorph]`)

Makes the corners of your own button, chip or link less round while it is pressed or selected. `NButton` does the same with `expressive`, so do not use both.

```html
<button type="button" nExpressiveMorph [nExpressiveSelected]="pinned()" (click)="togglePin()">
  Pin
</button>
```

For an element that is taller than 56px, set `--n-morph-pill` to half of its height. Do not use `9999px`: a spring from there to `12px` goes below 0, and the corners flash.

| Input                      | Type      | Default     | Description                                                                      |
| -------------------------- | --------- | ----------- | -------------------------------------------------------------------------------- |
| `nExpressiveSelected`      | `boolean` | `undefined` | Turns the element into a toggle with `aria-pressed`. A link gets `aria-current`. |
| `nExpressiveMorphDisabled` | `boolean` | `false`     | Keeps the shape of the element still.                                            |

### NWavyProgress (`n-wavy-progress`)

Works like `NProgress`, with the shape of a wave.

```html
<n-wavy-progress label="Uploading files" [value]="done()" [max]="total()" showValue />
<n-wavy-progress ariaLabel="Loading" indeterminate />
```

| Input           | Type                                                                         | Default      | Description                                                                                 |
| --------------- | ---------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------- |
| `value`         | `number`                                                                     | `0`          | Current value, from 0 to `max`.                                                             |
| `max`           | `number`                                                                     | `100`        | Value that means complete.                                                                  |
| `indeterminate` | `boolean`                                                                    | `false`      | Shows an animation instead of a value, for work of unknown duration.                        |
| `size`          | `'sm' \| 'md' \| 'lg'`                                                       | `'md'`       | Height of the wave: 8, 12 or 18px.                                                          |
| `tone`          | `'gemini' \| 'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger'` | `'gemini'`   | Color of the wave.                                                                          |
| `label`         | `string`                                                                     | `undefined`  | Text above the bar, also used as its accessible name.                                       |
| `ariaLabel`     | `string`                                                                     | `'Progress'` | Accessible name used when there is no `label`. The default follows the language of the app. |
| `showValue`     | `boolean`                                                                    | `false`      | Shows the percentage.                                                                       |

### NMorphLoader (`n-morph-loader`)

Turns one shape into the next while something loads. `--n-morph-loader-fill` changes its color.

```html
<n-morph-loader label="Loading messages" />
```

| Input       | Type                   | Default     | Description                                             |
| ----------- | ---------------------- | ----------- | ------------------------------------------------------- |
| `size`      | `'sm' \| 'md' \| 'lg'` | `'md'`      | Width and height: 32, 48 or 68px.                       |
| `contained` | `boolean`              | `true`      | Draws a soft circle behind the shape.                   |
| `label`     | `string`               | `undefined` | Text for screen readers that describes what is loading. |

### NShape (`n-shape`)

Draws one of eight shapes, with an icon or initials inside. The text grows with the shape.

```html
<n-shape shape="cookie" tone="surface">JO</n-shape>
<n-shape shape="clover" size="xl" label="Neural assistant">
  <n-icon name="sparkles" size="lg" />
</n-shape>
```

| Input         | Type                                                                                             | Default      | Description                                                            |
| ------------- | ------------------------------------------------------------------------------------------------ | ------------ | ---------------------------------------------------------------------- |
| `shape`       | `'squircle' \| 'pill' \| 'clover' \| 'flower' \| 'starburst' \| 'cookie' \| 'diamond' \| 'arch'` | `'squircle'` | Shape to draw.                                                         |
| `size`        | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'`                                                           | `'md'`       | Width and height: 28, 40, 56, 76 or 104px. The text inside follows it. |
| `customSize`  | `number`                                                                                         | `undefined`  | Size in pixels, from 12, instead of `size`.                            |
| `tone`        | `'gemini' \| 'primary' \| 'secondary' \| 'tertiary' \| 'surface'`                                | `'gemini'`   | Color of the shape.                                                    |
| `interactive` | `boolean`                                                                                        | `false`      | Moves the shape with a spring under the pointer. It is only an effect. |
| `label`       | `string`                                                                                         | `undefined`  | Accessible name. The shape becomes one image for screen readers.       |

## 4. Accessibility And SSR

- A selected button has `aria-pressed`, and a selected link has `aria-current`.
- `NShape` is decorative without `label`. To run an action, put it inside a button.
- With `prefers-reduced-motion: reduce`, the corners change at once, and the wave and the loader fade instead of moving.
- With a contrast theme of the system, the wave, the loader and the selected button use its colors.
- Everything renders on the server. In the browser, `NFloatingToolbar` then becomes one tab stop.
