# @neuralangular/angular-ui

Angular-first UI components for Neural Angular.

`@neuralangular/angular-ui` is the UI package for the Neural Angular ecosystem. It ships standalone Angular components, a token-driven theme layer, CDK-backed overlays, Lucide icon registration, data display primitives, media helpers, AI-oriented interaction components, and Storybook-first component documentation.

The package is intentionally Angular-native: import standalone components, register the small provider set you need, and keep application architecture in your Angular app.

## Package Status

Current package version: `0.7.0`.

This release exposes one TypeScript package entry point plus CSS style entry points:

- `@neuralangular/angular-ui`
- `@neuralangular/angular-ui/styles`
- `@neuralangular/angular-ui/styles/fonts`
- `@neuralangular/angular-ui/styles/base`
- `@neuralangular/angular-ui/styles/tokens`
- `@neuralangular/angular-ui/styles/dark`
- `@neuralangular/angular-ui/styles/light`
- `@neuralangular/angular-ui/styles/material`
- `@neuralangular/angular-ui/styles/compat`
- `@neuralangular/angular-ui/styles/motion`
- `@neuralangular/angular-ui/styles/overlay`
- `@neuralangular/angular-ui/styles/utilities`
- `@neuralangular/angular-ui/styles/high-contrast`
- `@neuralangular/angular-ui/styles/tailwind`

Per-component package subpath imports such as `@neuralangular/angular-ui/button` are not part of the published export map. Import public Angular symbols from the root package entry.

## Installation

```bash
pnpm add @neuralangular/angular-ui
```

Peer dependencies:

- `@angular/core` `^22.0.0`
- `@angular/common` `^22.0.0`
- `@angular/cdk` `^22.0.0`
- `@angular/forms` `^22.0.0`
- `@ng-icons/core` `^36.2.1`
- `@ng-icons/lucide` `^36.2.1`

Runtime requirement:

- Node.js `>=20`

## Styles

Import the full stylesheet once in your global application stylesheet:

```css
@import '@neuralangular/angular-ui/styles';
```

The full stylesheet includes tokens, light and dark themes, Angular Material token mapping, base typography, utility styles, overlay styles, and the rules for the contrast themes of the system.

Use the granular CSS entry points only when you want to assemble the style layers yourself:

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
@import '@neuralangular/angular-ui/styles/high-contrast';
```

### Tailwind CSS v4

The package does not need Tailwind. To use both, install Tailwind as its Angular guide describes:

```bash
pnpm add -D tailwindcss @tailwindcss/postcss postcss
```

Create `.postcssrc.json` in the root of the project:

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

Then import `styles/tailwind` instead of `styles` in your global `.css` file. Tailwind v4 does not support Sass or Less files.

```css
@import 'tailwindcss';
@import '@neuralangular/angular-ui/styles/tailwind';
```

The entry point includes the full stylesheet and does three things:

- It puts the Neural global styles above Preflight and below the utilities, so `p-2` on an input works without `!`.
- It offers the tokens as utilities, such as `bg-n-surface-1`, `text-n-text-2`, `border-n-border`, `rounded-n-lg`, `shadow-n-2`, and `ease-n-standard`. They follow the theme and your own token values.
- It makes `dark:` follow `data-n-theme` instead of the system preference. Set `data-n-theme="dark"` on `html` if the page renders before `provideNeuralTheme()` runs, for example with SSR.

If you use `styles/fonts`, import it first.

Component styles have no cascade layer. To change a property that a component already sets on its own tag, use its inputs or the important modifier, such as `hidden!`.

### Right to left

The components follow the `dir` attribute of the page or of any element, such as `<html dir="rtl">`. In positions, `start` and `end` follow the text, and `left` and `right` are always the same sides of the screen.

### Mobile and touch

Overlays stay clear of notches and system bars when the page uses `viewport-fit=cover`. The same insets are available as `--n-safe-top`, `--n-safe-right`, `--n-safe-bottom`, and `--n-safe-left`.

Use `NAppBar`, `NBottomNav`, and `NBottomSheet` to build the screens of a mobile app. They already include the safe areas.

Add the class `n-density-touch` to the `html` element to raise small controls to 44 pixels, or set `--n-touch-target` yourself:

```css
@media (pointer: coarse) {
  :root {
    --n-touch-target: 44px;
  }
}
```

## Fonts

The default font tokens are tuned for:

- Plus Jakarta Sans for display and body text.
- JetBrains Mono for code and technical labels.

Load those fonts in your app shell, or provide equivalent self-hosted `@font-face` declarations:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
  rel="stylesheet"
/>
```

If the fonts are not loaded, the CSS falls back to `system-ui` and the platform monospace stack.

## Providers

Register the theme provider once in your Angular app config:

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

`provideNeuralTheme()` ships with complete built-in **dark** and **light** palettes (`neural-theme.dark.css` and `neural-theme.light.css`, both included in `@neuralangular/angular-ui/styles`), plus `'system'` mode via `prefers-color-scheme`. It sets `data-n-theme` and `.n-theme-dark` / `.n-theme-light` on `documentElement` in the browser. You can also control the theme statically or scope a mixed region on any container:

