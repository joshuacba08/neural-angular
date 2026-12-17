# UI Getting Started

`@neuralangular/angular-ui` is the Angular-first UI package for Neural Angular. It ships standalone Angular components, public `--n-*` design tokens, theme providers, Lucide icon registration, CDK overlay helpers, media primitives, data display components, and AI-oriented UI surfaces.

## Install

```bash
pnpm add @neuralangular/angular-ui
```

Peer dependencies:

- `@angular/core` `^22.0.0`
- `@angular/common` `^22.0.0`
- `@angular/cdk` `^22.0.0`
- `@angular/forms` `^22.0.0`
- `@lucide/angular` `^1.18.0`
- `echarts` `^6.1.0`

## Styles

Import the full UI stylesheet once in your global application stylesheet:

```css
@import '@neuralangular/angular-ui/styles';
```

Granular CSS entry points are available when you need manual layering:

```css
@import '@neuralangular/angular-ui/styles/tokens';
@import '@neuralangular/angular-ui/styles/light';
@import '@neuralangular/angular-ui/styles/dark';
@import '@neuralangular/angular-ui/styles/material';
@import '@neuralangular/angular-ui/styles/base';
@import '@neuralangular/angular-ui/styles/fonts';
@import '@neuralangular/angular-ui/styles/compat';
@import '@neuralangular/angular-ui/styles/motion';
@import '@neuralangular/angular-ui/styles/overlay';
@import '@neuralangular/angular-ui/styles/utilities';
```

## Providers

Register the providers your app uses:

```ts
import {
  provideNeuralIcons,
  provideNeuralOverlay,
  provideNeuralTheme,
} from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark',
      storage: true,
    }),
    provideNeuralIcons(),
    provideNeuralOverlay(),
  ],
};
```

- `provideNeuralTheme()` applies `data-n-theme` (`'dark' | 'light' | 'system'`) in the browser. Both dark and light palettes are built into `@neuralangular/angular-ui/styles` and also work on scoped containers (`<section data-n-theme="light">` / `<section data-n-theme="dark">`).
- `provideNeuralIcons()` registers the curated Lucide icon pack.
- `provideNeuralOverlay()` registers Angular CDK Overlay support for dialog, drawer, toast, tooltip, popover, command palette, and speed dial primitives.

## Imports

Package consumers should import public Angular symbols from the root entry:

```ts
import {
  NButton,
  NCard,
  NIcon,
  NInput,
  NSelect,
  NTable,
  provideNeuralTheme,
} from '@neuralangular/angular-ui';
```

Per-component package subpath imports are not part of the published export map in `0.2.0`.

## Basic Example

```ts
import { Component } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NCardContent,
  NCardFooter,
  NCardHeader,
  NCardTitle,
  NIcon,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-example',
  standalone: true,
  imports: [
    NBadge,
    NButton,
    NCard,
    NCardContent,
    NCardFooter,
    NCardHeader,
    NCardTitle,
    NIcon,
  ],
  template: `
    <n-card variant="gradient" [interactive]="true">
      <n-card-header>
        <n-card-title>
          <n-icon name="sparkles" size="sm" />
          Neural Core
        </n-card-title>
      </n-card-header>

      <n-card-content>
        <n-badge variant="success" [dot]="true">Ready</n-badge>
      </n-card-content>

      <n-card-footer>
        <n-button variant="primary">Open</n-button>
      </n-card-footer>
    </n-card>
  `,
})
export class ExampleComponent {}
```

## Package Scope

The UI package provides components and presentation helpers. It does not provide routing, backend clients, upload transport, model clients, SSR runtime APIs, adapters, or CLI behavior.

### Form controls

Import `ReactiveFormsModule` and bind the form controls using `[formControl]` or `formControlName`. You can also use the standalone inputs and change events documented for each component.

### Other boundaries

- Layout primitives avoid router coupling.
- `NTable` is not a full data grid.
- Media primitives do not create object URLs, thumbnails, uploads, FFmpeg, or WebCodecs workflows.
- AI primitives do not include model clients, WebSocket/EventSource clients, markdown rendering, speech APIs, or persistence.

## Storybook

Run Storybook from the repository root:

```bash
pnpm nx run @neural/angular-ui:storybook
```

Build the static Storybook:

```bash
pnpm nx run @neural/angular-ui:build-storybook
```
