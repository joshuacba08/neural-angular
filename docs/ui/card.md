# NCard

`NCard` is the core surface primitive in `@neuralangular/angular-ui`. Use it to group product content, feature summaries, metrics, workflow details, and compact horizontal list rows.

The card family is standalone, token-driven, SSR-safe, and designed around projected Angular content rather than configuration-heavy objects.

## Status

| Item             | Status                                   |
| ---------------- | ---------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`        |
| Public import    | Root package entry only                  |
| Component status | Shipped                                  |
| Storybook docs   | `packages/ui/src/card/card.docs.mdx`     |
| Source           | `packages/ui/src/card/card.component.ts` |

## Import

Package consumers should import card symbols from the root entry:

```ts
import {
  NCard,
  NCardContent,
  NCardDescription,
  NCardFooter,
  NCardHeader,
  NCardIcon,
  NCardMeta,
  NCardRow,
  NCardRowAvatar,
  NCardRowBody,
  NCardRowSubtitle,
  NCardRowTitle,
  NCardRowTrailing,
  NCardTitle,
} from '@neuralangular/angular-ui';
```

Per-component subpath imports such as `@neuralangular/angular-ui/card` are not part of the published export map in `0.1.2`.

## Core Usage

```ts
import { Component } from '@angular/core';
import {
  NButton,
  NCard,
  NCardContent,
  NCardDescription,
  NCardFooter,
  NCardHeader,
  NCardTitle,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-status-card',
  standalone: true,
  imports: [
    NButton,
    NCard,
    NCardContent,
    NCardDescription,
    NCardFooter,
    NCardHeader,
    NCardTitle,
  ],
  template: `
    <n-card variant="primary" [interactive]="true">
      <n-card-header>
        <n-card-title>Project status</n-card-title>
        <n-card-description>Current build health</n-card-description>
      </n-card-header>

      <n-card-content>
        Everything is running correctly and the queue is healthy.
      </n-card-content>

      <n-card-footer>
        <n-button size="sm">Open</n-button>
        <n-button variant="ghost" size="sm">Details</n-button>
      </n-card-footer>
    </n-card>
  `,
})
export class StatusCardComponent {}
```

## API

### `NCard`

| Input         | Type           | Default     | Description                                                            |
| ------------- | -------------- | ----------- | ---------------------------------------------------------------------- |
| `variant`     | `NCardVariant` | `'default'` | Border, background, and elevation treatment.                           |
| `interactive` | `boolean`      | `false`     | Enables pointer cursor, hover lift, surface tint, glow, and elevation. |

```ts
type NCardVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'gradient'
  | 'elevated'
  | 'outlined';
```

### `NCardIcon`

| Input    | Type                                   | Default    | Description                                 |
| -------- | -------------------------------------- | ---------- | ------------------------------------------- |
| `accent` | `'gemini' \| 'primary' \| 'secondary'` | `'gemini'` | Gradient background used for the icon tile. |

### `NCardMeta`

| Input    | Type                                   | Default     | Description                                     |
| -------- | -------------------------------------- | ----------- | ----------------------------------------------- |
| `accent` | `'gemini' \| 'primary' \| 'secondary'` | `'primary'` | Gradient text treatment for the metadata label. |

### `NCardRow`

| Input         | Type                                    | Default     | Description                                |
| ------------- | --------------------------------------- | ----------- | ------------------------------------------ |
| `variant`     | `'default' \| 'primary' \| 'secondary'` | `'default'` | Border treatment for horizontal row cards. |
| `interactive` | `boolean`                               | `true`      | Enables hover behavior for row cards.      |

### `NCardRowAvatar`

| Input    | Type                                   | Default     | Description                                           |
| -------- | -------------------------------------- | ----------- | ----------------------------------------------------- |
| `accent` | `'gemini' \| 'primary' \| 'secondary'` | `'primary'` | Gradient background used for the leading avatar tile. |

## Variants

| Variant     | Behavior                                                                     |
| ----------- | ---------------------------------------------------------------------------- |
| `default`   | Standard Gemini gradient-border surface.                                     |
| `gradient`  | Alias of the default gradient-border treatment.                              |
| `primary`   | Primary gradient border, suited for lead or active content.                  |
| `secondary` | Secondary gradient border, suited for alternate lanes or supporting content. |
| `elevated`  | Default gradient border with stronger elevation.                             |
| `outlined`  | Low-emphasis surface with plain border and transparent background.           |

## Subcomponents

| Selector              | Symbol             | Purpose                                            |
| --------------------- | ------------------ | -------------------------------------------------- |
| `n-card`              | `NCard`            | Root grouped surface.                              |
| `n-card-header`       | `NCardHeader`      | Header stack for title and supporting description. |
| `n-card-title`        | `NCardTitle`       | Primary card title.                                |
| `n-card-description`  | `NCardDescription` | Supporting descriptive copy.                       |
| `n-card-content`      | `NCardContent`     | Main content region.                               |
| `n-card-footer`       | `NCardFooter`      | Action row or secondary metadata row.              |
| `n-card-icon`         | `NCardIcon`        | 38px accent tile for icons.                        |
| `n-card-meta`         | `NCardMeta`        | Uppercase mono metadata label.                     |
| `n-card-row`          | `NCardRow`         | Horizontal list-item surface.                      |
| `n-card-row-avatar`   | `NCardRowAvatar`   | Leading avatar or compact icon tile.               |
| `n-card-row-body`     | `NCardRowBody`     | Flexible text column.                              |
| `n-card-row-title`    | `NCardRowTitle`    | Row-level title.                                   |
| `n-card-row-subtitle` | `NCardRowSubtitle` | Muted row subtitle.                                |
| `n-card-row-trailing` | `NCardRowTrailing` | Trailing badge, action, or metadata slot.          |

## Feature Card Example

```html
<n-card [interactive]="true">
  <n-card-icon accent="gemini">
    <n-icon name="zap" size="md" />
  </n-card-icon>

  <n-card-header>
    <n-card-title>Neural Agent</n-card-title>
    <n-card-description>Real-time reasoning workflow</n-card-description>
  </n-card-header>

  <n-card-content>
    Extended-context agent orchestration with streamed status updates.
  </n-card-content>

  <n-card-meta accent="primary">Gemini gradient</n-card-meta>
