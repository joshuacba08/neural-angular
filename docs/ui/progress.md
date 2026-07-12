# NProgress

`NProgress` renders linear, indeterminate, and segmented progress indicators. It is CSS-driven, token-based, and safe to use in server-rendered Angular views.

## Status

| Item             | Status                                           |
| ---------------- | ------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                |
| Public import    | Root package entry only                          |
| Component status | Shipped                                          |
| Storybook docs   | `packages/ui/src/progress/progress.docs.mdx`     |
| Source           | `packages/ui/src/progress/progress.component.ts` |

## Import

```ts
import { NProgress, NProgressRing } from '@neuralangular/angular-ui';
```

This page covers `NProgress`. `NProgressRing` is exported from the same entry point for circular progress use cases.

## API

| Input               | Type                           | Default     | Description                                                    |
| ------------------- | ------------------------------ | ----------- | -------------------------------------------------------------- |
| `value`             | `number`                       | `0`         | Current progress value.                                        |
| `max`               | `number`                       | `100`       | Maximum progress value.                                        |
| `variant`           | `NProgressVariant`             | `'primary'` | Fill tone.                                                     |
| `size`              | `'xs' \| 'sm' \| 'md' \| 'lg'` | `'sm'`      | Track height.                                                  |
| `indeterminate`     | `boolean`                      | `false`     | Renders an animated loading indicator without value semantics. |
| `indeterminateMode` | `'fill' \| 'bar'`              | `'fill'`    | Indeterminate animation style.                                 |
| `label`             | `string \| undefined`          | `undefined` | Optional label and progressbar accessible name.                |
| `showValue`         | `boolean`                      | `false`     | Shows computed percent when determinate.                       |
| `hint`              | `string \| undefined`          | `undefined` | Footer hint text.                                              |
| `shimmer`           | `boolean \| undefined`         | `undefined` | Overrides automatic shimmer behavior.                          |
| `step`              | `number`                       | `0`         | Current filled segment when `totalSteps > 1`.                  |
| `totalSteps`        | `number`                       | `0`         | Enables segmented progress when greater than `1`.              |

```ts
type NProgressVariant =
  | 'gemini'
  | 'gemini-full'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'success-blue'
  | 'warning'
  | 'danger';
```

## Examples

```html
<n-progress label="Upload" [value]="68" [showValue]="true" />
<n-progress variant="success" [value]="100" size="md" />
<n-progress variant="gemini-full" [indeterminate]="true" />
```

```html
<n-progress
  label="Pipeline"
  variant="secondary"
  [step]="3"
  [totalSteps]="5"
  hint="Preparing render assets"
/>
```

## Accessibility Notes

- Determinate progress sets `aria-valuemin`, `aria-valuemax`, and `aria-valuenow`.
- Indeterminate progress omits value attributes.
- `label` is reused as the progressbar accessible name.
- Motion is disabled when `prefers-reduced-motion: reduce` is active.

## Related Components

- `NProgressRing` for circular progress.
- `NSpinner` for unknown-duration loading.
- `NSkeleton` for placeholder loading.