```html
<html data-n-theme="light">
  ...
  <!-- Scoped dark container inside a light page -->
  <section data-n-theme="dark">...</section>
</html>
```

Component texts are in English by default. Use `provideNeuralMessages()` to translate them, and Angular's `LOCALE_ID` for dates and numbers. A Spanish set is included:

```ts
import { LOCALE_ID } from '@angular/core';
import {
  NEURAL_MESSAGES_ES,
  provideNeuralMessages,
} from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [
    provideNeuralMessages(NEURAL_MESSAGES_ES),
    { provide: LOCALE_ID, useValue: 'es' },
  ],
};
```

Register icons when your app uses `NIcon` or icon-driven components:

```ts
import { provideNeuralIcons } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [provideNeuralIcons()],
};
```

Register the overlay provider when your app uses dialog, drawer, bottom sheet, toast, tooltip, popover, command palette, speed dial, or other CDK overlay-backed primitives:

```ts
import { provideNeuralOverlay } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [provideNeuralOverlay()],
};
```

## Basic Usage

All UI primitives are standalone Angular symbols exported from the root package entry:

```ts
import { Component } from '@angular/core';
import {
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
          Model pipeline
        </n-card-title>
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

## Public Import Policy

Use root imports for package consumers:

```ts
import {
  NButton,
  NCard,
  NInput,
  NSelect,
  NTable,
  provideNeuralTheme,
} from '@neuralangular/angular-ui';
```

The source workspace has internal folders such as `packages/ui/src/button`, but those folders are not published as stable package subpaths.

## Component Catalog

The root entry currently exports the following major areas.

| Area                  | Public symbols                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Theme and tokens      | `provideNeuralTheme`, `NeuralThemeService`, `NEURAL_THEME_CONFIG`, `NEURAL_DEFAULT_THEME_CONFIG`, token metadata                                                                                                                                                                                                                                                                                                                                      |
| Icons                 | `NIcon`, `provideNeuralIcons`, curated Lucide icon registry and icon types                                                                                                                                                                                                                                                                                                                                                                            |
| Buttons and actions   | `NButton`, `NLoginButton`, `NSplitButton`, `NToggleButton`, `NSelectButton`, `NSpeedDial`, `NSpeedDialItem`                                                                                                                                                                                                                                                                                                                                                           |
| Cards and surfaces    | `NCard`, `NCardHeader`, `NCardTitle`, `NCardDescription`, `NCardContent`, `NCardFooter`, `NCardIcon`, `NCardMeta`, `NCardRow`, `NAlert`, `NGlowCard`, `NGradientRing`, `NCardRowAvatar`, `NCardRowBody`, `NCardRowTitle`, `NCardRowSubtitle`, `NCardRowTrailing`, `NTag`                                                                                                                                                                              |
| Badges and identity   | `NBadge`, `NBadgeDirective`, `NChip`, `NAvatar`, `NAvatarGroup`, `NStatusDot`                                                                                                                                                                                                                                                                                                                                                                         |
| Forms                 | `NInput`, `NTextarea`, `NPassword`, `NInputNumber`, `NInputOtp`, `NSelect`, `NCheckbox`, `NRadioGroup`, `NAutoComplete`, `NMultiSelect`, `NListbox`, `NDatePicker`, `NColorPicker`, `NKnob`, `NSlider`, `NSwitch`, `NRating`, `NInputGroup`, `NInputGroupAddon`, `NIconField`, `NInputIcon`, `NFloatLabel`, `NInputMaskDirective`, `NCascadeSelect`, `NTreeSelect`, `NInputTags`, `NInplace`, `NLabel`, `NIftaLabel`, `NFluid`, `NKeyFilterDirective` |
| Layout and navigation | `NShell`, `NSidebar`, `NSidebarSection`, `NSidebarItem`, `NToolbar`, `NTabs`, `NTabItem`, `NPageHeader`, `NCommandBar`, `NBreadcrumb`, `NSplitView`, `NAccordion`, `NAccordionTab`, `NStepper`, `NStep`, `NTabPanel`, `NDivider`, `NFieldset`, `NPanel`, `NScrollArea`, `NSplitter`, `NScrollTop`, `NNavbar`, `NNavbarItem`, `NAppBar`, `NBottomNav`, `NBottomNavItem`                                                                                                                                                     |
| Menus                 | `NMenu`, `NContextMenu`, `NTieredMenu`, `NMenubar`, `NMegaMenu`, `NDock`                                                                                                                                                                                                                                                                                                                                                                              |
| Feedback              | `NProgress`, `NProgressRing`, `NSpinner`, `NSkeleton`, `NEmptyState`, `NToastService`, `NToastComponent`, `NMessage`, `NMessageService`, `NBlockUI`, `NMeterGroup`                                                                                                                                                                                                                                                                                    |
| Overlays              | `provideNeuralOverlay`, `NDialogService`, `NDialogComponent`, `NDrawerService`, `NDrawerComponent`, `NBottomSheetService`, `NBottomSheet`, `NTooltipDirective`, `NTooltipComponent`, `NPopoverDirective`, `NPopoverComponent`, `NCommandPalette`, `NCommandPaletteGroup`, `NCommandPaletteItem`, `NConfirmDialog`, `NConfirmPopup`, `NConfirmationService`, `NDynamicDialogService`                                                                                                          |
| Data display          | `NStatCard`, `NMetricCard`, `NDataCard`, `NTable`, `NDataView`, `NGridItem`, `NListItem`, `NTimeline`, `NTimelineItem`, `NTree`, `NTreeNodeComponent`, `NOrgChart`, `NOrgChartNodeComponent`, `NPickList`, `NJobCard`, `NTemplate`, `NTreeTableCellTemplate`, `NVirtualItemTemplate`, `NOrderListItemTemplate`, `NFilterService`, `NPaginator`, `NTreeTable`, `NVirtualScroller`, `NOrderList`                                                        |
| Charts                | `NBarChart`, `NDonutChart`, `NSparkline`                                                                                                                                                                                                                                                                                                                                                                                                              |
| Media and upload      | `NDropzone`, `NFileCard`, `NMediaPreview`, `NImageCompare`, `formatFileSize`, `getFileExtension`, `getMediaKindFromMime`, `getMediaKindFromFile`, `matchesAccept`, `NFileUpload`, `NCarousel`, `NCarouselItemTemplate`, `NGallery`                                                                                                                                                                                                                    |
| AI UI                 | `NPromptInput`, `NChat`, `NChatMessage`, `NStreamingText`, `NVoiceOrb`, `NAIPipeline`, `NAIPipelineStep`, shared AI message and status types, `NTerminal`, `NTerminalService`                                                                                                                                                                                                                                                                         |
| Directives            | `NAnimateOnScrollDirective`, `NAutoFocusDirective`, `NBindDirective`, `NClassNamesDirective`, `NFocusTrapDirective`, `NRippleDirective`, `NStyleClassDirective`                                                                                                                                                                                                                                                                                       |

Component-level examples live next to the source in `packages/ui/src/**/*.docs.mdx` and `packages/ui/src/**/*.stories.ts`.

## SSR Safety

The UI package is designed to be usable in Angular applications that may render on the server:

- Components avoid unguarded browser globals.
- Theme application is browser-scoped.
- Icon registration uses Angular providers and ng-icons.
- Overlay behavior is delegated to Angular CDK.
- Media helpers avoid owning backend, object URL, upload transport, audio, canvas, and streaming integrations.

`@neuralangular/angular-ui` must remain independent from `@neuralangular/angular-ssr`.

## Storybook

Run Storybook from the repository root:

```bash
pnpm nx run @neural/angular-ui:storybook
```

Build the static Storybook:

```bash
pnpm nx run @neural/angular-ui:build-storybook
```

Storybook uses co-located stories and MDX docs under `packages/ui/src`.

## Workspace Commands

Run package tasks through Nx from the repository root:

```bash
pnpm nx run @neural/angular-ui:build
pnpm nx run @neural/angular-ui:typecheck
pnpm nx run @neural/angular-ui:test
pnpm nx run @neural/angular-ui:test-consumer
pnpm nx run @neural/angular-ui:test-a11y
pnpm nx run @neural/angular-ui:lint
pnpm nx run @neural/angular-ui:storybook
pnpm nx run @neural/angular-ui:build-storybook
```

Useful implementation files:

- `packages/ui/package.json` defines the published package metadata and export map.
- `packages/ui/ng-package.json` configures the Angular package build.
- `packages/ui/src/index.ts` is the public TypeScript entry point.
- `packages/ui/src/styles/index.css` is the full CSS entry point.

## Current Limitations

- `NTable` virtual scrolling needs a fixed row height and does not apply to expandable tables.
- Component texts are read when a component is created. Changing the language at run time needs a reload.
- `NMenu`, `NContextMenu`, `NMenubar`, and `NMegaMenu` show one level of submenus. `NTieredMenu` shows any number.
- Per-component published subpath exports are not exposed.
- Only `NNavbar` follows the URL and works with `routerLink`. In the other navigation components the app sets the active item.
- `NTable` has no column resizing, reordering, pinning, grouping, or inline editing.
- Upload and media components do not include backend transport, thumbnail extraction, FFmpeg, WebCodecs, or cloud storage integration.
- AI components are UI primitives. They do not include model clients, speech APIs, WebSocket clients, EventSource clients, markdown rendering, or persistence.
- `NNavbar`, `NAppBar`, `NBottomNav`, and `NBottomSheet` are experimental, so their API can change.
- Component styles have no cascade layer, so a Tailwind CSS utility needs the important modifier (`hidden!`) to change a property that a component sets on its own tag. `NTree`, `NOrgChart`, and `NPickList` do not encapsulate their styles.

## Design Direction

Neural Angular UI should feel like serious developer tooling and creative software: crisp, accessible, dark-mode friendly, token-driven, and expressive without hiding Angular behind a custom framework.

The package should keep its public API small and explicit even as the component catalog grows.
