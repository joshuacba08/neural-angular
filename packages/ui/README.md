# @neuralangular/angular-ui

Angular-first UI components for Neural Angular.

`@neuralangular/angular-ui` provides standalone Angular components, design tokens, theme providers, CDK-backed overlays, Lucide icon registration, data display primitives, media helpers, and AI-oriented interaction components. The package is built to feel modern and expressive while staying close to Angular's native component model.

## Status

Current package version: `0.1.2`.

The package currently includes:

- Design tokens and theme CSS based on stable `--n-*` variables.
- A browser-safe Angular theme provider.
- A curated Lucide icon provider.
- Core components such as button, card, icon, badge, chip, avatar, inputs, progress, spinner, empty state, and status dot.
- Layout and navigation primitives such as shell, sidebar, toolbar, tabs, page header, and command bar.
- Data display primitives such as stat cards, metric cards, data cards, timeline, table, tree, org chart, and pick list.
- Overlay and feedback primitives built with Angular CDK.
- Media and upload primitives.
- AI interaction primitives such as prompt input, chat, streaming text, voice orb, and pipeline views.

## Installation

```bash
pnpm add @neuralangular/angular-ui
```

Peer dependencies:

- `@angular/core` `^22.0.0`
- `@angular/common` `^22.0.0`
- `@angular/cdk` `^22.0.0`
- `@lucide/angular` `^1.18.0`
- `echarts` `^6.1.0`

The package declares Node `>=20`.

## Styles

Import the full stylesheet once in your application styles:

```css
@import '@neuralangular/angular-ui/styles';
```

The full stylesheet includes:

- Public design tokens.
- Dark and light theme layers.
- Angular Material token mapping where relevant.
- Base typography and canvas styles.
- Utility styles.
- Overlay styles.

Additional CSS entry points are available:

```css
@import '@neuralangular/angular-ui/styles/tokens';
@import '@neuralangular/angular-ui/styles/dark';
@import '@neuralangular/angular-ui/styles/light';
@import '@neuralangular/angular-ui/styles/material';
@import '@neuralangular/angular-ui/styles/base';
@import '@neuralangular/angular-ui/styles/fonts';
@import '@neuralangular/angular-ui/styles/compat';
```

## Fonts

The `--n-font-*` tokens are designed for:

- Plus Jakarta Sans for display and body text.
- JetBrains Mono for code and technical labels.

Load the fonts in your app shell:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
  rel="stylesheet"
/>
```

For offline or self-hosted applications, provide matching `@font-face` declarations yourself. If the fonts are not loaded, the system falls back to `system-ui`.

## Theme Provider

Register the theme provider in your Angular app config:

```ts
import { provideNeuralTheme } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark',
      storage: true,
      storageKey: 'n-theme-preference',
    }),
  ],
};
```

The provider applies `data-n-theme` in the browser. The CSS theme layers can also be controlled manually:

```html
<html data-n-theme="dark">
  ...