</n-card>
```

## Row Card Example

`NCardRow` is useful for dense lists, model selectors, inbox rows, processing queues, and dashboard objects.

```html
<n-card-row variant="primary">
  <n-card-row-avatar accent="primary">A</n-card-row-avatar>

  <n-card-row-body>
    <n-card-row-title>Financial Analyst AI</n-card-row-title>
    <n-card-row-subtitle>Market analysis specialist</n-card-row-subtitle>
  </n-card-row-body>

  <n-card-row-trailing>
    <n-badge variant="success">Active</n-badge>
  </n-card-row-trailing>
</n-card-row>
```

Set `[interactive]="false"` when a row is purely informational:

```html
<n-card-row variant="secondary" [interactive]="false">
  <n-card-row-avatar accent="secondary">S</n-card-row-avatar>
  <n-card-row-body>
    <n-card-row-title>Static summary</n-card-row-title>
    <n-card-row-subtitle>No hover affordance</n-card-row-subtitle>
  </n-card-row-body>
</n-card-row>
```

## Accessibility Notes

- `NCard` and `NCardRow` render `article` elements.
- `interactive` only changes visual affordance; it does not add button or link semantics.
- When a card performs an action, place a real `button`, `a`, or router link inside it.
- Avoid making a whole card clickable unless the interaction has clear keyboard and screen-reader semantics in the consuming app.
- Motion is disabled for hover transforms when `prefers-reduced-motion: reduce` is active.

## Theming

Card styles consume the public `--n-*` token layer:

| Token                             | Used for                                       |
| --------------------------------- | ---------------------------------------------- |
| `--n-surface-1`                   | Default card fill.                             |
| `--n-surface-2`                   | Interactive hover fill.                        |
| `--n-gradient-surface`            | Hover tint overlay.                            |
| `--n-gradient-border`             | Default and elevated border treatment.         |
| `--n-gradient-border-primary`     | Primary card and row borders.                  |
| `--n-gradient-border-secondary`   | Secondary card and row borders.                |
| `--n-gradient-gemini`             | Gemini icon accent background.                 |
| `--n-gradient-primary-secondary`  | Primary icon accent and primary meta text.     |
| `--n-gradient-secondary-tertiary` | Secondary icon accent and secondary meta text. |
| `--n-border-1`                    | Outlined card border.                          |
| `--n-text-1`                      | Titles and key content.                        |
| `--n-text-2`                      | Descriptions and body copy.                    |
| `--n-text-3`                      | Row subtitles.                                 |
| `--n-radius-lg`                   | Card and row radius.                           |
| `--n-elevation-2`                 | Row hover elevation.                           |
| `--n-elevation-3`                 | Elevated cards and card hover elevation.       |
| `--n-glow-gradient-sm`            | Interactive hover glow.                        |

## Related Components

- `NDataCard` for structured label/value metadata.
- `NMetricCard` and `NStatCard` for dashboard metrics.
- `NJobCard` for process or queue summaries.
- `NAlert` for semantic feedback surfaces.
