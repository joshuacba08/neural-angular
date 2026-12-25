# NRating

`NRating` captures or displays a bounded star-style rating. Use it for review forms, quality feedback, satisfaction prompts, and preference scoring.

## Status

| Item             | Status                                       |
| ---------------- | -------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`            |
| Public import    | Root package entry only                      |
| Component status | Shipped                                      |
| Source           | `packages/ui/src/rating/rating.component.ts` |

## Import

```ts
import { NRating } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input       | Type      | Default    | Description                     |
| ----------- | --------- | ---------- | ------------------------------- |
| `value`     | `number`  | `0`        | Current rating value.           |
| `max`       | `number`  | `5`        | Maximum rating value.           |
| `readonly`  | `boolean` | `false`    | Displays value without editing. |
| `disabled`  | `boolean` | `false`    | Disables interaction.           |
| `showValue` | `boolean` | `false`    | Shows the numeric value.        |
| `ariaLabel` | `string`  | `'Rating'` | Accessible label.               |

| Output        | Payload  | Description                      |
| ------------- | -------- | -------------------------------- |
| `valueChange` | `number` | Emitted when the rating changes. |

## Example

```html
<n-rating
  [value]="score"
  [max]="5"
  [showValue]="true"
  ariaLabel="Model response rating"
  (valueChange)="score = $event"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a numeric control with `[formControl]` or `formControlName`.

```ts
readonly score = new FormControl<number | null>(null);
```

```html
<n-rating ariaLabel="Review score" [formControl]="score" [showValue]="true" />
```

A reset to `null` displays zero stars. Selecting the current rating clears it by writing `0`, as in standalone use, unless the rating is `required`. Focus can move between stars before the form marks the control as touched. Programmatic writes update the rating without emitting `valueChange`. Standalone consumers can continue using `[value]` and `(valueChange)`.

## Accessibility Notes

- Use a specific `ariaLabel` when multiple ratings appear on a page.
- Use `readonly` for display-only ratings instead of `disabled`. Screen readers read it as one image with the score.
- Do not use ratings for destructive or irreversible actions.