</html>
```

Public tokens use the stable `--n-*` prefix. Imported `--nn-*` names are compatibility aliases from earlier design references and should not be treated as the long-term public API.

## Icons

Register the curated Lucide icon set once:

```ts
import { provideNeuralIcons } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [provideNeuralIcons()],
};
```

Then use `NIcon`:

```html
<n-icon name="sparkles" />
```

The icon system uses Angular providers and `@lucide/angular`. It does not depend on global scripts or `window.lucide`.

## Basic Usage

All components are standalone Angular components:

```ts
import { Component } from '@angular/core';
import { NButton, NCard, NIcon } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-example',
  standalone: true,
  imports: [NButton, NCard, NIcon],
  template: `
    <n-card variant="gradient" [interactive]="true">
      <n-card-header>
        <n-card-title>
          <n-icon name="sparkles" size="sm" />
          Model pipeline
        </n-card-title>
        <n-card-description>Ready for the next run.</n-card-description>
      </n-card-header>

      <n-card-content>
        The queue is healthy and all workers are available.
      </n-card-content>

      <n-card-footer>
        <n-button variant="primary" size="sm">Run pipeline</n-button>
      </n-card-footer>
    </n-card>
  `,
})
export class ExampleComponent {}
```

## Imports

Published package consumers should import components from the root package entry:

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

The source workspace contains TypeScript path aliases for internal secondary imports such as `@neural/angular-ui/button`, but the current published package export map exposes the root package entry plus CSS style entry points. Treat per-component published subpath imports as future package work unless the export map is expanded.

## Component Areas

| Area         | Examples                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| Foundation   | `provideNeuralTheme`, `provideNeuralIcons`, `provideNeuralOverlay`                                            |
| Core UI      | `NButton`, `NCard`, `NIcon`, `NBadge`, `NChip`, `NAvatar`, `NStatusDot`                                       |
| Forms        | `NInput`, `NTextarea`, `NSelect`, `NPassword`, `NRating`, `NSlider`, `NSwitch`, `NDatepicker`, `NColorPicker` |
| Layout       | `NShell`, `NSidebar`, `NToolbar`, `NTabs`, `NPageHeader`, `NCommandBar`, `NSplitView`                         |
| Feedback     | `NProgress`, `NSpinner`, `NSkeleton`, `NToastService`, `NAlert`                                               |
| Overlays     | `NDialogService`, `NDrawerService`, `NTooltipDirective`, `NPopoverDirective`, `NCommandPalette`               |
| Data display | `NStatCard`, `NMetricCard`, `NDataCard`, `NTable`, `NTimeline`, `NTree`, `NOrgChart`, `NPickList`             |
| Media        | `NDropzone`, `NFileCard`, `NMediaPreview`, `NImageCompare`                                                    |
| AI UI        | `NChat`, `NPromptInput`, `NStreamingText`, `NVoiceOrb`, `NAIPipeline`                                         |

## Overlays

Register the overlay provider once:

```ts
import { provideNeuralOverlay } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [provideNeuralOverlay()],
};
```

Overlay services and directives are standalone-friendly:

```ts
import {
  NDialogService,
  NDrawerService,
  NPopoverDirective,
  NToastService,
  NTooltipDirective,
} from '@neuralangular/angular-ui';
```

## SSR Safety

The package is designed for Angular applications that may render on the server:

- Components avoid unguarded browser globals.
- Icon registration uses Angular providers.
- Theme application is browser-scoped.
- Overlay behavior is delegated to Angular CDK.
- Rich media, object URL, canvas, audio, and streaming integrations should remain opt-in and guarded.

The UI package must not depend on `@neuralangular/angular-ssr`.

## Storybook

From the repository root:

```bash
pnpm nx run @neural/angular-ui:storybook
pnpm nx run @neural/angular-ui:build-storybook
```

Storybook uses co-located MDX documentation and component stories in `packages/ui/src`.

## Workspace Commands

From the repository root:

```bash
pnpm nx run @neural/angular-ui:build
pnpm nx run @neural/angular-ui:typecheck
pnpm nx run @neural/angular-ui:test
pnpm nx run @neural/angular-ui:lint
pnpm nx run @neural/angular-ui:storybook
```

## Notable Limitations

- Per-component published subpath exports are not exposed in the current `package.json` export map.
- Router-aware navigation is intentionally minimal.
- Advanced table filtering, pagination, and virtual scroll are not complete package-level guarantees yet.
- Uploads and media previews do not include a backend.
- AI components provide UI primitives, not model clients, WebSocket clients, speech APIs, or markdown rendering.

## Design Direction

Neural Angular UI should feel like serious developer tooling and creative software: crisp, accessible, dark-mode friendly, token-driven, and expressive without adding unnecessary runtime complexity. The package should stay small at the API boundary even as the component catalog grows.
